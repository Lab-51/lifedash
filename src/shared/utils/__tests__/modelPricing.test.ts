import { describe, it, expect } from 'vitest';
import { getModelPrice, estimateCostUsd, formatModelPrice, normalizeModelId } from '../modelPricing';

describe('modelPricing', () => {
  it('prices the default Anthropic models that used to log $0', () => {
    expect(getModelPrice('claude-opus-4-6')).toEqual({ inputPerM: 5, outputPerM: 25 });
    expect(getModelPrice('claude-sonnet-4-6')).toEqual({ inputPerM: 3, outputPerM: 15 });
  });

  it('resolves a dated snapshot id to its base price (Haiku 4.5 is $1 / $5)', () => {
    expect(normalizeModelId('claude-haiku-4-5-20251001')).toBe('claude-haiku-4-5');
    expect(getModelPrice('claude-haiku-4-5-20251001')).toEqual({ inputPerM: 1, outputPerM: 5 });
  });

  it('strips the Gemini models/ prefix', () => {
    expect(getModelPrice('models/gemini-2.5-flash')).toEqual({ inputPerM: 0.3, outputPerM: 2.5 });
  });

  it('returns null for unknown and local models, and estimates 0 for them', () => {
    expect(getModelPrice('qwen3-14b')).toBeNull();
    expect(estimateCostUsd('qwen3-14b', 1000, 1000)).toBe(0);
  });

  it('estimates cost per token from per-million rates', () => {
    // 1M in at $1.75 + 0.5M out at $14 = 1.75 + 7
    expect(estimateCostUsd('gpt-5.2', 1_000_000, 500_000)).toBeCloseTo(8.75, 10);
  });

  it('formats a short price tag', () => {
    expect(formatModelPrice('gpt-5.2')).toBe('$1.75 / $14 per 1M');
    expect(formatModelPrice('gemini-2.5-flash')).toBe('$0.3 / $2.5 per 1M');
    expect(formatModelPrice('unknown-model')).toBeNull();
  });
});
