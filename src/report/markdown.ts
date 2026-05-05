/**
 * Markdown report for PRs and documentation
 */

import type { ReportData } from '../types.js';

export function renderMarkdownReport(data: ReportData): string {
  const lines: string[] = [];

  lines.push(`# ${data.experiment}`);
  if (data.description) lines.push(`\n> ${data.description}`);
  lines.push(`\n**Run ID:** \`${data.run_id}\` | **Date:** ${data.timestamp}\n`);

  // Variant Summary
  lines.push('## Variant Summary\n');
  lines.push('| Variant | N | Completion | Tokens (μ±σ) | Latency (μ±σ) | Errors |');
  lines.push('|---------|---|-----------|-------------|--------------|--------|');

  for (const vs of data.variant_stats) {
    lines.push(
      `| ${vs.variant} | ${vs.n} | ${(vs.completion_rate * 100).toFixed(1)}% | ${vs.mean_tokens.toFixed(0)}±${vs.std_tokens.toFixed(0)} | ${vs.mean_latency_ms.toFixed(0)}±${vs.std_latency_ms.toFixed(0)}ms | ${(vs.error_rate * 100).toFixed(1)}% |`
    );
  }

  // Comparisons
  if (data.comparisons.length > 0) {
    lines.push('\n## Statistical Comparisons\n');
    lines.push('| Metric | Comparison | Δ% | p-value | Sig | Effect Size | 95% CI |');
    lines.push('|--------|-----------|-----|---------|-----|-------------|--------|');

    for (const comp of data.comparisons) {
      const delta = comp.percent_change >= 0 ? `+${comp.percent_change.toFixed(1)}%` : `${comp.percent_change.toFixed(1)}%`;
      const pStr = comp.p_value < 0.001 ? '<0.001' : comp.p_value.toFixed(4);
      const sig = comp.significance_level === 'ns' ? 'ns' : comp.significance_level;

      lines.push(
        `| ${comp.metric} | ${comp.control}→${comp.treatment} | ${delta} | ${pStr} | ${sig} | ${comp.effect_size.toFixed(2)} (${comp.effect_label}) | [${comp.ci_lower.toFixed(2)}, ${comp.ci_upper.toFixed(2)}] |`
      );
    }

    lines.push('\n---');
    lines.push('*Significance: \\* p<0.05, \\*\\* p<0.01, \\*\\*\\* p<0.001*');
  }

  lines.push('');
  return lines.join('\n');
}
