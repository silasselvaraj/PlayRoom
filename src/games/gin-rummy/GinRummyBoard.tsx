import { useState } from 'react';
import type { RummyView } from '../../../supabase/functions/_shared/games/gin-rummy.ts';
import type { GameBoardProps } from '../types';
import styles from './GinRummyBoard.module.css';

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];
const SUIT_NAMES = ['spades', 'hearts', 'diamonds', 'clubs'];
const name = (card: number) => `${RANKS[card % 13]} of ${SUIT_NAMES[Math.floor(card / 13)]}`;

const Face = ({ card }: { card: number }) => {
  const suit = Math.floor(card / 13);
  return (
    <span className={`${styles.card} ${suit === 1 || suit === 2 ? styles.red : ''}`}>
      <b>{RANKS[card % 13]}</b>
      <span>{SUITS[suit]}</span>
    </span>
  );
};

export default function GinRummyBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<RummyView>) {
  const [picked, setPicked] = useState<number | null>(null);
  const active = canMove && myTurn;
  const enemy = seat === 0 ? 1 : 0;
  const drawing = active && view.phase === 'draw';
  const card = picked !== null && view.discards.includes(picked) ? picked : null;
  const melded = view.melds.flat();
  const loose = view.hand.filter((c) => !melded.includes(c)).sort((a, b) => a - b);
  const { last } = view;

  const send = (knock: boolean) => {
    onMove({ type: 'discard', card, knock });
    setPicked(null);
  };
  const hand = (cards: number[], label: string) => (
    <div className={styles.group} role="group" aria-label={label}>
      {cards.map((c) => (
        <button key={c} type="button" className={styles.pick} aria-pressed={card === c} disabled={!view.discards.includes(c) || !active} aria-label={name(c)} onClick={() => setPicked(c)}>
          <Face card={c} />
        </button>
      ))}
    </div>
  );

  return (
    <div className={styles.parlour}>
      <p>Hand {view.round} · You {view.score[seat]}, them {view.score[enemy]} · First to 50</p>
      {last && (
        <div className={styles.last}>
          <p>
            {last.winner === null ? 'The last hand was a wash.' : `${last.winner === seat ? 'You' : 'They'} took ${last.points} points.`}
          </p>
          <p>Their last hand: {[...last.hands[enemy]].sort((a, b) => a - b).map((c) => `${RANKS[c % 13]}${SUITS[Math.floor(c / 13)]}`).join(' ')}</p>
        </div>
      )}
      <div className={styles.piles}>
        <button type="button" disabled={!drawing} onClick={() => onMove({ type: 'draw', from: 'stock' })} aria-label="Draw from the deck">
          <span className={styles.back}>{view.stock}</span>
          Deck
        </button>
        <button type="button" disabled={!drawing || view.top === null} onClick={() => onMove({ type: 'draw', from: 'pile' })} aria-label={view.top === null ? 'Empty pile' : `Take the ${name(view.top)}`}>
          {view.top === null ? <span className={styles.back}>–</span> : <Face card={view.top} />}
          Pile
        </button>
      </div>
      <p role="status">
        {!active ? `Opponent holds ${view.opponentCards} cards.` : view.phase === 'draw' ? 'Draw a card.' : 'Pick a card to throw away.'} Unmatched: {view.deadwood}.
      </p>
      {view.melds.map((meld) => <div key={meld.join('-')} className={styles.meld}>{hand(meld, 'Meld')}</div>)}
      {hand(loose, 'Unmatched cards')}
      {card !== null && active && (
        <div className={styles.actions}>
          <button type="button" onClick={() => send(false)}>Throw away</button>
          {view.knocks.includes(card) && <button type="button" onClick={() => send(true)}>Knock</button>}
        </div>
      )}
    </div>
  );
}
