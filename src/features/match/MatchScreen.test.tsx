import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Match } from '../rooms/roomService';
import { MatchScreen, type MatchScreenProps } from './MatchScreen';

const match: Match = {
  id: 's',
  gameId: 'tic-tac-toe',
  status: 'active',
  version: 1,
  playerIds: ['ada', 'bo'],
  turnPlayerId: 'bo',
  winnerId: null,
  endReason: null,
  view: { board: [0, null, null, null, null, null, null, null, null], turn: 1, winner: null, line: null },
};

const player = (playerId: string, seat: 1 | 2) => ({
  playerId, seat, isReady: false, wantsRematch: false, username: playerId, avatarId: 'fox',
});

function show(meId: string, overrides: Partial<Match> = {}, props: Partial<MatchScreenProps> = {}) {
  const all: MatchScreenProps = {
    snapshot: {
      room: { id: 'r', code: 'ABC234', gameId: 'tic-tac-toe', hostId: 'ada', status: 'playing', options: {} },
      players: [player('ada', 1), player('bo', 2)],
      match: { ...match, ...overrides },
    },
    meId,
    online: ['ada', 'bo'],
    connected: true,
    gameName: 'Tic-Tac-Toe',
    onMove: vi.fn(async () => {}),
    onResign: vi.fn(),
    onClaim: vi.fn(),
    onRematch: vi.fn(),
    onLeave: vi.fn(),
    ...props,
  };
  render(<MatchScreen {...all} />);
  return all;
}

describe('MatchScreen', () => {
  it('sends the chosen square on your turn', async () => {
    const props = show('bo');
    await userEvent.click(await screen.findByRole('button', { name: 'centre: empty' }));
    expect(props.onMove).toHaveBeenCalledWith({ cell: 4 });
  });

  it('locks the board when it is not your turn', async () => {
    show('ada');
    expect(await screen.findByRole('button', { name: 'centre: empty' })).toBeDisabled();
  });

  it('offers a claim only while the opponent is away', () => {
    show('ada', {}, { online: ['ada'] });
    expect(screen.getByRole('button', { name: 'Claim the win' })).toBeInTheDocument();
  });

  it('shows the result and a rematch', () => {
    show('bo', { status: 'completed', winnerId: 'ada', turnPlayerId: null, endReason: 'resignation' });
    expect(screen.getByRole('status')).toHaveTextContent('You lose');
    expect(screen.getByRole('button', { name: 'Rematch' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Resign' })).not.toBeInTheDocument();
  });

  it('keeps the result when the opponent leaves, and ignores a newcomer', async () => {
    const onStay = vi.fn();
    show('ada', {}, {
      onStay,
      snapshot: {
        room: { id: 'r', code: 'ABC234', gameId: 'tic-tac-toe', hostId: 'ada', status: 'waiting', options: {} },
        players: [player('ada', 1), player('cy', 2)],
        match: { ...match, status: 'completed', turnPlayerId: null, winnerId: 'ada', endReason: 'rules' },
      },
    });
    expect(screen.getByText('You win!')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rematch' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Wait for a new opponent' }));
    expect(onStay).toHaveBeenCalled();
  });
});
