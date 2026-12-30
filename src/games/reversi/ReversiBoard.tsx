import type { ReversiView } from '../../../supabase/functions/_shared/games/reversi.ts';
import type { GameBoardProps } from '../types';
import styles from './ReversiBoard.module.css';

export default function ReversiBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<ReversiView>) {
  const colour = ['black', 'white'];
  return (
    <div className={styles.felt}>
      <p>
        You are {colour[seat]}. Black {view.score[0]}, white {view.score[1]}.
        {view.passed !== null && !view.over && ` ${view.passed === seat ? 'You had' : 'Your opponent had'} no move and passed.`}
      </p>
      <div className={styles.board}>
        {view.board.map((disc, cell) => (
          <button
            key={cell}
            type="button"
            className={`${styles.cell} ${view.legal.includes(cell) ? styles.legal : ''}`}
            disabled={!canMove || !myTurn || !view.legal.includes(cell)}
            aria-label={`row ${Math.floor(cell / 8) + 1} column ${(cell % 8) + 1}: ${disc === null ? (view.legal.includes(cell) ? 'legal move' : 'empty') : colour[disc]}`}
            onClick={() => onMove({ cell })}
          >
            {disc !== null && (
              <span key={disc} className={`${styles.disc} ${disc === 0 ? styles.black : styles.white} ${view.last === cell ? styles.last : ''}`} />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
