# Statistical Methods

## Overview

skill-bench uses well-established statistical methods to determine whether differences between prompt variants are real (not just random noise).

## Welch's t-test

The primary test for comparing continuous metrics (tokens, latency, scores).

**When to use:** Continuous data, approximately normal distribution, comparing two groups.

**Key properties:**
- Does NOT assume equal variances (unlike Student's t-test)
- Uses Welch-Satterthwaite degrees of freedom approximation
- Two-tailed (detects differences in either direction)

**Formula:**
```
t = (x̄₁ - x̄₂) / √(s₁²/n₁ + s₂²/n₂)
df = (s₁²/n₁ + s₂²/n₂)² / [(s₁²/n₁)²/(n₁-1) + (s₂²/n₂)²/(n₂-1)]
```

## Mann-Whitney U Test

Non-parametric alternative when data is ordinal or non-normally distributed.

**When to use:** Ordinal data, heavily skewed distributions, small samples where normality is questionable.

**Key properties:**
- Rank-based (doesn't assume any distribution)
- Uses normal approximation with continuity correction
- Tie correction applied

## Bootstrap Confidence Intervals

Non-parametric method for estimating uncertainty.

**How it works:**
1. Resample data with replacement (10,000 times)
2. Compute statistic on each resample
3. Take 2.5th and 97.5th percentiles for 95% CI

**Interpretation:** If the CI for a difference doesn't include 0, the effect is likely real.

## Cohen's d (with Hedges' Correction)

Standardized effect size — how large is the difference in practical terms?

**Formula:**
```
d = (x̄₁ - x̄₂) / s_pooled × correction_factor
correction_factor = 1 - 3/(4(n₁+n₂) - 9)
```

**Interpretation:**
| d | Interpretation |
|---|---|
| < 0.2 | Negligible |
| 0.2 – 0.5 | Small |
| 0.5 – 0.8 | Medium |
| > 0.8 | Large |

## Multiple Comparison Correction (Holm-Bonferroni)

When comparing multiple metrics across variants, p-values inflate. Holm's step-down method controls the family-wise error rate while being more powerful than simple Bonferroni.

**Algorithm:**
1. Sort p-values ascending
2. Multiply kth smallest by (m - k + 1) where m = total tests
3. Enforce monotonicity (each corrected p ≥ previous)

## Power Analysis

Determines how many trials you need before running an experiment.

**Key parameters:**
- **Effect size (d):** How large a difference you want to detect
- **Alpha (α):** False positive rate (typically 0.05)
- **Power (1-β):** Probability of detecting a real effect (typically 0.80)

**Rule of thumb:** For medium effects (d=0.5), you need ~64 trials per group.

## Significance Levels

| Symbol | p-value | Interpretation |
|--------|---------|---------------|
| *** | < 0.001 | Very strong evidence |
| ** | < 0.01 | Strong evidence |
| * | < 0.05 | Moderate evidence |
| ns | ≥ 0.05 | Not significant |

## Recommendations

1. **Always check effect size**, not just p-values. A tiny difference can be "significant" with enough data.
2. **Use power analysis** before running to avoid wasting API calls.
3. **30 trials per variant** is a good starting point for medium effects.
4. **Look at confidence intervals** for practical significance — does the range matter?
