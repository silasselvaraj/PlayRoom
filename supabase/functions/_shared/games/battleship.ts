import { inside, isInt, obj, other } from './kit.ts';
import type { GameEngine, GameResult, Seat } from './types.ts';

export const SIZE = 10;
export const FLEET = [5, 4, 3, 3, 2];

export interface Ship {
  x: number;
  y: number;
  horizontal: boolean;
}

export interface BattleshipState {
  /** Null until that seat has placed. Cells of each ship, in fleet order. */
  fleets: [number[][] | null, number[][] | null];
  shots: [number[], number[]];
  turn: Seat;
  over: GameResult | null;
}

export type BattleshipAction = { type: 'place'; ships: Ship[] } | { type: 'fire'; cell: number };

export interface Shot {
  cell: number;
  hit: boolean;
}

export interface BattleshipView {
  phase: 'placing' | 'firing';
  myShips: number[][] | null;
  opponentReady: boolean;
  myShots: Shot[];
  theirShots: Shot[];
  /** Enemy ships that have been sunk; every enemy ship once the game is over. */
  enemyShips: number[][];
  sunk: { mine: number; theirs: number };
}

export const shipCells = (ship: Ship, length: number): number[] | null => {
  const cells: number[] = [];
  for (let i = 0; i < length; i += 1) {
    const x = ship.x + (ship.horizontal ? i : 0);
    const y = ship.y + (ship.horizontal ? 0 : i);
    if (!inside(y, x, SIZE, SIZE)) return null;
    cells.push(y * SIZE + x);
  }
  return cells;
};

/** Ships in fleet order, on the board and not overlapping; touching is allowed. */
export function layout(ships: Ship[]): number[][] | null {
  if (ships.length !== FLEET.length) return null;
  const fleet = ships.map((ship, i) => shipCells(ship, FLEET[i]!));
  if (fleet.some((cells) => !cells)) return null;
  const all = fleet.flat() as number[];
  return new Set(all).size === all.length ? (fleet as number[][]) : null;
}

const sunkShips = (fleet: number[][] | null, shots: number[]) =>
  (fleet ?? []).filter((ship) => ship.every((cell) => shots.includes(cell)));

export const battleship: GameEngine<BattleshipState, BattleshipAction, BattleshipView> = {
  id: 'battleship',
  // Both admirals place at once.
  simultaneous: true,
  createState: () => ({ fleets: [null, null], shots: [[], []], turn: 0, over: null }),
  parseAction(input) {
    const a = obj(input);
    if (a.type === 'fire') return isInt(a.cell, 0, SIZE * SIZE - 1) ? { type: 'fire', cell: a.cell } : null;
    if (a.type !== 'place' || !Array.isArray(a.ships) || a.ships.length !== FLEET.length) return null;
    const ships = a.ships.map((raw) => obj(raw));
    if (!ships.every((s) => isInt(s.x, 0, 9) && isInt(s.y, 0, 9) && typeof s.horizontal === 'boolean')) return null;
    return { type: 'place', ships: ships.map((s) => ({ x: s.x, y: s.y, horizontal: s.horizontal }) as Ship) };
  },
  validate(state, action, seat) {
    if (state.over) return 'MATCH_OVER';
    const placing = !state.fleets[0] || !state.fleets[1];
    if (action.type === 'place') return state.fleets[seat] || !layout(action.ships) ? 'ILLEGAL_MOVE' : null;
    if (placing) return 'ILLEGAL_MOVE';
    if (state.turn !== seat) return 'NOT_YOUR_TURN';
    return state.shots[seat].includes(action.cell) ? 'ILLEGAL_MOVE' : null;
  },
  apply(state, action, seat) {
    if (action.type === 'place') {
      const fleets = [...state.fleets] as BattleshipState['fleets'];
      fleets[seat] = layout(action.ships);
      return { ...state, fleets };
    }
    const shots = [...state.shots] as BattleshipState['shots'];
    shots[seat] = [...shots[seat], action.cell];
    const fleet = state.fleets[other(seat)]!;
    const won = sunkShips(fleet, shots[seat]).length === fleet.length;
    return { ...state, shots, turn: other(seat), over: won ? { winner: seat } : null };
  },
  turn: (state) => (state.over || !state.fleets[0] || !state.fleets[1] ? null : state.turn),
  result: (state) => state.over,
  view(state, seat) {
    const enemy = other(seat);
    const report = (shooter: Seat): Shot[] => {
      const occupied = new Set((state.fleets[other(shooter)] ?? []).flat());
      return state.shots[shooter].map((cell) => ({ cell, hit: occupied.has(cell) }));
    };
    const enemySunk = sunkShips(state.fleets[enemy], state.shots[seat]);
    return {
      phase: state.fleets[0] && state.fleets[1] ? 'firing' : 'placing',
      myShips: state.fleets[seat],
      opponentReady: state.fleets[enemy] !== null,
      myShots: report(seat),
      theirShots: report(enemy),
      enemyShips: state.over ? (state.fleets[enemy] ?? []) : enemySunk,
      sunk: { mine: sunkShips(state.fleets[seat], state.shots[enemy]).length, theirs: enemySunk.length },
    };
  },
  isPublic: (action) => action.type === 'fire',
};
