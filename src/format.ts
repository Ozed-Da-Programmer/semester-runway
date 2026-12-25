import { createContext, useContext } from 'react';

export type Money = (n: number) => string;

/** Whole units, in any currency. */
export function moneyIn(code: string): Money {
  const f = new Intl.NumberFormat('en', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0, minimumFractionDigits: 0 });
  return (n) => f.format(Math.round(n) || 0);
}
export const symbolOf = (code: string) =>
  new Intl.NumberFormat('en', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0).find((p) => p.type === 'currency')?.value ?? code;

/** The short sign that fits on a coin. */
export const coinOf = (code: string) => symbolOf(code).replace(/^F\s/, '');

export const MoneyContext = createContext<Money>(String);
export const useMoney = () => useContext(MoneyContext);

/** Rounds up to two leading digits: 19,654 becomes 20,000. */
export function roundUp(n: number): number {
  if (n <= 0) return 0;
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  return Math.ceil(n / unit) * unit;
}

/** Semesters in 100, never hiding a small risk behind a zero or a small hope behind 100. */
export function inHundred(risk: number): number {
  if (risk > 0 && risk < 0.01) return 1;
  if (risk < 1 && risk > 0.99) return 99;
  return Math.round(risk * 100);
}
