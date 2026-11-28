import { useEffect, useRef, useState } from 'preact/hooks';
import { getLanguage } from '../../config/languages';
import { BackupError, backupFileName, buildBackup, mergeBackup, parseBackup, type BackupFile } from '../../data/backup';
import { BUILT_IN_TOPICS } from '../../data/seed';
import { loadVoices, speak, voicesFor } from '../../services/tts';
import { useApp } from '../context';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';
import { Dialog } from '../components/Dialog';
import { LanguagePicker } from '../components/LanguagePicker';
import { SizePicker } from '../components/SizePicker';

const NORMAL_SPEEDS = [
  { v: 0.8, label: 'A bit slower' },
  { v: 0.9, label: 'Relaxed' },
  { v: 1, label: 'Normal' },
];
const SLOW_SPEEDS = [
  { v: 0.45, label: 'Very slow' },
  { v: 0.6, label: 'Slow' },
  { v: 0.75, label: 'A little slow' },
];
const MONTH = 30 * 86_400_000;

export function SettingsScreen() {
  const { repo, settings, updateSettings, go, toast, confirm } = useApp();
  const [pickingLang, setPickingLang] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [restore, setRestore] = useState<BackupFile | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [hasCards, setHasCards] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const lang = getLanguage(settings.targetLang);

  useEffect(() => {
    loadVoices().then((all) => setVoices(voicesFor(all, lang.ttsLangs)));
    repo.listCards().then((c) => setHasCards(c.length > 0));
  }, [settings.targetLang]);

  const backupDue =
    hasCards && (!settings.lastBackupAt || Date.now() - new Date(settings.lastBackupAt).getTime() > MONTH);

  const saveBackup = async (share: boolean) => {
    const data = buildBackup(await repo.exportAll());
    const json = JSON.stringify(data, null, 2);
    const name = backupFileName();
    const file = new File([json], name, { type: 'application/json' });
    if (share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Phrase Coach backup' });
      } catch {
        return; // cancelled
      }
    } else {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
    await updateSettings({ lastBackupAt: new Date().toISOString() });
    toast('Backup saved');
  };

  const pickFile = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try {
      setRestore(parseBackup(await f.text()));
      setRestoreError(null);
    } catch (err) {
      setRestoreError(err instanceof BackupError ? err.message : "This file couldn't be read.");
    }
  };

  const doRestore = async (mode: 'merge' | 'replace') => {
    if (!restore) return;
    if (mode === 'replace') {
      const ok = await confirm({
        title: 'Replace everything?',
        message: 'Your current History, Favorites and topics will be replaced by the backup.',
        confirmLabel: 'Replace',
        danger: true,
      });
      if (!ok) return;
      await repo.replaceAll({ topics: restore.topics, phrases: restore.phrases, cards: restore.cards });
    } else {
      const merged = mergeBackup(await repo.exportAll(), restore);
      await repo.writeAll({ topics: merged.topics, phrases: merged.phrases, cards: merged.cards });
    }
    setRestore(null);
    toast('Backup restored');
  };

  const clearHistory = async () => {
    const ok = await confirm({
      title: 'Clear history?',
      message: 'All phrases in History will be removed. Your Favorites stay.',
      confirmLabel: 'Clear history',
      danger: true,
    });
    if (!ok) return;
    const removed = await repo.clearHistory();
    toast('History cleared', async () => {
      for (const c of removed) await repo.putCard(c);
    });
  };

  const toggleTopic = (id: string) => {
    const hidden = settings.hiddenTopicIds.includes(id)
      ? settings.hiddenTopicIds.filter((x) => x !== id)
      : [...settings.hiddenTopicIds, id];
    updateSettings({ hiddenTopicIds: hidden });
  };

  const sample = lang.key === 'es-419' ? 'Hola, ¿cómo está?' : lang.key === 'fr' ? 'Bonjour' : lang.key === 'it' ? 'Ciao' : lang.key === 'pt-BR' ? 'Olá' : lang.key === 'de' ? 'Hallo' : lang.key === 'ja' ? 'こんにちは' : lang.key === 'zh-CN' ? '你好' : '안녕하세요';

  return (
    <div class="screen">
      <TopBar title="Settings" />

      {backupDue && (
        <div class="note note-info">
          <p>It's been a while. Save a backup so you don't lose your phrases?</p>
          <BigButton variant="primary" block onClick={() => saveBackup(true)}>
            Save a backup
          </BigButton>
        </div>
      )}

      <h2>Text size</h2>
      <SizePicker value={settings.textScale} onPick={(textScale) => updateSettings({ textScale })} />

      <h2>Language</h2>
      <BigButton block onClick={() => setPickingLang(true)}>
        {lang.name} ▾
      </BigButton>

      <h2>Ready-made phrases</h2>
      <div class="segmented" role="group" aria-label="Formal or casual">
        <button type="button" aria-pressed={settings.formality === 'formal'} onClick={() => updateSettings({ formality: 'formal' })}>
          Formal
        </button>
        <button type="button" aria-pressed={settings.formality === 'casual'} onClick={() => updateSettings({ formality: 'casual' })}>
          Casual
        </button>
      </div>

      <h2>Speaking speed</h2>
      <p class="muted small">Normal speed</p>
      <div class="row">
        {NORMAL_SPEEDS.map((s) => (
          <BigButton key={s.v} aria-pressed={settings.rateNormal === s.v} onClick={() => updateSettings({ rateNormal: s.v })}>
            {s.label}
          </BigButton>
        ))}
      </div>
      <p class="muted small">When "Slow" is on</p>
      <div class="row">
        {SLOW_SPEEDS.map((s) => (
          <BigButton key={s.v} aria-pressed={settings.rateSlow === s.v} onClick={() => updateSettings({ rateSlow: s.v })}>
            {s.label}
          </BigButton>
        ))}
      </div>

      <h2>Voice</h2>
      {voices.length === 0 ? (
        <div class="note note-warn">
          <p>No {lang.name} voice found on this phone.</p>
          <BigButton block onClick={() => go('/voice-help')}>
            How to add a voice
          </BigButton>
        </div>
      ) : (
        <div class="stack">
          {voices.map((v, i) => {
            const chosen = settings.voiceByLang[lang.key] ? settings.voiceByLang[lang.key] === v.name : i === 0;
            return (
              <div key={v.name} class="row">
                <BigButton
                  aria-pressed={chosen}
                  onClick={() => updateSettings({ voiceByLang: { ...settings.voiceByLang, [lang.key]: v.name } })}
                >
                  {chosen ? '✓ ' : ''}
                  {v.name} ({v.lang})
                </BigButton>
                <BigButton icon="🔊" style={{ flex: '0 0 auto' }} onClick={() => speak(sample, lang.key, settings.rateNormal, v.name)}>
                  Test
                </BigButton>
              </div>
            );
          })}
          <BigButton block onClick={() => go('/voice-help')}>
            Voice setup help
          </BigButton>
        </div>
      )}

      <h2>Backup</h2>
      <p class="muted small">Your phrases live only on this phone. A backup file keeps them safe.</p>
      <div class="stack">
        <BigButton variant="primary" icon="💾" onClick={() => saveBackup(false)}>
          Save a backup
        </BigButton>
        {typeof navigator !== 'undefined' && 'share' in navigator && (
          <BigButton icon="📤" onClick={() => saveBackup(true)}>
            Send backup (email, Drive…)
          </BigButton>
        )}
        <BigButton icon="📂" onClick={() => fileInput.current?.click()}>
          Restore from a backup
        </BigButton>
        <input ref={fileInput} type="file" accept="application/json,.json" class="sr-only" aria-label="Backup file" onChange={pickFile} data-testid="restore-input" />
      </div>
      {restoreError && (
        <p class="note note-warn" role="alert">
          {restoreError}
        </p>
      )}

      <h2>Ready-made topics</h2>
      <p class="muted small">Hide topics you don't need.</p>
      <div class="stack">
        {BUILT_IN_TOPICS.map((t) => {
          const shown = !settings.hiddenTopicIds.includes(t.id);
          return (
            <BigButton key={t.id} block aria-pressed={shown} onClick={() => toggleTopic(t.id)} style={{ justifyContent: 'space-between' }}>
              {t.icon} {t.name} — {shown ? 'Shown' : 'Hidden'}
            </BigButton>
          );
        })}
      </div>

      <h2>More</h2>
      <div class="stack">
        <BigButton block icon="❓" onClick={() => go('/help')}>
          Help
        </BigButton>
        <BigButton block icon="🔧" onClick={() => go('/check')}>
          Check the app's services
        </BigButton>
        <BigButton variant="danger" block icon="🗑" onClick={clearHistory}>
          Clear history
        </BigButton>
      </div>

      {pickingLang && (
        <Dialog title="Which language?" onClose={() => setPickingLang(false)}>
          <LanguagePicker
            value={settings.targetLang}
            onPick={async (targetLang) => {
              await updateSettings({ targetLang });
              setPickingLang(false);
            }}
          />
        </Dialog>
      )}

      {restore && (
        <Dialog title="Restore this backup?" onClose={() => setRestore(null)}>
          <p>
            It has <strong>{restore.cards.length}</strong> saved phrases ({restore.cards.filter((c) => c.favorite).length} favorites) and{' '}
            <strong>{restore.topics.length}</strong> of your own topics.
          </p>
          <div class="stack">
            <BigButton variant="primary" big onClick={() => doRestore('merge')}>
              Add to what I have (recommended)
            </BigButton>
            <BigButton variant="danger" onClick={() => doRestore('replace')}>
              Replace everything
            </BigButton>
            <BigButton onClick={() => setRestore(null)}>Cancel</BigButton>
          </div>
        </Dialog>
      )}
    </div>
  );
}
