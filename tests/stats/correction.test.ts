import { describe, it, expect } from 'vitest';
import { bonferroni, holm, benjaminiHochberg } from '../../src/stats/correction.js';

describe('Multiple Comparison Correction', () => {
  describe('Bonferroni', () => {
    it('multiplies p-values by number of tests', () => {
      const results = bonferroni([0.01, 0.03, 0.04]);
      expect(results[0].corrected_p).toBeCloseTo(0.03);
      expect(results[1].corrected_p).toBeCloseTo(0.09);
      expect(results[2].corrected_p).toBeCloseTo(0.12);
    });

    it('caps at 1.0', () => {
      const results = bonferroni([0.5, 0.6]);
      expect(results[0].corrected_p).toBe(1);
      expect(results[1].corrected_p).toBe(1);
    });
  });

  describe('Holm', () => {
    it('is less conservative than Bonferroni', () => {
      const pValues = [0.01, 0.03, 0.04, 0.05];
      const bonf = bonferroni(pValues);
      const holmRes = holm(pValues);
      // Holm should have at least as many significant results
      const bonfSig = bonf.filter(r => r.significant).length;
      const holmSig = holmRes.filter(r => r.significant).length;
      expect(holmSig).toBeGreaterThanOrEqual(bonfSig);
    });

    it('enforces monotonicity', () => {
      const results = holm([0.01, 0.04, 0.03]);
      // After sorting and correction, should be monotone
      const sorted = [...results].sort((a, b) => a.original_p - b.original_p);
      for (let i = 1; i < sorted.length; i++) {
        expect(sorted[i].corrected_p).toBeGreaterThanOrEqual(sorted[i - 1].corrected_p);
      }
    });
  });

  describe('Benjamini-Hochberg', () => {
    it('is less conservative than Holm for many tests', () => {
      const pValues = [0.001, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.1, 0.2, 0.5];
      const holmRes = holm(pValues);
      const bhRes = benjaminiHochberg(pValues);
      const holmSig = holmRes.filter(r => r.significant).length;
      const bhSig = bhRes.filter(r => r.significant).length;
      expect(bhSig).toBeGreaterThanOrEqual(holmSig);
    });
  });
});
