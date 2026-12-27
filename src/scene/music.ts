/*
 * The background music: original tunes written for this app and worked out from
 * plain maths, one sample at a time. No recordings, so nobody else's copyright.
 */
export const RATE = 32000;
export type Tune = 'ukulele' | 'island' | 'cheeky';

const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);

/** A place to add notes. Anything past the end wraps to the start, so the loop has no gap. */
class Loop {
  readonly out: Float32Array;
  private seed = 7;
  constructor(seconds: number) { this.out = new Float32Array(Math.round(seconds * RATE)); }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2 ** 31 - 1; }
  private made = new Map<string, Float32Array>();
  /** Each different note is worked out once, then reused. That keeps it quick on slow phones. */
  private add(name: string, at: number, loud: number, long: number, f: (t: number) => number) {
    let note = this.made.get(name);
    if (!note) {
      const n = Math.round(long * RATE);
      // The last few milliseconds fade, so no note ends in a click.
      note = new Float32Array(n).map((_, i) => f(i / RATE) * Math.min(1, (n - i) / 160));
      this.made.set(name, note);
    }
    const size = this.out.length;
    for (let i = 0, to = Math.round(at * RATE) % size; i < note.length; i++, to = to + 1 === size ? 0 : to + 1) this.out[to]! += note[i]! * loud;
  }
  /** A plucked string: a burst of noise going round and round, getting softer. */
  string(key: number, at: number, loud: number, long: number, bright = 0.5) {
    const period = RATE / hz(key) - 0.5, size = Math.floor(period), rest = period - size, tune = (1 - rest) / (1 + rest);
    const line = new Float32Array(size);
    let soft = 0, mean = 0;
    for (let i = 0; i < size; i++) { soft += (this.noise() - soft) * bright; line[i] = soft; mean += soft / size; }
    let top = 0;
    for (let i = 0; i < size; i++) { line[i]! -= mean; top = Math.max(top, Math.abs(line[i]!)); }
    const keep = 0.001 ** (1 / (hz(key) * long * 1.5));
    let at0 = 0, before = 0, x1 = 0, y1 = 0;
    this.add(`string ${key} ${long} ${bright}`, at, loud, long, (t) => {
      const now = line[at0]!, x = (now + before) * 0.5 * keep, y = tune * x + x1 - tune * y1;
      before = now; x1 = x; y1 = y;
      line[at0] = y;
      at0 = (at0 + 1) % size;
      return (now / top) * Math.min(1, t * 900);
    });
  }
  /** A struck bar or drum: a few pure tones, each fading at its own speed. */
  struck(key: number, at: number, loud: number, long: number, parts: [number, number, number][]) {
    const w = 2 * Math.PI * hz(key);
    this.add(`struck ${key} ${long} ${parts}`, at, loud, long, (t) => {
      let s = 0;
      for (const [ratio, amount, fade] of parts) s += amount * Math.sin(w * ratio * t) * Math.exp(-t * fade);
      return s * Math.min(1, t * 400);
    });
  }
  marimba(key: number, at: number, loud: number) { this.struck(key, at, loud, 0.7, [[1, 1, 7], [3.93, 0.22, 22], [9.2, 0.04, 60]]); }
  steel(key: number, at: number, loud: number) { this.struck(key, at, loud, 1.1, [[1, 1, 5], [2.003, 0.55, 7], [3.01, 0.2, 11], [4.02, 0.07, 18]]); }
  bass(key: number, at: number, loud: number, long = 0.4) { this.struck(key, at, loud, long, [[1, 1, 5], [2, 0.5, 7], [3, 0.2, 10]]); }
  /** Shaker, or a softer, lower clap. */
  shake(at: number, loud: number, long = 0.05) {
    let last = 0;
    this.add('shake', at, loud, long, (t) => { const n = this.noise(), s = n - last; last = n; return s * 0.5 * Math.exp(-t * 70) * Math.min(1, t * 500); });
  }
  clap(at: number, loud: number) {
    let a = 0, b = 0;
    this.add('clap', at, loud, 0.16, (t) => { a += (this.noise() - a) * 0.38; b += (a - b) * 0.12; return (a - b) * Math.exp(-t * 34) * Math.min(1, t * 400); });
  }
  kick(at: number, loud: number) { this.add('kick', at, loud, 0.22, (t) => Math.sin(2 * Math.PI * (58 * t + 2.2 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 17) * Math.min(1, t * 500)); }
  wood(key: number, at: number, loud: number) { this.struck(key, at, loud, 0.12, [[1, 1, 45], [2.7, 0.3, 80]]); }
  /** Evens out the level, and rounds off any sharp peak. */
  finish(level: number) {
    let sum = 0;
    for (const x of this.out) sum += x * x;
    const by = level / Math.sqrt(sum / this.out.length || 1);
    for (let i = 0; i < this.out.length; i++) this.out[i] = Math.tanh(this.out[i]! * by * 1.1) / 1.1;
    return this.out;
  }
}

const C = [60, 64, 67, 72], Am = [60, 64, 69, 72], F = [60, 65, 69, 72], G = [59, 62, 67, 71], Dm = [62, 65, 69, 74];
/** One line per bar: "step:note step:note", counting eight steps to a bar. */
const read = (bars: string[]) => bars.map((b) => b.split(' ').filter(Boolean).map((x) => x.split(':').map(Number) as [number, number]));

function ukulele() {
  const beat = 60 / 112, l = new Loop(16 * 4 * beat), swing = 0.61;
  const at = (bar: number, step: number) => (bar * 4 + Math.floor(step / 2) + (step % 2 ? swing : 0)) * beat;
  const chords = [C, Am, F, G, C, Am, F, C, F, C, F, C, Am, Dm, F, C], roots = [48, 45, 41, 43, 48, 45, 41, 48, 41, 48, 41, 48, 45, 50, 41, 48];
  const tune = read(['0:76 2:79 3:79 5:76 7:74', '0:72 2:74 3:76', '0:69 1:72 3:72 4:69 6:72', '0:74 2:74 3:76 5:74', '0:76 2:79 3:79 5:76 7:74', '0:72 2:74 3:76 5:79 6:81', '0:81 1:79 3:76 4:74 6:71', '0:72 2:67 4:72',
    '0:81 2:81 3:79 5:81', '0:79 2:76', '0:81 2:81 3:79 5:81', '0:79 3:76 5:79', '0:76 2:76 3:74 5:72', '0:74 2:77 3:76 5:74', '0:72 1:74 3:76 4:74 6:71', '0:72 2:67 4:72']);
  for (let bar = 0; bar < 16; bar++) {
    const half = bar === 6 || bar === 14;
    // Down, down-up, up-down-up: the usual happy ukulele strum.
    for (const [step, up, loud] of [[0, 0, 1], [2, 0, 0.8], [3, 1, 0.55], [5, 1, 0.7], [6, 0, 0.75], [7, 1, 0.5]] as const) {
      const now = half && step >= 4 ? G : chords[bar]!, notes = up ? [...now].reverse().slice(0, 3) : now;
      notes.forEach((k, i) => l.string(k, at(bar, step) + i * 0.011, 0.085 * loud, 0.55, 0.55));
    }
    l.bass(roots[bar]!, at(bar, 0), 0.17); l.bass(half ? 43 : roots[bar]! + (bar % 2 ? 0 : 7), at(bar, 4), 0.14);
    l.kick(at(bar, 0), 0.16); l.kick(at(bar, 4), 0.12); l.clap(at(bar, 2), 0.32); l.clap(at(bar, 6), 0.32);
    for (let s = 1; s < 8; s += 2) l.shake(at(bar, s), 0.045);
    for (const [step, key] of tune[bar]!) { l.marimba(key, at(bar, step), 0.2); l.marimba(key - 12, at(bar, step), 0.07); }
  }
  return l.finish(0.12);
}

function island() {
  const beat = 60 / 106, l = new Loop(16 * 4 * beat), at = (bar: number, step: number) => (bar * 4 + step / 2) * beat;
  const chords = [C, F, G, C, C, F, G, C, Am, F, C, G, Am, F, G, C], roots = [48, 41, 43, 48, 48, 41, 43, 48, 45, 41, 48, 43, 45, 41, 43, 48];
  const tune = read(['0:67 1:72 3:76 4:74 6:76', '0:72 1:77 3:81 4:79 6:77', '0:79 3:77 4:74 6:71', '0:72 3:76 6:72', '0:67 1:72 3:76 4:74 6:76', '0:72 1:77 3:81 4:79 6:77', '0:79 1:79 3:81 4:79 6:74', '0:76 3:72',
    '0:76 3:76 4:74 6:72', '0:69 3:72 6:77', '0:76 3:76 4:74 6:76', '0:74 3:79', '0:76 3:76 4:77 6:76', '0:72 3:77 4:81 6:77', '0:79 1:77 3:74 4:71 6:74', '0:72 3:67']);
  for (let bar = 0; bar < 16; bar++) {
    // The bass skips along, and the strings answer between the beats.
    l.bass(roots[bar]!, at(bar, 0), 0.19); l.bass(roots[bar]! + 7, at(bar, 3), 0.14); l.bass(roots[bar]!, at(bar, 6), 0.15);
    for (const s of [1, 3, 5, 7]) chords[bar]!.slice(0, 3).forEach((k, i) => l.string(k + 12, at(bar, s) + i * 0.006, s % 4 === 1 ? 0.05 : 0.065, 0.22, 0.5));
    for (let s = 0; s < 8; s++) l.shake(at(bar, s), s % 2 ? 0.05 : 0.028);
    l.kick(at(bar, 0), 0.17); l.kick(at(bar, 4), 0.15); l.clap(at(bar, 3), 0.18); l.clap(at(bar, 6), 0.22);
    if (bar % 4 === 3) { l.wood(79, at(bar, 5), 0.07); l.wood(84, at(bar, 6), 0.07); l.wood(79, at(bar, 7), 0.07); }
    for (const [step, key] of tune[bar]!) l.steel(key, at(bar, step), 0.17);
  }
  return l.finish(0.12);
}

function cheeky() {
  const beat = 60 / 120, l = new Loop(16 * 4 * beat), at = (bar: number, step: number) => (bar * 4 + Math.floor(step / 2) + (step % 2 ? 0.58 : 0)) * beat;
  const A7 = [61, 64, 67], G7 = [59, 65, 67], Fd = [60, 63, 66], c = C.slice(0, 3), d = Dm.slice(0, 3), f = F.slice(0, 3);
  const chords = [c, A7, d, G7, c, A7, d, c, f, Fd, c, A7, d, G7, c, G7], roots = [48, 45, 50, 43, 48, 45, 50, 48, 41, 42, 43, 45, 50, 43, 48, 43];
  const tune = read(['0:76 1:75 2:76 4:79', '0:76 2:73 4:69', '0:77 1:76 2:77 4:81', '0:77 2:74 4:71', '0:76 1:75 2:76 4:79', '0:81 2:79 4:76 5:73', '0:74 1:77 2:81 4:79 6:71', '0:72 2:67 4:72',
    '0:81 2:81 3:80 4:81 6:84', '0:81 2:78 4:75', '0:76 2:76 3:75 4:76 6:79', '0:76 2:73', '0:74 1:77 2:81 3:77 4:74', '0:71 1:74 2:77 3:74 4:71', '0:72 2:76 4:79', '0:77 2:74 4:71']);
  for (let bar = 0; bar < 16; bar++) {
    const last = bar === 6;
    // Oom-pah, on tiptoe.
    l.bass(roots[bar]!, at(bar, 0), 0.15, 0.26); l.bass(last ? 43 : roots[bar]! - (roots[bar]! > 46 ? 5 : -7), at(bar, 4), 0.13, 0.26);
    for (const s of [2, 6]) (last && s === 6 ? G7 : chords[bar]!).forEach((k, i) => l.string(k, at(bar, s) + i * 0.005, 0.075, 0.2, 0.35));
    l.wood(76, at(bar, 2), 0.06); l.wood(72, at(bar, 6), 0.06); if (bar % 4 === 3) l.wood(79, at(bar, 7), 0.06);
    for (const s of [1, 3, 5, 7]) l.shake(at(bar, s), 0.022);
    for (const [step, key] of tune[bar]!) { l.string(key, at(bar, step), 0.2, 0.32, 0.42); l.marimba(key, at(bar, step), 0.12); }
  }
  return l.finish(0.12);
}

export const compose = (tune: Tune): Float32Array => ({ ukulele, island, cheeky })[tune]();
