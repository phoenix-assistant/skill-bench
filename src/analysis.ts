/**
 * Analysis engine — computes variant stats and comparisons from raw results
 */

import type { ExperimentRun, VariantStats, ComparisonResult, ReportData } from './types.js';
import { welchTTest } from './stats/ttest.js';
import { mannWhitneyU } from './stats/mannwhitney.js';
import { bootstrapDiffCI } from './stats/bootstrap.js';
import { cohensD } from './stats/effect.js';
import { holm } from './stats/correction.js';

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function std(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((sum, x) => sum + (x - m) ** 2, 0) / (arr.length - 1));
}

/**
 * Compute per-variant statistics
 */
export function computeVariantStats(run: ExperimentRun): VariantStats[] {
  const variants = [...new Set(run.results.map(r => r.variant))];

  return variants.map(variant => {
    const results = run.results.filter(r => r.variant === variant);
    const n = results.length;
    const completed = results.filter(r => r.completed);
    const tokens = results.map(r => r.tokens_used).filter(t => t > 0);
    const latencies = results.map(r => r.latency_ms).filter(l => l > 0);
    const errors = results.filter(r => !!r.error);
    const scores = results.map(r => r.score).filter((s): s is number => s !== undefined);

    return {
      variant,
      n,
      completion_rate: n > 0 ? completed.length / n : 0,
      mean_tokens: mean(tokens),
      std_tokens: std(tokens),
      mean_latency_ms: mean(latencies),
      std_latency_ms: std(latencies),
      error_rate: n > 0 ? errors.length / n : 0,
      mean_score: scores.length > 0 ? mean(scores) : undefined,
      std_score: scores.length > 0 ? std(scores) : undefined,
    };
  });
}

function sigLevel(p: number): '*' | '**' | '***' | 'ns' {
  if (p < 0.001) return '***';
  if (p < 0.01) return '**';
  if (p < 0.05) return '*';
  return 'ns';
}

/**
 * Compare two variants on a metric
 */
function compareMetric(
  controlData: number[],
  treatmentData: number[],
  metric: string,
  controlName: string,
  treatmentName: string
): ComparisonResult | null {
  if (controlData.length < 2 || treatmentData.length < 2) return null;

  const controlMean = mean(controlData);
  const treatmentMean = mean(treatmentData);
  const difference = treatmentMean - controlMean;
  const percentChange = controlMean !== 0 ? (difference / controlMean) * 100 : 0;

  // Welch's t-test
  const ttest = welchTTest(controlData, treatmentData);

  // Bootstrap CI for the difference
  const bootstrap = bootstrapDiffCI(treatmentData, controlData, { n_bootstrap: 5000 });

  // Effect size
  const effect = cohensD(controlData, treatmentData);

  return {
    metric,
    control: controlName,
    treatment: treatmentName,
    control_mean: controlMean,
    treatment_mean: treatmentMean,
    difference,
    percent_change: percentChange,
    p_value: ttest.p_value,
    significant: ttest.p_value < 0.05,
    significance_level: sigLevel(ttest.p_value),
    ci_lower: bootstrap.ci_lower,
    ci_upper: bootstrap.ci_upper,
    effect_size: effect.cohens_d,
    effect_label: effect.label,
    test_used: 'welch_t',
  };
}

/**
 * Generate full analysis report
 */
export function analyze(run: ExperimentRun): ReportData {
  const variantStats = computeVariantStats(run);
  const variants = [...new Set(run.results.map(r => r.variant))];
  const comparisons: ComparisonResult[] = [];

  // Compare all pairs (first variant is control)
  const control = variants[0];
  for (let i = 1; i < variants.length; i++) {
    const treatment = variants[i];
    const controlResults = run.results.filter(r => r.variant === control);
    const treatmentResults = run.results.filter(r => r.variant === treatment);

    // Token comparison
    const controlTokens = controlResults.map(r => r.tokens_used).filter(t => t > 0);
    const treatmentTokens = treatmentResults.map(r => r.tokens_used).filter(t => t > 0);
    const tokenComp = compareMetric(controlTokens, treatmentTokens, 'tokens', control, treatment);
    if (tokenComp) comparisons.push(tokenComp);

    // Latency comparison
    const controlLatency = controlResults.map(r => r.latency_ms).filter(l => l > 0);
    const treatmentLatency = treatmentResults.map(r => r.latency_ms).filter(l => l > 0);
    const latencyComp = compareMetric(controlLatency, treatmentLatency, 'latency', control, treatment);
    if (latencyComp) comparisons.push(latencyComp);

    // Score comparison (if available)
    const controlScores = controlResults.map(r => r.score).filter((s): s is number => s !== undefined);
    const treatmentScores = treatmentResults.map(r => r.score).filter((s): s is number => s !== undefined);
    const scoreComp = compareMetric(controlScores, treatmentScores, 'score', control, treatment);
    if (scoreComp) comparisons.push(scoreComp);
  }

  // Apply multiple comparison correction
  if (comparisons.length > 1) {
    const pValues = comparisons.map(c => c.p_value);
    const corrected = holm(pValues);
    for (let i = 0; i < comparisons.length; i++) {
      comparisons[i].p_value = corrected[i].corrected_p;
      comparisons[i].significant = corrected[i].significant;
      comparisons[i].significance_level = sigLevel(corrected[i].corrected_p);
    }
  }

  return {
    experiment: run.experiment,
    run_id: run.id,
    timestamp: run.completed_at || run.started_at,
    variant_stats: variantStats,
    comparisons,
  };
}
