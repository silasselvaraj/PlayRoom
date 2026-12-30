import { Chess } from 'chess.js';
import { byScore, isInt, turnGame } from './kit.ts';
import type { GameResult, Seat } from './types.ts';

export interface ChessState {
  /** Every move in SAN. Replaying them preserves repetition and fifty-move history. */
  moves: string[];
  turn: Seat;
  over: GameResult | null;
}

export interface ChessAction {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface ChessView {
  fen: string;
  history: string[];
  lastMove: { from: string; to: string } | null;
  check: boolean;
  /** Why the game is drawn or decided, for display. */
  ending: string | null;
  legal: { from: string; to: string; promotion: boolean }[];
}

const SQUARE = /^[a-h][1-8]$/;

function replay(moves: string[]) {
  const game = new Chess();
  for (const move of moves) game.move(move);
  return game;
}

const ending = (game: Chess) =>
  game.isCheckmate() ? 'Checkmate'
  : game.isStalemate() ? 'Stalemate'
  : game.isInsufficientMaterial() ? 'Insufficient material'
  : game.isThreefoldRepetition() ? 'Threefold repetition'
  : game.isDraw() ? 'Fifty-move rule'
  : null;

export const chess = turnGame<ChessState, ChessAction, ChessView>({
  id: 'chess',
  create: () => ({ moves: [], turn: 0, over: null }),
  parse({ from, to, promotion }) {
    if (typeof from !== 'string' || typeof to !== 'string' || !SQUARE.test(from) || !SQUARE.test(to)) return null;
    if (promotion === undefined) return { from, to };
    return promotion === 'q' || promotion === 'r' || promotion === 'b' || promotion === 'n'
      ? { from, to, promotion }
      : null;
  },
  check(state, action) {
    const legal = replay(state.moves).moves({ verbose: true });
    const match = legal.find(
      (m) => m.from === action.from && m.to === action.to && m.promotion === action.promotion,
    );
    return match ? null : 'ILLEGAL_MOVE';
  },
  play(state, action, seat) {
    const game = replay(state.moves);
    const made = game.move(action);
    const over = !game.isGameOver()
      ? null
      : game.isCheckmate() ? { winner: seat } : byScore([0, 0]);
    return { moves: [...state.moves, made.san], turn: seat === 0 ? 1 : 0, over };
  },
  view(state, seat) {
    const game = replay(state.moves);
    const last = game.history({ verbose: true }).at(-1);
    return {
      fen: game.fen(),
      history: state.moves,
      lastMove: last ? { from: last.from, to: last.to } : null,
      check: game.inCheck(),
      ending: ending(game),
      legal:
        state.over || state.turn !== seat
          ? []
          : game
              .moves({ verbose: true })
              // Promotion squares appear once per piece; list them once.
              .filter((m) => !m.promotion || isInt('qrbn'.indexOf(m.promotion), 0, 0))
              .map((m) => ({ from: m.from, to: m.to, promotion: Boolean(m.promotion) })),
    };
  },
});
