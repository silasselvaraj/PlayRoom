// Co-operative: both hold secret numbers and must play them all in rising
// order, each deciding alone when to lay their lowest.
import { isInt, obj, other, shuffle } from './kit.ts';
import type { GameEngine, GameResult, Random } from './types.ts';

export const LEVELS = 5;
export const LIVES = 3;

export interface CountState {
  level: number;
  lives: number;
  /** Lowest first. */
  hands: [number[], number[]];
  pile: number[];
  /** Cards thrown away by the last mistake. */
  missed: number[];
  /** Hands for the later levels, dealt at the start. */
  deals: [number[], number[]][];
  over: GameResult | null;
}

export interface CountView {
  level: number;
  lives: number;
  hand: number[];
  partnerCards: number;
  top: number | null;
  played: number;
  missed: number[];
  over: boolean;
  cleared: boolean;
}

const deal = (random: Random, n: number): [number[], number[]] => {
  const deck = shuffle(Array.from({ length: 100 }, (_, i) => i + 1), random);
  const sorted = (from: number) => deck.slice(from, from + n).sort((a, b) => a - b);
  return [sorted(0), sorted(n)];
};

export const silentCount: GameEngine<CountState, { card: number }, CountView> = {
  id: 'silent-count',
  simultaneous: true,
  createState(random) {
    const [first, ...deals] = Array.from({ length: LEVELS }, (_, i) => deal(random, i + 1));
    return { level: 1, lives: LIVES, hands: first!, pile: [], missed: [], deals, over: null };
  },
  parseAction(input) {
    const { card } = obj(input);
    return isInt(card, 1, 100) ? { card } : null;
  },
  validate(state, { card }, seat) {
    if (state.over) return 'MATCH_OVER';
    return state.hands[seat][0] === card ? null : 'ILLEGAL_MOVE';
  },
  apply(previous, { card }, seat) {
    const state = structuredClone(previous);
    state.hands[seat].shift();
    // Anything lower still in the partner's hand was missed.
    const partner = other(seat);
    state.missed = state.hands[partner].filter((c) => c < card);
    state.hands[partner] = state.hands[partner].filter((c) => c > card);
    state.pile.push(...state.missed, card);
    if (state.missed.length) state.lives -= 1;
    if (state.lives <= 0) state.over = { winner: null };
    else if (!state.hands[0].length && !state.hands[1].length) {
      if (state.level === LEVELS) state.over = { winner: null };
      else {
        state.level += 1;
        state.hands = state.deals.shift()!;
        state.pile = [];
      }
    }
    return state;
  },
  turn: () => null,
  result: (state) => state.over,
  view: (state, seat) => ({
    level: state.level,
    lives: state.lives,
    hand: state.hands[seat],
    partnerCards: state.hands[other(seat)].length,
    top: state.pile[state.pile.length - 1] ?? null,
    played: state.pile.length,
    missed: state.missed,
    over: state.over !== null,
    cleared: state.over !== null && state.lives > 0,
  }),
};
