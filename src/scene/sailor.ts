/** How the student in the boat looks. Kept in this browser only. */
export const SKINS = ['#f6d3b8', '#e3ac80', '#c08457', '#8b5637', '#54331f'] as const;
export const HAIRS = { short: 'Short', low: 'Low cut', afro: 'Afro', braids: 'Long', bun: 'Bun', hijab: 'Hijab' } as const;
export const COLOURS = { '#1d1512': 'Black', '#6b3f22': 'Brown', '#b5522b': 'Ginger', '#e8c063': 'Blonde', '#7a4fd0': 'Purple', '#1b8f9c': 'Teal' } as const;
export const TOPS = { '#ff5c35': 'Orange', '#ffffff': 'White', '#e0457b': 'Pink', '#7a4fd0': 'Purple', '#1c7ed6': 'Blue', '#2b2f45': 'Black' } as const;

export interface Sailor {
  skin: string;
  hair: keyof typeof HAIRS;
  colour: string;
  top: string;
}
export const FIRST: Sailor = { skin: SKINS[3], hair: 'short', colour: '#1d1512', top: '#ff5c35' };

const KEY = 'semester-runway-sailor';
export function loadSailor(): Sailor {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '') as Sailor;
    if ((SKINS as readonly string[]).includes(s.skin) && s.hair in HAIRS && s.colour in COLOURS && s.top in TOPS) return s;
  } catch { /* nothing saved, or storage is blocked */ }
  return FIRST;
}
export function saveSailor(s: Sailor) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is blocked, so it is simply not remembered */ }
}

const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
export const randomSailor = (): Sailor => ({
  skin: any(SKINS), hair: any(Object.keys(HAIRS) as (keyof typeof HAIRS)[]), colour: any(Object.keys(COLOURS)), top: any(Object.keys(TOPS)),
});
