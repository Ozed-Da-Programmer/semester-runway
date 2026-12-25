import type { Details } from '../model/choices';

/** Plain arithmetic, with no bad luck: what would be left if everything went to plan. */
export function onPaper(d: Details) {
  const { weeks, start, weekly, allow, firstAllow = 4, costs } = d.plan;
  const payments = firstAllow > weeks ? 0 : Math.floor((weeks - firstAllow) / 4) + 1;
  const income = allow * payments;
  const big = [...costs, d.fees].filter((c) => c.week <= weeks).reduce((s, c) => s + c.amount, 0);
  return {
    income,
    left: start + income - weekly * weeks - big,
    /** How far today's money, income and big costs stretch: 1 means all the weeks. */
    cover: weekly > 0 ? (start + income - big) / (weekly * weeks) : start + income > big ? 1 : 0,
    /** Whole weeks that today's money covers alone. */
    lasts: weekly > 0 ? Math.floor(start / weekly) : 0,
  };
}
