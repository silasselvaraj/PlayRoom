// The match service's request handling, free of Deno and Supabase imports so it
// can be tested directly.
import { MatchError, type MatchService } from './service.ts';

export interface Caller {
  userId(): Promise<string | null>;
  /** Null unless the caller is a member: the lookup runs under their RLS. */
  room(roomId: string): Promise<{ id: string; status: string } | null>;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const STATUS: Record<string, number> = { BAD_REQUEST: 400, NOT_IN_ROOM: 403, NOT_IN_MATCH: 403, NOT_HOST: 403 };

interface Body {
  action?: unknown;
  roomId?: unknown;
  sessionId?: unknown;
  version?: unknown;
  move?: unknown;
}

export async function handleMatchRequest(
  request: Request,
  connect: (request: Request) => Caller,
  matches: MatchService,
): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'POST') return reply(405, { error: 'METHOD_NOT_ALLOWED' });
  if (!request.headers.get('Authorization')?.startsWith('Bearer ')) return reply(401, { error: 'NOT_SIGNED_IN' });

  try {
    const caller = connect(request);
    // The user id comes from the verified token, never from the request body.
    const userId = await caller.userId();
    if (!userId) return reply(401, { error: 'NOT_SIGNED_IN' });

    const body = (await request.json().catch(() => null)) as Body | null;

    if (body?.action === 'ping' && isId(body.roomId)) {
      const room = await caller.room(body.roomId);
      if (!room) throw new MatchError('NOT_IN_ROOM');
      return reply(200, { roomId: room.id, status: room.status });
    }
    if (body?.action === 'start' && isId(body.roomId)) {
      return reply(200, await matches.start(body.roomId, userId));
    }
    if (body?.action === 'move' && isId(body.sessionId) && Number.isInteger(body.version)) {
      return reply(200, await matches.move(body.sessionId, userId, body.version as number, body.move));
    }
    return reply(400, { error: 'BAD_REQUEST' });
  } catch (error) {
    // Rule refusals are expected; anything else is logged and kept private.
    if (error instanceof MatchError) return reply(STATUS[error.message] ?? 409, { error: error.message });
    console.error('match request failed', error);
    return reply(500, { error: 'SERVER_ERROR' });
  }
}
