// A 5×5 duel where cards decide how pieces move. A used card is swapped with
// the spare. Take the enemy captain, or walk yours onto their home square.
import { inside, isInt, other, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const SIZE = 5;
const TURN_LIMIT = 150;

/** Steps as [forward, right] from the mover's side. */
export const CARDS: { name: string; steps: [number, number][] }[] = [
  { name: 'Stride', steps: [[2, 0], [-1, 0]] },
  { name: 'Pounce', steps: [[1, -1], [1, 1], [-1, 0]] },
  { name: 'Scuttle', steps: [[0, -2], [0, 2], [1, 0]] },
  { name: 'Glide', steps: [[1, 1], [0, -1], [-1, -1]] },
  { name: 'Charge', steps: [[1, 0], [1, -1], [-1, 1]] },
  { name: 'Weave', steps: [[1, -2], [1, 2], [-1, 0]] },
  { name: 'Vault', steps: [[2, -1], [2, 1], [-1, 0]] },
  { name: 'Hook', steps: [[1, 0], [0, 1], [-1, -1]] },
  { name: 'Sidle', steps: [[0, -1], [0, 1], [1, 1]] },
  { name: 'Drift', steps: [[1, -1], [0, 2], [-1, 1]] },
];

export interface Piece {
  seat: Seat;
  captain: boolean;
}

export interface MoveState extends TurnState {
  board: (Piece | null)[];
  hands: [number[], number[]];
  spare: number;
  moves: number;
  last: { from: number; to: number; card: number } | null;
}

export type MoveAction = { card: number; from?: number; to?: number };

export interface MoveView extends MoveState {
  /** With no move open, the only choice is which card to give up. */
  legal: MoveAction[];
}

export const homeOf = (seat: Seat) => (seat === 0 ? SIZE * (SIZE - 1) + 2 : 2);

export function cardMoves(state: Pick<MoveState, 'board' | 'hands'>, seat: Seat): MoveAction[] {
  // Seat 0 moves up the board, seat 1 down it.
  const facing = seat === 0 ? 1 : -1;
  const moves: MoveAction[] = state.hands[seat].flatMap((card) =>
    state.board.flatMap((piece, from) =>
      piece?.seat !== seat
        ? []
        : CARDS[card]!.steps.flatMap(([forward, right]) => {
            const r = Math.floor(from / SIZE) - forward * facing;
            const c = (from % SIZE) + right * facing;
            const to = r * SIZE + c;
            return inside(r, c, SIZE, SIZE) && state.board[to]?.seat !== seat ? [{ card, from, to }] : [];
          }),
    ),
  );
  return moves.length ? moves : state.hands[seat].map((card) => ({ card }));
}

export const moveCards = turnGame<MoveState, MoveAction, MoveView>({
  id: 'move-cards',
  create(random) {
    const [a, b, c, d, spare] = shuffle(CARDS.map((_, i) => i), random);
    const board: MoveState['board'] = Array(SIZE * SIZE).fill(null);
    for (let col = 0; col < SIZE; col += 1) {
      board[col] = { seat: 1, captain: col === 2 };
      board[SIZE * (SIZE - 1) + col] = { seat: 0, captain: col === 2 };
    }
    return { board, hands: [[a!, b!], [c!, d!]], spare: spare!, moves: 0, last: null, turn: 0, over: null };
  },
  parse({ card, from, to }) {
    if (!isInt(card, 0, CARDS.length - 1)) return null;
    if (from === undefined && to === undefined) return { card };
    return isInt(from, 0, 24) && isInt(to, 0, 24) ? { card, from, to } : null;
  },
  check: (state, action, seat) =>
    cardMoves(state, seat).some((m) => m.card === action.card && m.from === action.from && m.to === action.to) ? null : 'ILLEGAL_MOVE',
  play(previous, { card, from, to }, seat) {
    const state = structuredClone(previous);
    state.hands[seat] = state.hands[seat].map((held) => (held === card ? state.spare : held));
    state.spare = card;
    state.turn = other(seat);
    state.moves += 1;
    state.last = null;
    if (from !== undefined && to !== undefined) {
      const piece = state.board[from]!;
      const taken = state.board[to];
      state.board[to] = piece;
      state.board[from] = null;
      state.last = { from, to, card };
      if (taken?.captain || (piece.captain && to === homeOf(other(seat)))) state.over = { winner: seat };
    }
    if (!state.over && state.moves >= TURN_LIMIT) state.over = { winner: null };
    return state;
  },
  view: (state, seat) => ({ ...state, legal: !state.over && state.turn === seat ? cardMoves(state, seat) : [] }),
});
