import { FunctionsFetchError, FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';

async function invoke(client: SupabaseClient, body: Record<string, unknown>) {
  const { error } = await client.functions.invoke('match', { body });
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    if (response.status === 404) throw new Error('MATCH_NOT_DEPLOYED');
    const reply = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(reply?.error ?? 'SERVER_ERROR');
  }
  // An undeployed function fails the browser's preflight, so it looks like a network error.
  if (error instanceof FunctionsFetchError) throw new Error('MATCH_UNREACHABLE');
  if (error) throw error;
}

export function createMatchActions(client: SupabaseClient) {
  const rpc = async (fn: string, args: Record<string, unknown>) => {
    const { data, error } = await client.rpc(fn, args);
    if (error) throw error;
    return data as unknown;
  };

  return {
    start: (roomId: string) => invoke(client, { action: 'start', roomId }),
    move: (sessionId: string, version: number, move: unknown) =>
      invoke(client, { action: 'move', sessionId, version, move }),
    resign: (sessionId: string) => rpc('resign_match', { p_session_id: sessionId }),
    claimAbandonment: (sessionId: string) => rpc('claim_abandonment', { p_session_id: sessionId }),
    /** True when both players have now asked. */
    requestRematch: async (roomId: string) => (await rpc('request_rematch', { p_room_id: roomId })) === true,
  };
}

export type MatchActions = ReturnType<typeof createMatchActions>;
