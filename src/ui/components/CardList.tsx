import { useEffect, useState } from 'preact/hooks';
import type { Card } from '../../data/types';
import { speak } from '../../services/tts';
import { useApp } from '../context';
import { PhraseRow } from './PhraseRow';

export function dayGroup(iso: string, now = new Date()): 'Today' | 'Yesterday' | 'Earlier' {
  const d = new Date(iso);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (d.getTime() >= start) return 'Today';
  if (d.getTime() >= start - 86_400_000) return 'Yesterday';
  return 'Earlier';
}

interface Props {
  filter: (c: Card) => boolean;
  grouped?: boolean;
  allowDelete?: boolean;
  empty: preact.ComponentChildren;
}

/** Searchable list of saved phrases with Play / Favorite / Delete buttons. */
export function CardList({ filter, grouped, allowDelete, empty }: Props) {
  const { repo, settings, go, toast, confirm } = useApp();
  const [cards, setCards] = useState<Card[] | null>(null);
  const [query, setQuery] = useState('');

  const load = async () => setCards((await repo.listCards()).filter(filter));
  useEffect(() => {
    load();
  }, []);

  if (cards === null) return <span class="spinner" aria-label="Loading" />;
  if (cards.length === 0) return <>{empty}</>;

  const q = query.trim().toLowerCase();
  const shown = q ? cards.filter((c) => c.english.toLowerCase().includes(q) || c.translated.toLowerCase().includes(q)) : cards;

  const play = (c: Card) => {
    speak(c.translated, c.langKey, settings.slow ? settings.rateSlow : settings.rateNormal, settings.voiceByLang[c.langKey]);
    repo.markPlayed(c.id);
  };
  const fav = async (c: Card) => {
    await repo.setFavorite(c.id, !c.favorite);
    toast(c.favorite ? 'Removed from favorites' : 'Saved to favorites');
    load();
  };
  const del = async (c: Card) => {
    const ok = await confirm({ title: 'Delete this phrase from History?', message: c.translated, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    const removed = await repo.deleteCard(c.id);
    await load();
    if (removed) toast('Phrase deleted', async () => {
      await repo.putCard(removed);
      await load();
    });
  };

  const row = (c: Card) => (
    <PhraseRow
      key={c.id}
      card={c}
      onOpen={() => go(`/practice/${c.id}`)}
      onPlay={() => play(c)}
      onFavorite={() => fav(c)}
      onDelete={allowDelete ? () => del(c) : undefined}
    />
  );

  const groups: Record<string, Card[]> = {};
  if (grouped) for (const c of shown) (groups[dayGroup(c.lastPlayedAt ?? c.createdAt)] ??= []).push(c);

  return (
    <>
      <label class="field" for="search">
        Search
      </label>
      <input id="search" type="search" value={query} placeholder="Type a word" onInput={(e) => setQuery(e.currentTarget.value)} />
      {shown.length === 0 && <p class="muted">Nothing matches "{query}".</p>}
      {grouped ? (
        (['Today', 'Yesterday', 'Earlier'] as const)
          .filter((g) => groups[g]?.length)
          .map((g) => (
            <section key={g}>
              <h2>{g}</h2>
              <ul class="list">{groups[g].map(row)}</ul>
            </section>
          ))
      ) : (
        <ul class="list" style={{ marginTop: '12px' }}>
          {shown.map(row)}
        </ul>
      )}
    </>
  );
}
