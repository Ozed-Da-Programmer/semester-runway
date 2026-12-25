/* What a student can change, and what each choice does to the plan. */
import { cleanPlan } from './clean';
import { drawLuck, quickRisk } from './fast';
import type { Plan } from './model';

/** Risk we aim for: 10 semesters in 100. */
export const TARGET = 0.1;
export const MAX_HOURS = 20;

export type FeeWay = 'once' | 'parts' | 'loan';

export interface Details {
  /** Everything except school fees. */
  plan: Plan;
  fees: { amount: number; week: number };
  /** Pay for one hour of work. */
  pay: number;
  /** Loan interest, percent a month. */
  loanRate: number;
  /** Extra charge for paying fees in parts, percent. */
  partsCharge: number;
}

export interface Moves {
  /** Percent cut from weekly spending. */
  cut: number;
  /** Hours of paid work each week. */
  hours: number;
  onTime: boolean;
  feeWay: FeeWay;
}

export const NO_MOVES: Moves = { cut: 0, hours: 0, onTime: false, feeWay: 'once' };

/** Three payments, 4 weeks apart, or closer if the semester ends sooner. */
export function partWeeks(week: number, weeks: number): number[] {
  const gap = Math.max(0, Math.min(4, Math.floor((weeks - week) / 2)));
  return [week, week + gap, week + 2 * gap];
}

/** Simple interest from the week fees are due until the semester ends. */
export function loanTotal(d: Details): { months: number; total: number } {
  const months = Math.max(1, Math.ceil((d.plan.weeks - d.fees.week) / 4));
  return { months, total: d.fees.amount * (1 + (d.loanRate / 100) * months) };
}

export function feeTotal(d: Details, way: FeeWay): number {
  if (way === 'loan') return loanTotal(d).total;
  return way === 'parts' ? d.fees.amount * (1 + d.partsCharge / 100) : d.fees.amount;
}

/** Turns the student's numbers and choices into one plan to simulate. */
export function buildPlan(d: Details, m: Moves): Plan {
  const { amount, week } = d.fees, name = 'School fees';
  const fees =
    // A loan pays the school now. It is repaid after the semester, so it is not
    // in these weeks. The app always shows what will be owed.
    m.feeWay === 'loan' ? []
    : m.feeWay === 'parts' ? partWeeks(week, d.plan.weeks).map((w) => ({ name, amount: feeTotal(d, 'parts') / 3, week: w }))
    : [{ name, amount, week }];
  return {
    ...d.plan,
    weekly: d.plan.weekly * (1 - m.cut / 100),
    extra: m.hours * d.pay,
    late: m.onTime ? 0 : d.plan.late,
    costs: [...d.plan.costs, ...fees],
  };
}

const riskFor = (d: Details) => {
  const luck = drawLuck(cleanPlan(d.plan).plan.weeks, cleanPlan(d.plan).plan.cv);
  return (m: Moves) => quickRisk(cleanPlan(buildPlan(d, m)).plan, luck);
};

export interface FeeOption {
  way: FeeWay | 'work';
  risk: number;
  total: number;
  /** For 'work': the fewest hours a week that reach the target, or null if none do. */
  hours: number | null;
}

/** The four ways to pay fees, each on the same luck and the same other choices. */
export function compareFees(d: Details, m: Moves): FeeOption[] {
  const risk = riskFor(d);
  const ways: FeeOption[] = (['once', 'parts', 'loan'] as const).map((way) => ({
    way, risk: risk({ ...m, feeWay: way }), total: feeTotal(d, way), hours: null,
  }));
  let hours: number | null = null, workRisk = 1;
  for (let h = 1; h <= MAX_HOURS; h++) {
    workRisk = risk({ ...m, feeWay: 'once', hours: h });
    if (workRisk <= TARGET) { hours = h; break; }
  }
  return [...ways, { way: 'work', risk: workRisk, total: d.fees.amount, hours }];
}

export interface Route extends Moves {
  risk: number;
}
export interface Search {
  /** How many combinations were tested. */
  tried: number;
  /** Least effort that reaches the target. */
  easiest: Route | null;
  /** Least effort without working, and without cutting spending. */
  noWork: Route | null;
  noCuts: Route | null;
  /** The safest one found, for when nothing reaches the target. */
  safest: Route;
}

/**
 * A simple effort score. One point for each 5% cut in spending, each 2 hours of
 * weekly work, or splitting the fees. Borrowing scores 6, because it costs money
 * and follows the student after the semester.
 */
export const effort = (m: Moves) =>
  m.cut / 5 + m.hours / 2 + (m.feeWay === 'parts' ? 1 : m.feeWay === 'loan' ? 6 : 0);

/** Tries every combination and keeps the easiest ones that are safe. */
export function findPlans(d: Details, onTime: boolean): Search {
  const risk = riskFor(d);
  const ways: FeeWay[] = d.fees.amount > 0 ? ['once', 'parts', 'loan'] : ['once'];
  const hoursList = d.pay > 0 ? [0, 2, 4, 6, 8, 10, 12] : [0];
  const routes: Route[] = [];
  for (const feeWay of ways) {
    for (const hours of hoursList) {
      for (let cut = 0; cut <= 40; cut += 5) {
        const m: Moves = { cut, hours, onTime, feeWay };
        routes.push({ ...m, risk: risk(m) });
      }
    }
  }
  const safe = routes.filter((r) => r.risk <= TARGET).sort((a, b) => effort(a) - effort(b) || a.risk - b.risk);
  return {
    tried: routes.length,
    easiest: safe[0] ?? null,
    noWork: safe.find((r) => r.hours === 0) ?? null,
    noCuts: safe.find((r) => r.cut === 0) ?? null,
    safest: routes.reduce((a, b) => (b.risk < a.risk ? b : a)),
  };
}
