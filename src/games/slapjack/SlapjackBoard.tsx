import { isJack, type SlapView } from '../../../supabase/functions/_shared/games/slapjack.ts';
import type { GameBoardProps } from '../types';
import styles from './SlapjackBoard.module.css';

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];

export default function SlapjackBoard({ view, seat, canMove, onMove }: GameBoardProps<SlapView>) {
  const them = seat === 0 ? 1 : 0;
  const card = view.top;
  const suit = card === null ? 0 : Math.floor(card / 13);
  const myFlip = view.turn === seat && !isJack(card ?? undefined) && view.counts[seat] > 0;

  return (
    <div className={styles.table}>
      <p>Their cards: {view.counts[them]}</p>
      <button
        type="button"
        className={styles.pile}
        disabled={!canMove || card === null}
        aria-label={card === null ? 'Empty pile' : `Slap the ${RANKS[card % 13]} of ${['spades', 'hearts', 'diamonds', 'clubs'][suit]}`}
        onClick={() => onMove({ type: 'slap', seq: view.seq })}
      >
        {card === null ? (
          <span className={styles.empty}>Pile</span>
        ) : (
          <span key={view.seq} className={`${styles.card} ${suit === 1 || suit === 2 ? styles.red : ''}`}>
            <b>{RANKS[card % 13]}</b>
            <i>{SUITS[suit]}</i>
          </span>
        )}
      </button>
      <p>{view.pileSize} in the pile. Tap the pile to slap a jack.</p>
      {view.last && (
        <p className={styles.shout} role="status">
          {view.last.seat === seat ? 'You' : 'They'}
          {view.last.what === 'won' ? ' took the pile!' : ' slapped wrong and paid a card.'}
        </p>
      )}
      <button type="button" className={styles.flip} disabled={!canMove || !myFlip} onClick={() => onMove({ type: 'flip', seq: view.seq })}>
        Flip a card ({view.counts[seat]} left)
      </button>
      <p>{view.turn === seat ? 'Your flip.' : 'Their flip.'}</p>
    </div>
  );
}
