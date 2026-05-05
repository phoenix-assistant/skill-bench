/**
 * `skill-bench power` — power analysis
 */

import { powerAnalysis } from '../stats/power.js';

export function powerCommand(options: { effectSize?: string; alpha?: string; power?: string }) {
  const effectSize = parseFloat(options.effectSize || '0.5');
  const alpha = parseFloat(options.alpha || '0.05');
  const power = parseFloat(options.power || '0.8');

  console.log('\n📊 Power Analysis\n');
  console.log(`   Target effect size (Cohen's d): ${effectSize}`);
  console.log(`   Significance level (α): ${alpha}`);
  console.log(`   Desired power (1-β): ${power}`);
  console.log('');

  const result = powerAnalysis(effectSize, alpha, power);

  console.log(`   ➤ Required sample size: ${result.required_n} per group`);
  console.log(`     (${result.required_n * 2} total observations)`);
  if (result.achieved_power) {
    console.log(`     Achieved power: ${(result.achieved_power * 100).toFixed(1)}%`);
  }
  console.log('');

  // Show table for different effect sizes
  console.log('   Reference table (α=0.05, power=0.80):');
  console.log('   ┌─────────────────┬────────────┬──────────────┐');
  console.log('   │ Effect Size     │ N per group│ Interpretation│');
  console.log('   ├─────────────────┼────────────┼──────────────┤');

  const sizes = [
    { d: 0.2, label: 'Small' },
    { d: 0.5, label: 'Medium' },
    { d: 0.8, label: 'Large' },
    { d: 1.2, label: 'Very large' },
  ];

  for (const { d, label } of sizes) {
    const r = powerAnalysis(d, 0.05, 0.8);
    const marker = d === effectSize ? ' ←' : '';
    console.log(
      `   │ d=${d.toFixed(1)} (${label.padEnd(10)})│ ${String(r.required_n).padStart(10)} │ ${label.padEnd(12)} │${marker}`
    );
  }

  console.log('   └─────────────────┴────────────┴──────────────┘');
  console.log('');
}
