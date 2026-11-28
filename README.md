# Phrase Coach

A home-screen web app for Android that helps you learn to **say phrases in other languages**.
Type a phrase in English, and the app checks the grammar, translates it, and lets you practice:
hear it (again and again, slowly, word by word), read a "sounds-like" spelling, and say it into
the microphone to get checked.

- Free services only. No accounts, no keys. Your phrases stay on your phone.
- Spanish (Latin America), French, Italian, Portuguese (Brazil), German, Japanese, Chinese and Korean.
- About 2,900 ready-made phrases in 14 topics (at least 200 each), focused on healthcare work:
  physical therapy, body parts, around the house, nursing care, doctor's exam, medications,
  hospital stay and discharge, plus everyday life, numbers and times, small talk, food and travel.
  Spanish comes in formal and casual forms.
- Flashcards for any topic or all topics: hold a word to see its English meaning.

Live app: `https://mrgardener.github.io/HonestTutor/` (once GitHub Pages is turned on).

## For the helper installing it

See [docs/install-guide.md](docs/install-guide.md).

## Development

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests
npm run e2e        # end-to-end tests (Playwright)
npm run build      # production build into dist/
```

- Design spec: [docs/spec.md](docs/spec.md)
- Feasibility checks: [docs/probes.md](docs/probes.md)
- Spanish content review checklist: [docs/content-review.md](docs/content-review.md)

### Adding a language

Add one entry to `src/config/languages.ts`. Everything else (translation, voices, microphone,
word buttons) picks it up.

### Deploying

Every push to `main` runs the tests and publishes to GitHub Pages
(`.github/workflows/deploy.yml`). One-time setup: repository **Settings → Pages → Source: GitHub Actions**.
Free GitHub accounts need the repository to be **public** for Pages.

## License

MIT © MrGardener
