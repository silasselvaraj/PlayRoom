import { isInt, obj, other, shuffle } from './kit.ts';
import type { GameEngine, GameResult, Random, Seat } from './types.ts';

/** Cards are 0-51: rank = card % 13 (10 is a jack), suit = floor(card / 13). */
export const isJack = (card: number | undefined) => card !== undefined && card % 13 === 10;
export const FLIP_LIMIT = 600;

export interface SlapState {
  stacks: [number[], number[]];
  pile: number[];
  turn: Seat;
  /** Changes with every flip or slap, so a late slap is not judged against a new card. */
  seq: number;
  flips: number;
  last: { seat: Seat; what: 'won' | 'false' } | null;
  over: GameResult | null;
}

export interface SlapView {
  counts: [number, number];
  pileSize: number;
  top: number | null;
  turn: Seat;
  seq: number;
  last: SlapState['last'];
}

export type SlapAction = { type: 'flip' | 'slap'; seq: number };

/** A player without cards cannot flip, so the other keeps going. */
const nextFlipper = (stacks: SlapState['stacks'], seat: Seat): Seat => (stacks[seat].length ? seat : other(seat));

function flip(state: SlapState, seat: Seat, random: Random): SlapState {
  const stacks = [...state.stacks] as SlapState['stacks'];
  let pile = [...state.pile, stacks[seat][0]!];
  stacks[seat] = stacks[seat].slice(1);
  const flips = state.flips + 1;
  let over: GameResult | null = null;
  if (flips >= FLIP_LIMIT) {
    const [a, b] = [stacks[0].length, stacks[1].length];
    over = { winner: a === b ? null : a > b ? 0 : 1 };
  } else if (!stacks[0].length && !stacks[1].length && !isJack(pile.at(-1))) {
    // Nobody can flip: deal the pile out again.
    const deck = shuffle(pile, random);
    stacks[0] = deck.filter((_, i) => i % 2 === 0);
    stacks[1] = deck.filter((_, i) => i % 2 === 1);
    pile = [];
  }
  return { stacks, pile, turn: nextFlipper(stacks, other(seat)), seq: state.seq + 1, flips, last: null, over };
}

function slap(state: SlapState, seat: Seat, random: Random): SlapState {
  const stacks = [...state.stacks] as SlapState['stacks'];
  const enemy = other(seat);
  if (isJack(state.pile.at(-1))) {
    stacks[seat] = [...stacks[seat], ...shuffle(state.pile, random)];
    // An opponent with nothing left had this jack as their last chance.
    const over = stacks[enemy].length === 0 ? { winner: seat } : null;
    return { ...state, stacks, pile: [], turn: nextFlipper(stacks, enemy), seq: state.seq + 1, last: { seat, what: 'won' }, over };
  }
  if (stacks[seat].length === 0) {
    return { ...state, seq: state.seq + 1, last: { seat, what: 'false' }, over: { winner: enemy } };
  }
  stacks[enemy] = [...stacks[enemy], stacks[seat][0]!];
  stacks[seat] = stacks[seat].slice(1);
  return { ...state, stacks, turn: nextFlipper(stacks, state.turn), seq: state.seq + 1, last: { seat, what: 'false' } };
}

export const slapjack: GameEngine<SlapState, SlapAction, SlapView> = {
  id: 'slapjack',
  simultaneous: true,
  createState(random) {
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => i), random);
    return { stacks: [deck.slice(0, 26), deck.slice(26)], pile: [], turn: 0, seq: 0, flips: 0, last: null, over: null };
  },
  parseAction(input) {
    const { type, seq } = obj(input);
    return (type === 'flip' || type === 'slap') && isInt(seq, 0, 100_000) ? { type, seq } : null;
  },
  validate(state, action, seat) {
    if (state.over) return 'MATCH_OVER';
    if (action.seq !== state.seq) return 'STALE_VERSION';
    if (action.type === 'slap') return state.pile.length ? null : 'ILLEGAL_MOVE';
    if (state.turn !== seat) return 'NOT_YOUR_TURN';
    // A jack stays on top until someone slaps it.
    return isJack(state.pile.at(-1)) || !state.stacks[seat].length ? 'ILLEGAL_MOVE' : null;
  },
  apply: (state, action, seat, random) => (action.type === 'flip' ? flip : slap)(state, seat, random),
  turn: () => null,
  result: (state) => state.over,
  view: (state) => ({
    counts: [state.stacks[0].length, state.stacks[1].length],
    pileSize: state.pile.length,
    top: state.pile.at(-1) ?? null,
    turn: state.turn,
    seq: state.seq,
    last: state.last,
  }),
};
