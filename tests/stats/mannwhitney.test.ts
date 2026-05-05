import { describe, it, expect } from 'vitest';
import { mannWhitneyU } from '../../src/stats/mannwhitney.js';

describe('Mann-Whitney U test', () => {
  it('returns non-significant for identical samples', () => {
    const a = [1, 2, 3, 4, 5];
    const b = [1, 2, 3, 4, 5];
    const result = mannWhitneyU(a, b);
    expect(result.p_value).toBeGreaterThan(0.05);
  });

  it('detects significant difference for clearly separated groups', () => {
    const a = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const b = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
    const result = mannWhitneyU(a, b);
    expect(result.p_value).toBeLessThan(0.01);
    expect(result.significant_01).toBe(true);
  });

  it('handles ties correctly', () => {
    const a = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
    const b = [3, 3, 4, 4, 5, 5, 6, 6, 7, 7];
    const result = mannWhitneyU(a, b);
    expect(result.p_value).toBeLessThan(0.05);
  });

  it('U statistic is bounded correctly', () => {
    const a = [1, 2, 3, 4, 5];
    const b = [6, 7, 8, 9, 10];
    const result = mannWhitneyU(a, b);
    // U should be between 0 and n1*n2
    expect(result.U).toBeGreaterThanOrEqual(0);
    expect(result.U).toBeLessThanOrEqual(a.length * b.length);
  });

  it('rank-biserial correlation is between -1 and 1', () => {
    const a = [1, 3, 5, 7, 9];
    const b = [2, 4, 6, 8, 10];
    const result = mannWhitneyU(a, b);
    expect(result.rank_biserial).toBeGreaterThanOrEqual(-1);
    expect(result.rank_biserial).toBeLessThanOrEqual(1);
  });
});
