import { SIZE, type HexState } from '../../../supabase/functions/_shared/games/hex-clash.ts';
import type { GameBoardProps } from '../types';
import styles from './HexClashBoard.module.css';

const R = 10;
const W = Math.sqrt(3) * R;
const centre = (r: number, c: number) => [W * (c + r / 2) + W, 1.5 * R * r + R * 1.6] as const;
const corners = (x: number, y: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${x + R * Math.cos(a)},${y + R * Math.sin(a)}`;
  }).join(' ');

export default function HexClashBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<HexState>) {
  const colour = ['magenta', 'cyan'];
  const width = W * (SIZE + (SIZE - 1) / 2) + W;
  const height = 1.5 * R * (SIZE - 1) + R * 3.2;
  const edge = (a: readonly [number, number], b: readonly [number, number], tone: number, dx: number, dy: number) => (
    <line x1={a[0] + dx} y1={a[1] + dy} x2={b[0] + dx} y2={b[1] + dy} className={tone ? styles.edgeB : styles.edgeA} />
  );
  return (
    <div className={styles.arena}>
      <p>
        You are {colour[seat]}: connect the {seat === 0 ? 'top and bottom' : 'left and right'} edges.
      </p>
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Hex board">
        {edge(centre(0, 0), centre(0, SIZE - 1), 0, 0, -R * 1.25)}
        {edge(centre(SIZE - 1, 0), centre(SIZE - 1, SIZE - 1), 0, 0, R * 1.25)}
        {edge(centre(0, 0), centre(SIZE - 1, 0), 1, -W * 0.8, 0)}
        {edge(centre(0, SIZE - 1), centre(SIZE - 1, SIZE - 1), 1, W * 0.8, 0)}
        {view.board.map((owner, cell) => {
          const r = Math.floor(cell / SIZE);
          const c = cell % SIZE;
          const [x, y] = centre(r, c);
          const free = canMove && myTurn && owner === null;
          return (
            <polygon
              key={cell}
              points={corners(x, y)}
              role="button"
              tabIndex={free ? 0 : -1}
              aria-disabled={!free}
              aria-label={`row ${r + 1} column ${c + 1}: ${owner === null ? 'empty' : colour[owner]}`}
              className={[
                styles.hex,
                owner === 0 ? styles.a : owner === 1 ? styles.b : '',
                free ? styles.free : '',
                view.last === cell ? styles.last : '',
                view.path?.includes(cell) ? styles.path : '',
              ].join(' ')}
              onClick={() => free && onMove({ cell })}
              onKeyDown={(e) => {
                if (free && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onMove({ cell });
                }
              }}
            />
          );
        })}
      </svg>
    </div>
  );
}
