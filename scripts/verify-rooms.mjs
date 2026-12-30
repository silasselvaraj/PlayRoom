// Checks rooms, realtime and presence on the real project with three independent
// guest sessions, using the app's own service code (Node strips the types).
// Creates three guest users named verify_* and closes the room it opens.
// Run only after "npm run verify:supabase" passes.
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'node:fs';
import { connectRoom } from '../src/features/rooms/roomConnection.ts';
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

const waitFor = async (predicate, ms = 15_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await predicate()) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
};

const refusal = (promise) => promise.then(() => 'allowed', (error) => error.message);

async function guest(index) {
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInAnonymously();
  if (error) throw new Error(`Anonymous sign-in failed: ${error.message}`);
  const name = `verify_${index}_${Math.random().toString(36).slice(2, 7)}`;
  const profile = await client.rpc('upsert_profile', { p_username: name, p_avatar_id: 'fox' });
  if (profile.error) throw new Error(`Profile creation failed: ${profile.error.message}`);
  return { client, id: data.user.id, rooms: createRoomService(client) };
}

/** What a player's screen would currently show, fed only by the live connection. */
function watch(player, roomId) {
  const view = { snapshot: null, online: [], status: 'connecting', changes: 0 };
  view.disconnect = connectRoom(player.client, {
    roomId,
    playerId: player.id,
    heartbeat: () => player.rooms.heartbeat(roomId),
    onChange: async () => {
      view.changes += 1;
      view.snapshot = await player.rooms.snapshot(roomId).catch(() => view.snapshot);
    },
    onPresence: (ids) => (view.online = ids),
    onStatus: (status) => (view.status = status),
    onRemoved: () => {},
  });
  return view;
}

const views = [];
let host;
let roomId;
try {
  host = await guest(1);
  const friend = await guest(2);
  const outsider = await guest(3);

  const room = await host.rooms.create('tic-tac-toe');
  roomId = room.id;
  check('host creates a room', /^[A-HJ-NP-Z2-9]{6}$/.test(room.code));

  const hostView = watch(host, roomId);
  views.push(hostView);
  check('host connects to the private channel', await waitFor(() => hostView.status === 'connected'));
  await new Promise((r) => setTimeout(r, 3000)); // let row changes start flowing

  await friend.rooms.join(room.code.toLowerCase());
  check('second player joins', true);
  check('host sees the join in real time', await waitFor(() => hostView.snapshot?.players.length === 2));

  const friendView = watch(friend, roomId);
  views.push(friendView);
  check('second player connects', await waitFor(() => friendView.status === 'connected'));
  check(
    'both players see each other online',
    await waitFor(() => hostView.online.length === 2 && friendView.online.length === 2),
  );

  await new Promise((r) => setTimeout(r, 3000));
  await friend.rooms.setReady(roomId, true);
  check(
    'ready status reaches the host',
    await waitFor(() => hostView.snapshot?.players.find((p) => p.playerId === friend.id)?.isReady),
  );

  const third = await refusal(outsider.rooms.join(room.code));
  check('third player is refused', third === 'ROOM_FULL', third);
  check('outsider cannot read the room', (await outsider.rooms.snapshot(roomId)) === null);

  const spy = watch(outsider, roomId);
  views.push(spy);
  await waitFor(() => spy.status !== 'connecting', 8000);
  check('outsider cannot join the channel', spy.status !== 'connected' && spy.online.length === 0, spy.status);

  const forced = await host.client.from('rooms').update({ status: 'playing' }).eq('id', roomId);
  check('direct writes are refused', forced.error?.code === '42501', forced.error?.message);

  await friendView.disconnect();
  check('host sees the disconnection', await waitFor(() => hostView.online.length === 1));
  check('a disconnected player keeps their seat', (await host.rooms.snapshot(roomId))?.players.length === 2);

  const back = watch(friend, roomId);
  views.push(back);
  check('player reconnects', await waitFor(() => hostView.online.length === 2 && back.snapshot?.players.length === 2));

  await friend.rooms.leave(roomId);
  check('host sees the player leave', await waitFor(() => hostView.snapshot?.players.length === 1));
} catch (error) {
  check('verification run', false, error.message);
} finally {
  for (const view of views) await view.disconnect();
  if (roomId) await host.rooms.leave(roomId).catch(() => {});
}

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
