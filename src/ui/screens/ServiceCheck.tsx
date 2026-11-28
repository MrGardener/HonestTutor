import { useState } from 'preact/hooks';
import { APP_CONFIG } from '../../config/app';
import { getLanguage, LANGUAGES } from '../../config/languages';
import { loadVoices, voicesFor } from '../../services/tts';
import { sttSupported } from '../../services/stt';
import { useApp } from '../context';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';

interface Line {
  name: string;
  ok: boolean;
  detail: string;
}

async function probe(name: string, fn: () => Promise<string>): Promise<Line> {
  try {
    return { name, ok: true, detail: await fn() };
  } catch (err) {
    return { name, ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

async function runChecks(langKey: string): Promise<Line[]> {
  const lines: Line[] = [];
  lines.push({ name: 'Internet', ok: navigator.onLine, detail: navigator.onLine ? 'online' : 'offline' });
  lines.push(
    await probe('Grammar checker (LanguageTool)', async () => {
      const res = await fetch(APP_CONFIG.grammarUrl, {
        method: 'POST',
        body: new URLSearchParams({ text: 'I has a apple', language: 'en-US' }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return `works, ${data.matches?.length ?? 0} issues found in a test sentence`;
    }),
  );
  for (const code of ['es-MX', 'es', 'pt-BR', 'zh-CN']) {
    lines.push(
      await probe(`Translator (MyMemory) en→${code}`, async () => {
        const params = new URLSearchParams({ q: 'Where does it hurt?', langpair: `en|${code}` });
        if (APP_CONFIG.myMemoryEmail) params.set('de', APP_CONFIG.myMemoryEmail);
        const res = await fetch(`${APP_CONFIG.translateUrl}?${params}`);
        const data = await res.json();
        if (Number(data.responseStatus) !== 200) throw new Error(`${data.responseStatus}: ${data.responseDetails}`);
        return `"${data.responseData?.translatedText}" (match ${data.responseData?.match})`;
      }),
    );
  }
  const voices = await loadVoices();
  for (const l of LANGUAGES) {
    const vs = voicesFor(voices, l.ttsLangs);
    lines.push({
      name: `Voice: ${l.name}`,
      ok: vs.length > 0,
      detail: vs.length ? vs.slice(0, 3).map((v) => `${v.name} (${v.lang})`).join(', ') : 'none installed',
    });
  }
  lines.push({ name: 'Microphone check', ok: sttSupported(), detail: sttSupported() ? 'available' : 'not available in this browser' });
  const persisted = (await navigator.storage?.persisted?.()) ?? false;
  lines.push({ name: 'Saved data protected', ok: persisted, detail: persisted ? 'yes' : 'no (Chrome may clear it if the phone runs low on space)' });
  const standalone = window.matchMedia('(display-mode: standalone)').matches;
  lines.push({ name: 'Installed on home screen', ok: standalone, detail: standalone ? 'yes' : 'no, running in the browser' });
  lines.push({ name: 'Current language', ok: true, detail: getLanguage(langKey).name });
  return lines;
}

/** Diagnostics page: shows which free services and phone features work on this phone. */
export function ServiceCheck() {
  const { settings, toast } = useApp();
  const [lines, setLines] = useState<Line[] | null>(null);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    setLines(await runChecks(settings.targetLang));
    setRunning(false);
  };

  const report = () =>
    (lines ?? []).map((l) => `${l.ok ? 'OK ' : 'NO '} ${l.name}: ${l.detail}`).join('\n') + `\n\n${navigator.userAgent}`;

  return (
    <div class="screen">
      <TopBar title="Check the app's services" />
      <p>This tests the free services and your phone's voices. It takes a few seconds and needs internet.</p>
      <BigButton variant="primary" big block onClick={run} disabled={running}>
        {running ? 'Checking…' : 'Run the check'}
      </BigButton>
      {lines && (
        <>
          <ul class="list" style={{ marginTop: '16px' }}>
            {lines.map((l) => (
              <li key={l.name} class={`note ${l.ok ? 'note-good' : 'note-warn'}`}>
                <strong>
                  {l.ok ? '✓' : '✗'} {l.name}
                </strong>
                <div class="small">{l.detail}</div>
              </li>
            ))}
          </ul>
          <BigButton
            block
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(report());
                toast('Results copied');
              } catch {
                toast("Couldn't copy. Take a screenshot instead.");
              }
            }}
          >
            Copy results
          </BigButton>
        </>
      )}
    </div>
  );
}
