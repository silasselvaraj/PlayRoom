import type { DotsState } from '../../../supabase/functions/_shared/games/dots-and-boxes.ts';
import type { GameBoardProps } from '../types';
import styles from './DotsBoard.module.css';

export default function DotsBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<DotsState>) {
  const n = view.size;
  const tone = (owner: number | null) => (owner === null ? '' : owner === seat ? styles.mine : styles.theirs);
  const edge = (index: number, label: string, className: string) => (
    <button
      key={`e${index}`}
      type="button"
      className={`${className} ${tone(view.edges[index]!)} ${view.last === index ? styles.last : ''}`}
      disabled={!canMove || !myTurn || view.edges[index] !== null}
      aria-label={label}
      onClick={() => onMove({ edge: index })}
    />
  );
  const cells = [];
  for (let r = 0; r <= 2 * n; r += 1) {
    for (let c = 0; c <= 2 * n; c += 1) {
      const row = Math.floor(r / 2);
      const col = Math.floor(c / 2);
      if (r % 2 === 0 && c % 2 === 0) cells.push(<span key={`d${r}-${c}`} className={styles.dot} />);
      else if (r % 2 === 0) cells.push(edge(row * n + col, `Line across, row ${row + 1}, position ${col + 1}`, styles.across!));
      else if (c % 2 === 0) cells.push(edge(n * (n + 1) + row * (n + 1) + col, `Line down, row ${row + 1}, position ${col + 1}`, styles.down!));
      else {
        const owner = view.boxes[row * n + col]!;
        cells.push(
          <span key={`b${r}-${c}`} className={`${styles.box} ${tone(owner)}`}>
            {owner === null ? '' : owner === seat ? 'You' : 'Them'}
          </span>,
        );
      }
    }
  }
  const count = (s: number) => view.boxes.filter((b) => b === s).length;
  const tracks = `repeat(${n}, 14px 1fr) 14px`;

  return (
    <div className={styles.paper}>
      <p>
        You: {count(seat)}. Opponent: {count(1 - seat)}.
      </p>
      <div className={styles.grid} style={{ gridTemplateColumns: tracks, gridTemplateRows: tracks }}>
        {cells}
      </div>
    </div>
  );
}
