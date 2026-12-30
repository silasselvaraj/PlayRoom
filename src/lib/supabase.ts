import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { readSupabaseConfig } from './env';

const config = readSupabaseConfig();

export const supabase: SupabaseClient | null = config
  ? createClient(config.url, config.key, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'playroom-auth' },
    })
  : null;
