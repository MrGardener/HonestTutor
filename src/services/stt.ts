/** Speech recognition (Chrome's webkitSpeechRecognition). */

export type SttErrorKind = 'unsupported' | 'permission' | 'offline' | 'no-speech' | 'error';

export class SttError extends Error {
  constructor(public kind: SttErrorKind) {
    super(kind);
  }
}

interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionCtor = new () => RecognitionLike;

function getCtor(): RecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export const sttSupported = () => getCtor() !== undefined;

export function mapSttError(code: string): SttErrorKind {
  if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') return 'permission';
  if (code === 'network') return 'offline';
  if (code === 'no-speech' || code === 'aborted') return 'no-speech';
  return 'error';
}

let current: RecognitionLike | null = null;

/** Listen once. Resolves with up to 3 possible transcripts. */
export function listen(lang: string): Promise<string[]> {
  const Ctor = getCtor();
  if (!Ctor) return Promise.reject(new SttError('unsupported'));
  current?.abort();
  return new Promise((resolve, reject) => {
    const rec = new Ctor();
    current = rec;
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    rec.continuous = false;
    let settled = false;
    rec.onresult = (e) => {
      settled = true;
      const first = e.results[0];
      const alts: string[] = [];
      for (let i = 0; i < first.length; i++) alts.push(first[i].transcript);
      resolve(alts);
    };
    rec.onerror = (e) => {
      settled = true;
      reject(new SttError(mapSttError(e.error)));
    };
    rec.onend = () => {
      current = null;
      if (!settled) reject(new SttError('no-speech'));
    };
    rec.start();
  });
}

export function stopListening() {
  current?.stop();
}
