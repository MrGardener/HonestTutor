import { useEffect, useState } from 'preact/hooks';
import { getLanguage } from '../../config/languages';
import { seededText } from '../../data/seed';
import type { Card, Phrase } from '../../data/types';
import { soundsLike } from '../../pronounce';
import { hasVoiceFor, speak } from '../../services/tts';
import { useApp } from '../context';
import { findPhrase, openPhrase } from '../actions';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';
import { WordChips } from '../components/WordChips';
import { FormalityToggle } from '../components/FormalityToggle';
import { SayIt } from '../components/SayIt';
import { AddToTopic } from '../components/AddToTopic';

const SPEAKER_LABEL = { me: 'You say (to patient)', patient: 'Patient says', any: '' } as const;

export function Practice({ cardId }: { cardId: string }) {
  const { repo, settings, updateSettings, go, toast } = useApp();
  const [card, setCard] = useState<Card | null | undefined>(undefined);
  const [phrase, setPhrase] = useState<Phrase | undefined>();
  const [line, setLine] = useState<string | null>(null);
  const [voiceOk, setVoiceOk] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const c = await repo.getCard(cardId);
      if (!alive) return;
      setCard(c ?? null);
      if (!c) return;
      setPhrase(c.phraseId ? await findPhrase(repo, c.phraseId) : undefined);
      setLine(c.soundsLike ?? (await soundsLike(c.translated, c.langKey)));
      setVoiceOk(await hasVoiceFor(c.langKey));
    })();
    return () => {
      alive = false;
    };
  }, [cardId]);

  if (card === undefined) return <div class="screen"><TopBar title="Practice" /><span class="spinner" aria-label="Loading" /></div>;
  if (card === null) {
    return (
      <div class="screen">
        <TopBar title="Practice" />
        <p>This phrase isn't saved anymore.</p>
        <BigButton variant="primary" block onClick={() => go('/', { replace: true })}>
          Go to Home
        </BigButton>
      </div>
    );
  }

  const lang = getLanguage(card.langKey);
  const rate = settings.slow ? settings.rateSlow : settings.rateNormal;
  const voice = settings.voiceByLang[card.langKey];
  const play = (text = card.translated) => {
    speak(text, card.langKey, rate, voice);
    if (text === card.translated) repo.markPlayed(card.id);
  };

  const seeded = phrase ? seededText(phrase, card.langKey, settings.formality) : null;
  const showToggle = !!seeded?.hasBoth;
  const currentFormality = card.formality === 'casual' ? 'casual' : 'formal';

  const switchFormality = async (f: 'formal' | 'casual') => {
    if (!phrase || f === currentFormality) return;
    await updateSettings({ formality: f });
    const r = await openPhrase(repo, phrase, { ...settings, formality: f }, f);
    if (r.ok) go(`/practice/${r.card.id}`, { replace: true });
  };

  const toggleFavorite = async () => {
    const next = await repo.setFavorite(card.id, !card.favorite);
    if (next) {
      setCard(next);
      toast(next.favorite ? 'Saved to favorites' : 'Removed from favorites');
    }
  };

  return (
    <div class="screen">
      <TopBar title="Practice" />

      {phrase && phrase.speaker !== 'any' && <span class="speaker">{SPEAKER_LABEL[phrase.speaker]}</span>}
      <p class="english" lang="en">
        {card.english}
      </p>

      <button type="button" class="big-phrase" lang={card.langKey} onClick={() => play()} aria-describedby="tap-hint">
        {card.translated}
      </button>
      <p class="tap-hint" id="tap-hint">
        🔊 Tap to hear it again
      </p>

      {line && (
        <p class="sounds-like" aria-label={`Sounds like: ${line}`} data-testid="sounds-like">
          {line.split(' ').map((w, i) => (
            <span key={i}>
              {i > 0 && ' '}
              <span class="w">{w}</span>
            </span>
          ))}
        </p>
      )}

      {!voiceOk && (
        <div class="note note-warn">
          <p>Your phone doesn't have a {lang.name} voice yet, so you can't hear it.</p>
          <BigButton block onClick={() => go('/voice-help')}>
            How to add a voice
          </BigButton>
        </div>
      )}

      <WordChips text={card.translated} langKey={card.langKey} onSpeak={(w) => play(w)} />

      <div class="row">
        <BigButton icon="🔊" onClick={() => play()}>
          Play
        </BigButton>
        <BigButton icon="🐢" aria-pressed={settings.slow} onClick={() => updateSettings({ slow: !settings.slow })}>
          {settings.slow ? 'Slow: on' : 'Slow'}
        </BigButton>
        <BigButton icon={card.favorite ? '★' : '☆'} aria-pressed={card.favorite} onClick={toggleFavorite}>
          {card.favorite ? 'Saved to favorites' : 'Favorite'}
        </BigButton>
      </div>

      {showToggle && (
        <div style={{ marginTop: '14px' }}>
          <FormalityToggle value={currentFormality} onChange={switchFormality} />
        </div>
      )}
      {card.source === 'mymemory' && lang.hasFormality && (
        <p class="muted small">Free translation, may be formal or casual.</p>
      )}
      {card.lowConfidence && <p class="note note-warn">This translation may not be accurate.</p>}

      <SayIt target={card.translated} langKey={card.langKey} onPlay={() => play()} />

      {!phrase?.builtIn && (
        <div style={{ marginTop: '16px' }}>
          <BigButton block icon="📁" onClick={() => setAdding(true)}>
            Add to a topic
          </BigButton>
        </div>
      )}
      {adding && <AddToTopic english={card.english} onClose={() => setAdding(false)} />}
    </div>
  );
}
