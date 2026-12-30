import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { useIdentity } from '../features/identity/IdentityProvider';
import { Lobby } from '../features/lobby/Lobby';
import { GAME_UIS } from '../games/registry';
import { MatchScreen } from '../features/match/MatchScreen';
import type { CatalogGame } from '../features/rooms/roomService';
import { rooms, useAttempt } from '../features/rooms/roomsClient';
import { useRoom } from '../features/rooms/useRoom';

/** Matches the server's host-recovery window. */
const HOST_AWAY_MS = 90_000;

export function RoomPage() {
  const { roomId = '' } = useParams();
  const { state } = useIdentity();
  if (state.status !== 'ready' || !rooms) return null;
  return <Room key={roomId} {...rooms} roomId={roomId} playerId={state.profile.id} />;
}

function Room({ client, service, matches, roomId, playerId }: NonNullable<typeof rooms> & { roomId: string; playerId: string }) {
  const { snapshot, online, status, removed, error, refresh, apply } = useRoom(client, service, roomId, playerId);
  const attempt = useAttempt();
  const toast = useToast();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const [games, setGames] = useState<CatalogGame[]>([]);
  const [hostAway, setHostAway] = useState(false);

  useEffect(() => {
    service.catalog().then(setGames, (failure) => console.warn('Could not load the games', failure));
  }, [service]);

  // The match this screen has been showing, so its result outlives an opponent leaving.
  const shownMatch = useRef<string | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);

  const hostId = snapshot?.room.hostId;
  const hostOffline = hostId !== undefined && hostId !== playerId && !online.includes(hostId);
  useEffect(() => {
    setHostAway(false);
    if (!hostOffline || status !== 'connected') return;
    const timer = window.setTimeout(() => setHostAway(true), HOST_AWAY_MS);
    return () => window.clearTimeout(timer);
  }, [hostOffline, status]);

  if (removed || snapshot?.room.status === 'closed') {
    return (
      <Card>
        <h1>This room is closed</h1>
        <p>It may have expired, or you are no longer seated in it.</p>
        <Link to="/play">Back to the playroom</Link>
      </Card>
    );
  }
  if (!snapshot) {
    return error ? (
      <Card role="alert">
        <p>{error}</p>
        <Button onClick={refresh}>Try again</Button>
      </Card>
    ) : (
      <Spinner label="Opening the room…" />
    );
  }

  const game = games.find((g) => g.id === snapshot.room.gameId);
  const invite = `${window.location.origin}/join/${snapshot.room.code}`;

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(invite);
      toast('Invite link copied.', 'success');
    } catch {
      toast(`Copy this link: ${invite}`);
    }
  }

  // Refresh after every action, whether it worked or not. Controls stay locked until the
  // new view arrives, so a quick second click cannot act on the old one.
  const act = (action: () => Promise<unknown>) => attempt(action).finally(refresh);
  const { match } = snapshot;
  // A move that returns its new position unlocks at once; the reload only confirms it.
  const play = async (sessionId: string, version: number, move: unknown) => {
    let shown = false;
    await attempt(async () => {
      const update = await matches.move(sessionId, version, move);
      if (update) {
        apply(update);
        shown = true;
      }
    });
    const reload = refresh();
    if (!shown) await reload;
  };

  const inMatch = snapshot.room.status !== 'waiting';
  if (match && inMatch) shownMatch.current = match.id;
  if (match && (inMatch || (match.id === shownMatch.current && match.id !== dismissed))) {
    return (
      <>
        {status === 'reconnecting' && <p role="alert">Connection lost. Reconnecting…</p>}
        {error && <p role="alert">{error}</p>}
        <MatchScreen
          key={match.id}
          snapshot={{ ...snapshot, match }}
          meId={playerId}
          online={online}
          connected={status === 'connected'}
          gameName={game?.name ?? 'this game'}
          onMove={(move) => play(match.id, match.version, move)}
          onResign={() => act(() => matches.resign(match.id))}
          onClaim={() => act(() => matches.claimAbandonment(match.id))}
          onRematch={() =>
            act(async () => {
              // The second player to ask starts it.
              if (await matches.requestRematch(roomId)) await matches.start(roomId);
            })
          }
          onStay={inMatch ? undefined : () => setDismissed(match.id)}
          onLeave={() => act(async () => (await service.leave(roomId), navigate('/play')))}
        />
      </>
    );
  }

  return (
    <>
      {status === 'reconnecting' && <p role="alert">Connection lost. Reconnecting…</p>}
      {error && <p role="alert">{error}</p>}
      <Lobby
        snapshot={snapshot}
        meId={playerId}
        online={online}
        gameName={game?.name ?? 'Loading…'}
        playable={game?.isPlayable ?? false}
        hostAway={hostAway}
        options={GAME_UIS[snapshot.room.gameId]?.options}
        onOptions={(options) => act(() => service.setOptions(roomId, options))}
        onReady={(ready) => attempt(async () => (await service.setReady(roomId, ready), refresh()))}
        onStart={() => act(() => matches.start(roomId))}
        onClaimHost={() => attempt(async () => (await service.claimHost(roomId), refresh()))}
        onCopyInvite={copyInvite}
        onLeave={() => setLeaving(true)}
      />
      <Modal
        open={leaving}
        title="Leave this room?"
        onClose={() => setLeaving(false)}
        actions={
          <>
            <Button variant="quiet" onClick={() => setLeaving(false)}>
              Stay
            </Button>
            <Button
              variant="danger"
              onClick={() => attempt(async () => (await service.leave(roomId), navigate('/play')))}
            >
              Leave room
            </Button>
          </>
        }
      >
        <p>Your seat becomes free for someone else.</p>
      </Modal>
    </>
  );
}
