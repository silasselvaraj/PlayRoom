// Three rings of eight points, numbered clockwise from each top-left corner.
// Point = ring * 8 + place; odd places are the middles that join the rings.
import { isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const PIECES = 9;
/** Moves without a capture, once all pieces are down, before the game is drawn. */
const QUIET_LIMIT = 80;

const RINGS = [0, 1, 2];
export const MILLS: number[][] = [
  ...RINGS.flatMap((r) => [[0, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 0]].map((line) => line.map((p) => r * 8 + p))),
  ...[1, 3, 5, 7].map((p) => RINGS.map((r) => r * 8 + p)),
];

export const NEIGHBOURS: number[][] = Array.from({ length: 24 }, (_, i) => {
  const ring = Math.floor(i / 8);
  const place = i % 8;
  const near = [ring * 8 + ((place + 1) % 8), ring * 8 + ((place + 7) % 8)];
  if (place % 2) near.push(...[i - 8, i + 8].filter((n) => n >= 0 && n < 24));
  return near;
});

export interface MorrisState extends TurnState {
  board: (Seat | null)[];
  toPlace: [number, number];
  /** The mover has made a mill and must now take a piece. */
  removing: boolean;
  quiet: number;
  last: number | null;
}

/** `from` is absent while placing; `remove` follows a mill. */
export interface MorrisAction {
  from?: number;
  to?: number;
  remove?: number;
}

export interface MorrisView extends MorrisState {
  legal: MorrisAction[];
}

const inMill = (board: (Seat | null)[], point: number) =>
  MILLS.some((mill) => mill.includes(point) && mill.every((p) => board[p] !== null && board[p] === board[point]));

export function morrisMoves(state: MorrisState, seat: Seat): MorrisAction[] {
  const { board } = state;
  const empty = board.flatMap((owner, i) => (owner === null ? [i] : []));
  if (state.removing) {
    const theirs = board.flatMap((owner, i) => (owner === other(seat) ? [i] : []));
    const loose = theirs.filter((i) => !inMill(board, i));
    return (loose.length ? loose : theirs).map((remove) => ({ remove }));
  }
  if (state.toPlace[seat] > 0) return empty.map((to) => ({ to }));
  const mine = board.flatMap((owner, i) => (owner === seat ? [i] : []));
  // With only three left, a piece may fly anywhere.
  const flying = mine.length === 3;
  return mine.flatMap((from) =>
    (flying ? empty : NEIGHBOURS[from]!.filter((n) => board[n] === null)).map((to) => ({ from, to })),
  );
}

const same = (a: MorrisAction, b: MorrisAction) => a.from === b.from && a.to === b.to && a.remove === b.remove;

/** Hands the turn over and settles whether the other player can carry on. */
function pass(state: MorrisState, seat: Seat): MorrisState {
  const enemy = other(seat);
  const next = { ...state, turn: enemy, removing: false };
  const left = state.board.filter((owner) => owner === enemy).length + state.toPlace[enemy];
  if (left < 3 || morrisMoves(next, enemy).length === 0) next.over = { winner: seat };
  else if (next.quiet >= QUIET_LIMIT) next.over = { winner: null };
  return next;
}

export const nineMensMorris = turnGame<MorrisState, MorrisAction, MorrisView>({
  id: 'nine-mens-morris',
  create: () => ({
    board: Array(24).fill(null), toPlace: [PIECES, PIECES], removing: false, quiet: 0, last: null, turn: 0, over: null,
  }),
  parse(input) {
    const action: MorrisAction = {};
    for (const key of ['from', 'to', 'remove'] as const) {
      const value = input[key];
      if (value === undefined) continue;
      if (!isInt(value, 0, 23)) return null;
      action[key] = value;
    }
    return action.to !== undefined || action.remove !== undefined ? action : null;
  },
  check: (state, action, seat) => (morrisMoves(state, seat).some((m) => same(m, action)) ? null : 'ILLEGAL_MOVE'),
  play(state, action, seat) {
    const board = [...state.board];
    const toPlace = [...state.toPlace] as MorrisState['toPlace'];
    if (action.remove !== undefined) {
      board[action.remove] = null;
      return pass({ ...state, board, quiet: 0, last: null }, seat);
    }
    const to = action.to!;
    if (action.from === undefined) toPlace[seat] -= 1;
    else board[action.from] = null;
    board[to] = seat;
    const settled = toPlace[0] + toPlace[1] === 0;
    const next = { ...state, board, toPlace, last: to, quiet: settled ? state.quiet + 1 : 0 };
    // The opponent always has a piece on the board when a mill can form, except
    // in odd positions, where there is nothing to take.
    if (inMill(board, to) && board.includes(other(seat))) return { ...next, removing: true };
    return pass(next, seat);
  },
  view: (state, seat) => ({ ...state, legal: !state.over && state.turn === seat ? morrisMoves(state, seat) : [] }),
});
