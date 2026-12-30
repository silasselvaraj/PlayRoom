// Kalah, six pits of four seeds.
import { byScore, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export interface MancalaState extends TurnState {
  /** 0-5 seat 0 pits, 6 its store, 7-12 seat 1 pits, 13 its store. */
  pits: number[];
  last: number | null;
  note: 'extra' | 'capture' | null;
}

const store = (seat: Seat) => (seat === 0 ? 6 : 13);
const own = (seat: Seat) => [0, 1, 2, 3, 4, 5].map((i) => (seat === 0 ? i : i + 7));

export const mancala = turnGame<MancalaState, { pit: number }, MancalaState>({
  id: 'mancala',
  create: () => ({ pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], turn: 0, over: null, last: null, note: null }),
  parse: ({ pit }) => (isInt(pit, 0, 5) ? { pit } : null),
  check: (state, { pit }, seat) => (state.pits[own(seat)[pit]!]! > 0 ? null : 'ILLEGAL_MOVE'),
  play(state, { pit }, seat) {
    const pits = [...state.pits];
    let at = own(seat)[pit]!;
    let seeds = pits[at]!;
    pits[at] = 0;
    while (seeds > 0) {
      at = (at + 1) % 14;
      if (at === store(other(seat))) continue;
      pits[at]! += 1;
      seeds -= 1;
    }
    let note: MancalaState['note'] = null;
    const opposite = 12 - at;
    if (own(seat).includes(at) && pits[at] === 1 && pits[opposite]! > 0) {
      pits[store(seat)]! += pits[opposite]! + 1;
      pits[opposite] = 0;
      pits[at] = 0;
      note = 'capture';
    }
    const extra = at === store(seat);
    if (extra) note = 'extra';

    let over = null;
    if ([0, 1].some((s) => own(s as Seat).every((i) => pits[i] === 0))) {
      for (const s of [0, 1] as const) {
        for (const i of own(s)) {
          pits[store(s)]! += pits[i]!;
          pits[i] = 0;
        }
      }
      over = byScore([pits[6]!, pits[13]!]);
    }
    return { pits, turn: extra && !over ? seat : other(seat), over, last: at, note };
  },
  view: (state) => state,
});
