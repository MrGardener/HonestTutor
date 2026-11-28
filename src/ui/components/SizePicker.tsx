import type { TextScale } from '../../data/types';

const SIZES: { key: TextScale; label: string; px: number }[] = [
  { key: 'L', label: 'Large', px: 18 },
  { key: 'XL', label: 'Extra large', px: 22 },
  { key: 'XXL', label: 'Huge', px: 26 },
];

export function SizePicker({ value, onPick }: { value?: TextScale; onPick: (s: TextScale) => void }) {
  return (
    <div class="stack" role="group" aria-label="Text size">
      {SIZES.map((s) => (
        <button
          key={s.key}
          type="button"
          class="btn btn-block size-sample"
          style={{ fontSize: `${s.px}px`, minHeight: '96px' }}
          aria-pressed={value === s.key}
          onClick={() => onPick(s.key)}
        >
          <span class="label">{s.label}</span>
          <span>This is how big the words will be.</span>
        </button>
      ))}
    </div>
  );
}
