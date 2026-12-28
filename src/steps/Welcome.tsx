import { useMemo, useRef } from 'react';
import { coinOf } from '../format';
import { guessCurrency, POPULAR, SCALE } from '../model/currency';
import type { Sailor } from '../scene/sailor';
import { SailorPicker } from '../scene/SailorPicker';
import { SoundButton } from '../scene/SoundButton';
import { useStage, useView, type View } from '../scene/Scene';
import { CurrencyOptions } from './CurrencyOptions';

interface Props {
  sailor: Sailor;
  onSailor: (s: Sailor) => void;
  code: string;
  onCurrency: (code: string) => void;
  /** True when a plan is being followed. */
  following: boolean;
  onFollow: () => void;
  mine: boolean;
  /** All the questions are answered, so there is a result to go back to. */
  finished: boolean;
  onResults: () => void;
  onEdit: () => void;
  onStart: () => void;
  onContinue: () => void;
  onExample: () => void;
}
const VIEW: View = { sky: '#ffcb45', level: 0.24, sun: 0.5, mood: 'happy' };

export function Welcome({ sailor, onSailor, code, onCurrency, following, onFollow, finished, onResults, onEdit, mine, onStart, onContinue, onExample }: Props) {
  // On a phone the words need more room, so the sea starts lower.
  const view = useMemo(() => ({ ...VIEW, level: innerHeight < 500 ? 0.07 : innerWidth < 700 ? 0.15 : VIEW.level }), []);
  useView(view);
  const { show } = useStage();
  const picks = useRef(0);
  const names = useMemo(() => new Intl.DisplayNames(['en'], { type: 'currency' }), []);
  const coins = useMemo(() => [...new Set([guessCurrency(), ...POPULAR])].slice(0, 9), []);

  const pick = (next: string) => {
    onCurrency(next);
    picks.current += 1;
    show({ ...view, weather: { kind: 'coins', id: picks.current } });
  };

  return (
    <main className="step welcome">
      <header className="bar"><p className="brand">Semester Runway</p><div className="bar-end"><SailorPicker symbol={coinOf(code)} sailor={sailor} onChange={onSailor} /><SoundButton /></div></header>
      <div className="step-body">
        <h1>Will your money last the semester?</h1>
        <p className="say">You are the one in the boat. The sea is your money. Let's see if you stay afloat.</p>
        <fieldset className="coins">
          <legend>Pick your currency</legend>
          <div>
            {coins.map((c) => (
              <label key={c}>
                <input type="radio" name="currency" checked={c === code} onChange={() => pick(c)} aria-label={names.of(c)} />
                <span aria-hidden="true" data-long={coinOf(c).length > 2 || undefined}>{coinOf(c)}</span>
              </label>
            ))}
            <select aria-label="More currencies" className={coins.includes(code) ? '' : 'on'} value={coins.includes(code) ? '' : code} onChange={(e) => pick(e.target.value)}>
              <option value="" disabled hidden>More</option>
              <CurrencyOptions />
            </select>
          </div>
          <p>{names.of(code)}</p>
        </fieldset>
        <div className="actions">
          {following
            ? <><button className="primary" onClick={onFollow}>Open my plan</button>
                {finished ? <><button className="light" onClick={onResults}>See my results</button><button className="plain" onClick={onEdit}>Edit my numbers</button></>
                  : mine ? <button className="light" onClick={onContinue}>Continue with my numbers</button> : <button className="light" onClick={onStart}>Start my semester</button>}</>
            : finished
            ? <><button className="primary" onClick={onResults}>See my results</button><button className="light" onClick={onEdit}>Edit my numbers</button><button className="plain" onClick={onStart}>Start over</button></>
            : mine
            ? <><button className="primary" onClick={onContinue}>Continue with my numbers</button><button className="light" onClick={onStart}>Start over</button></>
            : <><button className="primary" onClick={onStart}>Start my semester</button><button className="light" onClick={onExample}>Watch an example{code in SCALE ? '' : ' in US dollars'}</button></>}
        </div>
      </div>
      <p className="promise">No sign-up. Your numbers never leave this device.</p>
    </main>
  );
}
