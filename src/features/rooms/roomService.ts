// Imported by the app and, as plain TypeScript, by scripts/verify-rooms.mjs:
// keep runtime imports out of this file.
import type { SupabaseClient } from '@supabase/supabase-js';

export type RoomStatus = 'waiting' | 'playing' | 'finished' | 'closed';

export interface Room {
  id: string;
  code: string;
  gameId: string;
  hostId: string;
  status: RoomStatus;
  options: Record<string, unknown>;
}

export interface CatalogGame {
  id: string;
  name: string;
  category: 'classic' | 'original';
  isPlayable: boolean;
}

export interface OpenRoom {
  id: string;
  code: string;
  gameId: string;
  status: RoomStatus;
}

export interface RoomPlayer {
  playerId: string;
  seat: 1 | 2;
  isReady: boolean;
  wantsRematch: boolean;
  username: string;
  avatarId: string;
}

export interface Match {
  id: string;
  gameId: string;
  status: 'active' | 'completed' | 'abandoned';
  /** Version of the view below; a move must quote it. */
  version: number;
  /** In seat order: the first moved first. */
  playerIds: [string, string];
  turnPlayerId: string | null;
  winnerId: string | null;
  endReason: 'rules' | 'resignation' | 'abandonment' | null;
  view: unknown;
}

export interface RoomSnapshot {
  room: Room;
  players: RoomPlayer[];
  /**
   * The latest match this player was in here. A waiting room has one only when
   * someone left after it finished.
   */
  match: Match | null;
}

interface RoomRow {
  id: string;
  code: string;
  game_id: string;
  host_id: string;
  status: RoomStatus;
  options?: Record<string, unknown>;
}

interface PlayerRow {
  player_id: string;
  seat: 1 | 2;
  is_ready: boolean;
  wants_rematch: boolean;
  profiles: { username: string; avatar_id: string } | null;
}

const toRoom = (row: RoomRow): Room => ({
  id: row.id,
  code: row.code,
  gameId: row.game_id,
  hostId: row.host_id,
  status: row.status,
  options: row.options ?? {},
});

export function createRoomService(client: SupabaseClient) {
  async function call(fn: string, args: Record<string, unknown>) {
    const { data, error } = await client.rpc(fn, args);
    if (error) throw error;
    return data as unknown;
  }

  async function latestMatch(roomId: string): Promise<Match | null> {
    // One query, so the session and the view are from the same instant.
    // RLS returns only this player's view row.
    const session = await client
      .from('game_sessions')
      .select('id, game_id, status, player_one_id, player_two_id, turn_player_id, winner_id, end_reason, game_views (view, version)')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (session.error) throw session.error;
    const s = session.data;
    const view = (s?.game_views as { view: unknown; version: number }[] | undefined)?.[0];
    if (!s || !view) return null;

    return {
      id: s.id,
      gameId: s.game_id,
      status: s.status,
      version: view.version,
      playerIds: [s.player_one_id, s.player_two_id],
      turnPlayerId: s.turn_player_id,
      winnerId: s.winner_id,
      endReason: s.end_reason,
      view: view.view,
    };
  }

  return {
    async create(gameId: string) {
      return toRoom((await call('create_room', { p_game_id: gameId })) as RoomRow);
    },
    async join(code: string) {
      return toRoom((await call('join_room', { p_code: code.trim().toUpperCase() })) as RoomRow);
    },
    async leave(roomId: string) {
      await call('leave_room', { p_room_id: roomId });
    },
    async setReady(roomId: string, ready: boolean) {
      await call('set_ready', { p_room_id: roomId, p_ready: ready });
    },
    async heartbeat(roomId: string) {
      await call('heartbeat', { p_room_id: roomId });
    },
    async catalog(): Promise<CatalogGame[]> {
      const { data, error } = await client
        .from('game_catalog')
        .select('id, name, category, is_playable')
        .order('sort_order');
      if (error) throw error;
      return data.map((g) => ({ id: g.id, name: g.name, category: g.category, isPlayable: g.is_playable }));
    },
    /** Rooms this player can go back to. RLS limits the list to their own. */
    async openRooms(): Promise<OpenRoom[]> {
      const { data, error } = await client
        .from('rooms')
        .select('id, code, game_id, status')
        .neq('status', 'closed')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data.map((r) => ({ id: r.id, code: r.code, gameId: r.game_id, status: r.status }));
    },
    async setOptions(roomId: string, options: Record<string, unknown>) {
      await call('set_room_options', { p_room_id: roomId, p_options: options });
    },
    async claimHost(roomId: string) {
      await call('claim_host', { p_room_id: roomId });
    },
    /** Null means the room is gone or this player is no longer in it. */
    async snapshot(roomId: string): Promise<RoomSnapshot | null> {
      // All at once: one wait, not one after another.
      const [room, players, match] = await Promise.all([
        client.from('rooms').select('id, code, game_id, host_id, status, options').eq('id', roomId).maybeSingle(),
        client
          .from('room_players')
          .select('player_id, seat, is_ready, wants_rematch, profiles (username, avatar_id)')
          .eq('room_id', roomId)
          .order('seat'),
        latestMatch(roomId),
      ]);
      if (room.error) throw room.error;
      if (!room.data) return null;
      if (players.error) throw players.error;

      const current = toRoom(room.data as RoomRow);

      return {
        match: current.status === 'closed' ? null : match,
        room: current,
        players: (players.data as unknown as PlayerRow[]).map((row) => ({
          playerId: row.player_id,
          seat: row.seat,
          isReady: row.is_ready,
          wantsRematch: row.wants_rematch,
          username: row.profiles?.username ?? 'Unknown player',
          avatarId: row.profiles?.avatar_id ?? 'fox',
        })),
      };
    },
  };
}

export type RoomService = ReturnType<typeof createRoomService>;
