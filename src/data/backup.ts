import { cardIdentity } from './repo';
import type { Card, Phrase, Settings, Topic } from './types';

export const BACKUP_APP = 'phrase-coach';
export const BACKUP_SCHEMA = 1;

export interface BackupData {
  settings?: Settings;
  topics: Topic[];
  phrases: Phrase[];
  cards: Card[];
}

export interface BackupFile extends BackupData {
  app: typeof BACKUP_APP;
  schema: number;
  exportedAt: string;
}

export class BackupError extends Error {}

export function buildBackup(data: BackupData, now = new Date()): BackupFile {
  return {
    app: BACKUP_APP,
    schema: BACKUP_SCHEMA,
    exportedAt: now.toISOString(),
    settings: data.settings,
    topics: data.topics.filter((t) => !t.builtIn),
    phrases: data.phrases.filter((p) => !p.builtIn),
    cards: data.cards,
  };
}

export function backupFileName(now = new Date()): string {
  const d = now.toISOString().slice(0, 10);
  return `phrase-coach-backup-${d}.json`;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Read a backup file. Throws BackupError with a plain-language message if it can't be used. */
export function parseBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError("This file isn't a Phrase Coach backup.");
  }
  if (!isObj(data) || data.app !== BACKUP_APP) throw new BackupError("This file isn't a Phrase Coach backup.");
  if (typeof data.schema !== 'number' || data.schema > BACKUP_SCHEMA) {
    throw new BackupError('This backup was made by a newer version of the app. Please update the app first.');
  }
  const arr = (k: string) => (Array.isArray(data[k]) ? (data[k] as unknown[]).filter(isObj) : []);
  const cards = arr('cards').filter(
    (c) => typeof c.id === 'string' && typeof c.english === 'string' && typeof c.translated === 'string' && typeof c.langKey === 'string',
  ) as unknown as Card[];
  const topics = arr('topics').filter((t) => typeof t.id === 'string' && typeof t.name === 'string') as unknown as Topic[];
  const phrases = arr('phrases').filter(
    (p) => typeof p.id === 'string' && typeof p.english === 'string' && typeof p.topicId === 'string',
  ) as unknown as Phrase[];
  return {
    app: BACKUP_APP,
    schema: data.schema,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '',
    settings: isObj(data.settings) ? (data.settings as unknown as Settings) : undefined,
    topics,
    phrases,
    cards: cards.map((c) => ({ ...c, playCount: c.playCount ?? 0, favorite: !!c.favorite, formality: c.formality ?? 'auto', source: c.source ?? 'mymemory' })),
  };
}

const later = (a?: string, b?: string) => (!a ? b : !b ? a : a > b ? a : b);

/** Merge a backup into existing data. Never deletes anything. */
export function mergeBackup(existing: BackupData, incoming: BackupData): BackupData {
  const topics = new Map(existing.topics.map((t) => [t.id, t]));
  for (const t of incoming.topics) if (!topics.has(t.id)) topics.set(t.id, t);

  const phrases = new Map(existing.phrases.map((p) => [p.id, p]));
  const phraseKeys = new Set(existing.phrases.map((p) => `${p.topicId}|${p.english.trim().toLowerCase()}`));
  for (const p of incoming.phrases) {
    const k = `${p.topicId}|${p.english.trim().toLowerCase()}`;
    if (!phrases.has(p.id) && !phraseKeys.has(k)) {
      phrases.set(p.id, p);
      phraseKeys.add(k);
    }
  }

  const cards = new Map(existing.cards.map((c) => [c.id, c]));
  const byIdentity = new Map(existing.cards.map((c) => [cardIdentity(c), c.id]));
  for (const c of incoming.cards) {
    const matchId = cards.has(c.id) ? c.id : byIdentity.get(cardIdentity(c));
    if (matchId) {
      const cur = cards.get(matchId)!;
      cards.set(matchId, {
        ...cur,
        favorite: cur.favorite || c.favorite,
        playCount: Math.max(cur.playCount ?? 0, c.playCount ?? 0),
        lastPlayedAt: later(cur.lastPlayedAt, c.lastPlayedAt),
      });
    } else {
      cards.set(c.id, c);
      byIdentity.set(cardIdentity(c), c.id);
    }
  }

  return {
    settings: existing.settings,
    topics: [...topics.values()],
    phrases: [...phrases.values()],
    cards: [...cards.values()],
  };
}
