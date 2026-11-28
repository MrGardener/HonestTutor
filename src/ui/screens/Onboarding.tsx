import { useEffect, useState } from 'preact/hooks';
import { getLanguage } from '../../config/languages';
import { hasVoiceFor } from '../../services/tts';
import { useApp } from '../context';
import { BigButton } from '../components/BigButton';
import { LanguagePicker } from '../components/LanguagePicker';
import { SizePicker } from '../components/SizePicker';
import { VoiceHelpSteps } from './VoiceHelp';

export function Onboarding() {
  const { settings, updateSettings } = useApp();
  const [step, setStep] = useState<'size' | 'lang' | 'voice'>('size');

  useEffect(() => {
    document.title = 'Welcome · Phrase Coach';
  }, []);

  const finish = () => updateSettings({ onboarded: true });

  if (step === 'size') {
    return (
      <div class="screen">
        <h1>Pick the size that's easiest to read</h1>
        <SizePicker
          value={settings.textScale}
          onPick={async (textScale) => {
            await updateSettings({ textScale });
            setStep('lang');
          }}
        />
      </div>
    );
  }

  if (step === 'lang') {
    return (
      <div class="screen">
        <h1>Which language do you want to practice?</h1>
        <LanguagePicker
          value={settings.targetLang}
          onPick={async (targetLang) => {
            await updateSettings({ targetLang });
            if (await hasVoiceFor(targetLang)) await finish();
            else setStep('voice');
          }}
        />
      </div>
    );
  }

  return (
    <div class="screen">
      <h1>Your phone needs a {getLanguage(settings.targetLang).name} voice</h1>
      <p>The app can show you the words now. To hear them out loud, your phone needs a voice for this language.</p>
      <VoiceHelpSteps langKey={settings.targetLang} />
      <BigButton variant="primary" big block onClick={finish}>
        Continue
      </BigButton>
    </div>
  );
}
