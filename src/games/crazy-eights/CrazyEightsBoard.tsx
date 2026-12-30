import { useState } from 'react';
import { EIGHT, rankOf, suitOf, type EightsView } from '../../../supabase/functions/_shared/games/crazy-eights.ts';
import type { GameBoardProps } from '../types';
import styles from './CrazyEightsBoard.module.css';

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];
const SUIT_NAMES = ['spades', 'hearts', 'diamonds', 'clubs'];
const name = (card: number) => `${RANKS[rankOf(card)]} of ${SUIT_NAMES[suitOf(card)]}`;
const red = (suit: number) => (suit === 1 || suit === 2 ? styles.red : '');

const Face = ({ card }: { card: number }) => (
  <span className={`${styles.card} ${red(suitOf(card))}`}>
    <b>{RANKS[rankOf(card)]}</b>
    <span>{SUITS[suitOf(card)]}</span>
  </span>
);

export default function CrazyEightsBoard({ view, canMove, myTurn, onMove }: GameBoardProps<EightsView>) {
  const [wild, setWild] = useState<number | null>(null);
  const active = canMove && myTurn;

  function play(card: number) {
    if (rankOf(card) === EIGHT) setWild(card);
    else onMove({ type: 'play', card });
  }

  return (
    <div className={styles.table}>
      <p>
        Opponent holds {view.opponentCards} cards. {view.deck} in the deck.
      </p>
      <div className={styles.middle}>
        <span role="img" aria-label={`Top card: ${name(view.top)}`}><Face card={view.top} /></span>
        <p>
          Follow <strong>{SUITS[view.suit]} {SUIT_NAMES[view.suit]}</strong> or {RANKS[rankOf(view.top)]}
        </p>
      </div>
      {active && view.canDraw && <button type="button" className={styles.action} onClick={() => onMove({ type: 'draw' })}>Draw a card</button>}
      {active && view.canPass && <button type="button" className={styles.action} onClick={() => onMove({ type: 'pass' })}>Pass</button>}
      {wild !== null && active && view.playable.includes(wild) && (
        <div role="group" aria-label="Choose the next suit" className={styles.suits}>
          {SUITS.map((suit, i) => (
            <button
              key={suit}
              type="button"
              className={red(i)}
              aria-label={SUIT_NAMES[i]}
              onClick={() => {
                onMove({ type: 'play', card: wild, suit: i });
                setWild(null);
              }}
            >
              {suit}
            </button>
          ))}
        </div>
      )}
      <div className={styles.hand} role="group" aria-label="Your cards">
        {[...view.hand].sort((a, b) => a - b).map((card) => (
          <button
            key={card}
            type="button"
            className={`${styles.pick} ${wild === card ? styles.picked : ''}`}
            disabled={!active || !view.playable.includes(card)}
            aria-label={`Play ${name(card)}`}
            onClick={() => play(card)}
          >
            <Face card={card} />
          </button>
        ))}
      </div>
    </div>
  );
}
