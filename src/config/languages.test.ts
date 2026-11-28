import { describe, expect, it } from 'vitest';
import { DEFAULT_LANG, LANGUAGES, getLanguage } from './languages';

describe('language registry', () => {
  it('has unique keys', () => {
    const keys = LANGUAGES.map((l) => l.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('every entry is complete', () => {
    for (const l of LANGUAGES) {
      expect(l.name).toBeTruthy();
      expect(l.nativeName).toBeTruthy();
      expect(l.translateCode).toBeTruthy();
      expect(l.ttsLangs.length).toBeGreaterThan(0);
      expect(l.sttLang).toMatch(/^[a-z]{2,3}(-[A-Za-z0-9]+)*$/);
    }
  });

  it('includes the 8 required languages', () => {
    expect(LANGUAGES.map((l) => l.key)).toEqual([
      'es-419', 'fr', 'it', 'pt-BR', 'de', 'ja', 'zh-CN', 'ko',
    ]);
  });

  it('prefers US/Mexican Spanish voices', () => {
    expect(getLanguage('es-419').ttsLangs.slice(0, 2)).toEqual(['es-US', 'es-MX']);
  });

  it('falls back to the default language for unknown keys', () => {
    expect(getLanguage('xx').key).toBe(DEFAULT_LANG);
  });
});
