import { expect, type Page, type Route } from '@playwright/test';

/** Fake speech APIs so tests can see what the app says and simulate the microphone. */
export async function mockSpeech(page: Page, opts: { voices?: boolean; transcript?: string[] } = {}) {
  await page.addInitScript(
    ({ voices, transcript }) => {
      const w = window as unknown as Record<string, unknown>;
      const spoken: { text: string; lang: string; rate: number }[] = [];
      w.__spoken = spoken;
      const list = voices
        ? [
            { name: 'Google español de Estados Unidos', lang: 'es-US', localService: true, default: false, voiceURI: 'g-es-us' },
            { name: 'Google français', lang: 'fr-FR', localService: true, default: false, voiceURI: 'g-fr' },
            { name: 'Google 日本語', lang: 'ja-JP', localService: true, default: false, voiceURI: 'g-ja' },
          ]
        : [];
      const synth = {
        getVoices: () => list,
        speak(u: { text: string; lang: string; rate: number; onend?: () => void }) {
          spoken.push({ text: u.text, lang: u.lang, rate: u.rate });
          setTimeout(() => u.onend?.(), 10);
        },
        cancel() {},
        addEventListener() {},
        removeEventListener() {},
      };
      Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
      class Utterance {
        text: string;
        lang = '';
        rate = 1;
        voice: unknown = null;
        onend: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(t: string) {
          this.text = t;
        }
      }
      w.SpeechSynthesisUtterance = Utterance;
      delete w.SpeechRecognition;
      delete w.webkitSpeechRecognition;
      if (transcript) {
        class Rec {
          lang = '';
          interimResults = false;
          maxAlternatives = 1;
          continuous = false;
          onresult: ((e: unknown) => void) | null = null;
          onerror: ((e: unknown) => void) | null = null;
          onend: (() => void) | null = null;
          start() {
            (window as unknown as Record<string, unknown>).__sttLang = this.lang;
            setTimeout(() => {
              this.onresult?.({ results: [transcript!.map((t) => ({ transcript: t }))] });
              this.onend?.();
            }, 20);
          }
          stop() {}
          abort() {}
        }
        w.webkitSpeechRecognition = Rec;
        w.SpeechRecognition = Rec;
      }
    },
    { voices: opts.voices ?? true, transcript: opts.transcript ?? null },
  );
}

export async function spoken(page: Page): Promise<{ text: string; lang: string; rate: number }[]> {
  return page.evaluate(() => (window as unknown as { __spoken: { text: string; lang: string; rate: number }[] }).__spoken);
}

export interface NetMock {
  grammarMatches?: unknown[];
  translations?: Record<string, string>;
  quota?: boolean;
  calls: { grammar: string[]; translate: string[] };
}

export async function mockNetwork(page: Page, mock: Partial<NetMock> = {}): Promise<NetMock> {
  const state: NetMock = { calls: { grammar: [], translate: [] }, ...mock } as NetMock;
  await page.route('https://api.languagetool.org/**', async (route: Route) => {
    const body = new URLSearchParams(route.request().postData() ?? '');
    state.calls.grammar.push(body.get('text') ?? '');
    await route.fulfill({ json: { matches: state.grammarMatches ?? [] } });
  });
  await page.route('https://api.mymemory.translated.net/**', async (route: Route) => {
    const url = new URL(route.request().url());
    const q = url.searchParams.get('q') ?? '';
    state.calls.translate.push(`${q}|${url.searchParams.get('langpair')}`);
    if (state.quota) {
      await route.fulfill({
        json: { responseStatus: 200, responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.' } },
      });
      return;
    }
    const t = state.translations?.[q] ?? `[${q}]`;
    await route.fulfill({ json: { responseStatus: 200, responseData: { translatedText: t, match: 0.98 } } });
  });
  return state;
}

/** Finish first-launch setup. */
export async function onboard(page: Page, size: 'Large' | 'Extra large' | 'Huge' = 'Large', language = 'Spanish (Latin America)') {
  await page.goto('./');
  await page.getByRole('button', { name: new RegExp(`^${size}`) }).click();
  await page.getByRole('button', { name: new RegExp(language.replace(/[()]/g, '\\$&')) }).click();
  await expect(page.getByRole('button', { name: 'Translate a phrase' })).toBeVisible();
}
