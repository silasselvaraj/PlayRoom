import { useState } from 'react';
import { coinsOf, QUEEN, SIZE, strikerSpot, TABLE, type CarromState } from '../../../supabase/functions/_shared/games/carrom.ts';
import { DiscTable } from '../shared/DiscTable';
import type { GameBoardProps } from '../types';
import styles from './CarromBoard.module.css';

const NAMES = ['White', 'Black'];

export default function CarromBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<CarromState>) {
  const [at, setAt] = useState(500);
  const active = canMove && myTurn && !view.over;
  const enemy = seat === 0 ? 1 : 0;
  const left = (side: 0 | 1) => coinsOf(side).filter((i) => view.spots[i]).length;

  const [x, y] = strikerSpot(seat, at);
  const blocked = view.spots.some((s, i) => i !== 0 && s && Math.hypot(s[0] - x, s[1] - y) < TABLE.radius[0]! + TABLE.radius[i]!);
  const spots = view.spots.slice();
  if (active) spots[0] = [x, y];

  return (
    <div className={styles.frame}>
      <p>
        You are {NAMES[seat]}: {left(seat)} left · Them: {left(enemy)} left
      </p>
      <p role="status">
        {view.note ?? ''} {view.queen !== null ? `${view.queen === seat ? 'You have' : 'They have'} the queen.` : ''}
      </p>
      <DiscTable
        table={TABLE}
        spots={spots}
        replay={view.replay}
        shots={view.shots}
        flip={seat === 1}
        pad={36}
        label="Carrom board"
        movable={active && !blocked ? [0] : []}
        onShoot={(_disc, dx, dy) => onMove({ type: 'shot', at, dx, dy })}
        look={(i) => {
          if (i === 0) return { fill: blocked && active ? '#ff9b9b' : '#f4d35e', stroke: '#8a5a12', name: 'Striker' };
          if (i === QUEEN) return { fill: '#d62839', stroke: '#6d0f19', name: 'Queen' };
          return i <= 9 ? { fill: '#fff3da', stroke: '#b08a54', name: 'White coin' } : { fill: '#2b2424', stroke: '#6b5a55', name: 'Black coin' };
        }}
      >
        <rect x="-36" y="-36" width={SIZE + 72} height={SIZE + 72} fill="#6b3d1e" />
        <rect x="0" y="0" width={SIZE} height={SIZE} fill="#eccd94" />
        {TABLE.pockets!.map((p) => <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r="42" fill="#24150b" />)}
        <g fill="none" stroke="#7a4a24" strokeWidth="3">
          <circle cx={SIZE / 2} cy={SIZE / 2} r="100" />
          {[110, SIZE - 110].map((line) => <path key={line} d={`M150 ${line}H${SIZE - 150}M${line} 150V${SIZE - 150}`} />)}
        </g>
      </DiscTable>
      {active && (
        <label className={styles.place}>
          Move striker
          {/* The second player's board is turned, so the slider runs the other way. */}
          <input type="range" min={0} max={1000} value={seat === 0 ? at : 1000 - at} onChange={(e) => setAt(seat === 0 ? Number(e.target.value) : 1000 - Number(e.target.value))} />
        </label>
      )}
      {active && <p>{blocked ? 'A coin is in the way: slide the striker along.' : 'Drag the striker back and let go.'}</p>}
    </div>
  );
}
