import { playable, type UltimateState } from '../../../supabase/functions/_shared/games/ultimate-tic-tac-toe.ts';
import type { GameBoardProps } from '../types';
import styles from './UltimateBoard.module.css';

const MARKS = ['✕', '◯'];

export default function UltimateBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<UltimateState>) {
  const active = canMove && myTurn;
  return (
    <div className={styles.wrap}>
      <p>
        You are {MARKS[seat]}.{' '}
        {active ? (view.forced === null ? 'Play on any open board.' : 'Play on the lit board.') : ''}
      </p>
      <div className={styles.big} role="group" aria-label="Ultimate Tic-Tac-Toe board">
        {view.boards.map((result, board) => {
          const lit = active && result === null && (view.forced === null || view.forced === board);
          return (
            <div
              key={board}
              className={[styles.small, lit ? styles.lit : '', view.line?.includes(board) ? styles.won : ''].join(' ')}
              role="group"
              aria-label={`Board ${board + 1}`}
            >
              {Array.from({ length: 9 }, (_, square) => {
                const cell = board * 9 + square;
                const owner = view.cells[cell];
                return (
                  <button
                    key={square}
                    type="button"
                    className={`${styles.cell} ${view.last === cell ? styles.last : ''}`}
                    disabled={!active || !playable(view, cell)}
                    aria-label={`Board ${board + 1}, square ${square + 1}: ${owner == null ? 'empty' : owner === 0 ? 'cross' : 'nought'}`}
                    onClick={() => onMove({ cell })}
                  >
                    {owner == null ? '' : MARKS[owner]}
                  </button>
                );
              })}
              {result !== null && <span className={styles.claim} aria-hidden="true">{result === 'full' ? '–' : MARKS[result]}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
