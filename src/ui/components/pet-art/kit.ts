import type { PetMood } from '../../../pet/species';

/** Everything here builds SVG markup strings (static, no user input). */
export const INK = '#4a3329';
const DARK = '#2b1d1a';
const GHOST_INK = '#2f2866';
type N = number;

/** Per-species drawing + anchor points (all in the 200x200 box, ground at y=172). */
export interface Animal {
  /** shapes only, no face */
  body: string;
  /** left eye x,y, right eye x,y, eye radius */
  eyes: [N, N, N, N, N];
  /** mouth x,y,width factor (omit for beaked species) */
  mouth?: [N, N, N?];
  /** hat anchor: x, top of head y, head width */
  hat: [N, N, N];
  /** beard anchor: x, chin y, width */
  chin: [N, N, N];
  /** paw position for staff / wand */
  hand: [N, N];
  /** half width of the torso and y of the neck (cape, mud, ghost sheet) */
  half: N;
  neck: N;
  /** main fur colour (paw + ghost sheet) */
  paw: string;
  sheet?: string;
  /** ghost: body is cut off below this y */
  cut?: N;
}

const st = (w: N) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export const E = (cx: N, cy: N, rx: N, ry: N, fill: string, w: N = 3, ex = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${w ? st(w) : ''} ${ex}/>`;
export const C = (cx: N, cy: N, r: N, fill: string, w: N = 3) => E(cx, cy, r, r, fill, w);
export const R = (x: N, y: N, w: N, h: N, r: N, fill: string, sw: N = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${sw ? st(sw) : ''}/>`;
export const P = (d: string, fill: string, w: N = 3, ex = '') =>
  `<path d="${d}" fill="${fill}" ${w ? st(w) : ''} ${ex}/>`;
export const L = (d: string, color = INK, w: N = 3, ex = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`;
/** outlined stroke ("tube"): tails, arms, gills */
export const tube = (d: string, w: N, fill: string, ow = 6) => L(d, INK, w + ow) + L(d, fill, w);
/** union of ellipses/circles with one clean outline (wool, clouds) */
export const U = (shapes: N[][], fill: string) =>
  shapes.map((s) => E(s[0], s[1], s[2], s[3] ?? s[2], fill, 6)).join('') +
  shapes.map((s) => E(s[0], s[1], s[2], s[3] ?? s[2], fill, 0)).join('');
/** draw in local coordinates around (x,y), rotated */
export const rot = (x: N, y: N, a: N, inner: string) => `<g transform="translate(${x} ${y}) rotate(${a})">${inner}</g>`;
export const mir = (inner: string) => `<g transform="translate(200 0) scale(-1 1)">${inner}</g>`;
/** draw the left half, get both */
export const sym = (inner: string) => inner + mir(inner);
export const hex = (x: N, y: N, r: N) =>
  'M' + [0, 1, 2, 3, 4, 5].map((i) => `${(x + r * Math.cos((i * Math.PI) / 3)).toFixed(1)} ${(y + r * Math.sin((i * Math.PI) / 3)).toFixed(1)}`).join('L') + 'Z';

export const heart = (x: N, y: N, s: N, fill: string, ex = '') =>
  `<path d="M${x} ${y + s * 0.9}C${x - s * 1.7} ${y - s * 0.1} ${x - s * 0.8} ${y - s * 1.3} ${x} ${y - s * 0.4}C${x + s * 0.8} ${y - s * 1.3} ${x + s * 1.7} ${y - s * 0.1} ${x} ${y + s * 0.9}Z" fill="${fill}" ${ex}/>`;
export const sparkle = (x: N, y: N, s: N, fill = '#ffd54a') =>
  `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="${fill}" stroke="#e0a100" stroke-width="1.2" stroke-linejoin="round"/>`;

/* ------------------------------------------------------------------ face */

function eye(x: N, y: N, r: N, mood: PetMood) {
  if (mood === 'ghost')
    return E(x, y, r * 1.2, r * 1.6, GHOST_INK, 0) + E(x - r * 0.35, y - r * 0.55, r * 0.33, r * 0.33, '#d9d2ff', 0);
  if (mood === 'loved') return heart(x, y, r * 1.35, '#ef476f') + E(x - r * 0.5, y - r * 0.5, r * 0.3, r * 0.3, '#fff', 0);
  return (
    E(x, y, r, r * 1.12, DARK, 0) +
    E(x - r * 0.32, y - r * 0.38, r * 0.4, r * 0.4, '#fff', 0) +
    E(x + r * 0.3, y + r * 0.38, r * 0.2, r * 0.2, '#fff', 0)
  );
}

const blush = (x: N, y: N, r: N) =>
  E(x + (x < 100 ? -r * 0.7 : r * 0.7), y + r * 2.5, r * 1.5, r * 0.85, '#ff7b9c', 0, 'opacity="0.5"');

export function eyesSvg(a: Animal, mood: PetMood, baby: boolean) {
  const [lx, ly, rx, ry, r0] = a.eyes;
  const r = r0 * (baby ? 1.3 : 1);
  let s = eye(lx, ly, r, mood) + eye(rx, ry, r, mood);
  if (mood === 'loved' || (baby && mood !== 'ghost')) s += blush(lx, ly, r) + blush(rx, ry, r);
  if (mood === 'sad') {
    const b = (x: N, y: N, d: N) => L(`M${x - r * d} ${y - r * 1.7}L${x + r * d} ${y - r * 2.4}`, DARK, 2.5);
    s += b(lx, ly, 1) + L(`M${rx + r} ${ry - r * 1.7}L${rx - r} ${ry - r * 2.4}`, DARK, 2.5);
    s += `<path d="M${rx + r * 0.6} ${ry + r * 1.3}q-${r * 1.1} ${r * 1.7} 0 ${r * 2.2}q${r * 1.1} -${r * 0.5} 0 -${r * 2.2}z" fill="#8fd3ff" stroke="#3b8fd1" stroke-width="1.5"/>`;
  }
  return s;
}

export function mouthSvg(a: Animal, mood: PetMood) {
  if (!a.mouth) return '';
  const [x, y, k = 1] = a.mouth;
  const w = 9 * k;
  switch (mood) {
    case 'happy':
      return P(`M${x - w} ${y}Q${x} ${y + 15}${x + w} ${y}Q${x} ${y + 5}${x - w} ${y}Z`, '#e0566d', 2.5);
    case 'loved':
      return L(`M${x - w} ${y}Q${x} ${y + 11}${x + w} ${y}`, INK, 3);
    case 'hungry':
      return E(x, y + 4, 5 + k, 6.5, '#8a3a46', 2.5);
    case 'sad':
      return L(`M${x - w * 0.9} ${y + 6}Q${x} ${y - 6}${x + w * 0.9} ${y + 6}`, INK, 3);
    case 'dirty':
      return L(`M${x - w * 0.8} ${y + 2}q${w * 0.4} -4 ${w * 0.8} 0q${w * 0.4} 4 ${w * 0.8} 0`, INK, 3);
    default:
      return E(x, y + 5, 5.5, 7.5, GHOST_INK, 0);
  }
}

/* --------------------------------------------------------------- effects */

export function moodFx(mood: PetMood) {
  switch (mood) {
    case 'happy':
      return sparkle(36, 66, 9) + sparkle(166, 46, 12) + sparkle(172, 104, 7);
    case 'loved':
      return heart(160, 54, 9, '#ef476f') + heart(178, 82, 6, '#ff8fab') + heart(36, 62, 7, '#ff8fab') + heart(148, 28, 5, '#ef476f');
    case 'hungry':
      return (
        P('M20 158Q22 176 39 176Q56 176 58 158Z', '#d9774f', 3) +
        E(39, 158, 19, 5.5, '#f0a07a', 3) +
        E(39, 159, 14, 3, '#7a4128', 0)
      );
    case 'dirty': {
      const fly = (x: N, y: N) =>
        L(`M${x + 7} ${y + 5}q6 -6 12 0`, '#8a7a70', 1.6, 'stroke-dasharray="2 3"') +
        E(x - 3, y - 3, 3.2, 1.8, '#fff', 0.8, 'opacity="0.8"') + E(x + 3, y - 3, 3.2, 1.8, '#fff', 0.8, 'opacity="0.8"') +
        E(x, y, 2.6, 2.6, DARK, 0);
      return fly(42, 56) + fly(158, 66) + fly(160, 110);
    }
    default:
      return '';
  }
}

export function mudSvg(a: Animal) {
  const c = '#7a5230';
  const spot = (x: N, y: N, r: N) =>
    E(x, y, r, r * 0.7, c, 0) + E(x + r * 0.7, y - r * 0.3, r * 0.5, r * 0.4, c, 0) + E(x - r * 0.3, y - r * 0.2, r * 0.35, r * 0.25, '#9a6e44', 0, 'opacity="0.7"');
  const [hx, hy, hw] = a.hat;
  return (
    spot(100 - a.half * 0.55, a.neck + 34, 9) +
    spot(100 + a.half * 0.5, a.neck + 46, 8) +
    spot(100 - a.half * 0.05, a.neck + 58, 6) +
    spot(hx + hw * 0.28, hy + 26, 6) +
    spot(hx - hw * 0.3, hy + 38, 4)
  );
}

/* ----------------------------------------------------------- accessories */

export function beardSvg(a: Animal) {
  const [x, y, w] = a.chin;
  const h = w / 2;
  return (
    P(`M${x - h} ${y - 12}C${x - h - 8} ${y + 14} ${x - 8} ${y + 30} ${x} ${y + 46}C${x + 8} ${y + 30} ${x + h + 8} ${y + 14} ${x + h} ${y - 12}Q${x} ${y + 8} ${x - h} ${y - 12}Z`, '#fbfaff', 3) +
    L(`M${x - 8} ${y + 8}Q${x - 10} ${y + 24} ${x - 2} ${y + 36}M${x + 8} ${y + 8}Q${x + 10} ${y + 24} ${x + 2} ${y + 36}M${x} ${y + 12}V${y + 30}`, '#cfc9e0', 2)
  );
}

export function glassesSvg(a: Animal) {
  const [lx, ly, rx, ry, r0] = a.eyes;
  const rr = r0 * 1.3 + 5;
  const ring = (x: N, y: N) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="#ffffff" fill-opacity="0.22" stroke="#7a5a3a" stroke-width="2.5"/>`;
  const brow = (x: N, y: N) => E(x, y - rr - 1, rr * 0.85, 3.4, '#fbfaff', 1.5);
  return (
    ring(lx, ly) + ring(rx, ry) +
    L(`M${lx + rr} ${ly}Q100 ${ly - 5} ${rx - rr} ${ry}`, '#7a5a3a', 2.5) +
    L(`M${lx - rr} ${ly}l-7 -2M${rx + rr} ${ry}l7 -2`, '#7a5a3a', 2.5) +
    brow(lx, ly) + brow(rx, ry)
  );
}

export function hatSvg(a: Animal) {
  const [x, y, w] = a.hat;
  const b = w * 0.4;
  const brim = w * 0.62;
  return (
    E(x, y + 2, brim, 8, '#4a40a8', 3) +
    P(`M${x - b} ${y}C${x - b * 0.7} ${y - 26} ${x - 4} ${y - 40} ${x + 12} ${y - 66}C${x + 14} ${y - 46} ${x + b * 0.6} ${y - 24} ${x + b} ${y}Q${x} ${y + 10} ${x - b} ${y}Z`, '#5b50c4', 3) +
    P(`M${x - b * 0.93} ${y - 6}Q${x} ${y + 4} ${x + b * 0.93} ${y - 6}L${x + b * 0.88} ${y - 15}Q${x} ${y - 5} ${x - b * 0.88} ${y - 15}Z`, '#ffcf4d', 2) +
    sparkle(x - b * 0.25, y - 28, 6, '#fff3a8') + sparkle(x + 9, y - 44, 4.5, '#fff3a8') + sparkle(x + b * 0.4, y - 17, 3.5, '#fff3a8')
  );
}

export function capeSvg(a: Animal) {
  const h = a.half;
  const n = a.neck;
  return P(
    `M${100 - h * 0.7} ${n}Q${100 - h * 1.3} ${n + 30} ${100 - h * 1.25} 166Q100 180 ${100 + h * 1.25} 166Q${100 + h * 1.3} ${n + 30} ${100 + h * 0.7} ${n}Q100 ${n - 8} ${100 - h * 0.7} ${n}Z`,
    '#7a46b8',
    3,
  );
}
export function capeFront(a: Animal) {
  const h = a.half;
  const n = a.neck;
  return tube(`M${100 - h * 0.66} ${n + 4}Q100 ${n + 22} ${100 + h * 0.66} ${n + 4}`, 6, '#7a46b8', 5) + C(100, n + 15, 4.5, '#ffcf4d', 2);
}

const WOOD = '#a8743c';
export function staffSvg(a: Animal) {
  const [x, y] = a.hand;
  return (
    tube(`M${x} ${y - 66}V174`, 5, WOOD, 5) +
    tube(`M${x - 9} ${y - 76}Q${x - 9} ${y - 62} ${x} ${y - 62}Q${x + 9} ${y - 62} ${x + 9} ${y - 76}`, 3, WOOD, 4) +
    C(x, y - 76, 6, '#7be0cf', 2.5) + E(x - 2, y - 78, 1.8, 1.8, '#fff', 0) +
    C(x, y, 8, a.paw, 2.5)
  );
}
export function wandSvg(a: Animal) {
  const [x, y] = a.hand;
  return (
    tube(`M${x} ${y}L${x + 18} ${y - 34}`, 4, '#5b3f8c', 4) +
    C(x + 18, y - 34, 3.2, '#ffcf4d', 0) + sparkle(x + 22, y - 42, 9) +
    C(x, y, 8, a.paw, 2.5)
  );
}

/** wavy "sheet" bottom for ghosts */
export function sheetSvg(a: Animal) {
  const h = a.half + 5;
  const x0 = 100 - h;
  const top = (a.cut ?? 140) - 16;
  const yb = 164;
  const n = 4;
  const w = (2 * h) / n;
  let d = `M${x0} ${top + 10}Q${x0} ${top} ${x0 + 14} ${top}L${100 + h - 14} ${top}Q${100 + h} ${top} ${100 + h} ${top + 10}L${100 + h} ${yb}`;
  for (let i = n - 1; i >= 0; i--) d += `Q${x0 + w * (i + 0.5)} ${yb + 18} ${x0 + w * i} ${yb}`;
  return P(d + 'Z', a.sheet ?? a.paw, 3);
}

export const GHOST_FILTER =
  '<filter id="pa-gh" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.0957 0.3218 0.0325 0 0.45 0.0957 0.3218 0.0325 0 0.47 0.0957 0.3218 0.0325 0 0.6 0 0 0 1 0"/></filter>';
