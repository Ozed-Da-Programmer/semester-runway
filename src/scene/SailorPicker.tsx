import { useRef, useState } from 'react';
import { Boat } from './Boat';
import { COLOURS, HAIRS, randomSailor, SKINS, TOPS, type Sailor } from './sailor';

interface Props {
  symbol: string;
  sailor: Sailor;
  onChange: (s: Sailor) => void;
}

/** Lets students put themselves in the boat. */
export function SailorPicker({ symbol, sailor, onChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const row = (label: string, part: keyof Sailor, options: [string, string][], words = false) => (
    <fieldset className={words ? 'chips' : 'swatches'}>
      <legend>{label}</legend>
      <div>
        {options.map(([value, name]) => (
          <label key={value}>
            <input type="radio" name={part} aria-label={name} checked={sailor[part] === value} onChange={() => onChange({ ...sailor, [part]: value })} />
            <span aria-hidden="true" style={words ? undefined : { background: value }}>{words ? name : ''}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
  return <>
    <button type="button" className="my-sailor" onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
      <i style={{ background: sailor.skin, borderColor: sailor.colour }} />Make it you
    </button>
    <dialog ref={dialog} className="picker" aria-label="Make it you" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }}>
      {open && (
        <div>
          <div className="picker-look"><Boat symbol={symbol} mood="happy" sailor={sailor} /></div>
          {row('Skin', 'skin', SKINS.map((s, i) => [s, `Skin tone ${i + 1}`]))}
          {row('Hair', 'hair', Object.entries(HAIRS), true)}
          {row(sailor.hair === 'hijab' ? 'Hijab colour' : 'Hair colour', 'colour', Object.entries(COLOURS))}
          {row('Top', 'top', Object.entries(TOPS))}
          <div className="picker-end">
            <button type="button" className="plain" onClick={() => onChange(randomSailor())}>Surprise me</button>
            <button type="button" className="primary" onClick={() => dialog.current?.close()}>Done</button>
          </div>
        </div>
      )}
    </dialog>
  </>;
}
