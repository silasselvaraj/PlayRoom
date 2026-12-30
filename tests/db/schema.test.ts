// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const ALICE = '00000000-0000-4000-8000-00000000000a';
const BOB = '00000000-0000-4000-8000-00000000000b';
const CARA = '00000000-0000-4000-8000-00000000000c';

let db: PGlite;

/** Runs SQL the way the API would for a signed-in player. */
async function as<T>(player: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [player ?? '']);
  await db.exec(`set role ${player ? 'authenticated' : 'anon'}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}

type Room = { id: string; code: string; host_id: string; status: string };

const createRoom = async (player: string) =>
  (await as<Room>(player, "select * from public.create_room('chess')"))[0]!;
const join = async (player: string, code: string) =>
  (await as<Room>(player, 'select * from public.join_room($1)', [code]))[0]!;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(read('tests/db/supabaseStub.sql'));
  await db.exec(read('supabase/setup.sql'));
});

afterAll(async () => {
  await db.close();
});

beforeEach(async () => {
  await db.exec('delete from public.match_results; delete from auth.users;');
  await db.exec('delete from public.game_sessions; delete from public.rooms;');
  for (const [id, name] of [[ALICE, 'alice'], [BOB, 'bob'], [CARA, 'cara']] as const) {
    await db.query('insert into auth.users (id) values ($1)', [id]);
    await as(id, "select public.upsert_profile($1, 'fox')", [name]);
  }
});

describe('dashboard check query', () => {
  it('reports every item as ok on a freshly set up database', async () => {
    const { rows } = await db.query<{ name: string; ok: boolean }>(read('supabase/check.sql'));
    expect(rows).toHaveLength(8);
    expect(rows.filter((row) => !row.ok)).toEqual([]);
  });
});

describe('profiles', () => {
  it('rejects a username that differs only in case', async () => {
    await expect(as(BOB, "select public.upsert_profile('ALICE', 'fox')")).rejects.toThrow(
      /profiles_username_unique/,
    );
  });

  it('rejects malformed usernames', async () => {
    await expect(as(BOB, "select public.upsert_profile('a!', 'fox')")).rejects.toThrow(
      /profiles_username_format/,
    );
  });

  it('cannot be written directly', async () => {
    await expect(as(ALICE, "update public.profiles set username = 'zed'")).rejects.toThrow(
      /permission denied/,
    );
  });
});

describe('rooms', () => {
  it('creates a six-character code and seats the host', async () => {
    const room = await createRoom(ALICE);
    expect(room.code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(room.host_id).toBe(ALICE);
    expect(await as(ALICE, 'select * from public.room_players')).toHaveLength(1);
  });

  it('accepts a second player and refuses a third', async () => {
    const room = await createRoom(ALICE);
    await join(BOB, room.code.toLowerCase());
    await expect(join(CARA, room.code)).rejects.toThrow(/ROOM_FULL/);
  });

  it('lets a member rejoin without taking another seat', async () => {
    const room = await createRoom(ALICE);
    await join(BOB, room.code);
    await join(BOB, room.code);
    expect(await as(BOB, 'select * from public.room_players')).toHaveLength(2);
  });

  it('explains invalid, expired and started rooms', async () => {
    await expect(join(BOB, 'ZZZZZZ')).rejects.toThrow(/ROOM_NOT_FOUND/);
    const room = await createRoom(ALICE);
    await db.query("update public.rooms set expires_at = now() - interval '1 minute' where id = $1", [room.id]);
    await expect(join(BOB, room.code)).rejects.toThrow(/ROOM_EXPIRED/);
    await db.query(
      "update public.rooms set expires_at = now() + interval '1 hour', status = 'playing' where id = $1",
      [room.id],
    );
    await expect(join(BOB, room.code)).rejects.toThrow(/ROOM_STARTED/);
  });

  it('is invisible to outsiders and signed-out visitors', async () => {
    await createRoom(ALICE);
    expect(await as(CARA, 'select * from public.rooms')).toHaveLength(0);
    expect(await as(CARA, 'select * from public.room_players')).toHaveLength(0);
    await expect(as(null, 'select * from public.rooms')).rejects.toThrow(/permission denied/);
    await expect(as(null, "select public.create_room('chess')")).rejects.toThrow(/permission denied/);
  });

  it('refuses direct writes that would bypass the rules', async () => {
    const room = await createRoom(ALICE);
    await expect(
      as(CARA, 'insert into public.room_players (room_id, player_id, seat) values ($1, $2, 2)', [room.id, CARA]),
    ).rejects.toThrow(/permission denied/);
    await expect(as(ALICE, "update public.rooms set status = 'playing'")).rejects.toThrow(/permission denied/);
    await expect(as(ALICE, 'delete from public.rooms')).rejects.toThrow(/permission denied/);
  });

  it('only lets members ready up, leave or send heartbeats', async () => {
    const room = await createRoom(ALICE);
    await expect(as(CARA, 'select public.set_ready($1, true)', [room.id])).rejects.toThrow(/NOT_IN_ROOM/);
    await expect(as(CARA, 'select public.leave_room($1)', [room.id])).rejects.toThrow(/NOT_IN_ROOM/);
    await expect(as(CARA, 'select public.heartbeat($1)', [room.id])).rejects.toThrow(/NOT_IN_ROOM/);
  });

  it('passes the host role on when the host leaves, then closes when empty', async () => {
    const room = await createRoom(ALICE);
    await join(BOB, room.code);
    await as(ALICE, 'select public.leave_room($1)', [room.id]);
    expect((await as<Room>(BOB, 'select * from public.rooms'))[0]!.host_id).toBe(BOB);
    await as(BOB, 'select public.leave_room($1)', [room.id]);
    await expect(join(CARA, room.code)).rejects.toThrow(/ROOM_CLOSED/);
  });

  it('allows a host claim only after the host has been silent', async () => {
    const room = await createRoom(ALICE);
    await join(BOB, room.code);
    await expect(as(BOB, 'select public.claim_host($1)', [room.id])).rejects.toThrow(/HOST_STILL_CONNECTED/);
    await db.query(
      "update public.room_players set last_seen_at = now() - interval '2 minutes' where player_id = $1",
      [ALICE],
    );
    await as(BOB, 'select public.claim_host($1)', [room.id]);
    expect((await as<Room>(BOB, 'select * from public.rooms'))[0]!.host_id).toBe(BOB);
  });

  it('keeps one open lobby per player', async () => {
    const first = await createRoom(ALICE);
    await createRoom(ALICE);
    await expect(join(BOB, first.code)).rejects.toThrow(/ROOM_CLOSED/);
  });
});

describe('presence channel access', () => {
  const send = async (player: string, topic: string) => {
    await db.query("select set_config('realtime.topic', $1, false)", [topic]);
    return as(player, "insert into realtime.messages (extension) values ('presence')");
  };

  it('is limited to room members', async () => {
    const room = await createRoom(ALICE);
    await expect(send(ALICE, `room:${room.id}`)).resolves.toBeDefined();
    await expect(send(CARA, `room:${room.id}`)).rejects.toThrow(/row-level security/);
    await expect(send(CARA, 'room:not-a-uuid')).rejects.toThrow(/row-level security/);
  });
});

describe('matches', () => {
  async function seedMatch() {
    const { rows } = await db.query<{ id: string }>(
      "insert into public.game_sessions (game_id, player_one_id, player_two_id) values ('battleship', $1, $2) returning id",
      [ALICE, BOB],
    );
    const session = rows[0]!.id;
    await db.query(`insert into private.game_states (session_id, state) values ($1, '{"ships":"secret"}')`, [session]);
    await db.query(
      `insert into public.game_views (session_id, player_id, view, version) values ($1, $2, '{"mine":1}', 0), ($1, $3, '{"mine":2}', 0)`,
      [session, ALICE, BOB],
    );
    await db.query(
      `insert into public.game_moves (session_id, player_id, move_number, action, is_public) values ($1, $2, 1, '{}', false), ($1, $2, 2, '{}', true)`,
      [session, ALICE],
    );
    return session;
  }

  it('shows each player only their own view and permitted moves', async () => {
    await seedMatch();
    expect(await as(ALICE, 'select view from public.game_views')).toEqual([{ view: { mine: 1 } }]);
    expect(await as(BOB, 'select view from public.game_views')).toEqual([{ view: { mine: 2 } }]);
    expect(await as(ALICE, 'select * from public.game_moves')).toHaveLength(2);
    expect(await as(BOB, 'select * from public.game_moves')).toHaveLength(1);
    expect(await as(CARA, 'select * from public.game_moves')).toHaveLength(0);
  });

  it('never exposes the full state', async () => {
    await seedMatch();
    await expect(as(ALICE, 'select * from private.game_states')).rejects.toThrow(/permission denied/);
  });

  it('derives statistics from results, which players cannot write', async () => {
    const session = await seedMatch();
    await db.query(
      "insert into public.match_results (session_id, game_id, player_one_id, player_two_id, winner_id, outcome, end_reason) values ($1, 'battleship', $2, $3, $2, 'win', 'rules')",
      [session, ALICE, BOB],
    );
    const stats = await as(CARA, 'select player_id, played, wins, losses from public.player_statistics order by player_id');
    expect(stats).toEqual([
      { player_id: ALICE, played: 1, wins: 1, losses: 0 },
      { player_id: BOB, played: 1, wins: 0, losses: 1 },
    ]);
    await expect(as(BOB, 'update public.player_statistics set wins = 99')).rejects.toThrow(/permission denied/);
    await expect(
      as(BOB, "insert into public.match_results (game_id, outcome, end_reason) values ('chess', 'draw', 'rules')"),
    ).rejects.toThrow(/permission denied/);
  });
});
