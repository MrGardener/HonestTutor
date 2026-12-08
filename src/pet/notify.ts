import type { Settings } from '../data/types';
import type { PetForm } from './species';
import { dayKey, FORM_TITLE, minutesLabel, type PetStatus } from './state';

export interface Note {
  title: string;
  body: string;
  tag: string;
}

export interface NotifyDecision {
  notes: Note[];
  petNotified: Settings['petNotified'];
  petEvolvedNotified: PetForm[];
}

type NotifySettings = Pick<Settings, 'pet' | 'reminderHour' | 'petNotified' | 'petEvolvedNotified'>;

/** Decide which reminders to show now. Each reminder shows once per day; evolutions once ever. */
export function decideNotifications(status: PetStatus, settings: NotifySettings, now: Date): NotifyDecision {
  const today = dayKey(now);
  const already = settings.petNotified.day === today ? settings.petNotified.keys : [];
  const evolved = settings.petEvolvedNotified ?? [];
  const keys = [...already];
  const notes: Note[] = [];
  const pet = settings.pet;
  if (!pet) return { notes, petNotified: { day: today, keys }, petEvolvedNotified: evolved };
  const name = pet.name;

  const push = (key: string, body: string) => {
    if (keys.includes(key)) return;
    keys.push(key);
    notes.push({ title: name, body, tag: `pet-${key}` });
  };

  const done = minutesLabel(status.todaySeconds);
  const goal = minutesLabel(status.goalSeconds);
  switch (status.mood) {
    case 'sad':
      push('sad', `${name} is sad and misses you. A few flashcards will cheer them up.`);
      break;
    case 'dirty':
      push('dirty', `${name} is dirty. Practice today to give them a bath.`);
      break;
    case 'ghost':
      push('ghost', `${name} has turned into a ghost. Meet today's goal to bring them back.`);
      break;
    case 'happy':
      push('happy', `${name} is happy. You met today's goal!`);
      break;
    case 'loved':
      push('loved', `${name} feels very loved. You did double today's goal!`);
      break;
  }

  const moodShown = notes.some((n) => n.tag === 'pet-sad' || n.tag === 'pet-ghost');
  if (!moodShown && now.getHours() >= settings.reminderHour && status.todaySeconds < status.goalSeconds) {
    push('low', `${name} is getting hungry: ${done} of ${goal} minutes today. A few flashcards will help.`);
  }

  const nextEvolved = [...evolved];
  if ((status.form === 'sage' || status.form === 'wizard') && !nextEvolved.includes(status.form)) {
    nextEvolved.push(status.form);
    notes.push({ title: name, body: `${name} became ${/^[AEIOU]/.test(FORM_TITLE[status.form]) ? 'an' : 'a'} ${FORM_TITLE[status.form]}!`, tag: `pet-evolved-${status.form}` });
  }

  return { notes, petNotified: { day: today, keys }, petEvolvedNotified: nextEvolved };
}

const ICON = 'icon-192.png';

/** Show notifications through the service worker when possible (works when installed), else directly. */
export async function showNotes(notes: Note[]): Promise<void> {
  if (!notes.length || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  let reg: ServiceWorkerRegistration | undefined;
  try {
    reg = await navigator.serviceWorker?.getRegistration();
  } catch {
    reg = undefined;
  }
  for (const n of notes) {
    const opts = { body: n.body, tag: n.tag, icon: ICON, badge: ICON };
    try {
      if (reg?.showNotification) await reg.showNotification(n.title, opts);
      else new Notification(n.title, opts);
    } catch {
      /* notifications blocked: ignore */
    }
  }
}
