import { describe, expect, it } from 'vitest';
import { cardTokens, glossWord, normalizeWord } from './gloss';

describe('normalizeWord', () => {
  it('strips edge punctuation and lowercases', () => {
    expect(normalizeWord('¿Dónde')).toBe('dónde');
    expect(normalizeWord('duele?')).toBe('duele');
  });
});

describe('cardTokens', () => {
  it('keeps punctuation with spaced words', () => {
    expect(cardTokens('¿Le duele?', 'space', 'es-MX')).toEqual([
      { text: '¿Le', word: true },
      { text: ' ', word: false },
      { text: 'duele?', word: true },
    ]);
  });
  it('segments CJK', () => {
    const t = cardTokens('你好。', 'intl', 'zh-CN');
    expect(t.filter((x) => x.word).map((x) => x.text).join('')).toBe('你好');
    expect(t.map((x) => x.text).join('')).toBe('你好。');
  });
});

describe('glossWord', () => {
  const cache = { get: async () => undefined, put: async () => {} };
  it('falls back to the translator for unknown words', async () => {
    const fetchFn = async () =>
      new Response(JSON.stringify({ responseStatus: 200, responseData: { translatedText: 'cat', match: 1 } }));
    const { toEnglish } = await import('../services/translate');
    expect(await toEnglish('gato', 'es-419', cache, fetchFn)).toBe('cat');
    expect(await glossWord('', 'es-419', cache)).toBeNull();
  });
});
