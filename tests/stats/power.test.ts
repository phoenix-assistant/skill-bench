import { describe, it, expect } from 'vitest';
import { powerAnalysis, computePower } from '../../src/stats/power.js';

describe('Power Analysis', () => {
  it('requires more samples for smaller effects', () => {
    const small = powerAnalysis(0.2, 0.05, 0.8);
    const medium = powerAnalysis(0.5, 0.05, 0.8);
    const large = powerAnalysis(0.8, 0.05, 0.8);
    expect(small.required_n).toBeGreaterThan(medium.required_n);
    expect(medium.required_n).toBeGreaterThan(large.required_n);
  });

  it('medium effect (d=0.5) needs ~64 per group', () => {
    // G*Power reference: n ≈ 64 for d=0.5, α=0.05, power=0.80
    const result = powerAnalysis(0.5, 0.05, 0.8);
    expect(result.required_n).toBeGreaterThan(50);
    expect(result.required_n).toBeLessThan(80);
  });

  it('large effect (d=0.8) needs ~26 per group', () => {
    // G*Power reference: n ≈ 26 for d=0.8, α=0.05, power=0.80
    const result = powerAnalysis(0.8, 0.05, 0.8);
    expect(result.required_n).toBeGreaterThan(20);
    expect(result.required_n).toBeLessThan(35);
  });

  it('higher power requires more samples', () => {
    const p80 = powerAnalysis(0.5, 0.05, 0.8);
    const p90 = powerAnalysis(0.5, 0.05, 0.9);
    expect(p90.required_n).toBeGreaterThan(p80.required_n);
  });

  it('computePower increases with sample size', () => {
    const p10 = computePower(10, 0.5, 0.05);
    const p50 = computePower(50, 0.5, 0.05);
    const p100 = computePower(100, 0.5, 0.05);
    expect(p50).toBeGreaterThan(p10);
    expect(p100).toBeGreaterThan(p50);
  });
});
