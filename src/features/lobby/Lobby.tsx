import { useState } from 'react';
import { Avatar } from '../../components/avatars/avatars';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { GameOption } from '../../games/types';
import type { RoomSnapshot } from '../rooms/roomService';
import styles from './Lobby.module.css';

export interface LobbyProps {
  snapshot: RoomSnapshot;
  meId: string;
  online: string[];
  gameName: string;
  playable: boolean;
  /** True once the host has been offline long enough to be replaced. */
  hostAway: boolean;
  options?: GameOption[];
  onOptions?: (options: Record<string, unknown>) => Promise<unknown>;
  onReady: (ready: boolean) => Promise<unknown>;
  onStart: () => Promise<unknown>;
  onClaimHost: () => Promise<unknown>;
  onCopyInvite: () => void;
  onLeave: () => void;
}

export function Lobby(props: LobbyProps) {
  const { snapshot, meId, online, playable } = props;
  const { room, players } = snapshot;
  const [busy, setBusy] = useState(false);
  const me = players.find((p) => p.playerId === meId);
  const isHost = room.hostId === meId;

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  // The server checks host, readiness and availability again on start.
  const blocker = !playable
    ? 'This game cannot be started yet.'
    : players.length < 2
      ? 'Waiting for a second player.'
      : !players.every((p) => online.includes(p.playerId))
        ? 'Waiting for both players to be connected.'
        : !players.every((p) => p.isReady)
          ? 'Both players need to be ready.'
          : null;

  return (
    <Card className={styles.lobby}>
      <p className={styles.game}>{props.gameName}</p>
      <h1>
        Room <span className={styles.code}>{room.code}</span>
      </h1>
      <Button variant="secondary" onClick={props.onCopyInvite}>
        Copy invite link
      </Button>

      <ul className={styles.seats}>
        {[1, 2].map((seat) => {
          const player = players.find((p) => p.seat === seat);
          if (!player) {
            return (
              <li key={seat} className={`${styles.seat} ${styles.empty}`}>
                Empty seat. Share the code or link.
              </li>
            );
          }
          const connected = online.includes(player.playerId);
          return (
            <li key={seat} className={styles.seat}>
              <Avatar id={player.avatarId} size={72} />
              <strong>
                {player.username}
                {player.playerId === meId ? ' (you)' : ''}
              </strong>
              {player.playerId === room.hostId && <span className={styles.badge}>Host</span>}
              <span className={connected ? styles.online : styles.offline}>
                {connected ? 'Connected' : 'Disconnected'}
              </span>
              <span className={player.isReady ? styles.ready : undefined}>
                {player.isReady ? 'Ready ✓' : 'Not ready'}
              </span>
            </li>
          );
        })}
      </ul>

      {props.options?.map((option) => (
        <label key={option.key} className={styles.option}>
          {option.label}{' '}
          <select
            value={String(room.options[option.key] ?? option.choices[0]!.value)}
            disabled={!isHost || busy}
            onChange={(event) => {
              const choice = option.choices.find((c) => String(c.value) === event.target.value)!;
              void run(() => props.onOptions!({ ...room.options, [option.key]: choice.value }));
            }}
          >
            {option.choices.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </select>
        </label>
      ))}

      <div className={styles.actions}>
        {me && (
          <Button
            variant={me.isReady ? 'secondary' : 'primary'}
            busy={busy}
            onClick={() => run(() => props.onReady(!me.isReady))}
          >
            {me.isReady ? 'Cancel ready' : "I'm ready"}
          </Button>
        )}
        {isHost && (
          <Button disabled={blocker !== null} busy={busy} onClick={() => run(props.onStart)}>
            Start match
          </Button>
        )}
        {!isHost && props.hostAway && (
          <Button variant="secondary" busy={busy} onClick={() => run(props.onClaimHost)}>
            Take over as host
          </Button>
        )}
        <Button variant="quiet" onClick={props.onLeave}>
          Leave room
        </Button>
      </div>
      <p role="status">{blocker ?? (isHost ? 'Ready when you are.' : 'Waiting for the host to start.')}</p>
    </Card>
  );
}
