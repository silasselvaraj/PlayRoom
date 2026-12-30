// Match the suit or rank; eights are wild. Card = suit * 13 + rank (ace is 0).
import { byScore, isInt, other, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Random, Seat } from './types.ts';

export const HAND = 7;
export const EIGHT = 7;
export const suitOf = (card: number) => Math.floor(card / 13);
export const rankOf = (card: number) => card % 13;

export interface EightsState extends TurnState {
  hands: [number[], number[]];
  deck: number[];
  /** The last card is on top. */
  discard: number[];
  /** Suit to follow: the top card's, or the one named with an eight. */
  suit: number;
  passes: number;
  note: { seat: Seat; what: 'play' | 'draw' | 'pass' } | null;
}

export type EightsAction = { type: 'play'; card: number; suit?: number } | { type: 'draw' } | { type: 'pass' };

export interface EightsView {
  hand: number[];
  opponentCards: number;
  deck: number;
  top: number;
  suit: number;
  note: EightsState['note'];
  playable: number[];
  canDraw: boolean;
  canPass: boolean;
}

export function playableCards(state: Pick<EightsState, 'hands' | 'discard' | 'suit'>, seat: Seat) {
  const top = state.discard[state.discard.length - 1]!;
  return state.hands[seat].filter(
    (card) => rankOf(card) === EIGHT || suitOf(card) === state.suit || rankOf(card) === rankOf(top),
  );
}

// The pile under the top card can be reshuffled into the deck.
const drawable = (state: EightsState) => state.deck.length > 0 || state.discard.length > 1;

export const crazyEights = turnGame<EightsState, EightsAction, EightsView>({
  id: 'crazy-eights',
  create(random: Random) {
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => i), random);
    const hands: [number[], number[]] = [deck.splice(0, HAND), deck.splice(0, HAND)];
    // Do not open on a wild card.
    const [first] = deck.splice(deck.findIndex((card) => rankOf(card) !== EIGHT), 1);
    return { hands, deck, discard: [first!], suit: suitOf(first!), passes: 0, note: null, turn: 0, over: null };
  },
  parse(a) {
    if (a.type === 'draw' || a.type === 'pass') return { type: a.type };
    if (a.type !== 'play' || !isInt(a.card, 0, 51)) return null;
    if (a.suit === undefined) return { type: 'play', card: a.card };
    return isInt(a.suit, 0, 3) ? { type: 'play', card: a.card, suit: a.suit } : null;
  },
  check(state, action, seat) {
    const options = playableCards(state, seat);
    if (action.type === 'play') {
      const wildNamed = rankOf(action.card) !== EIGHT || action.suit !== undefined;
      return options.includes(action.card) && wildNamed ? null : 'ILLEGAL_MOVE';
    }
    if (options.length) return 'ILLEGAL_MOVE';
    return (action.type === 'draw') === drawable(state) ? null : 'ILLEGAL_MOVE';
  },
  play(previous, action, seat, random) {
    const state = structuredClone(previous);
    state.note = { seat, what: action.type };
    if (action.type === 'draw') {
      if (!state.deck.length) state.deck = shuffle(state.discard.splice(0, state.discard.length - 1), random);
      state.hands[seat].push(state.deck.pop()!);
      state.passes = 0;
      return state;
    }
    state.turn = other(seat);
    if (action.type === 'pass') {
      state.passes += 1;
      // Neither can move: the smaller hand wins.
      if (state.passes >= 2) state.over = byScore([-state.hands[0].length, -state.hands[1].length]);
      return state;
    }
    state.passes = 0;
    state.hands[seat] = state.hands[seat].filter((c) => c !== action.card);
    state.discard.push(action.card);
    state.suit = rankOf(action.card) === EIGHT ? action.suit! : suitOf(action.card);
    if (!state.hands[seat].length) state.over = { winner: seat };
    return state;
  },
  view(state, seat) {
    const mine = !state.over && state.turn === seat;
    const playable = mine ? playableCards(state, seat) : [];
    const stuck = mine && !playable.length;
    return {
      hand: state.hands[seat],
      opponentCards: state.hands[other(seat)].length,
      deck: state.deck.length,
      top: state.discard[state.discard.length - 1]!,
      suit: state.suit,
      note: state.note,
      playable,
      canDraw: stuck && drawable(state),
      canPass: stuck && !drawable(state),
    };
  },
});
