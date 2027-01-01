// Draw and discard to build sets and runs; knock with ten or less unmatched.
// First to 50 points. Card = suit * 13 + rank (ace is 0 and always low).
import { byScore, isInt, other, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Random, Seat } from './types.ts';

export const HAND = 10;
export const TARGET = 50;
const HAND_LIMIT = 12;
const GIN_BONUS = 25;

const rank = (card: number) => card % 13;
const suit = (card: number) => Math.floor(card / 13);
export const points = (card: number) => Math.min(rank(card) + 1, 10);
const sum = (cards: number[]) => cards.reduce((a, c) => a + points(c), 0);

/** Every set of 3 or 4 and every run of 3 or more within the cards. */
export function allMelds(cards: number[]): number[][] {
  const melds: number[][] = [];
  for (let r = 0; r < 13; r += 1) {
    const same = cards.filter((c) => rank(c) === r);
    if (same.length >= 3) melds.push(same);
    if (same.length === 4) for (const skip of same) melds.push(same.filter((c) => c !== skip));
  }
  for (let s = 0; s < 4; s += 1) {
    const ranks = new Set(cards.filter((c) => suit(c) === s).map(rank));
    for (let start = 0; start < 13; start += 1) {
      for (let end = start; ranks.has(end) && end < 13; end += 1) {
        if (end - start >= 2) melds.push(Array.from({ length: end - start + 1 }, (_, i) => s * 13 + start + i));
      }
    }
  }
  return melds;
}

/** The arrangement leaving the fewest unmatched points. */
export function arrange(cards: number[]): { melds: number[][]; loose: number[] } {
  const options = allMelds(cards);
  let best = { melds: [] as number[][], loose: cards };
  const search = (from: number, used: number[][], left: number[]) => {
    if (sum(left) < sum(best.loose)) best = { melds: used, loose: left };
    for (let i = from; i < options.length; i += 1) {
      const meld = options[i]!;
      if (meld.every((c) => left.includes(c))) search(i + 1, [...used, meld], left.filter((c) => !meld.includes(c)));
    }
  };
  search(0, [], cards);
  return best;
}

const isMeld = (cards: number[]) => allMelds(cards).some((m) => m.length === cards.length);

/** The defender may add loose cards to the knocker's melds. */
function layOff(loose: number[], melds: number[][]) {
  const grown = melds.map((m) => [...m]);
  let left = [...loose];
  for (let moved = true; moved; ) {
    moved = false;
    for (const card of left) {
      const meld = grown.find((m) => isMeld([...m, card]));
      if (meld) {
        meld.push(card);
        left = left.filter((c) => c !== card);
        moved = true;
        break;
      }
    }
  }
  return left;
}

export interface RummyState extends TurnState {
  stock: number[];
  /** The last card is on top. */
  discard: number[];
  hands: [number[], number[]];
  phase: 'draw' | 'discard';
  /** A card just taken from the pile may not go straight back. */
  taken: number | null;
  score: [number, number];
  round: number;
  last: { hands: [number[], number[]]; knocker: Seat | null; winner: Seat | null; points: number } | null;
}

export type RummyAction = { type: 'draw'; from: 'stock' | 'pile' } | { type: 'discard'; card: number; knock: boolean };

export interface RummyView {
  hand: number[];
  melds: number[][];
  deadwood: number;
  opponentCards: number;
  stock: number;
  top: number | null;
  phase: 'draw' | 'discard';
  score: [number, number];
  round: number;
  last: RummyState['last'];
  /** Cards that may be thrown, and those that also allow a knock. */
  discards: number[];
  knocks: number[];
}

function deal(random: Random) {
  const deck = shuffle(Array.from({ length: 52 }, (_, i) => i), random);
  const hands: [number[], number[]] = [deck.splice(0, HAND), deck.splice(0, HAND)];
  return { hands, discard: deck.splice(0, 1), stock: deck, phase: 'draw' as const, taken: null };
}

const canKnock = (hand: number[], card: number) => sum(arrange(hand.filter((c) => c !== card)).loose) <= 10;

function endHand(state: RummyState, knocker: Seat | null, random: Random): RummyState {
  let winner: Seat | null = null;
  let won = 0;
  if (knocker !== null) {
    const defender = other(knocker);
    const mine = arrange(state.hands[knocker]);
    const theirs = arrange(state.hands[defender]);
    const gin = mine.loose.length === 0;
    const a = sum(mine.loose);
    const b = sum(gin ? theirs.loose : layOff(theirs.loose, mine.melds));
    if (gin) [winner, won] = [knocker, b + GIN_BONUS];
    else if (a < b) [winner, won] = [knocker, b - a];
    else [winner, won] = [defender, a - b + GIN_BONUS];
  }
  const score = [...state.score] as RummyState['score'];
  if (winner !== null) score[winner] += won;
  const last = { hands: state.hands, knocker, winner, points: won };
  const done = score.some((s) => s >= TARGET) || state.round >= HAND_LIMIT;
  if (done) return { ...state, score, last, over: byScore(score) };
  const round = state.round + 1;
  // The deal alternates.
  return { ...state, ...deal(random), score, round, last, turn: ((round - 1) % 2) as Seat };
}

export const ginRummy = turnGame<RummyState, RummyAction, RummyView>({
  id: 'gin-rummy',
  create: (random) => ({ ...deal(random), score: [0, 0], round: 1, last: null, turn: 0, over: null }),
  parse(a) {
    if (a.type === 'draw') return a.from === 'stock' || a.from === 'pile' ? { type: 'draw', from: a.from } : null;
    return a.type === 'discard' && isInt(a.card, 0, 51) && typeof a.knock === 'boolean'
      ? { type: 'discard', card: a.card, knock: a.knock }
      : null;
  },
  check(state, action, seat) {
    if (action.type === 'draw') {
      if (state.phase !== 'draw') return 'ILLEGAL_MOVE';
      return action.from === 'pile' && !state.discard.length ? 'ILLEGAL_MOVE' : null;
    }
    const hand = state.hands[seat];
    if (state.phase !== 'discard' || !hand.includes(action.card) || action.card === state.taken) return 'ILLEGAL_MOVE';
    return action.knock && !canKnock(hand, action.card) ? 'ILLEGAL_MOVE' : null;
  },
  play(previous, action, seat, random) {
    const state = structuredClone(previous);
    if (action.type === 'draw') {
      const card = action.from === 'stock' ? state.stock.pop()! : state.discard.pop()!;
      state.hands[seat].push(card);
      state.taken = action.from === 'pile' ? card : null;
      state.phase = 'discard';
      return state;
    }
    state.hands[seat] = state.hands[seat].filter((c) => c !== action.card);
    state.discard.push(action.card);
    if (action.knock) return endHand(state, seat, random);
    // With two cards left in the stock, nobody scores.
    if (state.stock.length <= 2) return endHand(state, null, random);
    state.phase = 'draw';
    state.taken = null;
    state.turn = other(seat);
    return state;
  },
  view(state, seat) {
    const hand = state.hands[seat];
    const { melds, loose } = arrange(hand);
    const discarding = !state.over && state.turn === seat && state.phase === 'discard';
    const discards = discarding ? hand.filter((c) => c !== state.taken) : [];
    return {
      hand,
      melds,
      deadwood: sum(loose),
      opponentCards: state.hands[other(seat)].length,
      stock: state.stock.length,
      top: state.discard[state.discard.length - 1] ?? null,
      phase: state.phase,
      score: state.score,
      round: state.round,
      last: state.last,
      discards,
      knocks: discards.filter((c) => canKnock(hand, c)),
    };
  },
});
