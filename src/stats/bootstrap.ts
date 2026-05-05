/**
 * Bootstrap confidence intervals
 * Non-parametric method for estimating confidence intervals
 */

export interface BootstrapResult {
  estimate: number;
  ci_lower: number;
  ci_upper: number;
  se: number;
  n_bootstrap: number;
}

/**
 * Seeded pseudo-random number generator (Mulberry32)
 * For reproducibility
 */
function mulberry32(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Resample with replacement
 */
function resample(data: number[], rng: () => number): number[] {
  const n = data.length;
  const sample = new Array(n);
  for (let i = 0; i < n; i++) {
    sample[i] = data[Math.floor(rng() * n)];
  }
  return sample;
}

/**
 * Compute percentile from sorted array
 */
function percentile(sorted: number[], p: number): number {
  const idx = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  if (lower === upper) return sorted[lower];
  return sorted[lower] * (upper - idx) + sorted[upper] * (idx - lower);
}

/**
 * Bootstrap confidence interval for a statistic
 * @param data - Input data array
 * @param statistic - Function that computes the statistic from a sample
 * @param options - Configuration options
 */
export function bootstrapCI(
  data: number[],
  statistic: (sample: number[]) => number = (s) => s.reduce((a, b) => a + b, 0) / s.length,
  options: {
    n_bootstrap?: number;
    confidence?: number;
    seed?: number;
  } = {}
): BootstrapResult {
  const { n_bootstrap = 10000, confidence = 0.95, seed = 42 } = options;

  if (data.length < 2) {
    const est = statistic(data);
    return { estimate: est, ci_lower: est, ci_upper: est, se: 0, n_bootstrap };
  }

  const rng = mulberry32(seed);
  const bootstrapStats = new Array(n_bootstrap);

  for (let i = 0; i < n_bootstrap; i++) {
    const sample = resample(data, rng);
    bootstrapStats[i] = statistic(sample);
  }

  bootstrapStats.sort((a, b) => a - b);

  const alpha = 1 - confidence;
  const ci_lower = percentile(bootstrapStats, (alpha / 2) * 100);
  const ci_upper = percentile(bootstrapStats, (1 - alpha / 2) * 100);

  const estimate = statistic(data);
  const mean = bootstrapStats.reduce((a, b) => a + b, 0) / n_bootstrap;
  const se = Math.sqrt(
    bootstrapStats.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (n_bootstrap - 1)
  );

  return { estimate, ci_lower, ci_upper, se, n_bootstrap };
}

/**
 * Bootstrap confidence interval for the difference between two means
 */
export function bootstrapDiffCI(
  sample1: number[],
  sample2: number[],
  options: {
    n_bootstrap?: number;
    confidence?: number;
    seed?: number;
  } = {}
): BootstrapResult {
  const { n_bootstrap = 10000, confidence = 0.95, seed = 42 } = options;
  const rng = mulberry32(seed);

  const bootstrapDiffs = new Array(n_bootstrap);

  for (let i = 0; i < n_bootstrap; i++) {
    const s1 = resample(sample1, rng);
    const s2 = resample(sample2, rng);
    const mean1 = s1.reduce((a, b) => a + b, 0) / s1.length;
    const mean2 = s2.reduce((a, b) => a + b, 0) / s2.length;
    bootstrapDiffs[i] = mean1 - mean2;
  }

  bootstrapDiffs.sort((a, b) => a - b);

  const alpha = 1 - confidence;
  const ci_lower = percentile(bootstrapDiffs, (alpha / 2) * 100);
  const ci_upper = percentile(bootstrapDiffs, (1 - alpha / 2) * 100);

  const estimate =
    sample1.reduce((a, b) => a + b, 0) / sample1.length -
    sample2.reduce((a, b) => a + b, 0) / sample2.length;

  const mean = bootstrapDiffs.reduce((a, b) => a + b, 0) / n_bootstrap;
  const se = Math.sqrt(
    bootstrapDiffs.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (n_bootstrap - 1)
  );

  return { estimate, ci_lower, ci_upper, se, n_bootstrap };
}
