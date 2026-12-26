/* The model: plain functions, no page code. Ported from reference/model.mjs. */
export const RUNS = 1000;

export interface Cost {
  name?: string;
  amount: number;
  week: number;
}

export interface Plan {
  weeks: number;
  start: number;
  allow: number;
  /** Week the next allowance is due. It then repeats every 4 weeks. Default 4. */
  firstAllow?: number;
  /** Chance that each allowance is late, 0 to 1. */
  late: number;
  /** How much weekly spending varies, relative to its average. */
  cv: number;
  weekly: number;
  /** Chance of a surprise cost each month, 0 to 1. */
  shockP: number;
  shock: number;
  costs: Cost[];
  /** Extra weekly income, such as part-time work. */
  extra?: number;
}

export interface Summary {
  risk: number;
  /** Middle week of running out, among the semesters that do. */
  outWeek: number | null;
  /** Extra cash today that would keep 9 semesters in 10 above zero. */
  gap: number;
  /** For each week: the 10th, 50th and 90th percentile balance. */
  bands: [number, number, number][];
}

/** One thing that happened to the money in a week. */
export interface MoneyEvent {
  week: number;
  kind: 'allowance' | 'late' | 'extra' | 'spend' | 'cost' | 'surprise';
  /** Change to the balance. Zero for a late allowance. */
  amount: number;
  name?: string;
}

/** Repeatable random numbers: the same seed always gives the same semesters. */
export function makeRandom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal draw (Box-Muller). */
export function normal(rand: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
}

/** Lognormal multiplier with mean 1 and relative spread cv. Never negative. */
export function wobble(z: number, cv: number): number {
  const s2 = Math.log(1 + cv * cv);
  return Math.exp(Math.sqrt(s2) * z - s2 / 2);
}

/** One semester: the balance at the end of every week. Pass log to hear each event. */
export function oneSemester(p: Plan, rand: () => number, log?: (e: MoneyEvent) => void): number[] {
  const first = p.firstAllow ?? 4;
  const income = new Array<number>(p.weeks + 4).fill(0);
  const path: number[] = [];
  let balance = p.start;
  for (let w = 1; w <= p.weeks; w++) {
    // Always draw the same count of random numbers each week, so two plans
    // can be compared on exactly the same luck.
    const lateDraw = rand(), delayDraw = rand(), shockDraw = rand();
    const zSpend = normal(rand), zShock = normal(rand);
    if (w >= first && (w - first) % 4 === 0) {
      const delay = lateDraw < p.late ? (delayDraw < 0.5 ? 1 : 2) : 0;
      income[w + delay]! += p.allow;
      if (delay && p.allow) log?.({ week: w, kind: 'late', amount: 0 });
    }
    balance += income[w]! + (p.extra ?? 0);
    if (income[w]) log?.({ week: w, kind: 'allowance', amount: income[w]! });
    if (p.extra) log?.({ week: w, kind: 'extra', amount: p.extra });
    const spent = p.weekly * wobble(zSpend, p.cv);
    balance -= spent;
    if (spent) log?.({ week: w, kind: 'spend', amount: -spent });
    for (const c of p.costs) {
      if (c.week !== w) continue;
      balance -= c.amount;
      log?.({ week: w, kind: 'cost', amount: -c.amount, name: c.name });
    }
    // Monthly chance turned into a weekly chance.
    if (shockDraw < 1 - Math.pow(1 - p.shockP, 1 / 4)) {
      const surprise = p.shock * wobble(zShock, 0.5);
      balance -= surprise;
      if (surprise) log?.({ week: w, kind: 'surprise', amount: -surprise });
    }
    path.push(balance);
  }
  return path;
}

/** All 1,000 semesters, on the same fixed luck every time. */
export function allSemesters(p: Plan): number[][] {
  const rand = makeRandom(211);
  return Array.from({ length: RUNS }, () => oneSemester(p, rand));
}

export interface Story {
  /** True if this semester runs out of money. */
  runsOut: boolean;
  path: number[];
  events: MoneyEvent[];
}

/**
 * Picks one real semester from the 1,000 to play on screen: one that runs out in
 * the usual week, or, if none run out, the one that ends in the middle.
 */
export function storyIndex(paths: number[][], outWeek: number | null): number {
  if (outWeek !== null) {
    const outAt = paths.map((path) => path.findIndex((b) => b < 0) + 1);
    const nearest = Math.min(...outAt.filter(Boolean).map((w) => Math.abs(w - outWeek)));
    return outAt.findIndex((w) => w > 0 && Math.abs(w - outWeek) === nearest);
  }
  const byEnd = paths.map((path, i) => [path[path.length - 1]!, i] as const).sort((a, b) => a[0] - b[0]);
  return byEnd[Math.floor(byEnd.length / 2)]![1];
}

/** Tells one of the 1,000 semesters. The same index has the same luck, whatever the plan. */
export function tellStory(p: Plan, index: number): Story {
  const rand = makeRandom(211), events: MoneyEvent[] = [];
  for (let i = 0; i < index; i++) oneSemester(p, rand);
  const path = oneSemester(p, rand, (e) => events.push(e));
  return { runsOut: path.some((b) => b < 0), path, events };
}

export const pickStory = (p: Plan, paths: number[][], outWeek: number | null): Story =>
  tellStory(p, storyIndex(paths, outWeek));

export function quantile(sorted: number[], q: number): number {
  const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (i - lo);
}

const ascending = (a: number, b: number) => a - b;

export function summarise(paths: number[][]): Summary {
  const outWeeks: number[] = [], shortfalls: number[] = [];
  for (const path of paths) {
    const w = path.findIndex((b) => b < 0);
    if (w >= 0) outWeeks.push(w + 1);
    shortfalls.push(Math.max(0, -Math.min(...path)));
  }
  const bands = paths[0]!.map((_, w): [number, number, number] => {
    const col = paths.map((x) => x[w]!).sort(ascending);
    return [quantile(col, 0.1), quantile(col, 0.5), quantile(col, 0.9)];
  });
  return {
    risk: outWeeks.length / paths.length,
    outWeek: outWeeks.length ? Math.round(quantile(outWeeks.sort(ascending), 0.5)) : null,
    gap: quantile(shortfalls.sort(ascending), 0.9),
    bands,
  };
}

export const simulate = (p: Plan): Summary => summarise(allSemesters(p));

/** Highest weekly spend that keeps the risk at 10% or lower (binary search). */
export function safeWeekly(p: Plan): number | null {
  if (simulate({ ...p, weekly: 0 }).risk > 0.1) return null;
  if (simulate(p).risk <= 0.1) return p.weekly;
  let lo = 0, hi = p.weekly;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (simulate({ ...p, weekly: mid }).risk <= 0.1) lo = mid;
    else hi = mid;
  }
  return lo;
}
