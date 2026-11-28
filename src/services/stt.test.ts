import { afterEach, describe, expect, it } from 'vitest';
import { listen, mapSttError, SttError, sttSupported } from './stt';

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

class FakeRec {
  lang = '';
  interimResults = true;
  maxAlternatives = 1;
  continuous = true;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  static mode: 'ok' | 'denied' | 'silent' = 'ok';
  static last: FakeRec;
  start() {
    FakeRec.last = this;
    setTimeout(() => {
      if (FakeRec.mode === 'ok') this.onresult?.({ results: [[{ transcript: 'me gusta' }, { transcript: 'me busta' }]] });
      if (FakeRec.mode === 'denied') this.onerror?.({ error: 'not-allowed' });
      this.onend?.();
    });
  }
  stop() {}
  abort() {}
}

describe('stt', () => {
  it('maps error codes to plain kinds', () => {
    expect(mapSttError('not-allowed')).toBe('permission');
    expect(mapSttError('network')).toBe('offline');
    expect(mapSttError('no-speech')).toBe('no-speech');
    expect(mapSttError('weird')).toBe('error');
  });

  it('is unsupported without the API', async () => {
    expect(sttSupported()).toBe(false);
    await expect(listen('es-MX')).rejects.toMatchObject({ kind: 'unsupported' });
  });

  it('returns alternatives', async () => {
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRec;
    FakeRec.mode = 'ok';
    expect(await listen('es-MX')).toEqual(['me gusta', 'me busta']);
    expect(FakeRec.last.lang).toBe('es-MX');
    expect(FakeRec.last.maxAlternatives).toBe(3);
    expect(FakeRec.last.interimResults).toBe(false);
  });

  it('reports permission problems', async () => {
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRec;
    FakeRec.mode = 'denied';
    await expect(listen('es-MX')).rejects.toBeInstanceOf(SttError);
  });

  it('reports silence', async () => {
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRec;
    FakeRec.mode = 'silent';
    await expect(listen('es-MX')).rejects.toMatchObject({ kind: 'no-speech' });
  });
});
