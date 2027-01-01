import { useState } from 'react';
import { SIZE, type WallView } from '../../../supabase/functions/_shared/games/wall-run.ts';
import type { GameBoardProps } from '../types';
import styles from './WallRunBoard.module.css';

const at = (i: number) => `${'ABCDEFG'[i % SIZE]}${Math.floor(i / SIZE) + 1}`;
const pct = (n: number) => `${(n / SIZE) * 100}%`;

export default function WallRunBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<WallView>) {
  const [mode, setMode] = useState<'step' | 'across' | 'down'>('step');
  const active = canMove && myTurn;
  const enemy = seat === 0 ? 1 : 0;
  // Each player sees their own goal at the top.
  const flip = seat === 1;
  const show = (cell: number) => (flip ? SIZE * SIZE - 1 - cell : cell);
  const spot = (n: number) => (flip ? SIZE - 2 - n : n);
  const sites = active && mode !== 'step' ? view.sites.filter((w) => w.across === (mode === 'across')) : [];
  const wallStyle = (w: { r: number; c: number; across: boolean }) =>
    w.across
      ? { left: pct(spot(w.c)), top: pct(spot(w.r) + 1), width: pct(2), height: '8px', marginTop: '-4px' }
      : { left: pct(spot(w.c) + 1), top: pct(spot(w.r)), width: '8px', height: pct(2), marginLeft: '-4px' };

  return (
    <div className={styles.garden}>
      <p>
        Reach the top row. Walls: you {view.left[seat]}, them {view.left[enemy]}.
      </p>
      <div className={styles.tools} role="group" aria-label="Choose an action">
        {([['step', 'Step'], ['across', 'Wall —'], ['down', 'Wall |']] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}>{label}</button>
        ))}
      </div>
      <div className={styles.board} role="group" aria-label="Wall Run board">
        {Array.from({ length: SIZE * SIZE }, (_, i) => {
          const cell = show(i);
          const who = view.pawns[seat] === cell ? 'you' : view.pawns[enemy] === cell ? 'opponent' : null;
          const step = active && mode === 'step' && view.steps.includes(cell);
          return (
            <button
              key={cell}
              type="button"
              className={`${styles.cell} ${step ? styles.step : ''}`}
              disabled={!step}
              aria-label={`${at(cell)}${who ? `: ${who}` : ''}${step ? ', legal move' : ''}`}
              onClick={() => onMove({ type: 'step', to: cell })}
            >
              {who && <span className={who === 'you' ? styles.me : styles.them} />}
            </button>
          );
        })}
        {view.walls.map((w) => <span key={`${w.r}-${w.c}`} className={styles.wall} style={wallStyle(w)} />)}
        {sites.map((w) => (
          <button
            key={`s${w.r}-${w.c}`}
            type="button"
            className={styles.site}
            style={{ left: pct(spot(w.c) + 1), top: pct(spot(w.r) + 1) }}
            aria-label={`Place wall ${w.across ? 'across' : 'down'} at ${at(w.r * SIZE + w.c)}`}
            onClick={() => {
              onMove({ type: 'wall', ...w });
              setMode('step');
            }}
          />
        ))}
      </div>
    </div>
  );
}
