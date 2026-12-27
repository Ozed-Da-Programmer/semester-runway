import { useEffect, useRef, useState } from 'react';
import type { Moves } from '../model/choices';
import { drawPicture } from './picture';
import { shareWords } from './words';

interface Props {
  before: number;
  out: number;
  risk: number;
  moves: Moves;
  className: string;
}
interface Picture {
  file: File;
  url: string;
}

/** Makes a picture of the result to post or send. */
export function Share({ before, out, risk, moves, className }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picture, setPicture] = useState<Picture | null>(null);
  const [says, setSays] = useState('');
  const words = shareWords(before, out, moves);
  const link = location.origin + location.pathname;
  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture.url); }, [picture]);

  const open = async () => {
    setPicture(null);
    setSays('Drawing your picture…');
    dialog.current?.showModal();
    dialog.current?.focus();
    try {
      const blob = await drawPicture(words, risk, link.replace(/^https?:\/\//, '').replace(/\/$/, ''));
      setPicture({ file: new File([blob], 'my-semester.png', { type: 'image/png' }), url: URL.createObjectURL(blob) });
      setSays('');
    } catch {
      setSays('The picture could not be made. You can still copy the link.');
    }
  };
  const send = async () => {
    try {
      await navigator.share({ files: [picture!.file], text: `Will your money last the semester? ${link}` });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setSays('Sharing did not work here. Save the picture instead.');
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setSays('Link copied.');
    } catch {
      setSays(link);
    }
  };
  const canSend = !!picture && !!navigator.canShare?.({ files: [picture.file] });

  return <>
    <button className={className} onClick={open}>Share my result</button>
    <dialog ref={dialog} className="share" tabIndex={-1} aria-label="Share my result" onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }}>
      <div>
        {picture && <img src={picture.url} width="1080" height="1350" alt={`${words.headline.join(' ').trim()}. ${words.steps.join('. ')}`} />}
        <p className="small">Your money amounts are not on this picture.</p>
        <p role="status">{says}</p>
        <div className="share-buttons">
          {canSend && <button className="primary" onClick={send}>Share picture</button>}
          {picture && <a className={canSend ? 'plain' : 'primary'} href={picture.url} download="my-semester.png">Save picture</a>}
          <button className="plain" onClick={copy}>Copy link</button>
          <button className="plain" onClick={() => dialog.current?.close()}>Close</button>
        </div>
      </div>
    </dialog>
  </>;
}
