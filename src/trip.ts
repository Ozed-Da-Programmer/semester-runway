import type { Plan } from './model/model';

/** A plan the student has chosen to follow. Kept in this browser only. */
export interface Trip {
  code: string;
  plan: Plan;
  /** What else the plan asks for, in plain words. */
  steps: string[];
  /** The day they started, as YYYY-MM-DD. */
  started: string;
  checks: { done: number; balance: number }[];
}
const KEY = 'semester-runway-trip';
const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const startTrip = (code: string, plan: Plan, steps: string[] = []): Trip => ({ code, plan, steps, started: day(new Date()), checks: [] });

/** Whole weeks since the start, by calendar day, so clock changes do not matter. */
export function weeksDone(trip: Trip, today = new Date()): number {
  const days = Math.round((Date.parse(day(today)) - Date.parse(trip.started)) / 86_400_000);
  return Math.min(trip.plan.weeks, Math.max(0, Math.floor(days / 7)));
}

export function loadTrip(): Trip | null {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) ?? '') as Trip, p = t.plan;
    const numbers = [p.weeks, p.start, p.allow, p.late, p.cv, p.weekly, p.shockP, p.shock, Date.parse(t.started), ...t.checks.flatMap((c) => [c.done, c.balance]), ...p.costs.flatMap((c) => [c.amount, c.week])];
    new Intl.NumberFormat('en', { style: 'currency', currency: t.code });
    if (numbers.every(Number.isFinite) && p.weeks >= 2 && p.weeks <= 30 && Array.isArray(t.steps)) return t;
  } catch { /* nothing saved, or storage is blocked */ }
  return null;
}
export function saveTrip(t: Trip | null) {
  try {
    if (t) localStorage.setItem(KEY, JSON.stringify(t)); else localStorage.removeItem(KEY);
  } catch { /* storage is blocked, so it is simply not remembered */ }
}

/** A weekly calendar reminder. It holds the link only, never an amount of money. */
export function reminder(times: number, link: string, now = new Date()): string {
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, 18);
  const stamp = (d: Date) => `${day(d).replace(/-/g, '')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Semester Runway//EN', 'BEGIN:VEVENT',
    `UID:${now.getTime()}@semester-runway`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${stamp(at)}`, 'DURATION:PT5M', `RRULE:FREQ=WEEKLY;COUNT=${Math.max(1, times)}`,
    'SUMMARY:Semester Runway check-in', 'DESCRIPTION:Type what you have left and see if you are still on course.', `URL:${link}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Semester Runway check-in', 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
