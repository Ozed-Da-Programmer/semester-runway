import { makeRandom, normal, RUNS, wobble, type Plan } from './model';

/**
 * Every random number for all 1,000 semesters, drawn once.
 * Plans that share the same weeks and steadiness can then be compared on the
 * same luck without drawing it again, which makes the plan search quick.
 */
export interface Luck {
  weeks: number;
  late: Float64Array;
  delay: Float64Array;
  shock: Float64Array;
  spend: Float64Array;
  shockSize: Float64Array;
}

export function drawLuck(weeks: number, cv: number): Luck {
  const n = RUNS * weeks, make = () => new Float64Array(n);
  const luck: Luck = { weeks, late: make(), delay: make(), shock: make(), spend: make(), shockSize: make() };
  const rand = makeRandom(211);
  for (let i = 0; i < n; i++) {
    // Same order as oneSemester, so both give the same semesters.
    luck.late[i] = rand();
    luck.delay[i] = rand();
    luck.shock[i] = rand();
    luck.spend[i] = wobble(normal(rand), cv);
    luck.shockSize[i] = wobble(normal(rand), 0.5);
  }
  return luck;
}

/** The share of semesters that run out. Same answer as simulate(p).risk, faster. */
export function quickRisk(p: Plan, luck: Luck): number {
  const { weeks } = luck, first = p.firstAllow ?? 4, extra = p.extra ?? 0;
  const shockChance = 1 - Math.pow(1 - p.shockP, 1 / 4);
  const due = new Float64Array(weeks + 1), income = new Float64Array(weeks + 4);
  for (const c of p.costs) if (c.week >= 1 && c.week <= weeks) due[c.week]! += c.amount;
  let out = 0;
  for (let r = 0; r < RUNS; r++) {
    income.fill(0);
    let balance = p.start;
    for (let w = 1, i = r * weeks; w <= weeks; w++, i++) {
      if (w >= first && (w - first) % 4 === 0) {
        const delay = luck.late[i]! < p.late ? (luck.delay[i]! < 0.5 ? 1 : 2) : 0;
        income[w + delay]! += p.allow;
      }
      balance += income[w]! + extra - p.weekly * luck.spend[i]! - due[w]!;
      if (luck.shock[i]! < shockChance) balance -= p.shock * luck.shockSize[i]!;
      if (balance < 0) { out++; break; }
    }
  }
  return out / RUNS;
}
