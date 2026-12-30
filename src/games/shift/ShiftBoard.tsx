import { slide as slid, SIZE, TARGET, type ShiftState, type Slide } from '../../../supabase/functions/_shared/games/shift.ts';
import type { GameBoardProps } from '../types';
import styles from './ShiftBoard.module.css';

export default function ShiftBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<ShiftState>) {
  const them = seat === 0 ? 1 : 0;
  const active = canMove && myTurn;
  const shape = ['circle', 'diamond'];
  // A slide that changes nothing, or undoes the last one, is not offered.
  const blocked = ({ axis, index, dir }: Slide) =>
    (view.slid?.axis === axis && view.slid.index === index && view.slid.dir === -dir) ||
    slid(view.board, { axis, index, dir }).join() === view.board.join();
  const arrow = (slide: Slide, glyph: string, label: string, row: number, column: number) => (
    <button
      key={label}
      type="button"
      className={styles.arrow}
      style={{ gridRow: row, gridColumn: column }}
      disabled={!active || blocked(slide)}
      aria-label={label}
      onClick={() => onMove({ slide })}
    >
      {glyph}
    </button>
  );
  const lines = Array.from({ length: SIZE }, (_, i) => i);

  return (
    <div className={styles.lab}>
      <p>
        You are {shape[seat]}. You {view.score[seat]} · Opponent {view.score[them]} · First to {TARGET}
      </p>
      <div className={styles.board}>
        {lines.flatMap((i) => [
          arrow({ axis: 'column', index: i, dir: -1 }, '▲', `Slide column ${i + 1} up`, 1, i + 2),
          arrow({ axis: 'column', index: i, dir: 1 }, '▼', `Slide column ${i + 1} down`, SIZE + 2, i + 2),
          arrow({ axis: 'row', index: i, dir: -1 }, '◀', `Slide row ${i + 1} left`, i + 2, 1),
          arrow({ axis: 'row', index: i, dir: 1 }, '▶', `Slide row ${i + 1} right`, i + 2, SIZE + 2),
        ])}
        {view.board.map((owner, cell) => (
          <button
            key={cell}
            type="button"
            className={`${styles.slot} ${view.cleared.includes(cell) ? styles.burst : ''}`}
            style={{ gridRow: Math.floor(cell / SIZE) + 2, gridColumn: (cell % SIZE) + 2 }}
            disabled={!active || owner !== null}
            aria-label={`row ${Math.floor(cell / SIZE) + 1} column ${(cell % SIZE) + 1}: ${owner === null ? 'empty' : shape[owner]}`}
            onClick={() => onMove({ cell })}
          >
            {owner !== null && <span className={owner === 0 ? styles.circle : styles.diamond} />}
          </button>
        ))}
      </div>
      <p>Place a piece, or slide a row or column. Three in a line scores.</p>
    </div>
  );
}
