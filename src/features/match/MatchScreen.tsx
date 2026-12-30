import { Suspense, useState } from 'react';
import { Avatar } from '../../components/avatars/avatars';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { RULES } from '../../../supabase/functions/_shared/games/rules.ts';
import { GAME_UIS } from '../../games/registry';
import type { Match, RoomSnapshot } from '../rooms/roomService';
import styles from './MatchScreen.module.css';

export interface MatchScreenProps {
  snapshot: RoomSnapshot & { match: Match };
  meId: string;
  online: string[];
  connected: boolean;
  gameName: string;
  onMove: (move: unknown) => Promise<unknown>;
  onResign: () => Promise<unknown>;
  onClaim: () => Promise<unknown>;
  onRematch: () => Promise<unknown>;
  onLeave: () => Promise<unknown>;
  /** Set once the opponent has left, to return to the lobby and wait for another. */
  onStay?: () => void;
}

export function MatchScreen(props: MatchScreenProps) {
  const { snapshot, meId, online, connected } = props;
  const { match, players } = snapshot;
  const [sending, setSending] = useState(false);
  const [dialog, setDialog] = useState<'resign' | 'rules' | null>(null);

  const ui = GAME_UIS[match.gameId];
  const active = match.status === 'active';
  const seat = match.playerIds[0] === meId ? 0 : 1;
  // Someone who joins after the match is not this match's opponent.
  const opponent = players.find((p) => p.playerId !== meId && match.playerIds.includes(p.playerId));
  const opponentAway = !opponent || !online.includes(opponent.playerId);
  const me = players.find((p) => p.playerId === meId);
  const canMove = active && connected && !sending;
  const myTurn = active && match.turnPlayerId === meId;

  const run = async (action: () => Promise<unknown>) => {
    setSending(true);
    try {
      await action();
    } finally {
      setSending(false);
    }
  };

  const headline = active
    ? match.turnPlayerId === null
      ? 'Make your move'
      : match.turnPlayerId === meId
      ? 'Your turn'
      : `${opponent?.username ?? 'Opponent'}'s turn`
    : match.status === 'abandoned'
      ? 'Match abandoned'
      : match.winnerId === null
        ? "It's a draw"
        : match.winnerId === meId
          ? 'You win!'
          : 'You lose';
  const reason =
    match.endReason === 'resignation'
      ? 'By resignation.'
      : match.endReason === 'abandonment'
        ? 'A player did not come back.'
        : null;

  return (
    <div className={styles.match}>
      <Card className={styles.bar}>
        {match.playerIds.map((id) => {
          const player = players.find((p) => p.playerId === id);
          return (
            <div key={id} className={`${styles.player} ${match.turnPlayerId === id ? styles.turn : ''}`}>
              <Avatar id={player?.avatarId ?? 'fox'} size={44} />
              <span>
                <strong>
                  {player?.username ?? 'Opponent'}
                  {id === meId ? ' (you)' : ''}
                </strong>
                <small className={online.includes(id) ? styles.online : styles.offline}>
                  {!player ? 'Left the room' : online.includes(id) ? 'Connected' : 'Disconnected'}
                </small>
              </span>
            </div>
          );
        })}
      </Card>

      <h1 className={`${styles.headline} ${!active && match.winnerId === meId ? styles.won : ''}`} role="status">
        {headline}
      </h1>
      {reason && <p>{reason}</p>}
      {!active && !opponent && <p>Your opponent has left the room.</p>}
      {active && opponentAway && (
        <p role="alert">
          Your opponent is disconnected. The match waits for them; after two minutes you may claim the win.
        </p>
      )}

      {ui ? (
        <Suspense fallback={<Spinner label="Setting up the board…" />}>
          <ui.Board
            view={match.view as never}
            seat={seat}
            canMove={canMove}
            myTurn={myTurn}
            onMove={(move) => void run(() => props.onMove(move))}
          />
        </Suspense>
      ) : (
        <p role="alert">This version of PLAYROOM cannot show this game. Reload the page.</p>
      )}

      <div className={styles.actions}>
        <Button variant="quiet" onClick={() => setDialog('rules')}>
          How to play
        </Button>
        {active ? (
          <>
            {opponentAway && (
              <Button variant="secondary" disabled={sending} onClick={() => run(props.onClaim)}>
                Claim the win
              </Button>
            )}
            <Button variant="quiet" onClick={() => setDialog('resign')}>
              Resign
            </Button>
          </>
        ) : (
          <>
            {opponent && (
              <Button busy={sending} disabled={me?.wantsRematch && !opponent.wantsRematch} onClick={() => run(props.onRematch)}>
                {me?.wantsRematch && !opponent.wantsRematch ? 'Waiting for opponent…' : 'Rematch'}
              </Button>
            )}
            {props.onStay && (
              <Button onClick={props.onStay}>Wait for a new opponent</Button>
            )}
            <Button variant="secondary" onClick={() => run(props.onLeave)}>
              Back to the playroom
            </Button>
          </>
        )}
      </div>
      {!active && opponent?.wantsRematch && !me?.wantsRematch && <p>{opponent.username} wants a rematch.</p>}

      <Modal
        open={dialog === 'resign' && active}
        title="Resign this match?"
        onClose={() => setDialog(null)}
        actions={
          <>
            <Button variant="quiet" onClick={() => setDialog(null)}>
              Keep playing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDialog(null);
                void run(props.onResign);
              }}
            >
              Resign
            </Button>
          </>
        }
      >
        <p>Your opponent will be recorded as the winner.</p>
      </Modal>
      <Modal
        open={dialog === 'rules'}
        title={`How to play ${props.gameName}`}
        onClose={() => setDialog(null)}
        actions={<Button onClick={() => setDialog(null)}>Got it</Button>}
      >
        <ul>
          {RULES[match.gameId]?.map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
      </Modal>
    </div>
  );
}
