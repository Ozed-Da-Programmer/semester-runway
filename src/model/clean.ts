import type { Plan } from './model';

/** Larger than any real budget, small enough that the arithmetic stays exact. */
const MAX_MONEY = 1e12;

export const MIN_WEEKS = 2;
export const MAX_WEEKS = 30;

const clamp = (n: number, lo: number, hi: number) =>
  Number.isNaN(n) ? lo : Math.min(hi, Math.max(lo, n));
const money = (n: number) => clamp(n, 0, MAX_MONEY);

/**
 * Makes any typed-in plan safe to simulate, and says in plain words what it
 * changed, so nothing the student entered is dropped in silence.
 */
export function cleanPlan(raw: Plan): { plan: Plan; notes: string[] } {
  const notes: string[] = [];
  const weeks = Math.round(clamp(raw.weeks, MIN_WEEKS, MAX_WEEKS));
  const costs = raw.costs.flatMap((c) => {
    const amount = money(c.amount);
    if (amount === 0) return [];
    const name = c.name?.trim() || 'A cost';
    const week = Number.isNaN(c.week) ? 1 : Math.round(c.week);
    if (week > weeks) {
      notes.push(`${name} is due after your last week, so it is not counted.`);
      return [];
    }
    if (week < 1) notes.push(`${name} is counted in week 1.`);
    return [{ ...c, amount, week: Math.max(1, week) }];
  });
  return {
    notes,
    plan: {
      weeks,
      start: money(raw.start),
      allow: money(raw.allow),
      firstAllow: Math.round(clamp(raw.firstAllow ?? 4, 1, MAX_WEEKS)),
      late: clamp(raw.late, 0, 1),
      cv: clamp(raw.cv, 0, 2),
      weekly: money(raw.weekly),
      shockP: clamp(raw.shockP, 0, 1),
      shock: money(raw.shock),
      extra: money(raw.extra ?? 0),
      costs,
    },
  };
}
