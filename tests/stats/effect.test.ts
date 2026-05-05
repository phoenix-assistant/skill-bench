import { describe, it, expect } from 'vitest';
import { cohensD } from '../../src/stats/effect.js';

describe("Cohen's d", () => {
  it('returns 0 for identical samples', () => {
    const a = [1, 2, 3, 4, 5];
    const b = [1, 2, 3, 4, 5];
    const result = cohensD(a, b);
    expect(result.cohens_d).toBeCloseTo(0, 5);
    expect(result.magnitude).toBe('negligible');
  });

  it('detects large effect', () => {
    // Means differ by ~2 SDs
    const a = [10, 11, 12, 13, 14];
    const b = [16, 17, 18, 19, 20];
    const result = cohensD(a, b);
    expect(Math.abs(result.cohens_d)).toBeGreaterThan(0.8);
    expect(['large', 'very_large']).toContain(result.magnitude);
  });

  it('categorizes correctly', () => {
    // Small effect: means differ by ~0.3 SD
    const a = Array.from({ length: 30 }, (_, i) => 50 + (i % 5));
    const b = Array.from({ length: 30 }, (_, i) => 51 + (i % 5));
    const result = cohensD(a, b);
    expect(['negligible', 'small', 'medium']).toContain(result.magnitude);
  });

  it('applies Hedges correction for small samples', () => {
    const a = [1, 2, 3];
    const b = [4, 5, 6];
    const result = cohensD(a, b);
    // With Hedges correction, d should be slightly smaller than raw
    // Raw d ≈ -3, corrected should be < 3 in absolute value
    expect(Math.abs(result.cohens_d)).toBeLessThan(3);
  });
});
