import { isInt, lineThrough, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const COLS = 7;
export const ROWS = 6;

export interface ConnectFourState extends TurnState {
  /** Row 0 is the top. */
  board: (Seat | null)[];
  last: number | null;
  line: number[] | null;
}

export const connectFour = turnGame<ConnectFourState, { column: number }, ConnectFourState>({
  id: 'connect-four',
  create: () => ({ board: Array(COLS * ROWS).fill(null), turn: 0, over: null, last: null, line: null }),
  parse: ({ column }) => (isInt(column, 0, COLS - 1) ? { column } : null),
  check: (state, { column }) => (state.board[column] === null ? null : 'ILLEGAL_MOVE'),
  play(state, { column }, seat) {
    let row = ROWS - 1;
    while (state.board[row * COLS + column] !== null) row -= 1;
    const cell = row * COLS + column;
    const board = state.board.with(cell, seat);
    const line = lineThrough(board, COLS, cell, 4);
    const over = line ? { winner: seat } : board.every((v) => v !== null) ? { winner: null } : null;
    return { board, turn: other(seat), over, last: cell, line };
  },
  view: (state) => state,
});
