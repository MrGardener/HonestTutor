import { describe, expect, it } from 'vitest';
import { soundsLike } from './index';

describe('soundsLike', () => {
  it('uses the Spanish engine', async () => {
    expect(await soundsLike('me gusta', 'es-419')).toBe('meh GOOS-tah');
  });
  it('gives pinyin with tone marks for Chinese', async () => {
    expect(await soundsLike('你好', 'zh-CN')).toBe('nǐ hǎo');
  });
  it('gives romaji for kana-only Japanese', async () => {
    expect(await soundsLike('ありがとう', 'ja')).toBe('arigatou');
  });
  it('gives nothing for Japanese with kanji', async () => {
    expect(await soundsLike('日本語', 'ja')).toBeNull();
  });
  it('gives Revised Romanization for Korean', async () => {
    expect(await soundsLike('감사합니다', 'ko')).toBe('gamsahamnida');
  });
  it('gives nothing for French', async () => {
    expect(await soundsLike('Bonjour', 'fr')).toBeNull();
  });
});
