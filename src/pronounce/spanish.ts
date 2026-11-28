/**
 * Spanish → "sounds-like" spelling for English readers (Latin American accent).
 *
 * Output: syllables joined by "-", words by a space, stressed syllable in CAPS.
 * Pure, deterministic function. See docs/spec.md §6 for the rules.
 */

type Unit =
  | { kind: 'C'; text: string } // consonant unit (may be several letters: ch, ll, rr, qu, gu, gü)
  | { kind: 'V'; text: string; strong: boolean; accented: boolean };

interface Syllable {
  onset: Unit[];
  nucleus: Unit[];
  coda: Unit[];
}

const STRONG = new Set(['a', 'e', 'o', 'á', 'é', 'ó']);
const WEAK = new Set(['i', 'u', 'í', 'ú', 'ü']);
const ACCENTED = new Set(['á', 'é', 'í', 'ó', 'ú']);
const VOWEL_LETTERS = new Set([...STRONG, ...WEAK]);
const CLUSTER_FIRST = new Set(['b', 'c', 'd', 'f', 'g', 'k', 'p', 't']);
const CLUSTER_SECOND = new Set(['l', 'r']);

const STRIP: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' };
const plain = (s: string) => s.replace(/[áéíóúü]/g, (c) => STRIP[c]);

const isVowel = (c: string | undefined) => c !== undefined && VOWEL_LETTERS.has(c);
const isFrontVowel = (c: string | undefined) =>
  c === 'e' || c === 'i' || c === 'é' || c === 'í';

function tokenize(word: string): Unit[] {
  const units: Unit[] = [];
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    const next = word[i + 1];
    const after = word[i + 2];
    const two = c + (next ?? '');

    if (two === 'ch' || two === 'll' || two === 'rr') {
      units.push({ kind: 'C', text: two });
      i++;
    } else if (c === 'q' && next === 'u' && isFrontVowel(after)) {
      units.push({ kind: 'C', text: 'qu' });
      i++;
    } else if (c === 'g' && next === 'u' && isFrontVowel(after)) {
      units.push({ kind: 'C', text: 'gu' });
      i++;
    } else if (c === 'g' && next === 'ü') {
      units.push({ kind: 'C', text: 'gü' });
      i++;
    } else if (c === 'y') {
      // consonant before a vowel, otherwise it behaves like the vowel "i"
      if (isVowel(next)) units.push({ kind: 'C', text: 'y' });
      else units.push({ kind: 'V', text: 'i', strong: false, accented: false });
    } else if (isVowel(c)) {
      units.push({ kind: 'V', text: c, strong: STRONG.has(c), accented: ACCENTED.has(c) });
    } else {
      units.push({ kind: 'C', text: c });
    }
  }
  return units;
}

/** Two vowels join into one nucleus unless both are strong or one is an accented weak vowel. */
function joins(a: Unit, b: Unit): boolean {
  if (a.kind !== 'V' || b.kind !== 'V') return false;
  if (a.strong && b.strong) return false;
  // "ui" / "iu" always form one sound, even with an accent mark (cuídese, destruí).
  if (!a.strong && !b.strong) return true;
  if (!a.strong && a.accented) return false;
  if (!b.strong && b.accented) return false;
  return true;
}

function isCluster(a: Unit, b: Unit): boolean {
  return CLUSTER_FIRST.has(a.text) && CLUSTER_SECOND.has(b.text);
}

function syllabify(units: Unit[]): Syllable[] {
  // Find vowel groups (nuclei).
  const nuclei: { start: number; end: number }[] = [];
  for (let i = 0; i < units.length; i++) {
    if (units[i].kind !== 'V') continue;
    const last = nuclei[nuclei.length - 1];
    if (last && last.end === i && joins(units[i - 1], units[i])) last.end = i + 1;
    else nuclei.push({ start: i, end: i + 1 });
  }
  if (nuclei.length === 0) return [{ onset: units, nucleus: [], coda: [] }];

  const syllables: Syllable[] = nuclei.map((n) => ({
    onset: [],
    nucleus: units.slice(n.start, n.end),
    coda: [],
  }));
  syllables[0].onset = units.slice(0, nuclei[0].start);
  const lastN = nuclei[nuclei.length - 1];
  syllables[syllables.length - 1].coda = units.slice(lastN.end);

  for (let k = 0; k < nuclei.length - 1; k++) {
    const between = units.slice(nuclei[k].end, nuclei[k + 1].start);
    let split: number; // how many consonants stay as coda of syllable k
    const n = between.length;
    if (n <= 1) split = 0;
    else if (n === 2) split = isCluster(between[0], between[1]) ? 0 : 1;
    else if (n === 3) split = isCluster(between[1], between[2]) ? 1 : 2;
    else split = n - 2;
    syllables[k].coda = between.slice(0, split);
    syllables[k + 1].onset = between.slice(split);
  }
  return syllables;
}

function stressIndex(word: string, syllables: Syllable[]): number {
  const accented = syllables.findIndex((s) =>
    s.nucleus.some((u) => u.kind === 'V' && u.accented),
  );
  if (accented >= 0) return accented;
  if (syllables.length < 2) return 0;
  const lastLetter = word[word.length - 1];
  const penultimate = /[aeiouns]/.test(lastLetter);
  return penultimate ? syllables.length - 2 : syllables.length - 1;
}

const SIMPLE_VOWEL: Record<string, string> = { a: 'ah', e: 'eh', i: 'ee', o: 'oh', u: 'oo' };
const DIPHTHONG: Record<string, string> = {
  ai: 'eye',
  ei: 'ay',
  oi: 'oy',
  au: 'ow',
  eu: 'ehoo',
  ua: 'wah',
  ue: 'weh',
  uo: 'woh',
  ia: 'yah',
  ie: 'yeh',
  io: 'yoh',
  iu: 'yoo',
  ui: 'wee',
  uai: 'wye',
  uei: 'way',
  iai: 'yeye',
  iei: 'yay',
};

function mapNucleus(nucleus: Unit[]): string {
  const key = plain(nucleus.map((u) => u.text).join(''));
  if (key.length === 1) return SIMPLE_VOWEL[key] ?? key;
  if (DIPHTHONG[key]) return DIPHTHONG[key];
  // Fallback: weak vowels before the strong one become glides.
  return key
    .split('')
    .map((c, i) => (i < key.length - 1 && c === 'i' ? 'y' : i < key.length - 1 && c === 'u' ? 'w' : SIMPLE_VOWEL[c]))
    .join('');
}

interface Ctx {
  wordInitial: boolean;
  prev: Unit | undefined;
  next: Unit | undefined;
  mexico: boolean;
}

function mapConsonant(u: Unit, ctx: Ctx): string {
  const nextText = ctx.next?.text;
  switch (u.text) {
    case 'c':
      return isFrontVowel(nextText) ? 's' : 'k';
    case 'z':
      return 's';
    case 'qu':
      return 'k';
    case 'g':
      return isFrontVowel(nextText) ? 'h' : 'g';
    case 'gu':
      return 'g';
    case 'gü':
      return 'gw';
    case 'j':
      return 'h';
    case 'h':
      return '';
    case 'll':
      return 'y';
    case 'ñ':
      return 'ny';
    case 'v':
      return 'b';
    case 'rr':
      return 'rr';
    case 'r': {
      const p = ctx.prev?.text;
      return ctx.wordInitial || p === 'n' || p === 'l' || p === 's' ? 'rr' : 'r';
    }
    case 'x':
      return ctx.mexico ? 'h' : 'ks';
    default:
      return u.text;
  }
}

function wordSoundsLike(raw: string, alone: boolean): string {
  const word = raw.toLowerCase();
  if (/^\d+$/.test(word)) return word;
  if (word === 'y') return alone ? 'EE' : 'ee';

  const units = tokenize(word);
  const syllables = syllabify(units);
  const stress = stressIndex(word, syllables);
  const mexico = /^m[eé]xic/.test(word);

  // Flat list to find neighbours for context-sensitive rules.
  const flat: Unit[] = units;
  const indexOf = new Map<Unit, number>();
  flat.forEach((u, i) => indexOf.set(u, i));
  const ctxFor = (u: Unit): Ctx => {
    const i = indexOf.get(u)!;
    return { wordInitial: i === 0, prev: flat[i - 1], next: flat[i + 1], mexico };
  };

  const parts = syllables.map((s) => ({
    onset: s.onset.map((u) => mapConsonant(u, ctxFor(u))).join(''),
    nucleus: s.nucleus.length ? mapNucleus(s.nucleus) : '',
    coda: s.coda.map((u) => mapConsonant(u, ctxFor(u))).join(''),
  }));

  // An "x" between vowels sounds like "k-s": move the "k" to the previous syllable.
  syllables.forEach((s, i) => {
    if (i > 0 && s.onset.length === 1 && s.onset[0].text === 'x' && parts[i].onset === 'ks') {
      parts[i - 1].coda += 'k';
      parts[i].onset = 's';
    }
  });

  const texts = parts.map((p) => p.onset + p.nucleus + p.coda);
  const capitalize = syllables.length > 1 || alone;
  return texts.map((t, i) => (capitalize && i === stress ? t.toUpperCase() : t)).join('-');
}

export function spanishSoundsLike(text: string): string {
  const words = text
    .toLowerCase()
    .replace(/[^a-záéíóúüñ0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const alone = words.length === 1;
  return words.map((w) => wordSoundsLike(w, alone)).join(' ');
}
