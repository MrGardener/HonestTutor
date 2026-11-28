import { BigButton } from './BigButton';

export function Toast({ message, onUndo }: { message: string; onUndo?: () => void }) {
  return (
    <div class="toast" role="status" aria-live="polite">
      <span>{message}</span>
      {onUndo && (
        <BigButton icon="↶" onClick={onUndo}>
          Undo
        </BigButton>
      )}
    </div>
  );
}
