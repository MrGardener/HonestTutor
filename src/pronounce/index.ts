import { getLanguage } from '../config/languages';
import { spanishSoundsLike } from './spanish';
import { romanizeChinese, romanizeJapanese, romanizeKorean } from './romanize';

/** "Sounds-like" or romanized line for a phrase, or null when the language has none. */
export async function soundsLike(text: string, langKey: string): Promise<string | null> {
  const kind = getLanguage(langKey).soundsLike;
  try {
    switch (kind) {
      case 'es':
        return spanishSoundsLike(text) || null;
      case 'pinyin':
        return (await romanizeChinese(text)) || null;
      case 'romaji':
        return await romanizeJapanese(text);
      case 'korean-rr':
        return (await romanizeKorean(text)) || null;
      default:
        return null;
    }
  } catch (err) {
    console.warn('soundsLike failed', err);
    return null;
  }
}
