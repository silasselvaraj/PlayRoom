// Freestyle gomoku: five or more in a row wins.
import { isInt, lineThrough, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const SIZE = 15;

export interface GomokuState extends TurnState {
  board: (Seat | null)[];
  last: number | null;
  line: number[] | null;
}

export const gomoku = turnGame<GomokuState, { cell: number }, GomokuState>({
  id: 'gomoku',
  create: () => ({ board: Array(SIZE * SIZE).fill(null), turn: 0, over: null, last: null, line: null }),
  parse: ({ cell }) => (isInt(cell, 0, SIZE * SIZE - 1) ? { cell } : null),
  check: (state, { cell }) => (state.board[cell] === null ? null : 'ILLEGAL_MOVE'),
  play(state, { cell }, seat) {
    const board = state.board.with(cell, seat);
    const line = lineThrough(board, SIZE, cell, 5);
    const over = line ? { winner: seat } : board.every((v) => v !== null) ? { winner: null } : null;
    return { board, turn: other(seat), over, last: cell, line };
  },
  view: (state) => state,
});
