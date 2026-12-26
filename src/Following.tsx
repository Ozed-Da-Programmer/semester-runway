import { useEffect, useMemo, useRef, useState } from 'react';
import { inHundred, roundUp, symbolOf, useMoney } from './format';
import { TARGET } from './model/choices';
import { useView } from './scene/Scene';
import { Bar, MoneyBox, Slider } from './steps/controls';
import { reminder, weeksDone, type Trip } from './trip';
import { useJob } from './worker/useJob';

interface Props {
  trip: Trip;
  onChange: (t: Trip) => void;
  onLeave: () => void;
  onStop: () => void;
}
const weeksText = (n: number) => `${n} ${n === 1 ? 'week' : 'weeks'}`;

/** Following a plan: one number to keep to, updated by a quick check-in each week. */
export function Following({ trip, onChange, onLeave, onStop }: Props) {
  const money = useMoney(), { plan, checks } = trip;
  const last = checks[checks.length - 1] ?? { done: 0, balance: plan.start };
  const today = weeksDone(trip);
  const [open, setOpen] = useState(today > last.done);
  const [balance, setBalance] = useState(0);
  const [done, setDone] = useState(Math.min(plan.weeks, Math.max(today, last.done + 1)));
  const finished = last.done >= plan.weeks;
  const { output: latest, fresh } = useJob('checkin', useMemo(() => (finished ? null : { plan, done: last.done, balance: last.balance }), [finished, plan, last.done, last.balance]));

  // Never show the last check-in's number next to the new one.
  const output = fresh ? latest : null;
  const top = Math.max(1, plan.start, ...checks.map((c) => c.balance));
  const risk = latest?.risk ?? 0, safe = latest ? latest.safe : 0;
  useView({
    sky: finished || risk <= TARGET ? '#8ad2ff' : risk < 0.5 ? '#ffc27a' : '#ff9f7c',
    level: 0.05 + Math.min(1, last.balance / top) * 0.27, sun: last.done / plan.weeks, near: last.done / plan.weeks,
    mood: finished ? 'proud' : risk <= TARGET ? 'happy' : safe === null ? 'stuck' : 'worried',
  });
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus({ preventScroll: true }); scrollTo(0, 0); }, [open, last.done]);

  const remind = () => {
    const url = URL.createObjectURL(new Blob([reminder(plan.weeks - last.done, location.origin + location.pathname)], { type: 'text/calendar' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'semester-check-in.ics' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const track = (
    <div className="track on-card" role="img" aria-label={`${weeksText(last.done)} finished of ${plan.weeks}`}>
      {Array.from({ length: plan.weeks }, (_, i) => <i key={i} className={i < last.done ? 'done' : ''} />)}
    </div>
  );

  if (open && !finished) {
    return (
      <main className="step">
        <Bar onBack={() => setOpen(false)} />
        <form className="step-body" noValidate onSubmit={(e) => {
          e.preventDefault();
          onChange({ ...trip, checks: [...checks.filter((c) => c.done < done), { done, balance }] });
          setOpen(false);
          setBalance(0);
          setDone(Math.min(plan.weeks, done + 1));
        }}>
          <h1 ref={title} tabIndex={-1}>How much do you have now?</h1>
          <div className="card">
            <MoneyBox big quiet autoFocus label="Money you have now" symbol={symbolOf(trip.code)} value={balance} onChange={setBalance} />
            <Slider label="Weeks finished" min={Math.min(plan.weeks, last.done + 1)} max={plan.weeks} value={done} text={`${done} of ${plan.weeks}`} onChange={setDone} />
            <p className="reply">Count everything you can spend. Leave out money that has not reached you yet.</p>
            <button className="primary">Check in</button>
          </div>
        </form>
      </main>
    );
  }

  const keep = safe === null ? null : Math.min(plan.weekly, safe);
  const gap = roundUp(output?.gap ?? 0), change = output ? last.balance - output.usual : 0;
  const close = output ? Math.abs(change) < Math.max(1, plan.weekly * 0.1) : true;
  return (
    <main className="step">
      <Bar onBack={onLeave} />
      <div className="step-body">
        <h1 ref={title} tabIndex={-1}>
          {finished ? <>You made it to the end!</>
            : !output ? <>Working it out…</>
            : keep === null ? <>You need about <em className="bad">{money(gap)}</em> more</>
            : <>Keep to <em className={keep < plan.weekly ? 'bad' : 'good'}>{money(keep)}</em> a week</>}
        </h1>
        <div className="card" role="status">
          {track}
          {finished ? <p className="lead">You finished {weeksText(plan.weeks)} with {money(last.balance)} left.</p> : output && <>
            <p className="lead">
              {keep === null
                ? `Spending less is not enough this time. More money in, or paying a cost later, is what would help.`
                : <>That is what keeps you at 10 of 100 or lower for the {weeksText(plan.weeks - last.done)} left.{' '}
                    {keep < plan.weekly ? <>Your plan was {money(plan.weekly)}.</> : safe! > plan.weekly ? <>You have a little room, up to {money(safe!)}.</> : null}</>}
            </p>
            {trip.steps.length > 0 && <div>
              <p className="small">Your plan also needs you to:</p>
              <ul className="todo">{trip.steps.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>}
            {last.done > 0 && (
              <p className="reply">
                {close ? <>You are <b>right on plan</b>.</> : change > 0 ? <>You have <b>{money(change)} more</b> than this plan usually has by now.</> : <>You have <b>{money(-change)} less</b> than this plan usually has by now.</>}
                {' '}At {money(plan.weekly)} a week, money runs out in about <b>{inHundred(risk)} of 100</b> semesters from here.
              </p>
            )}
          </>}
          {!finished && <button className="primary" onClick={() => setOpen(true)}>{last.done ? 'Check in again' : 'Do my first check-in'}</button>}
          <div className="links">
            {!finished && <button className="plain" onClick={remind}>Remind me every week</button>}
            <button className="plain" onClick={onStop}>{finished ? 'Plan a new semester' : 'Stop following this plan'}</button>
          </div>
        </div>
      </div>
    </main>
  );
}
