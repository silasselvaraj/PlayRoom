// Place or slide on a 6x6 torus; straight runs of three or more score and clear.
import { byScore, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const SIZE = 6;
export const TARGET = 5;
export const MOVE_LIMIT = 150;

export interface Slide {
  axis: 'row' | 'column';
  index: number;
  dir: 1 | -1;
}

export interface ShiftState extends TurnState {
  board: (Seat | null)[];
  score: [number, number];
  /** The previous slide, which may not be undone at once. */
  slid: Slide | null;
  cleared: number[];
  moves: number;
}

export type ShiftAction = { cell: number } | { slide: Slide };

export function slide(board: ShiftState['board'], { axis, index, dir }: Slide) {
  const cell = (k: number) => (axis === 'row' ? index * SIZE + k : k * SIZE + index);
  const next = [...board];
  for (let k = 0; k < SIZE; k += 1) next[cell((k + dir + SIZE) % SIZE)] = board[cell(k)]!;
  return next;
}

/** All runs are found before any piece is removed. Runs do not wrap around. */
export function matches(board: ShiftState['board']) {
  const score: [number, number] = [0, 0];
  const cells = new Set<number>();
  for (const step of [1, SIZE]) {
    for (let line = 0; line < SIZE; line += 1) {
      const start = step === 1 ? line * SIZE : line;
      for (let k = 0; k < SIZE; ) {
        const owner = board[start + k * step]!;
        let end = k + 1;
        while (end < SIZE && board[start + end * step] === owner) end += 1;
        if (owner !== null && end - k >= 3) {
          score[owner] += end - k - 2;
          for (let j = k; j < end; j += 1) cells.add(start + j * step);
        }
        k = end;
      }
    }
  }
  return { score, cells: [...cells] };
}

export const shift = turnGame<ShiftState, ShiftAction, ShiftState>({
  id: 'shift',
  create: () => ({ board: Array(SIZE * SIZE).fill(null), score: [0, 0], slid: null, cleared: [], moves: 0, turn: 0, over: null }),
  parse(a) {
    if (isInt(a.cell, 0, SIZE * SIZE - 1)) return { cell: a.cell };
    const s = a.slide as Partial<Slide> | undefined;
    return s && (s.axis === 'row' || s.axis === 'column') && isInt(s.index, 0, SIZE - 1) && (s.dir === 1 || s.dir === -1)
      ? { slide: { axis: s.axis, index: s.index, dir: s.dir } }
      : null;
  },
  check(state, a) {
    if ('cell' in a) return state.board[a.cell] === null ? null : 'ILLEGAL_MOVE';
    const { axis, index, dir } = a.slide;
    if (state.slid && state.slid.axis === axis && state.slid.index === index && state.slid.dir === -dir) return 'ILLEGAL_MOVE';
    // Sliding an unchanged line would waste a turn without moving anything.
    return slide(state.board, a.slide).join() === state.board.join() ? 'ILLEGAL_MOVE' : null;
  },
  play(state, a, seat) {
    const moved = 'cell' in a ? state.board.with(a.cell, seat) : slide(state.board, a.slide);
    const found = matches(moved);
    const board = moved.map((v, i) => (found.cells.includes(i) ? null : v));
    const score: [number, number] = [state.score[0] + found.score[0], state.score[1] + found.score[1]];
    const moves = state.moves + 1;
    // A tie at or above the target plays on until someone leads.
    const reached = Math.max(...score) >= TARGET && score[0] !== score[1];
    return {
      board, score, moves, cleared: found.cells, slid: 'slide' in a ? a.slide : null,
      turn: other(seat), over: reached || moves >= MOVE_LIMIT ? byScore(score) : null,
    };
  },
  view: (state) => state,
});
