import { describe, expect, it } from 'vitest';
import { koreanRomanize } from './korean';

describe('koreanRomanize', () => {
  it.each([
    ['안녕하세요', 'annyeonghaseyo'],
    ['감사합니다', 'gamsahamnida'],
    ['한국어', 'hangugeo'],
    ['김치', 'gimchi'],
    ['서울', 'seoul'],
    ['학교', 'hakgyo'],
    ['신라', 'silla'],
    ['좋아요', 'joayo'],
    ['괜찮아요', 'gwaenchanayo'],
    ['축하해요', 'chukahaeyo'],
    ['좋다', 'jota'],
    ['어디가 아파요?', 'eodiga apayo'],
    ['물', 'mul'],
    ['국물', 'gungmul'],
  ])('%s → %s', (input, expected) => {
    expect(koreanRomanize(input)).toBe(expected);
  });

  it('leaves non-Korean text alone', () => {
    expect(koreanRomanize('ABC 123')).toBe('ABC 123');
  });
});
