import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Repo } from '../data/repo';
import type { Settings } from '../data/types';
import { AppContext, type AppApi, type ConfirmOptions, type PromptOptions } from './context';
import { goBack, matchRoute, navigate, useRoute } from './router';
import { Dialog } from './components/Dialog';
import { Toast } from './components/Toast';
import { BigButton } from './components/BigButton';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { Translate } from './screens/Translate';
import { Practice } from './screens/Practice';
import { Topics } from './screens/Topics';
import { TopicDetail } from './screens/TopicDetail';
import { History } from './screens/History';
import { Favorites } from './screens/Favorites';
import { SettingsScreen } from './screens/Settings';
import { Help } from './screens/Help';
import { VoiceHelp } from './screens/VoiceHelp';
import { ServiceCheck } from './screens/ServiceCheck';
import { Flashcards, type FlashFilter } from './screens/Flashcards';

type DialogState =
  | { kind: 'confirm'; opts: ConfirmOptions; resolve: (v: boolean) => void }
  | { kind: 'prompt'; opts: PromptOptions; resolve: (v: string | null) => void };

interface ToastState {
  id: number;
  message: string;
  undo?: () => void | Promise<void>;
}

const TOAST_MS = 6000;

function PromptForm({ opts, done }: { opts: PromptOptions; done: (v: string | null) => void }) {
  const [value, setValue] = useState(opts.initial ?? '');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) done(value.trim());
      }}
    >
      <label class="field" for="prompt-input">
        {opts.label}
      </label>
      <input id="prompt-input" type="text" value={value} onInput={(e) => setValue(e.currentTarget.value)} />
      <div class="row" style={{ marginTop: '16px' }}>
        <BigButton onClick={() => done(null)}>Cancel</BigButton>
        <button type="submit" class="btn btn-primary" disabled={!value.trim()}>
          {opts.confirmLabel}
        </button>
      </div>
    </form>
  );
}

function Routes({ path }: { path: string }) {
  let m: Record<string, string> | null;
  if ((m = matchRoute(path, '/practice/:cardId'))) return <Practice cardId={m.cardId} />;
  if ((m = matchRoute(path, '/topic/:topicId'))) return <TopicDetail topicId={m.topicId} />;
  if ((m = matchRoute(path, '/flashcards/:topicId'))) return <Flashcards topicId={m.topicId} />;
  if ((m = matchRoute(path, '/flashcards/:topicId/:filter'))) return <Flashcards topicId={m.topicId} filter={m.filter as FlashFilter} />;
  switch (path) {
    case '/translate':
      return <Translate />;
    case '/topics':
      return <Topics />;
    case '/history':
      return <History />;
    case '/favorites':
      return <Favorites />;
    case '/settings':
      return <SettingsScreen />;
    case '/help':
      return <Help />;
    case '/voice-help':
      return <VoiceHelp />;
    case '/check':
      return <ServiceCheck />;
    default:
      return <Home />;
  }
}

export function App({ repo, initialSettings }: { repo: Repo; initialSettings: Settings }) {
  const [settings, setSettings] = useState(initialSettings);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number>();
  const path = useRoute();

  useEffect(() => {
    document.documentElement.dataset.scale = settings.textScale;
  }, [settings.textScale]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  const api: AppApi = useMemo(
    () => ({
      repo,
      settings,
      async updateSettings(patch) {
        setSettings(await repo.saveSettings(patch));
      },
      go: (p, opts) => navigate(p, opts?.replace),
      back: goBack,
      toast(message, undo) {
        window.clearTimeout(toastTimer.current);
        setToast({ id: Date.now(), message, undo });
        toastTimer.current = window.setTimeout(() => setToast(null), TOAST_MS);
      },
      confirm: (opts) => new Promise((resolve) => setDialog({ kind: 'confirm', opts, resolve })),
      prompt: (opts) => new Promise((resolve) => setDialog({ kind: 'prompt', opts, resolve })),
    }),
    [repo, settings],
  );

  const closeDialog = (value: boolean | string | null) => {
    if (!dialog) return;
    if (dialog.kind === 'confirm') dialog.resolve(value === true);
    else dialog.resolve(typeof value === 'string' ? value : null);
    setDialog(null);
  };

  return (
    <AppContext.Provider value={api}>
      <main>{settings.onboarded ? <Routes path={path} /> : <Onboarding />}</main>
      {!repo.persistent && settings.onboarded && path === '/' && (
        <div class="screen" style={{ paddingTop: 0 }}>
          <p class="note note-warn">This phone isn't letting the app save. Phrases will be forgotten when you close it.</p>
        </div>
      )}
      {dialog?.kind === 'confirm' && (
        <Dialog title={dialog.opts.title} onClose={() => closeDialog(false)}>
          {dialog.opts.message && <p>{dialog.opts.message}</p>}
          <div class="row" style={{ marginTop: '16px' }}>
            <BigButton onClick={() => closeDialog(false)}>{dialog.opts.cancelLabel ?? 'Cancel'}</BigButton>
            <BigButton variant={dialog.opts.danger ? 'danger' : 'primary'} onClick={() => closeDialog(true)}>
              {dialog.opts.confirmLabel}
            </BigButton>
          </div>
        </Dialog>
      )}
      {dialog?.kind === 'prompt' && (
        <Dialog title={dialog.opts.title} onClose={() => closeDialog(null)}>
          <PromptForm opts={dialog.opts} done={closeDialog} />
        </Dialog>
      )}
      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          onUndo={
            toast.undo &&
            (async () => {
              const undo = toast.undo!;
              setToast(null);
              await undo();
            })
          }
        />
      )}
    </AppContext.Provider>
  );
}
