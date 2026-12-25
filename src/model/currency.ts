import type { Details } from './choices';

/** Every currency this browser knows, with its English name. */
export function currencies(): { code: string; name: string }[] {
  const names = new Intl.DisplayNames(['en'], { type: 'currency' });
  const codes = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('currency') : Object.keys(SCALE);
  return codes.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * How big the example numbers are in each currency, compared with naira.
 * These are NOT exchange rates. They only keep the example looking sensible.
 */
export const SCALE: Record<string, number> = {
  NGN: 1, USD: 0.016, EUR: 0.014, GBP: 0.012, CAD: 0.02, AUD: 0.022, NZD: 0.024, CHF: 0.02, SGD: 0.018,
  INR: 0.12, PKR: 0.4, BDT: 0.16, LKR: 0.5, NPR: 0.2, PHP: 0.14, IDR: 30, VND: 40, MYR: 0.03, THB: 0.16,
  JPY: 1.6, KRW: 12, CNY: 0.03, HKD: 0.09, TWD: 0.24, AED: 0.05, SAR: 0.05, EGP: 0.12, TRY: 0.3, ILS: 0.06,
  KES: 0.2, GHS: 0.03, ZAR: 0.08, UGX: 6, TZS: 4, RWF: 2, ETB: 0.2, XOF: 1.4, XAF: 1.4, MAD: 0.06, ZMW: 0.04,
  BRL: 0.03, MXN: 0.14, COP: 24, ARS: 12, CLP: 7, PEN: 0.03, PLN: 0.03, SEK: 0.12, NOK: 0.14, DKK: 0.09, CZK: 0.2, HUF: 3, RON: 0.03,
};

const PLACES: [RegExp, string][] = [
  [/Lagos/, 'NGN'], [/Accra/, 'GHS'], [/Nairobi/, 'KES'], [/Johannesburg/, 'ZAR'], [/Cairo/, 'EGP'], [/Kampala/, 'UGX'],
  [/Dar_es/, 'TZS'], [/Kigali/, 'RWF'], [/Kolkata|Calcutta/, 'INR'], [/Karachi/, 'PKR'], [/Dhaka/, 'BDT'], [/Manila/, 'PHP'],
  [/Jakarta/, 'IDR'], [/Singapore/, 'SGD'], [/Tokyo/, 'JPY'], [/Seoul/, 'KRW'], [/Shanghai/, 'CNY'], [/Dubai/, 'AED'],
  [/Toronto|Vancouver|Edmonton|Winnipeg|Halifax/, 'CAD'], [/Sao_Paulo/, 'BRL'], [/Mexico_City/, 'MXN'],
  [/London/, 'GBP'], [/Istanbul/, 'TRY'], [/Zurich/, 'CHF'], [/Stockholm/, 'SEK'], [/Oslo/, 'NOK'], [/Copenhagen/, 'DKK'],
  [/Warsaw/, 'PLN'], [/Prague/, 'CZK'], [/^Australia/, 'AUD'], [/Auckland/, 'NZD'],
  [/^Europe\/(Paris|Berlin|Madrid|Rome|Amsterdam|Brussels|Vienna|Lisbon|Dublin|Helsinki|Athens)/, 'EUR'],
];

/** A first guess from the device clock's region. Nothing is looked up online. */
export function guessCurrency(zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''): string {
  return PLACES.find(([place]) => place.test(zone))?.[1] ?? 'USD';
}

const tidy = (n: number) => {
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / unit) * unit;
};

/** Example numbers only. They do not describe a real student. */
export function exampleFor(code: string): Details | null {
  const scale = SCALE[code];
  if (!scale) return null;
  const x = (n: number) => tidy(n * scale);
  return {
    plan: {
      weeks: 16, start: x(140000), allow: x(70000), firstAllow: 4, late: 0.3, cv: 0.25, weekly: x(15000),
      shockP: 0.25, shock: x(12000), costs: [{ name: 'Textbooks', week: 3, amount: x(18000) }],
    },
    fees: { amount: x(60000), week: 6 }, pay: x(1500), loanRate: 5, partsCharge: 0,
  };
}
