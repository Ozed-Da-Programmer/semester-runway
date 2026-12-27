import { useSyncExternalStore } from 'react';

/* Every sound is made here from tones and noise, so there are no audio files. */
export type Sound = 'coin' | 'splash' | 'storm' | 'win' | 'lost';

const KEY = 'semester-runway-sound';
let on = false;
try { on = localStorage.getItem(KEY) === 'on'; } catch { /* storage is blocked */ }
let audio: AudioContext | null = null;
const listeners = new Set<() => void>();

function tone(c: AudioContext, hz: number, at: number, long: number, loud: number, type: OscillatorType = 'sine', to = hz) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(loud, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + long + 0.02);
}
function noise(c: AudioContext, long: number, loud: number, from: number, to: number) {
  const data = c.createBuffer(1, Math.ceil(c.sampleRate * long), c.sampleRate), ch = data.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = data; f.type = 'lowpass';
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(loud, t + long * 0.15);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  s.connect(f).connect(g).connect(c.destination);
  s.start();
}
const MAKE: Record<Sound, (c: AudioContext) => void> = {
  coin: (c) => [0.14, 0.32, 0.5].forEach((t, i) => { tone(c, 1180 + i * 130, 0.38 + t, 0.09, 0.07); tone(c, 1760 + i * 190, 0.42 + t, 0.22, 0.06); }),
  splash: (c) => noise(c, 0.42, 0.05, 1500, 260),
  storm: (c) => { noise(c, 1.1, 0.32, 420, 60); tone(c, 72, 0, 0.8, 0.16, 'triangle', 38); },
  win: (c) => [523, 659, 784, 1047].forEach((hz, i) => tone(c, hz, i * 0.12, i === 3 ? 0.7 : 0.24, 0.1, 'triangle')),
  lost: (c) => [392, 330, 262].forEach((hz, i) => tone(c, hz, i * 0.2, i === 2 ? 0.7 : 0.26, 0.1, 'triangle', hz * 0.94)),
};

export function play(sound: Sound) {
  // Browsers only allow sound after the first tap.
  if (!on || !navigator.userActivation?.hasBeenActive) return;
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    MAKE[sound](audio);
  } catch { /* No sound on this device. The app carries on without it. */ }
}
function setSound(next: boolean) {
  on = next;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* not remembered */ }
  listeners.forEach((f) => f());
  if (on) play('coin');
  else audio?.suspend().catch(() => {});
}
export function useSound(): [boolean, (on: boolean) => void] {
  return [useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => on), setSound];
}
