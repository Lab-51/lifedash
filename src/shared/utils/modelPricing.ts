// === FILE PURPOSE ===
// One price table for cloud models, shared by main (cost logging in ai_usage) and
// the renderer (price shown next to each model in Settings → AI Models).
//
// === LIMITATIONS ===
// - Hand-maintained list prices in USD per 1M tokens. No provider exposes prices
//   through its models API, so a model missing here has an UNKNOWN price.
// - Ignores cache, batch and long-context tiers: one input and one output rate.

export interface ModelPrice {
  /** USD per 1M input tokens. */
  inputPerM: number;
  /** USD per 1M output tokens. */
  outputPerM: number;
}

/** Date the non-Anthropic rows were last checked against the provider pricing pages. */
export const PRICING_CHECKED = '2026-02';

const PRICES: Record<string, ModelPrice> = {
  // OpenAI: current small default (checked 2026-12-12 on the OpenAI pricing page)
  'gpt-6.1-terra': { inputPerM: 1.0, outputPerM: 5.0 },
  // OpenAI: GPT-5 family (checked 2026-02). gpt-5 and gpt-5-mini were shut down
  // 2026-12-11 and o3-mini/o4-mini on 2026-10-23; kept so older ai_usage rows still price.
  'gpt-5.2': { inputPerM: 1.75, outputPerM: 14.0 },
  'gpt-5': { inputPerM: 1.25, outputPerM: 10.0 },
  'gpt-5-mini': { inputPerM: 0.25, outputPerM: 2.0 },
  // OpenAI: reasoning
  'o4-mini': { inputPerM: 1.1, outputPerM: 4.4 },
  'o3-mini': { inputPerM: 1.1, outputPerM: 4.4 },
  // OpenAI: legacy, still served
  'gpt-4o': { inputPerM: 2.5, outputPerM: 10.0 },
  'gpt-4o-mini': { inputPerM: 0.15, outputPerM: 0.6 },
  // Anthropic: first-party API list prices (checked 2026-12-12)
  'claude-fable-5-1': { inputPerM: 10.0, outputPerM: 50.0 },
  'claude-fable-5': { inputPerM: 10.0, outputPerM: 50.0 },
  'claude-opus-5-5': { inputPerM: 4.0, outputPerM: 20.0 },
  'claude-opus-5': { inputPerM: 5.0, outputPerM: 25.0 },
  'claude-opus-4-8': { inputPerM: 5.0, outputPerM: 25.0 },
  'claude-opus-4-7': { inputPerM: 5.0, outputPerM: 25.0 },
  'claude-opus-4-6': { inputPerM: 5.0, outputPerM: 25.0 },
  'claude-sonnet-5-5': { inputPerM: 2.0, outputPerM: 10.0 },
  'claude-sonnet-5': { inputPerM: 2.0, outputPerM: 10.0 },
  'claude-sonnet-4-6': { inputPerM: 3.0, outputPerM: 15.0 },
  'claude-sonnet-4-5': { inputPerM: 3.0, outputPerM: 15.0 },
  'claude-haiku-5-5': { inputPerM: 0.1, outputPerM: 0.5 },
  'claude-haiku-4-5': { inputPerM: 1.0, outputPerM: 5.0 },
  // Google Gemini: Google AI list prices (checked 2026-02). Preview models omitted.
  'gemini-2.5-pro': { inputPerM: 1.25, outputPerM: 10.0 },
  'gemini-2.5-flash': { inputPerM: 0.3, outputPerM: 2.5 },
  'gemini-2.5-flash-lite': { inputPerM: 0.1, outputPerM: 0.4 },
  // Kimi (Moonshot) (checked 2026-02)
  'kimi-k2.5': { inputPerM: 1.0, outputPerM: 4.0 },
  'kimi-k2.5-preview': { inputPerM: 1.0, outputPerM: 4.0 },
};

/** Strip the parts of an id that do not change the price: a `models/` prefix
 *  (Gemini list output) and a trailing `-YYYYMMDD` snapshot date (Anthropic). */
export function normalizeModelId(id: string): string {
  return id
    .trim()
    .replace(/^models\//, '')
    .replace(/-\d{8}$/, '');
}

/** List price for a model, or null when the price is unknown (local models included). */
export function getModelPrice(id: string): ModelPrice | null {
  return PRICES[id] ?? PRICES[normalizeModelId(id)] ?? null;
}

/** Estimated USD cost of one call. Unknown and local models cost 0. */
export function estimateCostUsd(model: string, inputTokens: number, outputTokens: number): number {
  const price = getModelPrice(model);
  if (!price) return 0;
  return (inputTokens * price.inputPerM + outputTokens * price.outputPerM) / 1e6;
}

function formatRate(n: number): string {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2).replace(/0$/, '')}`;
}

/** Short price tag for a dropdown label, e.g. "$1.75 / $14 per 1M"; null when unknown. */
export function formatModelPrice(id: string): string | null {
  const price = getModelPrice(id);
  if (!price) return null;
  return `${formatRate(price.inputPerM)} / ${formatRate(price.outputPerM)} per 1M`;
}
