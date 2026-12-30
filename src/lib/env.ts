export interface SupabaseConfig {
  url: string;
  key: string;
}

/** Returns null when the app has not been configured, so the UI can say so. */
export function readSupabaseConfig(env: Record<string, unknown> = import.meta.env): SupabaseConfig | null {
  const url = String(env.VITE_SUPABASE_URL ?? '').trim();
  const key = String(env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  if (!url || !key) return null;

  // A secret key in a browser bundle would hand out the whole database.
  if (key.startsWith('sb_secret_') || jwtRole(key) === 'service_role') {
    throw new Error('A secret Supabase key was given to the frontend. Use the publishable key.');
  }
  return { url, key };
}

function jwtRole(key: string): string | null {
  const payload = key.split('.')[1];
  if (!payload) return null;
  try {
    const json = atob(payload.replaceAll('-', '+').replaceAll('_', '/'));
    return (JSON.parse(json) as { role?: string }).role ?? null;
  } catch {
    return null;
  }
}
