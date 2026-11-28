/** App-wide settings that a maintainer may change. */
export const APP_CONFIG = {
  /**
   * Optional contact email for the MyMemory translator ("de" parameter).
   * Blank: 5,000 characters/day. With an email: about 50,000/day.
   * The repository is public, so only use an address that is fine to publish.
   */
  myMemoryEmail: '',
  grammarUrl: 'https://api.languagetool.org/v2/check',
  translateUrl: 'https://api.mymemory.translated.net/get',
  grammarTimeoutMs: 3000,
  translateTimeoutMs: 8000,
};
