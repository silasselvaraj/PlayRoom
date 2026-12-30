import { byScore, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const SIZES = [4, 3, 5];

export interface DotsState extends TurnState {
  /** Boxes per side. */
  size: number;
  /** Horizontal edges row by row, then vertical edges row by row. */
  edges: (Seat | null)[];
  boxes: (Seat | null)[];
  last: number | null;
}

export const edgeCount = (size: number) => 2 * size * (size + 1);

export const boxEdges = (size: number, box: number) => {
  const r = Math.floor(box / size);
  const c = box % size;
  const vertical = size * (size + 1) + r * (size + 1) + c;
  return [r * size + c, (r + 1) * size + c, vertical, vertical + 1];
};

export const dotsAndBoxes = turnGame<DotsState, { edge: number }, DotsState>({
  id: 'dots-and-boxes',
  create(_random, options) {
    const size = SIZES.includes(options.size as number) ? (options.size as number) : SIZES[0]!;
    return { size, edges: Array(edgeCount(size)).fill(null), boxes: Array(size * size).fill(null), turn: 0, over: null, last: null };
  },
  parse: ({ edge }) => (isInt(edge, 0, edgeCount(5) - 1) ? { edge } : null),
  check: (state, { edge }) => (state.edges[edge] === null ? null : 'ILLEGAL_MOVE'),
  play(state, { edge }, seat) {
    const edges = state.edges.with(edge, seat);
    let claimed = false;
    const boxes = state.boxes.map((owner, box) => {
      if (owner !== null || !boxEdges(state.size, box).every((e) => edges[e] !== null)) return owner;
      claimed = true;
      return seat;
    });
    const over = boxes.every((b) => b !== null)
      ? byScore([0, 1].map((s) => boxes.filter((b) => b === s).length))
      : null;
    return { ...state, edges, boxes, turn: claimed && !over ? seat : other(seat), over, last: edge };
  },
  view: (state) => state,
});
