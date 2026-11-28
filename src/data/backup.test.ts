import { describe, expect, it } from 'vitest';
import { BackupError, backupFileName, buildBackup, mergeBackup, parseBackup } from './backup';
import type { Card, Phrase, Topic } from './types';

const card = (id: string, english: string, extra: Partial<Card> = {}): Card => ({
  id,
  english,
  langKey: 'es-419',
  formality: 'auto',
  translated: english + '!',
  source: 'mymemory',
  favorite: false,
  createdAt: '2026-11-01T00:00:00.000Z',
  playCount: 0,
  ...extra,
});
const topic = (id: string, name: string, builtIn = false): Topic => ({
  id,
  name,
  icon: '📁',
  builtIn,
  order: 0,
  createdAt: '2026-11-01T00:00:00.000Z',
});
const phrase = (id: string, topicId: string, english: string): Phrase => ({
  id,
  topicId,
  english,
  speaker: 'any',
  builtIn: false,
  createdAt: '2026-11-01T00:00:00.000Z',
});

describe('buildBackup / parseBackup', () => {
  it('round-trips and drops built-in topics', () => {
    const file = buildBackup(
      { topics: [topic('t1', 'Mine'), topic('b1', 'Built', true)], phrases: [phrase('p1', 't1', 'Hi')], cards: [card('c1', 'Hello')] },
      new Date('2026-11-27T10:00:00Z'),
    );
    const parsed = parseBackup(JSON.stringify(file));
    expect(parsed.topics.map((t) => t.id)).toEqual(['t1']);
    expect(parsed.phrases).toHaveLength(1);
    expect(parsed.cards[0].english).toBe('Hello');
    expect(parsed.exportedAt).toBe('2026-11-27T10:00:00.000Z');
  });

  it('names the file with the date', () => {
    expect(backupFileName(new Date('2026-11-27T10:00:00Z'))).toBe('phrase-coach-backup-2026-11-27.json');
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"other"}')).toThrow("isn't a Phrase Coach backup");
  });

  it('rejects backups from a newer version', () => {
    expect(() => parseBackup('{"app":"phrase-coach","schema":99}')).toThrow('newer version');
  });

  it('skips broken entries', () => {
    const parsed = parseBackup(JSON.stringify({ app: 'phrase-coach', schema: 1, cards: [{ id: 1 }, card('c1', 'ok')] }));
    expect(parsed.cards).toHaveLength(1);
  });
});

describe('mergeBackup', () => {
  it('adds new items and never deletes', () => {
    const merged = mergeBackup(
      { topics: [topic('t1', 'A')], phrases: [], cards: [card('c1', 'one')] },
      { topics: [topic('t2', 'B')], phrases: [phrase('p1', 't2', 'x')], cards: [card('c2', 'two')] },
    );
    expect(merged.topics.map((t) => t.id).sort()).toEqual(['t1', 't2']);
    expect(merged.phrases).toHaveLength(1);
    expect(merged.cards.map((c) => c.id).sort()).toEqual(['c1', 'c2']);
  });

  it('de-duplicates cards by phrase, language and formality', () => {
    const merged = mergeBackup(
      { topics: [], phrases: [], cards: [card('c1', 'Hello', { playCount: 2 })] },
      { topics: [], phrases: [], cards: [card('other-id', ' hello ', { favorite: true, playCount: 5, lastPlayedAt: '2026-11-20T00:00:00.000Z' })] },
    );
    expect(merged.cards).toHaveLength(1);
    expect(merged.cards[0]).toMatchObject({ id: 'c1', favorite: true, playCount: 5, lastPlayedAt: '2026-11-20T00:00:00.000Z' });
  });

  it('de-duplicates phrases in the same topic', () => {
    const merged = mergeBackup(
      { topics: [], phrases: [phrase('p1', 't1', 'Hi')], cards: [] },
      { topics: [], phrases: [phrase('p2', 't1', 'hi')], cards: [] },
    );
    expect(merged.phrases).toHaveLength(1);
  });

  it('keeps existing favorite on', () => {
    const merged = mergeBackup(
      { topics: [], phrases: [], cards: [card('c1', 'Hello', { favorite: true })] },
      { topics: [], phrases: [], cards: [card('c1', 'Hello', { favorite: false })] },
    );
    expect(merged.cards[0].favorite).toBe(true);
  });
});
