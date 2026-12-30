// Three hidden boats each on a 6×6 sea. A turn is either a beam, which counts
// the boats in one row or column, or a guess at one square.
import { isInt, obj, other } from './kit.ts';
import type { GameEngine, GameResult, Seat } from './types.ts';

export const SIZE = 6;
export const BOATS = 3;

export type Axis = 'row' | 'column';

export interface LighthouseState {
  /** Null until that seat has hidden its boats. */
  boats: [number[] | null, number[] | null];
  beams: [{ axis: Axis; index: number }[], { axis: Axis; index: number }[]];
  guesses: [number[], number[]];
  turn: Seat;
  over: GameResult | null;
}

export type LighthouseAction =
  | { type: 'hide'; cells: number[] }
  | { type: 'beam'; axis: Axis; index: number }
  | { type: 'guess'; cell: number };

export interface Beam {
  axis: Axis;
  index: number;
  count: number;
}

export interface LighthouseView {
  phase: 'hiding' | 'seeking';
  myBoats: number[] | null;
  opponentReady: boolean;
  myBeams: Beam[];
  theirBeams: Beam[];
  myGuesses: { cell: number; hit: boolean }[];
  theirGuesses: { cell: number; hit: boolean }[];
  /** Empty until the game is over. */
  enemyBoats: number[];
}

export const inLine = (cell: number, axis: Axis, index: number) =>
  (axis === 'row' ? Math.floor(cell / SIZE) : cell % SIZE) === index;

export const lighthouse: GameEngine<LighthouseState, LighthouseAction, LighthouseView> = {
  id: 'lighthouse',
  // Both hide at once.
  simultaneous: true,
  createState: () => ({ boats: [null, null], beams: [[], []], guesses: [[], []], turn: 0, over: null }),
  parseAction(input) {
    const a = obj(input);
    if (a.type === 'guess') return isInt(a.cell, 0, SIZE * SIZE - 1) ? { type: 'guess', cell: a.cell } : null;
    if (a.type === 'beam') {
      const axis = a.axis;
      return (axis === 'row' || axis === 'column') && isInt(a.index, 0, SIZE - 1) ? { type: 'beam', axis, index: a.index } : null;
    }
    if (a.type !== 'hide' || !Array.isArray(a.cells) || a.cells.length !== BOATS) return null;
    return a.cells.every((c) => isInt(c, 0, SIZE * SIZE - 1)) ? { type: 'hide', cells: [...(a.cells as number[])] } : null;
  },
  validate(state, action, seat) {
    if (state.over) return 'MATCH_OVER';
    const hiding = !state.boats[0] || !state.boats[1];
    if (action.type === 'hide') {
      return state.boats[seat] || new Set(action.cells).size !== BOATS ? 'ILLEGAL_MOVE' : null;
    }
    if (hiding) return 'ILLEGAL_MOVE';
    if (state.turn !== seat) return 'NOT_YOUR_TURN';
    const used =
      action.type === 'guess'
        ? state.guesses[seat].includes(action.cell)
        : state.beams[seat].some((b) => b.axis === action.axis && b.index === action.index);
    return used ? 'ILLEGAL_MOVE' : null;
  },
  apply(state, action, seat) {
    const next = structuredClone(state);
    if (action.type === 'hide') {
      next.boats[seat] = action.cells;
      return next;
    }
    next.turn = other(seat);
    if (action.type === 'beam') {
      next.beams[seat].push({ axis: action.axis, index: action.index });
      return next;
    }
    next.guesses[seat].push(action.cell);
    const boats = next.boats[other(seat)]!;
    if (boats.every((boat) => next.guesses[seat].includes(boat))) next.over = { winner: seat };
    return next;
  },
  turn: (state) => (state.over || !state.boats[0] || !state.boats[1] ? null : state.turn),
  result: (state) => state.over,
  view(state, seat) {
    const enemy = other(seat);
    const beams = (by: Seat): Beam[] =>
      state.beams[by].map((b) => ({
        ...b,
        count: (state.boats[other(by)] ?? []).filter((cell) => inLine(cell, b.axis, b.index)).length,
      }));
    const guesses = (by: Seat) =>
      state.guesses[by].map((cell) => ({ cell, hit: (state.boats[other(by)] ?? []).includes(cell) }));
    return {
      phase: state.boats[0] && state.boats[1] ? 'seeking' : 'hiding',
      myBoats: state.boats[seat],
      opponentReady: state.boats[enemy] !== null,
      myBeams: beams(seat),
      theirBeams: beams(enemy),
      myGuesses: guesses(seat),
      theirGuesses: guesses(enemy),
      enemyBoats: state.over ? (state.boats[enemy] ?? []) : [],
    };
  },
  isPublic: (action) => action.type !== 'hide',
};
