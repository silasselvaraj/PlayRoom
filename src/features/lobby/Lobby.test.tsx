import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Lobby, type LobbyProps } from './Lobby';

const player = (playerId: string, seat: 1 | 2, isReady: boolean) => ({
  playerId,
  seat,
  isReady,
  wantsRematch: false,
  username: playerId,
  avatarId: 'fox',
});

function show(overrides: Partial<LobbyProps> = {}, ready = [true, true]) {
  const props: LobbyProps = {
    snapshot: {
      room: { id: 'r', code: 'ABC234', gameId: 'tic-tac-toe', hostId: 'ada', status: 'waiting', options: {} },
      players: [player('ada', 1, ready[0]!), player('bo', 2, ready[1]!)],
      match: null,
    },
    meId: 'ada',
    online: ['ada', 'bo'],
    gameName: 'Tic-Tac-Toe',
    playable: true,
    hostAway: false,
    onReady: vi.fn(),
    onStart: vi.fn(),
    onClaimHost: vi.fn(),
    onCopyInvite: vi.fn(),
    onLeave: vi.fn(),
    ...overrides,
  };
  render(<Lobby {...props} />);
}

const start = () => screen.queryByRole('button', { name: 'Start match' });

describe('Lobby', () => {
  it('lets the host start once both are ready and connected', () => {
    show();
    expect(start()).toBeEnabled();
  });

  it.each([
    ['someone is not ready', {}, [true, false]],
    ['someone is disconnected', { online: ['ada'] }, [true, true]],
    ['the game is not playable', { playable: false }, [true, true]],
  ] as const)('blocks the start when %s', (_, overrides, ready) => {
    show(overrides as Partial<LobbyProps>, [...ready]);
    expect(start()).toBeDisabled();
  });

  it('gives the guest no start button, and a takeover only if the host is away', () => {
    show({ meId: 'bo', hostAway: true });
    expect(start()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Take over as host' })).toBeInTheDocument();
  });
});
