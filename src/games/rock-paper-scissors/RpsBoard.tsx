import { CHOICES, type RpsView } from '../../../supabase/functions/_shared/games/rock-paper-scissors.ts';
import type { GameBoardProps } from '../types';
import styles from './RpsBoard.module.css';

const HAND = { rock: '✊', paper: '✋', scissors: '✌️' };

export default function RpsBoard({ view, seat, canMove, onMove }: GameBoardProps<RpsView>) {
  const last = view.history.at(-1);
  const them = seat === 0 ? 1 : 0;
  return (
    <div className={styles.ring}>
      <p className={styles.score}>
        You {view.score[seat]} : {view.score[them]} Them
      </p>
      <p>
        Round {view.round}. First to {view.target}.
      </p>
      {last && (
        <div key={view.history.length} className={styles.reveal} role="status">
          <span>{HAND[last.picks[seat]]}</span>
          <strong>{last.winner === null ? 'Tie' : last.winner === seat ? 'Your round' : 'Their round'}</strong>
          <span>{HAND[last.picks[them]]}</span>
        </div>
      )}
      <div className={styles.choices}>
        {CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            className={view.myPick === choice ? styles.locked : ''}
            disabled={!canMove || view.myPick !== null}
            onClick={() => onMove({ round: view.round, choice })}
          >
            <span aria-hidden="true">{HAND[choice]}</span>
            {choice}
          </button>
        ))}
      </div>
      <p>
        {view.myPick ? 'Locked in. ' : 'Choose your hand. '}
        {view.opponentLocked ? 'Opponent has locked in.' : 'Opponent is thinking.'}
      </p>
    </div>
  );
}
