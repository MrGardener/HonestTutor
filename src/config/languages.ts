/**
 * Language registry. To add a language, add one entry to LANGUAGES.
 */
export type SoundsLikeKind = 'es' | 'romaji' | 'pinyin' | 'korean-rr' | null;

export interface LanguageDef {
  /** Unique key, also used in stored data. */
  key: string;
  /** English name shown in the app. */
  name: string;
  /** Name in the language itself. */
  nativeName: string;
  /** Code sent to the MyMemory translator. */
  translateCode: string;
  /** Preferred voice locales, best first. */
  ttsLangs: string[];
  /** Locale for speech recognition. */
  sttLang: string;
  soundsLike: SoundsLikeKind;
  /** 'space' = words separated by spaces, 'intl' = use Intl.Segmenter (CJK). */
  segmentation: 'space' | 'intl';
  /** Whether formal/casual matters (only used for ready-made phrases). */
  hasFormality: boolean;
}

export const LANGUAGES: LanguageDef[] = [
  {
    key: 'es-419',
    name: 'Spanish (Latin America)',
    nativeName: 'Español',
    translateCode: 'es-MX',
    ttsLangs: ['es-US', 'es-MX', 'es-419', 'es'],
    sttLang: 'es-MX',
    soundsLike: 'es',
    segmentation: 'space',
    hasFormality: true,
  },
  {
    key: 'fr',
    name: 'French',
    nativeName: 'Français',
    translateCode: 'fr',
    ttsLangs: ['fr-FR', 'fr-CA', 'fr'],
    sttLang: 'fr-FR',
    soundsLike: null,
    segmentation: 'space',
    hasFormality: true,
  },
  {
    key: 'it',
    name: 'Italian',
    nativeName: 'Italiano',
    translateCode: 'it',
    ttsLangs: ['it-IT', 'it'],
    sttLang: 'it-IT',
    soundsLike: null,
    segmentation: 'space',
    hasFormality: true,
  },
  {
    key: 'pt-BR',
    name: 'Portuguese (Brazil)',
    nativeName: 'Português',
    translateCode: 'pt-BR',
    ttsLangs: ['pt-BR', 'pt'],
    sttLang: 'pt-BR',
    soundsLike: null,
    segmentation: 'space',
    hasFormality: true,
  },
  {
    key: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    translateCode: 'de',
    ttsLangs: ['de-DE', 'de'],
    sttLang: 'de-DE',
    soundsLike: null,
    segmentation: 'space',
    hasFormality: true,
  },
  {
    key: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    translateCode: 'ja',
    ttsLangs: ['ja-JP', 'ja'],
    sttLang: 'ja-JP',
    soundsLike: 'romaji',
    segmentation: 'intl',
    hasFormality: false,
  },
  {
    key: 'zh-CN',
    name: 'Chinese (Mandarin)',
    nativeName: '中文',
    translateCode: 'zh-CN',
    ttsLangs: ['zh-CN', 'cmn-Hans-CN', 'zh'],
    sttLang: 'zh-CN',
    soundsLike: 'pinyin',
    segmentation: 'intl',
    hasFormality: false,
  },
  {
    key: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    translateCode: 'ko',
    ttsLangs: ['ko-KR', 'ko'],
    sttLang: 'ko-KR',
    soundsLike: 'korean-rr',
    segmentation: 'intl',
    hasFormality: false,
  },
];

export const DEFAULT_LANG = 'es-419';

export function getLanguage(key: string): LanguageDef {
  return LANGUAGES.find((l) => l.key === key) ?? LANGUAGES[0];
}
