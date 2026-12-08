import type { PetForm, PetMood, PetSpecies } from '../../../pet/species';
import { ANIMALS } from './animals';
import {
  GHOST_FILTER, beardSvg, capeFront, capeSvg, eyesSvg, glassesSvg, hatSvg, moodFx, mouthSvg, mudSvg, sheetSvg, staffSvg, wandSvg,
} from './kit';

const STYLE =
  '<style>@media (prefers-reduced-motion: no-preference){.pa-bob{animation:pa-bob 3.4s ease-in-out infinite}@keyframes pa-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}}</style>';

const cache = new Map<string, string>();

/** SVG inner markup (viewBox 0 0 200 200) for one pet in one mood/form. */
export function renderPet(species: PetSpecies, mood: PetMood, form: PetForm): string {
  const key = `${species}|${mood}|${form}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const a = ANIMALS[species];
  const ghost = mood === 'ghost';
  const baby = form === 'baby';
  const s = baby ? 0.75 : form === 'wizard' ? 0.86 : 1;
  const sy = s * (mood === 'sad' ? 0.95 : 1);

  const back = form === 'wizard' ? capeSvg(a) : '';
  const face = eyesSvg(a, mood, baby) + mouthSvg(a, mood);
  let front = '';
  if (form === 'sage') front = beardSvg(a) + glassesSvg(a) + staffSvg(a);
  if (form === 'wizard') front = capeFront(a) + hatSvg(a) + wandSvg(a);

  const cut = a.cut ?? 140;
  const pet = ghost
    ? `<clipPath id="pa-cut"><rect width="200" height="${cut}"/></clipPath>` +
      `<g filter="url(#pa-gh)">${back}${sheetSvg(a)}<g clip-path="url(#pa-cut)">${a.body}</g></g>${face}<g filter="url(#pa-gh)">${front}</g>`
    : `${back}${a.body}${mood === 'dirty' ? mudSvg(a) : ''}${face}${front}`;

  const shadow = `<ellipse cx="100" cy="173" rx="${(ghost ? 44 : 56) * s}" ry="${(ghost ? 5 : 8) * s}" fill="rgba(70,50,40,${ghost ? 0.12 : 0.2})"/>`;
  const lift = ghost ? -10 : 0;
  const html =
    `${STYLE}<defs>${GHOST_FILTER}</defs>${shadow}` +
    `<g class="pa-bob"><g transform="translate(0 ${lift})">` +
    `<g transform="translate(100 172) scale(${s} ${sy}) translate(-100 -172)"${ghost ? ' opacity="0.62"' : ''}>${pet}</g>` +
    `${moodFx(mood)}</g></g>`;
  cache.set(key, html);
  return html;
}
