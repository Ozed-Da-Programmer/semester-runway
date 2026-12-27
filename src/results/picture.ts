import type { Words } from './words';

const W = 1080, H = 1350, INK = '#1a2350', EDGE = 72;
const font = (size: number, weight = 850) => `${weight} ${size}px 'Gabarito Variable', system-ui, sans-serif`;

/** A drawing from the screen, such as the boat with the student's face as it is now. */
async function imageOf(what: '.boat' | '.island', wide: number, high: number): Promise<HTMLImageElement> {
  const svg = document.querySelector(what)!.cloneNode(true) as SVGElement;
  svg.querySelector('.gift')?.remove();
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', String(wide));
  svg.setAttribute('height', String(high));
  svg.setAttribute('overflow', 'visible');
  svg.setAttribute('font-family', 'system-ui, sans-serif');
  // The stylesheet lowers the arm when worried. A picture has no stylesheet.
  if (what === '.boat' && !svg.classList.contains('happy')) svg.querySelector('.wave')!.setAttribute('transform', 'rotate(62 116 100)');
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  await img.decode();
  return img;
}

/** Draws the picture on this device. Nothing is uploaded. */
export async function drawPicture(words: Words, risk: number, address: string): Promise<Blob> {
  const [boat, island] = await Promise.all([imageOf('.boat', 960, 720), imageOf('.island', 960, 680), document.fonts.load(font(90)), document.fonts.load(font(40, 700))]);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  const safe = risk <= 0.1;
  c.fillStyle = safe ? '#8ad2ff' : risk < 0.5 ? '#ffc27a' : '#ff9f7c';
  c.fillRect(0, 0, W, H);

  c.textBaseline = 'alphabetic';
  c.fillStyle = INK; c.font = font(42, 800);
  c.fillText('Semester Runway', EDGE, 112);

  // Headline, wrapped by hand. The highlighted part never splits.
  const [a, mid, b] = words.headline, size = a.length > 40 ? 88 : 108, line = size * 1.1;
  c.font = font(size);
  const space = c.measureText(' ').width, parts = [...a.split(' ').map((t) => [t, false] as const), [mid, true] as const, ...b.split(' ').filter(Boolean).map((t) => [t, false] as const)];
  let x = EDGE, y = 250;
  for (const [text, lit] of parts) {
    const pad = lit ? size * 0.18 : 0, w = c.measureText(text).width + pad * 2;
    if (x > EDGE && x + w > W - EDGE) { x = EDGE; y += line; }
    if (lit) {
      c.fillStyle = safe ? '#066344' : '#b3271a';
      c.beginPath(); c.roundRect(x, y - size * 0.83, w, size * 1.08, size * 0.2); c.fill();
    }
    c.fillStyle = lit ? '#fff' : INK;
    c.fillText(text, x + pad, y);
    x += w + space;
  }

  // What the plan asks for.
  c.font = font(38, 700);
  x = EDGE; y += 52;
  for (const s of words.steps) {
    const w = c.measureText(s).width + 48;
    if (x > EDGE && x + w > W - EDGE) { x = EDGE; y += 84; }
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, w, 70, 24); c.fill();
    c.fillStyle = INK; c.fillText(s, x + 24, y + 48);
    x += w + 14;
  }

  // Sea and boat. More risk, lower water.
  const top = 1040 + risk * 60;
  c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(220, top - 60, 140, 0, 7); c.fill();
  const wave = (lift: number, shift: number, colour: string | CanvasGradient) => {
    c.beginPath(); c.moveTo(0, H);
    for (let i = 0; i <= W; i += 12) c.lineTo(i, top - lift + Math.sin(i / 150 + shift) * 16);
    c.lineTo(W, H); c.fillStyle = colour; c.fill();
  };
  // A safe plan reaches the island.
  if (safe) c.drawImage(island, 40, top - 270, 400, 283);
  wave(26, 2.4, '#3fc48d');
  // Shrink the boat if a long plan needs the room.
  const room = top - (words.steps.length ? y + 90 : y + 40), high = Math.min(390, Math.max(240, room / 0.86)), wide = high * (4 / 3);
  c.drawImage(boat, W - EDGE - wide + 20, top - high * 0.86, wide, high);
  const deep = c.createLinearGradient(0, top, 0, H);
  deep.addColorStop(0, '#0a7f57'); deep.addColorStop(1, '#04603f');
  wave(0, 0, deep);

  c.fillStyle = '#fff';
  c.font = font(50, 800); c.fillText('Will your money last the semester?', EDGE, H - 116);
  // Shrink a long address to fit.
  c.font = font(34, 600);
  c.font = font(Math.min(34, (34 * (W - 2 * EDGE)) / c.measureText(address).width), 600);
  c.fillText(address, EDGE, H - 62);

  return new Promise((ok, no) => canvas.toBlob((blob) => (blob ? ok(blob) : no(new Error('No picture'))), 'image/png'));
}
