import { useEffect, useMemo, useRef, useState } from 'react';
import { useMoney } from '../format';
import type { MoneyEvent } from '../model/model';
import { useWater } from '../water';
import type { Result } from '../worker/sim.worker';

const WEEK_MS = 780;
const MOVE_MS = 520;
const HOLD_MS = 2100;
const FULL = 0.9;

const LABEL: Record<MoneyEvent['kind'], string> = {
  allowance: 'Allowance', late: 'Allowance is late', extra: 'Extra income',
  spend: 'Weekly spending', cost: 'Big cost', surprise: 'Surprise cost',
};

/**
 * The whole screen is the student's money. It rises, drains and splashes with the
 * balance. The same words are drawn twice, dark on white and white on green, and
 * the green copy is cut along the water line so the text always stays readable.
 */
export function Semester({ result, onDone }: { result: Result; onDone: () => void }) {
  const { story, plan } = result;
  const money = useMoney();
  const root = useRef<HTMLElement>(null);
  const [week, setWeek] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;

  const lastWeek = story.runsOut ? story.path.findIndex((b) => b < 0) + 1 : plan.weeks;
  const top = useMemo(() => Math.max(1, plan.start, ...story.path.slice(0, lastWeek)), [plan, story, lastWeek]);
  const water = useWater(root, (plan.start / top) * FULL);
  const ended = week === lastWeek;

  useEffect(() => {
    const numbers = root.current!.querySelectorAll('[data-balance]');
    const at = (w: number) => Math.max(0, w === 0 ? plan.start : story.path[w - 1]!);
    const began = performance.now() + 1500;
    let raf = 0, shown = 0;
    const write = (balance: number) => numbers.forEach((n) => { n.textContent = money(balance); });
    const frame = (now: number) => {
      const t = Math.max(0, now - began);
      const w = now < began ? 0 : Math.min(lastWeek, Math.floor(t / WEEK_MS) + 1);
      if (w !== shown) {
        shown = w;
        setWeek(w);
        const change = at(w) - at(w - 1);
        water.setLevel((at(w) / top) * FULL);
        water.splash(change > 0 ? 0.75 : 0.25, -Math.sign(change) * Math.min(3.2, 0.5 + (Math.abs(change) / top) * 7));
      }
      const k = w === 0 ? 1 : Math.min(1, (t - (w - 1) * WEEK_MS) / MOVE_MS);
      const from = at(Math.max(0, w - 1));
      write(from + (at(w) - from) * (1 - (1 - k) ** 3));
      if (t > lastWeek * WEEK_MS + HOLD_MS) done.current();
      else raf = requestAnimationFrame(frame);
    };
    write(plan.start);
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [lastWeek, money, plan.start, story, top, water]);

  const events = story.events.filter((e) => e.week === week);
  const left = plan.weeks - lastWeek;
  const words = (
    <div className="sem-words" style={{ '--chars': money(top).length } as React.CSSProperties}>
      <p className="sem-week">{week === 0 ? 'Today' : `Week ${week} of ${plan.weeks}`}</p>
      <p className="sem-balance num" data-balance />
      {ended ? (
        <p className="sem-end">
          {story.runsOut
            ? `Your money ran out${left > 0 ? ` with ${left} ${left === 1 ? 'week' : 'weeks'} to go` : ' in the last week'}.`
            : 'You made it to the end.'}
        </p>
      ) : (
        <ul className="sem-events">
          {week === 0 && <li>This is your money. Watch the level.</li>}
          {events.map((e, i) => (
            <li key={`${week}-${i}`}>
              <span>{e.name || LABEL[e.kind]}</span>
              <span className="num">{e.amount > 0 ? '+' : ''}{e.amount ? money(e.amount) : ''}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <main className="semester" ref={root}>
      <h1 className="hidden">Playing one possible semester</h1>
      <div className="layer back" data-water="back" />
      <div className="layer dry">{words}</div>
      <div className="layer wet" data-water="front" aria-hidden="true">{words}</div>
      <p className="sem-note">{story.runsOut ? '1 of 1,000: a hard one' : '1 of 1,000: a typical one'}</p>
      <button className="sem-skip" onClick={onDone}>Skip</button>
    </main>
  );
}
