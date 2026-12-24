import { describe, expect, test } from 'vitest';
import * as reference from '../../reference/model.mjs';
import { cleanPlan } from './clean';
import { EXAMPLE } from './example';
import { makeRandom, normal, safeWeekly, simulate, wobble, type Plan } from './model';

const calm: Plan = { weeks: 16, start: 0, allow: 0, late: 0, cv: 0, weekly: 0, shockP: 0, shock: 0, costs: [] };

describe('the 8 tests from the prototype', () => {
  test('exactly enough money never runs out', () => {
    expect(simulate({ ...calm, start: 1600, weekly: 100 }).risk).toBe(0);
  });
  test('too little money runs out in the right week with the right gap', () => {
    expect(simulate({ ...calm, start: 1000, weekly: 100 })).toMatchObject({ risk: 1, outWeek: 11, gap: 600 });
  });
  test('allowance arrives every 4 weeks', () => {
    expect(simulate({ ...calm, weeks: 8, start: 100, weekly: 100, allow: 400 }).bands[7]![1]).toBe(100);
  });
  test('a big cost is taken in its week', () => {
    expect(simulate({ ...calm, start: 50, costs: [{ week: 3, amount: 80 }] }).outWeek).toBe(3);
  });
  test('spending multiplier averages 1', () => {
    const rand = makeRandom(1);
    let sum = 0;
    for (let i = 0; i < 200000; i++) sum += wobble(normal(rand), 0.45);
    expect(Math.abs(sum / 200000 - 1)).toBeLessThan(0.01);
  });
  test('adding the gap brings the risk to about 10%', () => {
    const { gap } = simulate(EXAMPLE);
    expect(simulate({ ...EXAMPLE, start: EXAMPLE.start + gap }).risk).toBeLessThanOrEqual(0.101);
  });
  test('the safe weekly spend keeps the risk at 10% or lower', () => {
    expect(simulate({ ...EXAMPLE, weekly: safeWeekly(EXAMPLE)! }).risk).toBeLessThanOrEqual(0.1);
  });
  test('same inputs give the same answer', () => {
    expect(simulate(EXAMPLE)).toEqual(simulate(EXAMPLE));
  });
});

test('the port gives exactly the same answer as the prototype', () => {
  expect(simulate(EXAMPLE)).toEqual(reference.simulate(EXAMPLE));
  expect(simulate(EXAMPLE).risk).toBeCloseTo(0.32, 2);
});

describe('when the next allowance is due', () => {
  test('it arrives in the week given, then every 4 weeks', () => {
    const { bands } = simulate({ ...calm, weeks: 10, allow: 100, firstAllow: 2 });
    expect(bands.map((b) => b[1])).toEqual([0, 100, 100, 100, 100, 200, 200, 200, 200, 300]);
  });
  test('an earlier allowance never makes the example riskier', () => {
    const risks = [1, 2, 3, 4].map((firstAllow) => simulate({ ...EXAMPLE, firstAllow }).risk);
    expect(risks).toEqual([...risks].sort((a, b) => a - b));
  });
});

describe('odd inputs', () => {
  const run = (change: Partial<Plan>) => {
    const { plan, notes } = cleanPlan({ ...EXAMPLE, ...change });
    return { ...simulate(plan), plan, notes };
  };
  const bad: [string, number][] = [['blank', NaN], ['negative', -500], ['zero', 0], ['huge', 1e300], ['endless', Infinity]];
  test.each(bad)('%s numbers everywhere still give a sensible result', (_, n) => {
    const r = run({ weeks: n, start: n, allow: n, firstAllow: n, late: n, cv: n, weekly: n, shockP: n, shock: n, extra: n,
      costs: [{ week: n, amount: n }] });
    expect(r.risk).toBeGreaterThanOrEqual(0);
    expect(r.risk).toBeLessThanOrEqual(1);
    expect(Number.isFinite(r.gap)).toBe(true);
    expect(r.bands.flat().every(Number.isFinite)).toBe(true);
  });
  test('a cost in week 0 is counted in week 1, and says so', () => {
    const r = run({ costs: [{ name: 'Rent', week: 0, amount: 1e6 }] });
    expect(r.risk).toBe(1);
    expect(r.notes).toEqual(['Rent is counted in week 1.']);
  });
  test('a cost after the semester is left out, and says so', () => {
    const r = run({ costs: [{ name: 'Trip', week: 17, amount: 1e6 }] });
    expect(r.plan.costs).toEqual([]);
    expect(r.notes).toEqual(['Trip is due after your last week, so it is not counted.']);
  });
});
