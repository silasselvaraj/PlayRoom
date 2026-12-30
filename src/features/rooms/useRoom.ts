import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { describeError } from '../../lib/errors';
import { applyUpdate, isOlder, updateFromRows, type MatchUpdate, type SessionRow, type ViewRow } from './matchUpdate';
import { connectRoom, type ConnectionStatus } from './roomConnection';
import type { RoomService, RoomSnapshot } from './roomService';

export interface LiveRoom {
  snapshot: RoomSnapshot | null;
  online: string[];
  status: ConnectionStatus;
  /** True once the room is gone or this player is no longer a member. */
  removed: boolean;
  error: string | null;
  /** Resolves once the newest snapshot has been applied or has failed. */
  refresh: () => Promise<void>;
  /** Shows a position that arrived ahead of the reload. */
  apply: (update: MatchUpdate) => void;
}

export function useRoom(client: SupabaseClient, service: RoomService, roomId: string, playerId: string): LiveRoom {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [online, setOnline] = useState<string[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  const newest = useRef<Promise<void>>(Promise.resolve());

  const rows = useRef<{ session: SessionRow | null; view: ViewRow | null }>({ session: null, view: null });

  const apply = useCallback((update: MatchUpdate) => {
    setSnapshot((current) => {
      if (!current?.match) return current;
      const match = applyUpdate(current.match, update);
      return match === current.match ? current : { ...current, match };
    });
  }, []);

  const refresh = useCallback(() => {
    // Only the newest request may apply, so a slow reply cannot undo a newer one.
    const request = ++latest.current;
    // A superseded request waits for the one that replaced it, so callers never
    // carry on with an older view.
    const superseded = () => (newest.current === mine ? undefined : newest.current);
    const mine: Promise<void> = service.snapshot(roomId).then(
      (next) => {
        if (request !== latest.current) return superseded();
        setError(null);
        if (next) {
          // A reload that started before a pushed move must not undo it.
          setSnapshot((current) => {
            const shown = current?.match;
            const stale = shown && next.match?.id === shown.id && isOlder(next.match, shown);
            return stale ? { ...next, match: shown } : next;
          });
        }
        else setRemoved(true);
      },
      (failure: unknown) => {
        console.warn('Could not load the room', failure);
        if (request !== latest.current) return superseded();
        setError(describeError(failure));
      },
    );
    newest.current = mine;
    return mine;
  }, [service, roomId]);

  useEffect(() => {
    setSnapshot(null);
    setRemoved(false);
    refresh();
    const disconnect = connectRoom(client, {
      roomId,
      playerId,
      heartbeat: () => service.heartbeat(roomId),
      onChange: refresh,
      onMatchRow: (row) => {
        if ('session' in row) rows.current.session = row.session;
        else rows.current.view = row.view;
        const { session, view } = rows.current;
        if (!session) return;
        setSnapshot((current) => {
          if (!current?.match) return current;
          const update = updateFromRows(current.match, session, view);
          const match = update ? applyUpdate(current.match, update) : current.match;
          return match === current.match ? current : { ...current, match };
        });
      },
      onPresence: setOnline,
      onStatus: setStatus,
      onRemoved: () => setRemoved(true),
    });
    // Catch up after sleep or lost signal.
    const wake = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      latest.current += 1;
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', wake);
      void disconnect();
    };
  }, [client, service, roomId, playerId, refresh]);

  return { snapshot, online, status, removed, error, refresh, apply };
}
