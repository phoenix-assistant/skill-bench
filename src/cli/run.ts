/**
 * `skill-bench run` — execute an experiment
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import yaml from 'js-yaml';
const parseYaml = yaml.load;
import type { ExperimentConfig } from '../types.js';
import { runExperiment } from '../runner/experiment.js';

export async function runCommand(
  experimentPath: string,
  options: {
    trials?: string;
    provider?: string;
    model?: string;
    parallel?: string;
    rateLimit?: string;
    output?: string;
  }
) {
  const absPath = resolve(experimentPath);
  const basePath = dirname(absPath);

  let configYaml: string;
  try {
    configYaml = readFileSync(absPath, 'utf-8');
  } catch {
    console.error(`Error: Cannot read experiment file: ${absPath}`);
    process.exit(1);
  }

  const config = parseYaml(configYaml) as ExperimentConfig;

  // CLI overrides
  if (options.trials) config.config.trials = parseInt(options.trials);
  if (options.provider) config.config.provider = options.provider as any;
  if (options.model) config.config.model = options.model;
  if (options.parallel) config.config.parallel = parseInt(options.parallel);
  if (options.rateLimit) config.config.rate_limit = parseInt(options.rateLimit);

  const totalTrials =
    config.task_suite.length * Object.keys(config.variants).length * config.config.trials;

  console.log(`\n⚗️  Running experiment: ${config.name}`);
  console.log(`   Tasks: ${config.task_suite.length} | Variants: ${Object.keys(config.variants).length} | Trials: ${config.config.trials}`);
  console.log(`   Total runs: ${totalTrials} | Provider: ${config.config.provider} | Model: ${config.config.model}`);
  console.log('');

  const startTime = Date.now();

  const run = await runExperiment(config, {
    basePath,
    onTrialComplete: (_result, progress) => {
      const pct = ((progress.done / progress.total) * 100).toFixed(0);
      process.stdout.write(`\r   Progress: ${progress.done}/${progress.total} (${pct}%)`);
    },
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n\n✓ Completed in ${elapsed}s | Run ID: ${run.id}`);

  // Save results
  const outputPath = options.output || join(basePath, 'results', `${run.id}.json`);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(run, null, 2));
  console.log(`   Results saved: ${outputPath}`);
  console.log(`\n   View report: skill-bench report ${experimentPath} -r ${run.id}`);
}
