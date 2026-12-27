import type { Sailor } from './sailor';

export type Mood = 'happy' | 'proud' | 'worried' | 'stuck';

/** Milliseconds between coins, and how long each takes to land. Matches .fall in scene.css. */
export const COIN_GAP = 180, COIN_FALL = 520;

const MOUTH: Record<Mood, string> = {
  happy: 'M82 66q9 10 18 0',
  proud: 'M81 65q10 13 20 0',
  worried: 'M84 69h14',
  stuck: 'M83 72q8-8 16 0',
};

/** A student in a paper boat folded from a banknote in their own currency. */
export function Boat({ symbol, mood, sailor, coins }: { symbol: string; mood: Mood; sailor: Sailor; coins?: number }) {
  const { skin, hair, colour, top } = sailor, hijab = hair === 'hijab';
  return (
    <svg viewBox="0 0 240 180" className={`boat ${mood === 'proud' ? 'happy' : mood}`} aria-hidden="true">
      {/* sail */}
      <path d="M134 14 196 112H92z" fill="#f3fff4" />
      <path d="M134 14 196 112h-62z" fill="#c4ebcf" />
      <path d="M134 40 170 98h-60z" fill="none" stroke="#5fb98a" strokeWidth="2.500" />
      {/* student: bag, body, arm, head */}
      <rect x="46" y="76" width="34" height="46" rx="12" fill="#2a3a8f" />
      <path d="M58 130V104q0-22 22-22h22q22 0 22 22v26z" fill={top} />
      <path d="M72 84q3 14 1 40" stroke="#2a3a8f" strokeWidth="7" fill="none" strokeLinecap="round" />
      <g className="wave">
        <path d="M116 100q18-4 24-28" stroke={top} strokeWidth="15" fill="none" strokeLinecap="round" />
        <circle cx="141" cy="64" r="8.500" fill={skin} />
      </g>
      {hair === 'braids' && <path d="M62 52a29 28 0 0 1 58 0q3 24 0 48-8 5-13 0V60H75v40q-6 5-13 0-3-24 0-48z" fill={colour} />}
      {hair === 'afro' && <circle cx="91" cy="44" r="35" fill={colour} />}
      {hair === 'bun' && <circle cx="91" cy="22" r="13" fill={colour} />}
      <rect x="83" y="68" width="16" height="18" rx="7" fill={skin} />
      <rect x="83" y="74" width="16" height="9" fill="#000" opacity="0.14" />
      {(hair === 'short' || hair === 'bun') && <path d="M64 46a27 25 0 0 1 54 0q2 10-4 14H68q-6-5-4-14z" fill={colour} />}
      {hijab && <path d="M61 56a30 31 0 0 1 60 0q0 18 7 34-14 14-37 14T54 90q7-16 7-34z" fill={colour} />}
      {hair === 'low' && <path d="M67.500 53a23.500 23.500 0 0 1 47 0z" fill={colour} />}
      <circle cx="91" cy={hijab ? 57 : 55} r={hijab ? 20 : 22} fill={skin} />
      {hair === 'low' && <path d="M69.500 49a22 22 0 0 1 43 0q-21-9-43 0z" fill={colour} />}
      {!hijab && hair !== 'low' && <path d="M68 50q6-17 24-16 17 0 22 16-10-8-22-8-14 0-24 8z" fill={colour} />}
      <g className="eyes" fill="#1d1512">
        <circle cx="83" cy="55" r="2.900" /><circle cx="100" cy="55" r="2.900" />
      </g>
      {(mood === 'worried' || mood === 'stuck') && <path d="M77 49l8-4M106 49l-8-4" stroke="#1d1512" strokeWidth="2.500" strokeLinecap="round" transform="translate(0 -1)" />}
      <path d={MOUTH[mood]} stroke="#1d1512" strokeWidth="3" fill="none" strokeLinecap="round" />
      {mood === 'proud' && (
        <g className="cap">
          <path d="M72 32v10q19 8 38 0V32z" fill="#2a3a8f" />
          <path d="M55 29 91 14l36 15-36 15z" fill="#1a2350" />
          <path d="M91 29l25 5v15" fill="none" stroke="#ffd84d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="116" cy="51" r="4" fill="#ffd84d" />
        </g>
      )}
      {/* Coins sit between the student and the hull, so they really land inside. */}
      {coins !== undefined && (
        <g key={coins} className="gift">
          {[0, 1, 2].map((i) => (
            <g key={i} transform="translate(162 142)">
              <g className="fall" style={{ animationDelay: `${i * COIN_GAP}ms` }}>
                <g className="spin" style={{ animationDelay: `${i * COIN_GAP}ms` }}>
                  <circle r="14" fill="#ffd84d" stroke="#d9a520" strokeWidth="3" />
                  <text y="1" textAnchor="middle" dominantBaseline="central" fontSize={symbol.length > 2 ? 9 : symbol.length > 1 ? 12 : 16} fontWeight="800" fill="#7a4f00">{symbol}</text>
                </g>
              </g>
            </g>
          ))}
        </g>
      )}
      {/* hull */}
      <path d="M6 88 70 116h100l64-28-40 84H46z" fill="#e3f9e6" />
      <path d="M6 88 70 116 46 172zM234 88l-64 28 24 56z" fill="#b5e3c3" />
      <path d="M78 125h84l14 38H64z" fill="none" stroke="#5fb98a" strokeWidth="2.500" />
      <circle cx="120" cy="144" r="16" fill="#5fb98a" />
      <text x="120" y="145" textAnchor="middle" dominantBaseline="central" fontSize={symbol.length > 2 ? 11 : symbol.length > 1 ? 15 : 20} fontWeight="800" fill="#fff">{symbol}</text>
    </svg>
  );
}
