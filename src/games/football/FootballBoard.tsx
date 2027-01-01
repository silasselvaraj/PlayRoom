import { GOALS, owns, TABLE, type FootballState } from '../../../supabase/functions/_shared/games/football.ts';
import { DiscTable } from '../shared/DiscTable';
import type { GameBoardProps } from '../types';
import styles from './FootballBoard.module.css';

const SIDES = [
  { fill: '#e5484d', name: 'Red' },
  { fill: '#3366e0', name: 'Blue' },
];

export default function FootballBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<FootballState>) {
  const enemy = seat === 0 ? 1 : 0;
  const active = canMove && myTurn && !view.over;
  return (
    <div className={styles.stadium}>
      <p>
        You ({SIDES[seat]!.name}) {view.score[seat]} – {view.score[enemy]} Them · first to {GOALS}
      </p>
      <p role="status">
        {view.scored !== null ? (view.scored === seat ? 'Goal for you! ' : 'Goal for them. ') : ''}
        {active ? 'Drag one of your players back and let go.' : ''}
      </p>
      <DiscTable
        table={TABLE}
        spots={view.spots}
        replay={view.replay}
        shots={view.shots}
        flip={seat === 1}
        pad={44}
        label="Football pitch"
        movable={active ? view.spots.map((_, i) => i).filter((i) => owns(seat, i)) : []}
        onShoot={(disc, dx, dy) => onMove({ type: 'shot', disc, dx, dy })}
        look={(i) => {
          if (i === 0) return { fill: '#fff', stroke: '#222', name: 'Ball', text: '✦' };
          // The goalposts.
          if (i > 10) return { fill: '#fff', stroke: '#ccc', name: 'Post' };
          const side = owns(0, i) ? 0 : 1;
          return { fill: SIDES[side]!.fill, stroke: '#fff', name: `${SIDES[side]!.name} player ${((i - 1) % 5) + 1}` };
        }}
      >
        <rect x="0" y="0" width="600" height="900" fill="#2f8f4e" />
        {[1, 3, 5, 7].map((n) => <rect key={n} x="0" y={n * 100} width="600" height="100" fill="#38a05b" />)}
        <g fill="none" stroke="#eafbe9" strokeWidth="4">
          <rect x="0" y="0" width="600" height="900" />
          <path d="M0 450H600M140 0v130h320V0M140 900V770h320v130" />
          <circle cx="300" cy="450" r="80" />
        </g>
        <g fill="rgb(255 255 255 / 25%)" stroke="#fff" strokeWidth="5">
          <rect x="200" y="-40" width="200" height="40" />
          <rect x="200" y="900" width="200" height="40" />
        </g>
      </DiscTable>
    </div>
  );
}
