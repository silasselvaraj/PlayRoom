// Imported by the app and, as plain TypeScript, by scripts/verify-rooms.mjs:
// keep runtime imports out of this file.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { SessionRow, ViewRow } from './matchUpdate';

export const HEARTBEAT_MS = 15_000;

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting';

export interface RoomConnectionOptions {
  roomId: string;
  playerId: string;
  heartbeat: () => Promise<void>;
  /** Something about the room may have changed: fetch it again. */
  onChange: () => void;
  /** A match row as it arrived, so the board can move before the reload ends. */
  onMatchRow?: (row: { session: SessionRow } | { view: ViewRow }) => void;
  onPresence: (onlinePlayerIds: string[]) => void;
  onStatus: (status: ConnectionStatus) => void;
  /** The server no longer counts this player as a member. */
  onRemoved: () => void;
}

/**
 * One private channel per room carries both row changes and presence. Presence
 * only drives the indicator; the heartbeat is what the server trusts.
 * Returns a function that disconnects.
 */
export function connectRoom(client: SupabaseClient, options: RoomConnectionOptions): () => Promise<void> {
  const { roomId, playerId } = options;
  const topic = `room:${roomId}`;
  let closed = false;
  let channel: ReturnType<SupabaseClient['channel']> | null = null;

  const changed = () => {
    if (!closed) options.onChange();
  };

  const beat = () => {
    void options.heartbeat().catch((error: { message?: string }) => {
      if (closed) return;
      if (error.message === 'NOT_IN_ROOM') options.onRemoved();
      else console.warn('Heartbeat failed', error);
    });
  };

  async function open() {
    // A channel left over from a previous mount would be handed back as is.
    for (const old of client.getChannels()) {
      if (old.topic === `realtime:${topic}`) await client.removeChannel(old);
    }
    await client.realtime.setAuth();
    if (closed) return;

    const next = client.channel(topic, { config: { private: true, presence: { key: playerId } } });
    channel = next;
    next
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` }, changed)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_players', filter: `room_id=eq.${roomId}` },
        changed,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_sessions', filter: `room_id=eq.${roomId}` },
        (change: { new: object }) => {
          if (!closed && change?.new && 'id' in change.new) options.onMatchRow?.({ session: change.new as SessionRow });
          changed();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_views', filter: `player_id=eq.${playerId}` },
        (change: { new: object }) => {
          if (!closed && change?.new && 'session_id' in change.new) options.onMatchRow?.({ view: change.new as ViewRow });
          changed();
        },
      )
      // Row changes start flowing slightly after the join; fetch again then.
      .on('system', {}, (message: { extension?: string; status?: string }) => {
        if (message.extension === 'postgres_changes' && message.status === 'ok') changed();
      })
      .on('presence', { event: 'sync' }, () => {
        if (!closed) options.onPresence(Object.keys(next.presenceState()));
      })
      .subscribe((status, error) => {
        if (closed) return;
        if (status === 'SUBSCRIBED') {
          options.onStatus('connected');
          void next.track({ at: Date.now() });
          changed();
        } else {
          console.warn('Room channel', status, error ?? '');
          options.onStatus('reconnecting');
          options.onPresence([]);
        }
      });
  }

  options.onStatus('connecting');
  beat();
  const timer = setInterval(beat, HEARTBEAT_MS);
  void open().catch((error) => {
    console.warn('Could not open the room channel', error);
    if (!closed) options.onStatus('reconnecting');
  });

  return async () => {
    closed = true;
    clearInterval(timer);
    if (channel) await client.removeChannel(channel);
  };
}
