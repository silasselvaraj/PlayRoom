import { byScore, isInt, other, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const CELLS = 36;
export const SWAPS = 2;
export const HEISTS = 1;

export interface MemoryState extends TurnState {
  symbols: number[];
  owner: (Seat | null)[];
  /** First card of the current pair, visible to both. */
  open: number | null;
  /** The last mismatched pair, shown until the next flip. */
  shown: number[];
  score: [number, number];
  swaps: [number, number];
  heists: [number, number];
  note: { seat: Seat; what: 'match' | 'miss' | 'swap' | 'heist'; cells: number[] } | null;
}

export type MemoryAction = { type: 'flip'; cell: number } | { type: 'swap'; a: number; b: number } | { type: 'heist' };

export interface MemoryView {
  /** Only matched, open and just-shown cards have a symbol. */
  cards: (number | null)[];
  owner: (Seat | null)[];
  open: number | null;
  score: [number, number];
  swaps: [number, number];
  heists: [number, number];
  note: MemoryState['note'];
}

export const memoryHeist = turnGame<MemoryState, MemoryAction, MemoryView>({
  id: 'memory-heist',
  create: (random) => ({
    symbols: shuffle(Array.from({ length: CELLS }, (_, i) => i >> 1), random),
    owner: Array(CELLS).fill(null), open: null, shown: [], score: [0, 0],
    swaps: [SWAPS, SWAPS], heists: [HEISTS, HEISTS], note: null, turn: 0, over: null,
  }),
  parse(a) {
    if (a.type === 'heist') return { type: 'heist' };
    if (a.type === 'flip') return isInt(a.cell, 0, CELLS - 1) ? { type: 'flip', cell: a.cell } : null;
    return a.type === 'swap' && isInt(a.a, 0, CELLS - 1) && isInt(a.b, 0, CELLS - 1) ? { type: 'swap', a: a.a, b: a.b } : null;
  },
  check(state, action, seat) {
    const hidden = (cell: number) => state.owner[cell] === null;
    if (action.type === 'flip') return hidden(action.cell) && state.open !== action.cell ? null : 'ILLEGAL_MOVE';
    // Swaps and heists replace a whole turn, so not halfway through a pair.
    if (state.open !== null) return 'ILLEGAL_MOVE';
    if (action.type === 'heist') return state.heists[seat] && state.score[other(seat)] > 0 ? null : 'ILLEGAL_MOVE';
    return state.swaps[seat] && action.a !== action.b && hidden(action.a) && hidden(action.b) ? null : 'ILLEGAL_MOVE';
  },
  play(previous, action, seat) {
    const state = structuredClone(previous);
    state.shown = [];
    const enemy = other(seat);
    if (action.type === 'swap') {
      const { a, b } = action;
      [state.symbols[a], state.symbols[b]] = [state.symbols[b]!, state.symbols[a]!];
      state.swaps[seat] -= 1;
      state.note = { seat, what: 'swap', cells: [a, b] };
      state.turn = enemy;
    } else if (action.type === 'heist') {
      state.heists[seat] -= 1;
      state.score[enemy] -= 1;
      state.score[seat] += 1;
      // The stolen pair changes colour on the board too.
      const symbol = state.symbols[state.owner.indexOf(enemy)]!;
      const cells = state.symbols.flatMap((s, i) => (s === symbol ? [i] : []));
      for (const cell of cells) state.owner[cell] = seat;
      state.note = { seat, what: 'heist', cells };
      state.turn = enemy;
    } else if (state.open === null) {
      state.open = action.cell;
      state.note = null;
    } else {
      const cells = [state.open, action.cell];
      state.open = null;
      if (state.symbols[cells[0]!] === state.symbols[cells[1]!]) {
        for (const cell of cells) state.owner[cell] = seat;
        state.score[seat] += 1;
        state.note = { seat, what: 'match', cells };
      } else {
        state.shown = cells;
        state.note = { seat, what: 'miss', cells };
        state.turn = enemy;
      }
    }
    if (state.owner.every((o) => o !== null)) state.over = byScore(state.score);
    return state;
  },
  view: (state) => ({
    cards: state.symbols.map((symbol, i) =>
      state.over || state.owner[i] !== null || state.open === i || state.shown.includes(i) ? symbol : null,
    ),
    owner: state.owner,
    open: state.open,
    score: state.score,
    swaps: state.swaps,
    heists: state.heists,
    note: state.note,
  }),
});
