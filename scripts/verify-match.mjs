// Plays real matches on the project with two guest sessions. Needs migration
// 20261230000002 applied and the "match" function deployed. Creates two guests
// named verify_* and closes its room.
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'node:fs';
import { createRoomService } from '../src/features/rooms/roomService.ts';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error('Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local first.');
  process.exit(1);
}

let failures = 0;
function check(label, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok || !detail ? '' : `: ${detail}`}`);
  if (!ok) failures += 1;
}

async function guest(index) {
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInAnonymously();
  if (error) throw new Error(`Anonymous sign-in failed: ${error.message}`);
  const name = `verify_${index}_${Math.random().toString(36).slice(2, 7)}`;
  const profile = await client.rpc('upsert_profile', { p_username: name, p_avatar_id: 'fox' });
  if (profile.error) throw new Error(`Profile creation failed: ${profile.error.message}`);
  return { client, id: data.user.id, rooms: createRoomService(client) };
}

/** Calls the function; returns "ok" or the refusal code. */
async function match(player, body) {
  const { error } = await player.client.functions.invoke('match', { body });
  if (!error) return 'ok';
  const reply = await error.context?.json?.().catch(() => null);
  if (reply?.error) return reply.error;
  throw new Error(`The match function could not be reached (${error.message}). Is it deployed?`);
}

async function rpc(player, fn, args) {
  const { data, error } = await player.client.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data;
}

let host;
let roomId;
try {
  host = await guest(1);
  const friend = await guest(2);

  const catalog = await host.rooms.catalog();
  check('migration applied (Tic-Tac-Toe is playable)', catalog.find((g) => g.id === 'tic-tac-toe')?.isPlayable === true);

  const room = await host.rooms.create('tic-tac-toe');
  roomId = room.id;
  await friend.rooms.join(room.code);

  const early = await match(host, { action: 'start', roomId });
  check('start is refused before both are ready', early === 'PLAYERS_NOT_READY', early);
  await host.rooms.setReady(roomId, true);
  await friend.rooms.setReady(roomId, true);
  const notHost = await match(friend, { action: 'start', roomId });
  check('only the host can start', notHost === 'NOT_HOST', notHost);
  const started = await match(host, { action: 'start', roomId });
  check('host starts the match', started === 'ok', started);

  let current = (await host.rooms.snapshot(roomId)).match;
  const sessionId = current.id;
  const move = (player, version, cell) => match(player, { action: 'move', sessionId, version, move: { cell } });

  const wrongTurn = await move(friend, 0, 0);
  check('moving out of turn is refused', wrongTurn === 'NOT_YOUR_TURN', wrongTurn);

  let version = 0;
  for (const [player, cell] of [[host, 0], [friend, 3], [host, 1], [friend, 4], [host, 2]]) {
    const reply = await move(player, version, cell);
    if (reply !== 'ok') throw new Error(`Move ${version + 1} was refused: ${reply}`);
    version += 1;
    if (version === 1) {
      const repeat = await move(host, 0, 8);
      check('a repeated submission is refused', repeat === 'STALE_VERSION', repeat);
    }
  }
  current = (await friend.rooms.snapshot(roomId)).match;
  check('both see the win', current.status === 'completed' && current.winnerId === host.id);
  const late = await move(friend, 5, 8);
  check('a finished match takes no moves', late === 'MATCH_OVER', late);

  const stats = await host.client.from('player_statistics').select('wins, played').eq('player_id', host.id);
  check('statistics record the win', stats.data?.[0]?.wins === 1 && stats.data[0].played === 1);

  const forged = await host.client.rpc('server_load_match', { p_session_id: sessionId, p_user_id: host.id });
  check('players cannot call server functions', forged.error?.code === '42501', forged.error?.message);

  await rpc(host, 'request_rematch', { p_room_id: roomId });
  check('second rematch request agrees', (await rpc(friend, 'request_rematch', { p_room_id: roomId })) === true);
  const again = await match(friend, { action: 'start', roomId });
  check('rematch starts', again === 'ok', again);
  current = (await host.rooms.snapshot(roomId)).match;
  check('the other player moves first', current.turnPlayerId === friend.id);

  await rpc(friend, 'resign_match', { p_session_id: current.id });
  current = (await host.rooms.snapshot(roomId)).match;
  check('resignation gives the opponent the win', current.winnerId === host.id && current.endReason === 'resignation');

  await friend.rooms.leave(roomId);
} catch (error) {
  check('verification run', false, error.message);
} finally {
  if (roomId) await host.rooms.leave(roomId).catch(() => {});
}

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
