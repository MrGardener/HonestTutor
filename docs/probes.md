# Feasibility checks (Phase 0)

What was checked during development, and what still has to be checked on the real phone.
The app has a built-in page for the phone checks: **Settings → Check the app's services**,
with a **Copy results** button.

## Checked during development

| Item | Result |
|---|---|
| Spanish sounds-like engine | 67 unit tests pass, including all spec examples. Runs well under 5 ms per phrase. Every ready-made Spanish phrase produces a sounds-like line. |
| Chinese romanization | `pinyin-pro`, loaded only when Chinese is used: 303 KB (139 KB gzipped). Gives pinyin with tone marks. |
| Korean romanization | Own Revised Romanization implementation (1.6 KB) with linking, nasalization, ㄹ and ㅎ rules. 15 unit tests. |
| Japanese romanization | **Decision: kana-only via `wanakana` (17 KB).** Reading kanji needs `kuromoji`'s dictionary (about 12 MB unpacked, several MB compressed), too heavy for a low-end phone. Phrases containing kanji show no romaji line, as the spec allows. |
| App size | Main bundle 98 KB (33 KB gzipped). Whole app with the language libraries is 446 KB precached for offline use. |
| Offline | Service worker precaches the app. History and Favorites replay with no network (end-to-end test). |
| Accessibility | axe-core finds no WCAG 2 A/AA problems on any screen, in light and dark mode. No sideways scrolling at 360 px at all three text sizes. |

## Could not be checked from the development machine

The development machine's network blocks `api.languagetool.org` and `api.mymemory.translated.net`,
so these must be confirmed from the deployed site, on the phone:

| Item | How to check | Expected |
|---|---|---|
| LanguageTool from the browser (CORS) | Check page: "Grammar checker" line | ✓ with "issues found". The public API is documented as usable from browsers. If it fails, the app simply skips the grammar check. |
| MyMemory from the browser (CORS) | Check page: "Translator" lines | ✓ with a Spanish sentence |
| MyMemory accepts `es-MX` | Check page: "en→es-MX" line | ✓. If it says invalid language, the app already falls back to `es` automatically. |
| MyMemory daily limit | Use the app normally | About 5,000 characters/day with no email set (`src/config/app.ts`). The quota message is handled. |
| Voices on the phone | Check page: "Voice: …" lines | Spanish shows a `es-US` or `es-MX` voice. Install missing voices via the in-app voice help. |
| Microphone check in the installed app | Practice screen → Say it, check me | Chrome on Android supports it; it needs internet. |
| Installed as an app | Check page: "Installed on home screen" | ✓ when opened from the home-screen icon. |
