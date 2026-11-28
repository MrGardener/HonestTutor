import { useState } from 'preact/hooks';
import { getLanguage } from '../../config/languages';
import { scoreAttempt, type AttemptResult } from '../../practice/score';
import { listen, stopListening, SttError, sttSupported, type SttErrorKind } from '../../services/stt';
import { BigButton } from './BigButton';

const MIC_KEY = 'pc-mic-explained';

const ERRORS: Record<SttErrorKind, string> = {
  unsupported: "This phone's browser can't listen. The other buttons still work.",
  permission: "The app isn't allowed to use the microphone. To allow it: tap the lock icon next to the web address, then Permissions, then Microphone.",
  offline: 'Listening needs internet. Please try again when you are online.',
  'no-speech': "I didn't hear anything. Tap the button, then say the phrase.",
  error: "Something went wrong while listening. Please try again.",
};

type State =
  | { kind: 'idle' }
  | { kind: 'explain' }
  | { kind: 'listening' }
  | { kind: 'result'; result: AttemptResult }
  | { kind: 'error'; error: SttErrorKind };

export function SayIt({ target, langKey, onPlay }: { target: string; langKey: string; onPlay: () => void }) {
  const [state, setState] = useState<State>({ kind: 'idle' });
  const lang = getLanguage(langKey);

  if (!sttSupported()) {
    return <p class="muted small">{ERRORS.unsupported}</p>;
  }

  const run = async () => {
    setState({ kind: 'listening' });
    try {
      const alts = await listen(lang.sttLang);
      setState({ kind: 'result', result: scoreAttempt(target, alts, lang) });
    } catch (err) {
      setState({ kind: 'error', error: err instanceof SttError ? err.kind : 'error' });
    }
  };

  const start = () => {
    let explained = false;
    try {
      explained = localStorage.getItem(MIC_KEY) === '1';
    } catch {
      /* ignore */
    }
    if (!explained) setState({ kind: 'explain' });
    else run();
  };

  return (
    <section aria-live="polite" style={{ marginTop: '16px' }}>
      {state.kind === 'listening' ? (
        <BigButton variant="primary" big block icon="🎤" onClick={() => stopListening()}>
          Listening… say it now
        </BigButton>
      ) : (
        <BigButton variant="primary" big block icon="🎤" onClick={start}>
          Say it, check me
        </BigButton>
      )}

      {state.kind === 'explain' && (
        <div class="note note-info">
          <p>The app will ask to use your microphone so it can listen. Tap "Allow" when your phone asks.</p>
          <BigButton
            variant="primary"
            block
            onClick={() => {
              try {
                localStorage.setItem(MIC_KEY, '1');
              } catch {
                /* ignore */
              }
              run();
            }}
          >
            OK, start listening
          </BigButton>
        </div>
      )}

      {state.kind === 'error' && (
        <div class="note note-warn" role="alert">
          {ERRORS[state.error]}
        </div>
      )}

      {state.kind === 'result' && <Result result={state.result} langKey={langKey} onPlay={onPlay} />}
    </section>
  );
}

function Result({ result, langKey, onPlay }: { result: AttemptResult; langKey: string; onPlay: () => void }) {
  if (result.verdict === 'great') {
    return (
      <div class="note note-good" role="status">
        <p style={{ fontSize: '1.25em', fontWeight: 800 }}>Great! It understood you.</p>
      </div>
    );
  }
  const heard = (
    <p>
      It heard:{' '}
      <span lang={langKey}>
        {result.words.map((w, i) => (
          <span key={i}>
            {w.ok ? w.text : <mark class="diff-bad">{w.text}</mark>}
            {getLanguage(langKey).segmentation === 'space' ? ' ' : ''}
          </span>
        ))}
      </span>
    </p>
  );
  if (result.verdict === 'close') {
    return (
      <div class="note note-warn" role="status">
        <p style={{ fontSize: '1.2em', fontWeight: 800 }}>Close! Try again.</p>
        {heard}
      </div>
    );
  }
  return (
    <div class="note note-bad" role="status">
      <p style={{ fontSize: '1.2em', fontWeight: 800 }}>Let's try again. Listen first, then say it slowly.</p>
      {result.heard && heard}
      <BigButton block icon="🔊" onClick={onPlay}>
        Play
      </BigButton>
    </div>
  );
}
