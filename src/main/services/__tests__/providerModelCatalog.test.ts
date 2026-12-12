import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  listProviderModels,
  clearModelCatalogCache,
  filterOpenAIModels,
  filterGeminiModels,
} from '../providerModelCatalog';

function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

describe('providerModelCatalog', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    clearModelCatalogCache();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps OpenAI chat families and drops embedding, audio and image models', () => {
    expect(
      filterOpenAIModels([
        'gpt-5.2',
        'o4-mini',
        'chatgpt-4o-latest',
        'text-embedding-3-small',
        'whisper-1',
        'gpt-4o-mini-tts',
        'gpt-image-1',
        'dall-e-3',
        'davinci-002',
      ]),
    ).toEqual(['gpt-5.2', 'o4-mini', 'chatgpt-4o-latest']);
  });

  it('keeps Gemini models that generate content and are not embedding/image/TTS', () => {
    expect(
      filterGeminiModels([
        { name: 'models/gemini-2.5-pro', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-embedding-001', supportedGenerationMethods: ['embedContent'] },
        { name: 'models/gemini-2.5-flash-image', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/imagen-4', supportedGenerationMethods: ['predict'] },
      ]),
    ).toEqual(['gemini-2.5-pro']);
  });

  it('lists OpenAI models with a Bearer key and caches the result', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: [{ id: 'gpt-5.2' }, { id: 'whisper-1' }, { id: 'gpt-5-mini' }] }));
    const first = await listProviderModels('p1', 'openai', 'sk-test', null);
    expect(first).toEqual({
      ok: true,
      models: [
        { id: 'gpt-5-mini', label: 'gpt-5-mini' },
        { id: 'gpt-5.2', label: 'gpt-5.2' },
      ],
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.openai.com/v1/models',
      expect.objectContaining({ headers: { Authorization: 'Bearer sk-test' } }),
    );
    await listProviderModels('p1', 'openai', 'sk-test', null);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await listProviderModels('p1', 'openai', 'sk-test', null, { force: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('follows Anthropic pagination and uses display names', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          data: [{ id: 'claude-opus-4-6', display_name: 'Claude Opus 4.6' }],
          has_more: true,
          last_id: 'claude-opus-4-6',
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          data: [{ id: 'claude-haiku-4-5', display_name: 'Claude Haiku 4.5' }],
          has_more: false,
          last_id: 'claude-haiku-4-5',
        }),
      );
    const res = await listProviderModels('p2', 'anthropic', 'sk-ant', null);
    expect(res.ok && res.models.map((m) => m.label)).toEqual(['Claude Haiku 4.5', 'Claude Opus 4.6']);
    expect(fetchMock.mock.calls[1][0]).toContain('after_id=claude-opus-4-6');
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({
      'x-api-key': 'sk-ant',
      'anthropic-version': '2023-06-01',
    });
  });

  it('sends the Gemini key in a header, never in the URL', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        models: [
          {
            name: 'models/gemini-2.5-flash',
            displayName: 'Gemini 2.5 Flash',
            supportedGenerationMethods: ['generateContent'],
          },
        ],
      }),
    );
    const res = await listProviderModels('p3', 'google', 'AIza-secret', null);
    expect(res).toEqual({ ok: true, models: [{ id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' }] });
    expect(fetchMock.mock.calls[0][0]).not.toContain('AIza-secret');
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ 'x-goog-api-key': 'AIza-secret' });
  });

  it('returns ok:false on an HTTP error and does not cache it', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 401));
    expect(await listProviderModels('p4', 'kimi', 'k', null)).toEqual({ ok: false, models: [], error: 'HTTP 401' });
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: [{ id: 'kimi-k2.5' }] }));
    const retry = await listProviderModels('p4', 'kimi', 'k', null);
    expect(retry.ok).toBe(true);
  });

  it('refuses local providers and a missing key without calling fetch', async () => {
    expect((await listProviderModels('p5', 'ollama', 'x', null)).ok).toBe(false);
    expect((await listProviderModels('p6', 'openai', undefined, null)).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
