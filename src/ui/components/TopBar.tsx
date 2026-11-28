import { useEffect, useRef } from 'preact/hooks';
import { useApp } from '../context';
import { BigButton } from './BigButton';

export function TopBar({ title, showBack = true }: { title: string; showBack?: boolean }) {
  const { back } = useApp();
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = `${title} · Phrase Coach`;
    h1.current?.focus({ preventScroll: true });
  }, [title]);
  return (
    <header class="topbar">
      {showBack && (
        <BigButton icon="←" onClick={back} aria-label="Back">
          Back
        </BigButton>
      )}
      <h1 ref={h1} tabIndex={-1}>
        {title}
      </h1>
    </header>
  );
}
