import { useEffect, useMemo, useRef, useState } from 'react';
import { inHundred, roundUp, symbolOf, useMoney } from '../format';
import { feeTotal, loanTotal, MAX_HOURS, NO_MOVES, TARGET, type Details, type FeeOption, type Moves, type Route } from '../model/choices';
import type { Saved } from '../saved';
import { useView } from '../scene/Scene';
import { Bar, MoneyBox, PercentBox, Slider } from '../steps/controls';
import type { Result } from '../worker/sim.worker';
import { useJob } from '../worker/useJob';
import { Fleet } from './Fleet';
import { Share } from './Share';

interface Props {
  saved: Saved;
  base: Result;
  moves: Moves;
  setMoves: (m: Moves) => void;
  at: number;
  setAt: (n: number) => void;
  setDetails: (d: Partial<Details>) => void;
  /** Back from the first page. */
  onBack: () => void;
  onEdit: () => void;
  onReplay: () => void;
  /** Sail the same semester with the plan. Missing when motion is turned off. */
  onSailPlan?: () => void;
  onFollow: (plan: Result['plan'], steps: string[]) => void;
}
type Page = 'answer' | 'plan' | 'fees' | 'final';
const NAMES: Record<Page, string> = { answer: 'Your answer', plan: 'Best plan', fees: 'Paying fees', final: 'Your plan' };

const same = (a: Moves, b: Moves) => a.cut === b.cut && a.hours === b.hours && a.feeWay === b.feeWay;
const hoursText = (h: number) => `${h} ${h === 1 ? 'hour' : 'hours'} a week`;

/** What a set of choices asks the student to do, in plain words. */
function useSteps(d: Details) {
  const money = useMoney();
  return (m: Moves): string[] => [
    ...(m.hours ? [`Work ${hoursText(m.hours)}`] : []),
    ...(m.cut ? [`Spend ${money((d.plan.weekly * m.cut) / 100)} less a week`] : []),
    ...(m.feeWay === 'parts' ? ['Pay fees in 3 parts'] : []),
    ...(m.feeWay === 'loan' ? [`Borrow the fees and repay ${money(feeTotal(d, 'loan'))}`] : []),
    ...(m.onTime ? ['Get your allowance on time'] : []),
  ];
}

/** The answer, then one decision at a time. The sea shows how safe you are. */
export function Results({ saved, base, moves, setMoves, at, setAt, setDetails, onBack, onEdit, onReplay, onSailPlan, onFollow }: Props) {
  const d = saved.details;
  const change = (part: Partial<Moves>) => setMoves({ ...moves, ...part });
  const changed = !same(moves, NO_MOVES) || moves.onTime;
  const { output, fresh } = useJob('simulate', useMemo(() => ({ d, m: moves }), [d, moves]));
  const now = output ?? base;
  const pages: Page[] = d.fees.amount > 0 ? ['answer', 'plan', 'fees', 'final'] : ['answer', 'plan', 'final'];
  const page = pages[at] ?? 'answer', last = at === pages.length - 1;

  const seen = page === 'answer' ? base : now, risk = seen.risk;
  useView({
    sky: risk <= TARGET ? '#8ad2ff' : risk < 0.5 ? '#ffc27a' : '#ff9f7c',
    level: 0.05 + (1 - risk) * 0.27, sun: risk <= TARGET ? 0.75 : 0.9,
    near: risk <= TARGET ? 1 : 0.6 * (1 - risk),
    mood: risk <= TARGET ? 'proud' : risk < 0.9 ? 'worried' : 'stuck',
  });
  const steps = useSteps(d);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus({ preventScroll: true }); scrollTo(0, 0); }, [page]);

  const before = inHundred(base.risk), out = inHundred(now.risk);
  const nextLabel = { answer: 'How do I stay afloat?', plan: d.fees.amount > 0 ? 'Compare ways to pay fees' : 'See my plan', fees: 'See my plan', final: '' }[page];
  const heading = {
    answer: before === 0
      ? <>Your money lasts in <em className="good">every</em> semester we tried.</>
      : <>Your money runs out in about <em className={base.risk <= TARGET ? 'good' : 'bad'}>{before} of 100</em> semesters.</>,
    plan: base.risk <= TARGET ? 'You are safe already. Want more room?' : 'Here is the easiest way to stay afloat',
    fees: 'How will you pay your fees?',
    final: out === before && same(moves, NO_MOVES) && !moves.onTime ? 'Now try your own plan' : <>Your plan moves you from {before} to <em className={now.risk <= TARGET ? 'good' : 'bad'}>{out} of 100</em></>,
  }[page];

  return (
    <main className="step results">
      <Bar steps={pages.map((p) => NAMES[p])} at={at} reach={pages.length - 1} onStep={setAt} onBack={() => (at ? setAt(at - 1) : onBack())} />
      <div key={page} className="step-body">
        <h1 id="answer" ref={title} tabIndex={-1} className={page === 'answer' ? 'big-answer' : ''}>{heading}</h1>
        <div className="card">
          {page === 'answer' && <>
            <p className="lead">{base.outWeek
              ? <>Here are 100 ways it could go. When the money runs out, it is usually around <b>week {base.outWeek}</b>.</>
              : <>Here are 100 ways your {base.plan.weeks} weeks could go.</>}</p>
            <Fleet hundred={base.hundred} weeks={base.plan.weeks} label={`100 possible semesters. ${100 - before} last to the end and ${before} run out.`} />
            {base.notes.map((n) => <p key={n} className="small">{n}</p>)}
          </>}
          {page === 'plan' && <Plans d={d} moves={moves} onUse={setMoves} />}
          {page === 'fees' && <Fees saved={saved} moves={moves} onUse={change} setDetails={setDetails} />}
          {page === 'final' && <Final saved={saved} now={now} before={before} moves={moves} change={change} reset={() => setMoves(NO_MOVES)} setDetails={setDetails} />}
          {!last && <button className="primary" onClick={() => setAt(at + 1)}>{nextLabel}</button>}
          {page === 'answer' && <div className="links">
            <Share className="plain" before={before} out={before} risk={base.risk} moves={NO_MOVES} />
            <button className="plain" onClick={onReplay}>Play again</button>
          </div>}
          {last && changed && onSailPlan && <button className="primary" onClick={onSailPlan}>Sail again with my plan</button>}
          {last && <button className={changed && onSailPlan ? 'second wide' : 'primary'} disabled={!fresh} onClick={() => onFollow(now.plan, steps({ ...moves, cut: 0 }))}>Follow this plan every week</button>}
          {last && <div className="links">
            <Share className="plain" before={before} out={out} risk={now.risk} moves={moves} />
            {moves.feeWay === 'parts' && <AskSchool d={d} />}
            <button className="plain" onClick={onEdit}>Edit my numbers</button>
          </div>}
        </div>
        {last && <p className="small on-scene">These are estimates from the numbers you typed, not financial advice.</p>}
      </div>
    </main>
  );
}

function Plans({ d, moves, onUse }: { d: Details; moves: Moves; onUse: (m: Moves) => void }) {
  const steps = useSteps(d);
  const { output: found, fresh } = useJob('find', useMemo(() => ({ d, onTime: moves.onTime }), [d, moves.onTime]));
  if (!found) return <p role="status">Testing plans…</p>;

  const routes: [string, Route][] = [];
  const add = (name: string, r: Route | null) => { if (r && !routes.some(([, x]) => same(x, r))) routes.push([name, r]); };
  add('Easiest', found.easiest);
  add('Without working', found.noWork);
  add('Without spending less', found.noCuts);
  if (!found.easiest) add('Safest we found', found.safest);

  return <>
    <p className="lead">
      {found.easiest
        ? `We tested ${found.tried} plans on 1,000 semesters each. These bring you to 10 of 100 or lower.`
        : `We tested ${found.tried} plans and none gets you to 10 of 100. This one comes closest. You may need more money in, or a lower fee.`}
    </p>
    <ul className="options" aria-busy={!fresh}>
      {routes.map(([name, r]) => {
        const on = same(moves, r), what = steps(r);
        return (
          <li key={name}>
            <button aria-pressed={on} onClick={() => onUse(on ? { ...NO_MOVES, onTime: moves.onTime } : { cut: r.cut, hours: r.hours, feeWay: r.feeWay, onTime: moves.onTime })}>
              <span className="what"><small>{name}</small>{what.length ? what.map((s) => <b key={s}>{s}</b>) : <b>Change nothing</b>}</span>
              <span className="odds"><b>{inHundred(r.risk)}</b> of 100 run out</span>
              <span className="use">{on ? 'Using this plan' : 'Use this plan'}</span>
            </button>
          </li>
        );
      })}
    </ul>
  </>;
}

function Fees({ saved, moves, onUse, setDetails }: { saved: Saved; moves: Moves; onUse: (m: Partial<Moves>) => void; setDetails: Props['setDetails'] }) {
  const money = useMoney(), d = saved.details;
  // Compare on the same spending and allowance choices, but let each row decide its own hours.
  const { output } = useJob('fees', useMemo(
    () => ({ d, m: { ...NO_MOVES, cut: moves.cut, onTime: moves.onTime } }), [d, moves.cut, moves.onTime]));
  if (!output) return <p role="status">Comparing…</p>;
  const loan = loanTotal(d);
  const name = { once: 'All at once', parts: 'In 3 parts', loan: 'Borrow', work: 'Work' };
  const note = (o: FeeOption) =>
    o.way === 'once' ? 'Nothing extra to pay'
    : o.way === 'parts' ? (d.partsCharge ? `${money(o.total - d.fees.amount)} extra charge` : 'Ask your school if they allow it')
    : o.way === 'loan' ? `${money(o.total - d.fees.amount)} interest, still owed after ${loan.months} ${loan.months === 1 ? 'month' : 'months'}`
    : !d.pay ? 'Add your hourly pay below'
    : o.hours ? `${hoursText(o.hours)} is enough`
    : `Even ${hoursText(MAX_HOURS)} is not enough`;
  const usable = output.filter((o) => o.way !== 'work' || o.hours);
  const lowest = usable.reduce((a, b) => (b.risk < a.risk ? b : a));
  // Of the ways that cost least, name the safest one.
  const least = Math.min(...usable.map((o) => o.total));
  const cheapest = usable.filter((o) => o.total === least).reduce((a, b) => (b.risk < a.risk ? b : a));
  const isOn = (o: FeeOption) => (o.way === 'work' ? moves.feeWay === 'once' && moves.hours > 0 && moves.hours === o.hours : moves.feeWay === o.way && moves.hours === 0);

  return <>
    <p className="lead">
      {lowest.way === cheapest.way
        ? <><b>{name[lowest.way]}</b> is both the safest and the cheapest.</>
        : <><b>{name[lowest.way]}</b> is the safest this semester. <b>{name[cheapest.way]}</b> costs least, so it may still be the better choice.</>}
    </p>
    <ul className="options fees">
      {output.map((o) => (
        <li key={o.way}>
          <button aria-pressed={isOn(o)} disabled={o.way === 'work' && !o.hours}
            onClick={() => onUse(o.way === 'work' ? { feeWay: 'once', hours: o.hours! } : { feeWay: o.way, hours: 0 })}>
            <span className="what"><b>{name[o.way]}, {money(o.total)}</b><small>{note(o)}</small></span>
            <span className="odds"><b>{inHundred(o.risk)}</b> of 100 run out</span>
          </button>
        </li>
      ))}
    </ul>
    <details>
      <summary>Change interest, charges and pay</summary>
      <div className="pair">
        <PercentBox label="Loan interest a month" value={d.loanRate} onChange={(loanRate) => setDetails({ loanRate })} />
        <PercentBox label="Charge for 3 parts" value={d.partsCharge} onChange={(partsCharge) => setDetails({ partsCharge })} />
      </div>
      <MoneyBox label="What 1 hour of work pays" symbol={symbolOf(saved.code)} value={d.pay} onChange={(pay) => setDetails({ pay })} />
    </details>
  </>;
}

/** A polite message a student can send to ask for part payments. */
function AskSchool({ d }: { d: Details }) {
  const money = useMoney();
  const [done, setDone] = useState(false);
  const part = money(feeTotal(d, 'parts') / 3);
  const text = `Good day. I am a student and I would like to ask if I can pay my school fees of ${money(d.fees.amount)} in 3 parts of ${part}. I would pay the first on the due date and the rest over the following weeks. Please let me know if this is possible and what I need to do. Thank you.`;
  return <button className="plain" onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); } catch { prompt('Copy this message', text); } }}>{done ? 'Message copied' : 'Copy a message to my school'}</button>;
}

interface FinalProps {
  saved: Saved;
  now: Result;
  before: number;
  moves: Moves;
  change: (m: Partial<Moves>) => void;
  reset: () => void;
  setDetails: Props['setDetails'];
}

function Final({ saved, now, before, moves, change, reset, setDetails }: FinalProps) {
  const money = useMoney(), d = saved.details, todo = useSteps(d)(moves);
  const out = inHundred(now.risk), gap = roundUp(now.gap);
  // Once there is a plan, the sliders step back.
  const [open, setOpen] = useState(todo.length === 0);
  return <>
    <div className="compare" role="img" aria-label={`Before, ${before} of 100 run out. With this plan, ${out} of 100 run out.`}>
      <span>Before</span><i><u style={{ width: `${before}%` }} /></i><b>{before}</b>
      <span>Now</span><i><u style={{ width: `${out}%` }} /></i><b>{out}</b>
    </div>
    {todo.length > 0 && <ul className="todo">{todo.map((t) => <li key={t}>{t}</li>)}</ul>}
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Adjust my plan</summary>
      <div className="adjust">
    <Slider label="Spend less" value={moves.cut} max={40} step={5} disabled={!d.plan.weekly}
      text={moves.cut ? `${moves.cut}%, ${money((d.plan.weekly * moves.cut) / 100)} a week` : 'No change'} onChange={(cut) => change({ cut })} />
    {d.pay > 0
      ? <Slider label="Work" value={moves.hours} max={MAX_HOURS} text={moves.hours ? `${hoursText(moves.hours)}, ${money(moves.hours * d.pay)}` : 'No hours'} onChange={(hours) => change({ hours })} />
      : <MoneyBox label="What 1 hour of work pays" symbol={symbolOf(saved.code)} value={d.pay} onChange={(pay) => setDetails({ pay })} />}
    {d.plan.allow > 0 && (
      <label className="switch">
        <span>My allowance always comes on time</span>
        <input type="checkbox" role="switch" checked={moves.onTime} onChange={(e) => change({ onTime: e.target.checked })} />
      </label>
    )}
    <p className="reply" role="status">
      {gap > 0 ? <>Having <b>{money(gap)}</b> more today would bring this to about 10 of 100.</> : 'At 10 of 100 or lower, you have a good cushion.'}
    </p>
    {todo.length > 0 && <button className="plain" onClick={reset}>Undo all changes</button>}
      </div>
    </details>
  </>;
}
