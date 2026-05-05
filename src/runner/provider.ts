/**
 * LLM Provider abstraction
 */

import type { RunConfig, VariantConfig } from '../types.js';

export interface ProviderResponse {
  output: string;
  tokens_used: number;
  latency_ms: number;
  error?: string;
}

export interface Provider {
  complete(
    systemPrompt: string | null,
    userPrompt: string,
    config: RunConfig
  ): Promise<ProviderResponse>;
}

/**
 * OpenAI-compatible provider (works with OpenAI, Azure, local endpoints)
 */
export class OpenAIProvider implements Provider {
  private apiKey: string;
  private baseURL?: string;

  constructor(apiKey?: string, baseURL?: string) {
    this.apiKey = apiKey || process.env.OPENAI_API_KEY || '';
    this.baseURL = baseURL || process.env.OPENAI_BASE_URL;
  }

  async complete(
    systemPrompt: string | null,
    userPrompt: string,
    config: RunConfig
  ): Promise<ProviderResponse> {
    const start = Date.now();

    const messages: Array<{ role: string; content: string }> = [];
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }
    messages.push({ role: 'user', content: userPrompt });

    const url = `${this.baseURL || 'https://api.openai.com/v1'}/chat/completions`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages,
          temperature: config.temperature,
          max_tokens: config.max_tokens,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        return {
          output: '',
          tokens_used: 0,
          latency_ms: Date.now() - start,
          error: `HTTP ${response.status}: ${text}`,
        };
      }

      const data = await response.json() as any;
      const latency_ms = Date.now() - start;

      return {
        output: data.choices?.[0]?.message?.content || '',
        tokens_used: data.usage?.total_tokens || 0,
        latency_ms,
      };
    } catch (err: any) {
      return {
        output: '',
        tokens_used: 0,
        latency_ms: Date.now() - start,
        error: err.message,
      };
    }
  }
}

/**
 * Anthropic provider
 */
export class AnthropicProvider implements Provider {
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.ANTHROPIC_API_KEY || '';
  }

  async complete(
    systemPrompt: string | null,
    userPrompt: string,
    config: RunConfig
  ): Promise<ProviderResponse> {
    const start = Date.now();

    try {
      const body: any = {
        model: config.model,
        max_tokens: config.max_tokens,
        messages: [{ role: 'user', content: userPrompt }],
      };
      if (systemPrompt) {
        body.system = systemPrompt;
      }

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const text = await response.text();
        return {
          output: '',
          tokens_used: 0,
          latency_ms: Date.now() - start,
          error: `HTTP ${response.status}: ${text}`,
        };
      }

      const data = await response.json() as any;
      const latency_ms = Date.now() - start;

      return {
        output: data.content?.[0]?.text || '',
        tokens_used: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
        latency_ms,
      };
    } catch (err: any) {
      return {
        output: '',
        tokens_used: 0,
        latency_ms: Date.now() - start,
        error: err.message,
      };
    }
  }
}

/**
 * Create provider instance from config
 */
export function createProvider(config: RunConfig): Provider {
  switch (config.provider) {
    case 'openai':
      return new OpenAIProvider();
    case 'openai-compatible':
      return new OpenAIProvider(
        process.env.OPENAI_API_KEY,
        process.env.OPENAI_BASE_URL
      );
    case 'anthropic':
      return new AnthropicProvider();
    default:
      throw new Error(`Unknown provider: ${config.provider}`);
  }
}
