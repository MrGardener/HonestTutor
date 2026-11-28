import { openDB, type IDBPDatabase } from 'idb';

export const DB_NAME = 'phrase-coach';
export const DB_VERSION = 1;
export const STORES = ['settings', 'topics', 'phrases', 'cards', 'cache'] as const;
export type StoreName = (typeof STORES)[number];

const KEY_PATH: Record<StoreName, string> = {
  settings: 'id',
  topics: 'id',
  phrases: 'id',
  cards: 'id',
  cache: 'key',
};

/** Minimal key-value store used by the repository. */
export interface KV {
  getAll<T>(store: StoreName): Promise<T[]>;
  get<T>(store: StoreName, key: string): Promise<T | undefined>;
  put<T>(store: StoreName, value: T): Promise<void>;
  delete(store: StoreName, key: string): Promise<void>;
  clear(store: StoreName): Promise<void>;
  readonly persistent: boolean;
}

export async function openIdbKV(name = DB_NAME): Promise<KV> {
  const db: IDBPDatabase = await openDB(name, DB_VERSION, {
    upgrade(database) {
      for (const s of STORES) {
        if (!database.objectStoreNames.contains(s)) {
          const os = database.createObjectStore(s, { keyPath: KEY_PATH[s] });
          if (s === 'phrases') os.createIndex('topicId', 'topicId');
        }
      }
    },
  });
  return {
    persistent: true,
    getAll: (s) => db.getAll(s),
    get: (s, k) => db.get(s, k),
    put: async (s, v) => void (await db.put(s, v)),
    delete: (s, k) => db.delete(s, k),
    clear: (s) => db.clear(s),
  };
}

/** Fallback when storage is unavailable: works for this session only. */
export function memoryKV(): KV {
  const maps = new Map<StoreName, Map<string, unknown>>(STORES.map((s) => [s, new Map()]));
  const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  return {
    persistent: false,
    getAll: async <T>(s: StoreName) => [...maps.get(s)!.values()].map(clone) as T[],
    get: async <T>(s: StoreName, k: string) => clone(maps.get(s)!.get(k)) as T | undefined,
    put: async (s, v) => void maps.get(s)!.set((v as Record<string, string>)[KEY_PATH[s]], clone(v)),
    delete: async (s, k) => void maps.get(s)!.delete(k),
    clear: async (s) => maps.get(s)!.clear(),
  };
}

export async function openKV(): Promise<KV> {
  try {
    const kv = await openIdbKV();
    try {
      await navigator.storage?.persist?.();
    } catch {
      /* not supported: fine */
    }
    return kv;
  } catch (err) {
    console.warn('IndexedDB unavailable, using memory only', err);
    return memoryKV();
  }
}
