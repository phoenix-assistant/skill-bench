/**
 * `skill-bench compare` — compare two runs
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ExperimentRun } from '../types.js';
import { analyze } from '../analysis.js';
import { renderTerminalReport } from '../report/terminal.js';
import { renderJsonReport } from '../report/json.js';
import { renderMarkdownReport } from '../report/markdown.js';

export function compareCommand(
  run1Path: string,
  run2Path: string,
  options: { format?: string }
) {
  let runData1: ExperimentRun;
  let runData2: ExperimentRun;

  try {
    runData1 = JSON.parse(readFileSync(resolve(run1Path), 'utf-8'));
  } catch {
    console.error(`Error: Cannot read run file: ${run1Path}`);
    process.exit(1);
  }

  try {
    runData2 = JSON.parse(readFileSync(resolve(run2Path), 'utf-8'));
  } catch {
    console.error(`Error: Cannot read run file: ${run2Path}`);
    process.exit(1);
  }

  // Merge results treating run1 as "control" variant and run2 as "treatment"
  const merged: ExperimentRun = {
    id: `compare-${runData1.id}-vs-${runData2.id}`,
    experiment: `${runData1.experiment} (comparison)`,
    started_at: runData1.started_at,
    completed_at: new Date().toISOString(),
    config: runData1.config,
    results: [
      ...runData1.results.map(r => ({ ...r, variant: `run1:${r.variant}` })),
      ...runData2.results.map(r => ({ ...r, variant: `run2:${r.variant}` })),
    ],
  };

  const report = analyze(merged);

  let output: string;
  switch (options.format) {
    case 'json':
      output = renderJsonReport(report);
      break;
    case 'markdown':
    case 'md':
      output = renderMarkdownReport(report);
      break;
    default:
      output = renderTerminalReport(report);
  }

  console.log(output);
}
