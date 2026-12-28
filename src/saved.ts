import type { Details } from './model/choices';
import { exampleFor, guessCurrency } from './model/currency';

export interface Saved {
  code: string;
  details: Details;
  /** False until the student types something of their own. */
  mine: boolean;
  /** The furthest question reached, counting from 0. DONE once all are answered. */
  step?: number;
}
export const DONE = 6;

const KEY = 'semester-runway-2';

/** The example student, in this currency if we have sensible sizes for it, or else in dollars. */
export function example(code = guessCurrency()): Saved {
  const own = exampleFor(code);
  return own ? { code, details: own, mine: false } : { code: 'USD', details: exampleFor('USD')!, mine: false };
}

/** Empty numbers for a new plan. Pay and interest keep the example's until changed. */
export function blank(code = guessCurrency()): Saved {
  const { details: e } = example(code);
  return {
    code, mine: false,
    details: { ...e, pay: exampleFor(code)?.pay ?? 0, plan: { ...e.plan, start: 0, weekly: 0, allow: 0, shock: 0, costs: [] }, fees: { amount: 0, week: 4 } },
  };
}

/** Numbers live only in this browser. Anything unreadable starts fresh. */
export function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '') as Saved;
    const { plan, fees, pay, loanRate, partsCharge } = s.details;
    const numbers = [plan.weeks, plan.start, plan.allow, plan.weekly, plan.late, plan.cv, plan.shockP, plan.shock, fees.amount, fees.week, pay, loanRate, partsCharge];
    new Intl.NumberFormat('en', { style: 'currency', currency: s.code });
    // Only a finished plan can be continued.
    if (numbers.every(Number.isFinite) && Array.isArray(plan.costs) && plan.weekly > 0) return { ...s, step: Number.isFinite(s.step) ? s.step : 0 };
  } catch { /* nothing saved, or storage is blocked */ }
  return blank();
}

export function save(s: Saved) {
  try {
    if (s.mine) localStorage.setItem(KEY, JSON.stringify(s));
  } catch { /* storage is blocked, so it is simply not remembered */ }
}
export function forget() {
  try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ }
}
