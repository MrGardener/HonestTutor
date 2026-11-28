import { APP_CONFIG } from '../config/app';
import { getLanguage } from '../config/languages';
import { fetchWithTimeout, isOnline, type FetchLike } from './http';

export type Formality = 'formal' | 'casual' | 'auto';

export type TranslateResult =
  | { ok: true; text: string; lowConfidence: boolean; source: 'cache' | 'mymemory' }
  | { ok: false; reason: 'offline' | 'quota' | 'error' };

export interface TranslationCacheStore {
  get(key: string): Promise<string | undefined>;
  put(key: string, translated: string): Promise<void>;
}

export function normalizeEnglish(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function cacheKey(langKey: string, formality: Formality, english: string): string {
  return `${langKey}|${formality}|${normalizeEnglish(english)}`;
}

interface MyMemoryResponse {
  responseData?: { translatedText?: string; match?: number };
  responseStatus?: number | string;
  responseDetails?: string;
  quotaFinished?: boolean;
}

export type ParsedMyMemory =
  | { kind: 'ok'; text: string; match: number }
  | { kind: 'quota' }
  | { kind: 'bad-language' }
  | { kind: 'error'; detail: string };

const QUOTA_RE = /MYMEMORY WARNING|YOU USED ALL AVAILABLE FREE TRANSLATIONS|QUOTA/i;

export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

export function parseMyMemory(data: MyMemoryResponse): ParsedMyMemory {
  const status = Number(data.responseStatus);
  const text = data.responseData?.translatedText ?? '';
  const details = data.responseDetails ?? '';
  if (data.quotaFinished || status === 429 || QUOTA_RE.test(text) || QUOTA_RE.test(details)) {
    return { kind: 'quota' };
  }
  if (/INVALID (SOURCE|TARGET) LANGUAGE|LANGPAIR/i.test(`${text} ${details}`)) {
    return { kind: 'bad-language' };
  }
  if (status !== 200 || !text) return { kind: 'error', detail: details || `status ${status}` };
  return { kind: 'ok', text: decodeEntities(text).trim(), match: Number(data.responseData?.match ?? 0) };
}

async function callMyMemory(fetchFn: FetchLike, text: string, code: string, from = 'en'): Promise<ParsedMyMemory> {
  const params = new URLSearchParams({ q: text, langpair: `${from}|${code}` });
  if (APP_CONFIG.myMemoryEmail) params.set('de', APP_CONFIG.myMemoryEmail);
  const res = await fetchWithTimeout(fetchFn, `${APP_CONFIG.translateUrl}?${params}`, {}, APP_CONFIG.translateTimeoutMs);
  if (res.status === 429) return { kind: 'quota' };
  return parseMyMemory((await res.json()) as MyMemoryResponse);
}

/** Translate English text: cache first, then MyMemory. */
export async function translate(
  english: string,
  langKey: string,
  cache: TranslationCacheStore,
  fetchFn: FetchLike = fetch.bind(globalThis),
): Promise<TranslateResult> {
  const key = cacheKey(langKey, 'auto', english);
  const cached = await cache.get(key).catch(() => undefined);
  if (cached) return { ok: true, text: cached, lowConfidence: false, source: 'cache' };
  if (!isOnline()) return { ok: false, reason: 'offline' };

  const lang = getLanguage(langKey);
  try {
    let parsed = await callMyMemory(fetchFn, english, lang.translateCode);
    if (parsed.kind === 'bad-language' && lang.translateCode.includes('-')) {
      parsed = await callMyMemory(fetchFn, english, lang.translateCode.split('-')[0]);
    }
    if (parsed.kind === 'quota') return { ok: false, reason: 'quota' };
    if (parsed.kind !== 'ok') {
      console.warn('Translation failed', parsed);
      return { ok: false, reason: 'error' };
    }
    const lowConfidence =
      parsed.match < 0.5 || normalizeEnglish(parsed.text) === normalizeEnglish(english);
    await cache.put(key, parsed.text).catch(() => undefined);
    return { ok: true, text: parsed.text, lowConfidence, source: 'mymemory' };
  } catch (err) {
    console.warn('Translation failed', err);
    return { ok: false, reason: isOnline() ? 'error' : 'offline' };
  }
}

/** Translate a word or phrase from the practice language back into English (for flashcard hints). */
export async function toEnglish(
  text: string,
  langKey: string,
  cache: TranslationCacheStore,
  fetchFn: FetchLike = fetch.bind(globalThis),
): Promise<string | null> {
  const key = `toEn|${langKey}|${text.trim().toLowerCase()}`;
  const cached = await cache.get(key).catch(() => undefined);
  if (cached) return cached;
  if (!isOnline()) return null;
  const lang = getLanguage(langKey);
  try {
    let parsed = await callMyMemory(fetchFn, text, 'en', lang.translateCode);
    if (parsed.kind === 'bad-language' && lang.translateCode.includes('-')) {
      parsed = await callMyMemory(fetchFn, text, 'en', lang.translateCode.split('-')[0]);
    }
    if (parsed.kind !== 'ok') return null;
    await cache.put(key, parsed.text).catch(() => undefined);
    return parsed.text;
  } catch {
    return null;
  }
}
