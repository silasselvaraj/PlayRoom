import { useState, type FormEvent } from 'react';
import { AVATARS, AVATAR_IDS, Avatar } from '../../components/avatars/avatars';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { describeError } from '../../lib/errors';
import { USERNAME_MAX, usernameError } from './username';
import styles from './IdentityForm.module.css';

interface IdentityFormProps {
  initialName?: string;
  initialAvatar?: string;
  submitLabel: string;
  disabled?: boolean;
  onSubmit: (username: string, avatarId: string) => Promise<void>;
}

export function IdentityForm({ initialName = '', initialAvatar, submitLabel, disabled, onSubmit }: IdentityFormProps) {
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState(initialAvatar ?? AVATAR_IDS[0]!);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = usernameError(name);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      await onSubmit(name.trim(), avatar);
    } catch (failure) {
      console.error('Could not save the profile', failure);
      setError(describeError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <TextField
        label="Username"
        value={name}
        maxLength={USERNAME_MAX}
        autoComplete="nickname"
        hint="This is what your opponent sees."
        error={error}
        onChange={(event) => {
          setName(event.target.value);
          setError(null);
        }}
      />
      <fieldset className={styles.avatars}>
        <legend>Avatar</legend>
        {AVATAR_IDS.map((id) => (
          <label key={id} className={styles.option}>
            <input
              type="radio"
              name="avatar"
              className="visually-hidden"
              value={id}
              checked={avatar === id}
              onChange={() => setAvatar(id)}
            />
            <Avatar id={id} size={52} />
            <span className="visually-hidden">{AVATARS[id]!.label}</span>
          </label>
        ))}
      </fieldset>
      <Button type="submit" busy={busy} disabled={disabled} className={styles.submit}>
        {submitLabel}
      </Button>
    </form>
  );
}
