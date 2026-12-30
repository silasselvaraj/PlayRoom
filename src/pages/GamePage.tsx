import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { RULES } from '../../supabase/functions/_shared/games/rules.ts';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { rooms, useAttempt } from '../features/rooms/roomsClient';
import { GameArt } from '../games/GameArt';
import { GAME_META } from '../games/meta';
import { NotFoundPage } from './NotFoundPage';
import styles from './PlayPage.module.css';

export function GamePage() {
  const { gameId = '' } = useParams();
  const navigate = useNavigate();
  const attempt = useAttempt();
  const [busy, setBusy] = useState(false);
  const meta = Object.hasOwn(GAME_META, gameId) ? GAME_META[gameId] : undefined;
  if (!meta) return <NotFoundPage />;

  async function create() {
    setBusy(true);
    await attempt(async () => navigate(`/room/${(await rooms!.service.create(gameId)).id}`));
    setBusy(false);
  }

  return (
    <div className={styles.page}>
      <p>
        <Link to="/play">← All games</Link>
      </p>
      <Card>
        <GameArt id={gameId} className={styles.banner} />
        <h1>{meta.name}</h1>
        <p>{meta.blurb}</p>
        <p>
          {meta.category === 'classic' ? 'Classic' : 'Playroom original'} · 2 players · {meta.difficulty} · about{' '}
          {meta.minutes} minutes
        </p>
        <Button busy={busy} disabled={!rooms} onClick={create}>
          Open a {meta.name} room
        </Button>
      </Card>
      <Card>
        <h2>How to play</h2>
        <ul>
          {RULES[gameId]?.map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
      </Card>
    </div>
  );
}
