import { useEffect, useMemo, useRef, useState } from 'react';
import { inHundred, roundUp, useMoney } from '../format';
import { feeTotal, loanTotal, MAX_HOURS, NO_MOVES, TARGET, type Details, type FeeOption, type Moves, type Route } from '../model/choices';
import type { Result } from '../worker/sim.worker';
import { useJob } from '../worker/useJob';
import { Tanks } from './Tanks';

interface Props {
  d: Details;
  base: Result;
  onEdit: () => void;
  onReplay: () => void;
}

const same = (a: Moves, b: Moves) => a.cut === b.cut && a.hours === b.hours && a.feeWay === b.feeWay;
const hoursText = (h: number) => `${h} ${h === 1 ? 'hour' : 'hours'} a week`;

export function Results({ d, base, onEdit, onReplay }: Props) {
  const money = useMoney();
  const [moves, setMoves] = useState<Moves>(NO_MOVES);
  const change = (part: Partial<Moves>) => setMoves((m) => ({ ...m, ...part }));
  const { output } = useJob('simulate', useMemo(() => ({ d, m: moves }), [d, moves]));
  const now = output ?? base;

  const before = inHundred(base.risk), out = inHundred(now.risk);
  const touched = moves !== NO_MOVES && (!same(moves, NO_MOVES) || moves.onTime);
  const gap = roundUp(now.gap);
  const headline = now.risk === 0
    ? <>Your money lasts in <strong className="good">every</strong> semester we tried.</>
    : <>Your money runs out in about <strong className={now.risk <= TARGET ? 'good' : 'bad'}>{out} of 100</strong> semesters.</>;

  return (
    <main className="results">
      <header className="bar">
        <p className="brand">Semester Runway</p>
        <button className="quiet" onClick={onReplay}>Play again</button>
        <button className="second" onClick={onEdit}>Edit<span className="wide"> numbers</span></button>
      </header>

      <section className="answer" aria-labelledby="answer">
        <h1 id="answer" className="num" aria-live="polite">{headline}</h1>
        <p className="lead">
          {touched && out !== before
            ? `It was ${before} of 100 before your changes.`
            : now.outWeek
              ? `When it happens, it is usually around week ${now.outWeek} of ${now.plan.weeks}.`
              : `We tried 1,000 versions of your ${now.plan.weeks} weeks.`}
        </p>
        <Tanks hundred={now.hundred} weeks={now.plan.weeks} label={`100 possible semesters. ${100 - out} last to the end and ${out} run out.`} />
        {now.notes.map((n) => <p key={n} className="small">{n}</p>)}
        {touched && <button className="quiet" onClick={() => setMoves(NO_MOVES)}>Undo all changes</button>}
      </section>

      <div className="choices">
        <Finder d={d} moves={moves} baseRisk={base.risk} onUse={setMoves} />
        {d.fees.amount > 0 && <Fees d={d} moves={moves} onUse={change} />}

        <section aria-labelledby="tweak">
          <h2 id="tweak">Try it yourself</h2>
          <Slider label="Spend less" value={moves.cut} max={40} step={5} disabled={!d.plan.weekly}
            text={moves.cut ? `${moves.cut}%, ${money((d.plan.weekly * moves.cut) / 100)} a week` : 'No change'} onChange={(cut) => change({ cut })} />
          <Slider label="Work" value={moves.hours} max={MAX_HOURS} step={1} disabled={!d.pay}
            text={moves.hours ? `${hoursText(moves.hours)}, ${money(moves.hours * d.pay)}` : 'No hours'} onChange={(hours) => change({ hours })} />
          {d.plan.allow > 0 && (
            <label className="switch">
              <span>Allowance always comes on time</span>
              <input type="checkbox" role="switch" checked={moves.onTime} onChange={(e) => change({ onTime: e.target.checked })} />
            </label>
          )}
          <p className="gap">
            {gap > 0
              ? <>Having <strong className="num">{money(gap)}</strong> more today would also bring this to about 10 of 100.</>
              : 'At 10 of 100 or lower, you have a good cushion.'}
          </p>
        </section>
        <p className="small">These are estimates from the numbers you typed, not financial advice. You can check what we assume under Edit numbers.</p>
      </div>

      {/* On phones the answer scrolls away, so it follows along here. */}
      <p className="follow num" aria-hidden="true">
        <b>{out} of 100</b> run out{touched && out !== before ? `, was ${before}` : ''}
        <i style={{ '--out': out / 100 } as React.CSSProperties} />
      </p>
    </main>
  );
}

function Finder({ d, moves, baseRisk, onUse }: { d: Details; moves: Moves; baseRisk: number; onUse: (m: Moves) => void }) {
  const money = useMoney();
  const [asked, setAsked] = useState(false);
  const { output: found, fresh } = useJob('find', useMemo(() => (asked ? { d, onTime: moves.onTime } : null), [asked, d, moves.onTime]));
  const list = useRef<HTMLDivElement>(null);
  const first = !!found;
  useEffect(() => { if (first) list.current?.focus({ preventScroll: true }); }, [first]);

  const steps = (r: Moves): string[] => [
    ...(r.hours ? [`Work ${hoursText(r.hours)}`] : []),
    ...(r.cut ? [`Spend ${money((d.plan.weekly * r.cut) / 100)} less a week`] : []),
    ...(r.feeWay === 'parts' ? ['Pay fees in 3 parts'] : []),
    ...(r.feeWay === 'loan' ? [`Borrow the fees and repay ${money(feeTotal(d, 'loan'))}`] : []),
  ];
  const routes: [string, Route][] = [];
  if (found) {
    const add = (name: string, r: Route | null) => { if (r && !routes.some(([, x]) => same(x, r))) routes.push([name, r]); };
    add('Easiest', found.easiest);
    add('Without working', found.noWork);
    add('Without spending less', found.noCuts);
    if (!found.easiest) add('Safest we found', found.safest);
  }

  return (
    <section className="finder" aria-labelledby="finder">
      <h2 id="finder">Find my best plan</h2>
      {baseRisk <= TARGET && !asked ? (
        <p>You are already at 10 of 100 or lower. You can still see what else would work.</p>
      ) : !asked && (
        <p>We test every mix of spending less, working and ways to pay fees. You get the easiest one that keeps you safe.</p>
      )}
      {!asked && <button className="primary" onClick={() => setAsked(true)}>Find my best plan</button>}
      {asked && !found && <p role="status">Testing plans…</p>}
      {found && (
        <div ref={list} tabIndex={-1} aria-busy={!fresh}>
          <p>
            {found.easiest
              ? `We tested ${found.tried} plans on 1,000 semesters each. These bring you to 10 of 100 or lower.`
              : `We tested ${found.tried} plans and none gets you to 10 of 100. This one comes closest. You may need more money in, or a lower fee.`}
          </p>
          <ul className="routes">
            {routes.map(([name, r]) => {
              const on = same(moves, r), what = steps(r);
              return (
                <li key={name}>
                  <button aria-pressed={on} onClick={() => onUse(on ? { ...NO_MOVES, onTime: moves.onTime } : { cut: r.cut, hours: r.hours, feeWay: r.feeWay, onTime: moves.onTime })}>
                    <span className="route-name">{name}</span>
                    <span className="route-steps">{what.length ? what.map((s) => <span key={s}>{s}</span>) : 'Change nothing'}</span>
                    <span className="route-risk num">{inHundred(r.risk)}<small> of 100</small></span>
                    <span className="route-use">{on ? 'Using this plan' : 'Use this plan'}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function Fees({ d, moves, onUse }: { d: Details; moves: Moves; onUse: (m: Partial<Moves>) => void }) {
  const money = useMoney();
  // Compare on the same spending and allowance choices, but let each row decide its own hours.
  const { output } = useJob('fees', useMemo(
    () => ({ d, m: { ...NO_MOVES, cut: moves.cut, onTime: moves.onTime } }), [d, moves.cut, moves.onTime]));
  if (!output) return null;
  const loan = loanTotal(d);
  const name = { once: 'All at once', parts: 'In 3 parts', loan: 'Borrow', work: 'Work' };
  const note = (o: FeeOption) =>
    o.way === 'once' ? 'Nothing extra to pay'
    : o.way === 'parts' ? (d.partsCharge ? `${money(o.total - d.fees.amount)} extra charge` : 'Ask your school if they allow it')
    : o.way === 'loan' ? `${money(o.total - d.fees.amount)} interest, still owed after ${loan.months} ${loan.months === 1 ? 'month' : 'months'}`
    : !d.pay ? 'Add your hourly pay to see this'
    : o.hours ? `${hoursText(o.hours)} is enough`
    : `Even ${hoursText(MAX_HOURS)} is not enough`;
  const usable = output.filter((o) => o.way !== 'work' || o.hours);
  const lowest = usable.reduce((a, b) => (b.risk < a.risk ? b : a));
  // Of the ways that cost least, name the safest one.
  const least = Math.min(...usable.map((o) => o.total));
  const cheapest = usable.filter((o) => o.total === least).reduce((a, b) => (b.risk < a.risk ? b : a));
  const isOn = (o: FeeOption) => (o.way === 'work' ? moves.feeWay === 'once' && moves.hours > 0 && moves.hours === o.hours : moves.feeWay === o.way && moves.hours === 0);

  return (
    <section className="fees" aria-labelledby="fees">
      <h2 id="fees">Ways to pay your {money(d.fees.amount)} fees</h2>
      <p>
        {lowest.way === cheapest.way
          ? <><b>{name[lowest.way]}</b> is both the safest and the cheapest.</>
          : <><b>{name[lowest.way]}</b> is the safest this semester. <b>{name[cheapest.way]}</b> costs least, so it may still be the better choice.</>}
      </p>
      <ul>
        {output.map((o) => (
          <li key={o.way}>
            <button aria-pressed={isOn(o)} disabled={o.way === 'work' && !o.hours}
              onClick={() => onUse(o.way === 'work' ? { feeWay: 'once', hours: o.hours! } : { feeWay: o.way, hours: 0 })}>
              <span className="way">{name[o.way]}</span>
              <span className="way-note">{note(o)}</span>
              <span className="way-total num">{money(o.total)}</span>
              <span className="way-risk num">{inHundred(o.risk)} of 100 run out</span>
              <span className="meter" aria-hidden="true"><i style={{ width: `${inHundred(o.risk)}%` }} /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Slider({ label, value, max, step, text, disabled, onChange }: { label: string; value: number; max: number; step: number; text: string; disabled: boolean; onChange: (n: number) => void }) {
  const id = label.toLowerCase().replace(/\W/g, '-');
  return (
    <div className="control">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id} className="num">{text}</output>
      <input id={id} type="range" min={0} max={max} step={step} value={value} disabled={disabled} aria-valuetext={text}
        style={{ '--at': value / max } as React.CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}
