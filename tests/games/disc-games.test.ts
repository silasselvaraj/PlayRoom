// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { carrom, QUEEN, strikerSpot } from '../../supabase/functions/_shared/games/carrom.ts';
import { simulate, type Spot } from '../../supabase/functions/_shared/games/discs.ts';
import { football, TABLE as PITCH } from '../../supabase/functions/_shared/games/football.ts';
import { CUE, pool, TABLE as BAIZE } from '../../supabase/functions/_shared/games/pool.ts';
import { seeded } from './seeded.ts';

const random = seeded(3);
const only = (length: number, placed: Record<number, [number, number]>): Spot[] =>
  Array.from({ length }, (_, i) => placed[i] ?? null);

describe('disc games', () => {
  it('replays a shot exactly, without changing the starting spots', () => {
    const state = pool.createState(random);
    const shot = { from: state.spots, disc: CUE, dx: 0, dy: -1000 };
    const before = JSON.stringify(state.spots);
    const first = simulate(BAIZE, shot);
    const frames: Spot[][] = [];
    expect(simulate(BAIZE, JSON.parse(JSON.stringify(shot)), (f) => frames.push(f))).toEqual(first);
    expect(frames.at(-1)).toEqual(first.spots);
    expect(JSON.stringify(state.spots)).toBe(before);
    expect(first.firstHit).toBe(1);
    // The break scatters the rack.
    expect(first.spots.filter((s, i) => s && JSON.stringify(s) !== JSON.stringify(state.spots[i])).length).toBeGreaterThan(8);
  });

  it('never lets discs leave the table', () => {
    const state = pool.createState(random);
    for (const dx of [-900, -200, 300, 1000]) {
      for (const spot of simulate(BAIZE, { from: state.spots, disc: CUE, dx, dy: -600 }).spots) {
        if (spot) expect(spot[0] >= 14 && spot[0] <= 486 && spot[1] >= 14 && spot[1] <= 986).toBe(true);
      }
    }
  });

  it('football: a ball through the top goal scores for the first player', () => {
    const state = football.createState(random);
    state.spots = state.spots.map((s, i) => (i === 0 ? [300, 200] : i === 1 ? [300, 320] : i <= 10 ? [40 + i * 45, 600] : s));
    const next = football.apply(state, { disc: 1, dx: 0, dy: -1000 }, 0, random);
    expect(next.score).toEqual([1, 0]);
    expect(next.turn).toBe(1);
    expect(football.validate(state, { disc: 6, dx: 0, dy: -1000 }, 0)).toBe('ILLEGAL_MOVE');
    // Only the ball fits through: a player bounces back off the goal line.
    const player = simulate(PITCH, { from: only(15, { 1: [300, 100] }), disc: 1, dx: 0, dy: -1000 });
    expect(player.spots[1]![1]).toBeGreaterThanOrEqual(30);
  });

  it('carrom: pocketing your coin shoots again, and the striker must be placed clear', () => {
    const state = carrom.createState(random);
    const [x, y] = strikerSpot(0, 500);
    state.spots = only(20, { 1: [100, 100], 2: [600, 600], 10: [500, 300], [QUEEN]: [370, 200] });
    // Aim straight through the coin at the top left pocket.
    const at = 0;
    const from = strikerSpot(0, at);
    state.spots[1] = [from[0] / 2, from[1] / 2];
    const length = Math.hypot(from[0], from[1]);
    const next = carrom.apply(state, { at, dx: Math.round((-from[0] / length) * 900), dy: Math.round((-from[1] / length) * 900) }, 0, random);
    expect(next.spots[1]).toBeNull();
    expect(next.turn).toBe(next.spots[0] === null ? next.turn : 1);
    state.spots[3] = [x, y];
    expect(carrom.validate(state, { at: 500, dx: 0, dy: -900 }, 0)).toBe('ILLEGAL_MOVE');
  });

  it('pool: missing everything is a foul and gives ball in hand', () => {
    const state = pool.createState(random);
    const next = pool.apply(state, { dx: 0, dy: 100, place: null }, 0, random);
    expect(next).toMatchObject({ inHand: true, turn: 1 });
    expect(pool.validate(next, { dx: 0, dy: -500, place: [100, 700] }, 1)).toBeNull();
    expect(pool.validate(state, { dx: 0, dy: -500, place: [100, 700] }, 0)).toBe('ILLEGAL_MOVE');
  });

  it('pool: potting the 8 early loses', () => {
    const state = { ...pool.createState(random), shots: 3, group: 'solids' as const };
    state.spots = only(16, { 0: [200, 200], 8: [80, 80], 1: [400, 900], 9: [450, 900] });
    const next = pool.apply(state, { dx: -700, dy: -700, place: null }, 0, random);
    expect(next.over).toEqual({ winner: 1 });
  });
});
