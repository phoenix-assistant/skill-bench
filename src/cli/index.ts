#!/usr/bin/env node
/**
 * skill-bench CLI entry point
 */

import { Command } from 'commander';
import { runCommand } from './run.js';
import { reportCommand } from './report.js';
import { compareCommand } from './compare.js';
import { powerCommand } from './power.js';
import { initCommand } from './init.js';

const program = new Command();

program
  .name('skill-bench')
  .description('A/B testing framework for agent skills and system prompts')
  .version('0.1.0');

program
  .command('init <name>')
  .description('Initialize a new experiment')
  .option('-d, --dir <path>', 'Directory to create experiment in', '.')
  .action(initCommand);

program
  .command('run <experiment>')
  .description('Run an experiment')
  .option('-t, --trials <n>', 'Number of trials per variant', '30')
  .option('-p, --provider <name>', 'LLM provider (openai, anthropic, openai-compatible)')
  .option('-m, --model <name>', 'Model to use')
  .option('--parallel <n>', 'Concurrent requests', '5')
  .option('--rate-limit <n>', 'Requests per minute', '10')
  .option('-o, --output <path>', 'Save results to file')
  .action(runCommand);

program
  .command('report <experiment>')
  .description('Generate report from experiment results')
  .option('-f, --format <type>', 'Output format (terminal, json, markdown)', 'terminal')
  .option('-r, --run <id>', 'Specific run ID (default: latest)')
  .option('-o, --output <path>', 'Save report to file')
  .action(reportCommand);

program
  .command('compare <run1> <run2>')
  .description('Compare two experiment runs')
  .option('-f, --format <type>', 'Output format (terminal, json, markdown)', 'terminal')
  .action(compareCommand);

program
  .command('power')
  .description('Power analysis — how many trials do you need?')
  .option('-e, --effect-size <d>', "Cohen's d effect size to detect", '0.5')
  .option('-a, --alpha <p>', 'Significance level', '0.05')
  .option('--power <p>', 'Desired statistical power', '0.8')
  .action(powerCommand);

program.parse();
