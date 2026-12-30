import { isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export interface Island {
  name: string;
  x: number;
  y: number;
  value: number;
}

/** Point-symmetric: island i mirrors island 11 - i. */
export const ISLANDS: Island[] = [
  { name: 'West Haven', x: 8, y: 50, value: 1 },
  { name: 'Palm Cay', x: 24, y: 22, value: 1 },
  { name: 'Coral Rock', x: 24, y: 78, value: 1 },
  { name: 'Mist Isle', x: 40, y: 8, value: 2 },
  { name: 'Turtle Back', x: 38, y: 48, value: 3 },
  { name: 'Kelp Shoal', x: 44, y: 90, value: 2 },
  { name: 'Gull Perch', x: 56, y: 10, value: 2 },
  { name: 'Ember Peak', x: 62, y: 52, value: 3 },
  { name: 'Anchor Point', x: 60, y: 92, value: 2 },
  { name: 'Shell Bank', x: 76, y: 22, value: 1 },
  { name: 'Reef End', x: 76, y: 78, value: 1 },
  { name: 'East Haven', x: 92, y: 50, value: 1 },
];
export const BRIDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 4], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [3, 4], [5, 8], [5, 4],
  [4, 7], [6, 9], [6, 7], [7, 8], [7, 9], [7, 10], [8, 10], [9, 11], [10, 11], [7, 11],
];
export const HOMES: [number, number] = [0, 11];
export const AP = 3;
export const MAX_TROOPS = 6;
export const TURNS_EACH = 12;

export const linked = (a: number, b: number) => BRIDGES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export interface IslandState extends TurnState {
  owner: (Seat | null)[];
  troops: number[];
  ap: number;
  turnsLeft: [number, number];
  note: { seat: Seat; from: number; to: number; captured: boolean } | null;
}

export type IslandAction = { type: 'reinforce'; island: number } | { type: 'attack'; from: number; to: number } | { type: 'end' };

export interface IslandView extends IslandState {
  score: [number, number];
}

const points = (state: IslandState, seat: Seat) =>
  state.owner.reduce<number>((sum, o, i) => sum + (o === seat ? ISLANDS[i]!.value : 0), 0);
const army = (state: IslandState, seat: Seat) =>
  state.owner.reduce<number>((sum, o, i) => sum + (o === seat ? state.troops[i]! : 0), 0);

function judge(state: IslandState): TurnState['over'] {
  for (const seat of [0, 1] as const) if (!state.owner.includes(seat)) return { winner: other(seat) };
  if (state.turnsLeft.some((t) => t > 0)) return null;
  const a = points(state, 0) * 100 + army(state, 0);
  const b = points(state, 1) * 100 + army(state, 1);
  return { winner: a === b ? null : a > b ? 0 : 1 };
}

export const islandWars = turnGame<IslandState, IslandAction, IslandView>({
  id: 'island-wars',
  create() {
    const owner: (Seat | null)[] = ISLANDS.map((_, i) => (i === HOMES[0] ? 0 : i === HOMES[1] ? 1 : null));
    // Neutral islands are defended by their value; the second player gets an extra troop.
    const troops = ISLANDS.map((island, i) => (i === HOMES[0] ? 3 : i === HOMES[1] ? 4 : Math.min(2, island.value)));
    return { owner, troops, ap: AP, turnsLeft: [TURNS_EACH, TURNS_EACH], note: null, turn: 0, over: null };
  },
  parse(a) {
    if (a.type === 'end') return { type: 'end' };
    if (a.type === 'reinforce') return isInt(a.island, 0, 11) ? { type: 'reinforce', island: a.island } : null;
    return a.type === 'attack' && isInt(a.from, 0, 11) && isInt(a.to, 0, 11) ? { type: 'attack', from: a.from, to: a.to } : null;
  },
  check(state, a, seat) {
    if (a.type === 'end') return null;
    if (a.type === 'reinforce') {
      return state.owner[a.island] === seat && state.troops[a.island]! < MAX_TROOPS ? null : 'ILLEGAL_MOVE';
    }
    return state.owner[a.from] === seat && state.owner[a.to] !== seat && linked(a.from, a.to) && state.troops[a.from]! >= 2
      ? null
      : 'ILLEGAL_MOVE';
  },
  play(previous, action, seat) {
    const state = structuredClone(previous);
    state.note = null;
    let done = action.type === 'end';
    if (action.type === 'reinforce') {
      state.troops[action.island]! += 1;
      state.ap -= 1;
    } else if (action.type === 'attack') {
      const { from, to } = action;
      const attackers = state.troops[from]! - 1;
      const defenders = state.troops[to]!;
      const captured = attackers > defenders;
      if (captured) {
        state.owner[to] = seat;
        state.troops[to] = attackers - defenders;
      } else state.troops[to] = Math.max(1, defenders - (attackers - 1));
      state.troops[from] = 1;
      state.ap -= 1;
      state.note = { seat, from, to, captured };
    }
    if (state.ap <= 0) done = true;
    if (done) {
      state.turnsLeft[seat] -= 1;
      state.turn = other(seat);
      state.ap = AP;
    }
    state.over = judge(state);
    return state;
  },
  view: (state) => ({ ...state, score: [points(state, 0), points(state, 1)] }),
});
