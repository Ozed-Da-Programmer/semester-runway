/* ---------- THE MODEL: plain functions, no page code ---------- */
const RUNS = 1000;

// Repeatable random numbers: the same seed always gives the same semesters.
function makeRandom(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Standard normal draw (Box-Muller).
function normal(rand) {
  return Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
}
// Lognormal multiplier with mean 1 and the given relative spread (cv).
// It can never be negative, and big overspends are likelier than big savings.
function wobble(z, cv) {
  const s2 = Math.log(1 + cv * cv);
  return Math.exp(Math.sqrt(s2) * z - s2 / 2);
}
// One semester: returns the balance at the end of every week.
function oneSemester(p, rand) {
  const income = new Array(p.weeks + 4).fill(0);
  let balance = p.start;
  const path = [];
  for (let w = 1; w <= p.weeks; w++) {
    // Always draw the same count of random numbers each week, so two plans
    // can be compared on exactly the same luck.
    const lateDraw = rand(), delayDraw = rand(), shockDraw = rand();
    const zSpend = normal(rand), zShock = normal(rand);
    if (w % 4 === 0) {
      const delay = lateDraw < p.late ? (delayDraw < 0.5 ? 1 : 2) : 0;
      income[w + delay] += p.allow;
    }
    balance += income[w] + (p.extra || 0);
    balance -= p.weekly * wobble(zSpend, p.cv);
    for (const c of p.costs) if (c.week === w) balance -= c.amount;
    // Monthly chance turned into a weekly chance.
    if (shockDraw < 1 - Math.pow(1 - p.shockP, 1 / 4)) balance -= p.shock * wobble(zShock, 0.5);
    path.push(balance);
  }
  return path;
}
function quantile(sorted, q) {
  const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}
const ascending = (a, b) => a - b;
function simulate(p) {
  const rand = makeRandom(211), paths = [], outWeeks = [], shortfalls = [];
  for (let r = 0; r < RUNS; r++) {
    const path = oneSemester(p, rand);
    paths.push(path);
    const w = path.findIndex(b => b < 0);
    if (w >= 0) outWeeks.push(w + 1);
    shortfalls.push(Math.max(0, -Math.min(...path)));
  }
  const bands = [];
  for (let w = 0; w < p.weeks; w++) {
    const col = paths.map(x => x[w]).sort(ascending);
    bands.push([quantile(col, .1), quantile(col, .5), quantile(col, .9)]);
  }
  return {
    risk: outWeeks.length / RUNS,
    outWeek: outWeeks.length ? Math.round(quantile(outWeeks.sort(ascending), .5)) : null,
    // Extra cash today that would keep 9 semesters in 10 above zero.
    gap: quantile(shortfalls.sort(ascending), .9),
    bands
  };
}
// Highest weekly spend that keeps the risk at 10% or lower (binary search).
function safeWeekly(p) {
  if (simulate({ ...p, weekly: 0 }).risk > .1) return null;
  let lo = 0, hi = p.weekly;
  if (simulate(p).risk <= .1) return hi;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (simulate({ ...p, weekly: mid }).risk <= .1) lo = mid; else hi = mid;
  }
  return lo;
}

export { RUNS, makeRandom, normal, wobble, oneSemester, quantile, simulate, safeWeekly };
