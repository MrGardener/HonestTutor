# Spanish content review checklist

The ready-made Spanish phrases (`src/data/seed/*.json`) must be checked by a **native Latin
American Spanish speaker** before release, especially the health and physical therapy topics.

**Round 1 (done):** the reviewer's changes (`docs/review/spanish-review-round1.csv`) replaced Mexico-only words with more widely understood ones (andador, ducha, interruptor, gafas, coche, encender, ponerse de pie, vía...). 165 phrases are now marked `reviewed: true`. Apply a future round with `node scripts/apply-review.cjs <file.csv> --write`.

**Review spreadsheet:** [`docs/review/spanish-review.csv`](review/spanish-review.csv) lists every phrase (English beside formal and casual Spanish) and every single word with its English meaning. Open it in Google Sheets or Excel and fill in the "Correct? (Y/N)", "Suggested fix" and "Reviewer notes" columns. Rows with words that change between countries (regadera, apagador, andadera...) are marked in "Regional words to check"; start with those. Regenerate it after content changes with `node scripts/export-review.cjs`.

For every phrase, check:

- [ ] The Spanish means the same as the English.
- [ ] **Formal** (usted) and **casual** (tú) forms are both natural. Phrases with only `text` are
      the same in both forms; confirm that is right.
- [ ] Words are common in Latin America (Mexico / US Spanish), e.g. *andadera*, *lentes*, *boleto*, *autobús*.
- [ ] Masculine forms (cansado, mareado, listo...) are used as the default; check they are acceptable or add a note.
- [ ] Gender-neutral wording works (for example "Siento mareo" rather than "Estoy mareado/a").
- [ ] Punctuation and accents (¿ ¡ á é í ó ú ñ) are correct.

Phrases are listed from most used to least used, so review from the top of each file first.

The English meaning shown when a single word is held in Flashcards comes from `src/data/seed/es-glossary.json`; check those too.

When a phrase is checked, set `"reviewed": true` on it in the JSON file.

| Topic file | Phrases | Reviewed |
|---|---|---|
| everyday.json | 205 | ☐ |
| pt.json | 214 | ☐ |
| body.json | 216 | ☐ |
| home.json | 206 | ☐ |
| equipment.json | 326 | ☐ |
| nursing.json | 211 | ☐ |
| doctor.json | 206 | ☐ |
| meds.json | 203 | ☐ |
| hospital.json | 204 | ☐ |
| health.json | 204 | ☐ |
| worker.json | 203 | ☐ |
| numbers.json | 213 | ☐ |
| smalltalk.json | 201 | ☐ |
| food.json | 204 | ☐ |
| travel.json | 203 | ☐ |

Reviewer name: ____________  Date: ____________
