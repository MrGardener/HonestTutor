import { useEffect, useState } from 'preact/hooks';
import { getLanguage } from '../../config/languages';
import { BUILT_IN_TOPICS, builtInPhrasesFor, seededText } from '../../data/seed';
import type { Phrase, Speaker, Topic } from '../../data/types';
import { cacheKey } from '../../services/translate';
import { useApp } from '../context';
import { FAILURE_MESSAGES, openPhrase } from '../actions';
import { TopBar } from '../components/TopBar';
import { BigButton } from '../components/BigButton';

type Filter = 'all' | 'me' | 'patient';

export function TopicDetail({ topicId }: { topicId: string }) {
  const { repo, settings, go, back, toast, confirm, prompt } = useApp();
  const [topic, setTopic] = useState<Topic | null | undefined>(undefined);
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<Filter>('all');
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const builtIn = BUILT_IN_TOPICS.find((t) => t.id === topicId);
    const t = builtIn ?? (await repo.listUserTopics()).find((x) => x.id === topicId) ?? null;
    setTopic(t);
    if (!t) return;
    const list = t.builtIn ? builtInPhrasesFor(t.id) : await repo.listUserPhrases(t.id);
    setPhrases(list);
    const cache = repo.cacheStore();
    const pv: Record<string, string> = {};
    for (const p of list) {
      const seeded = seededText(p, settings.targetLang, settings.formality);
      const text = seeded?.text ?? (await cache.get(cacheKey(settings.targetLang, 'auto', p.english)));
      if (text) pv[p.id] = text;
    }
    setPreviews(pv);
  };

  useEffect(() => {
    load();
  }, [topicId, settings.targetLang, settings.formality]);

  if (topic === undefined) return <div class="screen"><TopBar title="Topic" /><span class="spinner" aria-label="Loading" /></div>;
  if (topic === null) {
    return (
      <div class="screen">
        <TopBar title="Topic" />
        <p>This topic isn't here anymore.</p>
      </div>
    );
  }

  const open = async (p: Phrase) => {
    setOpening(p.id);
    setError(null);
    const r = await openPhrase(repo, p, settings);
    setOpening(null);
    if (r.ok) go(`/practice/${r.card.id}`);
    else setError(FAILURE_MESSAGES[r.reason]);
  };

  const addPhrase = async () => {
    const english = await prompt({ title: 'Add a phrase', label: 'Type the phrase in English', confirmLabel: 'Add' });
    if (!english) return;
    await repo.addPhrase(topic.id, english);
    load();
  };

  const rename = async () => {
    const name = await prompt({ title: 'Rename topic', label: 'New name', initial: topic.name, confirmLabel: 'Save' });
    if (!name) return;
    await repo.renameTopic(topic.id, name);
    load();
  };

  const removeTopic = async () => {
    const ok = await confirm({
      title: `Delete "${topic.name}"?`,
      message: 'The topic and its phrases will be removed. Your History and Favorites stay.',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    const removed = await repo.deleteTopic(topic.id);
    back();
    if (removed) toast('Topic deleted', () => repo.restoreTopic(removed).then(() => go(`/topic/${removed.topic.id}`)));
  };

  const removePhrase = async (p: Phrase) => {
    const ok = await confirm({ title: 'Delete this phrase?', message: p.english, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    const removed = await repo.deletePhrase(p.id);
    await load();
    if (removed) toast('Phrase deleted', async () => {
      await repo.restorePhrase(removed);
      await load();
    });
  };

  const shown = filter === 'all' ? phrases : phrases.filter((p) => p.speaker === (filter as Speaker));
  const lang = getLanguage(settings.targetLang);

  return (
    <div class="screen">
      <TopBar title={topic.name} />

      {topic.hasSpeakers && (
        <div class="segmented" role="group" aria-label="Who says it" style={{ marginBottom: '12px' }}>
          {(
            [
              ['all', 'All'],
              ['me', 'I say'],
              ['patient', 'Patient says'],
            ] as [Filter, string][]
          ).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {label}
            </button>
          ))}
        </div>
      )}

      {phrases.length > 0 && (
        <div style={{ marginBottom: '12px' }}>
          <BigButton variant="primary" big block icon="🃏" onClick={() => go(filter === 'all' ? `/flashcards/${topic.id}` : `/flashcards/${topic.id}/${filter}`)}>
            Flashcards
          </BigButton>
        </div>
      )}

      {!topic.builtIn && (
        <div class="row" style={{ marginBottom: '12px' }}>
          <BigButton icon="+" onClick={addPhrase}>
            Add phrase
          </BigButton>
          <BigButton icon="✏️" onClick={rename}>
            Rename topic
          </BigButton>
        </div>
      )}

      {error && (
        <div class="note note-warn" role="alert">
          {error}
        </div>
      )}

      {shown.length === 0 ? (
        <p class="muted">No phrases here yet. Tap "Add phrase" to add one.</p>
      ) : (
        <ul class="list">
          {shown.map((p) => (
            <li key={p.id} class="phrase-row">
              <button type="button" class="phrase-open" onClick={() => open(p)} disabled={!!opening}>
                {p.speaker !== 'any' && (
                  <span class="speaker" style={{ marginBottom: '4px' }}>
                    {p.speaker === 'me' ? 'I say' : 'Patient says'}
                  </span>
                )}
                <span class="t" lang="en">
                  {p.english}
                </span>
                {previews[p.id] && (
                  <span class="e" lang={lang.key}>
                    {previews[p.id]}
                  </span>
                )}
                {opening === p.id && (
                  <span class="e">
                    <span class="spinner" aria-hidden="true" /> Opening…
                  </span>
                )}
              </button>
              {!topic.builtIn && (
                <div class="row-actions">
                  <BigButton variant="danger" icon="🗑" onClick={() => removePhrase(p)}>
                    Delete
                  </BigButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {!topic.builtIn && (
        <div style={{ marginTop: '24px' }}>
          <BigButton variant="danger" block icon="🗑" onClick={removeTopic}>
            Delete topic
          </BigButton>
        </div>
      )}
    </div>
  );
}
