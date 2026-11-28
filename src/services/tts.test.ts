import { describe, expect, it } from 'vitest';
import { pickVoice, voicesFor } from './tts';

const v = (name: string, lang: string, localService = true) => ({ name, lang, localService });
const voices = [
  v('Microsoft Spain', 'es-ES'),
  v('Google español de Estados Unidos', 'es-US'),
  v('Google español', 'es-ES'),
  v('Mexico voice', 'es_MX'),
  v('Google français', 'fr-FR'),
  v('English', 'en-US'),
];
const es = ['es-US', 'es-MX', 'es-419', 'es'];

describe('voicesFor', () => {
  it('orders Spanish voices US, then Mexico, then others', () => {
    expect(voicesFor(voices, es).map((x) => x.name)).toEqual([
      'Google español de Estados Unidos',
      'Mexico voice',
      'Google español',
      'Microsoft Spain',
    ]);
  });
  it('ignores other languages', () => {
    expect(voicesFor(voices, ['ko-KR', 'ko'])).toEqual([]);
  });
});

describe('pickVoice', () => {
  it('uses the saved voice when available', () => {
    expect(pickVoice(voices, es, 'Microsoft Spain')?.name).toBe('Microsoft Spain');
  });
  it('falls back to the best voice', () => {
    expect(pickVoice(voices, es, 'Gone')?.name).toBe('Google español de Estados Unidos');
  });
});
