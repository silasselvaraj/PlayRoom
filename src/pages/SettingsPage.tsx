import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { IdentityForm } from '../features/identity/IdentityForm';
import { useIdentity } from '../features/identity/IdentityProvider';
import { describeError } from '../lib/errors';
import styles from './SettingsPage.module.css';

export function SettingsPage() {
  const { state, save, signOut } = useIdentity();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  if (state.status !== 'ready') return null;
  const { profile } = state;

  async function leave() {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Sign out failed', error);
      setConfirming(false);
      toast(describeError(error), 'error');
    }
  }

  return (
    <div className={styles.page}>
      <h1>Settings</h1>
      <Card>
        <h2>Your player</h2>
        <IdentityForm
          initialName={profile.username}
          initialAvatar={profile.avatarId}
          submitLabel="Save changes"
          onSubmit={async (name, avatar) => {
            await save(name, avatar);
            toast('Profile saved.', 'success');
          }}
        />
      </Card>
      <Card>
        <h2>Guest session</h2>
        <p>
          Ending the session removes this identity from this browser. A guest identity cannot be recovered, and your
          username stays reserved.
        </p>
        <Button variant="secondary" onClick={() => setConfirming(true)}>
          End guest session
        </Button>
      </Card>
      <Modal
        open={confirming}
        title="End this guest session?"
        onClose={() => setConfirming(false)}
        actions={
          <>
            <Button variant="quiet" onClick={() => setConfirming(false)}>
              Keep playing
            </Button>
            <Button variant="danger" onClick={leave}>
              End session
            </Button>
          </>
        }
      >
        <p>
          You will lose access to <strong>{profile.username}</strong> and its statistics for good.
        </p>
      </Modal>
    </div>
  );
}
