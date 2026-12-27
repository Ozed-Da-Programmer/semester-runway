import { useEffect, useId, useRef, useState } from 'react';
import { useSound } from './sound';

/** Opens a small panel with the volume and a mute button. */
export function SoundButton() {
  const [{ volume, muted }, change] = useSound();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), id = useId();
  const on = !muted && volume > 0, percent = Math.round(volume * 100);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    addEventListener('pointerdown', away);
    addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', key); };
  }, [open]);

  return (
    <div className="sound-box" ref={box}>
      <button ref={button} type="button" className={on ? 'sound on' : 'sound'} aria-expanded={open} aria-label={on ? 'Sound' : 'Sound, off'} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z" fill="currentColor" />
          {on ? <path d={volume > 0.5 ? 'M15.500 9q2 3 0 6M18.500 6.500q4 5.500 0 11' : 'M15.500 9q2 3 0 6'} /> : <path d="M16 9.500l5 5M21 9.500l-5 5" />}
        </svg>
      </button>
      {open && (
        <div className="sound-panel">
          <label htmlFor={id}>Volume</label>
          <output htmlFor={id}>{on ? `${percent}%` : 'Off'}</output>
          <input id={id} type="range" min={0} max={100} step={5} value={muted ? 0 : percent} aria-valuetext={on ? `${percent}%` : 'Off'}
            style={{ '--at': muted ? 0 : volume } as React.CSSProperties} onChange={(e) => change({ volume: Number(e.target.value) / 100, muted: false })} />
          <button type="button" className="second" onClick={() => change(on ? { muted: true } : { muted: false, volume: volume || 0.4 })}>{on ? 'Mute' : 'Turn on'}</button>
        </div>
      )}
    </div>
  );
}
