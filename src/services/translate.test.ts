import { afterEach, describe, expect, it, vi } from 'vitest';
import { cacheKey, decodeEntities, parseMyMemory, translate, type TranslationCacheStore } from './translate';

const memCache = (): TranslationCacheStore & { map: Map<string, string> } => {
  const map = new Map<string, string>();
  return { map, get: async (k) => map.get(k), put: async (k, v) => void map.set(k, v) };
};

const json = (data: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } }));

afterEach(() => vi.restoreAllMocks());

describe('cacheKey', () => {
  it('normalizes the English text', () => {
    expect(cacheKey('es-419', 'auto', '  Where   is the BUS? ')).toBe('es-419|auto|where is the bus?');
  });
});

describe('decodeEntities', () => {
  it('decodes common HTML entities', () => {
    expect(decodeEntities('l&#39;eau &amp; &quot;pain&quot;')).toBe('l\'eau & "pain"');
  });
});

describe('parseMyMemory', () => {
  it('reads a normal answer', () => {
    expect(parseMyMemory({ responseStatus: 200, responseData: { translatedText: 'Hola', match: 0.99 } })).toEqual({
      kind: 'ok',
      text: 'Hola',
      match: 0.99,
    });
  });
  it('detects the daily quota warning text', () => {
    expect(
      parseMyMemory({
        responseStatus: 200,
        responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.' },
      }).kind,
    ).toBe('quota');
  });
  it('detects quotaFinished and 429', () => {
    expect(parseMyMemory({ quotaFinished: true }).kind).toBe('quota');
    expect(parseMyMemory({ responseStatus: '429' }).kind).toBe('quota');
  });
  it('detects an invalid language code', () => {
    expect(
      parseMyMemory({ responseStatus: '403', responseDetails: "'ES-MX' IS AN INVALID TARGET LANGUAGE" }).kind,
    ).toBe('bad-language');
  });
  it('reports other errors', () => {
    expect(parseMyMemory({ responseStatus: 500, responseDetails: 'boom' })).toEqual({ kind: 'error', detail: 'boom' });
  });
});

describe('translate', () => {
  it('uses the cache first', async () => {
    const cache = memCache();
    cache.map.set('es-419|auto|hello', 'Hola');
    const fetchFn = vi.fn();
    expect(await translate('Hello', 'es-419', cache, fetchFn)).toEqual({
      ok: true,
      text: 'Hola',
      lowConfidence: false,
      source: 'cache',
    });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('calls MyMemory and caches the answer', async () => {
    const cache = memCache();
    const fetchFn = vi.fn(() => json({ responseStatus: 200, responseData: { translatedText: 'Hola', match: 1 } }));
    const r = await translate('Hello', 'es-419', cache, fetchFn);
    expect(r).toEqual({ ok: true, text: 'Hola', lowConfidence: false, source: 'mymemory' });
    expect(String(fetchFn.mock.calls[0])).toContain('langpair=en%7Ces-MX');
    expect(cache.map.get('es-419|auto|hello')).toBe('Hola');
  });

  it('falls back to the base language code when the region code is refused', async () => {
    const fetchFn = vi
      .fn()
      .mockImplementationOnce(() => json({ responseStatus: 403, responseDetails: 'INVALID TARGET LANGUAGE' }))
      .mockImplementationOnce(() => json({ responseStatus: 200, responseData: { translatedText: 'Hola', match: 1 } }));
    const r = await translate('Hello', 'es-419', memCache(), fetchFn);
    expect(r.ok).toBe(true);
    expect(String(fetchFn.mock.calls[1])).toMatch(/langpair=en%7Ces(&|,|$)/);
  });

  it('flags a translation that came back unchanged', async () => {
    const fetchFn = () => json({ responseStatus: 200, responseData: { translatedText: 'Hello', match: 1 } });
    const r = await translate('Hello', 'fr', memCache(), fetchFn);
    expect(r.ok && r.lowConfidence).toBe(true);
  });

  it('flags a low match score', async () => {
    const fetchFn = () => json({ responseStatus: 200, responseData: { translatedText: 'Bonjour', match: 0.2 } });
    const r = await translate('Hello', 'fr', memCache(), fetchFn);
    expect(r.ok && r.lowConfidence).toBe(true);
  });

  it('reports the quota', async () => {
    const fetchFn = () => json({ quotaFinished: true, responseStatus: 200, responseData: { translatedText: '' } });
    expect(await translate('Hello', 'fr', memCache(), fetchFn)).toEqual({ ok: false, reason: 'quota' });
  });

  it('reports offline without calling the network', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const fetchFn = vi.fn();
    expect(await translate('Hello', 'fr', memCache(), fetchFn)).toEqual({ ok: false, reason: 'offline' });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('reports network errors', async () => {
    const r = await translate('Hello', 'fr', memCache(), () => Promise.reject(new TypeError('x')));
    expect(r).toEqual({ ok: false, reason: 'error' });
  });
});
