import { useEffect, useId, useRef, useState } from 'react';
import { symbolOf, useMoney } from '../format';
import type { Details } from '../model/choices';
import { MAX_WEEKS, MIN_WEEKS } from '../model/clean';
import { exampleFor } from '../model/currency';
import type { Saved } from '../saved';
import { useView } from '../scene/Scene';
import { CurrencyOptions } from './CurrencyOptions';
import { Bar, Chips, MoneyBox, Slider, weekName } from './controls';
import { onPaper } from './money';

const SKIES = ['#ff9f7c', '#ffb8cc', '#93d6ff', '#ffe07a', '#c9bcff', '#ffb765'];
const NAMES = ['Money now', 'Spending', 'Weeks left', 'Money coming in', 'School fees', 'Big costs'];
const IDEAS = ['Textbooks', 'Rent', 'Laptop repair', 'Travel home', 'Dues'];

interface Props {
  saved: Saved;
  at: number;
  setAt: (n: number) => void;
  setSaved: (s: Saved) => void;
  onLeave: () => void;
  onDone: () => void;
}

/** Six short questions. The sea answers each one before you press Next. */
export function Questions({ saved, at, setAt, setSaved, onLeave, onDone }: Props) {
  const { code, details: d } = saved, { plan, fees } = d;
  const money = useMoney(), symbol = symbolOf(code);
  const title = useRef<HTMLHeadingElement>(null);
  const change = (part: Partial<Details>) => setSaved({ ...saved, mine: true, details: { ...d, ...part } });
  const set = (part: Partial<Details['plan']>) => change({ plan: { ...plan, ...part } });
  const p = onPaper(d);

  // Before we know weekly spending, the sea just grows with the amount typed.
  const usual = exampleFor(code)?.plan.start ?? plan.start;
  const full = at === 0 ? Math.min(1, plan.start / (usual || 1)) : at <= 2 ? Math.min(1, plan.start / ((plan.weekly || plan.start || 1) * plan.weeks)) : Math.min(1, p.cover / 1.3);
  useView({ sky: SKIES[at]!, level: 0.04 + Math.max(0, full) * (innerWidth < 700 ? 0.16 : 0.3), sun: (at + 1) / 7, mood: at > 0 && full < 0.35 ? 'worried' : 'happy' });

  useEffect(() => {
    // Money questions focus their box. The others start at the title for screen readers.
    if (at === 2 || at === 5) title.current?.focus({ preventScroll: true });
    scrollTo(0, 0);
  }, [at]);

  const paper = p.left >= 0
    ? <>On paper, you would finish with <b>{money(p.left)}</b>.</>
    : <>On paper, you would be <b>{money(-p.left)}</b> short.</>;

  const steps = [
    {
      ask: 'How much money do you have now?',
      body: <>
        <MoneyBox key="start" big quiet autoFocus label="Money you have now" symbol={symbol} value={plan.start} onChange={(start) => set({ start })} />
        <Currency code={code} onChange={(next) => setSaved({ ...saved, code: next })} />
      </>,
      reply: plan.start ? 'Good. That is the sea you start on.' : 'Nothing yet? That is fine. Put 0 and carry on.',
      ok: true,
    },
    {
      ask: 'What do you spend in a week?',
      body: <MoneyBox key="weekly" big quiet autoFocus label="Weekly spending" symbol={symbol} value={plan.weekly}
        onChange={(weekly) => set({ weekly, shock: Math.round(weekly * 0.8) })} />,
      reply: !plan.weekly ? 'Food, transport, data, everything. A rough guess is fine.'
        : p.lasts < 1 ? 'What you have now covers less than 1 week.'
        : <>What you have now covers about <b>{p.lasts} {p.lasts === 1 ? 'week' : 'weeks'}</b>.</>,
      ok: plan.weekly > 0,
    },
    {
      ask: 'How many weeks are left?',
      body: <>
        <p className="huge" aria-hidden="true">{plan.weeks}</p>
        <Slider label="Weeks left in the semester" min={MIN_WEEKS} max={MAX_WEEKS} value={plan.weeks} text={`${plan.weeks} weeks`} onChange={(weeks) => set({ weeks })} />
      </>,
      reply: p.lasts >= plan.weeks ? 'What you have now already covers that. Fees and surprises come next.'
        : <>You have money for {p.lasts} of those {plan.weeks} weeks. So what else comes in?</>,
      ok: true,
    },
    {
      ask: 'What comes in every 4 weeks?',
      body: <>
        <MoneyBox key="allow" big quiet autoFocus label="Allowance or pay every 4 weeks" symbol={symbol} value={plan.allow} onChange={(allow) => set({ allow })} />
        {plan.allow > 0 && <>
          <Chips label="When is the next one?" value={plan.firstAllow ?? 4} options={[1, 2, 3, 4].map((w) => [w, weekName(w)] as const)} onChange={(firstAllow) => set({ firstAllow })} />
          <Chips label="Does it come on time?" value={plan.late} options={[[0.05, 'Nearly always'], [0.3, 'Sometimes late'], [0.6, 'Often late']]} onChange={(late) => set({ late })} />
        </>}
      </>,
      reply: plan.allow ? <>That adds <b>{money(p.income)}</b> by the end.</> : 'Allowance, pay, or both. Leave it empty if nothing comes in.',
      ok: true,
    },
    {
      ask: 'Any school fees to pay?',
      body: <>
        <MoneyBox key="fees" big quiet autoFocus label="School fees to pay" symbol={symbol} value={fees.amount} onChange={(amount) => change({ fees: { ...fees, amount } })} />
        {fees.amount > 0 && <Slider label="When are they due?" min={1} max={plan.weeks} value={Math.min(fees.week, plan.weeks)} text={weekName(Math.min(fees.week, plan.weeks))} onChange={(week) => change({ fees: { ...fees, week } })} />}
      </>,
      reply: fees.amount ? paper : 'Already paid? Leave it empty.',
      ok: true,
    },
    {
      ask: 'Anything else big coming up?',
      body: <Extras d={d} symbol={symbol} set={set} />,
      reply: <>{paper} But real life has late money and surprises.</>,
      ok: true,
    },
  ];
  // Any question already seen can be opened again. The example has answers for all of them.
  const reach = !plan.weekly ? Math.max(at, 1) : Math.min(NAMES.length - 1, Math.max(at, saved.mine ? saved.step ?? 0 : NAMES.length - 1));
  const now = steps[at]!, last = at === steps.length - 1;

  return (
    <main className="step">
      <Bar steps={NAMES} at={at} reach={reach} onStep={setAt} onBack={() => (at ? setAt(at - 1) : onLeave())} />
      <form key={at} className="step-body" noValidate onSubmit={(e) => {
        e.preventDefault();
        if (!now.ok) return;
        if (!last) { setAt(at + 1); return; }
        // Weeks may have been shortened after a date was picked.
        change({ fees: { ...fees, week: Math.min(fees.week, plan.weeks) }, plan: { ...plan, costs: plan.costs.map((c) => ({ ...c, week: Math.min(c.week, plan.weeks) })) } });
        onDone();
      }}>
        <h1 ref={title} tabIndex={-1}>{now.ask}</h1>
        <div className="card">
          {now.body}
          <p className="reply" role="status">{now.reply}</p>
          <button className="primary" disabled={!now.ok}>{last ? 'Set sail' : 'Next'}</button>
        </div>
      </form>
    </main>
  );
}

function Currency({ code, onChange }: { code: string; onChange: (c: string) => void }) {
  const id = useId();
  return (
    <div className="currency">
      <label htmlFor={id}>Currency</label>
      <select id={id} value={code} onChange={(e) => onChange(e.target.value)}><CurrencyOptions /></select>
    </div>
  );
}

function Extras({ d, symbol, set }: { d: Details; symbol: string; set: (p: Partial<Details['plan']>) => void }) {
  const money = useMoney(), { costs, weeks, shockP } = d.plan;
  const [name, setName] = useState<string | null>(null);
  const [amount, setAmount] = useState(0);
  const [week, setWeek] = useState(1);
  const nameId = useId();
  if (name !== null) {
    return (
      <div className="adder">
        <div className="field">
          <label htmlFor={nameId}>What is it?</label>
          <div className="box"><input id={nameId} maxLength={24} autoComplete="off" autoFocus={!name} value={name} onChange={(e) => setName(e.target.value)} /></div>
        </div>
        <MoneyBox label="How much?" symbol={symbol} value={amount} autoFocus={!!name} onChange={setAmount} />
        <Slider label="When?" min={1} max={weeks} value={week} text={weekName(week)} onChange={setWeek} />
        <div className="actions">
          <button type="button" className="second" disabled={!amount} onClick={() => {
            set({ costs: [...costs, { name: name.trim() || 'Other cost', amount, week }] });
            setName(null); setAmount(0); setWeek(1);
          }}>Add it</button>
          <button type="button" className="plain" onClick={() => setName(null)}>Cancel</button>
        </div>
      </div>
    );
  }
  return <>
    {costs.length > 0 && (
      <ul className="list">
        {costs.map((c, i) => (
          <li key={`${i}-${c.name}`}>
            <span><b>{c.name}</b> {money(c.amount)}, {weekName(c.week).toLowerCase()}</span>
            <button type="button" className="plain" aria-label={`Remove ${c.name}`} onClick={() => set({ costs: costs.filter((_, k) => k !== i) })}>Remove</button>
          </li>
        ))}
      </ul>
    )}
    <div className="ideas">
      {IDEAS.filter((x) => !costs.some((c) => c.name === x)).map((x) => <button type="button" key={x} onClick={() => setName(x)}>+ {x}</button>)}
      <button type="button" onClick={() => setName('')}>+ Something else</button>
    </div>
    <Chips label="How often do surprise costs hit you?" value={shockP} options={[[0.1, 'Rarely'], [0.25, 'Sometimes'], [0.5, 'Often']]} onChange={(v) => set({ shockP: v })} />
  </>;
}
