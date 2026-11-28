import { LANGUAGES } from '../../config/languages';

export function LanguagePicker({ value, onPick }: { value?: string; onPick: (key: string) => void }) {
  return (
    <ul class="list" aria-label="Languages">
      {LANGUAGES.map((l) => (
        <li key={l.key}>
          <button
            type="button"
            class="btn btn-block"
            style={{ justifyContent: 'space-between' }}
            aria-pressed={value === l.key}
            onClick={() => onPick(l.key)}
          >
            <span>{l.name}</span>
            <span class="muted" lang={l.key}>
              {l.nativeName}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
