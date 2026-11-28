import { describe, expect, it } from 'vitest';
import { BUILT_IN_PHRASES, BUILT_IN_TOPICS, builtInPhrasesFor, getBuiltInPhrase, seededText, SEED_LANG } from './index';
import { spanishSoundsLike } from '../../pronounce/spanish';

describe('seed content', () => {
  it('has the 8 topics from the spec', () => {
    expect(BUILT_IN_TOPICS.map((t) => t.name)).toEqual([
      'Everyday basics',
      'Food & restaurant',
      'Health & doctor',
      'Travel & transport',
      'Physical therapy tasks & questions',
      'Body parts',
      'Silence-breakers',
      'Instructions for a healthcare worker',
    ]);
  });

  it('has 15–25 phrases per topic', () => {
    for (const t of BUILT_IN_TOPICS) {
      const n = builtInPhrasesFor(t.id).length;
      expect(n, t.id).toBeGreaterThanOrEqual(15);
      expect(n, t.id).toBeLessThanOrEqual(25);
    }
  });

  it('has unique phrase ids', () => {
    const ids = BUILT_IN_PHRASES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every phrase has Spanish in both forms (or one shared form)', () => {
    for (const p of BUILT_IN_PHRASES) {
      expect(seededText(p, SEED_LANG, 'formal')?.text, p.id).toBeTruthy();
      expect(seededText(p, SEED_LANG, 'casual')?.text, p.id).toBeTruthy();
    }
  });

  it('PT topic has both speakers', () => {
    const speakers = new Set(builtInPhrasesFor('pt').map((p) => p.speaker));
    expect(speakers).toEqual(new Set(['me', 'patient']));
  });

  it('switches between formal and casual', () => {
    const p = getBuiltInPhrase('pt-04')!;
    expect(seededText(p, SEED_LANG, 'formal')).toEqual({ text: 'Levante el brazo derecho', hasBoth: true });
    expect(seededText(p, SEED_LANG, 'casual')).toEqual({ text: 'Levanta el brazo derecho', hasBoth: true });
    expect(seededText(getBuiltInPhrase('everyday-02')!, SEED_LANG, 'casual')).toEqual({ text: 'Buenos días', hasBoth: false });
  });

  it('has no ready-made text for other languages', () => {
    expect(seededText(getBuiltInPhrase('pt-04')!, 'fr', 'formal')).toBeNull();
  });

  it('every Spanish phrase gets a sounds-like line', () => {
    for (const p of BUILT_IN_PHRASES) {
      for (const f of ['formal', 'casual'] as const) {
        const out = spanishSoundsLike(seededText(p, SEED_LANG, f)!.text);
        expect(out, p.id).toMatch(/^[a-zA-Z0-9 -]+$/);
      }
    }
  });
});
