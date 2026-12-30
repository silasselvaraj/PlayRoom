// The dice game of Pig: roll to build a turn total, hold to keep it, a one loses it.
import { other, randInt, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export interface PigState extends TurnState {
  target: number;
  scores: [number, number];
  pot: number;
  last: { seat: Seat; die: number | null; banked: number } | null;
}

export const pig = turnGame<PigState, { type: 'roll' | 'hold' }, PigState>({
  id: 'pig',
  create: (_random, options) => ({
    target: options.target === 50 ? 50 : 100, scores: [0, 0], pot: 0, last: null, turn: 0, over: null,
  }),
  parse: ({ type }) => (type === 'roll' || type === 'hold' ? { type } : null),
  check: (state, { type }) => (type === 'hold' && state.pot === 0 ? 'ILLEGAL_MOVE' : null),
  play(state, { type }, seat, random) {
    if (type === 'hold') {
      const scores = [...state.scores] as PigState['scores'];
      scores[seat] += state.pot;
      const over = scores[seat] >= state.target ? { winner: seat } : null;
      return { ...state, scores, pot: 0, turn: other(seat), over, last: { seat, die: null, banked: state.pot } };
    }
    const die = 1 + randInt(random, 6);
    const last = { seat, die, banked: 0 };
    return die === 1 ? { ...state, pot: 0, turn: other(seat), last } : { ...state, pot: state.pot + die, last };
  },
  view: (state) => state,
});
