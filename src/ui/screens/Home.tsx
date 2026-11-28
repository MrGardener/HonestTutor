import { getLanguage } from '../../config/languages';
import { useApp } from '../context';
import { BigButton } from '../components/BigButton';
import { useEffect, useState } from 'preact/hooks';
import { Dialog } from '../components/Dialog';
import { LanguagePicker } from '../components/LanguagePicker';

export function Home() {
  const { settings, go, updateSettings } = useApp();
  const [picking, setPicking] = useState(false);
  const lang = getLanguage(settings.targetLang);

  useEffect(() => {
    document.title = 'Phrase Coach';
  }, []);

  return (
    <div class="screen">
      <h1>Phrase Coach</h1>
      <div class="card" style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <div style={{ flex: 1 }}>
          <div class="muted small">Practicing</div>
          <strong>{lang.name}</strong>
        </div>
        <BigButton onClick={() => setPicking(true)}>Change</BigButton>
      </div>

      <BigButton variant="primary" big block icon="✍️" onClick={() => go('/translate')}>
        Translate a phrase
      </BigButton>

      <div class="tiles" style={{ marginTop: '16px' }}>
        <button type="button" class="tile" onClick={() => go('/topics')}>
          <span class="icon" aria-hidden="true">📚</span>
          Topics
        </button>
        <button type="button" class="tile" onClick={() => go('/favorites')}>
          <span class="icon" aria-hidden="true">★</span>
          Favorites
        </button>
        <button type="button" class="tile" onClick={() => go('/history')}>
          <span class="icon" aria-hidden="true">🕘</span>
          History
        </button>
      </div>

      <div class="row" style={{ marginTop: '24px' }}>
        <BigButton icon="⚙️" onClick={() => go('/settings')}>
          Settings
        </BigButton>
        <BigButton icon="❓" onClick={() => go('/help')}>
          Help
        </BigButton>
      </div>

      {picking && (
        <Dialog title="Which language?" onClose={() => setPicking(false)}>
          <LanguagePicker
            value={settings.targetLang}
            onPick={async (targetLang) => {
              await updateSettings({ targetLang });
              setPicking(false);
            }}
          />
          <div style={{ marginTop: '12px' }}>
            <BigButton block onClick={() => setPicking(false)}>
              Cancel
            </BigButton>
          </div>
        </Dialog>
      )}
    </div>
  );
}
