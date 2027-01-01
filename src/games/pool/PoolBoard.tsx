import { useState } from 'react';
import { canPlace, groupFor, groupOf, TABLE, type PoolState } from '../../../supabase/functions/_shared/games/pool.ts';
import { DiscTable } from '../shared/DiscTable';
import type { GameBoardProps } from '../types';
import styles from './PoolBoard.module.css';

const COLOURS = ['#f2c200', '#2456c8', '#d5342f', '#6b2fa0', '#f0761e', '#1c8a4b', '#8c2332'];

export default function PoolBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<PoolState>) {
  const [placing, setPlacing] = useState(false);
  const [cue, setCue] = useState<{ shot: number; x: number; y: number } | null>(null);
  const active = canMove && myTurn && !view.over;
  const mayPlace = active && view.inHand;
  // A placement belongs to one shot only.
  const placed = mayPlace && cue?.shot === view.shots ? cue : null;
  const spots = view.spots.slice();
  if (placed) spots[0] = [placed.x, placed.y];
  const mine = groupFor(view.group, seat);
  const left = view.spots.filter((s, i) => s && mine && groupOf(i) === mine).length;

  return (
    <div className={styles.hall}>
      <p>{mine ? `You are ${mine} (${left} left)` : 'Table open: pot a ball to claim solids or stripes.'}</p>
      <p role="status">
        {view.note ?? ''} {active ? (mine && !left ? 'Now pot the 8.' : 'Drag back from the cue ball and let go.') : ''}
      </p>
      {mayPlace && (
        <button type="button" className={styles.place} aria-pressed={placing} onClick={() => setPlacing(!placing)}>
          {placing ? 'Tap the table to set the cue ball' : 'Move the cue ball'}
        </button>
      )}
      <DiscTable
        table={TABLE}
        spots={spots}
        replay={view.replay}
        shots={view.shots}
        pad={32}
        label="Pool table"
        movable={active && !(placing && mayPlace) ? [0] : []}
        onPlace={
          placing && mayPlace
            ? (x, y) => {
                const at = { x: Math.round(x), y: Math.round(y) };
                if (!canPlace(view.spots, at.x, at.y)) return;
                setCue({ shot: view.shots, ...at });
                setPlacing(false);
              }
            : null
        }
        onShoot={(_disc, dx, dy) => onMove({ type: 'shot', dx, dy, ...(placed ? { place: { x: placed.x, y: placed.y } } : {}) })}
        look={(i) => {
          if (i === 0) return { fill: '#fff', stroke: '#c9c9c9', name: 'Cue ball' };
          if (i === 8) return { fill: '#151515', stroke: '#151515', text: '8', name: '8 ball' };
          // Stripes are white balls with a thick coloured edge.
          const colour = COLOURS[(i - 1) % 8]!;
          return { fill: i > 8 ? '#fff' : colour, stroke: colour, text: String(i), name: `${i} ball` };
        }}
      >
        <rect x="-32" y="-32" width="564" height="1064" rx="30" fill="#5a3416" />
        <rect x="0" y="0" width="500" height="1000" fill="#147a6b" />
        <path d="M0 750H500" stroke="#3a9c8c" strokeWidth="3" />
        {TABLE.pockets!.map((p) => <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r="28" fill="#0d0d0d" />)}
      </DiscTable>
    </div>
  );
}
