/**
 * Experiment orchestrator
 * Runs all trials for all variants and collects results
 */

import { randomBytes } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ExperimentConfig, ExperimentRun, TrialResult } from '../types.js';
import { createProvider, type Provider } from './provider.js';
import { getEvaluator } from './evaluator.js';

/**
 * Rate limiter - token bucket
 */
class RateLimiter {
  private tokens: number;
  private lastRefill: number;
  private readonly maxTokens: number;
  private readonly refillRate: number; // tokens per ms

  constructor(requestsPerMinute: number) {
    this.maxTokens = requestsPerMinute;
    this.tokens = requestsPerMinute;
    this.refillRate = requestsPerMinute / 60000;
    this.lastRefill = Date.now();
  }

  async acquire(): Promise<void> {
    while (true) {
      const now = Date.now();
      const elapsed = now - this.lastRefill;
      this.tokens = Math.min(this.maxTokens, this.tokens + elapsed * this.refillRate);
      this.lastRefill = now;

      if (this.tokens >= 1) {
        this.tokens -= 1;
        return;
      }

      // Wait for a token
      const waitMs = Math.ceil((1 - this.tokens) / this.refillRate);
      await new Promise(r => setTimeout(r, waitMs));
    }
  }
}

/**
 * Load system prompt from file path or return null
 */
function loadSystemPrompt(promptPath: string | null, basePath: string): string | null {
  if (!promptPath) return null;
  const absPath = resolve(basePath, promptPath);
  if (!existsSync(absPath)) {
    throw new Error(`System prompt file not found: ${absPath}`);
  }
  return readFileSync(absPath, 'utf-8');
}

export interface ExperimentOptions {
  basePath?: string;
  onTrialComplete?: (result: TrialResult, progress: { done: number; total: number }) => void;
}

/**
 * Run a complete experiment
 */
export async function runExperiment(
  config: ExperimentConfig,
  options: ExperimentOptions = {}
): Promise<ExperimentRun> {
  const { basePath = process.cwd(), onTrialComplete } = options;
  const provider = createProvider(config.config);
  const rateLimiter = new RateLimiter(config.config.rate_limit);

  const runId = randomBytes(6).toString('hex');
  const run: ExperimentRun = {
    id: runId,
    experiment: config.name,
    started_at: new Date().toISOString(),
    config: config.config,
    results: [],
  };

  const variantNames = Object.keys(config.variants);
  const totalTrials = config.task_suite.length * variantNames.length * config.config.trials;
  let completedTrials = 0;

  // Build all trial tasks
  const trials: Array<{
    task: (typeof config.task_suite)[0];
    variant: string;
    trial: number;
  }> = [];

  for (const task of config.task_suite) {
    for (const variant of variantNames) {
      for (let t = 0; t < config.config.trials; t++) {
        trials.push({ task, variant, trial: t + 1 });
      }
    }
  }

  // Run with concurrency limit
  const concurrency = config.config.parallel || 5;
  const chunks: typeof trials[] = [];
  for (let i = 0; i < trials.length; i += concurrency) {
    chunks.push(trials.slice(i, i + concurrency));
  }

  for (const chunk of chunks) {
    const promises = chunk.map(async ({ task, variant, trial }) => {
      await rateLimiter.acquire();

      const variantConfig = config.variants[variant];
      const systemPrompt = loadSystemPrompt(variantConfig.system_prompt, basePath);
      const evaluator = getEvaluator(task.evaluator, task.eval_script);

      const response = await provider.complete(systemPrompt, task.prompt, {
        ...config.config,
        ...(variantConfig.model && { model: variantConfig.model }),
        ...(variantConfig.temperature !== undefined && { temperature: variantConfig.temperature }),
        ...(variantConfig.max_tokens !== undefined && { max_tokens: variantConfig.max_tokens }),
      });

      let score: number | undefined;
      let completed = !response.error;

      if (completed && response.output) {
        try {
          const evalResult = evaluator(response.output, task);
          score = typeof evalResult === 'boolean' ? (evalResult ? 1 : 0) : evalResult;
          completed = score > 0;
        } catch {
          completed = false;
        }
      }

      const result: TrialResult = {
        task: task.name,
        variant,
        trial,
        completed,
        tokens_used: response.tokens_used,
        latency_ms: response.latency_ms,
        error: response.error,
        output: response.output,
        score,
      };

      run.results.push(result);
      completedTrials++;

      if (onTrialComplete) {
        onTrialComplete(result, { done: completedTrials, total: totalTrials });
      }

      return result;
    });

    await Promise.all(promises);
  }

  run.completed_at = new Date().toISOString();
  return run;
}
