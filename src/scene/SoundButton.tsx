import { useSound } from './sound';

export function SoundButton() {
  const [on, set] = useSound();
  return (
    <button type="button" className="sound" aria-pressed={on} aria-label="Sound" title={on ? 'Turn sound off' : 'Turn sound on'} onClick={() => set(!on)}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor" />
        {on ? <path d="M15.500 9q2 3 0 6M18.500 6.500q4 5.500 0 11" /> : <path d="M16 9.500l5 5M21 9.500l-5 5" />}
      </svg>
    </button>
  );
}
