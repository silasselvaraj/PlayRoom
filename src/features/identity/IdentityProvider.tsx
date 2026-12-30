import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { describeError } from '../../lib/errors';
import type { IdentityService, Profile } from './identityService';

export type IdentityState =
  | { status: 'unconfigured' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'guest' }
  | { status: 'ready'; profile: Profile };

interface Identity {
  state: IdentityState;
  save(username: string, avatarId: string): Promise<void>;
  signOut(): Promise<void>;
  retry(): void;
}

const IdentityContext = createContext<Identity | null>(null);

export function IdentityProvider({ service, children }: { service: IdentityService | null; children: ReactNode }) {
  const [state, setState] = useState<IdentityState>({ status: service ? 'loading' : 'unconfigured' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!service) return;
    let cancelled = false;
    setState({ status: 'loading' });
    service
      .restore()
      .then(({ profile }) => {
        if (!cancelled) setState(profile ? { status: 'ready', profile } : { status: 'guest' });
      })
      .catch((error: unknown) => {
        // Never fall through to "guest": that could replace an existing identity.
        console.error('Could not restore the session', error);
        if (!cancelled) setState({ status: 'error', message: describeError(error) });
      });
    const unsubscribe = service.onSignedOut(() => setState({ status: 'guest' }));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [service, attempt]);

  const save = useCallback(
    async (username: string, avatarId: string) => {
      if (!service) throw new Error('Supabase is not configured');
      const profile = await service.save(username, avatarId);
      setState({ status: 'ready', profile });
    },
    [service],
  );

  const signOut = useCallback(async () => {
    if (!service) return;
    await service.signOut();
    setState({ status: 'guest' });
  }, [service]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo(() => ({ state, save, signOut, retry }), [state, save, signOut, retry]);
  return <IdentityContext.Provider value={value}>{children}</IdentityContext.Provider>;
}

export function useIdentity(): Identity {
  const identity = useContext(IdentityContext);
  if (!identity) throw new Error('useIdentity must be used inside IdentityProvider');
  return identity;
}
