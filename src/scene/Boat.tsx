export type Mood = 'happy' | 'proud' | 'worried' | 'stuck';

const MOUTH: Record<Mood, string> = {
  happy: 'M82 66q9 10 18 0',
  proud: 'M81 65q10 13 20 0',
  worried: 'M84 69h14',
  stuck: 'M83 72q8-8 16 0',
};

/** A student in a paper boat folded from a banknote in their own currency. */
export function Boat({ symbol, mood }: { symbol: string; mood: Mood }) {
  return (
    <svg viewBox="0 0 240 180" className={`boat ${mood === 'proud' ? 'happy' : mood}`} aria-hidden="true">
      {/* sail */}
      <path d="M134 14 196 112H92z" fill="#f3fff4" />
      <path d="M134 14 196 112h-62z" fill="#c4ebcf" />
      <path d="M134 40 170 98h-60z" fill="none" stroke="#5fb98a" strokeWidth="2.500" />
      {/* student: bag, body, arm, head */}
      <rect x="46" y="76" width="34" height="46" rx="12" fill="#2a3a8f" />
      <path d="M58 130V104q0-22 22-22h22q22 0 22 22v26z" fill="#ff5c35" />
      <path d="M72 84q3 14 1 40" stroke="#2a3a8f" strokeWidth="7" fill="none" strokeLinecap="round" />
      <g className="wave">
        <path d="M116 100q18-4 24-28" stroke="#ff5c35" strokeWidth="15" fill="none" strokeLinecap="round" />
        <circle cx="141" cy="64" r="8.500" fill="#8b5637" />
      </g>
      <rect x="83" y="68" width="16" height="18" rx="7" fill="#754528" />
      <path d="M64 46a27 25 0 0 1 54 0q2 10-4 14H68q-6-5-4-14z" fill="#1d1512" />
      <circle cx="91" cy="55" r="22" fill="#8b5637" />
      <path d="M68 50q6-17 24-16 17 0 22 16-10-8-22-8-14 0-24 8z" fill="#1d1512" />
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
      {/* hull */}
      <path d="M6 88 70 116h100l64-28-40 84H46z" fill="#e3f9e6" />
      <path d="M6 88 70 116 46 172zM234 88l-64 28 24 56z" fill="#b5e3c3" />
      <path d="M78 125h84l14 38H64z" fill="none" stroke="#5fb98a" strokeWidth="2.500" />
      <circle cx="120" cy="144" r="16" fill="#5fb98a" />
      <text x="120" y="145" textAnchor="middle" dominantBaseline="central" fontSize={symbol.length > 2 ? 11 : symbol.length > 1 ? 15 : 20} fontWeight="800" fill="#fff">{symbol}</text>
    </svg>
  );
}
