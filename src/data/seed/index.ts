import type { Phrase, Speaker, Topic } from '../types';
import topicIndex from './topics.json';
import everyday from './everyday.json';
import food from './food.json';
import health from './health.json';
import travel from './travel.json';
import pt from './pt.json';
import body from './body.json';
import home from './home.json';
import equipment from './equipment.json';
import smalltalk from './smalltalk.json';
import worker from './worker.json';
import nursing from './nursing.json';
import doctor from './doctor.json';
import meds from './meds.json';
import hospital from './hospital.json';
import numbers from './numbers.json';

/** The Spanish key used for ready-made phrases. */
export const SEED_LANG = 'es-419';

interface SeedPhrase {
  id: string;
  en: string;
  speaker: string;
  formal?: string;
  casual?: string;
  text?: string;
  reviewed?: boolean;
}

const FILES: Record<string, { id: string; phrases: SeedPhrase[] }> = {
  everyday,
  food,
  health,
  travel,
  pt,
  body,
  home,
  equipment,
  smalltalk,
  worker,
  nursing,
  doctor,
  meds,
  hospital,
  numbers,
};

const CREATED = '2026-11-27T00:00:00.000Z';

export const BUILT_IN_TOPICS: Topic[] = topicIndex.map((t) => ({
  id: t.id,
  name: t.name,
  icon: t.icon,
  order: t.order,
  hasSpeakers: t.hasSpeakers,
  builtIn: true,
  createdAt: CREATED,
}));

export const BUILT_IN_PHRASES: Phrase[] = topicIndex.flatMap((t) =>
  (FILES[t.id]?.phrases ?? []).map((p) => ({
    id: p.id,
    topicId: t.id,
    english: p.en,
    speaker: p.speaker as Speaker,
    builtIn: true,
    reviewed: p.reviewed ?? false,
    createdAt: CREATED,
    seeded: {
      [SEED_LANG]: p.text ? { text: p.text } : { formal: p.formal, casual: p.casual },
    },
  })),
);

const byId = new Map(BUILT_IN_PHRASES.map((p) => [p.id, p]));

export function getBuiltInPhrase(id: string): Phrase | undefined {
  return byId.get(id);
}

export function builtInPhrasesFor(topicId: string): Phrase[] {
  return BUILT_IN_PHRASES.filter((p) => p.topicId === topicId);
}

/** Ready-made text for a phrase in a language/formality, if any. */
export function seededText(
  phrase: Phrase,
  langKey: string,
  formality: 'formal' | 'casual',
): { text: string; hasBoth: boolean } | null {
  const forms = phrase.seeded?.[langKey];
  if (!forms) return null;
  if (forms.text) return { text: forms.text, hasBoth: false };
  const text = forms[formality] ?? forms.formal ?? forms.casual;
  return text ? { text, hasBoth: !!(forms.formal && forms.casual) } : null;
}
