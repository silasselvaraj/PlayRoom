// Gather goods from an open market and sell them before the best prices go.
import { byScore, isInt, other, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const GOODS = ['Saffron', 'Silk', 'Pearls', 'Tea', 'Copper'] as const;
export const STALL = 5;
export const HAND_LIMIT = 7;
const SUPPLY = [6, 7, 7, 9, 11];
/** What each sale of that good pays, best first. */
const PRICES = [[9, 8, 7, 6, 5, 5], [8, 7, 6, 5, 4, 4, 3], [7, 6, 5, 5, 4, 3, 3], [5, 4, 3, 3, 2, 2, 1, 1, 1], [4, 3, 2, 2, 1, 1, 1, 1, 1, 1, 1]];
/** Extra for selling 3, 4 or 5 and more at once. */
export const bonus = (count: number) => (count >= 5 ? 9 : count === 4 ? 6 : count === 3 ? 3 : 0);

export interface BazaarState extends TurnState {
  deck: number[];
  market: number[];
  hands: [number[], number[]];
  prices: number[][];
  coins: [number, number];
  note: { seat: Seat; what: 'take' | 'sell'; good: number; count: number; paid: number } | null;
}

export type BazaarAction = { type: 'take'; index: number } | { type: 'sell'; good: number; count: number };

export interface BazaarView {
  deck: number;
  market: number[];
  hand: number[];
  opponentCards: number;
  prices: number[][];
  coins: [number, number];
  note: BazaarState['note'];
}

const held = (hand: number[], good: number) => hand.filter((g) => g === good).length;

export const bazaar = turnGame<BazaarState, BazaarAction, BazaarView>({
  id: 'bazaar',
  create(random) {
    const deck = shuffle(SUPPLY.flatMap((n, good) => Array<number>(n).fill(good)), random);
    return {
      market: deck.splice(0, STALL), hands: [deck.splice(0, 4), deck.splice(0, 4)], deck,
      prices: PRICES.map((p) => [...p]), coins: [0, 0], note: null, turn: 0, over: null,
    };
  },
  parse(a) {
    if (a.type === 'take') return isInt(a.index, 0, STALL - 1) ? { type: 'take', index: a.index } : null;
    return a.type === 'sell' && isInt(a.good, 0, GOODS.length - 1) && isInt(a.count, 1, HAND_LIMIT)
      ? { type: 'sell', good: a.good, count: a.count }
      : null;
  },
  check(state, action, seat) {
    if (action.type === 'take') return action.index < state.market.length && state.hands[seat].length < HAND_LIMIT ? null : 'ILLEGAL_MOVE';
    return held(state.hands[seat], action.good) >= action.count ? null : 'ILLEGAL_MOVE';
  },
  play(previous, action, seat) {
    const state = structuredClone(previous);
    if (action.type === 'take') {
      const [good] = state.market.splice(action.index, 1);
      state.hands[seat].push(good!);
      const refill = state.deck.pop();
      if (refill !== undefined) state.market.splice(action.index, 0, refill);
      state.note = { seat, what: 'take', good: good!, count: 1, paid: 0 };
    } else {
      const { good, count } = action;
      for (let i = 0; i < count; i += 1) state.hands[seat].splice(state.hands[seat].indexOf(good), 1);
      // Once a price list runs out, that good is worth one coin.
      let paid = bonus(count);
      for (let i = 0; i < count; i += 1) paid += state.prices[good]!.shift() ?? 1;
      state.coins[seat] += paid;
      state.note = { seat, what: 'sell', good, count, paid };
    }
    state.turn = other(seat);
    const soldOut = state.prices.filter((p) => !p.length).length >= 3;
    // The market closes once it cannot be refilled.
    if (soldOut || (!state.deck.length && state.market.length < 3)) state.over = byScore(state.coins);
    return state;
  },
  view: (state, seat) => ({
    deck: state.deck.length,
    market: state.market,
    hand: state.hands[seat],
    opponentCards: state.hands[other(seat)].length,
    prices: state.prices,
    coins: state.coins,
    note: state.note,
  }),
});
