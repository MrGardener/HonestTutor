export function FormalityToggle({ value, onChange }: { value: 'formal' | 'casual'; onChange: (v: 'formal' | 'casual') => void }) {
  return (
    <div role="group" aria-label="Formal or casual">
      <div class="segmented">
        <button type="button" aria-pressed={value === 'formal'} onClick={() => onChange('formal')}>
          Formal
        </button>
        <button type="button" aria-pressed={value === 'casual'} onClick={() => onChange('casual')}>
          Casual
        </button>
      </div>
      <p class="muted small" style={{ marginTop: '4px' }}>
        Formal: for patients, elders and strangers. Casual: for friends and children.
      </p>
    </div>
  );
}
