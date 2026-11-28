import { getLanguage } from '../../config/languages';
import { useApp } from '../context';
import { TopBar } from '../components/TopBar';

const VOICE_NAME: Record<string, string> = {
  'es-419': 'Spanish (United States)',
  fr: 'French (France)',
  it: 'Italian (Italy)',
  'pt-BR': 'Portuguese (Brazil)',
  de: 'German (Germany)',
  ja: 'Japanese (Japan)',
  'zh-CN': 'Chinese (Mandarin, China)',
  ko: 'Korean (South Korea)',
};

export function VoiceHelpSteps({ langKey }: { langKey: string }) {
  const name = VOICE_NAME[langKey] ?? getLanguage(langKey).name;
  return (
    <div class="card" style={{ margin: '12px 0' }}>
      <ol style={{ paddingLeft: '1.3em', margin: 0 }}>
        <li>Open your phone's <strong>Settings</strong> app.</li>
        <li>
          Tap <strong>System</strong>, then <strong>Languages &amp; input</strong> (on Samsung: <strong>General management</strong>).
        </li>
        <li>
          Tap <strong>Text-to-speech output</strong>.
        </li>
        <li>
          Next to <strong>Speech Services by Google</strong>, tap the ⚙️ gear, then <strong>Install voice data</strong>.
        </li>
        <li>
          Tap <strong>{name}</strong> and download it. Wi-Fi is best.
        </li>
        <li>Come back to Phrase Coach. You may need to close and reopen it.</li>
      </ol>
      <p class="muted small">Menu names are a little different on each phone. If you can't find a step, search Settings for "text-to-speech".</p>
    </div>
  );
}

export function VoiceHelp() {
  const { settings } = useApp();
  return (
    <div class="screen">
      <TopBar title="Add a voice" />
      <p>To hear phrases out loud, your phone needs a voice for the language. It's free and only needs to be done once.</p>
      <VoiceHelpSteps langKey={settings.targetLang} />
    </div>
  );
}
