// Carrom: flick the striker from your line to pocket your coins. The red queen
// must be pocketed and covered before either side can finish.
import { freeSpot, parseAim, simulate, type Shot, type Spot, type Table } from './discs.ts';
import { byScore, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const SIZE = 740;
const TURN_LIMIT = 150;
export const STRIKER = 0;
export const QUEEN = 19;
export const EACH = 9;

// Striker, nine white, nine black, the queen.
export const TABLE: Table = {
  width: SIZE,
  height: SIZE,
  radius: [27, ...Array<number>(EACH * 2 + 1).fill(19)],
  mass: [1.8, ...Array<number>(EACH * 2 + 1).fill(1)],
  friction: 380,
  drag: 0.5,
  power: 2100,
  pockets: [[0, 0], [SIZE, 0], [0, SIZE], [SIZE, SIZE]].map(([x, y]) => ({ x: x!, y: y!, r: 44 })),
};

/** Where the striker may be placed along a line: `at` runs 0 to 1000. */
export const strikerSpot = (seat: Seat, at: number): [number, number] => [150 + (at / 1000) * (SIZE - 300), seat === 0 ? SIZE - 110 : 110];

export const coinsOf = (seat: Seat) => Array.from({ length: EACH }, (_, i) => 1 + seat * EACH + i);

function opening(): Spot[] {
  const c = SIZE / 2;
  const gap = 38.4;
  const row = gap * 0.866;
  // A hexagon around the queen: six in the inner ring, twelve outside it.
  const places: [number, number][] = [];
  for (let line = -2; line <= 2; line += 1) {
    const count = 5 - Math.abs(line);
    for (let i = 0; i < count; i += 1) {
      const x = c + (i - (count - 1) / 2) * gap;
      const y = c + line * row;
      if (line !== 0 || i !== 2) places.push([x, y]);
    }
  }
  const spots: Spot[] = Array<Spot>(QUEEN + 1).fill(null);
  const next = [1, 1 + EACH];
  places.forEach((place, i) => {
    const side = i % 2;
    spots[next[side]!] = place;
    next[side]! += 1;
  });
  spots[QUEEN] = [c, c];
  return spots;
}

export interface CarromState extends TurnState {
  spots: Spot[];
  /** Who has pocketed and covered the queen. */
  queen: Seat | null;
  /** Set while a pocketed queen still needs covering. */
  covering: boolean;
  shots: number;
  replay: Shot | null;
  note: string | null;
}

export type CarromAction = { at: number; dx: number; dy: number };

const left = (spots: Spot[], seat: Seat) => coinsOf(seat).filter((i) => spots[i]).length;

export const carrom = turnGame<CarromState, CarromAction, CarromState>({
  id: 'carrom',
  create: () => ({ spots: opening(), queen: null, covering: false, shots: 0, replay: null, note: null, turn: 0, over: null }),
  parse(a) {
    const aim = parseAim(a);
    return a.type === 'shot' && aim && isInt(a.at, 0, 1000) ? { at: a.at, ...aim } : null;
  },
  check(state, { at }, seat) {
    const [x, y] = strikerSpot(seat, at);
    const blocked = state.spots.some((s, i) => i !== STRIKER && s && (s[0] - x) ** 2 + (s[1] - y) ** 2 < (TABLE.radius[0]! + TABLE.radius[i]!) ** 2);
    return blocked ? 'ILLEGAL_MOVE' : null;
  },
  play(state, { at, dx, dy }, seat) {
    const from = [...state.spots];
    from[STRIKER] = strikerSpot(seat, at);
    const replay: Shot = { from, disc: STRIKER, dx, dy };
    const { spots, potted } = simulate(TABLE, replay);
    const enemy = other(seat);
    const foul = potted.includes(STRIKER);
    const mine = potted.filter((i) => coinsOf(seat).includes(i));
    let { queen, covering } = state;
    let note: string | null = null;
    let again = false;

    const putBack = (disc: number) => {
      spots[disc] = freeSpot(TABLE, spots, disc, SIZE / 2, SIZE / 2);
    };
    spots[STRIKER] = null;
    const gotQueen = potted.includes(QUEEN);

    if (foul) {
      // Everything pocketed on a foul comes back, and one more as a penalty.
      for (const disc of mine) putBack(disc);
      if (gotQueen || covering) putBack(QUEEN);
      covering = false;
      const penalty = coinsOf(seat).find((i) => !spots[i]);
      if (penalty !== undefined) putBack(penalty);
      note = 'Foul: the striker went in.';
    } else if ((gotQueen || covering) && mine.length) {
      queen = seat;
      covering = false;
      again = true;
      note = 'Queen covered.';
    } else if (gotQueen) {
      covering = true;
      again = true;
      note = 'Queen pocketed: cover it with your next shot.';
    } else if (covering) {
      putBack(QUEEN);
      covering = false;
      note = 'Not covered: the queen returns.';
    } else {
      again = mine.length > 0;
    }

    // Nobody may finish while the queen is still in play.
    for (const side of [seat, enemy]) {
      if (queen === null && !covering && !left(spots, side)) {
        const last = potted.find((i) => coinsOf(side).includes(i));
        if (last !== undefined) {
          putBack(last);
          again = false;
          note = 'The queen must be covered first, so the last coin returns.';
        }
      }
    }

    const shots = state.shots + 1;
    let over = null;
    const done = [0, 1].filter((s) => !left(spots, s as Seat) && queen !== null) as Seat[];
    if (done.length) over = { winner: done.includes(seat) ? seat : done[0]! };
    else if (shots >= TURN_LIMIT) over = byScore([EACH - left(spots, 0), EACH - left(spots, 1)]);
    return { spots, queen, covering, shots, replay, note, turn: again ? seat : enemy, over };
  },
  view: (state) => state,
});
