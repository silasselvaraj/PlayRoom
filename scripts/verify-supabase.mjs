// Checks configuration, database setup and guest sign-in on the real project.
// Stops at the first failed step. Creates one guest user named verify_*.
// It never creates rooms. The key is never printed.
import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'node:fs';

const EXPECTED_URL = 'https://iiczmzgzudfeaoonxeyq.supabase.co';

class Failed extends Error {}
function step(label, ok, hint = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) throw new Failed(hint);
}

async function run() {
  if (existsSync('.env.local')) process.loadEnvFile('.env.local');
  const url = (process.env.VITE_SUPABASE_URL ?? '').trim();
  const key = (process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

  step('1. .env.local provides both variables', Boolean(url && key),
    'Copy .env.example to .env.local and fill in VITE_SUPABASE_PUBLISHABLE_KEY.');
  step('2. URL is the PLAYROOM project', url === EXPECTED_URL, `VITE_SUPABASE_URL should be ${EXPECTED_URL}`);
  step('3. key is a publishable key', key.startsWith('sb_publishable_'),
    'Use the key starting sb_publishable_. Never a secret or service_role key.');

  const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
  step('4. Supabase accepts the key', response.ok, `HTTP ${response.status}. Copy the publishable key again.`);
  const settings = await response.json();
  step('5. anonymous sign-ins are enabled', settings.external?.anonymous_users === true,
    'Authentication > Sign In / Providers > Allow anonymous sign-ins.');

  // In-memory storage lets a second client restore the same session, as a reload would.
  const memory = new Map();
  const storage = {
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => void memory.set(k, v),
    removeItem: (k) => void memory.delete(k),
  };
  const connect = () => createClient(url, key, { auth: { storage, autoRefreshToken: false } });
  const client = connect();

  const signIn = await client.auth.signInAnonymously();
  step('6. guest sign-in works', !signIn.error && Boolean(signIn.data.user?.is_anonymous), signIn.error?.message);
  const id = signIn.data.user.id;

  const catalog = await client.from('game_catalog').select('id');
  step('7. database setup is applied (23 games)', catalog.data?.length === 23,
    catalog.error?.message ?? 'Run supabase/setup.sql in the SQL Editor.');

  const username = `verify_${Math.random().toString(36).slice(2, 9)}`;
  const saved = await client.rpc('upsert_profile', { p_username: username, p_avatar_id: 'fox' });
  step('8. guest profile is created', saved.data?.id === id, saved.error?.message);

  const restored = connect();
  const session = await restored.auth.getSession();
  const profile = await restored.from('profiles').select('username').eq('id', id).maybeSingle();
  step('9. session and profile are restored', session.data.session?.user.id === id && profile.data?.username === username,
    profile.error?.message);

  const forced = await restored.from('profiles').update({ username: 'hijacked' }).eq('id', id);
  step('10. direct table writes are refused', forced.error?.code === '42501',
    forced.error?.message ?? 'The write succeeded: access rules are not in place.');

  const visitor = createClient(url, key, { auth: { persistSession: false } });
  const anonymousRead = await visitor.from('profiles').select('id');
  step('11. signed-out visitors cannot read profiles', anonymousRead.error?.code === '42501',
    anonymousRead.error?.message ?? 'The read was allowed.');
}

try {
  await run();
  console.log('\nAll checks passed. Connection and guest authentication are verified.');
} catch (error) {
  console.log(error instanceof Failed ? `\n${error.message}` : `\nCould not reach Supabase: ${error.cause?.code ?? error.message}`);
  process.exitCode = 1;
}
