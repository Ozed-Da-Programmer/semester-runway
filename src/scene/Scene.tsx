import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Boat, type Mood } from './Boat';
import { Island } from './Island';
import type { Sailor } from './sailor';
import './scene.css';
import { play } from './sound';
import { calmMotion, useWater, type Water } from './water';

export type Weather = { kind: 'coins' | 'storm'; id: number } | null;

export interface View {
  sky: string;
  /** Height of the sea, 0 to 1 of the screen. */
  level: number;
  /** Where the sun is on its way across, 0 to 1. */
  sun: number;
  mood: Mood;
  /** How close the island is, 0 to 1. */
  near?: number;
  weather?: Weather;
}

interface Stage {
  show: (v: View) => void;
  water: Water;
}
const StageContext = createContext<Stage | null>(null);
export const useStage = () => useContext(StageContext)!;

/** Sets the scene behind a screen. Everything glides from the last view to this one. */
export function useView({ sky, level, sun, mood, near }: View) {
  const { show } = useStage();
  useEffect(() => show({ sky, level, sun, mood, near }), [show, sky, level, sun, mood, near]);
}

const COINS = [[7, 80], [22, 91], [37, 76], [49, 93], [61, 83], [80, 92], [92, 79], [71, 72]];

/** Money from everywhere, floating in the sea on the first screen. */
const WORLD = ['₦', '€', '₹', '£', '¥', 'R$', '₩', '$'];
const size = (s: string) => ({ fontSize: s.length > 2 ? 13 : s.length > 1 ? 16 : undefined });

/** One world shared by every screen: sky, sun, sand, sea and the boat. */
export function Scene({ symbol, world, sailor, children }: { symbol: string; world: boolean; sailor: Sailor; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const water = useWater(root);
  const [view, setView] = useState<View>({ sky: '#ffcb45', level: 0.3, sun: 0, mood: 'happy' });
  const level = useRef(0.2), mood = useRef<Mood>('happy');

  const stage = useMemo<Stage>(() => ({
    water,
    show: (v) => {
      setView(v);
      const change = v.level - level.current;
      water.setLevel(v.level);
      water.setNear(v.near ?? 0);
      const turned = v.mood !== mood.current;
      mood.current = v.mood;
      if (turned && v.mood === 'proud') play('win');
      else if (turned && v.mood === 'stuck') play('lost');
      else if (v.weather) play(v.weather.kind === 'coins' ? 'coin' : 'storm');
      else if (Math.abs(change) > 0.005) play('splash');
      if (Math.abs(change) > 0.005) water.splash(change > 0 ? 0.7 : 0.35, -Math.sign(change) * Math.min(2.6, 0.5 + Math.abs(change) * 8));
      level.current = v.level;
    },
  }), [water]);

  const { sun, weather } = view;
  // The boat dips as the coins land in it.
  useEffect(() => {
    if (weather?.kind !== 'coins' || calmMotion()) return;
    root.current!.querySelector('.boat')!.animate(
      { transform: ['none', 'translateY(9px)', 'translateY(-5px)', 'none'] }, { duration: 520, delay: 380, easing: 'ease-out' });
  }, [weather]);
  return (
    <StageContext value={stage}>
      <div className="scene" ref={root} aria-hidden="true" style={{ backgroundColor: view.sky }}>
        <div className="sun" style={{ '--sun': sun } as React.CSSProperties} />
        <Cloud className="cloud one" /><Cloud className="cloud two" /><Cloud className="cloud three" />
        <svg className="sand" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M0 34Q200 4 420 26t420 0 360-6v100H0z" fill="#f0cd92" />
          <path d="M0 74Q260 44 560 68t640-10v62H0z" fill="#e2b673" />
        </svg>
        <div className="island-spot" data-part="island"><Island /></div>
        <div className="sea back" data-part="back"><canvas className="waves" /></div>
        <div className="boat-spot" data-part="boat">
          {weather?.kind === 'storm' && (
            <svg key={weather.id} className="storm" viewBox="0 0 160 110">
              <path d="M36 70a26 26 0 0 1 2-51 36 36 0 0 1 68 4 24 24 0 0 1 14 47z" fill="#2c3350" />
              <path d="M82 62 62 88h14l-8 20 26-30H80l10-16z" fill="#ffd84d" />
            </svg>
          )}
          {weather?.kind === 'coins' && (
            <div className="gift" key={weather.id}>
              {[0, 1, 2].map((i) => <b key={i} style={{ animationDelay: `${i * 130}ms`, ...size(symbol) }}>{symbol}</b>)}
            </div>
          )}
          <Boat symbol={symbol} mood={view.mood} sailor={sailor} />
        </div>
        <div className="sea front" data-part="front"><canvas className="waves" /></div>
        <div className="sea-coins" data-part="coins">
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
