// Seat 0 joins top to bottom, seat 1 left to right.
import { inside, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const SIZE = 11;
const STEPS = [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0]] as const;

export interface HexState extends TurnState {
  board: (Seat | null)[];
  last: number | null;
  path: number[] | null;
}

/** The winning chain for `seat`, if its two sides are connected. */
export function connection(board: (Seat | null)[], seat: Seat): number[] | null {
  const from = new Map<number, number | null>();
  const queue: number[] = [];
  for (let k = 0; k < SIZE; k += 1) {
    const start = seat === 0 ? k : k * SIZE;
    if (board[start] === seat) {
      from.set(start, null);
      queue.push(start);
    }
  }
  for (const cell of queue) {
    const r = Math.floor(cell / SIZE);
    const c = cell % SIZE;
    if ((seat === 0 ? r : c) === SIZE - 1) {
      const path = [cell];
      for (let at = from.get(cell); at != null; at = from.get(at)) path.push(at);
      return path;
    }
    for (const [dr, dc] of STEPS) {
      const n = (r + dr) * SIZE + c + dc;
      if (inside(r + dr, c + dc, SIZE, SIZE) && board[n] === seat && !from.has(n)) {
        from.set(n, cell);
        queue.push(n);
      }
    }
  }
  return null;
}

export const hexClash = turnGame<HexState, { cell: number }, HexState>({
  id: 'hex-clash',
  create: () => ({ board: Array(SIZE * SIZE).fill(null), last: null, path: null, turn: 0, over: null }),
  parse: ({ cell }) => (isInt(cell, 0, SIZE * SIZE - 1) ? { cell } : null),
  check: (state, { cell }) => (state.board[cell] === null ? null : 'ILLEGAL_MOVE'),
  play(state, { cell }, seat) {
    const board = state.board.with(cell, seat);
    const path = connection(board, seat);
    return { board, last: cell, path, turn: other(seat), over: path ? { winner: seat } : null };
  },
  view: (state) => state,
});
