import { APP_CONFIG } from '../config/app';
import { fetchWithTimeout, isOnline, type FetchLike } from './http';

export interface LtMatch {
  message?: string;
  offset: number;
  length: number;
  replacements: { value: string }[];
  rule?: { id?: string; category?: { id?: string } };
}

export interface Segment {
  text: string;
  changed: boolean;
}

export interface Correction {
  corrected: string;
  segments: Segment[];
}

/** Rules that only change typography (quotes, dashes, spacing) and would confuse the person. */
const IGNORED_CATEGORIES = new Set(['TYPOGRAPHY', 'PUNCTUATION', 'STYLE', 'REDUNDANCY', 'CASING']);
const IGNORED_RULES = new Set(['EN_QUOTES', 'DASH_RULE', 'WHITESPACE_RULE', 'UPPERCASE_SENTENCE_START', 'PUNCTUATION_PARAGRAPH_END']);

/**
 * Build one corrected sentence using the top suggestion for each issue.
 * Returns null when nothing would change.
 */
export function buildCorrection(text: string, matches: LtMatch[]): Correction | null {
  const usable = matches
    .filter((m) => m.replacements?.length > 0)
    .filter((m) => !IGNORED_RULES.has(m.rule?.id ?? '') && !IGNORED_CATEGORIES.has(m.rule?.category?.id ?? ''))
    .sort((a, b) => a.offset - b.offset);

  const segments: Segment[] = [];
  let pos = 0;
  for (const m of usable) {
    if (m.offset < pos) continue; // overlapping issue: keep the first one
    const original = text.slice(m.offset, m.offset + m.length);
    const replacement = m.replacements[0].value;
    if (replacement === original) continue;
    if (m.offset > pos) segments.push({ text: text.slice(pos, m.offset), changed: false });
    segments.push({ text: replacement, changed: true });
    pos = m.offset + m.length;
  }
  if (!segments.some((s) => s.changed)) return null;
  if (pos < text.length) segments.push({ text: text.slice(pos), changed: false });
  return { corrected: segments.map((s) => s.text).join(''), segments };
}

/**
 * Ask LanguageTool about the English text. Any failure (offline, timeout, error)
 * returns null so the app simply translates what was typed.
 */
export async function checkGrammar(
  text: string,
  fetchFn: FetchLike = fetch.bind(globalThis),
): Promise<Correction | null> {
  if (!text.trim() || !isOnline()) return null;
  try {
    const body = new URLSearchParams({ text, language: 'en-US' });
    const res = await fetchWithTimeout(
      fetchFn,
      APP_CONFIG.grammarUrl,
      { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
      APP_CONFIG.grammarTimeoutMs,
    );
    if (!res.ok) throw new Error(`Grammar check HTTP ${res.status}`);
    const data = (await res.json()) as { matches?: LtMatch[] };
    return buildCorrection(text, data.matches ?? []);
  } catch (err) {
    console.info('Grammar check skipped:', err);
    return null;
  }
}
