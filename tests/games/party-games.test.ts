// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { bombSquad, correctWire } from '../../supabase/functions/_shared/games/bomb-squad.ts';
import { scoreFor, total } from '../../supabase/functions/_shared/games/five-dice.ts';
import { arrange, ginRummy } from '../../supabase/functions/_shared/games/gin-rummy.ts';
import { liarsDice } from '../../supabase/functions/_shared/games/liars-dice.ts';
import { mindMeld } from '../../supabase/functions/_shared/games/mind-meld.ts';
import { silentCount } from '../../supabase/functions/_shared/games/silent-count.ts';
import { sketchAndGuess } from '../../supabase/functions/_shared/games/sketch-and-guess.ts';
import { twoTruths } from '../../supabase/functions/_shared/games/two-truths.ts';
import { wallRun } from '../../supabase/functions/_shared/games/wall-run.ts';
import { seeded } from './seeded.ts';

const random = seeded(11);

describe('team and party games', () => {
  it('sketch: only the drawer is told the word', () => {
    const state = sketchAndGuess.createState(random);
    expect(sketchAndGuess.view(state, 0).word).toBe(state.words[0]);
    const guesser = sketchAndGuess.view(state, 1);
    expect(guesser.word).toBeNull();
    expect(JSON.stringify(guesser)).not.toContain(`"${state.words[0]}"`);
    expect(sketchAndGuess.validate(state, { type: 'draw', strokes: [[0, 0]] }, 1)).toBe('ILLEGAL_MOVE');
  });

  it('bomb squad: neither player gets both halves, and the right wire is safe', () => {
    const state = bombSquad.createState(random);
    expect(bombSquad.view(state, 1).manual).toBeNull();
    expect(bombSquad.view(state, 0).device).toBeNull();
    const next = bombSquad.apply(state, { type: 'cut', wire: correctWire(state) }, 1, random);
    expect(next).toMatchObject({ strikes: 0, wireDone: true });
  });

  it('mind meld: a plural still matches, and a pick stays secret', () => {
    let state = mindMeld.createState(random);
    state = mindMeld.apply(state, { round: 1, word: 'zebra' }, 0, random);
    expect(JSON.stringify(mindMeld.view(state, 1))).not.toContain('zebra');
    state = mindMeld.apply(state, { round: 1, word: 'zebras' }, 1, random);
    expect(mindMeld.view(state, 0).melded).toBe(true);
  });

  it('silent count: playing too early costs a life', () => {
    const state = { ...silentCount.createState(random), hands: [[50], [10]] as [number[], number[]] };
    const next = silentCount.apply(state, { card: 50 }, 0, random);
    expect(next.lives).toBe(2);
    expect(silentCount.view(state, 0)).not.toHaveProperty('hands');
  });

  it('two truths: the guesser is not told the lie', () => {
    const state = twoTruths.apply(twoTruths.createState(random), { type: 'write', statements: ['a', 'b', 'c'], lie: 2 }, 0, random);
    expect(twoTruths.view(state, 1).myLie).toBeNull();
    expect(twoTruths.view(state, 0).myLie).toBe(2);
  });

  it("liar's dice: a false bid costs the bidder a die", () => {
    const state = { ...liarsDice.createState(random), dice: [[1, 1], [2, 2]] as [number[], number[]], bid: { count: 3, face: 2, by: 0 as const }, turn: 1 as const };
    const next = liarsDice.apply(state, { type: 'call' }, 1, random);
    expect(next.dice[0]).toHaveLength(1);
    expect(liarsDice.view(state, 0)).not.toHaveProperty('dice.1.length', 2);
  });

  it('wall run: a wall may not seal off a route', () => {
    const state = wallRun.createState(random);
    const walls = [0, 2, 4].map((c) => ({ r: 0, c, across: true }));
    // Three walls leave a gap in the last column only.
    expect(wallRun.validate({ ...state, walls }, { type: 'wall', r: 3, c: 0, across: true }, 0)).toBeNull();
    // Fencing that gap off would trap the top player.
    expect(wallRun.validate({ ...state, walls }, { type: 'wall', r: 0, c: 5, across: false }, 0)).toBe('ILLEGAL_MOVE');
  });

  it('five dice: scores lines and the upper bonus', () => {
    expect(scoreFor([2, 3, 4, 5, 5], 9)).toBe(30);
    expect(scoreFor([2, 3, 4, 5, 6], 10)).toBe(40);
    expect(scoreFor([3, 3, 3, 2, 2], 8)).toBe(25);
    expect(total([3, 6, 9, 12, 15, 18, ...Array(7).fill(0)])).toBe(98);
  });

  it('gin rummy: finds the best melds and keeps hands private', () => {
    // 2-3-4 of one suit, three kings, and a loose ace.
    expect(arrange([1, 2, 3, 12, 25, 38, 13]).loose).toEqual([13]);
    const view = ginRummy.view(ginRummy.createState(random), 1);
    expect(view.hand).toHaveLength(10);
    expect(view).not.toHaveProperty('hands');
  });
});
