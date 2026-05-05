/**
 * Built-in evaluators for experiment tasks
 */

import type { TaskDefinition, EvaluatorFn } from '../types.js';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Evaluator: code_runs — does the output contain code that executes without error?
 * Extracts code blocks and attempts to run them
 */
function codeRuns(output: string, _task: TaskDefinition): number {
  // Extract code blocks
  const codeBlocks = output.match(/```(?:python|py)?\n([\s\S]*?)```/g);
  if (!codeBlocks || codeBlocks.length === 0) {
    // Try the whole output as code
    try {
      execSync(`python3 -c ${JSON.stringify(output)}`, {
        timeout: 10000,
        stdio: 'pipe',
      });
      return 1;
    } catch {
      return 0;
    }
  }

  // Try each code block
  for (const block of codeBlocks) {
    const code = block.replace(/```(?:python|py)?\n/, '').replace(/```$/, '');
    try {
      execSync(`python3 -c ${JSON.stringify(code)}`, {
        timeout: 10000,
        stdio: 'pipe',
      });
      return 1;
    } catch {
      continue;
    }
  }

  return 0;
}

/**
 * Evaluator: contains — output contains expected string
 */
function contains(output: string, task: TaskDefinition): number {
  if (!task.expected) return 0;
  return output.toLowerCase().includes(task.expected.toLowerCase()) ? 1 : 0;
}

/**
 * Evaluator: non_empty — output is non-empty and not an error/refusal
 */
function nonEmpty(output: string, _task: TaskDefinition): number {
  if (!output || output.trim().length === 0) return 0;
  const refusalPatterns = [
    /i cannot/i,
    /i'm unable/i,
    /i apologize/i,
    /as an ai/i,
    /i'm not able/i,
  ];
  for (const pattern of refusalPatterns) {
    if (pattern.test(output)) return 0;
  }
  return 1;
}

/**
 * Evaluator: length — normalized score based on output length (shorter is better for conciseness)
 */
function lengthScore(output: string, _task: TaskDefinition): number {
  const len = output.trim().length;
  if (len === 0) return 0;
  // Sigmoid-like scoring: ideal around 200-500 chars
  return Math.min(1, len / 200);
}

/**
 * Load custom evaluator from file
 */
function loadCustomEvaluator(evalScript: string): EvaluatorFn {
  const absPath = resolve(process.cwd(), evalScript);
  if (!existsSync(absPath)) {
    throw new Error(`Custom evaluator not found: ${absPath}`);
  }
  // Dynamic import would be better but for sync eval we use require pattern
  // In practice, custom evaluators are loaded at experiment start
  return (_output: string, _task: TaskDefinition) => {
    try {
      const result = execSync(
        `node --input-type=module -e "
          import evaluator from '${absPath}';
          const score = evaluator(${JSON.stringify(_output)}, ${JSON.stringify(_task)});
          process.stdout.write(String(score));
        "`,
        { timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] }
      );
      return parseFloat(result.toString()) || 0;
    } catch {
      return 0;
    }
  };
}

const BUILTIN_EVALUATORS: Record<string, EvaluatorFn> = {
  code_runs: codeRuns,
  contains,
  non_empty: nonEmpty,
  length: lengthScore,
};

/**
 * Get evaluator function by name
 */
export function getEvaluator(name: string, evalScript?: string): EvaluatorFn {
  if (name === 'custom' && evalScript) {
    return loadCustomEvaluator(evalScript);
  }
  const evaluator = BUILTIN_EVALUATORS[name];
  if (!evaluator) {
    throw new Error(
      `Unknown evaluator: ${name}. Available: ${Object.keys(BUILTIN_EVALUATORS).join(', ')}`
    );
  }
  return evaluator;
}

export { BUILTIN_EVALUATORS };
