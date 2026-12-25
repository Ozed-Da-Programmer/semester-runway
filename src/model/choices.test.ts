import { describe, expect, test } from 'vitest';
import { buildPlan, compareFees, feeTotal, findPlans, loanTotal, NO_MOVES, partWeeks, TARGET, type Details } from './choices';
import { exampleFor, guessCurrency, SCALE } from './currency';
import { EXAMPLE } from './example';
import { drawLuck, quickRisk } from './fast';
import { simulate } from './model';
import { pickHundred } from './hundred';
import { allSemesters } from './model';

const d: Details = exampleFor('NGN')!;

test('the quick risk always equals the full simulation', () => {
  const plans = [EXAMPLE, { ...EXAMPLE, firstAllow: 2, extra: 900 }, { ...EXAMPLE, weeks: 7, late: 0.6, cv: 0.45 }, buildPlan(d, { ...NO_MOVES, feeWay: 'parts' })];
  for (const p of plans) expect(quickRisk(p, drawLuck(p.weeks, p.cv))).toBe(simulate(p).risk);
});

describe('school fees', () => {
  test('parts are 4 weeks apart, and closer when the semester is short', () => {
    expect(partWeeks(3, 16)).toEqual([3, 7, 11]);
    expect(partWeeks(6, 10)).toEqual([6, 8, 10]);
    expect(partWeeks(10, 10)).toEqual([10, 10, 10]);
  });
  test('parts add up to the fee plus the charge', () => {
    const plan = buildPlan({ ...d, partsCharge: 10 }, { ...NO_MOVES, feeWay: 'parts' });
    const paid = plan.costs.filter((c) => c.name === 'School fees').reduce((s, c) => s + c.amount, 0);
    expect(paid).toBeCloseTo(d.fees.amount * 1.1);
  });
  test('loan interest is simple and monthly', () => {
    // Week 6 to week 16 is 10 weeks, counted as 3 months.
    expect(loanTotal(d).months).toBe(3);
    expect(feeTotal(d, 'loan')).toBeCloseTo(d.fees.amount * 1.15);
  });
  test('work reports the fewest hours that are safe', () => {
    const work = compareFees(d, NO_MOVES).find((o) => o.way === 'work')!;
    const at = (hours: number) => simulate(buildPlan(d, { ...NO_MOVES, hours })).risk;
    expect(at(work.hours!)).toBeLessThanOrEqual(TARGET);
    expect(at(work.hours! - 1)).toBeGreaterThan(TARGET);
  });
});

describe('the plan finder', () => {
  const found = findPlans(d, false);
  test('tests every combination, and each route it gives is safe', () => {
    expect(found.tried).toBe(3 * 7 * 9);
    for (const r of [found.easiest, found.noWork, found.noCuts]) {
      expect(r).not.toBeNull();
      expect(simulate(buildPlan(d, r!)).risk).toBeLessThanOrEqual(TARGET);
    }
    expect(found.noWork!.hours).toBe(0);
    expect(found.noCuts!.cut).toBe(0);
  });
  test('says so when nothing is safe', () => {
    const broke = findPlans({ ...d, plan: { ...d.plan, start: 0, allow: 0 } }, false);
    expect(broke.easiest).toBeNull();
    expect(broke.safest.risk).toBeGreaterThan(TARGET);
  });
});

test('the 100 shown match the risk exactly', () => {
  const p = buildPlan(d, NO_MOVES), paths = allSemesters(p), { risk } = simulate(p);
  const hundred = pickHundred(p.start, paths, risk);
  expect(hundred).toHaveLength(100);
  expect(hundred.filter((path) => path.some((b) => b < 0))).toHaveLength(Math.round(risk * 100));
});

describe('currency', () => {
  test('every example tells a similar story', () => {
    const ngn = simulate(buildPlan(d, NO_MOVES)).risk;
    for (const code of Object.keys(SCALE)) {
      expect(Math.abs(simulate(buildPlan(exampleFor(code)!, NO_MOVES)).risk - ngn), code).toBeLessThan(0.2);
    }
  });
  test('the first guess follows the region, then falls back to dollars', () => {
    expect(guessCurrency('Africa/Lagos')).toBe('NGN');
    expect(guessCurrency('Europe/London')).toBe('GBP');
    expect(guessCurrency('America/New_York')).toBe('USD');
    expect(guessCurrency('')).toBe('USD');
    const places = { 'Africa/Dakar': 'XOF', 'Africa/Douala': 'XAF', 'Asia/Saigon': 'VND', 'America/Argentina/Buenos_Aires': 'ARS', 'Asia/Calcutta': 'INR', 'Europe/Paris': 'EUR', 'Europe/Istanbul': 'TRY', 'Europe/Kyiv': 'UAH', 'Australia/Sydney': 'AUD', 'America/Toronto': 'CAD' };
    for (const [zone, code] of Object.entries(places)) expect(guessCurrency(zone)).toBe(code);
  });
});
