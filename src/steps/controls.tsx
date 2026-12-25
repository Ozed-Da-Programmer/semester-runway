import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { SoundButton } from '../scene/SoundButton';

interface MoneyProps {
  symbol: string;
  value: number;
  onChange: (n: number) => void;
  label: string;
  /** Hide the label when the page title already asks the question. */
  quiet?: boolean;
  big?: boolean;
  autoFocus?: boolean;
}

/** Money box that adds commas as you type and keeps the cursor where it was. */
export function MoneyBox({ symbol, value, onChange, label, quiet, big, autoFocus }: MoneyProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const digitsBefore = useRef<number | null>(null);
  const text = value ? value.toLocaleString('en') : '';
  useLayoutEffect(() => {
    if (digitsBefore.current === null || !input.current) return;
    let at = 0;
    for (let seen = 0; at < text.length && seen < digitsBefore.current; at++) if (/\d/.test(text[at]!)) seen++;
    input.current.setSelectionRange(at, at);
    digitsBefore.current = null;
  });
  return (
    <div className="field">
      <label htmlFor={id} className={quiet ? 'hidden' : ''}>{label}</label>
      <div className={big ? 'box big' : 'box'}>
        <span aria-hidden="true">{symbol}</span>
        <input
          ref={input} id={id} inputMode="numeric" autoComplete="off" placeholder="0" value={text} autoFocus={autoFocus}
          style={big ? { fontSize: `min(1em, ${15 / Math.max(9, text.length)}em)` } : undefined}
          onChange={(e) => {
            const typed = e.target.value.slice(0, e.target.selectionStart ?? undefined);
            digitsBefore.current = typed.replace(/\D/g, '').length;
            onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 12)));
          }}
        />
      </div>
    </div>
  );
}

export function PercentBox({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="box">
        <input id={id} inputMode="decimal" autoComplete="off" maxLength={5} value={draft ?? String(value)} onBlur={() => setDraft(null)}
          onChange={(e) => { const t = e.target.value.replace(/[^\d.]/g, ''); setDraft(t); onChange(Math.min(100, Number(t) || 0)); }} />
        <span aria-hidden="true">%</span>
      </div>
    </div>
  );
}

interface ChipsProps<T> {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}

export function Chips<T extends string | number>({ label, value, options, onChange }: ChipsProps<T>) {
  const name = useId();
  return (
    <fieldset className="chips">
      <legend>{label}</legend>
      <div>
        {options.map(([v, text]) => (
          <label key={v}><input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} /><span>{text}</span></label>
        ))}
      </div>
    </fieldset>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  text: string;
  disabled?: boolean;
  onChange: (n: number) => void;
}

export function Slider({ label, value, min = 0, max, step = 1, text, disabled, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{text}</output>
      <input id={id} type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-valuetext={text}
        style={{ '--at': (value - min) / Math.max(1, max - min) } as React.CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export const weekName = (w: number) => (w === 1 ? 'This week' : `Week ${w}`);

/** The frame every step shares: where you are, a way back, and one thing to do next. */
export function Bar({ at, of, onBack, children }: { at?: number; of?: number; onBack?: () => void; children?: ReactNode }) {
  return (
    <header className="bar">
      {onBack ? (
        <button type="button" className="go-back" onClick={onBack} aria-label="Back">
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M12.500 3.500 6 10l6.500 6.500" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      ) : <p className="brand">Semester Runway</p>}
      {at !== undefined && of !== undefined && (
        <div className="progress" role="progressbar" aria-label="Steps" aria-valuemin={1} aria-valuemax={of} aria-valuenow={at} aria-valuetext={`Step ${at} of ${of}`}>
          {Array.from({ length: of }, (_, i) => <i key={i} className={i < at ? 'done' : ''} />)}
        </div>
      )}
      <div className="bar-end">{children}<SoundButton /></div>
    </header>
  );
}
