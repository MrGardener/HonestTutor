import { beforeEach, describe, expect, it } from 'vitest';
import { memoryKV, openIdbKV } from './db';
import { Repo } from './repo';

let repo: Repo;
let clock = 0;
const now = () => new Date(Date.UTC(2026, 10, 27, 12, 0, clock++));

beforeEach(() => {
  clock = 0;
  repo = new Repo(memoryKV(), now);
});

const card = (english: string, langKey = 'es-419') => ({
  english,
  langKey,
  formality: 'auto' as const,
  translated: `${english}-t`,
  source: 'mymemory' as const,
});

describe('Repo settings', () => {
  it('returns defaults and saves changes', async () => {
    expect((await repo.getSettings()).textScale).toBe('XL');
    await repo.saveSettings({ textScale: 'XXL', onboarded: true });
    const s = await repo.getSettings();
    expect(s.textScale).toBe('XXL');
    expect(s.onboarded).toBe(true);
    expect(s.rateSlow).toBe(0.6);
  });
});

describe('Repo topics', () => {
  it('creates, renames, deletes and restores a topic with its phrases', async () => {
    const t = await repo.createTopic('  Garden  ');
    expect(t.name).toBe('Garden');
    await repo.addPhrase(t.id, 'Water the plants');
    await repo.renameTopic(t.id, 'My garden');
    expect((await repo.listUserTopics())[0].name).toBe('My garden');

    const removed = await repo.deleteTopic(t.id);
    expect(removed?.phrases).toHaveLength(1);
    expect(await repo.listUserTopics()).toHaveLength(0);
    expect(await repo.listUserPhrases()).toHaveLength(0);

    await repo.restoreTopic(removed!);
    expect(await repo.listUserTopics()).toHaveLength(1);
    expect(await repo.listUserPhrases(t.id)).toHaveLength(1);
  });

  it('orders topics by creation', async () => {
    await repo.createTopic('A');
    await repo.createTopic('B');
    expect((await repo.listUserTopics()).map((t) => t.name)).toEqual(['A', 'B']);
  });
});

describe('Repo cards', () => {
  it('records a card once per phrase/language/formality', async () => {
    const a = await repo.recordCard(card('Hello'));
    const b = await repo.recordCard(card(' hello '));
    expect(b.id).toBe(a.id);
    expect(await repo.listCards()).toHaveLength(1);
    await repo.recordCard(card('Hello', 'fr'));
    expect(await repo.listCards()).toHaveLength(2);
  });

  it('lists newest first', async () => {
    await repo.recordCard(card('one'));
    await repo.recordCard(card('two'));
    expect((await repo.listCards()).map((c) => c.english)).toEqual(['two', 'one']);
  });

  it('keeps favorite when re-recorded', async () => {
    const a = await repo.recordCard(card('Hello'));
    await repo.setFavorite(a.id, true);
    const again = await repo.recordCard(card('Hello'));
    expect(again.favorite).toBe(true);
  });

  it('counts plays', async () => {
    const a = await repo.recordCard(card('Hello'));
    await repo.markPlayed(a.id);
    await repo.markPlayed(a.id);
    expect((await repo.getCard(a.id))?.playCount).toBe(2);
  });

  it('clears history but keeps favorites', async () => {
    const a = await repo.recordCard(card('keep'));
    await repo.recordCard(card('drop'));
    await repo.setFavorite(a.id, true);
    const removed = await repo.clearHistory();
    expect(removed.map((c) => c.english)).toEqual(['drop']);
    expect((await repo.listCards()).map((c) => c.english)).toEqual(['keep']);
  });

  it('deletes a card and returns it for undo', async () => {
    const a = await repo.recordCard(card('Hello'));
    const removed = await repo.deleteCard(a.id);
    expect(removed?.english).toBe('Hello');
    expect(await repo.listCards()).toHaveLength(0);
    await repo.putCard(removed!);
    expect(await repo.listCards()).toHaveLength(1);
  });
});

describe('Repo cache', () => {
  it('stores translations', async () => {
    const c = repo.cacheStore();
    await c.put('k', 'v');
    expect(await c.get('k')).toBe('v');
    expect(await c.get('missing')).toBeUndefined();
  });
});

describe('IndexedDB backend', () => {
  it('persists data across opens', async () => {
    const name = `test-${Math.random()}`;
    const r1 = new Repo(await openIdbKV(name));
    await r1.saveSettings({ targetLang: 'fr' });
    await r1.recordCard(card('Hello'));
    const r2 = new Repo(await openIdbKV(name));
    expect((await r2.getSettings()).targetLang).toBe('fr');
    expect(await r2.listCards()).toHaveLength(1);
  });
});
