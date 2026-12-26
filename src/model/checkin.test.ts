import { describe, expect, test } from 'vitest';
import { reminder, startTrip, weeksDone } from '../trip';
import { checkIn, fromHere, safeSpend } from './checkin';
import { buildPlan, findPlans, NO_MOVES, TARGET } from './choices';
import { cleanPlan } from './clean';
import { exampleFor, SCALE } from './currency';
import { allSemesters, simulate, storyIndex, summarise, tellStory } from './model';

const d = exampleFor('NGN')!, plan = cleanPlan(buildPlan(d, NO_MOVES)).plan;

describe('following a plan', () => {
  test('nothing changes before the first week is finished', () => {
    expect(fromHere(plan, 0, plan.start)).toEqual(plan);
  });
  test('moves allowances and costs closer, and drops what is past', () => {
    const here = fromHere(plan, 5, 100_000);
    expect([here.weeks, here.start, here.firstAllow]).toEqual([11, 100_000, 3]);
    expect(here.costs.map((c) => [c.name, c.week])).toEqual([['School fees', 1]]);
    expect([0, 3, 4, 7, 8].map((done) => fromHere(plan, done, 1).firstAllow)).toEqual([4, 1, 4, 1, 4]);
  });
  test('the safe number is safe, and a bit more is not', () => {
    for (const [done, balance] of [[0, 140_000], [3, 95_000], [8, 90_000], [15, 9_000]] as const) {
      const here = fromHere(plan, done, balance), safe = safeSpend(here)!;
      expect(simulate({ ...here, weekly: safe }).risk).toBeLessThanOrEqual(TARGET);
      expect(simulate({ ...here, weekly: safe * 1.2 }).risk).toBeGreaterThan(TARGET);
    }
  });
  test('says so when no spending is low enough', () => {
    const c = checkIn(plan, 5, 0);
    expect(c.safe).toBeNull();
    expect(c.gap).toBeGreaterThan(0);
  });
  test('more money left is never riskier', () => {
    const risks = [20_000, 60_000, 100_000, 140_000].map((b) => checkIn(plan, 6, b).risk);
    expect([...risks].sort((a, b) => b - a)).toEqual(risks);
  });
  test('counts weeks by the calendar, and stops at the last', () => {
    const trip = { ...startTrip('NGN', plan), started: '2027-01-04' };
    expect(['2027-01-04', '2027-01-10', '2027-01-11', '2027-06-30'].map((x) => weeksDone(trip, new Date(`${x}T12:00`)))).toEqual([0, 0, 1, 16]);
  });
  test('the reminder holds no money', () => {
    const text = reminder(15, 'https://example.com/', new Date(2027, 0, 4, 9));
    expect(text).toContain('DTSTART:20270111T180000');
    expect(text).toContain('COUNT=15');
    expect(text).not.toMatch(/140|₦/);
  });
});

describe('sailing the same semester again', () => {
  test('keeps the same luck, and the easiest plan rescues every example', () => {
    const lost: string[] = [];
    for (const code of Object.keys(SCALE)) {
      const e = exampleFor(code)!, base = cleanPlan(buildPlan(e, NO_MOVES)).plan, paths = allSemesters(base);
      const index = storyIndex(paths, summarise(paths).outWeek);
      expect(tellStory(base, index).path).toEqual(paths[index]);
      expect(tellStory(base, index).runsOut).toBe(true);
      if (tellStory(cleanPlan(buildPlan(e, findPlans(e, false).easiest!)).plan, index).runsOut) lost.push(code);
    }
    expect(lost).toEqual([]);
  });
});
