import type { MancalaState } from '../../../supabase/functions/_shared/games/mancala.ts';
import type { GameBoardProps } from '../types';
import styles from './MancalaBoard.module.css';

function Seeds({ count }: { count: number }) {
  return (
    <span className={styles.seeds} aria-hidden="true">
      {Array.from({ length: Math.min(count, 24) }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

export default function MancalaBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<MancalaState>) {
  const base = seat === 0 ? 0 : 7;
  const theirBase = seat === 0 ? 7 : 0;
  const mine = view.pits[base + 6]!;
  const theirs = view.pits[theirBase + 6]!;
  const pit = (index: number, label: string, onClick?: () => void) => (
    <button
      key={index}
      type="button"
      className={`${styles.pit} ${view.last === index ? styles.last : ''}`}
      disabled={!onClick || !canMove || !myTurn || view.pits[index] === 0}
      aria-label={`${label}: ${view.pits[index]} seeds`}
      onClick={onClick}
    >
      <Seeds count={view.pits[index]!} />
      <b>{view.pits[index]}</b>
    </button>
  );

  return (
    <div className={styles.wrap}>
      {view.note && !view.over && <p>{view.note === 'extra' ? 'Last seed in the store: another turn.' : 'Capture!'}</p>}
      <div className={styles.board}>
        <div className={styles.store} aria-label={`Opponent's store: ${theirs} seeds`}>
          <Seeds count={theirs} />
          <b>{theirs}</b>
        </div>
        <div className={styles.rows}>
          <div>{[5, 4, 3, 2, 1, 0].map((i) => pit(theirBase + i, `Opponent pit ${i + 1}`))}</div>
          <div>{[0, 1, 2, 3, 4, 5].map((i) => pit(base + i, `Your pit ${i + 1}`, () => onMove({ pit: i })))}</div>
        </div>
        <div className={styles.store} aria-label={`Your store: ${mine} seeds`}>
          <Seeds count={mine} />
          <b>{mine}</b>
        </div>
      </div>
      <p>Your pits are the bottom row. Seeds travel to the right, into your store.</p>
    </div>
  );
}
