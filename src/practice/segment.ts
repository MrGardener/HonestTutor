import type { LanguageDef } from '../config/languages';

export interface WordToken {
  /** Text shown on the word button (may include punctuation). */
  display: string;
  /** Text sent to the voice. */
  speak: string;
}

const EDGE_PUNCT = /^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu;

/** Split a phrase into words the person can tap one by one. */
export function segmentWords(text: string, lang: Pick<LanguageDef, 'segmentation' | 'sttLang'>): WordToken[] {
  if (lang.segmentation === 'intl' && typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter(lang.sttLang, { granularity: 'word' });
    const out: WordToken[] = [];
    for (const s of seg.segment(text)) {
      if (s.isWordLike) out.push({ display: s.segment, speak: s.segment });
    }
    return out;
  }
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => ({ display: w.replace(EDGE_PUNCT, '') || w, speak: w.replace(EDGE_PUNCT, '') }))
    .filter((w) => w.speak.length > 0);
}
