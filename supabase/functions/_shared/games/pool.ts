// Eight-ball: clear your group (solids or stripes), then pot the 8. A foul
// gives the other player the cue ball in hand.
import { freeSpot, parseAim, simulate, type Shot, type Spot, type Table } from './discs.ts';
import { byScore, isInt, obj, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

const W = 500;
const H = 1000;
const R = 14;
const TURN_LIMIT = 200;
export const CUE = 0;
export const EIGHT = 8;

export const TABLE: Table = {
  width: W,
  height: H,
  radius: Array<number>(16).fill(R),
  mass: Array<number>(16).fill(1),
  friction: 150,
  drag: 0.55,
  power: 2200,
  pockets: [[0, 0], [W, 0], [0, H / 2], [W, H / 2], [0, H], [W, H]].map(([x, y]) => ({ x: x!, y: y!, r: 30 })),
};

export type Group = 'solids' | 'stripes';
export const groupOf = (ball: number): Group | null => (ball > 0 && ball < EIGHT ? 'solids' : ball > EIGHT ? 'stripes' : null);

// Rows of the triangle from its point, with the 8 in the middle.
const RACK = [[1], [9, 2], [10, 8, 3], [11, 4, 12, 5], [6, 13, 7, 14, 15]];

function rack(): Spot[] {
  const spots: Spot[] = Array<Spot>(16).fill(null);
  RACK.forEach((row, line) =>
    row.forEach((ball, i) => {
      spots[ball] = [W / 2 + (i - line / 2) * (R * 2 + 0.4), H * 0.28 - line * (R * 1.75 + 0.4)];
    }),
  );
  spots[CUE] = [W / 2, H * 0.75];
  return spots;
}

export interface PoolState extends TurnState {
  spots: Spot[];
  /** Seat 0's group once decided; seat 1 has the other. */
  group: Group | null;
  inHand: boolean;
  shots: number;
  replay: Shot | null;
  note: string | null;
}

export type PoolAction = { dx: number; dy: number; place: [number, number] | null };

export const groupFor = (group: Group | null, seat: Seat): Group | null =>
  group === null ? null : seat === 0 ? group : group === 'solids' ? 'stripes' : 'solids';

const remaining = (spots: Spot[], group: Group) => spots.filter((s, i) => s && groupOf(i) === group).length;

/** True if the cue ball may be set down here. */
export const canPlace = (spots: Spot[], x: number, y: number) =>
  x >= R && x <= W - R && y >= R && y <= H - R && spots.every((s, i) => i === CUE || !s || (s[0] - x) ** 2 + (s[1] - y) ** 2 >= (R * 2) ** 2);

export const pool = turnGame<PoolState, PoolAction, PoolState>({
  id: 'pool',
  create: () => ({ spots: rack(), group: null, inHand: false, shots: 0, replay: null, note: null, turn: 0, over: null }),
  parse(a) {
    const aim = parseAim(a);
    if (a.type !== 'shot' || !aim) return null;
    if (a.place === undefined || a.place === null) return { ...aim, place: null };
    const { x, y } = obj(a.place);
    return isInt(x, 0, W) && isInt(y, 0, H) ? { ...aim, place: [x, y] } : null;
  },
  check(state, { place }) {
    if (!place) return null;
    return state.inHand && canPlace(state.spots, place[0], place[1]) ? null : 'ILLEGAL_MOVE';
  },
  play(state, { dx, dy, place }, seat) {
    const from = [...state.spots];
    if (place) from[CUE] = place;
    const replay: Shot = { from, disc: CUE, dx, dy };
    const { spots, potted, firstHit } = simulate(TABLE, replay);
    const enemy = other(seat);
    const mine = groupFor(state.group, seat);
    // What had to be hit first: your group, or the 8 once it is cleared.
    const onEight = mine !== null && remaining(state.spots, mine) === 0;
    const target = firstHit === null ? null : groupOf(firstHit);
    const foul =
      potted.includes(CUE) || firstHit === null || (onEight ? firstHit !== EIGHT : firstHit === EIGHT || (mine !== null && target !== mine));
    const breaking = state.shots === 0;
    const shots = state.shots + 1;
    let { group } = state;
    let over = null;

    if (potted.includes(EIGHT)) {
      if (breaking) spots[EIGHT] = freeSpot(TABLE, spots, EIGHT, W / 2, H * 0.22);
      else over = { winner: onEight && !foul ? seat : enemy };
    }
    if (potted.includes(CUE)) spots[CUE] = freeSpot(TABLE, spots, CUE, W / 2, H * 0.75);

    const first = potted.find((i) => groupOf(i) !== null);
    if (!group && !foul && !breaking && first !== undefined) {
      const won = groupOf(first)!;
      group = seat === 0 ? won : won === 'solids' ? 'stripes' : 'solids';
    }
    const own = groupFor(group, seat);
    const again = !foul && potted.some((i) => i !== CUE && (own ? groupOf(i) === own : groupOf(i) !== null));
    if (!over && shots >= TURN_LIMIT) {
      const cleared = (s: Seat) => (group ? 7 - remaining(spots, groupFor(group, s)!) : 0);
      over = byScore([cleared(0), cleared(1)]);
    }
    const note = foul ? 'Foul: the other player places the cue ball.' : null;
    return { spots, group, inHand: foul, shots, replay, note, turn: again ? seat : enemy, over };
  },
  view: (state) => state,
});
