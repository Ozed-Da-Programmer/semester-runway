import { describe, expect, it } from 'vitest';
import { NO_MOVES } from '../model/choices';
import { shareWords } from './words';

const all = (w: ReturnType<typeof shareWords>) => [...w.headline, ...w.steps].filter(Boolean).join(' ');

describe('share picture words', () => {
  it('says the risk when nothing has changed', () => {
    expect(all(shareWords(31, 31, NO_MOVES))).toBe('My money could run out in 31 of 100 semesters');
    expect(all(shareWords(0, 0, NO_MOVES))).toBe('My money lasts in every semester I tested');
  });
  it('says what the plan changed, without any money amounts', () => {
    const w = shareWords(31, 5, { cut: 5, hours: 2, onTime: true, feeWay: 'parts' });
    expect(all(w)).toBe('My plan cuts my risk of running out of money from 31 to 5 in 100 Work 2 hours a week Spend 5% less Pay fees in 3 parts Get allowance on time');
    expect(shareWords(31, 1, { ...NO_MOVES, feeWay: 'loan' }).steps).toEqual(['Borrow for fees']);
  });
  it('does not claim a plan helped when it did not', () => {
    expect(shareWords(5, 5, { ...NO_MOVES, cut: 5 }).headline.join(' ')).toBe('My money could run out in 5 of 100 semesters');
  });
});
