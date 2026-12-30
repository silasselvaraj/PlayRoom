import { useState } from 'react';
import type { MorrisView } from '../../../supabase/functions/_shared/games/nine-mens-morris.ts';
import type { GameBoardProps } from '../types';
import styles from './MorrisBoard.module.css';

// Each ring clockwise from its top-left corner, in percent of the board.
const AT = [8, 22, 36].flatMap((edge) => {
  const far = 100 - edge;
  return [[edge, edge], [50, edge], [far, edge], [far, 50], [far, far], [50, far], [edge, far], [edge, 50]] as const;
});
const COLOURS = ['ivory', 'ebony'] as const;

export default function MorrisBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<MorrisView>) {
  const [from, setFrom] = useState<number | null>(null);
  const active = canMove && myTurn;
  const legal = active ? view.legal : [];
  const chosen = legal.some((m) => m.from === from) ? from : null;
  const moveFor = (point: number) =>
    legal.find((m) => m.remove === point || (m.to === point && (m.from === undefined || m.from === chosen)));

  return (
    <div className={styles.wrap}>
      <p role="status">
        {view.removing && active
          ? 'Mill! Take one of their pieces.'
          : `You play ${COLOURS[seat]}. Still to place: yours ${view.toPlace[seat]}, theirs ${view.toPlace[seat === 0 ? 1 : 0]}.`}
      </p>
      <div className={styles.board} role="group" aria-label="Nine Men's Morris board">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {[8, 22, 36].map((e) => <rect key={e} x={e} y={e} width={100 - 2 * e} height={100 - 2 * e} />)}
          <path d="M50 8v28M50 64v28M8 50h28M64 50h28" />
        </svg>
        {view.board.map((owner, point) => {
          const move = moveFor(point);
          const movable = legal.some((m) => m.from === point);
          return (
            <button
              key={point}
              type="button"
              className={[
                styles.point,
                owner === null ? '' : styles[COLOURS[owner]],
                move ? styles.target : '',
                chosen === point ? styles.chosen : '',
              ].join(' ')}
              style={{ left: `${AT[point]![0]}%`, top: `${AT[point]![1]}%` }}
              disabled={!move && !movable}
              aria-label={`Point ${point + 1}, ${owner === null ? 'empty' : COLOURS[owner]}${move ? ', legal move' : ''}`}
              onClick={() => {
                if (movable) return setFrom(point);
                if (move) {
                  onMove(move);
                  setFrom(null);
                }
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
