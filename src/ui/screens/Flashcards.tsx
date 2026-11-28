import { useEffect, useState } from 'preact/hooks';
import { getLanguage } from '../../config/languages';
import { BUILT_IN_TOPICS, builtInPhrasesFor, seededText } from '../../data/seed';
import type { Phrase } from '../../data/types';
import { soundsLike } from '../../pronounce';
import { cardTokens, glossWord } from '../../practice/gloss';
import { translate } from '../../services/translate';
import { speak } from '../../services/tts';
import { useApp } from '../context';
import { FAILURE_MESSAGES } from '../actions';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';
import { Dialog } from '../components/Dialog';

export type FlashFilter = 'all' | 'me' | 'patient';
export const ALL_TOPICS = 'all';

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

/** Props for a button that shows something only while it is pressed. */
function holdProps(onHold: () => void, onRelease: () => void) {
  return {
    // Keep the press on this button until the finger lifts, even if the card changes size underneath.
    onPointerDown: (e: PointerEvent) => {
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* not supported */
      }
      onHold();
    },
    onPointerUp: onRelease,
    onPointerCancel: onRelease,
    onLostPointerCapture: onRelease,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        onHold();
      }
    },
    onKeyUp: onRelease,
    onBlur: onRelease,
    onContextMenu: (e: Event) => e.preventDefault(),
  };
}

/**
 * Flashcards: the phrase is shown in the practice language only.
 * Hold a word to see what that word means; let go and the word comes back.
 */
export function Flashcards({ topicId, filter = 'all' }: { topicId: string; filter?: FlashFilter }) {
  const { repo, settings, go } = useApp();
  const [title, setTitle] = useState<string | null | undefined>(undefined);
  const [all, setAll] = useState<Phrase[]>([]);
  const [deck, setDeck] = useState<Phrase[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [held, setHeld] = useState<number | 'all' | null>(null);
  const [glosses, setGlosses] = useState<Record<number, string>>({});
  const [isShuffled, setIsShuffled] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const lang = getLanguage(settings.targetLang);

  useEffect(() => {
    (async () => {
      let list: Phrase[];
      if (topicId === ALL_TOPICS) {
        const builtIn = BUILT_IN_TOPICS.filter((t) => !settings.hiddenTopicIds.includes(t.id)).flatMap((t) => builtInPhrasesFor(t.id));
        list = [...builtIn, ...(await repo.listUserPhrases())];
        setTitle('All topics');
      } else {
        const t = BUILT_IN_TOPICS.find((x) => x.id === topicId) ?? (await repo.listUserTopics()).find((x) => x.id === topicId);
        if (!t) {
          setTitle(null);
          return;
        }
        setTitle(t.name);
        list = t.builtIn ? builtInPhrasesFor(t.id) : await repo.listUserPhrases(t.id);
      }
      list = list.filter((p) => filter === 'all' || p.speaker === filter);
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
    setHeld(null);
    setGlosses({});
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

  if (title === undefined) return <div class="screen"><TopBar title="Flashcards" /><span class="spinner" aria-label="Loading" /></div>;
  if (title === null || all.length === 0) {
    return (
      <div class="screen">
        <TopBar title="Flashcards" />
        <p>There are no phrases here to practice yet.</p>
      </div>
    );
  }

  const answeredCount = deck.filter((p) => p.id in answers).length;
  const knewCount = deck.filter((p) => answers[p.id] === true).length;
  const missed = deck.filter((p) => answers[p.id] === false);

  const restart = (cards: Phrase[]) => {
    setDeck(cards);
    setIndex(0);
    setAnswers({});
  };

  const answer = (knew: boolean) => {
    setAnswers((a) => ({ ...a, [current.id]: knew }));
    setIndex((i) => i + 1);
  };

  const holdWord = async (i: number, word: string) => {
    setHeld(i);
    if (glosses[i] !== undefined) return;
    const g = await glossWord(word, settings.targetLang, repo.cacheStore());
    setGlosses((m) => ({ ...m, [i]: g ?? '(no meaning found)' }));
  };
  /** Only clear the hold this button started, so moving to another button doesn't cancel it. */
  const release = (which: number | 'all') => () => setHeld((h) => (h === which ? null : h));

  const play = () =>
    shown && speak(shown.text, settings.targetLang, settings.slow ? settings.rateSlow : settings.rateNormal, settings.voiceByLang[settings.targetLang]);

  const answeredList = listOpen && (
    <Dialog title={`Cards so far (${answeredCount})`} onClose={() => setListOpen(false)}>
      {answeredCount === 0 ? (
        <p>You haven't answered any cards yet.</p>
      ) : (
        <ul class="list">
          {deck.map((p, i) =>
            p.id in answers ? (
              <li key={p.id}>
                <button
                  type="button"
                  class="btn btn-block"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => {
                    setIndex(i);
                    setListOpen(false);
                  }}
                >
                  <span aria-label={answers[p.id] ? 'Knew it' : 'Not yet'}>{answers[p.id] ? '✓' : '✗'}</span>
                  <span>
                    <span lang={lang.key} style={{ display: 'block' }}>
                      {seededText(p, settings.targetLang, settings.formality)?.text ?? p.english}
                    </span>
                    <span class="muted small" lang="en">
                      {p.english}
                    </span>
                  </span>
                </button>
              </li>
            ) : null,
          )}
        </ul>
      )}
      <div style={{ marginTop: '12px' }}>
        <BigButton block onClick={() => setListOpen(false)}>
          Close
        </BigButton>
      </div>
    </Dialog>
  );

  // ---- finished
  if (!current) {
    return (
      <div class="screen">
        <TopBar title="Flashcards" />
        <h2>All done!</h2>
        <p style={{ fontSize: '1.2em' }}>
          You knew <strong>{knewCount}</strong> of <strong>{deck.length}</strong>.
        </p>
        <div class="stack">
          {missed.length > 0 && (
            <BigButton variant="primary" big block onClick={() => restart(missed)}>
              Practice the {missed.length} I missed
            </BigButton>
          )}
          <BigButton block icon="📋" onClick={() => setListOpen(true)}>
            Review my answers
          </BigButton>
          <BigButton block icon="◀" onClick={() => setIndex(deck.length - 1)}>
            Previous card
          </BigButton>
          <BigButton block onClick={() => restart(isShuffled ? shuffled(all) : all)}>
            Start over
          </BigButton>
          <BigButton block onClick={() => go(topicId === ALL_TOPICS ? '/topics' : `/topic/${topicId}`, { replace: true })}>
            {topicId === ALL_TOPICS ? 'Back to Topics' : `Back to ${title}`}
          </BigButton>
        </div>
        {answeredList}
      </div>
    );
  }

  const previous = current.id in answers ? answers[current.id] : undefined;
  const tokens = shown ? cardTokens(shown.text, lang.segmentation, lang.sttLang) : [];

  return (
    <div class="screen">
      <TopBar title={`Flashcards: ${title}`} />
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
        </div>
      ) : !shown ? (
        <div class="big-phrase" aria-busy="true">
          <span class="spinner" aria-label="Loading" />
        </div>
      ) : (
        <>
          <div class="big-phrase flash-card" data-testid="flashcard" lang={held === 'all' ? 'en' : lang.key}>
            {held === 'all' ? (
              <span data-testid="flash-english">{current.english}</span>
            ) : (
              tokens.map((t, i) =>
                t.word ? (
                  <button
                    key={i}
                    type="button"
                    class={`hold-word${held === i ? ' held' : ''}`}
                    aria-label={held === i ? `${t.text}: ${glosses[i] ?? '…'}` : `${t.text}. Hold to see what it means`}
                    {...holdProps(() => holdWord(i, t.text), release(i))}
                  >
                    {held === i ? (
                      <span lang="en" data-testid="word-gloss">
                        {glosses[i] ?? '…'}
                      </span>
                    ) : (
                      t.text
                    )}
                  </button>
                ) : (
                  <span key={i}>{t.text}</span>
                ),
              )
            )}
          </div>
          <p class="tap-hint">Press and hold a word to see what it means. Let go to hide it.</p>
          {shown.line && held !== null && <p class="sounds-like">{shown.line}</p>}

          <div class="row" style={{ marginTop: '8px' }}>
            <button type="button" class="btn" {...holdProps(() => setHeld('all'), release('all'))}>
              <span class="icon" aria-hidden="true">👁</span>
              <span>Hold to see the whole phrase</span>
            </button>
            <BigButton icon="🔊" style={{ flex: '0 0 auto' }} onClick={play}>
              Hear it
            </BigButton>
          </div>
        </>
      )}

      {previous !== undefined && (
        <p class="muted small" style={{ textAlign: 'center' }}>
          You marked this card: {previous ? '✓ knew it' : '✗ not yet'}
        </p>
      )}

      <div class="row" style={{ marginTop: '14px' }}>
        <BigButton variant="primary" big icon="✓" onClick={() => answer(true)}>
          I knew it, next
        </BigButton>
        <BigButton big icon="✗" onClick={() => answer(false)}>
          Not yet, next
        </BigButton>
      </div>
      <div class="row" style={{ marginTop: '10px' }}>
        <BigButton icon="◀" disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
          Previous
        </BigButton>
        <BigButton icon="📋" onClick={() => setListOpen(true)}>
          Cards so far ({answeredCount})
        </BigButton>
      </div>
      {answeredList}
    </div>
  );
}
