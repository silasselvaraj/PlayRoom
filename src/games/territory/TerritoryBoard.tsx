import { HANDICAP, type TerritoryView } from '../../../supabase/functions/_shared/games/territory.ts';
import type { GameBoardProps } from '../types';
import styles from './TerritoryBoard.module.css';

export default function TerritoryBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<TerritoryView>) {
  const colour = ['teal', 'rust'];
  const them = seat === 0 ? 1 : 0;
  const active = canMove && myTurn;
  return (
    <div className={styles.map}>
      <p>
        You hold the {colour[seat]} banners. You {view.score[seat]}, opponent {view.score[them]}.
      </p>
      <p className={styles.small}>The second player's score includes {HANDICAP} for moving second.</p>
      <div className={styles.board}>
        {view.board.map((owner, cell) => {
          const held = view.owners[cell]!;
          return (
            <button
              key={cell}
              type="button"
              className={`${styles.plot} ${held === 0 ? styles.fieldA : held === 1 ? styles.fieldB : ''}`}
              disabled={!active || owner !== null}
              aria-label={`row ${Math.floor(cell / 9) + 1} column ${(cell % 9) + 1}: ${owner !== null ? `${colour[owner]} banner` : held !== null ? `${colour[held]} land` : 'open'}`}
              onClick={() => onMove({ cell })}
            >
              {owner !== null && <span className={`${owner === 0 ? styles.teal : styles.rust} ${view.last === cell ? styles.last : ''}`} />}
            </button>
          );
        })}
      </div>
      <button type="button" className={styles.pass} disabled={!active} onClick={() => onMove({ cell: null })}>
        Pass
      </button>
      {view.passes === 1 && !view.over && <p>A player passed. Another pass ends the game.</p>}
    </div>
  );
}
