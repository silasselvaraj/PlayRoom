import { SIZE, type GomokuState } from '../../../supabase/functions/_shared/games/gomoku.ts';
import type { GameBoardProps } from '../types';
import styles from './GomokuBoard.module.css';

export default function GomokuBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<GomokuState>) {
  const colour = ['black', 'white'];
  return (
    <div className={styles.wood}>
      <p>You place {colour[seat]} stones.</p>
      <div className={styles.board}>
        {view.board.map((stone, cell) => (
          <button
            key={cell}
            type="button"
            className={`${styles.point} ${view.line?.includes(cell) ? styles.winner : ''}`}
            disabled={!canMove || !myTurn || stone !== null}
            aria-label={`${'ABCDEFGHIJKLMNO'[cell % SIZE]}${Math.floor(cell / SIZE) + 1}${stone === null ? '' : `: ${colour[stone]}`}`}
            onClick={() => onMove({ cell })}
          >
            {stone !== null && (
              <span className={`${styles.stone} ${stone === 0 ? styles.black : styles.white} ${view.last === cell ? styles.last : ''}`} />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
