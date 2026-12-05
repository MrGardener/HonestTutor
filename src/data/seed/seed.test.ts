import { describe, expect, it } from 'vitest';
import { BUILT_IN_PHRASES, BUILT_IN_TOPICS, builtInPhrasesFor, getBuiltInPhrase, seededText, SEED_LANG } from './index';
import { spanishSoundsLike } from '../../pronounce/spanish';
import { localGloss } from '../../practice/gloss';

describe('seed content', () => {
  it('has the spec topics plus the healthcare topics', () => {
    expect(BUILT_IN_TOPICS.map((t) => t.name)).toEqual([
      'Everyday basics',
      'Physical therapy tasks & questions',
      'Body parts',
      'Around the house',
      'Medical equipment in care facilities',
      'Nursing care & vital signs',
      "Doctor's exam & medical history",
      'Medications',
      'Hospital stay, surgery & going home',
      'Health & doctor',
      'Instructions for a healthcare worker',
      'Numbers, days & times',
      'Silence-breakers',
      'Food & restaurant',
      'Travel & transport',
    ]);
  });

  it('has at least 200 phrases per topic', () => {
    for (const t of BUILT_IN_TOPICS) {
      expect(builtInPhrasesFor(t.id).length, t.id).toBeGreaterThanOrEqual(200);
    }
  });

  it('lists the most used phrases first', () => {
    expect(builtInPhrasesFor('everyday')[0].english).toBe('Hello');
    expect(builtInPhrasesFor('pt')[0].english).toBe('Does this hurt?');
  });

  it('keeps ids of existing phrases so saved History stays linked', () => {
    expect(getBuiltInPhrase('pt-04')?.english).toBe('Lift your right arm');
    expect(getBuiltInPhrase('everyday-01')?.english).toBe('Hello, how are you?');
  });

  it('has no duplicate English phrases within a topic', () => {
    for (const t of BUILT_IN_TOPICS) {
      const en = builtInPhrasesFor(t.id).map((p) => p.english.toLowerCase());
      expect(new Set(en).size, t.id).toBe(en.length);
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

  it('every Spanish word in the ready-made phrases has an English meaning for flashcards', () => {
    const missing = new Set<string>();
    for (const p of BUILT_IN_PHRASES) {
      for (const f of ['formal', 'casual'] as const) {
        for (const w of seededText(p, SEED_LANG, f)!.text.split(/\s+/)) {
          if (/\p{L}/u.test(w) && !localGloss(w, SEED_LANG)) missing.add(w);
        }
      }
    }
    expect([...missing]).toEqual([]);
  });
});
