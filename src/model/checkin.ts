/* Following a plan week by week: what is left, and what is safe to spend. */
import { TARGET } from './choices';
import { drawLuck, quickRisk } from './fast';
import { allSemesters, summarise, type Plan } from './model';

/** The rest of the plan, after some weeks are finished and with the money really left. */
export function fromHere(plan: Plan, done: number, balance: number): Plan {
  const first = plan.firstAllow ?? 4;
  const next = first > done ? first : first + 4 * (Math.floor((done - first) / 4) + 1);
  return {
    ...plan,
    weeks: plan.weeks - done,
    start: balance,
    firstAllow: next - done,
    costs: plan.costs.filter((c) => c.week > done).map((c) => ({ ...c, week: c.week - done })),
  };
}

/** Rounds down to two leading digits, so the number is easy to remember and never too high. */
function roundDown(n: number): number {
  if (n < 1) return 0;
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  return Math.floor(n / unit) * unit;
}

/** The most a student can spend each week and stay at 10 in 100 or lower. Null if nothing is low enough. */
export function safeSpend(plan: Plan): number | null {
  const luck = drawLuck(plan.weeks, plan.cv);
  const safe = (weekly: number) => quickRisk({ ...plan, weekly }, luck) <= TARGET;
  if (!safe(0)) return null;
  let lo = 0, hi = Math.max(1, plan.weekly);
  while (safe(hi)) { lo = hi; hi *= 2; }
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (safe(mid)) lo = mid; else hi = mid;
  }
  return roundDown(lo);
}

export interface CheckIn {
  /** Chance of running out from here to the end, 0 to 1. */
  risk: number;
  safe: number | null;
  /** Extra money that would bring the risk to about 10 in 100. */
  gap: number;
  /** What the plan usually has left at this point. */
  usual: number;
}

export function checkIn(plan: Plan, done: number, balance: number): CheckIn {
  const here = fromHere(plan, done, balance), now = summarise(allSemesters(here));
  return {
    risk: now.risk, gap: now.gap, safe: safeSpend(here),
    usual: done === 0 ? plan.start : Math.max(0, summarise(allSemesters(plan)).bands[done - 1]![1]),
  };
}
