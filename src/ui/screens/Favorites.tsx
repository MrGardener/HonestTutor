import { TopBar } from '../components/TopBar';
import { CardList } from '../components/CardList';
import { BigButton } from '../components/BigButton';
import { useApp } from '../context';

export function Favorites() {
  const { go } = useApp();
  return (
    <div class="screen">
      <TopBar title="Favorites" />
      <CardList
        filter={(c) => c.favorite}
        empty={
          <>
            <p>No favorites yet. Tap ★ on any phrase to save it here.</p>
            <BigButton variant="primary" block onClick={() => go('/history')}>
              Go to History
            </BigButton>
          </>
        }
      />
    </div>
  );
}
