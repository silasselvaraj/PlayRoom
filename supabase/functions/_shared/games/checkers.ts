// American/English draughts.
import { inside, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export interface Piece {
  seat: Seat;
  king: boolean;
}

export interface CheckersState extends TurnState {
  board: (Piece | null)[];
  /** Square of a piece that must continue capturing. */
  chain: number | null;
  /** Plies since the last capture or uncrowned move. */
  quiet: number;
  last: { from: number; to: number } | null;
}

export interface CheckersAction {
  from: number;
  to: number;
}

export interface CheckersView extends Omit<CheckersState, 'quiet'> {
  legal: CheckersAction[];
}

export const QUIET_LIMIT = 80;

/** Seat 0 starts on rows 5-7 and moves up the board. */
function hops(board: (Piece | null)[], from: number, captures: boolean): CheckersAction[] {
  const piece = board[from]!;
  const forward = piece.seat === 0 ? -1 : 1;
  const out: CheckersAction[] = [];
  for (const dr of piece.king ? [-1, 1] : [forward]) {
    for (const dc of [-1, 1]) {
      const r = Math.floor(from / 8) + dr;
      const c = (from % 8) + dc;
      if (!inside(r, c, 8, 8)) continue;
      const near = board[r * 8 + c];
      if (!captures) {
        if (!near) out.push({ from, to: r * 8 + c });
      } else if (near && near.seat !== piece.seat && inside(r + dr, c + dc, 8, 8) && !board[(r + dr) * 8 + c + dc]) {
        out.push({ from, to: (r + dr) * 8 + c + dc });
      }
    }
  }
  return out;
}

/** All legal single hops. Capturing is compulsory. */
export function legalHops(state: Pick<CheckersState, 'board' | 'chain'>, seat: Seat): CheckersAction[] {
  const { board, chain } = state;
  if (chain !== null) return hops(board, chain, true);
  const mine = board.flatMap((p, i) => (p?.seat === seat ? [i] : []));
  const captures = mine.flatMap((i) => hops(board, i, true));
  return captures.length ? captures : mine.flatMap((i) => hops(board, i, false));
}

export const checkers = turnGame<CheckersState, CheckersAction, CheckersView>({
  id: 'checkers',
  create: () => ({
    board: Array.from({ length: 64 }, (_, i) => {
      const r = Math.floor(i / 8);
      if ((r + (i % 8)) % 2 === 0 || r === 3 || r === 4) return null;
      return { seat: r > 4 ? 0 : 1, king: false } as Piece;
    }),
    turn: 0,
    over: null,
    chain: null,
    quiet: 0,
    last: null,
  }),
  parse: ({ from, to }) => (isInt(from, 0, 63) && isInt(to, 0, 63) ? { from, to } : null),
  check: (state, a, seat) =>
    legalHops(state, seat).some((m) => m.from === a.from && m.to === a.to) ? null : 'ILLEGAL_MOVE',
  play(state, { from, to }, seat) {
    const board = [...state.board];
    const piece = board[from]!;
    const captured = Math.abs(Math.floor(to / 8) - Math.floor(from / 8)) === 2;
    board[from] = null;
    if (captured) board[(from + to) / 2] = null;
    const crowned = !piece.king && Math.floor(to / 8) === (seat === 0 ? 0 : 7);
    board[to] = { seat, king: piece.king || crowned };
    const quiet = captured || !piece.king ? 0 : state.quiet + 1;
    const last = { from, to };

    // Crowning ends the turn even if further captures would be possible.
    if (captured && !crowned && hops(board, to, true).length) {
      return { board, turn: seat, over: null, chain: to, quiet, last };
    }
    const next = other(seat);
    const over = !legalHops({ board, chain: null }, next).length
      ? { winner: seat }
      : quiet >= QUIET_LIMIT ? { winner: null } : null;
    return { board, turn: next, over, chain: null, quiet, last };
  },
  view: ({ quiet: _quiet, ...state }, seat) => ({
    ...state,
    legal: !state.over && state.turn === seat ? legalHops(state, seat) : [],
  }),
});
