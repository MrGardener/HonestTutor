# Phrase Coach: Design Spec

---

## 1. Summary

A **home-screen web app (PWA) for Android** that helps a **non-tech-savvy person** learn to
**pronounce phrases in other languages**, organized by **topic**. They type an English phrase, the
app **checks its grammar first**, translates it, then shows a **practice screen**. There they can hear the
phrase (repeat, slow down, word by word), read a **"sounds-like" spelling**, and **say it into the
microphone to get checked**. Everything they translate is kept in **History**, can be starred as a
**Favorite**, and can be replayed offline.

Hosted free on **GitHub Pages**. Uses **free services only**; no accounts, no API keys.

### Success criteria
1. The person can install it from a link (with a helper's assistance once) and then use it alone.
2. From opening the app, the person can type a phrase and hear it translated in **≤ 3 taps**.
3. All history and favorites replay **with no internet** (audio uses the phone's built-in voices).
4. The ready-made healthcare / PT phrases work in **formal and casual Latin American Spanish**.
5. Nothing on screen requires knowing app conventions (no hidden gestures, no tiny icons without labels).

---

## 2. Decisions already made (from the requirements interview)

| Topic | Decision |
|---|---|
| Platform | Android phone, **installable web app (PWA)** opened in Chrome → "Add to Home screen" |
| Hosting | **GitHub Pages** (free accounts require a **public** repo; no secrets are in the code; user data never leaves the phone) |
| Typing & interface language | **English** |
| Target languages | Spanish (Latin America), French, Italian, Portuguese, German, Japanese, Chinese (Mandarin), Korean. **Must be easy to add more** (one config entry). |
| Spanish accent | **Latin American**: prefer `es-US` / `es-MX` voices; seseo (c/z = "s") in sounds-like |
| Services | **Free only**: LanguageTool (grammar), MyMemory (translation), phone TTS (audio), Chrome speech recognition (mic check) |
| Grammar check | Runs **before** every translation. If issues: "Did you mean …?" with big **Yes, use this** / **Keep mine** buttons |
| Sounds-like spelling | **Spanish only** (own rule engine) + **romanization for Japanese, Chinese, Korean** (client-side libraries). Others: no sounds-like line |
| Formal / Casual | Switch on the practice screen. **Ready-made Spanish phrases ship in both forms.** Typed phrases use whatever the translator returns, with a small note: "Free translation, may be formal or casual." |
| Topics | **Ready-made + user-created.** Ready-made: Everyday basics; Food & restaurant; Health & doctor; Travel & transport; Physical therapy tasks & questions; Body parts; Silence-breakers (small talk); Instructions for a healthcare worker |
| Who speaks (PT/health) | **Both**: phrases for PTA → patient and patient → healthcare worker, labeled |
| Practice features | Tap translated phrase to **replay unlimited times**; **slow-down**; **tap a single word** to hear it; **sounds-like**; **Say it & get checked**; **Favorites** |
| History | On the phone (IndexedDB) + **Backup / Restore** file |
| Text size | Person **chooses on first launch** (3 big sample buttons), changeable in Settings |

---

## 3. Users & UX principles

- **Primary user:** non-tech-savvy adult, possibly working as or with a Physical Therapy Assistant, practicing phrases with patients / healthcare workers.
- **Helper:** a family member who installs the app once and may add topics.

UX rules (apply everywhere):
1. **One main action per screen**, shown as a large labeled button. Icons always have text labels.
2. Touch targets **≥ 56 px**; body text scales with the chosen size (Large 18px / Extra large 22px / Huge 26px base).
3. **No hidden gestures** (no swipe-to-delete, no long-press-only actions). Everything is a visible button.
4. A visible **Back** button on every screen except Home (don't rely on Android back alone, but support it).
5. Destructive actions use an **in-app confirm dialog** in plain words, plus **Undo** toast for 6 seconds.
6. Plain-language messages, never error codes: "No internet right now. Your saved phrases still work."
7. High contrast (WCAG AA minimum, aim AAA for body text); works in light and dark mode.
8. Remember last choices (target language, formality, speed) so the common path has no decisions.

---

## 4. Screens & flows

### 4.1 First launch (onboarding, 2 screens max)
1. **"Pick the size that's easiest to read"**: three big buttons showing sample text at each size. Tap = select & continue.
2. **"Which language do you want to practice?"**: big list with language names (and native names). Then Home.
   - If no voice for that language is installed, show the **voice setup help** card (see 4.8).

### 4.2 Home
- Big primary button: **"Translate a phrase"**
- Grid of big tiles: **Topics**, **Favorites**, **History**
- Small link: **Settings**, **Help**
- Current language shown at top with a **Change** button.

### 4.3 Translate flow
1. **Type screen:** big text box ("Type what you want to say in English"), target language chip (tap to change), big **"Translate"** button. Optional: Android keyboard mic works natively for dictation.
2. **Grammar check** (automatic, shows "Checking…" ≤ 3 s, skipped gracefully if offline/failing):
   - No issues → go straight to step 3.
   - Issues → **"Did you mean:"** + corrected sentence with changes highlighted → **[Yes, use this]** **[Keep mine]**. If several suggestions, apply the top suggestion for each issue to build one corrected sentence.
3. **Translate** (cache first → MyMemory). On success: save to History, open **Practice screen**.
4. Option on result: **"Add to a topic"** (pick existing or create new).

### 4.4 Practice screen (the heart of the app)
Top to bottom:
- English phrase (small, grey).
- **Translated phrase, very large.** **Tap it → plays audio** (unlimited repeats). Label under it: "Tap to hear it again".
- **Sounds-like line** (if available), e.g. `meh GOOS-tah`. Stressed syllable in CAPS.
- **Words row:** each word is a button; tap → speaks just that word (CJK uses `Intl.Segmenter` word segmentation).
- Buttons row: **🔊 Play** · **🐢 Slow** (toggle; normal 1.0 / slow 0.6) · **★ Favorite** (toggle, label changes "Saved to favorites").
- **Formal / Casual** switch: shown only when the phrase has both forms (ready-made Spanish). Otherwise a small note for typed phrases.
- Big button: **🎤 "Say it, check me"** (see 4.5).
- For PT/health ready-made phrases: label "You say (to patient)" or "Patient says".

### 4.5 Say it & get checked
- Tap → permission prompt first time (show a pre-explanation: "The app will ask to use your microphone so it can listen").
- Listen with `SpeechRecognition` (`webkitSpeechRecognition`), `lang` = target language locale, `interimResults: false`, `maxAlternatives: 3`.
- Score = best similarity across alternatives between normalized transcript and normalized target (lowercase, strip punctuation, strip accents for comparison, collapse spaces; for CJK compare characters). Similarity = 1 − Levenshtein/maxLen (word-level for spaced languages, char-level for CJK).
- Result (big, friendly):
  - ≥ 0.85 → **"Great! It understood you."** (green)
  - 0.6–0.85 → **"Close! Try again."** + show what it heard, with mismatched words highlighted
  - < 0.6 → **"Let's try again. Listen first, then say it slowly."** + Play button
- If unsupported/offline → explain plainly and hide the button.

### 4.6 Topics
- List of topic tiles (built-in first, then "My topics"). **"+ New topic"** button.
- Topic → phrase list (English, with translation preview in current language if cached). Tap → Practice screen.
- PT/health topics have a filter: **All · I say · Patient says**.
- In user topics: **Add phrase**, **Rename topic**, **Delete** (confirm + undo). Built-in topics: can't be deleted, but user can **hide** them in Settings.

### 4.7 History & Favorites
- **History:** newest first, grouped "Today / Yesterday / Earlier". Each row: translated text big, English small, language tag, **Play** button inline, star toggle. Search box at top. "Delete" per item (confirm + undo), "Clear history" in Settings.
- **Favorites:** same row design, filtered to starred. Optional grouping by topic.
- Rows replay **offline** using stored text + TTS.

### 4.8 Settings & Help
- Text size (same 3 sample buttons), default language, default formality, normal speech speed, slow speed.
- **Voice check:** list voices available for current language; "Test voice" button; pick voice if several (prefer Google, `es-US`/`es-MX` for Spanish).
- **Voice setup help:** step-by-step with screenshots: Android Settings → System → Languages & input → Text-to-speech output → Google → install voice data → Spanish (United States). *(Exact menu names vary by Android version; the help text should say so.)*
- **Backup:** "Save a backup" → downloads `phrase-coach-backup-YYYY-MM-DD.json`; also **Share** via Web Share API (send to email/Drive) when available.
- **Restore:** file picker → preview count → "Replace" or "Merge" (default Merge, de-duplicate).
- Show/hide built-in topics. Clear history (confirm).
- **About / Help:** how to install to home screen, how to use each button, free-service limits explained simply.

---

## 5. Architecture

### 5.1 Stack
- **Vite + TypeScript + Preact** (small, fast on low-end phones). No backend.
- **vite-plugin-pwa** (Workbox) for manifest + service worker (offline app shell, precache static assets & seed content).
- **IndexedDB** via `idb` (tiny wrapper). Call `navigator.storage.persist()` on first run.
- **Vitest** for unit tests; **Playwright** for end-to-end (with mocked network + mocked speech APIs).
- **GitHub Actions** → build → deploy to GitHub Pages (`actions/deploy-pages`). Set Vite `base` to `/<repo-name>/`.

### 5.2 Module layout (each unit small, single-purpose, testable)
```
src/
  config/languages.ts        # language registry (see 5.3)
  services/
    grammar.ts               # LanguageTool client → {issues[], corrected}
    translate.ts             # MyMemory client + cache lookup → {text, source}
    tts.ts                   # speechSynthesis wrapper: voices, speak(text, lang, rate), stop
    stt.ts                   # SpeechRecognition wrapper → Promise<string[]>
    online.ts                # online/offline status + friendly error mapping
  pronounce/
    spanish.ts               # Spanish → English-reader sounds-like (rule engine)
    romanize.ts              # ja/zh/ko romanization dispatch (lazy-loaded libs)
    index.ts                 # soundsLike(text, langKey) → string | null
  practice/
    score.ts                 # normalize + similarity + word diff
    segment.ts               # word splitting incl. Intl.Segmenter for CJK
  data/
    db.ts                    # IndexedDB schema, migrations
    repo.ts                  # CRUD for topics, phrases, cards, settings
    backup.ts                # export/import JSON (versioned), merge logic
    seed/                    # built-in topics & phrases (JSON)
  ui/
    screens/ (Onboarding, Home, Translate, Practice, Topics, TopicDetail, History, Favorites, Settings, Help)
    components/ (BigButton, Dialog, Toast, LanguagePicker, PhraseRow, WordChips, FormalityToggle)
    theme.css                # size tokens per text scale, light/dark
```

### 5.3 Language registry (add a language = add one entry)
```ts
export interface LanguageDef {
  key: string;            // 'es-419'
  name: string;           // 'Spanish (Latin America)'
  nativeName: string;     // 'Español'
  translateCode: string;  // code sent to MyMemory, e.g. 'es' (verify whether 'es-MX' is accepted; Phase 0)
  ttsLangs: string[];     // preferred voice locales in order: ['es-US','es-MX','es-419','es']
  sttLang: string;        // 'es-MX'
  soundsLike: 'es' | 'romaji' | 'pinyin' | 'korean-rr' | null;
  segmentation: 'space' | 'intl';
  hasFormality: boolean;  // true for es, fr, de, it, pt (only matters for seeded content)
}
```
Initial entries: es-419, fr, it, pt-BR (confirm with user whether Brazil or Portugal; default Brazil), de, ja, zh-CN, ko.

### 5.4 External services (free)
| Need | Service | Notes / limits (verify in Phase 0) |
|---|---|---|
| Grammar | **LanguageTool public API** `POST https://api.languagetool.org/v2/check` (`text`, `language=en-US`) | ~20 requests/min/IP, ~20 KB/request. Must confirm browser CORS works from the Pages origin. Debounce; only call on Translate. |
| Translation | **MyMemory** `GET https://api.mymemory.translated.net/get?q=…&langpair=en|es&de=<email>` | ~5,000 chars/day anonymous, ~50,000/day with `de=` email param (use a project email in config). Detect the quota-warning response text and show a friendly message. Check `responseStatus`. |
| Audio | **Web Speech API `speechSynthesis`** | Uses phone's installed voices; works offline if voice data installed. Voices load async (`voiceschanged`). |
| Mic check | **`webkitSpeechRecognition`** (Chrome Android) | Usually needs internet; requires HTTPS + mic permission. Feature-detect. |
| Romanization | Client libs, lazy-loaded: Chinese **pinyin-pro**; Korean Revised Romanization (small rule implementation or a vetted lib); Japanese **kuroshiro + kuromoji** (large dictionary; lazy-load only when Japanese used, cache via service worker) | Choose & verify sizes in Phase 0. If Japanese dictionary is too heavy, fall back to kana-only romaji via **wanakana** and show nothing for kanji. |

**No API keys, no backend.** All calls go directly from the phone.

### 5.5 Data model (IndexedDB, `version: 1`)
```ts
Settings { id:'main', textScale:'L'|'XL'|'XXL', targetLang:string, formality:'formal'|'casual',
           rateNormal:number, rateSlow:number, voiceByLang:Record<string,string>,
           hiddenTopicIds:string[], onboarded:boolean }

Topic    { id, name, icon, builtIn:boolean, order:number, createdAt }

Phrase   { id, topicId, english, speaker:'me'|'patient'|'any', builtIn:boolean,
           seeded?: { [langKey]: { formal?:string, casual?:string, text?:string } }, createdAt }

Card     { id, english, langKey, formality:'formal'|'casual'|'auto', translated, soundsLike?:string,
           source:'seed'|'mymemory', phraseId?:string, favorite:boolean,
           createdAt, lastPlayedAt?, playCount:number }        // = history entry

TranslationCache { key:`${langKey}|${formality}|${normalizedEnglish}`, translated, fetchedAt }
```
- History = Cards sorted by `lastPlayedAt ?? createdAt`. Favorites = Cards where `favorite`.
- Opening a ready-made phrase creates/updates a Card (so it shows in History and can be favorited).
- Seed content is versioned (`seedVersion`); on app update, new built-in phrases merge without touching user data.

### 5.6 Backup format
```json
{ "app":"phrase-coach", "schema":1, "exportedAt":"…",
  "settings":{…}, "topics":[…user topics only…], "phrases":[…user phrases…], "cards":[…] }
```
Restore validates schema, merges by id / (english+lang+formality), never deletes on merge.

---

## 6. Spanish "sounds-like" rule engine (spec)

Goal: readable by an **English speaker**, Latin American pronunciation. Output: syllables joined by `-`, words by space, **stressed syllable in CAPS**.

1. Normalize: lowercase, keep accents, strip punctuation (keep ¿¡ out of output).
2. **Syllabify** using standard Spanish rules (consonant clusters bl, br, cl, cr, dr, fl, fr, gl, gr, pl, pr, tr stay together; ch, ll, rr are single units; hiatus vs diphthong: strong vowels a/e/o separate, weak i/u form diphthongs unless accented í/ú).
3. **Stress:** written accent wins; otherwise ends in vowel/n/s → penultimate; else → last. One-syllable words: not capitalized (unless alone).
4. **Map graphemes** (apply after syllabifying, context-sensitive):
   - Vowels: a→ah, e→eh, i→ee, o→oh, u→oo (word-final/closed syllables may drop "h": "es"→"ehs").
   - Diphthongs: ai/ay→eye, ei/ey→ay, oi/oy→oy, au→ow, ua→wah, ue→weh, uo→woh, ia→yah, ie→yeh, io→yoh, iu→yoo, ui/uy→wee.
   - c+e/i→s, z→s (seseo); c otherwise→k; qu+e/i→k; k→k.
   - g+e/i→h; j→h; gu+e/i→g; gü+e/i→gw; g otherwise→g.
   - h→silent; ll→y; y (consonant)→y; y alone ("and")→ee; ñ→ny; ch→ch.
   - v→b; rr and word-initial r→rr; single r→r; x→ks (except México/mexicano → h).
5. Examples (unit tests must include these and more):
   - "me gusta" → `meh GOOS-tah`
   - "¿Dónde le duele?" → `DOHN-deh leh DWEH-leh`
   - "Levante el brazo derecho" → `leh-BAHN-teh ehl BRAH-soh deh-REH-choh`
   - "gracias" → `GRAH-syahs`
   - "rodilla" → `rroh-DEE-yah`
   - "¿Cómo se siente hoy?" → `KOH-moh seh SYEHN-teh oy`
6. Must be deterministic, fast (<5 ms per phrase), pure function, 40+ unit tests.

---

## 7. Seed content

- Location: `src/data/seed/topics.json` + one JSON per topic.
- **15–25 phrases per topic**, short and practical. English source; **Spanish formal + casual pre-written** for every phrase. Other languages translated on first open, then cached.
- PT/health phrases carry `speaker: 'me'` (PTA/healthcare worker says) or `'patient'`.
- Topic list & examples:
  - **Everyday basics:** Hello, how are you? · Thank you very much · I don't understand · Can you repeat that more slowly?
  - **Food & restaurant:** I would like a coffee, please · The check, please · Does this have nuts?
  - **Health & doctor:** I need a doctor · I am allergic to penicillin · Where is the pharmacy?
  - **Travel & transport:** How much does it cost? · Please take me to this address · Where is the bus stop?
  - **Physical therapy tasks & questions** (me): Does this hurt? · On a scale of 0 to 10, how bad is the pain? · Lift your right arm · Bend your knee · Hold for five seconds · Relax · Let's walk to the end of the hall · Tell me if you feel dizzy
  - **Physical therapy** (patient): It hurts here · The pain is sharp · I feel dizzy · I need to rest
  - **Body parts:** head, neck, shoulder, elbow, wrist, hand, back, hip, knee, ankle, foot (as short phrases: "your shoulder", "my knee")
  - **Silence-breakers:** How was your weekend? · Do you have family nearby? · What do you like to do for fun? · Nice weather today, isn't it?
  - **Instructions for a healthcare worker** (patient → worker): Please speak slowly · I take these medicines · Can you write it down? · I need an interpreter
- ⚠️ **Accuracy:** medical/PT phrases must be **reviewed by a native Latin American Spanish speaker** before release. Add a `reviewed:boolean` field and a checklist in `docs/content-review.md`.

---

## 8. Error handling & offline behavior

| Situation | Behavior |
|---|---|
| Offline when translating | If cached → use cache. Else: "No internet right now. Your saved phrases still work." + button to History |
| Grammar API fails / times out (3 s) | Skip silently, translate as typed (log to console only) |
| MyMemory quota reached | "The free translator's daily limit is used up. Try again tomorrow. Saved phrases still work." |
| MyMemory returns same text / low match | Show translation but add "This translation may not be accurate." |
| No voice for language | Show voice setup help card; still show text + sounds-like |
| Speech recognition unsupported / no permission / offline | Hide or disable mic button with plain explanation |
| Storage unavailable | App still works in-session; warn once that history can't be saved |
| Empty states | Friendly text + the one button that fixes it ("No favorites yet. Tap ★ on any phrase to save it here.") |

---

## 9. Testing strategy

- **Unit (Vitest):** Spanish sounds-like (40+ cases), scoring/normalization, segmentation, grammar-correction assembly, backup merge, cache keying, language registry integrity, MyMemory response parsing incl. quota warning.
- **E2E (Playwright, mobile viewport, mocked fetch + mocked speech APIs):** onboarding; translate with/without grammar issue; practice controls; favorite toggle; history replay offline; topic CRUD with undo; backup → restore round trip; text-size change persists.
- **Accessibility:** axe-core in Playwright on every screen; manual check at each text size at 360px width.
- **Manual device checklist (real Android phone, Chrome):** install to home screen; voices present for each language; airplane mode replay; mic check in Spanish; backup share to email; update arrives after redeploy.
- **User test:** watch the actual person do 5 tasks unaided (translate a phrase, replay, slow, favorite, find it again tomorrow). Fix anything they hesitate on.

---

## 10. Implementation plan (phases)

Each phase ends with tests passing, a deploy to Pages, and a short demo note. Use TDD for logic modules.

### Phase 0: Setup & feasibility probes (throwaway probes, keep results in `docs/probes.md`)
- [ ] Create public GitHub repo, Vite + TS + Preact scaffold, ESLint/Prettier, Vitest, Playwright.
- [ ] GitHub Actions deploy to Pages; confirm HTTPS URL loads on the Android phone.
- [ ] Probe from deployed origin: **LanguageTool CORS**, **MyMemory CORS** + whether `es-MX`/`es-419` codes are accepted + quota behavior.
- [ ] Probe on the phone: `speechSynthesis.getVoices()` list (es-US/es-MX present?), `webkitSpeechRecognition` works in installed PWA.
- [ ] Pick romanization libs; measure bundle sizes; decide Japanese approach.
- **Exit:** probes documented; any blocker reported to owner before continuing.

### Phase 1: App shell, PWA, settings, storage
- [ ] Manifest (name, icons, theme color, `display: standalone`), service worker, offline shell.
- [ ] Theme tokens for 3 text scales + light/dark; BigButton, Dialog, Toast components.
- [ ] IndexedDB schema + repo layer + `storage.persist()`.
- [ ] Onboarding (size → language), Home, Settings (size, language, speeds), Help skeleton.
- **Exit:** installable on phone, opens offline, settings persist.

### Phase 2: Translate flow
- [ ] `grammar.ts` with corrected-sentence assembly + "Did you mean" dialog with diff highlight.
- [ ] `translate.ts` with cache, quota/error mapping, low-confidence flag.
- [ ] Type screen → grammar → translate → save Card → navigate to Practice.
- **Exit:** E2E for both grammar paths; offline + quota messages verified.

### Phase 3: Practice screen & audio
- [ ] `tts.ts` (voice selection by `ttsLangs`, rate, cancel-before-speak, voices async).
- [ ] Tap-to-replay, Play, Slow toggle, word chips (`segment.ts`), favorite toggle.
- [ ] `pronounce/spanish.ts` (TDD, §6) + `romanize.ts` (lazy).
- [ ] Voice check & voice setup help in Settings.
- **Exit:** works for all 8 languages on the phone; sounds-like for es/ja/zh/ko.

### Phase 4: Say it & get checked
- [ ] `stt.ts` wrapper, permission pre-explanation, `score.ts` (TDD), result UI with word diff.
- **Exit:** manual test in Spanish on the phone; graceful hide when unsupported.

### Phase 5: Topics & seed content
- [ ] Seed JSON for 8 topics with Spanish formal + casual; seed versioning/merge.
- [ ] Topics list, topic detail with speaker filter, Formality toggle on Practice for seeded phrases.
- [ ] User topics/phrases: create, rename, delete (confirm + undo), add-from-translation. Hide built-in topics.
- [ ] `docs/content-review.md` checklist for native-speaker review.
- **Exit:** E2E for topic CRUD; formal/casual switch verified.

### Phase 6: History, favorites, backup
- [ ] History (grouped, search, delete + undo, clear), Favorites, inline play.
- [ ] Backup download + Web Share; Restore with preview and Merge/Replace.
- **Exit:** backup → clear → restore round trip E2E; airplane-mode replay on phone.

### Phase 7: Polish & accessibility
- [ ] All empty states, error messages per §8, loading states (≤ 3 s spinners with text).
- [ ] axe-core clean; check every screen at 360px × 3 text sizes, light/dark.
- [ ] Help screen complete with install + voice setup steps.
- **Exit:** a11y tests pass; owner review on the phone.

### Phase 8: Release
- [ ] Native-speaker review of Spanish seed content done (`reviewed: true`).
- [ ] Write `docs/install-guide.md` for the helper (open link → ⋮ menu → Add to Home screen / Install app → install Spanish voice → done).
- [ ] User test with the actual person (§9); fix findings; tag `v1.0`.

---

## 11. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Free services change limits, block CORS, or go down | Isolated service modules; Phase 0 probes; cache aggressively; History always works offline. Swap path documented (e.g., self-hosted LibreTranslate or a paid API later). |
| Missing/low-quality voices on the phone | Voice check + guided install help; still show text & sounds-like. |
| Speech recognition needs internet / varies by device | Feature-detect; clear message; it's an extra, not core. |
| Free translator ignores formality | Seeded Spanish has both forms; typed phrases labeled. Future option: a paid translation service for typed phrases. |
| Japanese romanization payload too large | Lazy-load only when used; fallback to kana-only. |
| Medical phrase errors | Native-speaker review gate before release. |
| Public repo | No secrets; only a contact email for MyMemory's `de` param (use a project address). |
| Chrome data cleared → history lost | `storage.persist()`, Backup/Restore, gentle monthly "Save a backup?" reminder in Settings. |

**Out of scope for v1 (possible later):** sounds-like for French/Italian/Portuguese/German; formal/casual for typed phrases; sync across devices; Play Store/APK; typing in languages other than English.

---

