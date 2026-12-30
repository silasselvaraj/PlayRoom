// Step to a neighbouring tile, then crack any free tile. A player who cannot
// step on their turn loses.
import { inside, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const SIZE = 7;

export interface IceState extends TurnState {
  cracked: boolean[];
  pawns: [number, number];
  last: { to: number; crack: number } | null;
}

export interface IceView extends IceState {
  /** Tiles this player may step to now. */
  steps: number[];
}

const free = (state: Pick<IceState, 'cracked' | 'pawns'>, cell: number) =>
  !state.cracked[cell] && !state.pawns.includes(cell);

export function iceSteps(state: Pick<IceState, 'cracked' | 'pawns'>, seat: Seat) {
  const at = state.pawns[seat];
  const r = Math.floor(at / SIZE);
  const c = at % SIZE;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      const cell = (r + dr) * SIZE + c + dc;
      if (inside(r + dr, c + dc, SIZE, SIZE) && free(state, cell)) out.push(cell);
    }
  }
  return out;
}

export const thinIce = turnGame<IceState, { to: number; crack: number }, IceView>({
  id: 'thin-ice',
  create: () => ({
    cracked: Array(SIZE * SIZE).fill(false),
    // Middle of the bottom and top rows.
    pawns: [SIZE * (SIZE - 1) + 3, 3],
    last: null, turn: 0, over: null,
  }),
  parse: ({ to, crack }) =>
    isInt(to, 0, SIZE * SIZE - 1) && isInt(crack, 0, SIZE * SIZE - 1) ? { to, crack } : null,
  check(state, { to, crack }, seat) {
    if (!iceSteps(state, seat).includes(to)) return 'ILLEGAL_MOVE';
    const pawns = [...state.pawns] as IceState['pawns'];
    pawns[seat] = to;
    return free({ cracked: state.cracked, pawns }, crack) ? null : 'ILLEGAL_MOVE';
  },
  play(state, { to, crack }, seat) {
    const pawns = [...state.pawns] as IceState['pawns'];
    pawns[seat] = to;
    const cracked = state.cracked.with(crack, true);
    const enemy = other(seat);
    const over = iceSteps({ cracked, pawns }, enemy).length ? null : { winner: seat };
    return { cracked, pawns, last: { to, crack }, turn: enemy, over };
  },
  view: (state, seat) => ({ ...state, steps: !state.over && state.turn === seat ? iceSteps(state, seat) : [] }),
});
