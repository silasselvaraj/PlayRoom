// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { ENGINES } from '../../supabase/functions/_shared/games/registry.ts';
import { handleMatchRequest, type Caller } from '../../supabase/functions/_shared/match/handler.ts';
import { createMatchService, MatchError, type MatchStore } from '../../supabase/functions/_shared/match/service.ts';

const ROOM = '11111111-1111-4111-8111-111111111111';

const member: Caller = {
  userId: async () => 'u1',
  room: async (id) => ({ id, status: 'waiting' }),
};

const unused = () => Promise.reject(new Error('not expected'));
const store: MatchStore = { roomForStart: unused, start: unused, load: unused, commit: unused };

const post = (body: unknown, headers: Record<string, string> = { Authorization: 'Bearer token' }) =>
  new Request('https://example.test/match', { method: 'POST', headers, body: JSON.stringify(body) });

async function run(request: Request, caller: Caller = member, over: Partial<MatchStore> = {}) {
  const matches = createMatchService({ ...store, ...over }, ENGINES, () => 0.5);
  const response = await handleMatchRequest(request, () => caller, matches);
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}

describe('match function', () => {
  it('answers a member', async () => {
    expect(await run(post({ action: 'ping', roomId: ROOM }))).toEqual({
      status: 200,
      body: { roomId: ROOM, status: 'waiting' },
    });
  });

  it('refuses a request without a token, or with a bad one', async () => {
    expect((await run(post({ action: 'ping', roomId: ROOM }, {}))).status).toBe(401);
    const stranger = { ...member, userId: async () => null };
    expect((await run(post({ action: 'ping', roomId: ROOM }), stranger)).status).toBe(401);
  });

  it('refuses someone outside the room', async () => {
    const outsider = { ...member, room: async () => null };
    expect(await run(post({ action: 'ping', roomId: ROOM }), outsider)).toEqual({
      status: 403,
      body: { error: 'NOT_IN_ROOM' },
    });
  });

  it.each([null, {}, { action: 'win', roomId: ROOM }, { action: 'ping', roomId: 'x' }, { action: 'move', sessionId: ROOM }])(
    'rejects %j',
    async (body) => {
      expect((await run(post(body))).status).toBe(400);
    },
  );

  it('uses the token identity, ignoring any user in the body', async () => {
    const roomForStart = vi.fn(async () => {
      throw new MatchError('NOT_HOST');
    });
    const reply = await run(post({ action: 'start', roomId: ROOM, userId: 'someone-else' }), member, { roomForStart });
    expect(roomForStart).toHaveBeenCalledWith(ROOM, 'u1');
    expect(reply).toEqual({ status: 403, body: { error: 'NOT_HOST' } });
  });

  it('handles preflight and hides internal errors', async () => {
    expect((await run(new Request('https://example.test', { method: 'OPTIONS' }))).status).toBe(204);
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    const broken = {
      ...member,
      room: async () => {
        throw new Error('database detail');
      },
    };
    expect(await run(post({ action: 'ping', roomId: ROOM }), broken)).toEqual({
      status: 500,
      body: { error: 'SERVER_ERROR' },
    });
  });
});
