import type { KV } from './db';
import { newId } from './id';
import { DEFAULT_SETTINGS, type Card, type CardFormality, type Phrase, type Settings, type Topic } from './types';
import { normalizeEnglish, type TranslationCacheStore } from '../services/translate';

export const cardIdentity = (c: Pick<Card, 'english' | 'langKey' | 'formality'>) =>
  `${normalizeEnglish(c.english)}|${c.langKey}|${c.formality}`;

export interface NewCard {
  english: string;
  langKey: string;
  formality: CardFormality;
  translated: string;
  soundsLike?: string;
  source: Card['source'];
  phraseId?: string;
  lowConfidence?: boolean;
}

export class Repo {
  constructor(
    private kv: KV,
    private now: () => Date = () => new Date(),
  ) {}

  get persistent() {
    return this.kv.persistent;
  }

  private stamp() {
    return this.now().toISOString();
  }

  // ---- settings
  async getSettings(): Promise<Settings> {
    const s = await this.kv.get<Settings>('settings', 'main');
    return { ...DEFAULT_SETTINGS, ...s };
  }

  async saveSettings(patch: Partial<Settings>): Promise<Settings> {
    const next = { ...(await this.getSettings()), ...patch, id: 'main' as const };
    await this.kv.put('settings', next);
    return next;
  }

  // ---- user topics
  async listUserTopics(): Promise<Topic[]> {
    const all = await this.kv.getAll<Topic>('topics');
    return all.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  }

  async createTopic(name: string): Promise<Topic> {
    const topics = await this.listUserTopics();
    const topic: Topic = {
      id: newId('t'),
      name: name.trim(),
      icon: '📁',
      builtIn: false,
      order: topics.length ? Math.max(...topics.map((t) => t.order)) + 1 : 0,
      createdAt: this.stamp(),
    };
    await this.kv.put('topics', topic);
    return topic;
  }

  async renameTopic(id: string, name: string): Promise<void> {
    const t = await this.kv.get<Topic>('topics', id);
    if (t) await this.kv.put('topics', { ...t, name: name.trim() });
  }

  /** Deletes a user topic and its phrases. Returns what was removed so it can be undone. */
  async deleteTopic(id: string): Promise<{ topic: Topic; phrases: Phrase[] } | null> {
    const topic = await this.kv.get<Topic>('topics', id);
    if (!topic) return null;
    const phrases = await this.listUserPhrases(id);
    for (const p of phrases) await this.kv.delete('phrases', p.id);
    await this.kv.delete('topics', id);
    return { topic, phrases };
  }

  async restoreTopic(saved: { topic: Topic; phrases: Phrase[] }): Promise<void> {
    await this.kv.put('topics', saved.topic);
    for (const p of saved.phrases) await this.kv.put('phrases', p);
  }

  // ---- user phrases
  async listUserPhrases(topicId?: string): Promise<Phrase[]> {
    const all = await this.kv.getAll<Phrase>('phrases');
    return all
      .filter((p) => topicId === undefined || p.topicId === topicId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async addPhrase(topicId: string, english: string): Promise<Phrase> {
    const phrase: Phrase = {
      id: newId('p'),
      topicId,
      english: english.trim(),
      speaker: 'any',
      builtIn: false,
      createdAt: this.stamp(),
    };
    await this.kv.put('phrases', phrase);
    return phrase;
  }

  async deletePhrase(id: string): Promise<Phrase | null> {
    const p = await this.kv.get<Phrase>('phrases', id);
    if (!p) return null;
    await this.kv.delete('phrases', id);
    return p;
  }

  async restorePhrase(p: Phrase): Promise<void> {
    await this.kv.put('phrases', p);
  }

  // ---- cards (history & favorites)
  async listCards(): Promise<Card[]> {
    const all = await this.kv.getAll<Card>('cards');
    return all.sort((a, b) => (b.lastPlayedAt ?? b.createdAt).localeCompare(a.lastPlayedAt ?? a.createdAt));
  }

  async getCard(id: string): Promise<Card | undefined> {
    return this.kv.get<Card>('cards', id);
  }

  async findCard(c: Pick<Card, 'english' | 'langKey' | 'formality'>): Promise<Card | undefined> {
    const key = cardIdentity(c);
    return (await this.kv.getAll<Card>('cards')).find((x) => cardIdentity(x) === key);
  }

  /** Save a translation to history (or refresh an existing one). */
  async recordCard(input: NewCard): Promise<Card> {
    const existing = await this.findCard(input);
    const now = this.stamp();
    const card: Card = existing
      ? { ...existing, ...input, soundsLike: input.soundsLike ?? existing.soundsLike, lastPlayedAt: now }
      : { id: newId('c'), favorite: false, playCount: 0, createdAt: now, lastPlayedAt: now, ...input };
    await this.kv.put('cards', card);
    return card;
  }

  async putCard(card: Card): Promise<void> {
    await this.kv.put('cards', card);
  }

  async setFavorite(id: string, favorite: boolean): Promise<Card | undefined> {
    const c = await this.getCard(id);
    if (!c) return undefined;
    const next = { ...c, favorite };
    await this.kv.put('cards', next);
    return next;
  }

  async markPlayed(id: string): Promise<void> {
    const c = await this.getCard(id);
    if (c) await this.kv.put('cards', { ...c, playCount: c.playCount + 1, lastPlayedAt: this.stamp() });
  }

  async deleteCard(id: string): Promise<Card | null> {
    const c = await this.getCard(id);
    if (!c) return null;
    await this.kv.delete('cards', id);
    return c;
  }

  /** Clears history but keeps favorites. Returns the removed cards for undo. */
  async clearHistory(): Promise<Card[]> {
    const removed = (await this.kv.getAll<Card>('cards')).filter((c) => !c.favorite);
    for (const c of removed) await this.kv.delete('cards', c.id);
    return removed;
  }

  // ---- translation cache
  cacheStore(): TranslationCacheStore {
    return {
      get: async (key) => (await this.kv.get<{ key: string; translated: string }>('cache', key))?.translated,
      put: async (key, translated) => this.kv.put('cache', { key, translated, fetchedAt: this.stamp() }),
    };
  }

  // ---- raw access for backup
  async exportAll() {
    return {
      settings: await this.getSettings(),
      topics: await this.listUserTopics(),
      phrases: await this.listUserPhrases(),
      cards: await this.listCards(),
    };
  }

  async replaceAll(data: { settings?: Settings; topics: Topic[]; phrases: Phrase[]; cards: Card[] }) {
    await this.kv.clear('topics');
    await this.kv.clear('phrases');
    await this.kv.clear('cards');
    await this.writeAll(data);
  }

  async writeAll(data: { settings?: Settings; topics: Topic[]; phrases: Phrase[]; cards: Card[] }) {
    if (data.settings) await this.kv.put('settings', { ...data.settings, id: 'main' });
    for (const t of data.topics) await this.kv.put('topics', t);
    for (const p of data.phrases) await this.kv.put('phrases', p);
    for (const c of data.cards) await this.kv.put('cards', c);
  }
}
