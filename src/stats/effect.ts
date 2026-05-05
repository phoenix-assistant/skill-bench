/**
 * Effect size calculations
 * Cohen's d and interpretation
 */

export interface EffectSizeResult {
  cohens_d: number;
  label: string;
  magnitude: 'negligible' | 'small' | 'medium' | 'large' | 'very_large';
}

/**
 * Compute Cohen's d for two independent samples
 * Uses pooled standard deviation (Hedges' correction for small samples)
 */
export function cohensD(sample1: number[], sample2: number[]): EffectSizeResult {
  const n1 = sample1.length;
  const n2 = sample2.length;

  if (n1 < 2 || n2 < 2) {
    return { cohens_d: 0, label: 'negligible', magnitude: 'negligible' };
  }

  const mean1 = sample1.reduce((a, b) => a + b, 0) / n1;
  const mean2 = sample2.reduce((a, b) => a + b, 0) / n2;

  const var1 = sample1.reduce((sum, x) => sum + (x - mean1) ** 2, 0) / (n1 - 1);
  const var2 = sample2.reduce((sum, x) => sum + (x - mean2) ** 2, 0) / (n2 - 1);

  // Pooled standard deviation
  const pooledSD = Math.sqrt(((n1 - 1) * var1 + (n2 - 1) * var2) / (n1 + n2 - 2));

  if (pooledSD === 0) {
    return { cohens_d: 0, label: 'negligible', magnitude: 'negligible' };
  }

  // Hedges' g correction factor for small samples
  const correctionFactor = 1 - 3 / (4 * (n1 + n2) - 9);
  const d = ((mean1 - mean2) / pooledSD) * correctionFactor;

  const absD = Math.abs(d);
  let label: string;
  let magnitude: EffectSizeResult['magnitude'];

  if (absD < 0.2) {
    label = 'negligible';
    magnitude = 'negligible';
  } else if (absD < 0.5) {
    label = 'small';
    magnitude = 'small';
  } else if (absD < 0.8) {
    label = 'medium';
    magnitude = 'medium';
  } else if (absD < 1.2) {
    label = 'large';
    magnitude = 'large';
  } else {
    label = 'very large';
    magnitude = 'very_large';
  }

  return { cohens_d: d, label, magnitude };
}
