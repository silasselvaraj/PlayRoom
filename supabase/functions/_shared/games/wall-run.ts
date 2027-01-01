// A race across a 7×7 board. Each turn, take a step or build a wall two squares
// long. A wall may never cut off either player's last route.
import { inside, isInt, ORTHOGONAL, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const SIZE = 7;
export const WALLS = 6;
const TURN_LIMIT = 200;

export interface Wall {
  /** The crossing at the bottom right of square (r, c). */
  r: number;
  c: number;
  across: boolean;
}

export interface WallState extends TurnState {
  pawns: [number, number];
  walls: Wall[];
  left: [number, number];
  moves: number;
}

export type WallAction = { type: 'step'; to: number } | ({ type: 'wall' } & Wall);

export interface WallView extends WallState {
  steps: number[];
  /** Places a wall may legally go now. */
  sites: Wall[];
}

export const goalRow = (seat: Seat) => (seat === 0 ? 0 : SIZE - 1);

function blocked(walls: Wall[], from: number, to: number) {
  const r = Math.floor(from / SIZE);
  const c = from % SIZE;
  const tr = Math.floor(to / SIZE);
  const tc = to % SIZE;
  return walls.some((w) =>
    w.across
      ? c === tc && (c === w.c || c === w.c + 1) && Math.min(r, tr) === w.r && r !== tr
      : r === tr && (r === w.r || r === w.r + 1) && Math.min(c, tc) === w.c && c !== tc,
  );
}

const neighbours = (walls: Wall[], cell: number) =>
  ORTHOGONAL.flatMap(([dr, dc]) => {
    const r = Math.floor(cell / SIZE) + dr;
    const c = (cell % SIZE) + dc;
    return inside(r, c, SIZE, SIZE) && !blocked(walls, cell, r * SIZE + c) ? [r * SIZE + c] : [];
  });

export function hasRoute(walls: Wall[], from: number, row: number) {
  const seen = new Set([from]);
  const queue = [from];
  for (let i = 0; i < queue.length; i += 1) {
    const cell = queue[i]!;
    if (Math.floor(cell / SIZE) === row) return true;
    for (const next of neighbours(walls, cell)) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

/** Steps for a seat. Next to the rival, you may move on to any square beside them. */
export function stepsFor(state: Pick<WallState, 'pawns' | 'walls'>, seat: Seat) {
  const me = state.pawns[seat];
  const them = state.pawns[other(seat)];
  const near = neighbours(state.walls, me);
  const out = near.filter((cell) => cell !== them);
  if (near.includes(them)) {
    for (const cell of neighbours(state.walls, them)) if (cell !== me && !out.includes(cell)) out.push(cell);
  }
  return out;
}

export function wallFits(state: Pick<WallState, 'pawns' | 'walls'>, wall: Wall) {
  const clash = state.walls.some((w) => {
    if (w.r === wall.r && w.c === wall.c) return true;
    if (w.across !== wall.across) return false;
    return wall.across ? w.r === wall.r && Math.abs(w.c - wall.c) === 1 : w.c === wall.c && Math.abs(w.r - wall.r) === 1;
  });
  if (clash) return false;
  const walls = [...state.walls, wall];
  return hasRoute(walls, state.pawns[0], goalRow(0)) && hasRoute(walls, state.pawns[1], goalRow(1));
}

const SITES: Wall[] = Array.from({ length: (SIZE - 1) ** 2 }, (_, i) => ({ r: Math.floor(i / (SIZE - 1)), c: i % (SIZE - 1) }))
  .flatMap(({ r, c }) => [{ r, c, across: true }, { r, c, across: false }]);

export const wallRun = turnGame<WallState, WallAction, WallView>({
  id: 'wall-run',
  create: () => ({
    pawns: [SIZE * (SIZE - 1) + 3, 3], walls: [], left: [WALLS, WALLS], moves: 0, turn: 0, over: null,
  }),
  parse(a) {
    if (a.type === 'step') return isInt(a.to, 0, SIZE * SIZE - 1) ? { type: 'step', to: a.to } : null;
    return a.type === 'wall' && isInt(a.r, 0, SIZE - 2) && isInt(a.c, 0, SIZE - 2) && typeof a.across === 'boolean'
      ? { type: 'wall', r: a.r, c: a.c, across: a.across }
      : null;
  },
  check(state, action, seat) {
    if (action.type === 'step') return stepsFor(state, seat).includes(action.to) ? null : 'ILLEGAL_MOVE';
    return state.left[seat] > 0 && wallFits(state, action) ? null : 'ILLEGAL_MOVE';
  },
  play(state, action, seat) {
    const next = { ...state, turn: other(seat), moves: state.moves + 1 };
    if (action.type === 'step') {
      next.pawns = [...state.pawns] as WallState['pawns'];
      next.pawns[seat] = action.to;
      if (Math.floor(action.to / SIZE) === goalRow(seat)) next.over = { winner: seat };
    } else {
      next.walls = [...state.walls, { r: action.r, c: action.c, across: action.across }];
      next.left = [...state.left] as WallState['left'];
      next.left[seat] -= 1;
    }
    // Boxed in with no step and no wall, or going round in circles.
    const stuck = !next.over && !stepsFor(next, next.turn).length && !(next.left[next.turn] > 0 && SITES.some((w) => wallFits(next, w)));
    if (stuck || (!next.over && next.moves >= TURN_LIMIT)) next.over = { winner: null };
    return next;
  },
  view(state, seat) {
    const mine = !state.over && state.turn === seat;
    return {
      ...state,
      steps: mine ? stepsFor(state, seat) : [],
      sites: mine && state.left[seat] > 0 ? SITES.filter((w) => wallFits(state, w)) : [],
    };
  },
});
