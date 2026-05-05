/**
 * Mann-Whitney U test implementation
 * Non-parametric test for comparing two independent samples
 * Better than t-test when data is ordinal or non-normally distributed
 */

export interface MannWhitneyResult {
  U: number;
  z: number;
  p_value: number;
  rank_biserial: number;
  significant_05: boolean;
  significant_01: boolean;
}

/**
 * Normal CDF approximation (Abramowitz and Stegun)
 */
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
 * Assign ranks to combined samples (handles ties via average rank)
 */
function rankData(combined: { value: number; group: number }[]): number[] {
  const sorted = combined
    .map((item, idx) => ({ ...item, originalIdx: idx }))
    .sort((a, b) => a.value - b.value);

  const ranks = new Array(combined.length);
  let i = 0;

  while (i < sorted.length) {
    let j = i;
    // Find group of ties
    while (j < sorted.length && sorted[j].value === sorted[i].value) {
      j++;
    }
    // Average rank for ties
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) {
      ranks[sorted[k].originalIdx] = avgRank;
    }
    i = j;
  }

  return ranks;
}

/**
 * Mann-Whitney U test (two-tailed)
 * Uses normal approximation with continuity correction for n > 20
 */
export function mannWhitneyU(sample1: number[], sample2: number[]): MannWhitneyResult {
  const n1 = sample1.length;
  const n2 = sample2.length;

  if (n1 < 1 || n2 < 1) {
    throw new Error('Each sample must have at least 1 observation');
  }

  // Combine samples with group labels
  const combined = [
    ...sample1.map(v => ({ value: v, group: 1 })),
    ...sample2.map(v => ({ value: v, group: 2 })),
  ];

  const ranks = rankData(combined);

  // Sum of ranks for group 1
  const R1 = ranks.slice(0, n1).reduce((a, b) => a + b, 0);

  // U statistic
  const U1 = R1 - (n1 * (n1 + 1)) / 2;
  const U2 = n1 * n2 - U1;
  const U = Math.min(U1, U2);

  // Normal approximation
  const meanU = (n1 * n2) / 2;
  const stdU = Math.sqrt((n1 * n2 * (n1 + n2 + 1)) / 12);

  // Tie correction
  const allValues = combined.map(c => c.value).sort((a, b) => a - b);
  let tieCorrection = 0;
  let idx = 0;
  while (idx < allValues.length) {
    let end = idx;
    while (end < allValues.length && allValues[end] === allValues[idx]) end++;
    const t = end - idx;
    if (t > 1) {
      tieCorrection += t * t * t - t;
    }
    idx = end;
  }

  const N = n1 + n2;
  const correctedStd = Math.sqrt(
    (n1 * n2 / 12) * (N + 1 - tieCorrection / (N * (N - 1)))
  );

  const effectiveStd = correctedStd > 0 ? correctedStd : stdU;

  // z-score with continuity correction
  const z = effectiveStd > 0 ? (Math.abs(U1 - meanU) - 0.5) / effectiveStd : 0;
  const p_value = 2 * (1 - normalCDF(Math.abs(z)));

  // Rank-biserial correlation (effect size)
  const rank_biserial = 1 - (2 * U) / (n1 * n2);

  return {
    U,
    z,
    p_value: Math.min(p_value, 1),
    rank_biserial,
    significant_05: p_value < 0.05,
    significant_01: p_value < 0.01,
  };
}
