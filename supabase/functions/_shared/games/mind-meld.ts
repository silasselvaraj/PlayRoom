// Co-operative: both name a word in secret, then try to meet in the middle.
import { obj, randInt } from './kit.ts';
import { SKETCH_WORDS } from './prompts.ts';
import type { GameEngine, GameResult } from './types.ts';

export const ROUNDS = 10;

export interface MeldState {
  /** Two starting words to think from. */
  seeds: [string, string];
  history: [string, string][];
  pending: [string | null, string | null];
  over: GameResult | null;
}

export interface MeldView {
  round: number;
  seeds: [string, string];
  history: [string, string][];
  myWord: string | null;
  partnerLocked: boolean;
  over: boolean;
  melded: boolean;
}

/** Plurals count as the same thought. */
export const sameWord = (a: string, b: string) => a === b || `${a}s` === b || `${b}s` === a || `${a}es` === b || `${b}es` === a;

const met = (history: [string, string][]) => {
  const last = history[history.length - 1];
  return !!last && sameWord(last[0], last[1]);
};

export const mindMeld: GameEngine<MeldState, { round: number; word: string }, MeldView> = {
  id: 'mind-meld',
  simultaneous: true,
  createState(random) {
    const first = randInt(random, SKETCH_WORDS.length);
    const second = (first + 1 + randInt(random, SKETCH_WORDS.length - 1)) % SKETCH_WORDS.length;
    return { seeds: [SKETCH_WORDS[first]!, SKETCH_WORDS[second]!], history: [], pending: [null, null], over: null };
  },
  parseAction(input) {
    const a = obj(input);
    if (typeof a.word !== 'string' || !Number.isInteger(a.round)) return null;
    const word = a.word.trim().toLowerCase();
    return /^[a-z]{1,20}$/.test(word) ? { round: a.round as number, word } : null;
  },
  validate(state, { round, word }, seat) {
    if (state.over) return 'MATCH_OVER';
    if (round !== state.history.length + 1) return 'STALE_VERSION';
    if (state.pending[seat] !== null) return 'ILLEGAL_MOVE';
    // Nothing already said may be said again.
    return [...state.seeds, ...state.history.flat()].includes(word) ? 'WORD_USED' : null;
  },
  apply(state, { word }, seat) {
    const pending = [...state.pending] as MeldState['pending'];
    pending[seat] = word;
    const [a, b] = pending;
    if (a === null || b === null) return { ...state, pending };
    const history: [string, string][] = [...state.history, [a, b]];
    const over = sameWord(a, b) || history.length >= ROUNDS ? { winner: null } : null;
    return { ...state, history, pending: [null, null], over };
  },
  turn: () => null,
  result: (state) => state.over,
  view: (state, seat) => ({
    round: state.history.length + 1,
    seeds: state.seeds,
    history: state.history,
    myWord: state.pending[seat],
    partnerLocked: state.pending[seat === 0 ? 1 : 0] !== null,
    over: state.over !== null,
    melded: met(state.history),
  }),
  isPublic: () => false,
};
