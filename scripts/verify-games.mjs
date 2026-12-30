// Starts every game on the real project with two guests, checks both can read
// their view, then resigns. Needs all migrations and the deployed function.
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

async function guest(index) {
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await client.auth.signInAnonymously();
  if (error) throw new Error(`Anonymous sign-in failed: ${error.message}`);
  const name = `verify_${index}_${Math.random().toString(36).slice(2, 7)}`;
  const profile = await client.rpc('upsert_profile', { p_username: name, p_avatar_id: 'fox' });
  if (profile.error) throw new Error(`Profile creation failed: ${profile.error.message}`);
  return { client, rooms: createRoomService(client) };
}

const host = await guest(1);
const friend = await guest(2);
const catalog = await host.rooms.catalog();
let failures = 0;

for (const game of catalog) {
  let roomId;
  try {
    if (!game.isPlayable) throw new Error('not marked playable (is migration 3 applied?)');
    const room = await host.rooms.create(game.id);
    roomId = room.id;
    await friend.rooms.join(room.code);
    await host.rooms.setReady(roomId, true);
    await friend.rooms.setReady(roomId, true);
    const { error } = await host.client.functions.invoke('match', { body: { action: 'start', roomId } });
    if (error) {
      const reply = await error.context?.json?.().catch(() => null);
      throw new Error(reply?.error ?? reply?.message ?? error.message);
    }
    for (const player of [host, friend]) {
      const { match } = await player.rooms.snapshot(roomId);
      if (!match?.view) throw new Error('a player has no view');
    }
    const { match } = await host.rooms.snapshot(roomId);
    const resigned = await friend.client.rpc('resign_match', { p_session_id: match.id });
    if (resigned.error) throw new Error(resigned.error.message);
    console.log(`PASS  ${game.name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL  ${game.name}: ${error.message}`);
  } finally {
    if (roomId) {
      await friend.rooms.leave(roomId).catch(() => {});
      await host.rooms.leave(roomId).catch(() => {});
    }
  }
}

// Also from migration 3.
const board = await host.client.rpc('get_leaderboard', { p_game_id: null, p_sort: 'wins', p_min_played: 10 });
console.log(board.error ? `FAIL  leaderboard: ${board.error.message}` : 'PASS  leaderboard');
if (board.error) failures += 1;

console.log(failures === 0 ? '\nAll games start.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
