# Contributing to skill-bench

## Development Setup

```bash
git clone https://github.com/phoenix-assistant/skill-bench.git
cd skill-bench
npm install
npm run build
npm test
```

## Running Tests

```bash
npm test           # run once
npm run test:watch # watch mode
```

## Code Style

- TypeScript strict mode
- No external dependencies for statistical calculations (pure implementations)
- All stats functions must have unit tests verifying against known reference values

## Adding a New Statistical Test

1. Create `src/stats/your-test.ts`
2. Export from `src/stats/index.ts`
3. Add tests in `tests/stats/your-test.test.ts`
4. Verify against scipy/R/G*Power reference values

## Adding a New Evaluator

1. Add to `src/runner/evaluator.ts` in `BUILTIN_EVALUATORS`
2. Document in README

## Pull Requests

- All tests must pass
- Include test cases for new functionality
- Update README if adding user-facing features
