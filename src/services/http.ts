export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** fetch with a time limit. Rejects with an Error named 'TimeoutError'. */
export async function fetchWithTimeout(
  fetchFn: FetchLike,
  url: string,
  init: RequestInit,
  ms: number,
): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetchFn(url, { ...init, signal: ctrl.signal });
  } catch (err) {
    if (ctrl.signal.aborted) {
      const e = new Error('Request timed out');
      e.name = 'TimeoutError';
      throw e;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);
