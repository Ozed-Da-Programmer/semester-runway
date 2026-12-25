import type { Details } from './model/choices';
import { exampleFor, guessCurrency } from './model/currency';

export interface Saved {
  code: string;
  details: Details;
  /** False while the example numbers are untouched. */
  mine: boolean;
}

const KEY = 'semester-runway-1';

export function fresh(): Saved {
  const code = guessCurrency();
  return { code, details: exampleFor(code) ?? exampleFor('USD')!, mine: false };
}

/** Numbers live only in this browser. Anything unreadable falls back to the example. */
export function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '') as Saved;
    const { plan, fees, pay, loanRate, partsCharge } = s.details;
    const numbers = [plan.weeks, plan.start, plan.allow, plan.weekly, plan.late, plan.cv, plan.shockP, plan.shock, fees.amount, fees.week, pay, loanRate, partsCharge];
    new Intl.NumberFormat('en', { style: 'currency', currency: s.code });
    if (numbers.every(Number.isFinite) && Array.isArray(plan.costs)) return s;
  } catch { /* nothing saved, or storage is blocked */ }
  return fresh();
}

export function save(s: Saved) {
  try {
    if (s.mine) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch { /* storage is blocked, so it is simply not remembered */ }
}
