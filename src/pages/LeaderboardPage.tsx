import { useEffect, useState } from 'react';
import { Avatar } from '../components/avatars/avatars';
import { Card } from '../components/ui/Card';
import { Spinner } from '../components/ui/Spinner';
import { rooms } from '../features/rooms/roomsClient';
import { createStatsService, MIN_PLAYED_FOR_RATE, type Leader, type LeaderSort } from '../features/stats/statsService';
import { GAME_META } from '../games/meta';
import { describeError } from '../lib/errors';
import styles from './PlayPage.module.css';

export function LeaderboardPage() {
  const [gameId, setGameId] = useState('');
  const [sort, setSort] = useState<LeaderSort>('wins');
  const [leaders, setLeaders] = useState<Leader[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!rooms) return;
    let stale = false;
    setLeaders(null);
    setFailure(null);
    createStatsService(rooms.client)
      .leaderboard(gameId || null, sort)
      .then(
        (rows) => !stale && setLeaders(rows),
        (error: unknown) => !stale && setFailure(describeError(error)),
      );
    return () => {
      stale = true;
    };
  }, [gameId, sort]);

  return (
    <div className={styles.page}>
      <h1>Leaderboard</h1>
      <Card>
        <p>
          <label>
            Game{' '}
            <select value={gameId} onChange={(e) => setGameId(e.target.value)}>
              <option value="">All games</option>
              {Object.entries(GAME_META).map(([id, meta]) => (
                <option key={id} value={id}>{meta.name}</option>
              ))}
            </select>
          </label>{' '}
          <label>
            Rank by{' '}
            <select value={sort} onChange={(e) => setSort(e.target.value as LeaderSort)}>
              <option value="wins">Wins</option>
              <option value="win_rate">Win rate</option>
            </select>
          </label>
        </p>
        {sort === 'win_rate' && <p>Win rate ranks players with at least {MIN_PLAYED_FOR_RATE} matches.</p>}
        {failure && <p role="alert">{failure}</p>}
        {!leaders && !failure && <Spinner label="Counting wins…" />}
        {leaders?.length === 0 && <p>Nobody is on this board yet.</p>}
        {!!leaders?.length && (
          <table className={styles.table}>
            <thead>
              <tr><th>#</th><th>Player</th><th>Won</th><th>Played</th><th>Win rate</th></tr>
            </thead>
            <tbody>
              {leaders.map((l, i) => (
                <tr key={l.playerId}>
                  <td>{i + 1}</td>
                  <th scope="row">
                    <Avatar id={l.avatarId} size={24} /> {l.username}
                  </th>
                  <td>{l.wins}</td>
                  <td>{l.played}</td>
                  <td>{Math.round(l.winRate * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
