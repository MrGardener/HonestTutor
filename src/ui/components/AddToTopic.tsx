import { useEffect, useState } from 'preact/hooks';
import type { Topic } from '../../data/types';
import { useApp } from '../context';
import { BigButton } from './BigButton';
import { Dialog } from './Dialog';

/** Dialog: pick one of "My topics" (or make a new one) and add the English phrase to it. */
export function AddToTopic({ english, onClose }: { english: string; onClose: () => void }) {
  const { repo, toast } = useApp();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  useEffect(() => {
    repo.listUserTopics().then(setTopics);
  }, []);

  const addTo = async (t: Topic) => {
    const existing = await repo.listUserPhrases(t.id);
    if (!existing.some((p) => p.english.toLowerCase() === english.toLowerCase())) await repo.addPhrase(t.id, english);
    toast(`Added to "${t.name}"`);
    onClose();
  };

  return (
    <Dialog title="Add to a topic" onClose={onClose}>
      {creating ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            await addTo(await repo.createTopic(name));
          }}
        >
          <label class="field" for="new-topic">
            Name for the new topic
          </label>
          <input id="new-topic" type="text" value={name} onInput={(e) => setName(e.currentTarget.value)} />
          <div class="row" style={{ marginTop: '12px' }}>
            <BigButton onClick={() => setCreating(false)}>Cancel</BigButton>
            <button type="submit" class="btn btn-primary" disabled={!name.trim()}>
              Create and add
            </button>
          </div>
        </form>
      ) : (
        <div class="stack">
          {topics.map((t) => (
            <BigButton key={t.id} block icon={t.icon} onClick={() => addTo(t)}>
              {t.name}
            </BigButton>
          ))}
          <BigButton variant="primary" block icon="+" onClick={() => setCreating(true)}>
            New topic
          </BigButton>
          <BigButton block onClick={onClose}>
            Cancel
          </BigButton>
        </div>
      )}
    </Dialog>
  );
}
