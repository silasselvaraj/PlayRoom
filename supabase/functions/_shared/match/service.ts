// Runs the rules engine between the database reads and writes.
import type { AnyEngine } from '../games/registry.ts';
import type { Random, Seat } from '../games/types.ts';

export interface StoredMatch {
  gameId: string;
  status: 'active' | 'completed' | 'abandoned';
  version: number;
  players: [string, string];
  state: unknown;
}

export interface NewMatch {
  roomId: string;
  userId: string;
  players: [string, string];
  state: unknown;
  turn: string | null;
  views: Record<string, unknown>;
}

export interface Move {
  sessionId: string;
  userId: string;
  expectedVersion: number;
  action: unknown;
  isPublic: boolean;
  state: unknown;
  turn: string | null;
  views: Record<string, unknown>;
  finished: boolean;
  winner: string | null;
}

/** Backed by the server_* database functions. Failures throw MatchError. */
export interface MatchStore {
  roomForStart(
    roomId: string,
    userId: string,
  ): Promise<{ gameId: string; players: [string, string]; options?: Record<string, unknown> }>;
  start(match: NewMatch): Promise<string>;
  load(sessionId: string, userId: string): Promise<StoredMatch>;
  commit(move: Move): Promise<number>;
}

export class MatchError extends Error {}

const describe = (engine: AnyEngine, state: unknown, players: [string, string]) => {
  const turn = engine.turn(state);
  return {
    turn: turn === null ? null : players[turn],
    views: { [players[0]]: engine.view(state, 0), [players[1]]: engine.view(state, 1) },
  };
};

export function createMatchService(store: MatchStore, engines: Record<string, AnyEngine>, random: Random) {
  const engineFor = (gameId: string) => {
    const engine = Object.hasOwn(engines, gameId) ? engines[gameId] : undefined;
    if (!engine) throw new MatchError('GAME_NOT_AVAILABLE');
    return engine;
  };

  return {
    async start(roomId: string, userId: string) {
      const { gameId, players, options } = await store.roomForStart(roomId, userId);
      const engine = engineFor(gameId);
      const state = engine.createState(random, options ?? {});
      const sessionId = await store.start({ roomId, userId, players, state, ...describe(engine, state, players) });
      return { sessionId };
    },

    async move(sessionId: string, userId: string, version: number, input: unknown) {
      // Only simultaneous games are replayed against newer state.
      for (let attempt = 1; ; attempt += 1) {
        const match = await store.load(sessionId, userId);
        if (match.status !== 'active') throw new MatchError('MATCH_OVER');
        const engine = engineFor(match.gameId);
        if (!engine.simultaneous && version !== match.version) throw new MatchError('STALE_VERSION');

        const seat = match.players.indexOf(userId) as Seat | -1;
        if (seat === -1) throw new MatchError('NOT_IN_MATCH');
        const action = engine.parseAction(input);
        if (action === null) throw new MatchError('BAD_REQUEST');
        const violation = engine.validate(match.state, action, seat);
        if (violation) throw new MatchError(violation);

        const state = engine.apply(match.state, action, seat, random);
        const result = engine.result(state);
        const { turn: turnPlayerId, views } = describe(engine, state, match.players);
        const winner = result && result.winner !== null ? match.players[result.winner] : null;
        try {
          const next = await store.commit({
            sessionId,
            userId,
            expectedVersion: match.version,
            action,
            isPublic: engine.isPublic?.(action) ?? true,
            state,
            turn: turnPlayerId,
            views,
            finished: result !== null,
            winner,
          });
          // The mover's own new position, so their screen need not reload for it.
          // The views are keyed by player, and only the caller's is returned.
          return {
            version: next,
            view: views[userId],
            turnPlayerId: result ? null : turnPlayerId,
            status: result ? ('completed' as const) : ('active' as const),
            winnerId: winner,
            endReason: result ? ('rules' as const) : null,
          };
        } catch (error) {
          const stale = error instanceof MatchError && error.message === 'STALE_VERSION';
          if (!stale || !engine.simultaneous || attempt >= 3) throw error;
        }
      }
    },
  };
}

export type MatchService = ReturnType<typeof createMatchService>;
