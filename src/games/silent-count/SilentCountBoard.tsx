import { LEVELS, type CountView } from '../../../supabase/functions/_shared/games/silent-count.ts';
import type { GameBoardProps } from '../types';
import styles from './SilentCountBoard.module.css';

export default function SilentCountBoard({ view, canMove, onMove }: GameBoardProps<CountView>) {
  return (
    <div className={styles.hush}>
      <p>
        Level {view.level} of {LEVELS} · lives {'♥'.repeat(Math.max(view.lives, 0))}
      </p>
      <p>No talking about numbers. Play your lowest when it feels right.</p>
      <div className={styles.pile} role="img" aria-label={view.top === null ? 'Empty pile' : `Top of the pile: ${view.top}`}>
        {view.top ?? '–'}
      </div>
      <p role="status">{view.missed.length ? `Too soon: ${view.missed.join(', ')} had to go first.` : ''}</p>
      <p>Your partner holds {view.partnerCards}.</p>
      <div className={styles.hand} role="group" aria-label="Your numbers">
        {view.hand.map((card, i) => (
          <button key={card} type="button" disabled={!canMove || view.over || i > 0} aria-label={`Play ${card}`} onClick={() => onMove({ card })}>
            {card}
          </button>
        ))}
      </div>
    </div>
  );
}
