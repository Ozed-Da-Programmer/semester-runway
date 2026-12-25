import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Boat, type Mood } from './Boat';
import './scene.css';
import { useWater, type Water } from './water';

export type Weather = { kind: 'coins' | 'storm'; id: number } | null;

export interface View {
  sky: string;
  /** Height of the sea, 0 to 1 of the screen. */
  level: number;
  /** Where the sun is on its way across, 0 to 1. */
  sun: number;
  mood: Mood;
  weather?: Weather;
}

interface Stage {
  show: (v: View) => void;
  water: Water;
}
const StageContext = createContext<Stage | null>(null);
export const useStage = () => useContext(StageContext)!;

/** Sets the scene behind a screen. Everything glides from the last view to this one. */
export function useView({ sky, level, sun, mood }: View) {
  const { show } = useStage();
  useEffect(() => show({ sky, level, sun, mood }), [show, sky, level, sun, mood]);
}

const COINS = [[6, 72], [15, 90], [24, 78], [33, 93], [41, 70], [50, 86], [59, 95], [66, 76], [77, 90], [86, 80], [94, 94], [10, 60], [46, 57], [71, 62], [90, 64], [29, 63]];

/** Money from everywhere, floating in the sea on the first screen. */
const WORLD = ['$', '₦', '€', '₹', '£', '¥', 'R$', '₵', '₩', '₱', 'R', '₺', '₫', 'KSh', '฿', '₴'];
const size = (s: string) => ({ fontSize: s.length > 2 ? 13 : s.length > 1 ? 16 : undefined });

/** One world shared by every screen: sky, sun, sand, sea and the boat. */
export function Scene({ symbol, world, children }: { symbol: string; world: boolean; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const water = useWater(root);
  const [view, setView] = useState<View>({ sky: '#ffcb45', level: 0.3, sun: 0, mood: 'happy' });
  const level = useRef(0.2);

  const stage = useMemo<Stage>(() => ({
    water,
    show: (v) => {
      setView(v);
      const change = v.level - level.current;
      water.setLevel(v.level);
      if (Math.abs(change) > 0.005) water.splash(change > 0 ? 0.7 : 0.35, -Math.sign(change) * Math.min(2.6, 0.5 + Math.abs(change) * 8));
      level.current = v.level;
    },
  }), [water]);

  const { sun, weather } = view;
  return (
    <StageContext value={stage}>
      <div className="scene" ref={root} aria-hidden="true" style={{ backgroundColor: view.sky }}>
        <div className="sun" style={{ '--sun': sun } as React.CSSProperties} />
        <Cloud className="cloud one" /><Cloud className="cloud two" /><Cloud className="cloud three" />
        <svg className="sand" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M0 34Q200 4 420 26t420 0 360-6v100H0z" fill="#f0cd92" />
          <path d="M0 74Q260 44 560 68t640-10v62H0z" fill="#e2b673" />
        </svg>
        <div className="sea back" data-sea="back" />
        <div className="boat-spot" data-boat>
          {weather?.kind === 'storm' && (
            <svg key={weather.id} className="storm" viewBox="0 0 160 110">
              <path d="M36 70a26 26 0 0 1 2-51 36 36 0 0 1 68 4 24 24 0 0 1 14 47z" fill="#2c3350" />
              <path d="M82 62 62 88h14l-8 20 26-30H80l10-16z" fill="#ffd84d" />
            </svg>
          )}
          <Boat symbol={symbol} mood={view.mood} />
        </div>
        {weather?.kind === 'coins' && (
          <div className="rain" key={weather.id}>
            {Array.from({ length: 12 }, (_, i) => <b key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 55}ms`, ...size(symbol) }}>{symbol}</b>)}
          </div>
        )}
        <div className="sea front" data-sea="front">
          {COINS.map(([x, y], i) => {
            const sign = world ? WORLD[i]! : symbol;
            return <b key={i} style={{ left: `${x}%`, top: `${y}%`, ...size(sign) }}>{sign}</b>;
          })}
        </div>
      </div>
      {children}
    </StageContext>
  );
}

const Cloud = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 200 80"><path d="M36 78a26 26 0 0 1 0-52 44 44 0 0 1 82-6 34 34 0 0 1 48 28 16 16 0 0 1 2 30z" fill="#fff" /></svg>
);
