import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { markActivity, startTracker } from './tracker';

let path = '/practice/x';
const saves: [number, string][] = [];
let stop: () => void;

const setVisibility = (v: 'visible' | 'hidden') => {
  Object.defineProperty(document, 'visibilityState', { value: v, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
};
const total = () => saves.reduce((a, s) => a + s[0], 0);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 5, 15, 10, 0, 0));
  saves.length = 0;
  path = '/practice/x';
  setVisibility('visible');
  stop = startTracker({ getPath: () => path, save: (s, d) => void saves.push([s, d]) });
  markActivity();
});
afterEach(() => {
  stop();
  vi.useRealTimers();
});

describe('tracker', () => {
  it('counts seconds on learning routes and flushes every 30 s', () => {
    vi.advanceTimersByTime(30_000);
    expect(saves).toEqual([[30, '2026-06-15']]);
  });
  it('counts only on practice, flashcards and translate', () => {
    for (const p of ['/', '/settings', '/pet', '/topics', '/history']) {
      path = p;
      vi.advanceTimersByTime(30_000);
    }
    expect(total()).toBe(0);
    for (const p of ['/flashcards/home', '/translate', '/practice/abc']) {
      path = p;
      markActivity();
      vi.advanceTimersByTime(30_000);
    }
    expect(total()).toBe(90);
  });
  it('does not count while the page is hidden', () => {
    setVisibility('hidden');
    vi.advanceTimersByTime(60_000);
    expect(total()).toBe(0);
  });
  it('stops counting after 90 s without interaction, resumes on activity', () => {
    vi.advanceTimersByTime(120_000);
    expect(total()).toBe(90);
    document.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(30_000);
    expect(total()).toBe(120);
  });
  it('keydown counts as interaction', () => {
    vi.advanceTimersByTime(100_000);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    vi.advanceTimersByTime(30_000);
    expect(total()).toBe(110); // 90 before the pause, then ticks at 105..120 flushed
  });
  it('flushes when the page is hidden', () => {
    vi.advanceTimersByTime(10_000);
    expect(saves).toEqual([]);
    setVisibility('hidden');
    expect(saves).toEqual([[10, '2026-06-15']]);
  });
  it('flushes on pagehide and on stop', () => {
    vi.advanceTimersByTime(5000);
    window.dispatchEvent(new Event('pagehide'));
    expect(total()).toBe(5);
    vi.advanceTimersByTime(5000);
    stop();
    expect(total()).toBe(10);
  });
  it('splits time at midnight', () => {
    vi.setSystemTime(new Date(2026, 5, 15, 23, 59, 40));
    markActivity();
    vi.advanceTimersByTime(30_000);
    markActivity();
    vi.advanceTimersByTime(30_000);
    const byDay = new Map<string, number>();
    for (const [s, d] of saves) byDay.set(d, (byDay.get(d) ?? 0) + s);
    expect(byDay.get('2026-06-15')).toBeGreaterThan(0);
    expect(byDay.get('2026-06-16')).toBeGreaterThan(0);
  });
});
