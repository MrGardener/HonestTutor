import { speciesInfo, type PetForm, type PetMood, type PetSpecies } from './species';

export interface PetInfo {
  species: PetSpecies;
  name: string;
  adoptedAt: string;
}

export interface PetStatus {
  mood: PetMood;
  form: PetForm;
  todaySeconds: number;
  goalSeconds: number;
  /** 0 to 1 (capped) */
  progress: number;
  streakDays: number;
  overQuotaDays: number;
  nextForm: { form: PetForm; daysNeeded: number } | null;
  daysSinceStudy: number;
}

export const FORM_TITLE: Record<PetForm, string> = { baby: 'Baby', grown: '', sage: 'Ancient Sage', wizard: 'Mighty Wizard' };

export const MOOD_LABEL: Record<PetMood, string> = {
  hungry: 'Hungry',
  happy: 'Happy',
  loved: 'Loved',
  sad: 'Sad',
  dirty: 'Dirty',
  ghost: 'Ghost',
};

/** Days over the goal needed to reach each form. */
export const FORM_STEPS: { form: PetForm; days: number }[] = [
  { form: 'baby', days: 0 },
  { form: 'grown', days: 3 },
  { form: 'sage', days: 10 },
  { form: 'wizard', days: 25 },
];

const MIN_STUDY_SECONDS = 60;

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function shiftDay(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 12);
}

function dayNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function formForOverDays(over: number): PetForm {
  let form: PetForm = 'baby';
  for (const s of FORM_STEPS) if (over >= s.days) form = s.form;
  return form;
}

export function computePetStatus(
  log: Record<string, number>,
  goalMinutes: number,
  adoptedAt: string,
  now: Date,
  reminderHour = 18,
): PetStatus {
  const goalSeconds = Math.max(60, Math.round(goalMinutes * 60));
  const today = dayKey(now);
  const yesterday = dayKey(shiftDay(now, -1));
  const twoAgo = dayKey(shiftDay(now, -2));
  const adoptedDay = dayKey(new Date(adoptedAt));
  const secs = (k: string) => log[k] ?? 0;
  const met = (k: string) => secs(k) >= goalSeconds;

  const todaySeconds = secs(today);
  const progress = Math.min(1, todaySeconds / goalSeconds);

  // days since last real study
  let lastStudy: string | null = null;
  for (const [k, v] of Object.entries(log)) {
    if (v >= MIN_STUDY_SECONDS && k <= today && (lastStudy === null || k > lastStudy)) lastStudy = k;
  }
  const daysSinceStudy = Math.max(0, dayNumber(today) - dayNumber(lastStudy ?? adoptedDay));

  const overQuotaDays = Object.entries(log).filter(([, v]) => v >= goalSeconds * 1.5).length;
  const form = formForOverDays(overQuotaDays);
  const next = FORM_STEPS.find((s) => s.days > overQuotaDays);
  const nextForm = next ? { form: next.form, daysNeeded: next.days - overQuotaDays } : null;

  let mood: PetMood;
  if (daysSinceStudy >= 3 && todaySeconds < goalSeconds) mood = 'ghost';
  else if (todaySeconds >= goalSeconds * 2) mood = 'loved';
  else if (todaySeconds >= goalSeconds) mood = 'happy';
  else if ((!met(yesterday) && !met(twoAgo) && adoptedDay < twoAgo) || (adoptedDay < today && now.getHours() >= reminderHour && progress < 0.5)) mood = 'sad';
  else if (!met(yesterday) && adoptedDay < yesterday) mood = 'dirty';
  else mood = 'hungry';

  // streak
  let streakDays = 0;
  let cursor = met(today) ? now : shiftDay(now, -1);
  while (met(dayKey(cursor))) {
    streakDays++;
    cursor = shiftDay(cursor, -1);
  }

  return { mood, form, todaySeconds, goalSeconds, progress, streakDays, overQuotaDays, nextForm, daysSinceStudy };
}

export const minutesLabel = (seconds: number) => Math.floor(seconds / 60);

export function moodMessage(status: PetStatus, name: string): string {
  const done = minutesLabel(status.todaySeconds);
  const goal = minutesLabel(status.goalSeconds);
  switch (status.mood) {
    case 'ghost':
      return `${name} has turned into a ghost after ${status.daysSinceStudy} days without practice. Meet today's goal to bring them back.`;
    case 'loved':
      return `${name} feels very loved. You did double today's goal!`;
    case 'happy':
      return `${name} is happy. You met today's goal: ${done} of ${goal} minutes.`;
    case 'sad':
      return `${name} is sad and misses you. ${done} of ${goal} minutes today. A few flashcards will cheer them up.`;
    case 'dirty':
      return `${name} is dirty. Practice today to give them a bath.`;
    default:
      return `${name} is hungry. ${done} of ${goal} minutes today.`;
  }
}

export function petLabel(info: PetInfo, status: PetStatus): string {
  const animal = speciesInfo(info.species).label.toLowerCase();
  const parts = [`${info.name} the ${animal}`, FORM_TITLE[status.form], MOOD_LABEL[status.mood].toLowerCase()].filter(Boolean);
  return parts.join(', ');
}

/** "Ancient Sage Capitán", "Baby Capitán", "Capitán" for grown. */
export function titledName(name: string, form: PetForm): string {
  return FORM_TITLE[form] ? `${FORM_TITLE[form]} ${name}` : name;
}
