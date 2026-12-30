import { COLS, type ConnectFourState } from '../../../supabase/functions/_shared/games/connect-four.ts';
import type { GameBoardProps } from '../types';
import styles from './ConnectFourBoard.module.css';

const COLOUR = ['red', 'yellow'];

export default function ConnectFourBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<ConnectFourState>) {
  return (
    <div className={styles.cabinet}>
      <p className={styles.marquee}>You drop {COLOUR[seat]} discs</p>
      <div className={styles.board}>
        {Array.from({ length: COLS }, (_, column) => (
          <button
            key={column}
            type="button"
            className={styles.column}
            disabled={!canMove || !myTurn || view.board[column] !== null}
            aria-label={`Drop in column ${column + 1}: ${
              view.board.filter((v, i) => i % COLS === column && v !== null).map((v) => COLOUR[v!]).reverse().join(', ') || 'empty'
            }`}
            onClick={() => onMove({ column })}
          >
            {view.board.map((disc, i) =>
              i % COLS === column ? (
                <span
                  key={i}
                  className={[
                    styles.hole,
                    disc === 0 ? styles.red : disc === 1 ? styles.yellow : '',
                    i === view.last ? styles.drop : '',
                    view.line?.includes(i) ? styles.winner : '',
                  ].join(' ')}
                  style={{ '--row': Math.floor(i / COLS) } as React.CSSProperties}
                />
              ) : null,
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
