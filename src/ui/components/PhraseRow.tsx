import { getLanguage } from '../../config/languages';
import type { Card } from '../../data/types';
import { BigButton } from './BigButton';

interface Props {
  card: Card;
  onOpen: () => void;
  onPlay: () => void;
  onFavorite: () => void;
  onDelete?: () => void;
}

export function PhraseRow({ card, onOpen, onPlay, onFavorite, onDelete }: Props) {
  const lang = getLanguage(card.langKey);
  return (
    <li class="phrase-row">
      <button type="button" class="phrase-open" onClick={onOpen}>
        <span class="t" lang={card.langKey}>
          {card.translated}
        </span>
        <span class="e" lang="en">
          {card.english}
          <span class="tag">{lang.name}</span>
        </span>
      </button>
      <div class="row-actions">
        <BigButton icon="🔊" onClick={onPlay}>
          Play
        </BigButton>
        <BigButton icon={card.favorite ? '★' : '☆'} aria-pressed={card.favorite} onClick={onFavorite}>
          {card.favorite ? 'Saved' : 'Favorite'}
        </BigButton>
        {onDelete && (
          <BigButton variant="danger" icon="🗑" onClick={onDelete}>
            Delete
          </BigButton>
        )}
      </div>
    </li>
  );
}
