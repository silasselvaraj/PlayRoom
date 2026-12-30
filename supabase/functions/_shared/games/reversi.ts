import { byScore, inside, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export interface ReversiState extends TurnState {
  board: (Seat | null)[];
  last: number | null;
  /** Set when the other player had no move and was skipped. */
  passed: Seat | null;
}

export interface ReversiView extends ReversiState {
  legal: number[];
  score: [number, number];
}

export function flips(board: (Seat | null)[], cell: number, seat: Seat): number[] {
  if (board[cell] !== null) return [];
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (!dr && !dc) continue;
      const run: number[] = [];
      let r = Math.floor(cell / 8) + dr;
      let c = (cell % 8) + dc;
      while (inside(r, c, 8, 8) && board[r * 8 + c] === other(seat)) {
        run.push(r * 8 + c);
        r += dr;
        c += dc;
      }
      if (run.length && inside(r, c, 8, 8) && board[r * 8 + c] === seat) out.push(...run);
    }
  }
  return out;
}

const moves = (board: (Seat | null)[], seat: Seat) =>
  board.flatMap((_, i) => (flips(board, i, seat).length ? [i] : []));

const score = (board: (Seat | null)[]): [number, number] => [
  board.filter((v) => v === 0).length,
  board.filter((v) => v === 1).length,
];

export const reversi = turnGame<ReversiState, { cell: number }, ReversiView>({
  id: 'reversi',
  create() {
    const board: (Seat | null)[] = Array(64).fill(null);
    [board[27], board[36]] = [1, 1];
    [board[28], board[35]] = [0, 0];
    return { board, turn: 0, over: null, last: null, passed: null };
  },
  parse: ({ cell }) => (isInt(cell, 0, 63) ? { cell } : null),
  check: (state, { cell }, seat) => (flips(state.board, cell, seat).length ? null : 'ILLEGAL_MOVE'),
  play(state, { cell }, seat) {
    const board = [...state.board];
    for (const i of [cell, ...flips(state.board, cell, seat)]) board[i] = seat;
    const next = other(seat);
    if (moves(board, next).length) return { board, turn: next, over: null, last: cell, passed: null };
    if (moves(board, seat).length) return { board, turn: seat, over: null, last: cell, passed: next };
    return { board, turn: next, over: byScore(score(board)), last: cell, passed: null };
  },
  view: (state, seat) => ({
    ...state,
    legal: !state.over && state.turn === seat ? moves(state.board, seat) : [],
    score: score(state.board),
  }),
});
