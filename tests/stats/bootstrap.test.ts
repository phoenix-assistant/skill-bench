import { describe, it, expect } from 'vitest';
import { bootstrapCI, bootstrapDiffCI } from '../../src/stats/bootstrap.js';

describe('Bootstrap CI', () => {
  it('CI contains the true mean for normal-ish data', () => {
    const data = Array.from({ length: 100 }, (_, i) => 50 + (i % 10) - 5);
    const result = bootstrapCI(data);
    expect(result.ci_lower).toBeLessThan(result.estimate);
    expect(result.ci_upper).toBeGreaterThan(result.estimate);
  });

  it('CI is narrower for larger samples', () => {
    const small = Array.from({ length: 10 }, () => Math.random() * 100);
    const large = Array.from({ length: 1000 }, () => Math.random() * 100);
    const ciSmall = bootstrapCI(small, undefined, { seed: 1 });
    const ciLarge = bootstrapCI(large, undefined, { seed: 1 });
    const widthSmall = ciSmall.ci_upper - ciSmall.ci_lower;
    const widthLarge = ciLarge.ci_upper - ciLarge.ci_lower;
    expect(widthLarge).toBeLessThan(widthSmall);
  });

  it('bootstrapDiffCI detects real difference', () => {
    const a = Array.from({ length: 50 }, (_, i) => 100 + (i % 10));
    const b = Array.from({ length: 50 }, (_, i) => 110 + (i % 10));
    const result = bootstrapDiffCI(b, a);
    // b - a should be around +10
    expect(result.estimate).toBeCloseTo(10, 0);
    expect(result.ci_lower).toBeGreaterThan(0);
  });

  it('reproduces with same seed', () => {
    const data = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const r1 = bootstrapCI(data, undefined, { seed: 42 });
    const r2 = bootstrapCI(data, undefined, { seed: 42 });
    expect(r1.ci_lower).toBe(r2.ci_lower);
    expect(r1.ci_upper).toBe(r2.ci_upper);
  });
});
