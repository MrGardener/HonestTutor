import { getLanguage } from '../config/languages';
import { markActivity } from '../pet/tracker';

export interface VoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
}

const norm = (l: string) => l.replace('_', '-').toLowerCase();

/** Voices that can speak the language, best first. */
export function voicesFor<T extends VoiceLike>(voices: T[], ttsLangs: string[]): T[] {
  const scored: { v: T; score: number }[] = [];
  for (const v of voices) {
    const vl = norm(v.lang);
    let best = -1;
    ttsLangs.forEach((want, i) => {
      const w = norm(want);
      const rank = ttsLangs.length - i;
      if (vl === w) best = Math.max(best, rank * 10 + 5);
      else if (vl.split('-')[0] === w.split('-')[0] && !w.includes('-')) best = Math.max(best, rank * 10);
    });
    if (best < 0) {
      // any voice of the same base language as the first preference
      if (vl.split('-')[0] === norm(ttsLangs[0]).split('-')[0]) best = 1;
      else continue;
    }
    if (/google/i.test(v.name)) best += 3;
    if (v.localService) best += 1;
    scored.push({ v, score: best });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.v);
}

export function pickVoice<T extends VoiceLike>(voices: T[], ttsLangs: string[], preferredName?: string): T | undefined {
  const list = voicesFor(voices, ttsLangs);
  return list.find((v) => v.name === preferredName) ?? list[0];
}

export const ttsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

let voicesPromise: Promise<SpeechSynthesisVoice[]> | null = null;

/** Voices load asynchronously on Android; wait for them (up to 2 s). */
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!ttsSupported()) return Promise.resolve([]);
  const now = speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  if (!voicesPromise) {
    voicesPromise = new Promise((resolve) => {
      const done = () => {
        const v = speechSynthesis.getVoices();
        if (v.length) {
          speechSynthesis.removeEventListener('voiceschanged', done);
          resolve(v);
        }
      };
      speechSynthesis.addEventListener('voiceschanged', done);
      setTimeout(() => {
        voicesPromise = null;
        resolve(speechSynthesis.getVoices());
      }, 2000);
    });
  }
  return voicesPromise;
}

export async function hasVoiceFor(langKey: string): Promise<boolean> {
  const voices = await loadVoices();
  return voicesFor(voices, getLanguage(langKey).ttsLangs).length > 0;
}

/** Speak text. Stops anything already playing first. Resolves when finished. */
export async function speak(text: string, langKey: string, rate = 1, voiceName?: string): Promise<void> {
  markActivity();
  if (!ttsSupported() || !text.trim()) return;
  const lang = getLanguage(langKey);
  const voices = await loadVoices();
  const voice = pickVoice(voices, lang.ttsLangs, voiceName);
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice?.lang ?? lang.ttsLangs[0];
  if (voice) u.voice = voice;
  u.rate = rate;
  await new Promise<void>((resolve) => {
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
    // Safety net: some engines never fire onend.
    setTimeout(resolve, Math.max(4000, text.length * 250 / rate));
  });
}

export function stopSpeaking() {
  if (ttsSupported()) speechSynthesis.cancel();
}
