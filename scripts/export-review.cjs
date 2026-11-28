// Writes docs/review/spanish-review.csv: every ready-made phrase and every Spanish word, English beside Spanish.
// Run: node scripts/export-review.cjs
const fs = require('fs');
const path = require('path');
const seed = path.join(__dirname, '..', 'src', 'data', 'seed');
const out = path.join(__dirname, '..', 'docs', 'review', 'spanish-review.csv');

// Words that differ by country; the app uses the Mexico / US form. Check these first.
const REGIONAL = {
  regadera: 'shower (also ducha)', apagador: 'light switch (also interruptor)', andadera: 'walker (also andador)',
  cochera: 'garage (also garaje)', porche: 'porch (also pórtico / terraza)', barandal: 'hand rail (also baranda / pasamanos)',
  recámara: 'bedroom (also dormitorio / cuarto)', buró: 'nightstand (also mesita de noche)', cobija: 'blanket (also manta / frazada)',
  tapete: 'rug (also alfombra pequeña)', tapetes: 'rugs', alacena: 'cupboard (also gabinete)', lentes: 'glasses (also anteojos / gafas)',
  boleto: 'ticket (also billete / pasaje)', popote: 'straw (also pajita / sorbete)', cacahuate: 'peanut (also maní)', cacahuates: 'peanuts (also maní)',
  jitomate: 'tomato (also tomate)', elote: 'corn (also choclo / maíz)', agruras: 'heartburn (also acidez)', gripa: 'cold/flu (also gripe / resfriado)',
  banqueta: 'sidewalk (also acera / vereda)', chamarra: 'jacket (also chaqueta)', rastrillo: 'razor (also rasuradora / maquinilla)',
  charola: 'tray (also bandeja)', excusado: 'toilet (also inodoro)', cómodo: 'bedpan (also chata / bacinilla)', ahorita: 'right now (Mexico)',
  platicar: 'to chat (also conversar)', platícame: 'tell me (Mexico)', platíqueme: 'tell me (Mexico)', plática: 'conversation (also charla)',
  carro: 'car (also coche / auto)', rentar: 'to rent (also alquilar)', departamento: 'apartment (also apartamento)', pantuflas: 'slippers (also chanclas / zapatillas)',
  cubrebocas: 'face mask (also mascarilla / tapabocas)', piquete: 'prick / sting (Mexico)', sonda: 'catheter', suero: 'IV (also vía / venoclisis)',
  ronchas: 'hives / rash', clóset: 'closet (also armario / ropero)', loseta: 'tile (also baldosa / azulejo)', perilla: 'doorknob (also manija / pomo)',
  refresco: 'soda (also gaseosa)', puerco: 'pork (also cerdo)', estrellados: 'fried eggs (also fritos)', camilla: 'stretcher / exam table',
  tele: 'TV (casual)', coyunturas: 'joints (casual; also articulaciones)', panza: 'belly (casual)', tieso: 'stiff (casual; also rígido)',
  chistoso: 'funny (also gracioso)', manejar: 'to drive (also conducir)', maneje: 'drive (also conduzca)', maneja: 'drive (also conduce)', manejes: 'drive',
  lavabo: 'bathroom sink (also lavamanos)', fregadero: 'kitchen sink (also lavaplatos)', regla: 'period (also menstruación)', muela: 'molar tooth',
  aguante: 'hold (breath)', aguanta: 'hold (breath)', jale: 'pull (also tire)', jala: 'pull (also tira)', jales: 'pull', voltee: 'turn (Mexico)', voltéese: 'turn over (Mexico)', voltéate: 'turn over (Mexico)',
  apúrese: 'hurry (Mexico)', apúrate: 'hurry', ponchó: 'got a flat (Mexico)', pastillero: 'pill box', bote: 'trash can (bote de basura; also cesto / tacho)',
  bisnietos: 'great-grandchildren', terapia: 'therapy (terapia intensiva = ICU, also UCI)', urgencias: 'emergency room (also emergencias)', box: 'boxing (also boxeo)',
};

const csv = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const norm = (w) => w.toLowerCase().replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, '');
const regionalIn = (...texts) => {
  const hits = new Set();
  for (const t of texts) if (t) for (const w of t.split(/\s+/)) if (REGIONAL[norm(w)]) hits.add(norm(w));
  return [...hits].join('; ');
};

const topics = JSON.parse(fs.readFileSync(path.join(seed, 'topics.json'), 'utf8'));
const SPEAKER = { me: 'I say', patient: 'Patient says', any: '' };
const header = ['Type', 'Topic', 'ID', 'Who says it', 'English', 'Spanish (formal / usted)', 'Spanish (casual / tú)', 'Regional words to check', 'Correct? (Y/N)', 'Suggested fix', 'Reviewer notes'];
const lines = [header.map(csv).join(',')];
let phrases = 0;
let flaggedPhrases = 0;
for (const t of topics) {
  const data = JSON.parse(fs.readFileSync(path.join(seed, `${t.id}.json`), 'utf8'));
  for (const p of data.phrases) {
    const formal = p.text ?? p.formal;
    const casual = p.text ? '(same)' : p.casual;
    const regional = regionalIn(formal, p.text ? '' : casual);
    if (regional) flaggedPhrases++;
    lines.push([
      'Phrase', t.name, p.id, SPEAKER[p.speaker] ?? '', p.en, formal, casual,
      regional, '', '', '',
    ].map(csv).join(','));
    phrases++;
  }
}
const gloss = JSON.parse(fs.readFileSync(path.join(seed, 'es-glossary.json'), 'utf8'));
const words = Object.keys(gloss).sort((a, b) => a.localeCompare(b, 'es'));
for (const w of words) {
  lines.push(['Word', '', '', '', gloss[w], w, '', REGIONAL[w] ? `${w}: ${REGIONAL[w]}` : '', '', '', ''].map(csv).join(','));
}
fs.mkdirSync(path.dirname(out), { recursive: true });
// BOM so Excel and Google Sheets show accents correctly.
fs.writeFileSync(out, '﻿' + lines.join('\r\n') + '\r\n');
console.log(`${flaggedPhrases} phrases with regional words. ${phrases} phrases, ${words.length} words -> ${path.relative(process.cwd(), out)}`);
