import { useEffect, useRef } from 'react';

const POINTS = 40;
export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Water {
  /** How full it should be, 0 to 1. */
  setLevel: (level: number) => void;
  /** Push the surface at a point across the screen (0 to 1). Down is positive. */
  splash: (at: number, force: number) => void;
}

/**
 * A water surface made of small springs, each pulling on its neighbours.
 * It writes the surface as a clip-path, so real text can change colour exactly
 * where the water covers it. Elements marked data-water="front" and "back" are cut.
 */
export function useWater(root: React.RefObject<HTMLElement | null>, first: number): Water {
  const target = useRef(first);
  const speed = useRef(new Float32Array(POINTS));
  const wake = useRef(() => {});

  useEffect(() => {
    const el = root.current!;
    const front = el.querySelectorAll<HTMLElement>('[data-water="front"]');
    const back = el.querySelectorAll<HTMLElement>('[data-water="back"]');
    const calm = calmMotion();
    const height = new Float32Array(POINTS), v = speed.current;
    let level = target.current, rush = 0, raf = 0, last = 0, seen = true;

    const shape = (y: (i: number) => number) => {
      let s = 'polygon(0 100%';
      for (let i = 0; i < POINTS; i++) s += `,${((i / (POINTS - 1)) * 100).toFixed(2)}% ${y(i).toFixed(2)}%`;
      return `${s},100% 100%)`;
    };
    const paint = (t: number) => {
      const top = (1 - level) * 100, swell = Math.min(1, level * 12);
      const a = shape((i) => top + (height[i]! + (calm ? 0 : Math.sin(i * 0.32 + t * 1.5) * 0.7 + Math.sin(i * 0.13 - t * 0.9) * 0.6)) * swell);
      const b = shape((i) => top + (-height[i]! * 0.7 - 1.6 + (calm ? 0 : Math.sin(i * 0.25 - t * 1.2) * 1.3)) * swell);
      front.forEach((x) => { x.style.clipPath = a; });
      back.forEach((x) => { x.style.clipPath = b; });
    };
    const step = () => {
      // The level itself is a spring too, so it lands with a little weight.
      rush += (target.current - level) * 0.02 - rush * 0.2;
      level += rush;
      for (let i = 0; i < POINTS; i++) {
        const l = height[Math.max(0, i - 1)]!, r = height[Math.min(POINTS - 1, i + 1)]!;
        v[i]! += (l + r - 2 * height[i]!) * 0.16 - height[i]! * 0.012;
        v[i]! *= 0.975;
      }
      for (let i = 0; i < POINTS; i++) height[i]! += v[i]!;
    };
    let left = 0;
    const frame = (now: number) => {
      left += Math.min(0.05, (now - last) / 1000);
      last = now;
      for (; left >= 1 / 60; left -= 1 / 60) step();
      paint(now / 1000);
      raf = seen ? requestAnimationFrame(frame) : 0;
    };
    wake.current = () => {
      if (calm) { level = target.current; paint(0); }
    };
    paint(0);
    if (calm) return;
    // Stop drawing when it is off screen, to save battery.
    const eye = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting;
      if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    eye.observe(el);
    return () => { eye.disconnect(); cancelAnimationFrame(raf); raf = 0; seen = false; };
  }, [root]);

  return useRef<Water>({
    setLevel: (n) => { target.current = Math.min(1, Math.max(0, n)); wake.current(); },
    splash: (at, force) => {
      const mid = at * (POINTS - 1);
      for (let i = 0; i < POINTS; i++) speed.current[i]! += force * Math.exp(-((i - mid) ** 2) / 14);
    },
  }).current;
}
