import { dayKey } from './state';

export const TICK_MS = 5000;
export const FLUSH_MS = 30_000;
export const IDLE_MS = 90_000;
const LEARNING_ROUTES = ['/practice', '/flashcards', '/translate'];

let lastActivity = Number.NEGATIVE_INFINITY;

/** Tell the tracker that the person is actively using the app (e.g. audio just played). */
export function markActivity() {
  lastActivity = Date.now();
}

export const isLearningPath = (path: string) =>
  LEARNING_ROUTES.some((r) => path === r || path.startsWith(`${r}/`));

export interface TrackerOptions {
  getPath: () => string;
  save: (addSeconds: number, day: string) => void | Promise<void>;
  now?: () => Date;
}

/** Counts active learning time. Returns a function that stops the tracker. */
export function startTracker({ getPath, save, now = () => new Date() }: TrackerOptions): () => void {
  let pending = 0;
  let pendingDay = dayKey(now());

  const flush = () => {
    if (pending > 0) {
      const add = pending;
      pending = 0;
      void save(add, pendingDay);
    }
  };

  const tick = () => {
    const day = dayKey(now());
    if (day !== pendingDay) {
      flush();
      pendingDay = day;
    }
    const active =
      isLearningPath(getPath()) && document.visibilityState === 'visible' && Date.now() - lastActivity <= IDLE_MS;
    if (active) pending += TICK_MS / 1000;
  };

  const onActivity = () => markActivity();
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') flush();
  };

  const tickTimer = setInterval(tick, TICK_MS);
  const flushTimer = setInterval(flush, FLUSH_MS);
  document.addEventListener('pointerdown', onActivity, true);
  document.addEventListener('keydown', onActivity, true);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', flush);

  return () => {
    clearInterval(tickTimer);
    clearInterval(flushTimer);
    document.removeEventListener('pointerdown', onActivity, true);
    document.removeEventListener('keydown', onActivity, true);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', flush);
    flush();
  };
}
