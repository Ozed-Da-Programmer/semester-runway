import { inHundred } from '../format';

/**
 * Picks 100 of the 1,000 semesters to draw, so the picture always matches the
 * number in the headline. Those that run out are kept together at the end,
 * latest first, because scattered ones make a risk look bigger than it is.
 * Each path starts with today's balance.
 */
export function pickHundred(start: number, paths: number[][], risk: number): number[][] {
  const outAt = (p: number[]) => p.findIndex((b) => b < 0);
  const last = paths.filter((p) => outAt(p) < 0).sort((a, b) => b[b.length - 1]! - a[a.length - 1]!);
  const out = paths.filter((p) => outAt(p) >= 0).sort((a, b) => outAt(b) - outAt(a));
  const spread = (list: number[][], n: number) =>
    Array.from({ length: n }, (_, i) => list[Math.floor(((i + 0.5) / n) * list.length)]!);
  const n = inHundred(risk);
  return [...spread(last, 100 - n), ...spread(out, n)].map((p) => [start, ...p]);
}
