/**
 * GitHub Action entry point
 * Note: This is a simplified stub. For production use,
 * compile with ncc and include full dependencies.
 */

import { execSync } from 'node:child_process';

const experiment = process.env.INPUT_EXPERIMENT || '';
const trials = process.env.INPUT_TRIALS || '30';
const provider = process.env.INPUT_PROVIDER || 'anthropic';
const model = process.env.INPUT_MODEL || 'claude-sonnet-4-20250514';
const apiKey = process.env.INPUT_API_KEY || '';

if (provider === 'anthropic') {
  process.env.ANTHROPIC_API_KEY = apiKey;
} else {
  process.env.OPENAI_API_KEY = apiKey;
}

try {
  // Run experiment
  execSync(
    `npx @phoenixaihub/skill-bench run ${experiment} --trials ${trials} --provider ${provider} --model ${model}`,
    { stdio: 'inherit' }
  );

  // Generate markdown report
  const report = execSync(
    `npx @phoenixaihub/skill-bench report ${experiment} --format markdown`,
    { encoding: 'utf-8' }
  );

  // Set outputs
  console.log(`::set-output name=report::${report.replace(/\n/g, '%0A')}`);

  // Check for regressions
  const failOnRegression = process.env.INPUT_FAIL_ON_REGRESSION === 'true';
  if (failOnRegression && report.includes('***')) {
    console.log('::set-output name=significant::true');
    // Don't fail — let the PR reviewer decide
    console.log('⚠️  Statistically significant changes detected. Review the report.');
  } else {
    console.log('::set-output name=significant::false');
  }
} catch (error: any) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
