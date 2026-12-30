// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { crazyEights } from '../../supabase/functions/_shared/games/crazy-eights.ts';
import { dominoes, TILES } from '../../supabase/functions/_shared/games/dominoes.ts';
import { lighthouse } from '../../supabase/functions/_shared/games/lighthouse.ts';
import { nineMensMorris } from '../../supabase/functions/_shared/games/nine-mens-morris.ts';
import { pig } from '../../supabase/functions/_shared/games/pig.ts';
import { secretAuction } from '../../supabase/functions/_shared/games/secret-auction.ts';
import { thinIce } from '../../supabase/functions/_shared/games/thin-ice.ts';
import { ultimateTicTacToe } from '../../supabase/functions/_shared/games/ultimate-tic-tac-toe.ts';
import { seeded } from './seeded.ts';

const random = seeded(3);

describe('new games', () => {
  it("nine men's morris: a mill takes a loose piece", () => {
    let state = nineMensMorris.createState(random);
    for (const [seat, to] of [[0, 0], [1, 8], [0, 1], [1, 10], [0, 2]] as const) {
      state = nineMensMorris.apply(state, { to }, seat, random);
    }
    expect(state.removing).toBe(true);
    expect(state.turn).toBe(0);
    expect(nineMensMorris.view(state, 0).legal).toEqual([{ remove: 8 }, { remove: 10 }]);
    state = nineMensMorris.apply(state, { remove: 8 }, 0, random);
    expect(state.board[8]).toBeNull();
    expect(state.turn).toBe(1);
  });

  it('ultimate tic-tac-toe: the square sends the opponent to that board', () => {
    const state = ultimateTicTacToe.apply(ultimateTicTacToe.createState(random), { cell: 4 }, 0, random);
    expect(state.forced).toBe(4);
    expect(ultimateTicTacToe.validate(state, { cell: 0 }, 1)).toBe('ILLEGAL_MOVE');
    expect(ultimateTicTacToe.validate(state, { cell: 36 }, 1)).toBeNull();
  });

  it('dominoes: never sends the other hand or the draw pile', () => {
    const state = dominoes.createState(random);
    const view = dominoes.view(state, 0);
    expect(TILES).toHaveLength(28);
    expect(view.opponentHand).toBeNull();
    expect(view.boneyard).toBe(14);
    expect(view.opponentTiles).toBe(7);
  });

  it('crazy eights: an eight needs a suit and hands stay private', () => {
    const state = { ...crazyEights.createState(random), hands: [[7, 1], [2]] as [number[], number[]] };
    expect(crazyEights.validate(state, { type: 'play', card: 7 }, 0)).toBe('ILLEGAL_MOVE');
    expect(crazyEights.apply(state, { type: 'play', card: 7, suit: 2 }, 0, random).suit).toBe(2);
    expect(crazyEights.view(state, 1)).not.toHaveProperty('deck.length');
    expect(crazyEights.view(state, 1).hand).toEqual([2]);
  });

  it('pig: a one loses the turn total', () => {
    const state = { ...pig.createState(random), pot: 20 };
    const next = pig.apply(state, { type: 'roll' }, 0, () => 0);
    expect(next).toMatchObject({ pot: 0, turn: 1, scores: [0, 0] });
  });

  it('thin ice: trapping the opponent wins', () => {
    const state = thinIce.createState(random);
    // Top pawn is on square 3; leave it only square 10, then crack that.
    const cracked = state.cracked.map((_, i) => [2, 4, 9, 11].includes(i));
    const next = thinIce.apply({ ...state, cracked }, { to: 37, crack: 10 }, 0, random);
    expect(next.over).toEqual({ winner: 0 });
  });

  it('lighthouse: counts without revealing positions', () => {
    let state = lighthouse.createState(random);
    state = lighthouse.apply(state, { type: 'hide', cells: [0, 1, 2] }, 0, random);
    state = lighthouse.apply(state, { type: 'hide', cells: [6, 7, 20] }, 1, random);
    state = lighthouse.apply(state, { type: 'beam', axis: 'row', index: 1 }, 0, random);
    const view = lighthouse.view(state, 0);
    expect(view.myBeams).toEqual([{ axis: 'row', index: 1, count: 2 }]);
    expect(view.enemyBoats).toEqual([]);
  });

  it('secret auction: a pending bid and the sale order stay secret', () => {
    const state = secretAuction.apply(secretAuction.createState(random), { round: 1, bid: 37 }, 0, random);
    const view = secretAuction.view(state, 1);
    expect(view.opponentLocked).toBe(true);
    expect(JSON.stringify(view)).not.toContain('37');
    expect(view.left).toEqual([...view.left].sort((a, b) => a - b));
    expect(secretAuction.isPublic?.({ round: 1, bid: 37 })).toBe(false);
  });
});
