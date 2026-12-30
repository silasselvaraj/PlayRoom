// The contract every rules engine follows. Engines are pure: no Deno, no
// Supabase, no React, and all randomness is passed in.

/** 0 moves first. */
export type Seat = 0 | 1;

/** Returns a number in [0, 1). */
export type Random = () => number;

export interface GameResult {
  winner: Seat | null;
}

export interface GameEngine<State, Action, View> {
  id: string;
  /** Moves may arrive in any order (both players act at once). */
  simultaneous?: boolean;
  /** `options` are the host's room settings; engines must tolerate missing or odd values. */
  createState(random: Random, options?: Record<string, unknown>): State;
  /** Null if the input does not have the shape of an action. */
  parseAction(input: unknown): Action | null;
  /** A rule violation code, or null if the move is legal. */
  validate(state: State, action: Action, seat: Seat): string | null;
  apply(state: State, action: Action, seat: Seat, random: Random): State;
  turn(state: State): Seat | null;
  result(state: State): GameResult | null;
  /** Everything this seat may know, and nothing more. */
  view(state: State, seat: Seat): View;
  /** False keeps the move out of the opponent's move log. */
  isPublic?(action: Action): boolean;
}
