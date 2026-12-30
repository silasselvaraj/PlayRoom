import { byScore, inside, isInt, ORTHOGONAL, other, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Random, Seat } from './types.ts';

export const SIZE = 8;
export const ACTIONS = 3;
export const TURNS_EACH = 15;
export const SET_BONUS = 5;
export const WALLS = [10, 13, 25, 30, 33, 38, 50, 53];
export const START: [number, number] = [0, 63];

export interface TreasureState extends TurnState {
  at: [number, number];
  /** Cell to value (1, 3 or 5). */
  treasure: Record<number, number>;
  /** Hidden until stepped on. */
  traps: number[];
  sprung: number[];
  boots: number[];
  ap: number;
  turnsLeft: [number, number];
  score: [number, number];
  found: [number[], number[]];
  setBonus: Seat | null;
  note: { seat: Seat; what: 'treasure' | 'trap' | 'boots' | 'shove' | 'set'; value: number } | null;
}

export type TreasureView = Omit<TreasureState, 'traps'>;
export type TreasureAction = { to: number } | { end: true };

const adjacent = (a: number, b: number) =>
  Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) + Math.abs((a % SIZE) - (b % SIZE)) === 1;

export function targets(state: Pick<TreasureState, 'at' | 'ap'>, seat: Seat): number[] {
  const from = state.at[seat];
  const enemy = state.at[other(seat)];
  return ORTHOGONAL.flatMap(([dr, dc]) => {
    const r = Math.floor(from / SIZE) + dr;
    const c = (from % SIZE) + dc;
    const to = r * SIZE + c;
    if (!inside(r, c, SIZE, SIZE) || WALLS.includes(to)) return [];
    // Moving onto the opponent is a shove, which costs two actions.
    return to === enemy && state.ap < 2 ? [] : [to];
  });
}

/** Items are placed in mirrored pairs so neither corner is favoured. */
function scatter(random: Random) {
  const free = [];
  for (let i = 1; i < (SIZE * SIZE) / 2; i += 1) {
    if (!WALLS.includes(i) && !adjacent(i, START[0])) free.push(i);
  }
  const spots = shuffle(free, random);
  const pairs = (n: number) => spots.splice(0, n).flatMap((i) => [i, SIZE * SIZE - 1 - i]);
  const treasure: Record<number, number> = {};
  for (const [value, n] of [[5, 2], [3, 3], [1, 5]] as const) for (const cell of pairs(n)) treasure[cell] = value;
  return { treasure, traps: pairs(3), boots: pairs(2) };
}

export const treasureRun = turnGame<TreasureState, TreasureAction, TreasureView>({
  id: 'treasure-run',
  create: (random) => ({
    at: [...START], ...scatter(random), sprung: [], ap: ACTIONS, turnsLeft: [TURNS_EACH, TURNS_EACH],
    score: [0, 0], found: [[], []], setBonus: null, note: null, turn: 0, over: null,
  }),
  parse: (a) => (a.end === true ? { end: true } : isInt(a.to, 0, SIZE * SIZE - 1) ? { to: a.to } : null),
  check: (state, a, seat) => ('end' in a || targets(state, seat).includes(a.to) ? null : 'ILLEGAL_MOVE'),
  play(state, action, seat) {
    const enemy = other(seat);
    const next: TreasureState = structuredClone(state);
    next.note = null;
    let endTurn = 'end' in action;
    if ('to' in action) {
      const { to } = action;
      if (to === next.at[enemy]) {
        // Shove: steal up to two points; nobody changes place.
        const stolen = Math.min(2, next.score[enemy]);
        next.score[enemy] -= stolen;
        next.score[seat] += stolen;
        next.ap -= 2;
        next.note = { seat, what: 'shove', value: stolen };
      } else {
        next.at[seat] = to;
        next.ap -= 1;
        const value = next.treasure[to];
        if (value) {
          delete next.treasure[to];
          next.score[seat] += value;
          next.found[seat].push(value);
          next.note = { seat, what: 'treasure', value };
          if (next.setBonus === null && [1, 3, 5].every((v) => next.found[seat].includes(v))) {
            next.setBonus = seat;
            next.score[seat] += SET_BONUS;
            next.note = { seat, what: 'set', value: SET_BONUS };
          }
        }
        if (next.boots.includes(to)) {
          next.boots = next.boots.filter((b) => b !== to);
          next.ap += 2;
          next.note = { seat, what: 'boots', value: 2 };
        }
        if (next.traps.includes(to)) {
          next.traps = next.traps.filter((t) => t !== to);
          next.sprung.push(to);
          const lost = Math.min(2, next.score[seat]);
          next.score[seat] -= lost;
          next.note = { seat, what: 'trap', value: lost };
          endTurn = true;
        }
      }
      if (next.ap <= 0) endTurn = true;
    }
    if (endTurn) {
      next.turnsLeft[seat] -= 1;
      next.turn = enemy;
      next.ap = ACTIONS;
    }
    if (!Object.keys(next.treasure).length || next.turnsLeft.every((t) => t === 0)) next.over = byScore(next.score);
    return next;
  },
  view: ({ traps: _traps, ...state }) => state,
});
