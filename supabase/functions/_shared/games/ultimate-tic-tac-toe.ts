// Nine small boards. The square played picks the board the opponent must use.
// Cell = board * 9 + square.
import { isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]] as const;

export type BoardResult = Seat | 'full' | null;

export interface UltimateState extends TurnState {
  cells: (Seat | null)[];
  boards: BoardResult[];
  /** The board that must be played, or null for a free choice. */
  forced: number | null;
  last: number | null;
  line: number[] | null;
}

export const playable = (state: Pick<UltimateState, 'cells' | 'boards' | 'forced'>, cell: number) => {
  const board = Math.floor(cell / 9);
  return state.cells[cell] === null && state.boards[board] === null && (state.forced === null || state.forced === board);
};

const lineOf = (marks: readonly unknown[], seat: Seat) => LINES.find((l) => l.every((i) => marks[i] === seat));

export const ultimateTicTacToe = turnGame<UltimateState, { cell: number }, UltimateState>({
  id: 'ultimate-tic-tac-toe',
  create: () => ({
    cells: Array(81).fill(null), boards: Array(9).fill(null), forced: null, last: null, line: null, turn: 0, over: null,
  }),
  parse: ({ cell }) => (isInt(cell, 0, 80) ? { cell } : null),
  check: (state, { cell }) => (playable(state, cell) ? null : 'ILLEGAL_MOVE'),
  play(state, { cell }, seat) {
    const cells = state.cells.with(cell, seat);
    const board = Math.floor(cell / 9);
    const small = cells.slice(board * 9, board * 9 + 9);
    const boards = lineOf(small, seat)
      ? state.boards.with(board, seat)
      : small.every((m) => m !== null) ? state.boards.with(board, 'full') : state.boards;
    const square = cell % 9;
    // A board that is already decided frees the opponent to choose.
    const forced = boards[square] === null ? square : null;
    const line = lineOf(boards, seat);
    const over = line ? { winner: seat } : boards.every((b) => b !== null) ? { winner: null } : null;
    return { cells, boards, forced, last: cell, line: line ? [...line] : null, turn: other(seat), over };
  },
  view: (state) => state,
});
