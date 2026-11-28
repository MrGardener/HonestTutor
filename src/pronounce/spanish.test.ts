import { describe, expect, it } from 'vitest';
import { spanishSoundsLike } from './spanish';

const cases: [string, string][] = [
  // Examples from the spec
  ['me gusta', 'meh GOOS-tah'],
  ['¿Dónde le duele?', 'DOHN-deh leh DWEH-leh'],
  ['Levante el brazo derecho', 'leh-BAHN-teh ehl BRAH-soh deh-REH-choh'],
  ['gracias', 'GRAH-syahs'],
  ['rodilla', 'rroh-DEE-yah'],
  ['¿Cómo se siente hoy?', 'KOH-moh seh SYEHN-teh oy'],
  // Vowels, silent h, single words
  ['hola', 'OH-lah'],
  ['sí', 'SEE'],
  ['y', 'EE'],
  ['pan y agua', 'pahn ee AH-gwah'],
  ['agua', 'AH-gwah'],
  // c / z / qu (seseo)
  ['cerveza', 'sehr-BEH-sah'],
  ['zapato', 'sah-PAH-toh'],
  ['queso', 'KEH-soh'],
  ['cinco', 'SEEN-koh'],
  ['cero', 'SEH-roh'],
  // g / gu / gü / j
  ['guitarra', 'gee-TAH-rrah'],
  ['pingüino', 'peen-GWEE-noh'],
  ['gente', 'HEHN-teh'],
  ['jugo', 'HOO-goh'],
  // ñ, ll, rr, r
  ['niño', 'NEE-nyoh'],
  ['calle', 'KAH-yeh'],
  ['perro', 'PEH-rroh'],
  ['pero', 'PEH-roh'],
  ['alrededor', 'ahl-rreh-deh-DOHR'],
  ['Enrique', 'ehn-RREE-keh'],
  ['respire', 'rrehs-PEE-reh'],
  // x
  ['México', 'MEH-hee-koh'],
  ['taxi', 'TAHK-see'],
  // v → b
  ['vaso', 'BAH-soh'],
  // stress rules
  ['hospital', 'ohs-pee-TAHL'],
  ['doctor', 'dohk-TOHR'],
  ['dolor', 'doh-LOHR'],
  ['inglés', 'een-GLEHS'],
  ['árbol', 'AHR-bohl'],
  ['Levántese', 'leh-BAHN-teh-seh'],
  // hiatus and diphthongs
  ['farmacia', 'fahr-MAH-syah'],
  ['día', 'DEE-ah'],
  ['tío', 'TEE-oh'],
  ['leer', 'leh-EHR'],
  ['aeropuerto', 'ah-eh-roh-PWEHR-toh'],
  ['aire', 'EYE-reh'],
  ['seis', 'SAYS'],
  ['hoy', 'OY'],
  ['muy bien', 'mwee byehn'],
  ['auto', 'OW-toh'],
  ['cuidado', 'kwee-DAH-doh'],
  ['ciudad', 'syoo-DAHD'],
  ['Cuídese', 'KWEE-deh-seh'],
  ['Cuídate', 'KWEE-dah-teh'],
  ['diez', 'DYEHS'],
  ['pie', 'PYEH'],
  // consonant clusters
  ['hombro', 'OHM-broh'],
  ['instante', 'eens-TAHN-teh'],
  ['espalda', 'ehs-PAHL-dah'],
  // body parts and everyday phrases
  ['tobillo', 'toh-BEE-yoh'],
  ['cadera', 'kah-DEH-rah'],
  ['codo', 'KOH-doh'],
  ['muñeca', 'moo-NYEH-kah'],
  ['cabeza', 'kah-BEH-sah'],
  ['cuello', 'KWEH-yoh'],
  ['mano', 'MAH-noh'],
  ['Por favor', 'pohr fah-BOHR'],
  ['¡Buenos días!', 'BWEH-nohs DEE-ahs'],
  ['¿Qué tal?', 'keh tahl'],
  ['Hola, ¿cómo está?', 'OH-lah KOH-moh ehs-TAH'],
];

describe('spanishSoundsLike', () => {
  it.each(cases)('%s → %s', (input, expected) => {
    expect(spanishSoundsLike(input)).toBe(expected);
  });

  it('returns an empty string for empty input', () => {
    expect(spanishSoundsLike('   ¿?  ')).toBe('');
  });

  it('keeps numbers as they are', () => {
    expect(spanishSoundsLike('10 minutos')).toBe('10 mee-NOO-tohs');
  });

  it('is fast enough (< 5 ms per phrase on average)', () => {
    const phrase = 'Levante el brazo derecho y respire profundamente, por favor';
    const start = performance.now();
    for (let i = 0; i < 200; i++) spanishSoundsLike(phrase);
    expect((performance.now() - start) / 200).toBeLessThan(5);
  });
});
