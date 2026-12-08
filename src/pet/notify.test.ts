import { describe, expect, it } from 'vitest';
import { decideNotifications } from './notify';
import { computePetStatus, dayKey } from './state';

const OLD = new Date(2026, 0, 1).toISOString();
const G = 600;
const pet = { species: 'capybara' as const, name: 'Capitán', adoptedAt: OLD };
const base = { pet, reminderHour: 18, petNotified: { day: '', keys: [] as string[] }, petEvolvedNotified: [] as ('sage' | 'wizard')[] };
const at = (h: number) => new Date(2026, 5, 15, h, 0);
const dk = (off: number) => dayKey(new Date(2026, 5, 15 + off, 12));
const st = (log: Record<string, number>, now: Date) => computePetStatus(log, 10, OLD, now, 18);

describe('decideNotifications', () => {
  it('stays quiet for a hungry pet in the morning', () => {
    const now = at(9);
    expect(decideNotifications(st({ [dk(-1)]: G }, now), base, now).notes).toEqual([]);
  });
  it('sends mood notes once per day per key', () => {
    const now = at(9);
    const status = st({ [dk(-2)]: 120 }, now); // sad
    const first = decideNotifications(status, base, now);
    expect(first.notes.map((n) => n.tag)).toEqual(['pet-sad']);
    const second = decideNotifications(status, { ...base, petNotified: first.petNotified }, now);
    expect(second.notes).toEqual([]);
    const tomorrow = new Date(2026, 5, 16, 9);
    const third = decideNotifications(st({ [dk(-2)]: 120 }, tomorrow), { ...base, petNotified: first.petNotified }, tomorrow);
    expect(third.petNotified.day).toBe('2026-06-16');
  });
  it.each([
    ['dirty', { [-2]: G }, 'dirty'],
    ['ghost', { [-4]: 120 }, 'ghost'],
    ['happy', { 0: G }, 'happy'],
    ['loved', { 0: 2 * G }, 'loved'],
  ])('%s', (_n, offs, key) => {
    const now = at(9);
    const log = Object.fromEntries(Object.entries(offs).map(([k, v]) => [dk(Number(k)), v]));
    const d = decideNotifications(st(log, now), base, now);
    expect(d.notes.map((n) => n.tag)).toEqual([`pet-${key}`]);
    expect(d.petNotified.keys).toEqual([key]);
  });
  it('low reminder only after the reminder hour and below goal', () => {
    const log = { [dk(-1)]: G, [dk(0)]: 240 };
    expect(decideNotifications(st(log, at(17)), base, at(17)).notes).toEqual([]);
    const late = decideNotifications(st({ [dk(-1)]: G, [dk(0)]: 320 }, at(19)), base, at(19));
    expect(late.notes).toHaveLength(1);
    expect(late.notes[0].body).toBe('Capitán is getting hungry: 5 of 10 minutes today. A few flashcards will help.');
    expect(late.notes[0].tag).toBe('pet-low');
    const met = decideNotifications(st({ [dk(0)]: G }, at(19)), base, at(19));
    expect(met.notes.map((n) => n.tag)).toEqual(['pet-happy']);
  });
  it('low reminder is not repeated', () => {
    const now = at(19);
    const status = st({ [dk(-1)]: G, [dk(0)]: 320 }, now);
    const a = decideNotifications(status, base, now);
    const b = decideNotifications(status, { ...base, petNotified: a.petNotified }, now);
    expect(b.notes).toEqual([]);
  });
  it('announces evolution once ever', () => {
    const now = at(9);
    const log = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [dk(-30 - i), 900]));
    const status = st({ ...log, [dk(-1)]: G }, now);
    expect(status.form).toBe('sage');
    const a = decideNotifications(status, base, now);
    expect(a.notes.map((n) => n.body)).toEqual(['Capitán became an Ancient Sage!']);
    expect(a.petEvolvedNotified).toEqual(['sage']);
    const b = decideNotifications(status, { ...base, petEvolvedNotified: a.petEvolvedNotified }, now);
    expect(b.notes).toEqual([]);
  });
  it('announces wizard separately', () => {
    const now = at(9);
    const log = Object.fromEntries(Array.from({ length: 25 }, (_, i) => [dk(-30 - i), 900]));
    const d = decideNotifications(st({ ...log, [dk(-1)]: G }, now), { ...base, petEvolvedNotified: ['sage'] }, now);
    expect(d.notes.map((n) => n.body)).toEqual(['Capitán became a Mighty Wizard!']);
  });
  it('does nothing without a pet', () => {
    const now = at(19);
    expect(decideNotifications(st({}, now), { ...base, pet: undefined }, now).notes).toEqual([]);
  });
});
