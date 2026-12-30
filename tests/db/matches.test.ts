// @vitest-environment node
// The match service and engine running against the real SQL functions.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ENGINES, type AnyEngine } from '../../supabase/functions/_shared/games/registry.ts';
import { createMatchService, MatchError, type MatchStore } from '../../supabase/functions/_shared/match/service.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const ALICE = '00000000-0000-4000-8000-00000000000a';
const BOB = '00000000-0000-4000-8000-00000000000b';
const CARA = '00000000-0000-4000-8000-00000000000c';

let db: PGlite;

async function as<T>(role: 'authenticated' | 'service_role', user: string, sql: string, params: unknown[] = []) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
  await db.exec(`set role ${role}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}

const player = <T = Record<string, unknown>>(user: string, sql: string, params: unknown[] = []) =>
  as<T>('authenticated', user, sql, params);

/** The same calls index.ts makes, issued as service_role. */
async function server<T>(sql: string, params: unknown[]): Promise<T> {
  try {
    return (await as<{ r: T }>('service_role', '', `select ${sql} as r`, params))[0]!.r;
  } catch (error) {
    const { message } = error as Error;
    throw /^[A-Z_]+$/.test(message) ? new MatchError(message) : error;
  }
}

const store: MatchStore = {
  roomForStart: (room, user) => server('public.server_room_for_start($1, $2)', [room, user]),
  start: (m) =>
    server('public.server_start_match($1, $2, $3, $4, $5, $6)', [
      m.roomId, m.userId, m.players, JSON.stringify(m.state), m.turn, JSON.stringify(m.views),
    ]),
  load: (session, user) => server('public.server_load_match($1, $2)', [session, user]),
  commit: (m) =>
    server('public.server_commit_move($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)', [
      m.sessionId, m.userId, m.expectedVersion, JSON.stringify(m.action), m.isPublic,
      JSON.stringify(m.state), m.turn, JSON.stringify(m.views), m.finished, m.winner,
    ]),
};

const matches = createMatchService(store, ENGINES, () => 0.5);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(read('tests/db/supabaseStub.sql'));
  await db.exec(read('supabase/setup.sql'));
});
afterAll(() => db.close());

let roomId: string;

beforeEach(async () => {
  await db.exec('delete from public.match_results; delete from public.game_sessions;');
  await db.exec('delete from public.rooms; delete from auth.users;');
  for (const [id, name] of [[ALICE, 'alice'], [BOB, 'bob'], [CARA, 'cara']] as const) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await player(id, "select public.upsert_profile($1, 'fox')", [name]);
  }
  const [room] = await player<{ id: string; code: string }>(ALICE, "select * from public.create_room('tic-tac-toe')");
  roomId = room!.id;
  await player(BOB, 'select public.join_room($1)', [room!.code]);
});

const ready = async () => {
  for (const id of [ALICE, BOB]) await player(id, 'select public.set_ready($1, true)', [roomId]);
};

async function started() {
  await ready();
  return (await matches.start(roomId, ALICE)).sessionId;
}

/** Alice takes the top row. */
async function aliceWins(session: string) {
  let version = 0;
  for (const [user, cell] of [[ALICE, 0], [BOB, 3], [ALICE, 1], [BOB, 4], [ALICE, 2]] as const) {
    ({ version } = await matches.move(session, user, version, { cell }));
  }
}

const results = () => db.query<{ winner_id: string | null; end_reason: string; move_count: number }>(
  'select winner_id, end_reason, move_count from public.match_results',
).then((r) => r.rows);

describe('match lifecycle', () => {
  it('starts only for the host, with both ready', async () => {
    await expect(matches.start(roomId, ALICE)).rejects.toThrow('PLAYERS_NOT_READY');
    await ready();
    await expect(matches.start(roomId, BOB)).rejects.toThrow('NOT_HOST');
    await expect(matches.start(roomId, CARA)).rejects.toThrow('NOT_IN_ROOM');
    await matches.start(roomId, ALICE);
    await expect(matches.start(roomId, ALICE)).rejects.toThrow('ROOM_NOT_WAITING');
  });

  it('refuses a game without an engine', async () => {
    await ready();
    const bare = createMatchService(store, {}, () => 0.5);
    await expect(bare.start(roomId, ALICE)).rejects.toThrow('GAME_NOT_AVAILABLE');
  });

  it('plays to a recorded win and then accepts no moves', async () => {
    const session = await started();
    await aliceWins(session);
    expect(await results()).toEqual([{ winner_id: ALICE, end_reason: 'rules', move_count: 5 }]);
    await expect(matches.move(session, BOB, 5, { cell: 8 })).rejects.toThrow('MATCH_OVER');
    const [room] = await player<{ status: string }>(BOB, 'select status from public.rooms');
    expect(room!.status).toBe('finished');
  });

  it('rejects illegal, out-of-turn, duplicate and outside moves', async () => {
    const session = await started();
    await expect(matches.move(session, BOB, 0, { cell: 0 })).rejects.toThrow('NOT_YOUR_TURN');
    await expect(matches.move(session, CARA, 0, { cell: 0 })).rejects.toThrow('NOT_IN_MATCH');
    await expect(matches.move(session, ALICE, 0, { cell: 12 })).rejects.toThrow('BAD_REQUEST');
    await matches.move(session, ALICE, 0, { cell: 0 });
    await expect(matches.move(session, ALICE, 0, { cell: 1 })).rejects.toThrow('STALE_VERSION');
    await expect(matches.move(session, BOB, 1, { cell: 0 })).rejects.toThrow('ILLEGAL_MOVE');
  });

  it('lets only one of two simultaneous submissions through', async () => {
    const session = await started();
    const outcomes = await Promise.allSettled([
      matches.move(session, ALICE, 0, { cell: 0 }),
      matches.move(session, ALICE, 0, { cell: 1 }),
    ]);
    expect(outcomes.map((o) => o.status).sort()).toEqual(['fulfilled', 'rejected']);
  });

  it('gives each player a view and keeps the server functions private', async () => {
    const session = await started();
    expect(await player(ALICE, 'select version from public.game_views')).toEqual([{ version: 0 }]);
    for (const call of [
      'public.server_load_match($1, $2)',
      'public.server_room_for_start($1, $2)',
    ]) {
      await expect(player(ALICE, `select ${call}`, [session, ALICE])).rejects.toThrow(/permission denied/);
    }
    await expect(
      player(ALICE, "select public.server_commit_move($1, $2, 0, '{}', true, '{}', null, '{}', true, $2)", [session, ALICE]),
    ).rejects.toThrow(/permission denied/);
  });

  it('records a resignation as the opponent winning', async () => {
    const session = await started();
    await expect(player(CARA, 'select public.resign_match($1)', [session])).rejects.toThrow('NOT_IN_MATCH');
    await player(ALICE, 'select public.resign_match($1)', [session]);
    expect(await results()).toEqual([{ winner_id: BOB, end_reason: 'resignation', move_count: 0 }]);
    await expect(player(BOB, 'select public.resign_match($1)', [session])).rejects.toThrow('MATCH_OVER');
  });

  it('allows an abandonment claim only after two silent minutes', async () => {
    const session = await started();
    const claim = () => player(ALICE, 'select public.claim_abandonment($1)', [session]);
    await expect(claim()).rejects.toThrow('OPPONENT_STILL_CONNECTED');
    await db.query("update public.room_players set last_seen_at = now() - interval '3 minutes' where player_id = $1", [BOB]);
    await claim();
    expect(await results()).toEqual([{ winner_id: ALICE, end_reason: 'abandonment', move_count: 0 }]);
  });

  it('needs both players for a rematch, and swaps who starts', async () => {
    const session = await started();
    await aliceWins(session);
    const ask = async (user: string) =>
      (await player<{ r: boolean }>(user, 'select public.request_rematch($1) as r', [roomId]))[0]!.r;
    expect(await ask(ALICE)).toBe(false);
    await expect(matches.start(roomId, ALICE)).rejects.toThrow('PLAYERS_NOT_READY');
    expect(await ask(BOB)).toBe(true);
    const next = (await matches.start(roomId, BOB)).sessionId;
    expect((await store.load(next, ALICE)).players).toEqual([BOB, ALICE]);
  });

  it('lets only the host change options, and passes them to the engine', async () => {
    const [room] = await player<{ id: string; code: string }>(CARA, "select * from public.create_room('nim')");
    await player(ALICE, 'select public.join_room($1)', [room!.code]);
    const set = (user: string) =>
      player(user, `select public.set_room_options($1, '{"setup":"small"}')`, [room!.id]);
    await expect(set(ALICE)).rejects.toThrow('NOT_HOST');
    await expect(set(BOB)).rejects.toThrow('NOT_IN_ROOM');
    await set(CARA);
    for (const id of [CARA, ALICE]) await player(id, 'select public.set_ready($1, true)', [room!.id]);
    const { sessionId } = await matches.start(room!.id, CARA);
    expect((await store.load(sessionId, CARA)).state).toMatchObject({ piles: [1, 3, 5] });
  });

  it('ranks players, and by win rate only after enough matches', async () => {
    await aliceWins(await started());
    const board = (sort: string) =>
      player<{ username: string }>(CARA, 'select username from public.get_leaderboard(null, $1, 10)', [sort]);
    expect((await board('wins')).map((r) => r.username)).toEqual(['alice', 'bob']);
    expect(await board('win_rate')).toEqual([]);
  });

  it('runs any engine that follows the contract', async () => {
    const counter: AnyEngine = {
      id: 'tic-tac-toe',
      simultaneous: true,
      createState: () => ({ n: 0 }),
      parseAction: (i) => i,
      validate: () => null,
      apply: (s) => ({ n: (s as { n: number }).n + 1 }),
      turn: () => null,
      result: (s) => ((s as { n: number }).n >= 2 ? { winner: null } : null),
      view: (s, seat) => ({ ...(s as object), seat }),
    };
    const test = createMatchService(store, { 'tic-tac-toe': counter }, () => 0.5);
    await ready();
    const { sessionId } = await test.start(roomId, ALICE);
    // Simultaneous games tolerate a stale client version.
    await test.move(sessionId, ALICE, 0, {});
    await test.move(sessionId, BOB, 0, {});
    expect(await results()).toEqual([{ winner_id: null, end_reason: 'rules', move_count: 2 }]);
    expect(await player(BOB, 'select view from public.game_views')).toEqual([{ view: { n: 2, seat: 1 } }]);
  });
});
