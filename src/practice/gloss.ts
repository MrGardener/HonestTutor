import glossary from '../data/seed/es-glossary.json';
import { SEED_LANG } from '../data/seed';
import { toEnglish, type TranslationCacheStore } from '../services/translate';

const GLOSSARY = glossary as Record<string, string>;

/** Lowercase and strip punctuation at the edges ("¿Dónde" → "dónde"). */
export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, '');
}

/** English meaning of one Spanish word from the built-in word list, if known. */
export function localGloss(word: string, langKey: string): string | undefined {
  if (langKey !== SEED_LANG) return undefined;
  return GLOSSARY[normalizeWord(word)];
}

/** English meaning of one word: built-in list first, then the free translator (cached). */
export async function glossWord(word: string, langKey: string, cache: TranslationCacheStore): Promise<string | null> {
  const local = localGloss(word, langKey);
  if (local) return local;
  const w = normalizeWord(word);
  if (!w) return null;
  return toEnglish(w, langKey, cache);
}

export interface CardToken {
  text: string;
  /** true = a word the person can hold to see its meaning */
  word: boolean;
}

/** Split a phrase into tappable words and the bits in between (spaces, punctuation). */
export function cardTokens(text: string, segmentation: 'space' | 'intl', locale: string): CardToken[] {
  if (segmentation === 'intl' && typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter(locale, { granularity: 'word' });
    return Array.from(seg.segment(text), (s) => ({ text: s.segment, word: !!s.isWordLike }));
  }
  return text
    .split(/(\s+)/)
    .filter((t) => t !== '')
    .map((t) => ({ text: t, word: /[\p{L}\p{N}]/u.test(t) }));
}
