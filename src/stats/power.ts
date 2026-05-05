/**
 * Statistical power analysis
 * Determines required sample size for detecting effects
 */

import { tCDF } from './ttest.js';

export interface PowerResult {
  required_n: number;
  effect_size: number;
  alpha: number;
  power: number;
  achieved_power?: number;
}

/**
 * Inverse normal CDF (probit function)
 * Rational approximation by Peter Acklam
 */
function normalQuantile(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p === 0.5) return 0;

  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.383577518672690e2, -3.066479806614716e1, 2.506628277459239e0,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838e0,
    -2.549732539343734e0, 4.374664141464968e0, 2.938163982698783e0,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996e0,
    3.754408661907416e0,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  let q: number, r: number;

  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  } else if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
}

/**
 * Compute statistical power for a two-sample t-test
 */
export function computePower(n: number, effectSize: number, alpha: number): number {
  const df = 2 * n - 2;
  // Critical value from t-distribution (two-tailed)
  // Approximate using normal for large df
  const zAlpha = normalQuantile(1 - alpha / 2);
  const noncentrality = effectSize * Math.sqrt(n / 2);
  
  // Power = P(|T| > t_crit | non-central t)
  // Approximate with normal
  const power = 1 - normalCDF(zAlpha - noncentrality) + normalCDF(-zAlpha - noncentrality);
  return power;
}

function normalCDF(z: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.sqrt(2);
  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

  return 0.5 * (1.0 + sign * y);
}

/**
 * Find required sample size (per group) for desired power
 * Uses iterative search
 */
export function powerAnalysis(
  effectSize: number,
  alpha: number = 0.05,
  power: number = 0.8
): PowerResult {
  if (effectSize <= 0) {
    return { required_n: Infinity, effect_size: effectSize, alpha, power };
  }

  // Binary search for required n
  let lo = 2;
  let hi = 10000;

  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const achievedPower = computePower(mid, effectSize, alpha);
    if (achievedPower >= power) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }

  const achievedPower = computePower(lo, effectSize, alpha);

  return {
    required_n: lo,
    effect_size: effectSize,
    alpha,
    power,
    achieved_power: achievedPower,
  };
}
