import { useState } from 'react';
import type { CheckersView } from '../../../supabase/functions/_shared/games/checkers.ts';
import type { GameBoardProps } from '../types';
import styles from './CheckersBoard.module.css';

const COLOUR = ['dark', 'light'];

export default function CheckersBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<CheckersView>) {
  const [picked, setPicked] = useState<number | null>(null);
  const from = view.chain ?? picked;
  const active = canMove && myTurn;
  const targets = new Set(view.legal.filter((m) => m.from === from).map((m) => m.to));
  const order = Array.from({ length: 64 }, (_, i) => (seat === 0 ? i : 63 - i));

  return (
    <div className={styles.table}>
      <p>
        You play {COLOUR[seat]}. {active && view.chain !== null && 'Keep jumping!'}
      </p>
      <div className={styles.board}>
        {order.map((i) => {
          const piece = view.board[i];
          const playable = (Math.floor(i / 8) + (i % 8)) % 2 === 1;
          const label = `row ${Math.floor(i / 8) + 1} column ${(i % 8) + 1}${
            piece ? `, ${COLOUR[piece.seat]} ${piece.king ? 'king' : 'man'}` : ''
          }${targets.has(i) ? ', legal move' : ''}`;
          return (
            <button
              key={i}
              type="button"
              aria-label={label}
              disabled={!active || !playable}
              className={[
                styles.square,
                playable ? styles.playable : '',
                view.last?.from === i || view.last?.to === i ? styles.last : '',
                from === i ? styles.selected : '',
                targets.has(i) ? styles.target : '',
              ].join(' ')}
              onClick={() => {
                if (from !== null && targets.has(i)) {
                  onMove({ from, to: i });
                  setPicked(null);
                } else setPicked(view.legal.some((m) => m.from === i) ? i : null);
              }}
            >
              {piece && (
                <span
                  className={`${styles.piece} ${piece.seat === 0 ? styles.dark : styles.pale} ${view.last?.to === i ? styles.arrive : ''}`}
                >
                  {piece.king && '♔'}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
