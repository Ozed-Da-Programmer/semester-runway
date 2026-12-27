import { useSyncExternalStore } from 'react';
import { RATE } from './music';

/* Every sound is made here from tones and noise, so there are no audio files. */
export type Sound = 'coin' | 'splash' | 'storm' | 'win' | 'lost';
export interface Setting {
  /** 0 to 1. */
  volume: number;
  muted: boolean;
}

const KEY = 'semester-runway-volume', OLD_KEY = 'semester-runway-sound';
/** Low on purpose: it should sit behind the app, not on top of it. */
const QUIET: Setting = { volume: 0.4, muted: false };
const MUSIC = 0.36;

function makeMusic(): Promise<Float32Array<ArrayBuffer>> {
  const w = new Worker(new URL('./music.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<Float32Array<ArrayBuffer>>((done, failed) => {
    w.onmessage = (e) => done(e.data);
    w.onerror = failed;
    w.postMessage(null);
  }).finally(() => w.terminate());
}

function load(): Setting {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Setting | null;
    if (s && s.volume >= 0 && s.volume <= 1) return { volume: s.volume, muted: !!s.muted };
    // Anyone who had turned sound off keeps it off.
    if (localStorage.getItem(OLD_KEY) === 'off') return { ...QUIET, muted: true };
  } catch { /* nothing saved, or storage is blocked */ }
  return QUIET;
}
let setting = load();
let audio: AudioContext | null = null, out: GainNode | null = null;
let touched = false, music: 'none' | 'making' | 'playing' = 'none';
const listeners = new Set<() => void>();

const silent = () => setting.muted || setting.volume === 0;
/** Ears hear loudness on a curve, so the slider follows one too. */
const level = () => (silent() ? 0 : setting.volume ** 2 * 2.5);

/** Starts, stops or changes the sound to match the setting. Browsers only allow it after the first tap. */
function update() {
  if (!touched) return;
  try {
    if (silent() || document.hidden) {
      audio?.suspend().catch(() => {});
      return;
    }
    if (!audio) {
      audio = new AudioContext();
      out = audio.createGain();
      out.gain.value = 0;
      out.connect(audio.destination);
    }
    audio.resume().catch(() => {});
    out!.gain.setTargetAtTime(level(), audio.currentTime, 0.12);
    if (music === 'none') {
      music = 'making';
      // Whatever was just tapped goes first. The music can wait a moment.
      new Promise((go) => setTimeout(go, 1500)).then(makeMusic).then((tune) => {
        const loop = audio!.createBuffer(1, tune.length, RATE);
        loop.copyToChannel(tune, 0);
        const s = audio!.createBufferSource(), g = audio!.createGain(), t = audio!.currentTime;
        s.buffer = loop;
        s.loop = true;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(MUSIC, t + 1.5);
        s.connect(g).connect(out!);
        s.start();
        music = 'playing';
      }).catch(() => { /* the app carries on without music */ });
    }
  } catch { /* No sound on this device. The app carries on without it. */ }
}
const wake = () => {
  if (touched) return;
  touched = true;
  update();
};
addEventListener('click', wake, true);
addEventListener('keydown', wake, true);
document.addEventListener('visibilitychange', update);

function tone(c: AudioContext, hz: number, at: number, long: number, loud: number, type: OscillatorType = 'sine', to = hz, attack = 0.02) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(loud, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(out!);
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
  s.connect(f).connect(g).connect(out!);
  s.start();
}
/** All the notes fit the key of the music, so nothing clashes with it. */
const MAKE: Record<Sound, (c: AudioContext) => void> = {
  // One soft, low note as each coin lands.
  coin: (c) => [392, 440, 523].forEach((hz, i) => tone(c, hz, 0.5 + i * 0.18, 0.4, 0.07)),
  splash: (c) => noise(c, 0.5, 0.03, 900, 220),
  storm: (c) => { noise(c, 1.2, 0.16, 360, 60); tone(c, 72, 0, 0.8, 0.09, 'triangle', 38); },
  win: (c) => [523, 659, 784, 1047].forEach((hz, i) => tone(c, hz, i * 0.14, i === 3 ? 1.1 : 0.4, 0.11)),
  lost: (c) => [392, 330, 262].forEach((hz, i) => tone(c, hz, i * 0.24, i === 2 ? 1 : 0.4, 0.1)),
};

export function play(sound: Sound) {
  if (!touched || silent() || document.hidden) return;
  update();
  try { if (audio && out) MAKE[sound](audio); } catch { /* No sound on this device. */ }
}

function change(next: Partial<Setting>) {
  setting = { ...setting, ...next };
  try { localStorage.setItem(KEY, JSON.stringify(setting)); } catch { /* not remembered */ }
  listeners.forEach((f) => f());
  touched = true;
  update();
}
export function useSound(): [Setting, (next: Partial<Setting>) => void] {
  return [useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => setting), change];
}
