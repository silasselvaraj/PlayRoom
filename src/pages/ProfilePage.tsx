import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Avatar } from '../components/avatars/avatars';
import { Card } from '../components/ui/Card';
import { Spinner } from '../components/ui/Spinner';
import { useIdentity } from '../features/identity/IdentityProvider';
import { rooms } from '../features/rooms/roomsClient';
import { createStatsService, type GameStats, type MatchRecord } from '../features/stats/statsService';
import { GAME_META } from '../games/meta';
import { describeError } from '../lib/errors';
import styles from './PlayPage.module.css';

const nameOf = (id: string) => GAME_META[id]?.name ?? id;
const RESULT = { win: 'Won', loss: 'Lost', draw: 'Drew' };

export function ProfilePage() {
  const { state } = useIdentity();
  const playerId = state.status === 'ready' ? state.profile.id : null;
  const [data, setData] = useState<{ stats: GameStats[]; history: MatchRecord[] } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!rooms || !playerId) return;
    const service = createStatsService(rooms.client);
    Promise.all([service.myStats(playerId), service.history(playerId)]).then(
      ([stats, history]) => setData({ stats, history }),
      (error: unknown) => setFailure(describeError(error)),
    );
  }, [playerId]);

  if (state.status !== 'ready') return null;
  const total = (key: 'played' | 'wins' | 'losses' | 'draws') => data?.stats.reduce((sum, s) => sum + s[key], 0) ?? 0;

  return (
    <div className={styles.page}>
      <h1>
        <Avatar id={state.profile.avatarId} size={48} /> {state.profile.username}
      </h1>
      <p>
        <Link to="/settings">Change name or avatar</Link>
      </p>
      {failure && <p role="alert">{failure}</p>}
      {!data && !failure && <Spinner label="Fetching your record…" />}
      {data && (
        <>
          <Card>
            <h2>Record</h2>
            <p>
              {total('played')} played · {total('wins')} won · {total('losses')} lost · {total('draws')} drawn
              {total('played') > 0 && ` · ${Math.round((100 * total('wins')) / total('played'))}% win rate`}
            </p>
            {data.stats.length > 0 && (
              <table className={styles.table}>
                <thead>
                  <tr><th>Game</th><th>Played</th><th>Won</th><th>Lost</th><th>Drawn</th></tr>
                </thead>
                <tbody>
                  {data.stats.map((s) => (
                    <tr key={s.gameId}>
                      <th scope="row">{nameOf(s.gameId)}</th>
                      <td>{s.played}</td><td>{s.wins}</td><td>{s.losses}</td><td>{s.draws}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          <Card>
            <h2>Match history</h2>
            {data.history.length === 0 && <p>No finished matches yet.</p>}
            <ul>
              {data.history.map((m) => (
                <li key={m.id}>
                  <strong>{RESULT[m.result]}</strong> {nameOf(m.gameId)} against {m.opponent}
                  {m.endReason !== 'rules' && ` (${m.endReason})`}, {new Date(m.playedAt).toLocaleDateString()}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
