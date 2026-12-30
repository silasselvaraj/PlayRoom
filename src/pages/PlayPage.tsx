import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { TextField } from '../components/ui/TextField';
import { useIdentity } from '../features/identity/IdentityProvider';
import type { OpenRoom } from '../features/rooms/roomService';
import { rooms, useAttempt } from '../features/rooms/roomsClient';
import { GameLibrary } from '../features/library/GameLibrary';
import { createStatsService } from '../features/stats/statsService';
import { GAME_META } from '../games/meta';
import { describeError } from '../lib/errors';
import styles from './PlayPage.module.css';

export function PlayPage() {
  const { state } = useIdentity();
  if (state.status !== 'ready') return null;
  return (
    <div className={styles.page}>
      <h1>You're in, {state.profile.username}</h1>
      {rooms && <RoomDesk service={rooms.service} playerId={state.profile.id} />}
    </div>
  );
}

function RoomDesk({ service, playerId }: { service: NonNullable<typeof rooms>['service']; playerId: string }) {
  const navigate = useNavigate();
  const attempt = useAttempt();
  const [open, setOpen] = useState<OpenRoom[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [failure, setFailure] = useState<string | null>(null);
  const [code, setCode] = useState('');

  useEffect(() => {
    service.openRooms().then(setOpen, (error: unknown) => setFailure(describeError(error)));
    // Recently played is a convenience; the library works without it.
    createStatsService(rooms!.client)
      .history(playerId)
      .then((matches) => setRecent([...new Set(matches.map((m) => m.gameId))]))
      .catch((error: unknown) => console.warn(error));
  }, [service, playerId]);

  function join(event: FormEvent) {
    event.preventDefault();
    void attempt(async () => navigate(`/room/${(await service.join(code)).id}`));
  }

  const nameOf = (id: string) => GAME_META[id]?.name ?? id;

  return (
    <>
      {open.length > 0 && (
        <Card>
          <h2>Your open rooms</h2>
          {open.map((room) => (
            <p key={room.id}>
              <Link to={`/room/${room.id}`}>
                Return to {nameOf(room.gameId)}, room {room.code}
              </Link>
            </p>
          ))}
        </Card>
      )}
      <Card>
        <h2>Join a friend</h2>
        <form className={styles.join} onSubmit={join}>
          <TextField
            label="Room code"
            value={code}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <Button type="submit" variant="secondary" disabled={code.trim().length !== 6}>
            Join room
          </Button>
        </form>
      </Card>
      {failure && <p role="alert">{failure}</p>}
      <GameLibrary recent={recent} />
    </>
  );
}
