import { useId, useLayoutEffect, useRef, useState } from 'react';
import { SoundButton } from '../scene/SoundButton';
import { HomeButton } from './HomeButton';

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

interface BarProps {
  onBack?: () => void;
  /** Names of the steps, the one we are on, and the furthest one that can be opened. All count from 0. */
  steps?: readonly string[];
  at?: number;
  reach?: number;
  onStep?: (n: number) => void;
}

/** The top of every screen: back, home, the steps so far, and sound. */
export function Bar({ onBack, steps, at = 0, reach = at, onStep }: BarProps) {
  return (
    <header className="bar">
      {onBack && (
        <button type="button" className="go-back" onClick={onBack} aria-label="Back" title="Back">
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M12.500 3.500 6 10l6.500 6.500" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
      <HomeButton />
      {steps && (
        <nav className="progress" aria-label="Steps">
          {steps.map((name, i) => (
            <button key={name} type="button" title={name} aria-label={`Step ${i + 1} of ${steps.length}: ${name}`} aria-current={i === at ? 'step' : undefined}
              className={i === at ? 'now' : i < at ? 'done' : i <= reach ? 'open' : ''} disabled={i > reach} onClick={() => { if (i !== at) onStep?.(i); }}><i /></button>
          ))}
        </nav>
      )}
      <div className="bar-end"><SoundButton /></div>
    </header>
  );
}
