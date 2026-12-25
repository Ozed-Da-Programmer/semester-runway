import type { Moves } from '../model/choices';

export interface Words {
  /** The headline in three parts. The middle one is highlighted. */
  headline: [string, string, string];
  steps: string[];
}

/** What the picture says. Only odds, hours and percentages: never an amount of money. */
export function shareWords(before: number, out: number, m: Moves): Words {
  const steps = [
    ...(m.hours ? [`Work ${m.hours} ${m.hours === 1 ? 'hour' : 'hours'} a week`] : []),
    ...(m.cut ? [`Spend ${m.cut}% less`] : []),
    ...(m.feeWay === 'parts' ? ['Pay fees in 3 parts'] : []),
    ...(m.feeWay === 'loan' ? ['Borrow for fees'] : []),
    ...(m.onTime ? ['Get allowance on time'] : []),
  ];
  if (steps.length && out < before) {
    return { headline: [`My plan cuts my risk of running out of money from ${before} to`, `${out} in 100`, ''], steps };
  }
  return {
    headline: out === 0 ? ['My money lasts in', 'every', 'semester I tested'] : ['My money could run out in', `${out} of 100`, 'semesters'],
    steps,
  };
}
