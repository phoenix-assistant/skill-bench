import { describe, it, expect } from 'vitest';
import { welchTTest } from '../../src/stats/ttest.js';

describe('Welch\'s t-test', () => {
  it('returns non-significant for identical samples', () => {
    const a = [1, 2, 3, 4, 5];
    const b = [1, 2, 3, 4, 5];
    const result = welchTTest(a, b);
    expect(result.t_statistic).toBeCloseTo(0, 5);
    expect(result.p_value).toBeCloseTo(1, 1);
    expect(result.significant_05).toBe(false);
  });

  it('detects significant difference for clearly different samples', () => {
    const a = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
    const b = [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
    const result = welchTTest(a, b);
    expect(result.t_statistic).toBeLessThan(-5);
    expect(result.p_value).toBeLessThan(0.001);
    expect(result.significant_001).toBe(true);
  });

  it('handles unequal sample sizes', () => {
    const a = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const b = [5, 6, 7];
    const result = welchTTest(a, b);
    expect(result.degrees_of_freedom).toBeGreaterThan(2);
    expect(typeof result.p_value).toBe('number');
  });

  it('handles unequal variances', () => {
    // Group 1: low variance, mean ~5
    const a = [4.9, 5.0, 5.1, 5.0, 4.9, 5.1, 5.0, 5.0, 4.9, 5.1];
    // Group 2: high variance, mean ~5
    const b = [1, 2, 3, 5, 7, 8, 9, 3, 5, 7];
    const result = welchTTest(a, b);
    // Means are similar so shouldn't be significant
    expect(result.p_value).toBeGreaterThan(0.05);
  });

  it('matches scipy reference: known t-test case', () => {
    // scipy.stats.ttest_ind([1,2,3,4,5], [2,3,4,5,6], equal_var=False)
    // t=-1.0, p=0.3434 (approx)
    const a = [1, 2, 3, 4, 5];
    const b = [2, 3, 4, 5, 6];
    const result = welchTTest(a, b);
    expect(result.t_statistic).toBeCloseTo(-1.0, 4);
    expect(result.p_value).toBeCloseTo(0.347, 1); // approximate
  });

  it('throws for sample size < 2', () => {
    expect(() => welchTTest([1], [2, 3, 4])).toThrow();
  });
});
