// Flick football: fire one of your five players into the ball. First to three.
import { freeSpot, parseAim, simulate, type Shot, type Spot, type Table } from './discs.ts';
import { byScore, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const GOALS = 3;
const TURN_LIMIT = 200;
const W = 600;
const H = 900;
const FROM = 200;
const TO = 400;
export const BALL = 0;
export const PER_SIDE = 5;

// Ball, five players each, then the four goalposts.
export const TABLE: Table = {
  width: W,
  height: H,
  radius: [17, ...Array<number>(PER_SIDE * 2).fill(30), 8, 8, 8, 8],
  mass: [0.5, ...Array<number>(PER_SIDE * 2).fill(1.6), 0, 0, 0, 0],
  friction: 260,
  drag: 0.7,
  power: 1700,
  goal: { from: FROM, to: TO, disc: BALL },
};

/** Seat 0 defends the bottom goal. */
const FORMATION: [number, number][] = [[300, 850], [170, 720], [430, 720], [200, 570], [400, 570]];

const kickOff = (): Spot[] => [
  [W / 2, H / 2],
  ...FORMATION.map(([x, y]): Spot => [x, y]),
  ...FORMATION.map(([x, y]): Spot => [W - x, H - y]),
  [FROM, 8], [TO, 8], [FROM, H - 8], [TO, H - 8],
];

export const owns = (seat: Seat, disc: number) => disc >= 1 + seat * PER_SIDE && disc <= PER_SIDE + seat * PER_SIDE;

export interface FootballState extends TurnState {
  spots: Spot[];
  score: [number, number];
  shots: number;
  /** The shot just taken, so both screens can show it. */
  replay: Shot | null;
  scored: Seat | null;
}

export type FootballAction = { disc: number; dx: number; dy: number };

export const football = turnGame<FootballState, FootballAction, FootballState>({
  id: 'football',
  create: () => ({ spots: kickOff(), score: [0, 0], shots: 0, replay: null, scored: null, turn: 0, over: null }),
  parse(a) {
    const aim = parseAim(a);
    return a.type === 'shot' && aim && isInt(a.disc, 1, PER_SIDE * 2) ? { disc: a.disc, ...aim } : null;
  },
  check: (_state, action, seat) => (owns(seat, action.disc) ? null : 'ILLEGAL_MOVE'),
  play(state, action, seat) {
    const replay: Shot = { from: state.spots, ...action };
    const { spots, goal } = simulate(TABLE, replay);
    const score = [...state.score] as FootballState['score'];
    const shots = state.shots + 1;
    let scored: Seat | null = null;
    let turn = other(seat);
    let next = spots;
    if (goal) {
      // A ball in the top goal is seat 0's point, whoever put it there.
      scored = goal === 'top' ? 0 : 1;
      score[scored] += 1;
      turn = other(scored);
      next = kickOff();
    } else {
      // A ball that stops in a goal mouth is eased back onto the pitch.
      const [x, y] = next[BALL]!;
      const r = TABLE.radius[BALL]!;
      if (y < r || y > H - r) next = next.map((s, i) => (i === BALL ? freeSpot(TABLE, next, BALL, x, Math.min(Math.max(y, r), H - r)) : s));
    }
    const over = scored !== null && score[scored] >= GOALS ? { winner: scored } : shots >= TURN_LIMIT ? byScore(score) : null;
    return { spots: next, score, shots, replay, scored, turn, over };
  },
  view: (state) => state,
});
