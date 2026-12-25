import { useId, useState } from 'react';
import { MAX_WEEKS } from '../model/clean';

interface MoneyProps {
  label: string;
  symbol: string;
  value: number;
  onChange: (n: number) => void;
  hint?: string;
}

export function MoneyField({ label, symbol, value, onChange, hint }: MoneyProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="box">
        <span aria-hidden="true">{symbol}</span>
        <input
          id={id} inputMode="numeric" autoComplete="off" maxLength={15} aria-describedby={hint ? `${id}-hint` : undefined}
          value={draft ?? value.toLocaleString('en')}
          onFocus={(e) => e.target.select()}
          onBlur={() => setDraft(null)}
          onChange={(e) => {
            // Keep exactly what was typed until they leave the box, so the cursor never jumps.
            const typed = e.target.value.replace(/[^\d,]/g, '');
            setDraft(typed);
            onChange(Number(typed.replace(/,/g, '')));
          }}
        />
      </div>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

export function PercentField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="box">
        <input
          id={id} inputMode="decimal" autoComplete="off" maxLength={5} value={draft ?? String(value)}
          onFocus={(e) => e.target.select()}
          onBlur={() => setDraft(null)}
          onChange={(e) => {
            const typed = e.target.value.replace(/[^\d.]/g, '');
            setDraft(typed);
            onChange(Math.min(100, Number(typed) || 0));
          }}
        />
        <span aria-hidden="true">%</span>
      </div>
    </div>
  );
}

interface PickProps<T extends string | number> {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}

export function Pick<T extends string | number>({ label, value, options, onChange }: PickProps<T>) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="box" value={value} onChange={(e) => onChange(options.find(([v]) => String(v) === e.target.value)![0])}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </div>
  );
}

const ALL_WEEKS = Array.from({ length: MAX_WEEKS }, (_, i) => [i + 1, i ? `Week ${i + 1}` : 'This week'] as const);

export function WeekPick({ label, value, last, onChange }: { label: string; value: number; last: number; onChange: (n: number) => void }) {
  // Never hide a week they already chose, even if the semester got shorter.
  return <Pick label={label} value={value} onChange={onChange} options={ALL_WEEKS.filter(([w]) => w <= last || w === value)} />;
}
