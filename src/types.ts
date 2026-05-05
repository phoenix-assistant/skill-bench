/**
 * Core type definitions for skill-bench
 */

export interface ExperimentConfig {
  name: string;
  description?: string;
  task_suite: TaskDefinition[];
  variants: Record<string, VariantConfig>;
  config: RunConfig;
}

export interface TaskDefinition {
  name: string;
  prompt: string;
  evaluator: string;
  eval_script?: string;
  expected?: string;
}

export interface VariantConfig {
  system_prompt: string | null;
  model?: string;
  temperature?: number;
  max_tokens?: number;
}

export interface RunConfig {
  trials: number;
  provider: 'openai' | 'anthropic' | 'openai-compatible';
  model: string;
  temperature: number;
  max_tokens: number;
  parallel: number;
  rate_limit: number;
}

export interface TrialResult {
  task: string;
  variant: string;
  trial: number;
  completed: boolean;
  tokens_used: number;
  latency_ms: number;
  error?: string;
  output?: string;
  score?: number;
}

export interface ExperimentRun {
  id: string;
  experiment: string;
  started_at: string;
  completed_at?: string;
  config: RunConfig;
  results: TrialResult[];
}

export interface VariantStats {
  variant: string;
  n: number;
  completion_rate: number;
  mean_tokens: number;
  std_tokens: number;
  mean_latency_ms: number;
  std_latency_ms: number;
  error_rate: number;
  mean_score?: number;
  std_score?: number;
}

export interface ComparisonResult {
  metric: string;
  control: string;
  treatment: string;
  control_mean: number;
  treatment_mean: number;
  difference: number;
  percent_change: number;
  p_value: number;
  significant: boolean;
  significance_level: '*' | '**' | '***' | 'ns';
  ci_lower: number;
  ci_upper: number;
  effect_size: number;
  effect_label: string;
  test_used: string;
}

export interface PowerAnalysis {
  effect_size: number;
  alpha: number;
  power: number;
  required_n: number;
}

export interface ReportData {
  experiment: string;
  description?: string;
  run_id: string;
  timestamp: string;
  variant_stats: VariantStats[];
  comparisons: ComparisonResult[];
}

export type EvaluatorFn = (output: string, task: TaskDefinition) => number | boolean;
