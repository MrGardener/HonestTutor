// Applies a reviewed spreadsheet back to the ready-made phrases.
// Run: node scripts/apply-review.cjs docs/review/<file>.csv [--write]
// Phrase rows: the change column holds "formal / casual", or one text when both forms are the same.
// Word rows: reported only (a single word can't be swapped safely without fixing articles/gender).
const fs = require('fs');
const path = require('path');

const file = process.argv[2];
const write = process.argv.includes('--write');
if (!file) throw new Error('Usage: node scripts/apply-review.cjs <csv> [--write]');
const seed = path.join(__dirname, '..', 'src', 'data', 'seed');

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const rows = parseCsv(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
const h = rows[0];
const col = (name) => h.indexOf(name);
const changeCols = ['Change for after review', 'Suggested fix'].map(col).filter((i) => i >= 0);
const get = (r, i) => (r[i] ?? '').trim();

const topics = JSON.parse(fs.readFileSync(path.join(seed, 'topics.json'), 'utf8'));
const files = new Map(topics.map((t) => [t.id, JSON.parse(fs.readFileSync(path.join(seed, `${t.id}.json`), 'utf8'))]));
const byId = new Map();
for (const d of files.values()) for (const p of d.phrases) byId.set(p.id, p);

const problems = [];
const words = [];
let changed = 0;
for (const r of rows.slice(1)) {
  const change = changeCols.map((i) => get(r, i)).find(Boolean);
  if (!change) continue;
  if (get(r, col('Type')) === 'Word') {
    words.push({ from: get(r, col('Spanish (formal / usted)')), to: change });
    continue;
  }
  const id = get(r, col('ID'));
  const p = byId.get(id);
  if (!p) { problems.push(`Unknown id ${id}`); continue; }
  const parts = change.split(/\s+\/\s+/);
  if (p.text !== undefined) {
    if (parts.length !== 1) { problems.push(`${id}: has one form but change has two: ${change}`); continue; }
    p.text = parts[0];
  } else if (parts.length === 2) {
    [p.formal, p.casual] = parts;
  } else if (parts.length === 1) {
    delete p.formal; delete p.casual; p.text = parts[0];
  } else { problems.push(`${id}: can't read change: ${change}`); continue; }
  p.reviewed = true;
  changed++;
}

// Where do the reviewed words still appear?
const norm = (w) => w.toLowerCase().replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, '');
const leftovers = [];
for (const { from, to } of words) {
  for (const p of byId.values()) {
    for (const t of [p.text, p.formal, p.casual]) {
      if (t && t.split(/\s+/).some((w) => norm(w) === from.toLowerCase())) leftovers.push(`${p.id}: "${t}"  (${from} -> ${to})`);
    }
  }
}

console.log(`Phrases changed: ${changed}`);
console.log(`Word suggestions: ${words.length}`);
if (problems.length) console.log('PROBLEMS:\n' + problems.join('\n'));
console.log(leftovers.length ? 'Reviewed words still used in:\n' + [...new Set(leftovers)].join('\n') : 'No reviewed words left in other phrases.');
if (write) {
  for (const [id, d] of files) fs.writeFileSync(path.join(seed, `${id}.json`), JSON.stringify(d, null, 2) + '\n');
  console.log('Written.');
}
