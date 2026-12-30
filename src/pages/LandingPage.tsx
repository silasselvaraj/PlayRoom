import { Navigate, useNavigate } from 'react-router';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Spinner } from '../components/ui/Spinner';
import { IdentityForm } from '../features/identity/IdentityForm';
import { useIdentity } from '../features/identity/IdentityProvider';
import { TableArt } from './TableArt';
import styles from './LandingPage.module.css';

export function LandingPage() {
  const { state, save, retry } = useIdentity();
  const navigate = useNavigate();

  if (state.status === 'ready') return <Navigate to="/play" replace />;

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <h1>
          Two Players. One Room. <em>Endless Ways to Play.</em>
        </h1>
        <p className={styles.lead}>
          A game lounge for two. Pick a name and a face, no email or password needed.
        </p>
        <TableArt className={styles.art} />
      </section>

      <Card className={styles.join}>
        <h2>Take a seat</h2>
        {state.status === 'loading' && <Spinner label="Looking for your seat…" />}
        {state.status === 'error' && (
          <div role="alert">
            <p>{state.message}</p>
            <Button variant="secondary" onClick={retry}>
              Try again
            </Button>
          </div>
        )}
        {state.status === 'unconfigured' && (
          <p role="alert" className={styles.notice}>
            PLAYROOM is not connected to its server yet. Add <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to{' '}
            <code>.env.local</code> and restart, as described in <code>SUPABASE_SETUP.md</code>.
          </p>
        )}
        {(state.status === 'guest' || state.status === 'unconfigured') && (
          <>
            <IdentityForm
              submitLabel="Enter the playroom"
              disabled={state.status === 'unconfigured'}
              onSubmit={async (name, avatar) => {
                await save(name, avatar);
                navigate('/play');
              }}
            />
            <p className={styles.fineprint}>
              Your guest identity is kept in this browser. Clearing site data loses it for good.
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
