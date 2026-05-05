/**
 * `skill-bench init` — scaffold a new experiment
 */

import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const TEMPLATE = `name: "my-experiment"
description: "Describe what you're testing"

task_suite:
  - name: "task-1"
    prompt: "Write a function that reverses a string"
    evaluator: "code_runs"
  - name: "task-2"
    prompt: "Explain the difference between TCP and UDP"
    evaluator: "non_empty"

variants:
  control:
    system_prompt: null
  treatment:
    system_prompt: "skills/my-skill.md"

config:
  trials: 30
  provider: "anthropic"
  model: "claude-sonnet-4-20250514"
  temperature: 0.7
  max_tokens: 4096
  parallel: 5
  rate_limit: 10
`;

export function initCommand(name: string, options: { dir: string }) {
  const dir = join(options.dir, name);

  if (existsSync(dir)) {
    console.error(`Error: Directory already exists: ${dir}`);
    process.exit(1);
  }

  mkdirSync(dir, { recursive: true });
  mkdirSync(join(dir, 'skills'), { recursive: true });
  mkdirSync(join(dir, 'results'), { recursive: true });

  writeFileSync(join(dir, 'experiment.yaml'), TEMPLATE);
  writeFileSync(
    join(dir, 'skills', 'my-skill.md'),
    '# My Skill\n\nYou are a helpful coding assistant.\n'
  );

  console.log(`✓ Created experiment: ${dir}/`);
  console.log(`  ${dir}/experiment.yaml   — experiment definition`);
  console.log(`  ${dir}/skills/           — system prompt variants`);
  console.log(`  ${dir}/results/          — experiment results`);
  console.log(`\nNext: edit experiment.yaml, then run:`);
  console.log(`  skill-bench run ${dir}/experiment.yaml`);
}
