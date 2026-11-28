/** Romanization for Japanese, Chinese and Korean. Libraries load only when needed. */

export async function romanizeChinese(text: string): Promise<string> {
  const { pinyin } = await import('pinyin-pro');
  return pinyin(text, { toneType: 'symbol', nonZh: 'consecutive' })
    .replace(/\s*[，。！？、；：]\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Japanese: kana only. Full kanji reading needs a dictionary of several MB, too heavy
 * for the phone, so phrases containing kanji get no romaji line (see docs/probes.md).
 */
export async function romanizeJapanese(text: string): Promise<string | null> {
  const wanakana = await import('wanakana');
  const cleaned = text.replace(/[。、！？「」・\s!?.,]/g, ' ').trim();
  if (!cleaned) return null;
  if (Array.from(cleaned).some((c) => wanakana.isKanji(c))) return null;
  if (!Array.from(cleaned.replace(/\s/g, '')).every((c) => wanakana.isKana(c) || c === 'ー')) return null;
  return wanakana.toRomaji(cleaned).replace(/\s+/g, ' ');
}

export async function romanizeKorean(text: string): Promise<string> {
  const { koreanRomanize } = await import('./korean');
  return koreanRomanize(text);
}
