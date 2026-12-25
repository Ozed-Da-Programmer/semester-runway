import { useEffect, useRef } from 'react';

const POINTS = 28;
/** Half the height of the strip the waves are drawn in, in pixels. Matches .waves in scene.css. */
const REACH = 80;
/** Height of the sand at the bottom, as a share of the screen. Matches .sand in scene.css. */
const SAND = 0.13;
export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Water {
  /** How high the sea should stand, 0 to 1 of the screen. */
  setLevel: (level: number) => void;
  /** How close the island is, 0 to 1. */
  setNear: (near: number) => void;
  /** Push the surface at a point across the screen (0 to 1). Down is positive. */
  splash: (at: number, force: number) => void;
}

/**
 * The sea: a row of small springs, each pulling on its neighbours. Only a thin
 * strip along the surface is redrawn. The deep water below it just slides up and
 * down, which keeps cheap phones smooth. The boat rides on the surface, and rests
 * on the sand when the sea is gone.
 */
export function useWater(root: React.RefObject<HTMLElement | null>): Water {
  const target = useRef(0.2), nearTarget = useRef(0);
  const speed = useRef(new Float32Array(POINTS));
  const redraw = useRef(() => {});

  useEffect(() => {
    const el = root.current!;
    const part = <T extends HTMLElement>(name: string) => el.querySelector<T>(`[data-part="${name}"]`)!;
    const front = part('front'), back = part('back'), boat = part('boat'), island = part('island'), coins = part('coins');
    const frontWaves = front.querySelector('canvas')!, backWaves = back.querySelector('canvas')!;
    const calm = calmMotion();
    const height = new Float32Array(POINTS), v = speed.current;
    let level = target.current, near = nearTarget.current, rush = 0, raf = 0, last = performance.now(), left = 0;
    let wide = 0, tall = 0, tilt = 0;

    const measure = () => {
      wide = el.clientWidth; tall = el.clientHeight;
      const dpr = Math.min(2, devicePixelRatio || 1);
      for (const c of [frontWaves, backWaves]) {
        c.width = Math.round(wide * dpr); c.height = REACH * 2 * dpr;
        c.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    /** y(i) is how far the surface sits below the resting level, in pixels. */
    const wave = (canvas: HTMLCanvasElement, colour: string, y: (i: number) => number) => {
      const c = canvas.getContext('2d')!, gap = wide / (POINTS - 1);
      const at = (i: number) => REACH + Math.max(-REACH + 2, Math.min(REACH - 2, y(i)));
      c.clearRect(0, 0, wide, REACH * 2);
      c.beginPath();
      c.moveTo(0, REACH * 2);
      c.lineTo(0, at(0));
      for (let i = 0; i < POINTS - 1; i++) c.quadraticCurveTo(i * gap, at(i), (i + 0.5) * gap, (at(i) + at(i + 1)) / 2);
      c.lineTo(wide, at(POINTS - 1));
      c.lineTo(wide, REACH * 2);
      c.fillStyle = colour;
      c.fill();
    };
    const paint = (t: number) => {
      const top = (1 - level) * tall, unit = (tall / 100) * Math.min(1, level * 9), roll = calm ? 0 : 1;
      const surface = (i: number) =>
        (height[i]! + roll * (Math.sin(i * 0.43 + t * 1.5) * 0.8 + Math.sin(i * 0.17 - t * 0.9) * 0.7)) * unit;
      wave(frontWaves, '#0a8f62', surface);
      wave(backWaves, '#3fc48d', (i) => (-height[i]! * 0.7 - 2 + roll * Math.sin(i * 0.35 - t * 1.1) * 1.4) * unit);
      front.style.transform = back.style.transform = `translate3d(0,${top.toFixed(1)}px,0)`;
      // Coins sink with the sea, so none is ever left in the air.
      coins.style.transform = `translate3d(0,${Math.max(0, top + tall * 0.05 - tall * 0.71).toFixed(1)}px,0)`;

      const phone = wide < 700, x = phone ? 0.7 : 0.75, i = Math.round(x * (POINTS - 1));
      const y = top + surface(i), ground = tall * (1 - SAND * 0.62);
      const slope = (surface(i + 1) - surface(i - 1)) / ((2 / (POINTS - 1)) * wide);
      tilt += ((y > ground ? -13 : Math.max(-14, Math.min(14, Math.atan(slope) * 57))) - tilt) * (calm ? 1 : 0.12);
      boat.style.transform = `translate(${(x * wide).toFixed(1)}px,${Math.min(y, ground).toFixed(1)}px) translate(-50%,-90%) rotate(${tilt.toFixed(2)}deg)`;
      const far = phone ? 0.1 + near * 0.12 : 0.43 + near * 0.1;
      island.style.transform = `translate(${(far * wide).toFixed(1)}px,${Math.min(top + 4, tall * (1 - SAND * 0.8)).toFixed(1)}px) translate(-50%,-100%) scale(${(0.26 + near * 0.74).toFixed(3)})`;
    };
    const step = () => {
      rush += (target.current - level) * 0.02 - rush * 0.2;
      level += rush;
      near += (nearTarget.current - near) * 0.035;
      for (let i = 0; i < POINTS; i++) {
        const l = height[Math.max(0, i - 1)]!, r = height[Math.min(POINTS - 1, i + 1)]!;
        v[i]! += (l + r - 2 * height[i]!) * 0.16 - height[i]! * 0.012;
        v[i]! *= 0.972;
      }
      for (let i = 0; i < POINTS; i++) height[i]! += v[i]!;
    };
    const frame = (now: number) => {
      left += Math.min(0.05, (now - last) / 1000);
      last = now;
      raf = requestAnimationFrame(frame);
      // Rest while a pop-up covers the sea, so the share picture is drawn sooner.
      if (document.querySelector('dialog[open]')) { left = 0; return; }
      for (; left >= 1 / 60; left -= 1 / 60) step();
      paint(now / 1000);
    };
    redraw.current = () => { if (calm) { level = target.current; near = nearTarget.current; paint(0); } };
    const size = new ResizeObserver(() => { measure(); paint(performance.now() / 1000); });
    size.observe(el);
    measure();
    paint(0);
    if (!calm) raf = requestAnimationFrame(frame);
    return () => { size.disconnect(); cancelAnimationFrame(raf); };
  }, [root]);

  return useRef<Water>({
    setLevel: (n) => { target.current = Math.min(1, Math.max(0, n)); redraw.current(); },
    setNear: (n) => { nearTarget.current = n; redraw.current(); },
    splash: (at, force) => {
      const mid = at * (POINTS - 1);
      for (let i = 0; i < POINTS; i++) speed.current[i]! += force * Math.exp(-((i - mid) ** 2) / 7);
    },
  }).current;
}
