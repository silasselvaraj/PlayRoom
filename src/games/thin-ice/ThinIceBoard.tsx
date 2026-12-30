import { useState } from 'react';
import { SIZE, type IceView } from '../../../supabase/functions/_shared/games/thin-ice.ts';
import type { GameBoardProps } from '../types';
import styles from './ThinIceBoard.module.css';

const at = (i: number) => `${'ABCDEFG'[i % SIZE]}${Math.floor(i / SIZE) + 1}`;

export default function ThinIceBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<IceView>) {
  const [step, setStep] = useState<number | null>(null);
  const active = canMove && myTurn;
  const to = active && step !== null && view.steps.includes(step) ? step : null;
  const enemy = seat === 0 ? 1 : 0;
  // Where the pawns will be once the chosen step is taken.
  const mine = to ?? view.pawns[seat];
  const crackable = (cell: number) => to !== null && !view.cracked[cell] && cell !== mine && cell !== view.pawns[enemy];

  return (
    <div className={styles.lake}>
      <p role="status">
        {!active ? 'You are the orange skater.' : to === null ? 'Step to a glowing tile.' : 'Now crack any tile with a ring.'}
      </p>
      <div className={styles.ice} role="group" aria-label="Frozen lake">
        {view.cracked.map((gone, cell) => {
          const who = cell === mine ? 'you' : cell === view.pawns[enemy] ? 'opponent' : null;
          const canStep = active && to === null && view.steps.includes(cell);
          return (
            <button
              key={cell}
              type="button"
              className={[styles.tile, gone ? styles.cracked : '', canStep ? styles.step : '', crackable(cell) ? styles.crack : ''].join(' ')}
              disabled={!canStep && !crackable(cell)}
              aria-label={`${at(cell)}: ${who ?? (gone ? 'cracked' : 'ice')}${canStep ? ', legal move' : ''}`}
              onClick={() => {
                if (to === null) return setStep(cell);
                onMove({ to, crack: cell });
                setStep(null);
              }}
            >
              {who && <span className={who === 'you' ? styles.me : styles.them} />}
            </button>
          );
        })}
      </div>
      {to !== null && <button type="button" className={styles.undo} onClick={() => setStep(null)}>Undo step</button>}
    </div>
  );
}
