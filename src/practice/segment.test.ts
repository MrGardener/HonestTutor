import { describe, expect, it } from 'vitest';
import { segmentWords } from './segment';

const es = { segmentation: 'space' as const, sttLang: 'es-MX' };
const ja = { segmentation: 'intl' as const, sttLang: 'ja-JP' };
const zh = { segmentation: 'intl' as const, sttLang: 'zh-CN' };
const ko = { segmentation: 'intl' as const, sttLang: 'ko-KR' };

describe('segmentWords', () => {
  it('splits spaced languages and drops punctuation', () => {
    expect(segmentWords('¿Dónde le duele?', es).map((w) => w.speak)).toEqual(['Dónde', 'le', 'duele']);
  });

  it('ignores stray punctuation tokens', () => {
    expect(segmentWords('Hola , amigo !', es).map((w) => w.speak)).toEqual(['Hola', 'amigo']);
  });

  it('splits Japanese into several words', () => {
    const words = segmentWords('私は学生です。', ja);
    expect(words.length).toBeGreaterThan(1);
    expect(words.map((w) => w.speak).join('')).toBe('私は学生です');
  });

  it('splits Chinese without punctuation', () => {
    const words = segmentWords('你好，我很好。', zh).map((w) => w.speak);
    expect(words.join('')).toBe('你好我很好');
  });

  it('splits Korean on spaces', () => {
    expect(segmentWords('안녕하세요 친구', ko).map((w) => w.speak)).toEqual(['안녕하세요', '친구']);
  });
});
