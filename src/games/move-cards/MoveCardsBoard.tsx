import { useState } from 'react';
import { CARDS, homeOf, SIZE, type MoveView } from '../../../supabase/functions/_shared/games/move-cards.ts';
import type { GameBoardProps } from '../types';
import styles from './MoveCardsBoard.module.css';

const at = (i: number) => `${'ABCDE'[i % SIZE]}${Math.floor(i / SIZE) + 1}`;

/** A card drawn from its holder's side: the dot is the piece, squares its moves. */
function Pattern({ card }: { card: number }) {
  const { name, steps } = CARDS[card]!;
  return (
    <>
      <b>{name}</b>
      <span className={styles.pattern} aria-hidden="true">
        {Array.from({ length: 25 }, (_, i) => {
          const forward = 2 - Math.floor(i / 5);
          const right = (i % 5) - 2;
          const on = steps.some(([f, r]) => f === forward && r === right);
          return <i key={i} className={i === 12 ? styles.self : on ? styles.on : ''} />;
        })}
      </span>
    </>
  );
}

export default function MoveCardsBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<MoveView>) {
  const [card, setCard] = useState<number | null>(null);
  const [from, setFrom] = useState<number | null>(null);
  const active = canMove && myTurn;
  const legal = active ? view.legal : [];
  const chosen = card !== null && view.hands[seat].includes(card) ? card : null;
  const stuck = legal.length > 0 && legal[0]!.from === undefined;
  const enemy = seat === 0 ? 1 : 0;
  const show = (i: number) => (seat === 0 ? i : SIZE * SIZE - 1 - i);

  return (
    <div className={styles.mat}>
      <div className={styles.cards} role="group" aria-label="Opponent's cards">
        {view.hands[enemy].map((c) => <div key={c} className={styles.card} title="Opponent's card"><Pattern card={c} /></div>)}
        <div className={`${styles.card} ${styles.spare}`} title="Spare card"><Pattern card={view.spare} /></div>
      </div>
      <p role="status">
        {!active ? 'Take their captain, or reach their home square.' : stuck ? 'No move: swap one of your cards.' : chosen === null ? 'Choose a card.' : 'Choose a piece, then a square.'}
      </p>
      <div className={styles.board} role="group" aria-label="Duel board">
        {Array.from({ length: SIZE * SIZE }, (_, i) => {
          const cell = show(i);
          const piece = view.board[cell];
          const move = legal.find((m) => m.card === chosen && m.from === from && m.to === cell);
          const pickable = legal.some((m) => m.card === chosen && m.from === cell);
          const home = cell === homeOf(0) || cell === homeOf(1);
          return (
            <button
              key={cell}
              type="button"
              className={[styles.cell, home ? styles.home : '', from === cell && pickable ? styles.chosen : '', move ? styles.target : ''].join(' ')}
              disabled={!move && !pickable}
              aria-label={`${at(cell)}: ${piece ? `${piece.seat === seat ? 'your' : 'their'} ${piece.captain ? 'captain' : 'piece'}` : 'empty'}${move ? ', legal move' : ''}`}
              onClick={() => {
                if (pickable) return setFrom(cell);
                onMove(move);
                setCard(null);
                setFrom(null);
              }}
            >
              {piece && <span className={piece.seat === seat ? styles.me : styles.them}>{piece.captain ? '★' : ''}</span>}
            </button>
          );
        })}
      </div>
      <div className={styles.cards} role="group" aria-label="Your cards">
        {view.hands[seat].map((c) => (
          <button
            key={c}
            type="button"
            className={styles.card}
            aria-pressed={chosen === c}
            disabled={!active}
            aria-label={`${stuck ? 'Swap' : 'Use'} ${CARDS[c]!.name}`}
            onClick={() => (stuck ? onMove({ card: c }) : setCard(c))}
          >
            <Pattern card={c} />
          </button>
        ))}
      </div>
    </div>
  );
}
