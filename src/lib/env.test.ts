import { describe, expect, it } from 'vitest';
import { readSupabaseConfig } from './env';

const url = 'https://example.supabase.co';
const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`;

describe('readSupabaseConfig', () => {
  it('returns null until both values are present', () => {
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: url })).toBeNull();
  });

  it('accepts a publishable key', () => {
    const env = { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc' };
    expect(readSupabaseConfig(env)).toEqual({ url, key: 'sb_publishable_abc' });
  });

  it.each(['sb_secret_abc', jwt('service_role')])('refuses a privileged key', (key) => {
    const env = { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key };
    expect(() => readSupabaseConfig(env)).toThrow(/publishable/);
  });
});
