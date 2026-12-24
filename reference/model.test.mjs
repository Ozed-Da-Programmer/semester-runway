// Run with: node --test reference/model.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, safeWeekly, makeRandom, normal, wobble } from './model.mjs';

const calm = { weeks: 16, start: 0, allow: 0, late: 0, cv: 0, weekly: 0, shockP: 0, shock: 0, costs: [] };
const example = { ...calm, start: 100000, allow: 65000, late: 0.3, cv: 0.25, weekly: 15000, shockP: 0.25, shock: 12000,
  costs: [{ week: 3, amount: 18000 }, { week: 6, amount: 10000 }] };

test('exactly enough money never runs out', () => {
  assert.equal(simulate({ ...calm, start: 1600, weekly: 100 }).risk, 0);
});
test('too little money runs out in the right week with the right gap', () => {
  const r = simulate({ ...calm, start: 1000, weekly: 100 });
  assert.equal(r.risk, 1);
  assert.equal(r.outWeek, 11);
  assert.equal(r.gap, 600);
});
test('allowance arrives every 4 weeks', () => {
  assert.equal(simulate({ ...calm, weeks: 8, start: 100, weekly: 100, allow: 400 }).bands[7][1], 100);
});
test('a big cost is taken in its week', () => {
  assert.equal(simulate({ ...calm, start: 50, costs: [{ week: 3, amount: 80 }] }).outWeek, 3);
});
test('spending multiplier averages 1', () => {
  const rand = makeRandom(1);
  let sum = 0;
  for (let i = 0; i < 200000; i++) sum += wobble(normal(rand), 0.45);
  assert.ok(Math.abs(sum / 200000 - 1) < 0.01);
});
test('adding the gap brings the risk to about 10%', () => {
  const r = simulate(example);
  assert.ok(simulate({ ...example, start: example.start + r.gap }).risk <= 0.101);
});
test('the safe weekly spend keeps the risk at 10% or lower', () => {
  assert.ok(simulate({ ...example, weekly: safeWeekly(example) }).risk <= 0.1);
});
test('same inputs give the same answer', () => {
  assert.deepEqual(simulate(example), simulate(example));
});
