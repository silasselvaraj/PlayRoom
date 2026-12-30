// Normal play: whoever takes the last object wins.
import { isInt, other, turnGame, type TurnState } from './kit.ts';

export const SETUPS: Record<string, number[]> = {
  classic: [3, 5, 7],
  small: [1, 3, 5],
  large: [3, 5, 7, 9],
};

export interface NimState extends TurnState {
  piles: number[];
  /** Most that may be taken at once; 0 means any number. */
  limit: number;
  last: { pile: number; count: number } | null;
}

export const nim = turnGame<NimState, { pile: number; count: number }, NimState>({
  id: 'nim',
  create(_random, options) {
    const setup = String(options.setup);
    const piles = Object.hasOwn(SETUPS, setup) ? SETUPS[setup]! : SETUPS.classic!;
    return { piles: [...piles], limit: options.limit === 3 ? 3 : 0, turn: 0, over: null, last: null };
  },
  parse: ({ pile, count }) => (isInt(pile, 0, 3) && isInt(count, 1, 9) ? { pile, count } : null),
  check(state, { pile, count }) {
    if (count > (state.piles[pile] ?? 0)) return 'ILLEGAL_MOVE';
    return state.limit && count > state.limit ? 'ILLEGAL_MOVE' : null;
  },
  play(state, { pile, count }, seat) {
    const piles = state.piles.with(pile, state.piles[pile]! - count);
    const over = piles.every((p) => p === 0) ? { winner: seat } : null;
    return { ...state, piles, turn: other(seat), over, last: { pile, count } };
  },
  view: (state) => state,
});
