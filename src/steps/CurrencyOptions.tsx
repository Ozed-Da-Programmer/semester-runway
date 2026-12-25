import { useMemo } from 'react';
import { currencies, SCALE } from '../model/currency';

/** Every currency, with the common ones first. */
export function CurrencyOptions() {
  const all = useMemo(currencies, []);
  const group = (common: boolean) => all.filter((c) => c.code in SCALE === common).map((c) => <option key={c.code} value={c.code}>{c.code}, {c.name}</option>);
  return <>
    <optgroup label="Common">{group(true)}</optgroup>
    <optgroup label="All others">{group(false)}</optgroup>
  </>;
}
