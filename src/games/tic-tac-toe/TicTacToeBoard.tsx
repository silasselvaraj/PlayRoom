import type { TicTacToeView } from '../../../supabase/functions/_shared/games/tic-tac-toe.ts';
import type { GameBoardProps } from '../types';
import styles from './TicTacToeBoard.module.css';

const PLACES = ['top left', 'top middle', 'top right', 'middle left', 'centre', 'middle right', 'bottom left', 'bottom middle', 'bottom right'];

function Cross() {
  return (
    <svg viewBox="0 0 100 100" className={styles.cross} aria-hidden="true">
      <path d="M22 24C40 40 62 62 80 78" pathLength="1" />
      <path d="M79 21C62 42 40 60 21 80" pathLength="1" />
    </svg>
  );
}

function Nought() {
  return (
    <svg viewBox="0 0 100 100" className={styles.nought} aria-hidden="true">
      <path d="M52 19C24 17 17 40 20 56c4 21 27 29 44 22 19-9 22-38 6-51-7-6-15-9-25-6" pathLength="1" />
    </svg>
  );
}

/** A café chalkboard. */
export default function TicTacToeBoard({ view, canMove, myTurn, onMove }: GameBoardProps<TicTacToeView>) {
  return (
    <div className={styles.frame}>
      <div className={styles.board} role="group" aria-label="Tic-Tac-Toe board">
        {view.board.map((mark, cell) => {
          const name = mark === null ? 'empty' : mark === 0 ? 'cross' : 'nought';
          return (
            <button
              key={cell}
              type="button"
              className={`${styles.cell} ${view.line?.includes(cell) ? styles.winning : ''}`}
              aria-label={`${PLACES[cell]}: ${name}`}
              disabled={!canMove || !myTurn || mark !== null}
              onClick={() => onMove({ cell })}
            >
              {mark === 0 && <Cross />}
              {mark === 1 && <Nought />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
