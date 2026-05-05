/**
 * `skill-bench report` — generate report from results
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { ExperimentRun } from '../types.js';
import { analyze } from '../analysis.js';
import { renderTerminalReport } from '../report/terminal.js';
import { renderJsonReport } from '../report/json.js';
import { renderMarkdownReport } from '../report/markdown.js';

export function reportCommand(
  experimentPath: string,
  options: { format?: string; run?: string; output?: string }
) {
  const absPath = resolve(experimentPath);
  const basePath = dirname(absPath);
  const resultsDir = join(basePath, 'results');

  let runData: ExperimentRun;

  if (options.run) {
    // Load specific run
    const runPath = join(resultsDir, `${options.run}.json`);
    try {
      runData = JSON.parse(readFileSync(runPath, 'utf-8'));
    } catch {
      console.error(`Error: Cannot find run ${options.run} at ${runPath}`);
      process.exit(1);
    }
  } else {
    // Load latest run
    let files: string[];
    try {
      files = readdirSync(resultsDir).filter(f => f.endsWith('.json')).sort();
    } catch {
      console.error(`Error: No results directory found at ${resultsDir}`);
      process.exit(1);
    }
    if (files.length === 0) {
      console.error('Error: No results found. Run an experiment first.');
      process.exit(1);
    }
    const latest = files[files.length - 1];
    runData = JSON.parse(readFileSync(join(resultsDir, latest), 'utf-8'));
  }

  const report = analyze(runData);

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

  if (options.output) {
    writeFileSync(options.output, output);
    console.log(`Report saved to: ${options.output}`);
  } else {
    console.log(output);
  }
}
