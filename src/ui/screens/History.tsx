import { TopBar } from '../components/TopBar';
import { CardList } from '../components/CardList';
import { BigButton } from '../components/BigButton';
import { useApp } from '../context';

export function History() {
  const { go } = useApp();
  return (
    <div class="screen">
      <TopBar title="History" />
      <CardList
        filter={() => true}
        grouped
        allowDelete
        empty={
          <>
            <p>Nothing here yet. Phrases you translate or practice will show up here.</p>
            <BigButton variant="primary" block onClick={() => go('/translate')}>
              Translate a phrase
            </BigButton>
          </>
        }
      />
    </div>
  );
}
