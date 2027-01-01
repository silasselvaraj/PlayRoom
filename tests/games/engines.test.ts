// @vitest-environment node
// Every engine played to the end with random legal moves.
import { describe, expect, it } from 'vitest';
import { RULES } from '../../supabase/functions/_shared/games/rules.ts';
import { ENGINES } from '../../supabase/functions/_shared/games/registry.ts';
import type { Seat } from '../../supabase/functions/_shared/games/types.ts';
import { WORDS } from '../../supabase/functions/_shared/games/words.ts';
import { GAME_UIS } from '../../src/games/registry';
import { GAME_META } from '../../src/games/meta';
import { seeded } from './seeded.ts';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const cells = (n: number) => range(n).map((cell) => ({ cell }));
const row = (y: number) => ({ x: 0, y, horizontal: true });

/** Every action worth trying; the engine's own validation filters them. */
const AIMS = [[0, -1000], [0, 1000], [700, -700], [-700, -700], [700, 700], [-700, 700], [300, -900], [-300, 900], [1000, 100], [-1000, -100]]
  .map(([dx, dy]) => ({ dx, dy }));

function candidates(id: string, state: any, view: any): unknown[] {
  switch (id) {
    case 'chess': return view.legal.map((m: any) => ({ from: m.from, to: m.to, ...(m.promotion && { promotion: 'q' }) }));
    case 'checkers': return view.legal;
    case 'connect-four': return range(7).map((column) => ({ column }));
    case 'battleship': return [{ type: 'place', ships: range(5).map((i) => row(i * 2)) }, ...range(100).map((cell) => ({ type: 'fire', cell }))];
    case 'tic-tac-toe': return cells(9);
    case 'reversi': return cells(64);
    case 'gomoku': return cells(225);
    case 'mancala': return range(6).map((pit) => ({ pit }));
    case 'dots-and-boxes': return range(60).filter((e) => e < state.edges.length).map((edge) => ({ edge }));
    case 'nim': return range(4).flatMap((pile) => range(9).map((n) => ({ pile, count: n + 1 })));
    case 'rock-paper-scissors': return ['rock', 'paper', 'scissors'].map((choice) => ({ round: state.round, choice }));
    case 'backgammon': return view.legal;
    case 'word-duel': return WORDS.slice(0, 40).map((word) => ({ word }));
    case 'mastermind': return range(30).map((i) => ({ pegs: [i % 6, (i * 5) % 6, (i >> 2) % 6, (i >> 3) % 6] }));
    case 'slapjack': return ['flip', 'slap'].map((type) => ({ type, seq: state.seq }));
    case 'territory': return [...cells(81), { cell: null }];
    case 'treasure-run': return [...range(64).map((to) => ({ to })), { end: true }];
    case 'shift': return [...cells(36), ...['row', 'column'].flatMap((axis) => range(6).flatMap((index) => [1, -1].map((dir) => ({ slide: { axis, index, dir } }))))];
    case 'hex-clash': return cells(121);
    case 'potion-panic': return [{ type: 'brew' }, ...range(12).flatMap((index) => [{ type: 'play', index }, { type: 'discard', index }])];
    case 'lightshift': return range(49).flatMap((cell) => [{ type: 'turn', cell }, { type: 'place', cell, mirror: '/' }, { type: 'place', cell, mirror: '\\' }]);
    case 'island-wars': return [{ type: 'end' }, ...range(12).flatMap((a) => [{ type: 'reinforce', island: a }, ...range(12).map((b) => ({ type: 'attack', from: a, to: b }))])];
    case 'memory-heist': return [...range(36).map((cell) => ({ type: 'flip', cell })), { type: 'swap', a: 0, b: 1 }, { type: 'heist' }];
    case 'nine-mens-morris': return view.legal;
    case 'ultimate-tic-tac-toe': return cells(81);
    case 'dominoes': return view.legal;
    case 'crazy-eights': return [{ type: 'draw' }, { type: 'pass' }, ...range(52).map((card) => ({ type: 'play', card, suit: card % 4 }))];
    case 'pig': return [{ type: 'roll' }, { type: 'hold' }];
    case 'thin-ice': return view.steps.flatMap((to: number) => range(49).map((crack) => ({ to, crack })));
    case 'lighthouse': return [{ type: 'hide', cells: [0, 7, 14] }, ...range(36).map((cell) => ({ type: 'guess', cell })), ...['row', 'column'].flatMap((axis) => range(6).map((index) => ({ type: 'beam', axis, index })))];
    case 'secret-auction': return range(101).map((bid) => ({ round: view.round, bid }));
    case 'two-truths': return [{ type: 'write', statements: ['a', 'b', 'c'], lie: 1 }, ...range(3).map((index) => ({ type: 'pick', index }))];
    case 'same-page': return range(4).map((i) => ({ round: view.round, mine: i % 2, guess: i >> 1 }));
    case 'liars-dice': return [{ type: 'call' }, ...range(10).flatMap((n) => range(6).map((f) => ({ type: 'bid', count: n + 1, face: f + 1 })))];
    case 'wall-run': return [...view.steps.map((to: number) => ({ type: 'step', to })), ...view.sites.map((w: any) => ({ type: 'wall', ...w }))];
    case 'move-cards': return view.legal;
    case 'bazaar': return [...range(5).map((index) => ({ type: 'take', index })), ...range(5).flatMap((good) => range(7).map((n) => ({ type: 'sell', good, count: n + 1 })))];
    case 'five-dice': return [{ type: 'roll', hold: [true, false, true, false, false] }, ...range(13).map((category) => ({ type: 'score', category }))];
    case 'gin-rummy': return [{ type: 'draw', from: 'stock' }, { type: 'draw', from: 'pile' }, ...view.discards.map((card: number) => ({ type: 'discard', card, knock: false })), ...view.knocks.map((card: number) => ({ type: 'discard', card, knock: true }))];
    case 'football': return AIMS.flatMap((aim) => range(10).map((i) => ({ type: 'shot', disc: i + 1, ...aim })));
    case 'carrom': return AIMS.flatMap((aim) => [0, 250, 500, 750, 1000].map((at) => ({ type: 'shot', at, ...aim })));
    case 'pool': return AIMS.map((aim) => ({ type: 'shot', ...aim }));
    default: throw new Error(`no candidates for ${id}`);
  }
}

function playOut(id: string, seed: number) {
  const engine = ENGINES[id]!;
  const random = seeded(seed);
  let state = engine.createState(random, {});
  let moves = 0;
  while (!engine.result(state)) {
    const legal: { seat: Seat; action: unknown }[] = [];
    for (const seat of [0, 1] as const) {
      // Views and state must survive the JSON round trip the database makes.
      const view = JSON.parse(JSON.stringify(engine.view(state, seat)));
      for (const input of candidates(id, state, view)) {
        const action = engine.parseAction(input);
        // Chess replays its history on each validation, so only the chosen move is checked.
        if (action !== null && (id === 'chess' || engine.validate(state, action, seat) === null)) legal.push({ seat, action });
      }
    }
    expect(legal.length, `${id} seed ${seed} is stuck after ${moves} moves`).toBeGreaterThan(0);
    const { seat, action } = legal[Math.floor(random() * legal.length)]!;
    if (id === 'chess') expect(engine.validate(state, action, seat)).toBeNull();
    state = JSON.parse(JSON.stringify(engine.apply(state, action, seat, random)));
    moves += 1;
    expect(moves, `${id} does not end`).toBeLessThan(5000);
  }
  return { engine, state, moves };
}

const ids = Object.keys(ENGINES);

describe('every game', () => {
  it('has an engine, an interface, rules and a library entry', () => {
    expect(ids).toHaveLength(42);
    for (const registry of [GAME_UIS, RULES, GAME_META]) expect(Object.keys(registry).sort()).toEqual([...ids].sort());
  });

  it.each(ids)('%s can be played to a result and then refuses moves', (id) => {
    // Chess and backgammon replay or search on every validation, so fewer seeds.
    for (const seed of id === 'chess' || id === 'backgammon' ? [1] : [1, 2, 3]) {
      const { engine, state } = playOut(id, seed);
      expect([0, 1, null]).toContain(engine.result(state)!.winner);
      for (const seat of [0, 1] as const) {
        for (const input of candidates(id, state, engine.view(state, seat))) {
          const action = engine.parseAction(input);
          if (action !== null) expect(engine.validate(state, action, seat)).not.toBeNull();
        }
      }
    }
  }, 60_000);

  it.each(ids)('%s refuses junk input', (id) => {
    for (const input of [null, 5, 'x', {}, [], { type: 'x' }, { cell: -1 }, { cell: 1e9 }]) {
      expect(ENGINES[id]!.parseAction(input)).toBeNull();
    }
  });
});
