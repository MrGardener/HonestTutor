import { describe, expect, it } from 'vitest';
import { computePetStatus, dayKey, formForOverDays, moodMessage, petLabel, type PetInfo } from './state';

const NOW = new Date(2026, 5, 15, 10, 0, 0); // Monday 10:00 local
const OLD = new Date(2026, 0, 1, 9).toISOString();
const GOAL = 10; // minutes
const G = GOAL * 60;
const day = (offset: number) => dayKey(new Date(2026, 5, 15 + offset, 12));
const logOf = (o: Record<number, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [day(Number(k)), v]));
const status = (o: Record<number, number>, opts: { adopted?: string; now?: Date; hour?: number } = {}) =>
  computePetStatus(logOf(o), GOAL, opts.adopted ?? OLD, opts.now ?? NOW, opts.hour);

describe('dayKey', () => {
  it('uses local calendar day with padding', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });
});

describe('moods', () => {
  it('hungry by default when yesterday was met', () => {
    const s = status({ [-1]: G, 0: 240 });
    expect(s.mood).toBe('hungry');
    expect(s.progress).toBeCloseTo(0.4);
    expect(s.goalSeconds).toBe(600);
  });
  it('happy at the goal, loved at double', () => {
    expect(status({ 0: G }).mood).toBe('happy');
    expect(status({ 0: G - 1, [-1]: G }).mood).toBe('hungry');
    expect(status({ 0: 2 * G - 1 }).mood).toBe('happy');
    expect(status({ 0: 2 * G }).mood).toBe('loved');
  });
  it('dirty when yesterday was missed', () => {
    expect(status({ [-2]: G }).mood).toBe('dirty');
  });
  it('sad after two missed days', () => {
    expect(status({ [-2]: 120 }).mood).toBe('sad');
  });
  it('sad late in the day with little practice, not when more than half done', () => {
    const late = new Date(2026, 5, 15, 19, 0);
    expect(status({ [-1]: G, 0: 100 }, { now: late }).mood).toBe('sad');
    expect(status({ [-1]: G, 0: 300 }, { now: late }).mood).toBe('hungry');
    expect(status({ [-1]: G }, { now: new Date(2026, 5, 15, 17, 59) }).mood).toBe('hungry');
  });
  it('respects a custom reminder hour', () => {
    const t = new Date(2026, 5, 15, 16, 30);
    expect(status({ [-1]: G }, { now: t }).mood).toBe('hungry');
    expect(status({ [-1]: G }, { now: t, hour: 16 }).mood).toBe('sad');
  });
  it('ghost after 3 days without practice', () => {
    const s = status({ [-3]: 120 });
    expect(s.mood).toBe('ghost');
    expect(s.daysSinceStudy).toBe(3);
    expect(status({ [-2]: 120 }).mood).not.toBe('ghost');
  });
  it('ignores tiny amounts under 60 seconds when counting study days', () => {
    expect(status({ [-1]: 30 }).daysSinceStudy).toBe(165) // since 1 Jan;
  });
  it('meeting the goal revives a ghost; partial practice does not', () => {
    expect(status({ [-5]: G, 0: G }).mood).toBe('happy');
    expect(status({ [-5]: G, 0: 2 * G }).mood).toBe('loved');
    expect(status({ [-5]: G, 0: 50 }).mood).toBe('ghost');
  });
  it('daysSinceStudy is 0 when studied today', () => {
    expect(status({ 0: 90 }).daysSinceStudy).toBe(0);
  });
  it('counts from adoption when never studied', () => {
    const adopted = new Date(2026, 5, 11, 9).toISOString();
    const s = status({}, { adopted });
    expect(s.daysSinceStudy).toBe(4);
    expect(s.mood).toBe('ghost');
  });
  it('is not dirty or sad before enough days have passed since adoption', () => {
    const today = new Date(2026, 5, 15, 8).toISOString();
    expect(status({}, { adopted: today }).mood).toBe('hungry');
    const yesterday = new Date(2026, 5, 14, 8).toISOString();
    expect(status({}, { adopted: yesterday }).mood).toBe('hungry'); // adopted yesterday: no dirty yet
    const twoAgo = new Date(2026, 5, 13, 8).toISOString();
    expect(status({}, { adopted: twoAgo }).mood).toBe('dirty'); // adopted before yesterday, but not before two days ago
    const threeAgo = new Date(2026, 5, 12, 8).toISOString();
    expect(status({ [-3]: 70 }, { adopted: threeAgo }).mood).toBe('ghost');
    expect(status({ [-2]: 70 }, { adopted: threeAgo }).mood).toBe('sad');
  });
});

describe('forms', () => {
  const overDays = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [day(-10 - i), G * 1.5]));
  const formFor = (n: number) => computePetStatus(overDays(n), GOAL, OLD, NOW);
  it('thresholds', () => {
    expect([0, 2, 3, 9, 10, 24, 25, 40].map(formForOverDays)).toEqual(['baby', 'baby', 'grown', 'grown', 'sage', 'sage', 'wizard', 'wizard']);
  });
  it('counts only days at 1.5x the goal', () => {
    const s = computePetStatus({ a: G * 1.5, b: G * 1.5 - 1, c: G }, GOAL, OLD, NOW);
    expect(s.overQuotaDays).toBe(1);
  });
  it('nextForm and days needed', () => {
    expect(formFor(0).nextForm).toEqual({ form: 'grown', daysNeeded: 3 });
    expect(formFor(2).nextForm).toEqual({ form: 'grown', daysNeeded: 1 });
    expect(formFor(3).nextForm).toEqual({ form: 'sage', daysNeeded: 7 });
    expect(formFor(10).nextForm).toEqual({ form: 'wizard', daysNeeded: 15 });
    expect(formFor(25).nextForm).toBeNull();
  });
  it('a ghost keeps its form', () => {
    const s = formFor(26);
    expect(s.mood).toBe('ghost');
    expect(s.form).toBe('wizard');
  });
});

describe('streak', () => {
  it('counts consecutive met days ending today', () => {
    expect(status({ 0: G, [-1]: G, [-2]: G, [-4]: G }).streakDays).toBe(3);
  });
  it('ends yesterday when today is not met yet', () => {
    expect(status({ 0: 10, [-1]: G, [-2]: G }).streakDays).toBe(2);
  });
  it('is zero when yesterday and today are not met', () => {
    expect(status({ [-2]: G }).streakDays).toBe(0);
  });
  it('crosses month boundaries', () => {
    const now = new Date(2026, 2, 2, 10);
    const log = { '2026-03-02': G, '2026-03-01': G, '2026-02-28': G };
    expect(computePetStatus(log, GOAL, OLD, now).streakDays).toBe(3);
  });
});

describe('text', () => {
  const info: PetInfo = { species: 'capybara', name: 'Capitán', adoptedAt: OLD };
  it('messages', () => {
    expect(moodMessage(status({ [-1]: G, 0: 240 }), 'Capitán')).toBe('Capitán is hungry. 4 of 10 minutes today.');
    expect(moodMessage(status({ [-3]: 120 }), 'Capitán')).toBe(
      'Capitán has turned into a ghost after 3 days without practice. Meet today\'s goal to bring them back.',
    );
    expect(moodMessage(status({ [-2]: G }), 'Capitán')).toBe('Capitán is dirty. Practice today to give them a bath.');
    expect(moodMessage(status({ 0: G }), 'Capitán')).toContain('happy');
    expect(moodMessage(status({ 0: 2 * G }), 'Capitán')).toContain('loved');
    expect(moodMessage(status({ [-2]: 120 }), 'Capitán')).toContain('sad');
  });
  it('label', () => {
    const wizardLog = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [day(-20 - i), G * 2]));
    const s = computePetStatus({ ...wizardLog, [day(0)]: G }, GOAL, OLD, NOW);
    expect(petLabel(info, s)).toBe('Capitán the capybara, Ancient Sage, happy');
    expect(petLabel(info, status({ [-1]: G }))).toBe('Capitán the capybara, Baby, hungry');
  });
});

describe('adoption day', () => {
  it('is not sad late in the evening on the day the pet was adopted', () => {
    const now = new Date(2026, 11, 8, 21, 0, 0);
    const s = computePetStatus({}, 10, new Date(2026, 11, 8, 20, 0, 0).toISOString(), now);
    expect(s.mood).toBe('hungry');
  });
});
