interface ErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

const BY_MESSAGE: Record<string, string> = {
  NOT_SIGNED_IN: 'Your guest session has ended. Reload the page to continue.',
  PROFILE_REQUIRED: 'Choose a username and avatar first.',
  ROOM_NOT_FOUND: 'No room has that code. Check it and try again.',
  ROOM_EXPIRED: 'That room has expired.',
  ROOM_CLOSED: 'That room has closed.',
  ROOM_STARTED: 'That match has already started.',
  ROOM_FULL: 'That room already has two players.',
  NOT_HOST: 'Only the host can start the match.',
  NEED_TWO_PLAYERS: 'Waiting for a second player.',
  PLAYERS_NOT_READY: 'Both players need to be ready.',
  GAME_NOT_AVAILABLE: 'This game cannot be started yet.',
  NOT_IN_MATCH: 'You are not part of this match.',
  MATCH_OVER: 'This match has already ended.',
  STALE_VERSION: 'The board changed. Try again.',
  NOT_YOUR_TURN: 'It is not your turn.',
  ILLEGAL_MOVE: 'That move is not allowed.',
  OPPONENT_STILL_CONNECTED: 'Your opponent has not been away for two minutes yet.',
  NOT_IN_ROOM: 'You are no longer in that room.',
  ROOM_NOT_WAITING: 'That room is not waiting for players.',
  HOST_STILL_CONNECTED: 'The host is still connected.',
  MATCH_IN_PROGRESS: 'Finish or resign the match before leaving.',
  MATCH_NOT_DEPLOYED: 'The match service is not deployed yet. See SUPABASE_SETUP.md.',
  MATCH_UNREACHABLE: 'Cannot reach the match service. Check your connection, or that it is deployed.',
};

/** Turns a backend or network failure into something a player can act on. */
export function describeError(error: unknown): string {
  const { message = '', code, status } = (error ?? {}) as ErrorLike;

  if (BY_MESSAGE[message]) return BY_MESSAGE[message];
  if (code === '23505' && message.includes('profiles_username_unique')) {
    return 'That username is taken. Try another one.';
  }
  if (code === '23514') return 'That username or avatar is not allowed.';
  if (code === 'anonymous_provider_disabled') {
    return 'Guest sign-in is switched off for this Supabase project.';
  }
  if (code === 'PGRST202' || code === 'PGRST205' || code === '42P01') {
    return 'The database is not up to date. See SUPABASE_SETUP.md.';
  }
  if (status === 429) return 'Too many attempts. Wait a few minutes and try again.';
  if (/failed to fetch|fetch failed|networkerror|load failed/i.test(message)) {
    return 'Cannot reach PLAYROOM. Check your connection and try again.';
  }
  return 'Something went wrong. Please try again.';
}
