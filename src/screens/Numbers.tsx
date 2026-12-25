import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { moneyIn, symbolOf } from '../format';
import type { Details } from '../model/choices';
import { MAX_WEEKS, MIN_WEEKS } from '../model/clean';
import { currencies, exampleFor, SCALE } from '../model/currency';
import type { Cost } from '../model/model';
import { fresh, type Saved } from '../saved';
import { useWater } from '../water';
import { MoneyField, PercentField, Pick, WeekPick } from './Fields';

interface Props {
  saved: Saved;
  setSaved: (s: Saved) => void;
  onGo: () => void;
}

/** The first useful fact, before any simulation: how long today's money would last alone. */
function runway(d: Details): { level: number; words: string } {
  const { start, weekly, weeks } = d.plan;
  if (weekly <= 0) return { level: start > 0 ? 0.9 : 0.06, words: 'Tell us what you spend in a week.' };
  const lasts = Math.floor(start / weekly);
  if (lasts < 1) return { level: 0.06, words: 'What you have now covers less than 1 week of spending.' };
  if (lasts >= weeks) return { level: 0.9, words: `What you have now covers all ${weeks} weeks of spending, before fees and surprises.` };
  return { level: Math.max(0.06, (lasts / weeks) * 0.9), words: `What you have now covers about ${lasts} of your ${weeks} weeks.` };
}

export function Numbers({ saved, setSaved, onGo }: Props) {
  const { code, details: d, mine } = saved;
  const { plan } = d;
  const symbol = symbolOf(code), money = moneyIn(code);
  const all = useMemo(currencies, []);
  const [weeks, setWeeks] = useState(String(plan.weeks));
  const n = Number(weeks), weeksOk = Number.isInteger(n) && n >= MIN_WEEKS && n <= MAX_WEEKS;
  const weeksId = useId(), curId = useId();

  const change = (part: Partial<Details>) => setSaved({ code, mine: true, details: { ...d, ...part } });
  const set = (part: Partial<Details['plan']>) => change({ plan: { ...plan, ...part } });
  const setCurrency = (next: string) =>
    // Swap the example for one that makes sense in the new currency. Never touch their own numbers.
    setSaved({ code: next, mine, details: mine ? d : exampleFor(next) ?? d });

  const panel = useRef<HTMLElement>(null);
  const { level, words } = runway(d);
  const water = useWater(panel, level);
  const before = useRef(level);
  useEffect(() => {
    water.setLevel(level);
    if (level !== before.current) water.splash(0.5, level > before.current ? -1.1 : 1.1);
    before.current = level;
  }, [level, water]);

  const intro = (
    <div className="intro-words">
      <p className="brand">Semester Runway</p>
      <p className="title">Will your money last the semester?</p>
      <p className="runway"><span className="num">{money(plan.start)}</span> {words}</p>
    </div>
  );

  return (
    <main className="start">
      <section className="intro" ref={panel}>
        <h1 className="hidden">Semester Runway: will your money last the semester?</h1>
        <div className="layer back" data-water="back" />
        <div className="layer dry">{intro}</div>
        <div className="layer wet" data-water="front" aria-hidden="true">{intro}</div>
      </section>

      <form noValidate onSubmit={(e) => { e.preventDefault(); if (weeksOk) onGo(); }}>
        <div className="form-top">
          <p>{mine ? 'Your numbers, saved on this device.' : 'Example numbers. Change them to yours.'}</p>
          {mine && (
            <button type="button" className="quiet" onClick={() => { const f = fresh(); setWeeks(String(f.details.plan.weeks)); setSaved(f); }}>
              Delete my numbers
            </button>
          )}
        </div>
        <div className="grid">
          <div className="field">
            <label htmlFor={curId}>Currency</label>
            <select id={curId} className="box" value={code} onChange={(e) => setCurrency(e.target.value)}>
              <optgroup label="Common">{all.filter((c) => c.code in SCALE).map((c) => <option key={c.code} value={c.code}>{c.code}, {c.name}</option>)}</optgroup>
              <optgroup label="All others">{all.filter((c) => !(c.code in SCALE)).map((c) => <option key={c.code} value={c.code}>{c.code}, {c.name}</option>)}</optgroup>
            </select>
          </div>
          <div className="field">
            <label htmlFor={weeksId}>Weeks left</label>
            <div className="box">
              <input
                id={weeksId} inputMode="numeric" autoComplete="off" maxLength={3} value={weeks} aria-invalid={!weeksOk}
                aria-describedby={`${weeksId}-e`} onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  setWeeks(e.target.value);
                  const w = Number(e.target.value);
                  if (Number.isInteger(w) && w >= MIN_WEEKS && w <= MAX_WEEKS) set({ weeks: w });
                }}
              />
            </div>
            <p id={`${weeksId}-e`} className="error" role="status">{weeksOk ? '' : `Use ${MIN_WEEKS} to ${MAX_WEEKS} weeks.`}</p>
          </div>
          <MoneyField label="Money you have now" symbol={symbol} value={plan.start} onChange={(start) => set({ start })} />
          <MoneyField label="Weekly spending" symbol={symbol} value={plan.weekly} onChange={(weekly) => set({ weekly })} />
          <MoneyField label="Allowance every 4 weeks" symbol={symbol} value={plan.allow} onChange={(allow) => set({ allow })} />
          <WeekPick label="Next one is due" value={plan.firstAllow ?? 4} last={4} onChange={(firstAllow) => set({ firstAllow })} />
          <MoneyField label="School fees to pay" symbol={symbol} value={d.fees.amount} onChange={(amount) => change({ fees: { ...d.fees, amount } })} />
          <WeekPick label="Fees are due" value={d.fees.week} last={plan.weeks} onChange={(week) => change({ fees: { ...d.fees, week } })} />
        </div>

        <Costs costs={plan.costs} last={plan.weeks} symbol={symbol} money={money} onChange={(costs) => set({ costs })} />

        <details>
          <summary>What we assume</summary>
          <div className="grid">
            <Pick label="Is your allowance on time?" value={plan.late} onChange={(late) => set({ late })}
              options={[[0.05, 'Nearly always'], [0.3, 'Sometimes late'], [0.6, 'Often late']]} />
            <Pick label="Is your spending steady?" value={plan.cv} onChange={(cv) => set({ cv })}
              options={[[0.1, 'About the same'], [0.25, 'Up and down'], [0.45, 'Hard to predict']]} />
            <Pick label="Surprise costs each month" value={plan.shockP} onChange={(shockP) => set({ shockP })}
              options={[[0.1, '1 in 10 chance'], [0.25, '1 in 4 chance'], [0.5, '1 in 2 chance']]} />
            <MoneyField label="Size of a usual surprise" symbol={symbol} value={plan.shock} onChange={(shock) => set({ shock })} />
            <MoneyField label="Pay for 1 hour of work" symbol={symbol} value={d.pay} onChange={(pay) => change({ pay })} />
            <PercentField label="Loan interest each month" value={d.loanRate} onChange={(loanRate) => change({ loanRate })} />
            <PercentField label="Extra charge to pay fees in parts" value={d.partsCharge} onChange={(partsCharge) => change({ partsCharge })} />
          </div>
        </details>

        <button className="primary" disabled={!weeksOk}>Play my semester</button>
        <p className="small">No sign-up. Your numbers never leave this device.</p>
      </form>
    </main>
  );
}

function Costs({ costs, last, symbol, money, onChange }: { costs: Cost[]; last: number; symbol: string; money: (n: number) => string; onChange: (c: Cost[]) => void }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(0);
  const [week, setWeek] = useState(1);
  const nameId = useId();
  const add = (e?: FormEvent) => {
    e?.preventDefault();
    if (!amount) return;
    onChange([...costs, { name: name.trim() || 'Other cost', amount, week }]);
    setAdding(false); setName(''); setAmount(0); setWeek(1);
  };
  return (
    <section className="costs" aria-label="Other big costs">
      <ul>
        {costs.map((c, i) => (
          <li key={`${i}-${c.name}`}>
            <span>{c.name}</span>
            <span className="num">{money(c.amount)}, {c.week === 1 ? 'this week' : `week ${c.week}`}</span>
            <button type="button" className="quiet" aria-label={`Remove ${c.name}`} onClick={() => onChange(costs.filter((_, k) => k !== i))}>Remove</button>
          </li>
        ))}
      </ul>
      {adding ? (
        <div className="adder">
          <div className="field">
            <label htmlFor={nameId}>What is it?</label>
            <div className="box"><input id={nameId} autoFocus autoComplete="off" maxLength={30} placeholder="Laptop repair" value={name} onChange={(e) => setName(e.target.value)} /></div>
          </div>
          <MoneyField label="How much?" symbol={symbol} value={amount} onChange={setAmount} />
          <WeekPick label="When?" value={week} last={last} onChange={setWeek} />
          <div className="actions">
            <button type="button" className="second" disabled={!amount} onClick={() => add()}>Add cost</button>
            <button type="button" className="quiet" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" className="quiet" onClick={() => setAdding(true)}>Add another big cost</button>
      )}
    </section>
  );
}
