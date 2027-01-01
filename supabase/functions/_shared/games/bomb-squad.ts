// Co-operative: one player sees the device, the other the manual. Three levels,
// each with a wire to cut and a keypad to press in order. Three mistakes and
// it goes off.
import { isInt, randInt, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Random, Seat } from './types.ts';

export const LEVELS = 3;
export const STRIKES = 3;
export const COLOURS = ['red', 'blue', 'yellow', 'white', 'black'] as const;
export const SYMBOLS = ['★', '☂', '♣', '☾', '⚑', '✿', '☀', '♞', '⚓', '✈', '♫', '☎'] as const;

type Colour = (typeof COLOURS)[number];

interface Rule {
  text: string;
  applies(wires: Colour[], serial: number): boolean;
  /** Index of the wire to cut. */
  cut(wires: Colour[]): number;
}

const count = (wires: Colour[], c: Colour) => wires.filter((w) => w === c).length;

export const RULE_BOOK: Rule[] = [
  { text: 'If there are two or more red wires, cut the first red wire.', applies: (w) => count(w, 'red') >= 2, cut: (w) => w.indexOf('red') },
  { text: 'If there is no blue wire, cut the second wire.', applies: (w) => count(w, 'blue') === 0, cut: () => 1 },
  { text: 'If the serial number is odd and the last wire is black, cut the last wire.', applies: (w, s) => s % 2 === 1 && w[w.length - 1] === 'black', cut: (w) => w.length - 1 },
  { text: 'If there is exactly one yellow wire, cut it.', applies: (w) => count(w, 'yellow') === 1, cut: (w) => w.indexOf('yellow') },
  { text: 'If the serial number is even and there is a white wire, cut the last white wire.', applies: (w, s) => s % 2 === 0 && count(w, 'white') > 0, cut: (w) => w.lastIndexOf('white') },
  { text: 'If the first wire is blue, cut the third wire.', applies: (w) => w[0] === 'blue', cut: () => 2 },
  { text: 'If there are no black wires, cut the first wire.', applies: (w) => count(w, 'black') === 0, cut: () => 0 },
];
const FALLBACK = 'Otherwise, cut the last wire.';

export interface BombState extends TurnState {
  level: number;
  strikes: number;
  wires: Colour[];
  serial: number;
  rules: number[];
  /** The correct press order, as it is printed in the manual. */
  order: string[];
  keys: string[];
  wireCut: number[];
  wireDone: boolean;
  pressed: string[];
  note: 'ok' | 'strike' | null;
}

export type BombAction = { type: 'cut'; wire: number } | { type: 'press'; key: number };

export interface BombView {
  level: number;
  strikes: number;
  note: BombState['note'];
  defusing: boolean;
  /** The defuser's side; null for the reader. */
  device: { wires: Colour[]; serial: number; cut: number[]; wireDone: boolean; keys: string[]; pressed: string[] } | null;
  /** The reader's side; null for the defuser. */
  manual: { rules: string[]; order: string[] } | null;
  over: boolean;
  defused: boolean;
}

export const correctWire = (state: Pick<BombState, 'rules' | 'wires' | 'serial'>) => {
  const rule = state.rules.map((i) => RULE_BOOK[i]!).find((r) => r.applies(state.wires, state.serial));
  return rule ? rule.cut(state.wires) : state.wires.length - 1;
};

function level(random: Random, n: number) {
  const wires = Array.from({ length: 3 + n }, () => COLOURS[randInt(random, COLOURS.length)]!);
  const order = shuffle(SYMBOLS, random).slice(0, 7);
  return {
    level: n,
    wires,
    serial: 100 + randInt(random, 900),
    rules: shuffle(RULE_BOOK.map((_, i) => i), random).slice(0, 4),
    order,
    keys: shuffle(shuffle(order, random).slice(0, 4), random),
    wireCut: [],
    wireDone: false,
    pressed: [],
  };
}

/** Seat 1 defuses the first level, then they swap. */
export const defuserOf = (n: number): Seat => (n % 2) as Seat;

export const bombSquad = turnGame<BombState, BombAction, BombView>({
  id: 'bomb-squad',
  create: (random) => ({ ...level(random, 1), strikes: 0, note: null, turn: defuserOf(1), over: null }),
  parse(a) {
    if (a.type === 'cut') return isInt(a.wire, 0, 5) ? { type: 'cut', wire: a.wire } : null;
    return a.type === 'press' && isInt(a.key, 0, 3) ? { type: 'press', key: a.key } : null;
  },
  check(state, action) {
    if (action.type === 'cut') {
      return !state.wireDone && action.wire < state.wires.length && !state.wireCut.includes(action.wire) ? null : 'ILLEGAL_MOVE';
    }
    return state.pressed.includes(state.keys[action.key]!) ? 'ILLEGAL_MOVE' : null;
  },
  play(previous, action, _seat, random) {
    const state = structuredClone(previous);
    let good: boolean;
    if (action.type === 'cut') {
      good = action.wire === correctWire(state);
      state.wireCut.push(action.wire);
      if (good) state.wireDone = true;
    } else {
      const wanted = state.order.filter((s) => state.keys.includes(s))[state.pressed.length];
      good = state.keys[action.key] === wanted;
      if (good) state.pressed.push(state.keys[action.key]!);
    }
    state.note = good ? 'ok' : 'strike';
    if (!good) {
      state.strikes += 1;
      if (state.strikes >= STRIKES) state.over = { winner: null };
      return state;
    }
    if (state.wireDone && state.pressed.length === state.keys.length) {
      if (state.level === LEVELS) state.over = { winner: null };
      else Object.assign(state, level(random, state.level + 1), { turn: defuserOf(state.level + 1) });
    }
    return state;
  },
  view(state, seat) {
    const defusing = defuserOf(state.level) === seat;
    return {
      level: state.level,
      strikes: state.strikes,
      note: state.note,
      defusing,
      device: defusing
        ? { wires: state.wires, serial: state.serial, cut: state.wireCut, wireDone: state.wireDone, keys: state.keys, pressed: state.pressed }
        : null,
      manual: defusing ? null : { rules: [...state.rules.map((i) => RULE_BOOK[i]!.text), FALLBACK], order: state.order },
      over: state.over !== null,
      defused: state.over !== null && state.strikes < STRIKES,
    };
  },
});
