/**
 * Multiple comparison correction methods
 * Prevents inflated Type I error rates when running multiple tests
 */

export interface CorrectedResult {
  original_p: number;
  corrected_p: number;
  significant: boolean;
  method: string;
}

/**
 * Bonferroni correction
 * Most conservative: multiply each p-value by number of comparisons
 */
export function bonferroni(pValues: number[], alpha: number = 0.05): CorrectedResult[] {
  const m = pValues.length;
  return pValues.map(p => ({
    original_p: p,
    corrected_p: Math.min(p * m, 1),
    significant: p * m < alpha,
    method: 'bonferroni',
  }));
}

/**
 * Holm-Bonferroni (step-down) correction
 * Less conservative than Bonferroni, uniformly more powerful
 */
export function holm(pValues: number[], alpha: number = 0.05): CorrectedResult[] {
  const m = pValues.length;

  // Sort p-values with indices
  const indexed = pValues.map((p, i) => ({ p, i })).sort((a, b) => a.p - b.p);

  const results: CorrectedResult[] = new Array(m);
  let maxCorrected = 0;

  for (let k = 0; k < m; k++) {
    const corrected = indexed[k].p * (m - k);
    // Enforce monotonicity
    maxCorrected = Math.max(maxCorrected, corrected);
    const finalP = Math.min(maxCorrected, 1);

    results[indexed[k].i] = {
      original_p: indexed[k].p,
      corrected_p: finalP,
      significant: finalP < alpha,
      method: 'holm',
    };
  }

  return results;
}

/**
 * Benjamini-Hochberg (FDR) correction
 * Controls false discovery rate instead of family-wise error rate
 * Less conservative, more powerful for exploratory analysis
 */
export function benjaminiHochberg(pValues: number[], alpha: number = 0.05): CorrectedResult[] {
  const m = pValues.length;

  // Sort p-values with indices (descending)
  const indexed = pValues.map((p, i) => ({ p, i })).sort((a, b) => a.p - b.p);

  const results: CorrectedResult[] = new Array(m);
  let minCorrected = 1;

  // Process from largest to smallest
  for (let k = m - 1; k >= 0; k--) {
    const corrected = (indexed[k].p * m) / (k + 1);
    minCorrected = Math.min(minCorrected, corrected);
    const finalP = Math.min(minCorrected, 1);

    results[indexed[k].i] = {
      original_p: indexed[k].p,
      corrected_p: finalP,
      significant: finalP < alpha,
      method: 'benjamini-hochberg',
    };
  }

  return results;
}
