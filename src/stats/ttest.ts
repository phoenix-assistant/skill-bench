/**
 * Welch's t-test implementation
 * For comparing means of two independent samples with unequal variances
 */

/**
 * Compute the regularized incomplete beta function I_x(a, b)
 * Used for computing p-values from t-distribution
 */
function betaIncomplete(x: number, a: number, b: number): number {
  if (x === 0) return 0;
  if (x === 1) return 1;

  // Use continued fraction (Lentz's method)
  const maxIter = 200;
  const eps = 1e-14;

  const lnBeta = lnGamma(a) + lnGamma(b) - lnGamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lnBeta) / a;

  // Modified Lentz's algorithm
  let f = 1;
  let c = 1;
  let d = 1 - (a + b) * x / (a + 1);
  if (Math.abs(d) < 1e-30) d = 1e-30;
  d = 1 / d;
  f = d;

  for (let i = 1; i <= maxIter; i++) {
    const m = i;
    // Even step
    let numerator = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 + numerator * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + numerator / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    f *= c * d;

    // Odd step
    numerator = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 + numerator * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + numerator / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const delta = c * d;
    f *= delta;

    if (Math.abs(delta - 1) < eps) break;
  }

  return front * f;
}

/**
 * Log-gamma function (Lanczos approximation)
 */
function lnGamma(z: number): number {
  const g = 7;
  const coef = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];

  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  }

  z -= 1;
  let x = coef[0];
  for (let i = 1; i < g + 2; i++) {
    x += coef[i] / (z + i);
  }
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/**
 * CDF of Student's t-distribution
 */
export function tCDF(t: number, df: number): number {
  const x = df / (df + t * t);
  const ibeta = betaIncomplete(x, df / 2, 0.5);
  const p = ibeta / 2;

  if (t >= 0) {
    return 1 - p;
  } else {
    return p;
  }
}

/**
 * Two-tailed p-value from t-statistic and degrees of freedom
 */
export function tTestPValue(t: number, df: number): number {
  return 2 * (1 - tCDF(Math.abs(t), df));
}

export interface TTestResult {
  t_statistic: number;
  degrees_of_freedom: number;
  p_value: number;
  mean_diff: number;
  se_diff: number;
  significant_01: boolean;
  significant_05: boolean;
  significant_001: boolean;
}

/**
 * Welch's t-test for two independent samples with unequal variances
 */
export function welchTTest(sample1: number[], sample2: number[]): TTestResult {
  const n1 = sample1.length;
  const n2 = sample2.length;

  if (n1 < 2 || n2 < 2) {
    throw new Error('Each sample must have at least 2 observations');
  }

  const mean1 = sample1.reduce((a, b) => a + b, 0) / n1;
  const mean2 = sample2.reduce((a, b) => a + b, 0) / n2;

  const var1 = sample1.reduce((sum, x) => sum + (x - mean1) ** 2, 0) / (n1 - 1);
  const var2 = sample2.reduce((sum, x) => sum + (x - mean2) ** 2, 0) / (n2 - 1);

  const se1 = var1 / n1;
  const se2 = var2 / n2;
  const se_diff = Math.sqrt(se1 + se2);

  if (se_diff === 0) {
    return {
      t_statistic: 0,
      degrees_of_freedom: n1 + n2 - 2,
      p_value: 1,
      mean_diff: mean1 - mean2,
      se_diff: 0,
      significant_01: false,
      significant_05: false,
      significant_001: false,
    };
  }

  const t = (mean1 - mean2) / se_diff;

  // Welch-Satterthwaite degrees of freedom
  const df = (se1 + se2) ** 2 / (se1 ** 2 / (n1 - 1) + se2 ** 2 / (n2 - 1));

  const p_value = tTestPValue(t, df);

  return {
    t_statistic: t,
    degrees_of_freedom: df,
    p_value,
    mean_diff: mean1 - mean2,
    se_diff,
    significant_01: p_value < 0.01,
    significant_05: p_value < 0.05,
    significant_001: p_value < 0.001,
  };
}
