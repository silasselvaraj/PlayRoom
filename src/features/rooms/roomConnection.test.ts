// @vitest-environment node
import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectRoom, HEARTBEAT_MS, type RoomConnectionOptions } from './roomConnection';

/** Records what the connection asks of Realtime and lets a test drive events. */
function fakeClient() {
  const handlers: Record<string, ((payload?: unknown) => void)[]> = {};
  let subscribed: (status: string) => void = () => {};
  const channel = {
    topic: 'realtime:room:r1',
    on: vi.fn((type: string, _filter: unknown, handler: (payload?: unknown) => void) => {
      (handlers[type] ??= []).push(handler);
      return channel;
    }),
    subscribe: vi.fn((callback: (status: string) => void) => {
      subscribed = callback;
      return channel;
    }),
    track: vi.fn(async () => 'ok'),
    presenceState: () => ({ u1: [], u2: [] }),
  };
  const client = {
    channel: vi.fn(() => channel),
    getChannels: () => [],
    removeChannel: vi.fn(async () => 'ok'),
    realtime: { setAuth: vi.fn(async () => {}) },
  };
  return {
    client,
    channel,
    emit: (type: string, payload?: unknown) => handlers[type]?.forEach((handler) => handler(payload)),
    status: (value: string) => subscribed(value),
  };
}

const options = (overrides: Partial<RoomConnectionOptions> = {}): RoomConnectionOptions => ({
  roomId: 'r1',
  playerId: 'u1',
  heartbeat: vi.fn(async () => {}),
  onChange: vi.fn(),
  onPresence: vi.fn(),
  onStatus: vi.fn(),
  onRemoved: vi.fn(),
  ...overrides,
});

const connect = (fake: ReturnType<typeof fakeClient>, o: RoomConnectionOptions) =>
  connectRoom(fake.client as unknown as SupabaseClient, o);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('connectRoom', () => {
  it('joins the private channel, tracks presence and reports changes', async () => {
    const fake = fakeClient();
    const o = options();
    connect(fake, o);
    await vi.advanceTimersByTimeAsync(0);
    expect(fake.client.channel).toHaveBeenCalledWith('room:r1', {
      config: { private: true, presence: { key: 'u1' } },
    });

    fake.status('SUBSCRIBED');
    expect(o.onStatus).toHaveBeenLastCalledWith('connected');
    expect(fake.channel.track).toHaveBeenCalled();

    fake.emit('postgres_changes');
    fake.emit('system', { extension: 'postgres_changes', status: 'ok' });
    expect(o.onChange).toHaveBeenCalledTimes(6); // subscribed, four tables, ready

    fake.emit('presence');
    expect(o.onPresence).toHaveBeenLastCalledWith(['u1', 'u2']);
  });

  it('clears the online list while reconnecting', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fake = fakeClient();
    const o = options();
    connect(fake, o);
    await vi.advanceTimersByTimeAsync(0);
    fake.status('CHANNEL_ERROR');
    expect(o.onStatus).toHaveBeenLastCalledWith('reconnecting');
    expect(o.onPresence).toHaveBeenLastCalledWith([]);
    vi.restoreAllMocks();
  });

  it('sends heartbeats and reports removal from the room', async () => {
    const heartbeat = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValue({ message: 'NOT_IN_ROOM' });
    const o = options({ heartbeat });
    connect(fakeClient(), o);
    await vi.advanceTimersByTimeAsync(HEARTBEAT_MS);
    expect(heartbeat).toHaveBeenCalledTimes(2);
    expect(o.onRemoved).toHaveBeenCalled();
  });

  it('stops everything on disconnect', async () => {
    const fake = fakeClient();
    const o = options();
    const disconnect = connect(fake, o);
    await vi.advanceTimersByTimeAsync(0);
    await disconnect();
    await vi.advanceTimersByTimeAsync(HEARTBEAT_MS * 3);
    fake.emit('postgres_changes');
    expect(o.heartbeat).toHaveBeenCalledTimes(1);
    expect(o.onChange).not.toHaveBeenCalled();
    expect(fake.client.removeChannel).toHaveBeenCalledWith(fake.channel);
  });

  it('never opens a channel if disconnected straight away', async () => {
    const fake = fakeClient();
    await connect(fake, options())();
    await vi.advanceTimersByTimeAsync(0);
    expect(fake.client.channel).not.toHaveBeenCalled();
  });
});
