import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Card } from '../components/ui/Card';
import { Spinner } from '../components/ui/Spinner';
import { IdentityForm } from '../features/identity/IdentityForm';
import { useIdentity } from '../features/identity/IdentityProvider';
import { rooms } from '../features/rooms/roomsClient';
import { describeError } from '../lib/errors';

/** Target of an invitation link. New visitors pick a name first, then join. */
export function JoinPage() {
  const { code = '' } = useParams();
  const { state, save, retry } = useIdentity();
  const navigate = useNavigate();
  const [failure, setFailure] = useState<string | null>(null);
  const ready = state.status === 'ready';

  useEffect(() => {
    if (!ready || !rooms) return;
    // join_room is idempotent for members, so running twice is harmless.
    rooms.service.join(code).then(
      (room) => navigate(`/room/${room.id}`, { replace: true }),
      (error: unknown) => setFailure(describeError(error)),
    );
  }, [ready, code, navigate]);

  return (
    <Card style={{ maxWidth: '32rem', marginInline: 'auto' }}>
      <h1>Room {code.toUpperCase()}</h1>
      {failure && (
        <>
          <p role="alert">{failure}</p>
          <Link to="/">Back to PLAYROOM</Link>
        </>
      )}
      {!failure && (state.status === 'loading' || ready) && <Spinner label="Joining the room…" />}
      {state.status === 'error' && (
        <p role="alert">
          {state.message}{' '}
          <button type="button" onClick={retry}>
            Try again
          </button>
        </p>
      )}
      {state.status === 'unconfigured' && <p role="alert">PLAYROOM is not connected to its server.</p>}
      {state.status === 'guest' && (
        <>
          <p>You have been invited. Choose a name and avatar to sit down.</p>
          <IdentityForm submitLabel="Join the room" onSubmit={save} />
        </>
      )}
    </Card>
  );
}
