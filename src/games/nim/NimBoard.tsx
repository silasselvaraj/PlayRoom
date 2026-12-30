import { useState } from 'react';
import type { NimState } from '../../../supabase/functions/_shared/games/nim.ts';
import type { GameBoardProps } from '../types';
import styles from './NimBoard.module.css';

export default function NimBoard({ view, canMove, myTurn, onMove }: GameBoardProps<NimState>) {
  const [pick, setPick] = useState<{ pile: number; count: number } | null>(null);
  const active = canMove && myTurn;
  return (
    <div className={styles.night}>
      <p>
        Take {view.limit ? `1 to ${view.limit}` : 'any number of'} matches from one row. Whoever takes the last match wins.
      </p>
      {view.piles.map((size, pile) => (
        <div key={pile} className={styles.pile} role="group" aria-label={`Row ${pile + 1}: ${size} matches`}>
          {Array.from({ length: size }, (_, i) => {
            const count = size - i;
            const chosen = active && pick?.pile === pile && count <= pick.count;
            return (
              <button
                key={i}
                type="button"
                className={`${styles.match} ${chosen ? styles.chosen : ''}`}
                disabled={!active || (view.limit > 0 && count > view.limit)}
                aria-label={`Take ${count} from row ${pile + 1}`}
                onClick={() => setPick({ pile, count })}
              />
            );
          })}
        </div>
      ))}
      <button
        type="button"
        className={styles.take}
        disabled={!active || !pick || pick.count > (view.piles[pick.pile] ?? 0)}
        onClick={() => {
          onMove(pick);
          setPick(null);
        }}
      >
        {pick && active ? `Take ${pick.count} from row ${pick.pile + 1}` : 'Choose matches'}
      </button>
    </div>
  );
}
