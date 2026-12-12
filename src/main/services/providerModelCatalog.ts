// === FILE PURPOSE ===
// Fetch the chat models a connected cloud provider actually offers to THIS key,
// so Settings → AI Models is not limited to a hardcoded list.
//
// === DEPENDENCIES ===
// global fetch (Electron main / Node 18+). No SDKs: each call is one GET.
//
// === LIMITATIONS ===
// - Cloud providers only (openai, anthropic, google, kimi). Local runtimes keep
//   their own checks (ai:check-ollama, ai:check-lmstudio, ai:check-builtin).
// - The id filters below drop non-chat models by name. A new chat family with an
//   unusual name may be hidden until the filter learns it; the renderer still
//   shows the hardcoded list in that case.
// - Cached in memory for 24 h per provider row; cleared on app restart or key change.

import type { AIProviderName } from '../../shared/types';

export interface CatalogModel {
  id: string;
  label: string;
}

export type CatalogResult = { ok: true; models: CatalogModel[] } | { ok: false; models: []; error: string };

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
/** Hard stop on pagination, so a misbehaving endpoint can never loop forever. */
const MAX_PAGES = 10;

const cache = new Map<string, { at: number; result: CatalogResult }>();

/** Providers this service can list. */
export function supportsModelCatalog(name: AIProviderName): boolean {
  return name === 'openai' || name === 'anthropic' || name === 'google' || name === 'kimi';
}

/** Forget cached lists (one provider row, or all of them). Call when a key or base URL changes. */
export function clearModelCatalogCache(providerId?: string): void {
  if (providerId) cache.delete(providerId);
  else cache.clear();
}

// OpenAI's /v1/models also returns embedding, audio, image, moderation and legacy
// completion models. Keep the GPT, o-series and chatgpt chat families only.
const OPENAI_NON_CHAT =
  /(embedding|whisper|tts|dall-e|davinci|babbage|moderation|transcribe|realtime|audio|image|search|computer-use|codex)/i;

export function filterOpenAIModels(ids: string[]): string[] {
  return ids.filter((id) => /^(gpt-|o\d|chatgpt-)/i.test(id) && !OPENAI_NON_CHAT.test(id));
}

/** Gemini: keep models that support generateContent and are not embedding/image/TTS variants. */
export function filterGeminiModels(models: { name: string; supportedGenerationMethods?: string[] }[]): string[] {
  return models
    .filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((id) => id.startsWith('gemini-') && !/(embedding|image|tts|aqa)/i.test(id));
}

async function getJson(url: string, headers: Record<string, string>): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { headers, signal: controller.signal });
    if (!resp.ok) {
      // Status only: the body can echo request details and is not worth showing.
      throw new Error(`HTTP ${resp.status}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

async function listOpenAICompatible(baseUrl: string, apiKey: string): Promise<CatalogModel[]> {
  const root = baseUrl.replace(/\/+$/, '');
  const data = (await getJson(`${root}/models`, { Authorization: `Bearer ${apiKey}` })) as {
    data?: { id?: unknown }[];
  };
  return (data.data ?? [])
    .map((m) => m.id)
    .filter((id): id is string => typeof id === 'string')
    .map((id) => ({ id, label: id }));
}

async function listAnthropic(baseUrl: string | null, apiKey: string): Promise<CatalogModel[]> {
  const root = (baseUrl || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
  const out: CatalogModel[] = [];
  let afterId: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const query = new URLSearchParams({ limit: '1000' });
    if (afterId) query.set('after_id', afterId);
    const data = (await getJson(`${root}/models?${query}`, {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    })) as { data?: { id?: unknown; display_name?: unknown }[]; has_more?: boolean; last_id?: string | null };
    for (const m of data.data ?? []) {
      if (typeof m.id !== 'string') continue;
      out.push({ id: m.id, label: typeof m.display_name === 'string' ? m.display_name : m.id });
    }
    if (!data.has_more || !data.last_id) break;
    afterId = data.last_id;
  }
  return out;
}

async function listGoogle(baseUrl: string | null, apiKey: string): Promise<CatalogModel[]> {
  const root = (baseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
  const raw: { name: string; displayName?: string; supportedGenerationMethods?: string[] }[] = [];
  let pageToken: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const query = new URLSearchParams({ pageSize: '1000' });
    if (pageToken) query.set('pageToken', pageToken);
    // Key in a header, not the query string, so it never lands in a logged URL.
    const data = (await getJson(`${root}/models?${query}`, { 'x-goog-api-key': apiKey })) as {
      models?: { name?: unknown; displayName?: unknown; supportedGenerationMethods?: string[] }[];
      nextPageToken?: string;
    };
    for (const m of data.models ?? []) {
      if (typeof m.name !== 'string') continue;
      raw.push({
        name: m.name,
        displayName: typeof m.displayName === 'string' ? m.displayName : undefined,
        supportedGenerationMethods: m.supportedGenerationMethods,
      });
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  const keep = new Set(filterGeminiModels(raw));
  return raw
    .map((m) => ({ id: m.name.replace(/^models\//, ''), label: m.displayName ?? m.name }))
    .filter((m) => keep.has(m.id));
}

/** One provider's raw chat-model list. Throws on network or HTTP failure. */
async function fetchModels(name: AIProviderName, apiKey: string, baseUrl: string | null): Promise<CatalogModel[]> {
  switch (name) {
    case 'openai': {
      const all = await listOpenAICompatible(baseUrl || 'https://api.openai.com/v1', apiKey);
      const keep = new Set(filterOpenAIModels(all.map((m) => m.id)));
      return all.filter((m) => keep.has(m.id));
    }
    case 'kimi':
      return (await listOpenAICompatible(baseUrl || 'https://api.moonshot.ai/v1', apiKey)).filter(
        (m) => !/embedding/i.test(m.id),
      );
    case 'anthropic':
      return listAnthropic(baseUrl, apiKey);
    case 'google':
      return listGoogle(baseUrl, apiKey);
    default:
      return [];
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.name === 'AbortError' ? 'Timed out' : err.message;
  return String(err);
}

/**
 * List the chat models one provider row offers. Never throws: a failure comes back
 * as `{ ok: false }` so the caller falls back to its hardcoded list.
 */
export async function listProviderModels(
  providerId: string,
  name: AIProviderName,
  apiKey: string | undefined,
  baseUrl: string | null,
  options: { force?: boolean } = {},
): Promise<CatalogResult> {
  if (!supportsModelCatalog(name)) return { ok: false, models: [], error: 'Provider has no model catalog' };
  if (!apiKey) return { ok: false, models: [], error: 'No API key' };

  const hit = cache.get(providerId);
  if (!options.force && hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.result;

  try {
    const models = await fetchModels(name, apiKey, baseUrl);
    models.sort((a, b) => a.id.localeCompare(b.id));
    const result: CatalogResult = { ok: true, models };
    // Only successes are cached, so a transient failure is retried on the next open.
    cache.set(providerId, { at: Date.now(), result });
    return result;
  } catch (err) {
    return { ok: false, models: [], error: errorMessage(err) };
  }
}
