// Helpers shared by the engines. Pure.
import type { GameEngine, GameResult, Random, Seat } from './types.ts';

export const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

export const isInt = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

export const obj = (input: unknown): Record<string, unknown> =>
  typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};

export const randInt = (random: Random, n: number) => Math.floor(random() * n);

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(random, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Higher score wins; equal scores draw. */
export const byScore = (scores: readonly number[]): GameResult => ({
  winner: scores[0]! > scores[1]! ? 0 : scores[1]! > scores[0]! ? 1 : null,
});

export const inside = (r: number, c: number, rows: number, cols: number) => r >= 0 && c >= 0 && r < rows && c < cols;

export const ORTHOGONAL = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;

/** Cells of the longest line through `cell` holding its value, if at least `need` long. */
export function lineThrough(board: readonly unknown[], cols: number, cell: number, need: number): number[] | null {
  const rows = board.length / cols;
  const mark = board[cell];
  const r = Math.floor(cell / cols);
  const c = cell % cols;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]] as const) {
    const line = [cell];
    for (const sign of [1, -1]) {
      for (let k = 1; ; k += 1) {
        const nr = r + dr * k * sign;
        const nc = c + dc * k * sign;
        if (!inside(nr, nc, rows, cols) || board[nr * cols + nc] !== mark) break;
        line.push(nr * cols + nc);
      }
    }
    if (line.length >= need) return line;
  }
  return null;
}

export interface TurnState {
  turn: Seat;
  over: GameResult | null;
}

interface TurnGame<S extends TurnState, A, V> {
  id: string;
  create(random: Random, options: Record<string, unknown>): S;
  parse(input: Record<string, unknown>): A | null;
  /** Called only on the mover's turn while the game is running. */
  check(state: S, action: A, seat: Seat): string | null;
  play(state: S, action: A, seat: Seat, random: Random): S;
  view(state: S, seat: Seat): V;
  isPublic?(action: A): boolean;
}

/** A game where one seat moves at a time and `over` records the result. */
export function turnGame<S extends TurnState, A, V>(game: TurnGame<S, A, V>): GameEngine<S, A, V> {
  return {
    id: game.id,
    createState: (random, options = {}) => game.create(random, options),
    parseAction: (input) => game.parse(obj(input)),
    validate(state, action, seat) {
      if (state.over) return 'MATCH_OVER';
      if (state.turn !== seat) return 'NOT_YOUR_TURN';
      return game.check(state, action, seat);
    },
    apply: (state, action, seat, random) => game.play(state, action, seat, random),
    turn: (state) => (state.over ? null : state.turn),
    result: (state) => state.over,
    view: (state, seat) => game.view(state, seat),
    isPublic: game.isPublic,
  };
}
