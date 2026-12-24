import type { Plan } from './model';

/** Example numbers only. They do not describe a real student. */
export const EXAMPLE: Plan = {
  weeks: 16, start: 100000, allow: 65000, firstAllow: 4, late: 0.3, cv: 0.25,
  weekly: 15000, shockP: 0.25, shock: 12000,
  costs: [
    { name: 'Textbooks', week: 3, amount: 18000 },
    { name: 'Department dues', week: 6, amount: 10000 },
  ],
};
