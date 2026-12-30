// Turn and place mirrors until the beam reaches your own crystal.
import { inside, isInt, other, randInt, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Random, Seat } from './types.ts';

export const SIZE = 7;
export const SOURCE_ROW = 3;
export const STOCK = 3;
export const TARGET = 2;
export const MOVE_LIMIT = 80;
/** Exit points on the rim: seat 0's crystal is above the board, seat 1's below. */
export const CRYSTALS: { side: 'top' | 'bottom'; col: number }[] = [
  { side: 'top', col: 5 },
  { side: 'bottom', col: 5 },
];

export type Tile = '/' | '\\' | '#' | null;

export interface LightState extends TurnState {
  grid: Tile[];
  stock: [number, number];
  score: [number, number];
  /** The mirror turned last, which may not be turned straight back. */
  turned: number | null;
  moves: number;
}

export type LightAction = { type: 'turn' | 'place'; cell: number; mirror?: '/' | '\\' };

export interface LightView extends LightState {
  beam: number[];
  lit: Seat | null;
}

/** Follows the beam from the left edge. */
export function trace(grid: Tile[]): { path: number[]; lit: Seat | null } {
  let r = SOURCE_ROW;
  let c = 0;
  let dr = 0;
  let dc = 1;
  const path: number[] = [];
  // A mirror path entering from outside cannot loop; the bound is a safeguard.
  for (let step = 0; step < SIZE * SIZE * 4; step += 1) {
    if (!inside(r, c, SIZE, SIZE)) {
      const side = r < 0 ? 'top' : r >= SIZE ? 'bottom' : null;
      const lit = CRYSTALS.findIndex((t) => t.side === side && t.col === c);
      return { path, lit: lit === -1 ? null : (lit as Seat) };
    }
    const cell = r * SIZE + c;
    path.push(cell);
    const tile = grid[cell];
    if (tile === '#') break;
    if (tile === '/') [dr, dc] = [-dc, -dr];
    else if (tile === '\\') [dr, dc] = [dc, dr];
    r += dr;
    c += dc;
  }
  return { path, lit: null };
}

function apply(grid: Tile[], action: LightAction): Tile[] {
  const tile = action.type === 'place' ? action.mirror! : grid[action.cell] === '/' ? '\\' : '/';
  return grid.with(action.cell, tile);
}

const singleMoves = (grid: Tile[]): LightAction[] =>
  grid.flatMap((tile, cell): LightAction[] =>
    tile === null
      ? [{ type: 'place', cell, mirror: '/' }, { type: 'place', cell, mirror: '\\' }]
      : tile === '#' ? [] : [{ type: 'turn', cell }],
  );

/** A layout where nothing is lit and no single move lights anything. */
export function board(random: Random): Tile[] {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const cells = shuffle(Array.from({ length: SIZE * SIZE }, (_, i) => i), random)
      .filter((i) => i !== SOURCE_ROW * SIZE);
    const grid: Tile[] = Array(SIZE * SIZE).fill(null);
    for (const cell of cells.slice(0, 9)) grid[cell] = randInt(random, 2) ? '/' : '\\';
    for (const cell of cells.slice(9, 13)) grid[cell] = '#';
    if (trace(grid).lit === null && singleMoves(grid).every((m) => trace(apply(grid, m)).lit === null)) return grid;
  }
  return Array(SIZE * SIZE).fill(null);
}

export const lightshift = turnGame<LightState, LightAction, LightView>({
  id: 'lightshift',
  create: (random) => ({ grid: board(random), stock: [STOCK, STOCK], score: [0, 0], turned: null, moves: 0, turn: 0, over: null }),
  parse({ type, cell, mirror }) {
    if (!isInt(cell, 0, SIZE * SIZE - 1)) return null;
    if (type === 'turn') return { type, cell };
    return type === 'place' && (mirror === '/' || mirror === '\\') ? { type, cell, mirror } : null;
  },
  check(state, action, seat) {
    const tile = state.grid[action.cell];
    if (action.type === 'turn') {
      if ((tile !== '/' && tile !== '\\') || state.turned === action.cell) return 'ILLEGAL_MOVE';
    } else if (tile !== null || !state.stock[seat] || action.cell === SOURCE_ROW * SIZE) return 'ILLEGAL_MOVE';
    // You may never light your opponent's crystal for them.
    return trace(apply(state.grid, action)).lit === other(seat) ? 'ILLEGAL_MOVE' : null;
  },
  play(state, action, seat, random) {
    let grid = apply(state.grid, action);
    let stock = [...state.stock] as [number, number];
    if (action.type === 'place') stock[seat] -= 1;
    const score = [...state.score] as [number, number];
    let turned = action.type === 'turn' ? action.cell : null;
    const scored = trace(grid).lit === seat;
    if (scored) {
      score[seat] += 1;
      grid = board(random);
      stock = [STOCK, STOCK];
      turned = null;
    }
    const moves = state.moves + 1;
    const over = score[seat] >= TARGET
      ? { winner: seat }
      : moves >= MOVE_LIMIT
        ? { winner: score[0] === score[1] ? null : ((score[0] > score[1] ? 0 : 1) as Seat) }
        : null;
    return { grid, stock, score, turned, moves, turn: other(seat), over };
  },
  view(state) {
    const { path, lit } = trace(state.grid);
    return { ...state, beam: path, lit };
  },
});
