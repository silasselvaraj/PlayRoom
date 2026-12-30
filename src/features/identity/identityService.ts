import type { SupabaseClient } from '@supabase/supabase-js';

export interface Profile {
  id: string;
  username: string;
  avatarId: string;
}

interface ProfileRow {
  id: string;
  username: string;
  avatar_id: string;
}

const toProfile = (row: ProfileRow): Profile => ({
  id: row.id,
  username: row.username,
  avatarId: row.avatar_id,
});

export interface IdentityService {
  /** The stored session's user, without creating one. */
  restore(): Promise<{ userId: string | null; profile: Profile | null }>;
  /** Signs in as a new guest if needed, then creates or updates the profile. */
  save(username: string, avatarId: string): Promise<Profile>;
  signOut(): Promise<void>;
  onSignedOut(listener: () => void): () => void;
}

export function createIdentityService(client: SupabaseClient): IdentityService {
  const currentUserId = async () => {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session?.user.id ?? null;
  };

  return {
    async restore() {
      const userId = await currentUserId();
      if (!userId) return { userId: null, profile: null };
      const { data, error } = await client
        .from('profiles')
        .select('id, username, avatar_id')
        .eq('id', userId)
        .maybeSingle<ProfileRow>();
      if (error) throw error;
      return { userId, profile: data ? toProfile(data) : null };
    },

    async save(username, avatarId) {
      if (!(await currentUserId())) {
        const { error } = await client.auth.signInAnonymously();
        if (error) throw error;
      }
      const { data, error } = await client.rpc('upsert_profile', {
        p_username: username.trim(),
        p_avatar_id: avatarId,
      });
      if (error) throw error;
      return toProfile(data as ProfileRow);
    },

    async signOut() {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
    },

    onSignedOut(listener) {
      const { data } = client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') listener();
      });
      return () => data.subscription.unsubscribe();
    },
  };
}
