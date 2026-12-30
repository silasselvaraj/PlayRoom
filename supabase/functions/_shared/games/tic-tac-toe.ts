import type { GameEngine, Seat } from './types.ts';

export type Mark = Seat | null;

export interface TicTacToeState {
  board: Mark[];
  turn: Seat;
  winner: Seat | null;
  line: number[] | null;
}

export interface TicTacToeAction {
  cell: number;
}

/** Nothing is hidden, so the view is the state. */
export type TicTacToeView = TicTacToeState;

export const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const isOver = (state: TicTacToeState) => state.winner !== null || state.board.every((m) => m !== null);

export const ticTacToe: GameEngine<TicTacToeState, TicTacToeAction, TicTacToeView> = {
  id: 'tic-tac-toe',
  createState: () => ({ board: Array<Mark>(9).fill(null), turn: 0, winner: null, line: null }),
  parseAction(input) {
    const cell = (input as { cell?: unknown } | null)?.cell;
    return typeof cell === 'number' && Number.isInteger(cell) && cell >= 0 && cell < 9 ? { cell } : null;
  },
  validate(state, { cell }, seat) {
    if (isOver(state)) return 'MATCH_OVER';
    if (state.turn !== seat) return 'NOT_YOUR_TURN';
    return state.board[cell] === null ? null : 'ILLEGAL_MOVE';
  },
  apply(state, { cell }, seat) {
    const board = state.board.map((mark, i) => (i === cell ? seat : mark));
    const line = LINES.find((l) => l.every((i) => board[i] === seat)) ?? null;
    return { board, turn: seat === 0 ? 1 : 0, winner: line ? seat : null, line };
  },
  turn: (state) => (isOver(state) ? null : state.turn),
  result: (state) => (isOver(state) ? { winner: state.winner } : null),
  view: (state) => state,
};
