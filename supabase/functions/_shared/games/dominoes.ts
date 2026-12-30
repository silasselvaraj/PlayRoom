// One hand of double-six draw dominoes. Empty your hand, or hold the fewest
// pips when neither player can move.
import { byScore, isInt, other, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const HAND = 7;
export const TILES: [number, number][] = Array.from({ length: 7 }, (_, a) =>
  Array.from({ length: 7 - a }, (_, i): [number, number] => [a, a + i]),
).flat();

export type End = 'left' | 'right';

export interface DominoState extends TurnState {
  hands: [number[], number[]];
  boneyard: number[];
  /** Tile faces from left to right, each already turned to fit. */
  chain: [number, number][];
  passes: number;
  note: { seat: Seat; what: 'play' | 'draw' | 'pass' } | null;
}

export type DominoAction = { type: 'play'; tile: number; end: End } | { type: 'draw' } | { type: 'pass' };

export interface DominoView {
  hand: number[];
  opponentTiles: number;
  /** Revealed only once the hand is over. */
  opponentHand: number[] | null;
  boneyard: number;
  chain: [number, number][];
  note: DominoState['note'];
  legal: DominoAction[];
}

const fits = (chain: [number, number][], tile: number, end: End) => {
  if (!chain.length) return true;
  const open = end === 'left' ? chain[0]![0] : chain[chain.length - 1]![1];
  return TILES[tile]!.includes(open);
};

export function dominoMoves(state: DominoState, seat: Seat): DominoAction[] {
  const plays: DominoAction[] = state.hands[seat].flatMap((tile) =>
    (state.chain.length ? (['left', 'right'] as const) : (['right'] as const))
      .filter((end) => fits(state.chain, tile, end))
      .map((end) => ({ type: 'play' as const, tile, end })),
  );
  if (plays.length) return plays;
  return state.boneyard.length ? [{ type: 'draw' }] : [{ type: 'pass' }];
}

const pips = (hand: number[]) => hand.reduce((sum, t) => sum + TILES[t]![0] + TILES[t]![1], 0);

export const dominoes = turnGame<DominoState, DominoAction, DominoView>({
  id: 'dominoes',
  create(random) {
    const deck = shuffle(TILES.map((_, i) => i), random);
    return {
      hands: [deck.slice(0, HAND), deck.slice(HAND, HAND * 2)], boneyard: deck.slice(HAND * 2),
      chain: [], passes: 0, note: null, turn: 0, over: null,
    };
  },
  parse(a) {
    if (a.type === 'draw' || a.type === 'pass') return { type: a.type };
    if (a.type !== 'play' || !isInt(a.tile, 0, TILES.length - 1)) return null;
    return a.end === 'left' || a.end === 'right' ? { type: 'play', tile: a.tile, end: a.end } : null;
  },
  check(state, action, seat) {
    const legal = dominoMoves(state, seat).some(
      (m) => m.type === action.type && (m.type !== 'play' || (action.type === 'play' && m.tile === action.tile && m.end === action.end)),
    );
    // The first tile may name either end.
    const opening = action.type === 'play' && !state.chain.length && state.hands[seat].includes(action.tile);
    return legal || opening ? null : 'ILLEGAL_MOVE';
  },
  play(previous, action, seat) {
    const state = structuredClone(previous);
    state.note = { seat, what: action.type };
    if (action.type === 'draw') {
      state.hands[seat].push(state.boneyard.pop()!);
      state.passes = 0;
      return state;
    }
    state.turn = other(seat);
    if (action.type === 'pass') {
      state.passes += 1;
      // Both blocked: the lighter hand wins.
      if (state.passes >= 2) state.over = byScore([-pips(state.hands[0]), -pips(state.hands[1])]);
      return state;
    }
    state.passes = 0;
    state.hands[seat] = state.hands[seat].filter((t) => t !== action.tile);
    const [a, b] = TILES[action.tile]!;
    if (!state.chain.length) state.chain.push([a, b]);
    else if (action.end === 'left') state.chain.unshift(b === state.chain[0]![0] ? [a, b] : [b, a]);
    else state.chain.push(a === state.chain[state.chain.length - 1]![1] ? [a, b] : [b, a]);
    if (!state.hands[seat].length) state.over = { winner: seat };
    return state;
  },
  view: (state, seat) => ({
    hand: state.hands[seat],
    opponentTiles: state.hands[other(seat)].length,
    opponentHand: state.over ? state.hands[other(seat)] : null,
    boneyard: state.boneyard.length,
    chain: state.chain,
    note: state.note,
    legal: !state.over && state.turn === seat ? dominoMoves(state, seat) : [],
  }),
});
