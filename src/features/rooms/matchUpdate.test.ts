import { describe, expect, it } from 'vitest';
import { applyUpdate, updateFromRows, type SessionRow } from './matchUpdate';
import type { Match } from './roomService';

const match: Match = {
  id: 'm', gameId: 'gomoku', status: 'active', version: 2, playerIds: ['a', 'b'],
  turnPlayerId: 'a', winnerId: null, endReason: null, view: 'two',
};
const session: SessionRow = { id: 'm', version: 3, status: 'active', turn_player_id: 'b', winner_id: null, end_reason: null };

describe('pushed match updates', () => {
  it('waits until the view for that version has arrived', () => {
    expect(updateFromRows(match, session, null)).toBeNull();
    expect(updateFromRows(match, session, { session_id: 'm', version: 2, view: 'two' })).toBeNull();
    const update = updateFromRows(match, session, { session_id: 'm', version: 3, view: 'three' })!;
    expect(applyUpdate(match, update)).toMatchObject({ version: 3, view: 'three', turnPlayerId: 'b' });
  });

  it('ends a match without a new view, as after a resignation', () => {
    const over: SessionRow = { ...session, version: 2, status: 'completed', winner_id: 'b', end_reason: 'resignation' };
    expect(applyUpdate(match, updateFromRows(match, over, null)!)).toMatchObject({ status: 'completed', view: 'two' });
  });

  it('never goes back in time or crosses matches', () => {
    const late = updateFromRows(match, session, { session_id: 'm', version: 3, view: 'three' })!;
    const ahead: Match = { ...match, version: 4 };
    expect(applyUpdate(ahead, late)).toBe(ahead);
    const done: Match = { ...match, version: 3, status: 'completed' };
    expect(applyUpdate(done, late)).toBe(done);
    expect(applyUpdate({ ...match, id: 'other' }, late).view).toBe('two');
  });
});
