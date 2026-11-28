import { describe, expect, it } from 'vitest';
import { diffHeard, levenshtein, normalize, scoreAttempt, similarity, verdictFor } from './score';

const es = { segmentation: 'space' as const };
const zh = { segmentation: 'intl' as const };
const ko = { segmentation: 'intl' as const };

describe('normalize', () => {
  it('lowercases, strips punctuation and accents', () => {
    expect(normalize('¿Dónde  le DUELE?', es)).toBe('donde le duele');
  });
  it('keeps CJK characters and removes spaces', () => {
    expect(normalize('你好， 世界。', zh)).toBe('你好世界');
  });
  it('does not break Korean syllables apart', () => {
    expect(normalize('안녕하세요!', ko)).toBe('안녕하세요');
  });
});

describe('levenshtein', () => {
  it('counts edits', () => {
    expect(levenshtein(['a', 'b', 'c'], ['a', 'c'])).toBe(1);
    expect(levenshtein([], ['x', 'y'])).toBe(2);
    expect(levenshtein(Array.from('kitten'), Array.from('sitting'))).toBe(3);
  });
});

describe('similarity', () => {
  it('is 1 for the same phrase ignoring accents and case', () => {
    expect(similarity('¿Dónde le duele?', 'donde le duele', es)).toBe(1);
  });
  it('is word based for spaced languages', () => {
    expect(similarity('me gusta el café', 'me gusta el té', es)).toBe(0.75);
  });
  it('is character based for CJK', () => {
    expect(similarity('你好吗', '你好', zh)).toBeCloseTo(2 / 3);
  });
  it('is 0 for empty input', () => {
    expect(similarity('', '', es)).toBe(0);
  });
});

describe('verdictFor', () => {
  it('uses the thresholds from the spec', () => {
    expect(verdictFor(0.9)).toBe('great');
    expect(verdictFor(0.85)).toBe('great');
    expect(verdictFor(0.7)).toBe('close');
    expect(verdictFor(0.6)).toBe('close');
    expect(verdictFor(0.59)).toBe('retry');
  });
});

describe('scoreAttempt', () => {
  it('picks the best alternative', () => {
    const r = scoreAttempt('me gusta', ['me busca', 'me gusta'], es);
    expect(r.score).toBe(1);
    expect(r.heard).toBe('me gusta');
    expect(r.verdict).toBe('great');
  });
  it('handles no alternatives', () => {
    const r = scoreAttempt('me gusta', [], es);
    expect(r.score).toBe(0);
    expect(r.verdict).toBe('retry');
  });
});

describe('diffHeard', () => {
  it('marks words that do not match', () => {
    expect(diffHeard('levante el brazo derecho', 'levante el vaso derecho', es)).toEqual([
      { text: 'levante', ok: true },
      { text: 'el', ok: true },
      { text: 'vaso', ok: false },
      { text: 'derecho', ok: true },
    ]);
  });
  it('works per character for CJK', () => {
    expect(diffHeard('你好吗', '你好马', zh).map((w) => w.ok)).toEqual([true, true, false]);
  });
});
