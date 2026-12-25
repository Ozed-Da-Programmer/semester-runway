import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { calmMotion } from '../scene/water';

const SEA = '#0a8f62', SKY = '#e3f3ff', INK = '#1a2350', RED = '#c62f1d', DRY = '#fbeee2';

/**
 * 100 semesters as 100 small boats, each floating on its own balance. One that
 * runs out becomes a tipped red outline on dry ground, so the picture works
 * without colour too.
 */
export function Fleet({ hundred, weeks, label }: { hundred: number[][]; weeks: number; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [week, setWeek] = useState(calmMotion() ? weeks : 0);
  const [playing, setPlaying] = useState(!calmMotion());
  const at = useRef(week);
  const shown = useRef<Float32Array | null>(null);
  const raf = useRef(0);
  const id = useId();

  const wanted = useCallback(() => {
    const tops = hundred.map((p) => Math.max(...p)).sort((a, b) => a - b);
    const top = Math.max(1, tops[90]!);
    return Float32Array.from(hundred, (p) => {
      const w = Math.min(weeks, at.current), k = Math.min(weeks - 1, Math.floor(w)), f = w - k;
      const out = p.findIndex((b) => b < 0);
      if (out >= 0 && w >= out) return -1;
      return Math.max(0.04, Math.min(1, (p[k]! + (Math.max(0, p[k + 1]!) - p[k]!) * f) / top));
    });
  }, [hundred, weeks]);

  const draw = useCallback(() => {
    const el = canvas.current;
    if (!el || !shown.current) return;
    const r = el.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const bw = Math.round(r.width * dpr), bh = Math.round(r.height * dpr);
    if (el.width !== bw || el.height !== bh) { el.width = bw; el.height = bh; }
    const c = el.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, r.width, r.height);
    const cols = r.width < 420 ? 10 : 20, rows = 100 / cols, gap = 4;
    const w = (r.width - gap * (cols - 1)) / cols, h = (r.height - gap * (rows - 1)) / rows, s = w * 0.3;
    c.lineJoin = 'round';
    const boat = (sail: boolean) => {
      c.beginPath();
      c.moveTo(-s, 0); c.lineTo(s, 0); c.lineTo(s * 0.55, s * 0.6); c.lineTo(-s * 0.55, s * 0.6); c.closePath();
      if (sail) { c.moveTo(0, -s * 1.05); c.lineTo(s * 0.6, -s * 0.15); c.lineTo(-s * 0.45, -s * 0.15); c.closePath(); }
    };
    shown.current.forEach((level, i) => {
      const x = (i % cols) * (w + gap), y = Math.floor(i / cols) * (h + gap), out = level < 0;
      c.save();
      c.beginPath(); c.roundRect(x, y, w, h, Math.min(6, w / 4)); c.clip();
      c.fillStyle = out ? DRY : SKY; c.fillRect(x, y, w, h);
      if (out) {
        c.translate(x + w / 2, y + h - s * 0.85); c.rotate(-0.38);
        boat(true); c.strokeStyle = RED; c.lineWidth = 1.6; c.stroke();
      } else {
        const surface = y + h - (h - s * 1.25) * level * 0.92 - 1;
        c.translate(x + w / 2, surface - s * 0.4); boat(true); c.fillStyle = INK; c.fill(); c.translate(-x - w / 2, -surface + s * 0.4);
        c.fillStyle = SEA; c.fillRect(x, surface, w, y + h - surface);
      }
      c.restore();
    });
  }, []);

  /** Glide from what is on screen to the new levels. */
  const settle = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const goal = wanted();
    if (!shown.current || calmMotion()) { shown.current = goal; draw(); return; }
    const step = () => {
      let moving = false;
      goal.forEach((g, i) => {
        const now = shown.current![i]!;
        if (g < 0 || (now < 0 && g < 0.05)) { shown.current![i] = g; return; }
        const next = Math.max(0, now) + (g - Math.max(0, now)) * 0.18;
        shown.current![i] = Math.abs(g - next) < 0.004 ? g : next;
        if (shown.current![i] !== g) moving = true;
      });
      draw();
      if (moving) raf.current = requestAnimationFrame(step);
    };
    step();
  }, [draw, wanted]);

  useEffect(() => { settle(); return () => cancelAnimationFrame(raf.current); }, [settle]);
  useEffect(() => {
    const o = new ResizeObserver(draw);
    o.observe(canvas.current!);
    return () => o.disconnect();
  }, [draw]);

  useEffect(() => {
    if (!playing) return;
    const from = performance.now(), start = at.current >= weeks ? 0 : at.current;
    let run = 0;
    const tick = (now: number) => {
      at.current = Math.min(weeks, start + Math.max(0, now - from) / 230);
      setWeek(Math.floor(at.current));
      shown.current = wanted();
      draw();
      if (at.current < weeks) run = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    run = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(run);
  }, [playing, weeks, wanted, draw]);

  const gone = hundred.filter((p) => { const o = p.findIndex((b) => b < 0); return o >= 0 && o <= week; }).length;
  return (
    <div className="fleet">
      <canvas ref={canvas} role="img" aria-label={label} />
      <div className="scrub">
        <button type="button" className="round" aria-label={playing ? 'Pause' : 'Play the weeks'} onClick={() => setPlaying(!playing)}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            {playing ? <path d="M3 2h3.5v12H3zM9.500 2H13v12H9.500z" fill="currentColor" /> : <path d="M4 1.500v13l10-6.500z" fill="currentColor" />}
          </svg>
        </button>
        <label className="hidden" htmlFor={id}>Week to look at</label>
        <input id={id} type="range" min={0} max={weeks} value={week} style={{ '--at': week / weeks } as React.CSSProperties}
          aria-valuetext={`Week ${week}, ${gone} have run out`}
          onChange={(e) => { setPlaying(false); at.current = Number(e.target.value); setWeek(at.current); settle(); }} />
      </div>
      <p className="scrub-says">{week === 0 ? 'Today' : `Week ${week}`}: {gone === 0 ? 'every boat is afloat' : `${gone} of 100 have run aground`}</p>
    </div>
  );
}
