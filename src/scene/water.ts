import { useEffect, useRef } from 'react';

const POINTS = 28;
/** Height of the sand at the bottom, as a share of the screen. Matches .sand in scene.css. */
export const SAND = 0.13;
export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Water {
  /** How high the sea should stand, 0 to 1 of the screen. */
  setLevel: (level: number) => void;
  /** Push the surface at a point across the screen (0 to 1). Down is positive. */
  splash: (at: number, force: number) => void;
}

/**
 * The sea: a row of small springs, each pulling on its neighbours. It cuts the
 * elements marked data-sea along the surface, and rides the element marked
 * data-boat on top. When the sea is gone, the boat rests on the sand.
 */
export function useWater(root: React.RefObject<HTMLElement | null>): Water {
  const target = useRef(0.2);
  const speed = useRef(new Float32Array(POINTS));
  const redraw = useRef(() => {});

  useEffect(() => {
    const el = root.current!;
    const front = el.querySelector<HTMLElement>('[data-sea="front"]')!;
    const back = el.querySelector<HTMLElement>('[data-sea="back"]')!;
    const boat = el.querySelector<HTMLElement>('[data-boat]')!;
    const calm = calmMotion();
    const height = new Float32Array(POINTS), v = speed.current;
    let level = target.current, rush = 0, raf = 0, last = performance.now(), left = 0;
    let wide = el.clientWidth, tall = el.clientHeight, tilt = 0;

    const shape = (y: (i: number) => number) => {
      let s = 'polygon(0 100%';
      for (let i = 0; i < POINTS; i++) s += `,${((i / (POINTS - 1)) * 100).toFixed(2)}% ${y(i).toFixed(2)}%`;
      return `${s},100% 100%)`;
    };
    const paint = (t: number) => {
      const top = (1 - level) * 100, swell = Math.min(1, level * 9), roll = calm ? 0 : 1;
      const surface = (i: number) =>
        top + (height[i]! + roll * (Math.sin(i * 0.43 + t * 1.5) * 0.8 + Math.sin(i * 0.17 - t * 0.9) * 0.7)) * swell;
      front.style.clipPath = shape(surface);
      back.style.clipPath = shape((i) => top + (-height[i]! * 0.7 - 2 + roll * Math.sin(i * 0.35 - t * 1.1) * 1.4) * swell);
      const x = wide < 700 ? 0.7 : 0.75, i = Math.round(x * (POINTS - 1));
      const y = (surface(i) / 100) * tall, ground = tall * (1 - SAND * 0.62);
      const slope = ((surface(i + 1) - surface(i - 1)) / 100) * tall / ((2 / (POINTS - 1)) * wide);
      const aground = y > ground;
      tilt += ((aground ? -13 : Math.max(-14, Math.min(14, Math.atan(slope) * 57))) - tilt) * (calm ? 1 : 0.12);
      boat.style.transform = `translate(${(x * wide).toFixed(1)}px,${Math.min(y, ground).toFixed(1)}px) translate(-50%,-90%) rotate(${tilt.toFixed(2)}deg)`;
    };
    const step = () => {
      rush += (target.current - level) * 0.02 - rush * 0.2;
      level += rush;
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
      for (; left >= 1 / 60; left -= 1 / 60) step();
      paint(now / 1000);
      raf = requestAnimationFrame(frame);
    };
    redraw.current = () => { if (calm) { level = target.current; paint(0); } };
    const size = new ResizeObserver(() => { wide = el.clientWidth; tall = el.clientHeight; redraw.current(); });
    size.observe(el);
    paint(0);
    if (!calm) raf = requestAnimationFrame(frame);
    return () => { size.disconnect(); cancelAnimationFrame(raf); };
  }, [root]);

  return useRef<Water>({
    setLevel: (n) => { target.current = Math.min(1, Math.max(0, n)); redraw.current(); },
    splash: (at, force) => {
      const mid = at * (POINTS - 1);
      for (let i = 0; i < POINTS; i++) speed.current[i]! += force * Math.exp(-((i - mid) ** 2) / 7);
    },
  }).current;
}
