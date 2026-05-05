/**
 * Terminal report output with colored tables and significance indicators
 */

import type { ReportData, ComparisonResult, VariantStats } from '../types.js';

// Minimal chalk-like coloring (avoids ESM import issues)
const hasColor = process.stdout.isTTY !== false;
const c = {
  bold: (s: string) => hasColor ? `\x1b[1m${s}\x1b[0m` : s,
  green: (s: string) => hasColor ? `\x1b[32m${s}\x1b[0m` : s,
  red: (s: string) => hasColor ? `\x1b[31m${s}\x1b[0m` : s,
  yellow: (s: string) => hasColor ? `\x1b[33m${s}\x1b[0m` : s,
  cyan: (s: string) => hasColor ? `\x1b[36m${s}\x1b[0m` : s,
  dim: (s: string) => hasColor ? `\x1b[2m${s}\x1b[0m` : s,
  gray: (s: string) => hasColor ? `\x1b[90m${s}\x1b[0m` : s,
};

function pad(s: string, width: number, align: 'left' | 'right' = 'left'): string {
  // Strip ANSI for width calculation
  const stripped = s.replace(/\x1b\[[0-9;]*m/g, '');
  const padLen = Math.max(0, width - stripped.length);
  if (align === 'right') return ' '.repeat(padLen) + s;
  return s + ' '.repeat(padLen);
}

function sigStars(level: string): string {
  switch (level) {
    case '***': return c.green('***');
    case '**': return c.green('**');
    case '*': return c.yellow('*');
    default: return c.dim('ns');
  }
}

/**
 * Render terminal report
 */
export function renderTerminalReport(data: ReportData): string {
  const lines: string[] = [];

  lines.push('');
  lines.push(c.bold(`═══ ${data.experiment} ═══`));
  if (data.description) lines.push(c.dim(data.description));
  lines.push(c.dim(`Run: ${data.run_id} | ${data.timestamp}`));
  lines.push('');

  // Variant summary table
  lines.push(c.bold('┌─ Variant Summary'));
  lines.push('│');

  const headers = ['Variant', 'N', 'Completion', 'Tokens (μ±σ)', 'Latency (μ±σ)', 'Errors'];
  const widths = [18, 5, 12, 18, 18, 8];

  lines.push('│  ' + headers.map((h, i) => pad(c.bold(h), widths[i])).join(' '));
  lines.push('│  ' + widths.map(w => '─'.repeat(w)).join(' '));

  for (const vs of data.variant_stats) {
    const row = [
      pad(vs.variant, widths[0]),
      pad(String(vs.n), widths[1], 'right'),
      pad(`${(vs.completion_rate * 100).toFixed(1)}%`, widths[2], 'right'),
      pad(`${vs.mean_tokens.toFixed(0)}±${vs.std_tokens.toFixed(0)}`, widths[3], 'right'),
      pad(`${vs.mean_latency_ms.toFixed(0)}±${vs.std_latency_ms.toFixed(0)}ms`, widths[4], 'right'),
      pad(`${(vs.error_rate * 100).toFixed(1)}%`, widths[5], 'right'),
    ];
    lines.push('│  ' + row.join(' '));
  }

  lines.push('│');
  lines.push('└─');
  lines.push('');

  // Comparisons
  if (data.comparisons.length > 0) {
    lines.push(c.bold('┌─ Statistical Comparisons'));
    lines.push('│');

    const cHeaders = ['Metric', 'Control→Treatment', 'Δ', 'p-value', 'Sig', 'Effect', 'CI 95%'];
    const cWidths = [12, 22, 10, 10, 5, 14, 22];

    lines.push('│  ' + cHeaders.map((h, i) => pad(c.bold(h), cWidths[i])).join(' '));
    lines.push('│  ' + cWidths.map(w => '─'.repeat(w)).join(' '));

    for (const comp of data.comparisons) {
      const deltaStr = comp.percent_change >= 0
        ? c.green(`+${comp.percent_change.toFixed(1)}%`)
        : c.red(`${comp.percent_change.toFixed(1)}%`);

      const pStr = comp.p_value < 0.001 ? '<0.001' : comp.p_value.toFixed(4);
      const effectStr = `${comp.effect_size.toFixed(2)} (${comp.effect_label})`;
      const ciStr = `[${comp.ci_lower.toFixed(2)}, ${comp.ci_upper.toFixed(2)}]`;

      const row = [
        pad(comp.metric, cWidths[0]),
        pad(`${comp.control}→${comp.treatment}`, cWidths[1]),
        pad(deltaStr, cWidths[2], 'right'),
        pad(pStr, cWidths[3], 'right'),
        pad(sigStars(comp.significance_level), cWidths[4]),
        pad(effectStr, cWidths[5]),
        pad(ciStr, cWidths[6]),
      ];
      lines.push('│  ' + row.join(' '));
    }

    lines.push('│');
    lines.push(c.dim('│  Significance: * p<0.05  ** p<0.01  *** p<0.001  ns = not significant'));
    lines.push('└─');
  }

  lines.push('');
  return lines.join('\n');
}
