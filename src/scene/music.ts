/*
 * The background music: an original, slow 16-bar loop written for this app.
 * It is worked out once from plain tones, then simply repeated, so it needs no
 * download and almost no battery.
 */
const BEAT = 60 / 72, BARS = 16, RATE = 22050, TAIL = 5;
export const LOOP_SECONDS = BARS * 4 * BEAT;

/** Bass note, then the chord above it, as piano key numbers (60 is middle C). One bar each. */
const CHORDS = [
  [36, 52, 55, 59, 62], [45, 52, 55, 60, 64], [41, 53, 57, 60, 64], [43, 55, 59, 62, 64],
  [40, 52, 55, 59, 62], [45, 52, 57, 60, 64], [38, 53, 57, 60, 64], [43, 53, 57, 60, 62],
];
/** The tune: bar, beat, note, loudness. Lots of space is left on purpose. */
const TUNE: [number, number, number, number][] = [
  [0, 0, 76, 1], [0, 1.5, 79, 0.8], [0, 3, 74, 0.7], [1, 0.5, 72, 0.9], [1, 2.5, 76, 0.6],
  [2, 0, 69, 0.9], [2, 1.5, 72, 0.8], [2, 3, 76, 0.7], [3, 0.5, 74, 0.9],
  [4, 0, 71, 0.9], [4, 1.5, 74, 0.8], [4, 3, 79, 0.7], [5, 0.5, 76, 0.9], [5, 2.5, 72, 0.6],
  [6, 0, 69, 0.9], [6, 2, 72, 0.7], [7, 0, 74, 0.9],
  [8, 1, 79, 0.8], [8, 2.5, 76, 0.7], [9, 0.5, 81, 0.8], [9, 2.5, 79, 0.6],
  [10, 1, 76, 0.8], [10, 2.5, 72, 0.7], [11, 0.5, 74, 0.9], [11, 3, 71, 0.6],
  [12, 0, 74, 0.9], [12, 1.5, 79, 0.8], [13, 0.5, 76, 0.9], [13, 2.5, 72, 0.7],
  [14, 0, 72, 0.8], [14, 1.5, 69, 0.8], [15, 0, 74, 0.7],
];
const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);

export async function compose(): Promise<AudioBuffer> {
  const c = new OfflineAudioContext(1, Math.ceil((LOOP_SECONDS + TAIL) * RATE), RATE);
  const warm = c.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 2400;
  warm.connect(c.destination);
  // A soft echo gives the tune some air.
  const echo = c.createDelay(2), again = c.createGain(), wet = c.createGain();
  echo.delayTime.value = BEAT * 0.75;
  again.gain.value = 0.32;
  wet.gain.value = 0.28;
  echo.connect(again).connect(echo);
  echo.connect(wet).connect(warm);

  const note = (key: number, at: number, attack: number, long: number, loud: number, type: OscillatorType, airy = false) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.value = hz(key);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + attack);
    g.gain.setTargetAtTime(0, at + attack, (long - attack) / 4);
    o.connect(g).connect(warm);
    if (airy) g.connect(echo);
    o.start(at);
    o.stop(at + long * 1.4);
  };
  for (let bar = 0; bar < BARS; bar++) {
    const at = bar * 4 * BEAT, [bass, ...chord] = CHORDS[bar % CHORDS.length]!;
    note(bass!, at, 0.06, 3.2, 0.06, 'sine');
    note(bass! + 12, at, 0.06, 2.6, 0.045, 'triangle');
    note(bass! + 19, at + 2.5 * BEAT, 0.06, 1.6, 0.03, 'sine');
    chord.forEach((key, i) => {
      // Rolled gently, like fingers on soft keys.
      note(key, at + i * 0.045, 0.09, 3.4, 0.05, 'triangle');
      note(key, at + 2 * BEAT + i * 0.03, 0.12, 2.2, 0.026, 'triangle');
    });
  }
  for (const [bar, beat, key, loud] of TUNE) {
    const at = (bar * 4 + beat) * BEAT;
    note(key, at, 0.025, 1.8, 0.12 * loud, 'sine', true);
    note(key + 12, at, 0.02, 0.6, 0.022 * loud, 'sine', true);
  }

  const long = await c.startRendering(), from = long.getChannelData(0);
  // The end rings on over the start, so the loop has no gap or click.
  const size = Math.round(LOOP_SECONDS * RATE), loop = new AudioBuffer({ length: size, sampleRate: RATE, numberOfChannels: 1 }), to = loop.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < size; i++) {
    to[i] = from[i]! + (from[i + size] ?? 0);
    peak = Math.max(peak, Math.abs(to[i]!));
  }
  for (let i = 0; i < size; i++) to[i]! *= 0.5 / (peak || 1);
  return loop;
}
