import { getBuiltInPhrase, seededText } from '../data/seed';
import type { Repo } from '../data/repo';
import type { Card, Phrase, Settings } from '../data/types';
import { soundsLike } from '../pronounce';
import { translate } from '../services/translate';

export type OpenResult = { ok: true; card: Card } | { ok: false; reason: 'offline' | 'quota' | 'error' };

export async function findPhrase(repo: Repo, id: string): Promise<Phrase | undefined> {
  return getBuiltInPhrase(id) ?? (await repo.listUserPhrases()).find((p) => p.id === id);
}

/** Translate typed English and save it to History. */
export async function translateAndSave(repo: Repo, english: string, langKey: string, phraseId?: string): Promise<OpenResult> {
  const r = await translate(english, langKey, repo.cacheStore());
  if (!r.ok) return r;
  const card = await repo.recordCard({
    english,
    langKey,
    formality: 'auto',
    translated: r.text,
    soundsLike: (await soundsLike(r.text, langKey)) ?? undefined,
    source: 'mymemory',
    lowConfidence: r.lowConfidence,
    phraseId,
  });
  return { ok: true, card };
}

/** Open a topic phrase: ready-made text if there is one, otherwise translate it. */
export async function openPhrase(repo: Repo, phrase: Phrase, settings: Settings, formality?: 'formal' | 'casual'): Promise<OpenResult> {
  const langKey = settings.targetLang;
  const f = formality ?? settings.formality;
  const seeded = seededText(phrase, langKey, f);
  if (seeded) {
    const card = await repo.recordCard({
      english: phrase.english,
      langKey,
      formality: seeded.hasBoth ? f : 'auto',
      translated: seeded.text,
      soundsLike: (await soundsLike(seeded.text, langKey)) ?? undefined,
      source: 'seed',
      phraseId: phrase.id,
    });
    return { ok: true, card };
  }
  return translateAndSave(repo, phrase.english, langKey, phrase.id);
}

export const FAILURE_MESSAGES: Record<'offline' | 'quota' | 'error', string> = {
  offline: 'No internet right now. Your saved phrases still work.',
  quota: "The free translator's daily limit is used up. Try again tomorrow. Saved phrases still work.",
  error: "The translator didn't answer. Please try again in a minute. Saved phrases still work.",
};
