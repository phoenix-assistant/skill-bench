# skill-bench

**A/B testing framework for agent skills and system prompts. Statistical significance for prompt engineering.**

Stop guessing whether your prompt changes actually help. Run controlled experiments, get p-values, make data-driven decisions.

## Why

Every team working with LLMs tweaks system prompts, adds skills, changes instructions — and measures success by vibes. skill-bench brings the scientific method to prompt engineering:

- **Controlled experiments** — define task suites, run N trials per variant
- **Real statistics** — Welch's t-test, Mann-Whitney U, bootstrap CIs, effect sizes
- **Actionable output** — significance stars, confidence intervals, power analysis
- **CI integration** — GitHub Action blocks merges on statistically significant regressions

## Install

```bash
npm install -g @phoenixaihub/skill-bench
```

## Quick Start

```bash
# 1. Create an experiment
skill-bench init my-coding-test

# 2. Edit the experiment definition
vim my-coding-test/experiment.yaml

# 3. Run it (needs ANTHROPIC_API_KEY or OPENAI_API_KEY)
skill-bench run my-coding-test/experiment.yaml --trials 30

# 4. View results
skill-bench report my-coding-test/experiment.yaml
```

## Experiment Definition

```yaml
name: "coding-skill-test"
description: "Does our coding skill improve task completion?"

task_suite:
  - name: "fizzbuzz"
    prompt: "Write a fizzbuzz implementation in Python"
    evaluator: "code_runs"
  - name: "binary-search"
    prompt: "Implement binary search with edge case handling"
    evaluator: "code_runs"

variants:
  control:
    system_prompt: null
  treatment:
    system_prompt: "skills/coding.md"

config:
  trials: 30
  provider: "anthropic"
  model: "claude-sonnet-4-20250514"
  temperature: 0.7
  max_tokens: 4096
  parallel: 5
  rate_limit: 10
```

## CLI Reference

### `skill-bench run <experiment.yaml>`

Run an experiment. Options:
- `--trials <n>` — Override trial count (default: from YAML)
- `--provider <name>` — Override provider
- `--model <name>` — Override model
- `--parallel <n>` — Concurrent requests (default: 5)
- `--rate-limit <n>` — Requests per minute (default: 10)
- `--output <path>` — Custom output path

### `skill-bench report <experiment.yaml>`

Generate a report from the latest (or specified) run:
- `--format <type>` — `terminal` (default), `json`, `markdown`
- `--run <id>` — Specific run ID
- `--output <path>` — Save to file

### `skill-bench compare <run1.json> <run2.json>`

Compare two experiment runs head-to-head.

### `skill-bench power`

Power analysis — how many trials do you need?
- `--effect-size <d>` — Cohen's d to detect (default: 0.5)
- `--alpha <p>` — Significance level (default: 0.05)
- `--power <p>` — Desired power (default: 0.8)

## Built-in Evaluators

| Name | Description |
|------|-------------|
| `code_runs` | Extracts Python code blocks and verifies they execute |
| `contains` | Output contains `expected` string (case-insensitive) |
| `non_empty` | Output is non-empty and not a refusal |
| `length` | Normalized length score (longer = higher, up to 1.0) |
| `custom` | Load evaluator from `eval_script` path |

## Statistical Methods

### Tests
- **Welch's t-test** — Compares means with unequal variances. Default for continuous metrics.
- **Mann-Whitney U** — Non-parametric rank test. Better for ordinal/skewed data.

### Effect Sizes
- **Cohen's d** (with Hedges' correction) — Standardized mean difference
  - < 0.2: negligible | 0.2–0.5: small | 0.5–0.8: medium | > 0.8: large

### Confidence Intervals
- **Bootstrap CI** (10,000 resamples) — Non-parametric 95% confidence intervals

### Multiple Comparisons
- **Holm-Bonferroni** correction applied automatically when comparing multiple variants

### Power Analysis
- Determine required sample size before running experiments
- Based on desired effect size, α, and power

## Reading the Output

```
═══ coding-skill-test ═══

┌─ Variant Summary
│
│  Variant    N  Completion  Tokens (μ±σ)    Latency (μ±σ)   Errors
│  ──────── ─── ────────── ────────────── ────────────────── ──────
│  control   60      73.3%        842±156        2341±412ms    5.0%
│  treatment 60      91.7%        756±134        2102±389ms    1.7%
│
└─

┌─ Statistical Comparisons
│
│  Metric  Control→Treatment    Δ       p-value Sig  Effect         CI 95%
│  ─────── ─────────────────── ─────── ─────── ─── ────────────── ────────────────
│  tokens  control→treatment   -10.2%   0.0021  **  -0.58 (medium) [-142.3, -31.7]
│  latency control→treatment   -10.2%   0.0134  *   -0.41 (small)  [-423.1, -52.8]
│  score   control→treatment   +25.1%  <0.001   *** 0.89 (large)   [0.12, 0.31]
│
│  Significance: * p<0.05  ** p<0.01  *** p<0.001  ns = not significant
└─
```

## GitHub Action

Add to `.github/workflows/skill-bench.yml`:

```yaml
name: Skill Bench
on:
  pull_request:
    paths:
      - '.claude/**'
      - 'AGENTS.md'
      - 'skills/**'

jobs:
  bench:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm install -g @phoenixaihub/skill-bench
      - run: skill-bench run experiments/default.yaml --trials 30
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
      - run: skill-bench report experiments/default.yaml --format markdown > report.md
      - uses: marocchino/sticky-pull-request-comment@v2
        with:
          path: report.md
```

## Library Usage

```typescript
import { welchTTest, cohensD, powerAnalysis, bootstrapCI } from '@phoenixaihub/skill-bench';

// Direct statistical tests
const result = welchTTest(controlScores, treatmentScores);
console.log(`p=${result.p_value}, significant=${result.significant_05}`);

// Effect size
const effect = cohensD(controlScores, treatmentScores);
console.log(`d=${effect.cohens_d} (${effect.label})`);

// How many trials do I need?
const power = powerAnalysis(0.5, 0.05, 0.8);
console.log(`Need ${power.required_n} per group`);
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT
