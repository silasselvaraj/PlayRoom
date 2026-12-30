import type { PigState } from '../../../supabase/functions/_shared/games/pig.ts';
import type { GameBoardProps } from '../types';
import styles from './PigBoard.module.css';

const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

export default function PigBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<PigState>) {
  const active = canMove && myTurn;
  const enemy = seat === 0 ? 1 : 0;
  const { last } = view;
  const die = last?.die ?? null;
  const who = last?.seat === seat ? 'You' : 'They';
  return (
    <div className={styles.barn}>
      <div className={styles.scores}>
        {[seat, enemy].map((s) => (
          <div key={s}>
            <span>{s === seat ? 'You' : 'Opponent'}</span>
            <strong>{view.scores[s]}</strong>
            <meter min={0} max={view.target} value={view.scores[s]} aria-label={`${s === seat ? 'Your' : 'Opponent'} progress`} />
          </div>
        ))}
      </div>
      <p>First to {view.target}.</p>
      <div className={styles.die} role="img" aria-label={die ? `Die shows ${die}` : 'Die not rolled'}>
        {Array.from({ length: 9 }, (_, i) => <i key={i} className={die && PIPS[die]!.includes(i) ? styles.pip : ''} />)}
      </div>
      <p role="status">
        {!last ? 'No rolls yet.' : die === 1 ? `${who} rolled a one and lost the turn.` : die === null ? `${who} held ${last.banked}.` : `${who} rolled ${die}.`}
      </p>
      <p className={styles.pot}>Turn total: {view.pot}</p>
      <div className={styles.actions}>
        <button type="button" disabled={!active} onClick={() => onMove({ type: 'roll' })}>Roll</button>
        <button type="button" disabled={!active || view.pot === 0} onClick={() => onMove({ type: 'hold' })}>Hold</button>
      </div>
    </div>
  );
}
