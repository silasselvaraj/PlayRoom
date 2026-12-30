// Applies a position that arrived ahead of a full reload: pushed by Realtime, or
// returned by the move function. Imports here must stay type-only.
import type { Match } from './roomService';

export interface MatchUpdate {
  sessionId: string;
  version: number;
  view: unknown;
  turnPlayerId: string | null;
  status: Match['status'];
  winnerId: string | null;
  endReason: Match['endReason'];
}

/** A game_sessions row as Realtime delivers it. */
export interface SessionRow {
  id: string;
  version: number;
  status: Match['status'];
  turn_player_id: string | null;
  winner_id: string | null;
  end_reason: Match['endReason'];
}

/** This player's game_views row. `view` can be absent if the write left it unchanged. */
export interface ViewRow {
  session_id: string;
  version: number;
  view?: unknown;
}

/** True when `next` would take the screen back in time. */
export const isOlder = (next: Pick<Match, 'version' | 'status'>, current: Pick<Match, 'version' | 'status'>) =>
  next.version < current.version || (current.status !== 'active' && next.status === 'active');

export function applyUpdate(match: Match, update: MatchUpdate): Match {
  if (update.sessionId !== match.id || isOlder(update, match)) return match;
  const { sessionId: _, ...changes } = update;
  return { ...match, ...changes };
}

/**
 * The two rows of one move arrive separately. Nothing changes until there is a
 * view for the version the session row is at.
 */
export function updateFromRows(match: Match, session: SessionRow, view: ViewRow | null): MatchUpdate | null {
  if (session.id !== match.id) return null;
  const pushed = view?.session_id === session.id && view.version === session.version ? view.view : undefined;
  const next = pushed ?? (session.version === match.version ? match.view : undefined);
  if (next === undefined) return null;
  return {
    sessionId: session.id,
    version: session.version,
    view: next,
    turnPlayerId: session.turn_player_id,
    status: session.status,
    winnerId: session.winner_id,
    endReason: session.end_reason,
  };
}
