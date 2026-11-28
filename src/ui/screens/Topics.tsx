import { useEffect, useState } from 'preact/hooks';
import { BUILT_IN_TOPICS } from '../../data/seed';
import type { Topic } from '../../data/types';
import { useApp } from '../context';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';

export function Topics() {
  const { repo, settings, go, prompt } = useApp();
  const [mine, setMine] = useState<Topic[]>([]);

  useEffect(() => {
    repo.listUserTopics().then(setMine);
  }, []);

  const builtIn = BUILT_IN_TOPICS.filter((t) => !settings.hiddenTopicIds.includes(t.id));

  const create = async () => {
    const name = await prompt({ title: 'New topic', label: 'Name for the new topic', confirmLabel: 'Create' });
    if (!name) return;
    const t = await repo.createTopic(name);
    go(`/topic/${t.id}`);
  };

  const tile = (t: Topic) => (
    <li key={t.id}>
      <button type="button" class="btn btn-block" style={{ justifyContent: 'flex-start', minHeight: '72px' }} onClick={() => go(`/topic/${t.id}`)}>
        <span class="icon" aria-hidden="true">
          {t.icon}
        </span>
        <span>{t.name}</span>
      </button>
    </li>
  );

  return (
    <div class="screen">
      <TopBar title="Topics" />
      <div class="stack">
        <BigButton variant="primary" big block icon="🃏" onClick={() => go('/flashcards/all')}>
          Flashcards: all topics
        </BigButton>
        <BigButton block icon="+" onClick={create}>
          New topic
        </BigButton>
      </div>
      <h2>Ready-made</h2>
      <ul class="list">{builtIn.map(tile)}</ul>
      <h2>My topics</h2>
      {mine.length ? (
        <ul class="list">{mine.map(tile)}</ul>
      ) : (
        <p class="muted">You haven't made any topics yet. Tap "New topic" to make one.</p>
      )}
    </div>
  );
}
