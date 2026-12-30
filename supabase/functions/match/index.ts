// Deno entry point. Callers are identified by their own token. The service key,
// which Supabase provides to the function, is used only for the server_* calls.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { ENGINES } from '../_shared/games/registry.ts';
import { handleMatchRequest } from '../_shared/match/handler.ts';
import { createMatchService, MatchError, type MatchStore } from '../_shared/match/service.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey =
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, serviceKey, options);

async function call(fn: string, args: Record<string, unknown>) {
  const { data, error } = await admin.rpc(fn, args);
  if (!error) return data;
  // Codes raised by the database functions are upper-case words.
  if (/^[A-Z_]+$/.test(error.message)) throw new MatchError(error.message);
  throw error;
}

const store: MatchStore = {
  roomForStart: (roomId, userId) => call('server_room_for_start', { p_room_id: roomId, p_user_id: userId }),
  start: (m) =>
    call('server_start_match', {
      p_room_id: m.roomId,
      p_user_id: m.userId,
      p_players: m.players,
      p_state: m.state,
      p_turn: m.turn,
      p_views: m.views,
    }),
  load: (sessionId, userId) => call('server_load_match', { p_session_id: sessionId, p_user_id: userId }),
  commit: (m) =>
    call('server_commit_move', {
      p_session_id: m.sessionId,
      p_user_id: m.userId,
      p_expected_version: m.expectedVersion,
      p_action: m.action,
      p_is_public: m.isPublic,
      p_state: m.state,
      p_turn: m.turn,
      p_views: m.views,
      p_finished: m.finished,
      p_winner: m.winner,
    }),
};

const random = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32;
const matches = createMatchService(store, ENGINES, random);

Deno.serve((request) =>
  handleMatchRequest(
    request,
    (incoming) => {
      const authorization = incoming.headers.get('Authorization')!;
      const client = createClient(url, incoming.headers.get('apikey')!, {
        ...options,
        global: { headers: { Authorization: authorization } },
      });
      return {
        async userId() {
          const { data, error } = await client.auth.getUser(authorization.slice('Bearer '.length));
          return error ? null : data.user.id;
        },
        async room(roomId) {
          const { data, error } = await client.from('rooms').select('id, status').eq('id', roomId).maybeSingle();
          if (error) throw error;
          return data;
        },
      };
    },
    matches,
  ),
);
