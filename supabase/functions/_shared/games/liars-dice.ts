// Hidden dice and rising bids on how many of a face are on the table. Call the
// bid a lie, and whoever was wrong loses a die.
import { isInt, other, randInt, turnGame, type TurnState } from './kit.ts';
import type { Random, Seat } from './types.ts';

export const DICE = 5;

export interface Bid {
  count: number;
  face: number;
}

export interface LiarState extends TurnState {
  dice: [number[], number[]];
  bid: (Bid & { by: Seat }) | null;
  last: { dice: [number[], number[]]; bid: Bid; found: number; loser: Seat } | null;
}

export type LiarAction = ({ type: 'bid' } & Bid) | { type: 'call' };

export interface LiarView {
  dice: number[];
  opponentDice: number;
  bid: LiarState['bid'];
  last: LiarState['last'];
}

const roll = (random: Random, n: number) => Array.from({ length: n }, () => 1 + randInt(random, 6)).sort((a, b) => a - b);

/** A bid must raise the count, or keep it and raise the face. */
export const higher = (next: Bid, than: Bid | null) =>
  !than || next.count > than.count || (next.count === than.count && next.face > than.face);

export const liarsDice = turnGame<LiarState, LiarAction, LiarView>({
  id: 'liars-dice',
  create: (random) => ({ dice: [roll(random, DICE), roll(random, DICE)], bid: null, last: null, turn: 0, over: null }),
  parse(a) {
    if (a.type === 'call') return { type: 'call' };
    return a.type === 'bid' && isInt(a.count, 1, DICE * 2) && isInt(a.face, 1, 6) ? { type: 'bid', count: a.count, face: a.face } : null;
  },
  check(state, action) {
    if (action.type === 'call') return state.bid ? null : 'ILLEGAL_MOVE';
    const total = state.dice[0].length + state.dice[1].length;
    return action.count <= total && higher(action, state.bid) ? null : 'ILLEGAL_MOVE';
  },
  play(state, action, seat, random) {
    if (action.type === 'bid') {
      return { ...state, bid: { count: action.count, face: action.face, by: seat }, turn: other(seat) };
    }
    const bid = state.bid!;
    const found = [...state.dice[0], ...state.dice[1]].filter((d) => d === bid.face).length;
    const loser = found >= bid.count ? seat : bid.by;
    const counts = [state.dice[0].length, state.dice[1].length];
    counts[loser]! -= 1;
    const last = { dice: state.dice, bid: { count: bid.count, face: bid.face }, found, loser };
    const over = counts[loser] === 0 ? { winner: other(loser) } : null;
    return { dice: [roll(random, counts[0]!), roll(random, counts[1]!)], bid: null, last, turn: loser, over };
  },
  view: (state, seat) => ({
    dice: state.dice[seat],
    opponentDice: state.dice[other(seat)].length,
    bid: state.bid,
    last: state.last,
  }),
});
