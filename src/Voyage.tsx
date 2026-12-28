import { useEffect, useMemo, useRef, useState } from 'react';
import { useMoney } from './format';
import type { MoneyEvent, Plan, Story } from './model/model';
import { HomeButton } from './steps/HomeButton';
import { SoundButton } from './scene/SoundButton';
import { useStage, type Weather } from './scene/Scene';

const WEEK_MS = 900;
const MOVE_MS = 560;
const HOLD_MS = 2600;
const FULL = 0.46;

const LABEL: Record<MoneyEvent['kind'], string> = {
  allowance: 'Allowance', late: 'Allowance is late', extra: 'Pay from work',
  spend: 'Weekly spending', cost: 'Big cost', surprise: 'Surprise cost',
};
const SKIES = ['#ffd976', '#a5e0ff', '#8ad2ff', '#ffc27a', '#ff9f7c'];

interface Props {
  story: Story;
  plan: Plan;
  /** Which semester this is, in a few words. */
  which: string;
  /** Loan still to repay after the semester. */
  owed?: number;
  onDone: () => void;
}

/** Sails one real semester out of the 1,000, week by week. */
export function Voyage({ story, plan, which, owed = 0, onDone }: Props) {
  const money = useMoney(), { show } = useStage();
  const balance = useRef<HTMLParagraphElement>(null);
  const [week, setWeek] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;

  const lastWeek = story.runsOut ? story.path.findIndex((b) => b < 0) + 1 : plan.weeks;
  const top = useMemo(() => Math.max(1, plan.start, ...story.path.slice(0, lastWeek)), [plan, story, lastWeek]);
  const events = useMemo(() => story.events.filter((e) => e.week === week), [story, week]);
  const ended = week === lastWeek, dry = ended && story.runsOut;

  // Set the scene for this week.
  useEffect(() => {
    const now = week === 0 ? plan.start : Math.max(0, story.path[week - 1]!);
    const has = (k: MoneyEvent['kind']) => events.some((e) => e.kind === k);
    const weather: Weather = has('surprise') ? { kind: 'storm', id: week } : has('allowance') ? { kind: 'coins', id: week } : null;
    show({
      sky: dry ? '#e8d9c3' : SKIES[Math.min(4, Math.floor((week / plan.weeks) * 5))]!,
      level: dry ? 0 : 0.03 + (now / top) * FULL,
      sun: week / plan.weeks,
      mood: dry ? 'stuck' : ended ? 'proud' : now / top < 0.28 || has('surprise') || has('late') ? 'worried' : 'happy',
      near: week / plan.weeks,
      weather,
    });
  }, [week, dry, ended, events, plan, show, story, top]);

  useEffect(() => {
    const at = (w: number) => Math.max(0, w === 0 ? plan.start : story.path[w - 1]!);
    const began = performance.now() + 1700;
    let raf = 0, shown = 0;
    const write = (n: number) => { if (balance.current) balance.current.textContent = money(n); };
    const frame = (now: number) => {
      const t = Math.max(0, now - began);
      const w = now < began ? 0 : Math.min(lastWeek, Math.floor(t / WEEK_MS) + 1);
      if (w !== shown) { shown = w; setWeek(w); }
      const k = w === 0 ? 1 : Math.min(1, (t - (w - 1) * WEEK_MS) / MOVE_MS);
      const from = at(Math.max(0, w - 1));
      write(from + (at(w) - from) * (1 - (1 - k) ** 3));
      if (t > lastWeek * WEEK_MS + HOLD_MS) done.current();
      else raf = requestAnimationFrame(frame);
    };
    write(plan.start);
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [lastWeek, money, plan.start, story]);

  const left = plan.weeks - lastWeek;
  return (
    <main className="voyage">
      <h1 className="hidden">Sailing one possible semester</h1>
      <header className="bar">
        <HomeButton />
        <p className="week">{week === 0 ? 'You set off' : `Week ${week} of ${plan.weeks}`}</p>
        <div className="bar-end"><SoundButton /><button className="skip" onClick={onDone}>Skip</button></div>
      </header>
      <div className="log">
        <p className="which">{which}</p>
        <div className="track" aria-hidden="true">
          {Array.from({ length: plan.weeks }, (_, i) => <i key={i} className={i < week ? 'done' : dry ? 'missed' : ''} />)}
        </div>
        <p className="balance" ref={balance} style={{ '--chars': money(top).length } as React.CSSProperties} />
        {ended ? (
          <p className="verdict">
            {story.runsOut ? `Out of money${left > 0 ? `, with ${left} ${left === 1 ? 'week' : 'weeks'} to go` : ' in the last week'}.` : owed > 0 ? `You made it! You still owe ${money(owed)}.` : 'You made it to the end!'}
          </p>
        ) : (
          <ul key={week}>
            {events.map((e, i) => (
              <li key={i} className={e.amount > 0 ? 'in' : e.kind === 'surprise' || e.kind === 'late' ? 'ouch' : ''} style={{ animationDelay: `${i * 90}ms` }}>
                {e.name || LABEL[e.kind]}{e.amount !== 0 && <b>{e.amount > 0 ? '+' : ''}{money(e.amount)}</b>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
