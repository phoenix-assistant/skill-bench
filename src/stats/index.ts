export { welchTTest, tTestPValue, tCDF } from './ttest.js';
export type { TTestResult } from './ttest.js';

export { mannWhitneyU } from './mannwhitney.js';
export type { MannWhitneyResult } from './mannwhitney.js';

export { bootstrapCI, bootstrapDiffCI } from './bootstrap.js';
export type { BootstrapResult } from './bootstrap.js';

export { cohensD } from './effect.js';
export type { EffectSizeResult } from './effect.js';

export { powerAnalysis, computePower } from './power.js';
export type { PowerResult } from './power.js';

export { bonferroni, holm, benjaminiHochberg } from './correction.js';
export type { CorrectedResult } from './correction.js';
