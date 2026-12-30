import { targets, WALLS, type TreasureView } from '../../../supabase/functions/_shared/games/treasure-run.ts';
import type { GameBoardProps } from '../types';
import styles from './TreasureRunBoard.module.css';

const LOOT: Record<number, [string, string]> = { 1: ['🪙', 'coin, 1'], 3: ['💍', 'ring, 3'], 5: ['👑', 'crown, 5'] };
const HERO = ['🧭', '🦜'];
const SCENERY = ['', '', '🌿', '', '', '🌱', ''];

function story(note: NonNullable<TreasureView['note']>, mine: boolean) {
  const who = mine ? 'You' : 'Your rival';
  return {
    treasure: `${who} found ${note.value} in treasure.`,
    set: `${who} completed the crown set: +${note.value}!`,
    trap: `${who} sprang a trap and lost ${note.value}.`,
    boots: `${who} found swift boots: +2 actions.`,
    shove: `${who} shoved and stole ${note.value}.`,
  }[note.what];
}

export default function TreasureRunBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<TreasureView>) {
  const them = seat === 0 ? 1 : 0;
  const active = canMove && myTurn;
  const open = active ? targets(view, seat) : [];
  return (
    <div className={styles.jungle}>
      <p>
        {HERO[seat]} You {view.score[seat]} · {HERO[them]} Rival {view.score[them]}
      </p>
      <p>
        Turns left: {view.turnsLeft[seat]}. {active ? `Actions: ${view.ap}.` : ''}
      </p>
      {view.note && <p role="status">{story(view.note, view.note.seat === seat)}</p>}
      <div className={styles.island}>
        {Array.from({ length: 64 }, (_, cell) => {
          const hero = view.at.indexOf(cell);
          const value = view.treasure[cell];
          const wall = WALLS.includes(cell);
          const boots = view.boots.includes(cell);
          const sprung = view.sprung.includes(cell);
          const what = [
            wall && 'rocks',
            hero === seat && 'you',
            hero === them && 'rival',
            value && LOOT[value]![1],
            boots && 'boots',
            sprung && 'sprung trap',
          ].filter(Boolean).join(', ');
          return (
            <button
              key={cell}
              type="button"
              disabled={!open.includes(cell)}
              className={`${styles.tile} ${wall ? styles.rock : ''} ${open.includes(cell) ? styles.open : ''}`}
              aria-label={`row ${Math.floor(cell / 8) + 1} column ${(cell % 8) + 1}: ${what || 'grass'}`}
              onClick={() => onMove({ to: cell })}
            >
              <span aria-hidden="true" className={hero !== -1 ? styles.hero : ''}>
                {wall ? '🪨' : hero !== -1 ? HERO[hero] : value ? LOOT[value]![0] : boots ? '🥾' : sprung ? '🕳️' : SCENERY[(cell * 5) % 7]}
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" className={styles.camp} disabled={!active} onClick={() => onMove({ end: true })}>
        Make camp (end turn)
      </button>
    </div>
  );
}
