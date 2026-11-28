import type { LanguageDef } from '../config/languages';

type Seg = Pick<LanguageDef, 'segmentation'>;

/** Lowercase, strip punctuation and accents, collapse spaces. CJK keeps its characters. */
export function normalize(text: string, lang: Seg): string {
  let t = text.toLowerCase().replace(/[\p{P}\p{S}]/gu, ' ');
  if (lang.segmentation === 'space') {
    t = t.normalize('NFD').replace(/\p{M}/gu, '');
    return t.replace(/\s+/g, ' ').trim();
  }
  return t.replace(/\s+/g, '');
}

export function tokens(text: string, lang: Seg): string[] {
  const n = normalize(text, lang);
  if (!n) return [];
  return lang.segmentation === 'space' ? n.split(' ') : Array.from(n);
}

export function levenshtein<T>(a: T[], b: T[]): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

export function similarity(target: string, heard: string, lang: Seg): number {
  const a = tokens(target, lang);
  const b = tokens(heard, lang);
  const max = Math.max(a.length, b.length);
  if (max === 0) return 0;
  return 1 - levenshtein(a, b) / max;
}

export interface HeardWord {
  text: string;
  ok: boolean;
}

/** Mark each heard word as matching (part of the longest common sequence with the target) or not. */
export function diffHeard(target: string, heard: string, lang: Seg): HeardWord[] {
  const a = tokens(target, lang);
  const shown = lang.segmentation === 'space' ? heard.split(/\s+/).filter(Boolean) : Array.from(heard.replace(/\s+/g, ''));
  const b = shown.map((w) => tokens(w, lang).join(lang.segmentation === 'space' ? ' ' : ''));
  // LCS table
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = new Array<boolean>(b.length).fill(false);
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      ok[j] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return shown
    .map((text, k) => ({ text, ok: ok[k] || b[k] === '' }))
    .filter((w) => w.text.trim() !== '');
}

export type Verdict = 'great' | 'close' | 'retry';

export interface AttemptResult {
  score: number;
  heard: string;
  verdict: Verdict;
  words: HeardWord[];
}

export function verdictFor(score: number): Verdict {
  if (score >= 0.85) return 'great';
  if (score >= 0.6) return 'close';
  return 'retry';
}

/** Pick the best of the recognizer's alternatives and grade it. */
export function scoreAttempt(target: string, alternatives: string[], lang: Seg): AttemptResult {
  let best = { score: 0, heard: alternatives[0] ?? '' };
  for (const alt of alternatives) {
    const s = similarity(target, alt, lang);
    if (s > best.score) best = { score: s, heard: alt };
  }
  return {
    score: best.score,
    heard: best.heard,
    verdict: verdictFor(best.score),
    words: diffHeard(target, best.heard, lang),
  };
}
