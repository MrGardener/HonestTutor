import { useEffect, useState } from 'preact/hooks';
import { getLanguage } from '../../config/languages';
import { BUILT_IN_TOPICS, builtInPhrasesFor, seededText } from '../../data/seed';
import type { Phrase, Topic } from '../../data/types';
import { soundsLike } from '../../pronounce';
import { translate } from '../../services/translate';
import { speak } from '../../services/tts';
import { useApp } from '../context';
import { FAILURE_MESSAGES } from '../actions';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';

export type FlashFilter = 'all' | 'me' | 'patient';

interface Shown {
  text: string;
  line: string | null;
}

function shuffled<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Flashcards: shows the phrase in the practice language only; tap to see the English. */
export function Flashcards({ topicId, filter = 'all' }: { topicId: string; filter?: FlashFilter }) {
  const { repo, settings, go } = useApp();
  const [topic, setTopic] = useState<Topic | null | undefined>(undefined);
  const [all, setAll] = useState<Phrase[]>([]);
  const [deck, setDeck] = useState<Phrase[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [shown, setShown] = useState<Shown | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missed, setMissed] = useState<Phrase[]>([]);
  const [knew, setKnew] = useState(0);
  const [isShuffled, setIsShuffled] = useState(false);
  const lang = getLanguage(settings.targetLang);

  useEffect(() => {
    (async () => {
      const t = BUILT_IN_TOPICS.find((x) => x.id === topicId) ?? (await repo.listUserTopics()).find((x) => x.id === topicId) ?? null;
      setTopic(t);
      if (!t) return;
      const list = (t.builtIn ? builtInPhrasesFor(t.id) : await repo.listUserPhrases(t.id)).filter(
        (p) => filter === 'all' || p.speaker === filter,
      );
      setAll(list);
      setDeck(list);
    })();
  }, [topicId, filter]);

  const current = deck[index];

  useEffect(() => {
    if (!current) return;
    let alive = true;
    setShown(null);
    setError(null);
    setRevealed(false);
    (async () => {
      const seeded = seededText(current, settings.targetLang, settings.formality);
      let text = seeded?.text;
      if (!text) {
        const r = await translate(current.english, settings.targetLang, repo.cacheStore());
        if (!alive) return;
        if (!r.ok) {
          setError(FAILURE_MESSAGES[r.reason]);
          return;
        }
        text = r.text;
      }
      const line = await soundsLike(text, settings.targetLang);
      if (alive) setShown({ text, line });
    })();
    return () => {
      alive = false;
    };
  }, [current, settings.targetLang, settings.formality]);

  if (topic === undefined) return <div class="screen"><TopBar title="Flashcards" /><span class="spinner" aria-label="Loading" /></div>;
  if (topic === null || all.length === 0) {
    return (
      <div class="screen">
        <TopBar title="Flashcards" />
        <p>There are no phrases here to practice yet.</p>
      </div>
    );
  }

  const restart = (cards: Phrase[]) => {
    setDeck(cards);
    setIndex(0);
    setMissed([]);
    setKnew(0);
  };

  const next = (knewIt: boolean) => {
    if (knewIt) setKnew((k) => k + 1);
    else setMissed((m) => [...m, current]);
    setIndex((i) => i + 1);
  };

  const play = () => shown && speak(shown.text, settings.targetLang, settings.slow ? settings.rateSlow : settings.rateNormal, settings.voiceByLang[settings.targetLang]);

  // ---- finished
  if (!current) {
    return (
      <div class="screen">
        <TopBar title="Flashcards" />
        <h2>All done!</h2>
        <p style={{ fontSize: '1.2em' }}>
          You knew <strong>{knew}</strong> of <strong>{deck.length}</strong>.
        </p>
        <div class="stack">
          {missed.length > 0 && (
            <BigButton variant="primary" big block onClick={() => restart(missed)}>
              Practice the {missed.length} I missed
            </BigButton>
          )}
          <BigButton block onClick={() => restart(isShuffled ? shuffled(all) : all)}>
            Start over
          </BigButton>
          <BigButton block onClick={() => go(`/topic/${topic.id}`, { replace: true })}>
            Back to {topic.name}
          </BigButton>
        </div>
      </div>
    );
  }

  return (
    <div class="screen">
      <TopBar title={`Flashcards: ${topic.name}`} />
      <div class="row" style={{ alignItems: 'center', marginBottom: '10px' }}>
        <span class="muted" style={{ flex: 1 }} aria-live="polite">
          Card {index + 1} of {deck.length}
        </span>
        <BigButton
          icon="🔀"
          aria-pressed={isShuffled}
          style={{ flex: '0 0 auto' }}
          onClick={() => {
            const on = !isShuffled;
            setIsShuffled(on);
            restart(on ? shuffled(all) : all);
          }}
        >
          {isShuffled ? 'Shuffled' : 'Shuffle'}
        </BigButton>
      </div>

      {error ? (
        <div class="note note-warn" role="alert">
          <p>{error}</p>
          <BigButton block onClick={() => setIndex((i) => i + 1)}>
            Skip this card
          </BigButton>
        </div>
      ) : !shown ? (
        <p class="big-phrase" aria-busy="true">
          <span class="spinner" aria-label="Loading" />
        </p>
      ) : (
        <>
          <button
            type="button"
            class="big-phrase"
            lang={lang.key}
            data-testid="flashcard"
            aria-expanded={revealed}
            onClick={() => setRevealed(true)}
          >
            {shown.text}
            {revealed && (
              <span lang="en" data-testid="flash-english" style={{ display: 'block', fontSize: '0.6em', fontWeight: 600, marginTop: '12px', borderTop: '2px solid var(--primary)', paddingTop: '10px' }}>
                {current.english}
              </span>
            )}
          </button>
          {revealed && shown.line && <p class="sounds-like">{shown.line}</p>}
          {!revealed && <p class="tap-hint">Say what it means, then tap the card to check.</p>}

          <div class="stack" style={{ marginTop: '12px' }}>
            {!revealed ? (
              <BigButton variant="primary" big block onClick={() => setRevealed(true)}>
                Show English
              </BigButton>
            ) : (
              <div class="row">
                <BigButton variant="primary" big icon="✓" onClick={() => next(true)}>
                  I knew it
                </BigButton>
                <BigButton big icon="✗" onClick={() => next(false)}>
                  Not yet
                </BigButton>
              </div>
            )}
            <BigButton icon="🔊" block onClick={play}>
              Hear it
            </BigButton>
          </div>
        </>
      )}
    </div>
  );
}
