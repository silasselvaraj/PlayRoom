// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { backgammon, legalMoves, move, startingPoints } from '../../supabase/functions/_shared/games/backgammon.ts';
import { battleship } from '../../supabase/functions/_shared/games/battleship.ts';
import { legalHops, type Piece } from '../../supabase/functions/_shared/games/checkers.ts';
import { chess } from '../../supabase/functions/_shared/games/chess.ts';
import { connectFour } from '../../supabase/functions/_shared/games/connect-four.ts';
import { dotsAndBoxes } from '../../supabase/functions/_shared/games/dots-and-boxes.ts';
import { connection } from '../../supabase/functions/_shared/games/hex-clash.ts';
import { board, trace } from '../../supabase/functions/_shared/games/lightshift.ts';
import { mancala } from '../../supabase/functions/_shared/games/mancala.ts';
import { feedback } from '../../supabase/functions/_shared/games/mastermind.ts';
import { memoryHeist } from '../../supabase/functions/_shared/games/memory-heist.ts';
import { nim } from '../../supabase/functions/_shared/games/nim.ts';
import { potionPanic } from '../../supabase/functions/_shared/games/potion-panic.ts';
import { rockPaperScissors } from '../../supabase/functions/_shared/games/rock-paper-scissors.ts';
import { flips, reversi } from '../../supabase/functions/_shared/games/reversi.ts';
import { matches, slide } from '../../supabase/functions/_shared/games/shift.ts';
import { slapjack } from '../../supabase/functions/_shared/games/slapjack.ts';
import { claim } from '../../supabase/functions/_shared/games/territory.ts';
import { treasureRun } from '../../supabase/functions/_shared/games/treasure-run.ts';
import type { GameEngine, Seat } from '../../supabase/functions/_shared/games/types.ts';
import { score, wordDuel } from '../../supabase/functions/_shared/games/word-duel.ts';
import { seeded } from './seeded.ts';

const random = seeded(7);

/** Applies actions, each by the given seat, asserting they are legal. */
function play<S, A, V>(engine: GameEngine<S, A, V>, state: S, moves: [Seat, A][]) {
  return moves.reduce((s, [seat, action]) => {
    expect(engine.validate(s, action, seat)).toBeNull();
    return engine.apply(s, action, seat, random);
  }, state);
}

const chessGame = (list: string) =>
  play(chess, chess.createState(random), list.split(' ').map((m, i) => [
    (i % 2) as Seat,
    { from: m.slice(0, 2), to: m.slice(2, 4) },
  ]));

describe('chess', () => {
  it('detects checkmate', () => {
    expect(chess.result(chessGame('f2f3 e7e5 g2g4 d8h4'))).toEqual({ winner: 1 });
  });
  it('allows castling and en passant, and records history', () => {
    const state = chessGame('e2e4 a7a6 e4e5 d7d5 e5d6 h7h6 g1f3 h6h5 f1c4 h5h4 e1g1');
    expect(state.moves).toContain('exd6');
    expect(state.moves.at(-1)).toBe('O-O');
  });
  it('draws on threefold repetition', () => {
    const state = chessGame('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
    expect(chess.result(state)).toEqual({ winner: null });
    expect(chess.view(state, 0).ending).toBe('Threefold repetition');
  });
});

describe('classic rules', () => {
  it('connect four: diagonal win', () => {
    const columns = [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3];
    const state = play(connectFour, connectFour.createState(random), columns.map((column, i) => [(i % 2) as Seat, { column }]));
    expect(connectFour.result(state)).toEqual({ winner: 0 });
  });

  it('checkers: capture is compulsory', () => {
    const pieces: (Piece | null)[] = Array(64).fill(null);
    pieces[42] = { seat: 0, king: false };
    pieces[33] = { seat: 1, king: false };
    pieces[46] = { seat: 0, king: false };
    expect(legalHops({ board: pieces, chain: null }, 0)).toEqual([{ from: 42, to: 24 }]);
  });

  it('battleship: hides the enemy fleet until sunk', () => {
    const ships = [0, 2, 4, 6, 8].map((y) => ({ x: 0, y, horizontal: true }));
    const state = play(battleship, battleship.createState(random), [
      [0, { type: 'place', ships }],
      [1, { type: 'place', ships }],
      [0, { type: 'fire', cell: 0 }],
    ]);
    const view = battleship.view(state, 0);
    expect(view.enemyShips).toEqual([]);
    expect(view.myShots).toEqual([{ cell: 0, hit: true }]);
  });

  it('reversi: flips trapped discs only', () => {
    const state = reversi.createState(random);
    expect(flips(state.board, 19, 0)).toEqual([27]);
    expect(flips(state.board, 0, 0)).toEqual([]);
  });

  it('mancala: extra turn when the last seed lands in the store', () => {
    const state = play(mancala, mancala.createState(random), [[0, { pit: 2 }]]);
    expect(state.turn).toBe(0);
  });

  it('dots and boxes: closing a box keeps the turn', () => {
    const state = play(dotsAndBoxes, dotsAndBoxes.createState(random, { size: 3 }), [
      [0, { edge: 0 }], [1, { edge: 3 }], [0, { edge: 12 }], [1, { edge: 13 }],
    ]);
    expect(state.boxes[0]).toBe(1);
    expect(state.turn).toBe(1);
  });

  it('nim: honours host options and last take wins', () => {
    const state = nim.createState(random, { setup: 'small', limit: 3 });
    expect(state.piles).toEqual([1, 3, 5]);
    expect(nim.validate(state, { pile: 2, count: 4 }, 0)).toBe('ILLEGAL_MOVE');
  });

  it('nim: falls back on an odd option', () => {
    expect(nim.createState(random, { setup: 'constructor' }).piles).toEqual([3, 5, 7]);
  });

  it('rock paper scissors: a pick stays secret until both lock', () => {
    const state = play(rockPaperScissors, rockPaperScissors.createState(random), [[0, { round: 1, choice: 'rock' }]]);
    expect(JSON.stringify(rockPaperScissors.view(state, 1))).not.toContain('rock');
    expect(rockPaperScissors.validate(state, { round: 2, choice: 'paper' }, 1)).toBe('STALE_VERSION');
  });

  it('backgammon: hits, and enters from the bar first', () => {
    const points = Array(24).fill(0);
    points[10] = 1;
    points[7] = -1;
    const hit = move({ points, bar: [0, 0], off: [0, 0] }, 0, { from: 10, die: 3 });
    expect(hit.bar).toEqual([0, 1]);
    expect(legalMoves(hit, 1, [2, 5]).every((m) => m.from === 24)).toBe(true);
  });

  it('backgammon: must play the larger die when only one fits', () => {
    const points = Array(24).fill(0);
    points[23] = 1;
    points[23 - 11] = -2;
    // Either die alone is open, but not both in turn.
    expect(legalMoves({ points, bar: [0, 0], off: [14, 0] }, 0, [6, 5])).toEqual([{ from: 23, die: 6 }]);
  });

  it('backgammon: starts with fifteen checkers a side', () => {
    const points = startingPoints();
    expect(points.filter((p) => p > 0).reduce((a, b) => a + b, 0)).toBe(15);
    expect(backgammon.createState(random).dice.length).toBeGreaterThanOrEqual(2);
  });

  it('word duel: repeated letters and hidden secret', () => {
    expect(score('abbey', 'bobby')).toEqual(['near', 'miss', 'hit', 'miss', 'hit']);
    const state = play(wordDuel, wordDuel.createState(random), [[0, { word: 'zzzzz' }]]);
    expect(JSON.stringify(wordDuel.view(state, 1))).not.toContain(state.secret);
    expect(JSON.stringify(wordDuel.view(state, 1))).not.toContain('zzzzz');
  });

  it('mastermind: scores duplicates once', () => {
    expect(feedback([0, 0, 1, 2], [0, 1, 0, 0])).toEqual({ exact: 1, near: 2 });
  });

  it('slapjack: a late slap is ignored and a jack is won', () => {
    const state = { ...slapjack.createState(random), pile: [10], seq: 4 };
    expect(slapjack.validate(state, { type: 'slap', seq: 3 }, 1)).toBe('STALE_VERSION');
    expect(slapjack.validate(state, { type: 'flip', seq: 4 }, 0)).toBe('ILLEGAL_MOVE');
    expect(slapjack.apply(state, { type: 'slap', seq: 4 }, 1, random).stacks[1]).toHaveLength(27);
  });
});

describe('original games', () => {
  it('territory: captures a surrounded banner and forbids suicide', () => {
    const cells: (Seat | null)[] = Array(81).fill(null);
    cells[0] = 1;
    cells[1] = 0;
    expect(claim(cells, 9, 0)?.captured).toBe(1);
    cells[0] = null;
    cells[9] = 0;
    expect(claim(cells, 0, 1)).toBeNull();
  });

  it('treasure run: traps never reach a view', () => {
    const state = treasureRun.createState(random);
    expect(state.traps.length).toBe(6);
    expect(treasureRun.view(state, 0)).not.toHaveProperty('traps');
  });

  it('shift: wraps slides and scores runs', () => {
    const cells = Array(36).fill(null);
    cells[4] = cells[5] = 0;
    cells[0] = 0;
    expect(matches(cells).score).toEqual([0, 0]);
    expect(matches(slide(cells, { axis: 'row', index: 0, dir: -1 })).score).toEqual([1, 0]);
  });

  it('hex clash: finds a chain between the right edges', () => {
    const cells = Array(121).fill(null);
    for (let r = 0; r < 11; r += 1) cells[r * 11 + 3] = 0;
    expect(connection(cells, 0)).toHaveLength(11);
    expect(connection(cells, 1)).toBeNull();
  });

  it('potion panic: never shows a hand to the other player', () => {
    const state = potionPanic.createState(random);
    expect(Object.values(state.hands[0]).length).toBe(6);
    const view = potionPanic.view(state, 1);
    expect(view.hand).toEqual(state.hands[1]);
    expect(view.opponentCards).toBe(6);
    expect(view).not.toHaveProperty('deck');
  });

  it('lightshift: rounds start with no crystal lit', () => {
    for (let seed = 0; seed < 20; seed += 1) expect(trace(board(seeded(seed))).lit).toBeNull();
  });

  it('memory heist: unrevealed symbols are never sent', () => {
    const state = memoryHeist.createState(random);
    expect(memoryHeist.view(state, 0).cards.every((c) => c === null)).toBe(true);
    const flipped = memoryHeist.apply(state, { type: 'flip', cell: 3 }, 0, random);
    expect(memoryHeist.view(flipped, 1).cards.filter((c) => c !== null)).toEqual([state.symbols[3]]);
  });
});
