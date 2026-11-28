import { getLanguage } from '../../config/languages';
import { segmentWords } from '../../practice/segment';

export function WordChips({ text, langKey, onSpeak }: { text: string; langKey: string; onSpeak: (word: string) => void }) {
  const words = segmentWords(text, getLanguage(langKey));
  if (words.length < 2) return null;
  return (
    <div>
      <p class="tap-hint">Tap a word to hear just that word</p>
      <div class="chips" lang={langKey}>
        {words.map((w, i) => (
          <button key={i} type="button" class="chip" onClick={() => onSpeak(w.speak)}>
            {w.display}
          </button>
        ))}
      </div>
    </div>
  );
}
