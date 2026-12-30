// Nine treasures, sold one at a time. Both bid in secret and both pay; the
// higher bid takes the treasure.
import { isInt, obj, shuffle } from './kit.ts';
import type { GameEngine, GameResult, Seat } from './types.ts';

export const COINS = 100;
export const LOTS = 9;

export interface Sale {
  value: number;
  bids: [number, number];
}

export interface AuctionState {
  /** Sale order, hidden. Each value from 1 to 9 appears once. */
  lots: number[];
  sold: Sale[];
  coins: [number, number];
  score: [number, number];
  pending: [number | null, number | null];
  over: GameResult | null;
}

export interface AuctionAction {
  round: number;
  bid: number;
}

export interface AuctionView {
  round: number;
  /** Value on the block; null once all are sold. */
  lot: number | null;
  /** Values still to come, sorted so the order stays secret. */
  left: number[];
  sold: Sale[];
  coins: [number, number];
  score: [number, number];
  myBid: number | null;
  opponentLocked: boolean;
}

const winnerOf = (a: number, b: number): Seat | null => (a > b ? 0 : b > a ? 1 : null);

export const secretAuction: GameEngine<AuctionState, AuctionAction, AuctionView> = {
  id: 'secret-auction',
  simultaneous: true,
  createState: (random) => ({
    lots: shuffle(Array.from({ length: LOTS }, (_, i) => i + 1), random),
    sold: [], coins: [COINS, COINS], score: [0, 0], pending: [null, null], over: null,
  }),
  parseAction(input) {
    const a = obj(input);
    return isInt(a.round, 1, LOTS) && isInt(a.bid, 0, COINS) ? { round: a.round, bid: a.bid } : null;
  },
  validate(state, { round, bid }, seat) {
    if (state.over) return 'MATCH_OVER';
    if (round !== state.sold.length + 1) return 'STALE_VERSION';
    return state.pending[seat] !== null || bid > state.coins[seat] ? 'ILLEGAL_MOVE' : null;
  },
  apply(state, { bid }, seat) {
    const next = structuredClone(state);
    next.pending[seat] = bid;
    const [a, b] = next.pending;
    if (a === null || b === null) return next;
    const value = next.lots[next.sold.length]!;
    const winner = winnerOf(a, b);
    if (winner !== null) next.score[winner] += value;
    next.coins = [next.coins[0] - a, next.coins[1] - b];
    next.sold.push({ value, bids: [a, b] });
    next.pending = [null, null];
    if (next.sold.length === LOTS) {
      // Level on treasure: the player who kept more coins wins.
      next.over = { winner: winnerOf(...next.score) ?? winnerOf(...next.coins) };
    }
    return next;
  },
  turn: () => null,
  result: (state) => state.over,
  view: (state, seat) => ({
    round: state.sold.length + 1,
    lot: state.lots[state.sold.length] ?? null,
    left: state.lots.slice(state.sold.length + 1).sort((x, y) => x - y),
    sold: state.sold,
    coins: state.coins,
    score: state.score,
    myBid: state.pending[seat],
    opponentLocked: state.pending[seat === 0 ? 1 : 0] !== null,
  }),
  // A pending bid must not show up in the opponent's move log.
  isPublic: () => false,
};
