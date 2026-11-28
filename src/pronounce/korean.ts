/**
 * Korean → Revised Romanization, with the common sound-change rules
 * (linking, nasalization, ㄹ assimilation, ㅎ aspiration).
 */
const BASE = 0xac00;
const INITIALS = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MEDIALS = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
// Finals as jamo indexes (into the 28-entry final list, 0 = none).
// For each final: [sound at end of syllable, initial index it becomes when linked, part that stays when linked]
type Final = { coda: string; link: number | null; stay: string };
const F = (coda: string, link: number | null, stay = ''): Final => ({ coda, link, stay });
const FINALS: Final[] = [
  F('', null),
  F('k', 0), // ㄱ
  F('k', 1), // ㄲ
  F('k', 9, 'k'), // ㄳ
  F('n', 2), // ㄴ
  F('n', 12, 'n'), // ㄵ
  F('n', 11, 'n'), // ㄶ (ㅎ disappears)
  F('t', 3), // ㄷ
  F('l', 5), // ㄹ
  F('k', 0, 'l'), // ㄺ
  F('m', 6, 'l'), // ㄻ
  F('l', 7, 'l'), // ㄼ
  F('l', 9, 'l'), // ㄽ
  F('l', 16, 'l'), // ㄾ
  F('p', 17, 'l'), // ㄿ
  F('l', 11, 'l'), // ㅀ
  F('m', 6), // ㅁ
  F('p', 7), // ㅂ
  F('p', 9, 'p'), // ㅄ
  F('t', 9), // ㅅ
  F('t', 10), // ㅆ
  F('ng', 11), // ㅇ (stays as ng)
  F('t', 12), // ㅈ
  F('t', 14), // ㅊ
  F('k', 15), // ㅋ
  F('t', 16), // ㅌ
  F('p', 17), // ㅍ
  F('t', 11), // ㅎ (disappears before a vowel)
];

const IEUNG = 11; // silent initial ㅇ
const NIEUN = 2;
const RIEUL = 5;
const MIEUM = 6;
const HIEUT = 18;
const ASPIRATE: Record<number, string> = { 0: 'k', 3: 't', 12: 'ch', 7: 'p' };

interface Syl {
  ini: number;
  med: number;
  fin: number;
}

function decompose(ch: string): Syl | null {
  const code = ch.charCodeAt(0) - BASE;
  if (code < 0 || code > 11171) return null;
  return { ini: Math.floor(code / 588), med: Math.floor((code % 588) / 28), fin: code % 28 };
}

function romanizeWord(word: string): string {
  const syls: (Syl | string)[] = Array.from(word).map((c) => decompose(c) ?? c);
  let out = '';
  // initial override for each syllable after applying rules
  const iniText: (string | null)[] = syls.map(() => null);
  syls.forEach((s, i) => {
    if (typeof s === 'string') {
      out += s;
      return;
    }
    const next = syls[i + 1];
    const fin = FINALS[s.fin];
    let coda = fin.coda;
    const head = iniText[i] ?? INITIALS[s.ini];
    if (s.fin !== 0 && next && typeof next !== 'string') {
      const nIni = next.ini;
      if (nIni === IEUNG && s.fin !== 21) {
        // linking: final moves to the next syllable
        coda = fin.stay;
        iniText[i + 1] = fin.link === null || fin.link === IEUNG ? '' : INITIALS[fin.link] === 'r' ? 'r' : INITIALS[fin.link];
      } else if (s.fin === 27 && ASPIRATE[nIni] !== undefined) {
        coda = '';
        iniText[i + 1] = ASPIRATE[nIni];
      } else if (nIni === HIEUT && (coda === 'k' || coda === 't' || coda === 'p')) {
        iniText[i + 1] = coda === 'k' ? 'k' : coda === 't' ? 't' : 'p';
        coda = '';
      } else if (nIni === NIEUN || nIni === MIEUM) {
        if (coda === 'k') coda = 'ng';
        else if (coda === 't') coda = 'n';
        else if (coda === 'p') coda = 'm';
        else if (coda === 'l' && nIni === NIEUN) iniText[i + 1] = 'l';
      } else if (nIni === RIEUL) {
        if (coda === 'l' || coda === 'n') {
          coda = 'l';
          iniText[i + 1] = 'l';
        } else {
          iniText[i + 1] = 'n';
          if (coda === 'k') coda = 'ng';
          else if (coda === 'p') coda = 'm';
        }
      }
    }
    out += head + MEDIALS[s.med] + coda;
  });
  return out;
}

export function koreanRomanize(text: string): string {
  return text
    .split(/(\s+)/)
    .map((w) => (/\s+/.test(w) ? ' ' : romanizeWord(w)))
    .join('')
    .replace(/[^\p{L}\p{N}\s'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
