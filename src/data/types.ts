import type { PetInfo } from '../pet/state';
import type { PetForm } from '../pet/species';

export type TextScale = 'L' | 'XL' | 'XXL';
export type FormalityPref = 'formal' | 'casual';
export type CardFormality = 'formal' | 'casual' | 'auto';
export type Speaker = 'me' | 'patient' | 'any';

export interface Settings {
  id: 'main';
  textScale: TextScale;
  targetLang: string;
  formality: FormalityPref;
  rateNormal: number;
  rateSlow: number;
  voiceByLang: Record<string, string>;
  hiddenTopicIds: string[];
  onboarded: boolean;
  /** Slow speech toggle on the practice screen (remembered). */
  slow: boolean;
  /** Which side the flashcards show first. */
  flashFront: 'target' | 'en';
  lastBackupAt?: string;
  /** The adopted pet, if any. */
  pet?: PetInfo;
  /** Daily practice goal in minutes. */
  dailyGoalMin: number;
  /** Seconds of active practice per local day (YYYY-MM-DD). */
  studyLog: Record<string, number>;
  petReminders: boolean;
  /** Local hour (0-23) after which a "low on practice" reminder may show. */
  reminderHour: number;
  /** Which reminders were already shown today. */
  petNotified: { day: string; keys: string[] };
  /** Forms whose evolution has already been announced. */
  petEvolvedNotified: PetForm[];
}

export interface Topic {
  id: string;
  name: string;
  icon: string;
  builtIn: boolean;
  order: number;
  createdAt: string;
  /** Built-in health/PT topics show the "I say / Patient says" filter. */
  hasSpeakers?: boolean;
}

export interface SeededForms {
  formal?: string;
  casual?: string;
  text?: string;
}

export interface Phrase {
  id: string;
  topicId: string;
  english: string;
  speaker: Speaker;
  builtIn: boolean;
  seeded?: Record<string, SeededForms>;
  reviewed?: boolean;
  createdAt: string;
}

export interface Card {
  id: string;
  english: string;
  langKey: string;
  formality: CardFormality;
  translated: string;
  soundsLike?: string;
  source: 'seed' | 'mymemory';
  phraseId?: string;
  favorite: boolean;
  lowConfidence?: boolean;
  createdAt: string;
  lastPlayedAt?: string;
  playCount: number;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'main',
  textScale: 'XL',
  targetLang: 'es-419',
  formality: 'formal',
  rateNormal: 1,
  rateSlow: 0.6,
  voiceByLang: {},
  hiddenTopicIds: [],
  onboarded: false,
  slow: false,
  flashFront: 'target',
  dailyGoalMin: 10,
  studyLog: {},
  petReminders: false,
  reminderHour: 18,
  petNotified: { day: '', keys: [] },
  petEvolvedNotified: [],
};
