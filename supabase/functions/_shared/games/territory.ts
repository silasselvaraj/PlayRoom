// Area control by surrounding: a 9x9 board, liberties and capture.
import { byScore, inside, isInt, ORTHOGONAL, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const SIZE = 9;
/** Added to the second player's score; the half point rules out draws. */
export const HANDICAP = 2.5;
export const MOVE_LIMIT = 160;

export type Cells = (Seat | null)[];

export interface TerritoryState extends TurnState {
  board: Cells;
  /** Every earlier position, so none can be repeated. */
  seen: string[];
  passes: number;
  moves: number;
  captured: [number, number];
  last: number | null;
}

export interface TerritoryView extends Omit<TerritoryState, 'seen'> {
  score: [number, number];
  /** Empty points currently enclosed by one colour. */
  owners: Cells;
}

const neighbours = (i: number) =>
  ORTHOGONAL.flatMap(([dr, dc]) => {
    const r = Math.floor(i / SIZE) + dr;
    const c = (i % SIZE) + dc;
    return inside(r, c, SIZE, SIZE) ? [r * SIZE + c] : [];
  });

/** The connected group at `start` and the values bordering it. */
function group(board: Cells, start: number) {
  const value = board[start];
  const cells = new Set([start]);
  const border = new Set<Seat | null>();
  for (const cell of cells) {
    for (const n of neighbours(cell)) {
      if (board[n] === value) cells.add(n);
      else border.add(board[n]!);
    }
  }
  return { cells: [...cells], border };
}

/** The board after a claim, or null if the claim is illegal. */
export function claim(board: Cells, cell: number, seat: Seat): { board: Cells; captured: number } | null {
  if (board[cell] !== null) return null;
  const next = board.with(cell, seat);
  let captured = 0;
  for (const n of neighbours(cell)) {
    if (next[n] !== other(seat)) continue;
    const g = group(next, n);
    if (g.border.has(null)) continue;
    for (const c of g.cells) next[c] = null;
    captured += g.cells.length;
  }
  return group(next, cell).border.has(null) ? { board: next, captured } : null;
}

export function count(board: Cells) {
  const owners: Cells = Array(board.length).fill(null);
  const done = new Set<number>();
  board.forEach((value, i) => {
    if (value !== null || done.has(i)) return;
    const g = group(board, i);
    const colours = [...g.border].filter((v) => v !== null);
    for (const c of g.cells) {
      done.add(c);
      if (colours.length === 1) owners[c] = colours[0]!;
    }
  });
  const of = (seat: Seat) => board.filter((v) => v === seat).length + owners.filter((v) => v === seat).length;
  return { owners, score: [of(0), of(1) + HANDICAP] as [number, number] };
}

export const territory = turnGame<TerritoryState, { cell: number | null }, TerritoryView>({
  id: 'territory',
  create: () => ({
    board: Array(SIZE * SIZE).fill(null), seen: [], passes: 0, moves: 0, captured: [0, 0], last: null, turn: 0, over: null,
  }),
  parse: ({ cell }) => (cell === null || isInt(cell, 0, SIZE * SIZE - 1) ? { cell } : null),
  check(state, { cell }, seat) {
    if (cell === null) return null;
    const result = claim(state.board, cell, seat);
    return result && !state.seen.includes(result.board.join()) ? null : 'ILLEGAL_MOVE';
  },
  play(state, { cell }, seat) {
    const result = cell === null ? null : claim(state.board, cell, seat)!;
    const board = result?.board ?? state.board;
    const captured = [...state.captured] as [number, number];
    captured[seat] += result?.captured ?? 0;
    const passes = cell === null ? state.passes + 1 : 0;
    const moves = state.moves + 1;
    const over = passes >= 2 || moves >= MOVE_LIMIT ? byScore(count(board).score) : null;
    return { board, seen: [...state.seen, state.board.join()], passes, moves, captured, last: cell, turn: other(seat), over };
  },
  view: ({ seen: _seen, ...state }) => ({ ...state, ...count(state.board) }),
});
