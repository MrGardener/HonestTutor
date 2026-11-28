import { useState } from 'preact/hooks';
import { getLanguage } from '../../config/languages';
import { checkGrammar, type Correction } from '../../services/grammar';
import { useApp } from '../context';
import { FAILURE_MESSAGES, translateAndSave } from '../actions';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';
import { Dialog } from '../components/Dialog';
import { LanguagePicker } from '../components/LanguagePicker';

type Stage =
  | { kind: 'typing' }
  | { kind: 'checking' }
  | { kind: 'suggest'; correction: Correction }
  | { kind: 'translating' }
  | { kind: 'failed'; reason: 'offline' | 'quota' | 'error' };

export function Translate() {
  const { repo, settings, updateSettings, go } = useApp();
  const [text, setText] = useState('');
  const [stage, setStage] = useState<Stage>({ kind: 'typing' });
  const [picking, setPicking] = useState(false);
  const lang = getLanguage(settings.targetLang);

  const doTranslate = async (english: string) => {
    setStage({ kind: 'translating' });
    const r = await translateAndSave(repo, english, settings.targetLang);
    if (r.ok) go(`/practice/${r.card.id}`, { replace: true });
    else setStage({ kind: 'failed', reason: r.reason });
  };

  const start = async () => {
    const english = text.trim();
    if (!english) return;
    setStage({ kind: 'checking' });
    const correction = await checkGrammar(english);
    if (correction) setStage({ kind: 'suggest', correction });
    else await doTranslate(english);
  };

  const busy = stage.kind === 'checking' || stage.kind === 'translating';

  return (
    <div class="screen">
      <TopBar title="Translate a phrase" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        <label class="field" for="english">
          Type what you want to say in English
        </label>
        <textarea
          id="english"
          value={text}
          autoComplete="off"
          autoCapitalize="sentences"
          onInput={(e) => {
            setText(e.currentTarget.value);
            if (stage.kind === 'failed') setStage({ kind: 'typing' });
          }}
          disabled={busy}
        />
        <div class="row" style={{ margin: '12px 0', alignItems: 'center' }}>
          <span>Into:</span>
          <BigButton onClick={() => setPicking(true)} aria-label={`Language: ${lang.name}. Tap to change`} disabled={busy}>
            {lang.name} ▾
          </BigButton>
        </div>
        <button type="submit" class="btn btn-primary btn-big btn-block" disabled={!text.trim() || busy}>
          {busy ? (
            <>
              <span class="spinner" aria-hidden="true" />
              <span>{stage.kind === 'checking' ? 'Checking…' : 'Translating…'}</span>
            </>
          ) : (
            'Translate'
          )}
        </button>
      </form>

      {stage.kind === 'failed' && (
        <div class="note note-warn" role="alert">
          <p>{FAILURE_MESSAGES[stage.reason]}</p>
          <BigButton block onClick={() => go('/history')}>
            Go to History
          </BigButton>
        </div>
      )}

      {stage.kind === 'suggest' && (
        <Dialog title="Did you mean:" onClose={() => setStage({ kind: 'typing' })}>
          <p style={{ fontSize: '1.2em' }} data-testid="suggestion">
            {stage.correction.segments.map((s, i) =>
              s.changed ? (
                <mark key={i} class="changed">
                  {s.text}
                </mark>
              ) : (
                <span key={i}>{s.text}</span>
              ),
            )}
          </p>
          <div class="stack" style={{ marginTop: '16px' }}>
            <BigButton
              variant="primary"
              big
              onClick={() => {
                setText(stage.correction.corrected);
                doTranslate(stage.correction.corrected);
              }}
            >
              Yes, use this
            </BigButton>
            <BigButton big onClick={() => doTranslate(text.trim())}>
              Keep mine
            </BigButton>
          </div>
        </Dialog>
      )}

      {picking && (
        <Dialog title="Which language?" onClose={() => setPicking(false)}>
          <LanguagePicker
            value={settings.targetLang}
            onPick={async (targetLang) => {
              await updateSettings({ targetLang });
              setPicking(false);
            }}
          />
        </Dialog>
      )}
    </div>
  );
}
