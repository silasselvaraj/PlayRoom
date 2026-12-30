// Standard backgammon, single game, no doubling cube.
import { isInt, other, randInt, turnGame, type TurnState } from './kit.ts';
import type { Random, Seat } from './types.ts';

export interface Position {
  /** 24 points: positive counts are seat 0's checkers, negative seat 1's. */
  points: number[];
  bar: [number, number];
  off: [number, number];
}

export interface BackgammonState extends Position, TurnState {
  /** Dice still to be played this turn. */
  dice: number[];
  rolled: [number, number];
  /** Rolls that could not be played since the last move. */
  passes: { seat: Seat; dice: [number, number] }[];
}

/** `from` is 24 for the bar. Points are numbered from the mover's own side. */
export interface BackgammonAction {
  from: number;
  die: number;
}

export interface BackgammonView extends BackgammonState {
  legal: BackgammonAction[];
}

export const BAR = 24;
/** Seat 0 runs from index 23 down to 0; seat 1 the other way. */
export const index = (seat: Seat, point: number) => (seat === 0 ? point : 23 - point);
const sign = (seat: Seat) => (seat === 0 ? 1 : -1);
const count = (pos: Position, seat: Seat, point: number) => Math.max(0, pos.points[index(seat, point)]! * sign(seat));

function canMove(pos: Position, seat: Seat, from: number, die: number): boolean {
  if (pos.bar[seat] > 0 ? from !== BAR : from === BAR || count(pos, seat, from) === 0) return false;
  const to = from - die;
  if (to >= 0) return count(pos, other(seat), 23 - to) < 2;
  // Bearing off: everything home, and an inexact die only from the rearmost point.
  for (let p = 6; p < 24; p += 1) if (count(pos, seat, p)) return false;
  if (to === -1) return true;
  for (let p = from + 1; p < 6; p += 1) if (count(pos, seat, p)) return false;
  return true;
}

export function move(pos: Position, seat: Seat, { from, die }: BackgammonAction): Position {
  const points = [...pos.points];
  const bar = [...pos.bar] as [number, number];
  const off = [...pos.off] as [number, number];
  if (from === BAR) bar[seat] -= 1;
  else points[index(seat, from)]! -= sign(seat);
  const to = from - die;
  if (to < 0) off[seat] += 1;
  else {
    const at = index(seat, to);
    if (points[at] === -sign(seat)) {
      points[at] = 0;
      bar[other(seat)] += 1;
    }
    points[at]! += sign(seat);
  }
  return { points, bar, off };
}

const options = (pos: Position, seat: Seat, dice: number[]) => {
  const out: BackgammonAction[] = [];
  for (const die of new Set(dice)) {
    for (let from = 0; from <= BAR; from += 1) if (canMove(pos, seat, from, die)) out.push({ from, die });
  }
  return out;
};

const without = (dice: number[], die: number) => dice.toSpliced(dice.indexOf(die), 1);

/** The most dice that can still be played from here. */
function depth(pos: Position, seat: Seat, dice: number[], seen = new Map<string, number>()): number {
  if (!dice.length) return 0;
  const key = `${pos.points.join()}|${pos.bar[seat]}|${dice.join()}`;
  const known = seen.get(key);
  if (known !== undefined) return known;
  let best = 0;
  for (const option of options(pos, seat, dice)) {
    best = Math.max(best, 1 + depth(move(pos, seat, option), seat, without(dice, option.die), seen));
    if (best === dice.length) break;
  }
  seen.set(key, best);
  return best;
}

/** Moves that keep the rule: play as many dice as possible, the larger if only one. */
export function legalMoves(pos: Position, seat: Seat, dice: number[]): BackgammonAction[] {
  const best = depth(pos, seat, dice);
  if (!best) return [];
  let legal = options(pos, seat, dice).filter(
    (o) => 1 + depth(move(pos, seat, o), seat, without(dice, o.die)) === best,
  );
  if (best === 1) {
    const largest = Math.max(...legal.map((o) => o.die));
    legal = legal.filter((o) => o.die === largest);
  }
  return legal;
}

const die = (random: Random) => randInt(random, 6) + 1;
const expand = (a: number, b: number) => (a === b ? [a, a, a, a] : [a, b]);

/** Rolls for `seat`, skipping anyone who cannot move at all. */
function nextTurn(state: BackgammonState, seat: Seat, random: Random): BackgammonState {
  const passes: BackgammonState['passes'] = [];
  let mover = seat;
  // Both players being shut out forever is impossible; the bound is a safeguard.
  for (let tries = 0; tries < 200; tries += 1) {
    const rolled: [number, number] = [die(random), die(random)];
    const dice = expand(...rolled);
    if (legalMoves(state, mover, dice).length) return { ...state, turn: mover, dice, rolled, passes };
    passes.push({ seat: mover, dice: rolled });
    mover = other(mover);
  }
  return { ...state, over: { winner: null }, dice: [], passes };
}

export function startingPoints() {
  const points = Array<number>(24).fill(0);
  for (const seat of [0, 1] as const) {
    for (const [point, n] of [[23, 2], [12, 5], [7, 3], [5, 5]] as const) points[index(seat, point)] = n * sign(seat);
  }
  return points;
}

export const backgammon = turnGame<BackgammonState, BackgammonAction, BackgammonView>({
  id: 'backgammon',
  create(random) {
    // Opening roll: one die each, higher starts and plays both.
    let a = die(random);
    let b = die(random);
    for (let tries = 0; a === b && tries < 100; tries += 1) b = die(random);
    if (a === b) b = (a % 6) + 1;
    return {
      points: startingPoints(), bar: [0, 0], off: [0, 0], turn: a > b ? 0 : 1, over: null,
      dice: [a, b], rolled: [a, b], passes: [],
    };
  },
  parse: ({ from, die: d }) => (isInt(from, 0, BAR) && isInt(d, 1, 6) ? { from, die: d } : null),
  check: (state, a, seat) =>
    legalMoves(state, seat, state.dice).some((m) => m.from === a.from && m.die === a.die) ? null : 'ILLEGAL_MOVE',
  play(state, action, seat, random) {
    const next = { ...state, ...move(state, seat, action), dice: without(state.dice, action.die), passes: [] };
    if (next.off[seat] === 15) return { ...next, over: { winner: seat }, dice: [] };
    return legalMoves(next, seat, next.dice).length ? next : nextTurn(next, other(seat), random);
  },
  view: (state, seat) => ({
    ...state,
    legal: !state.over && state.turn === seat ? legalMoves(state, seat, state.dice) : [],
  }),
});
