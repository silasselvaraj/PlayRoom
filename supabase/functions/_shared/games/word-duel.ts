import { other, randInt, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';
import { WORDS } from './words.ts';

export const GUESSES = 6;
export type Mark = 'hit' | 'near' | 'miss';

export interface WordState extends TurnState {
  secret: string;
  guesses: [string[], string[]];
}

export interface WordView {
  mine: { word: string; marks: Mark[] }[];
  /** The opponent's colours only; their letters would give the word away. */
  theirs: Mark[][];
  secret: string | null;
}

/** Exact places first, so a repeated letter is only credited as often as it occurs. */
export function score(secret: string, guess: string): Mark[] {
  const marks: Mark[] = [...guess].map((ch, i) => (secret[i] === ch ? 'hit' : 'miss'));
  const spare = [...secret].filter((_, i) => marks[i] !== 'hit');
  [...guess].forEach((ch, i) => {
    const at = spare.indexOf(ch);
    if (marks[i] === 'miss' && at !== -1) {
      marks[i] = 'near';
      spare.splice(at, 1);
    }
  });
  return marks;
}

export const wordDuel = turnGame<WordState, { word: string }, WordView>({
  id: 'word-duel',
  create: (random) => ({ secret: WORDS[randInt(random, WORDS.length)]!, guesses: [[], []], turn: 0, over: null }),
  parse: ({ word }) => (typeof word === 'string' && /^[a-z]{5}$/.test(word) ? { word } : null),
  check: (state, { word }, seat) => (state.guesses[seat].includes(word) ? 'ILLEGAL_MOVE' : null),
  play(state, { word }, seat) {
    const guesses = [...state.guesses] as WordState['guesses'];
    guesses[seat] = [...guesses[seat], word];
    const solved = guesses.map((list) => list.includes(state.secret));
    // Rounds are judged when both have had the same number of guesses.
    const roundDone = seat === 1;
    let over = null;
    if (roundDone && (solved[0] || solved[1])) {
      over = { winner: solved[0] && solved[1] ? null : ((solved[0] ? 0 : 1) as Seat) };
    } else if (roundDone && guesses[1].length >= GUESSES) over = { winner: null };
    return { ...state, guesses, turn: other(seat), over };
  },
  view: (state, seat) => ({
    mine: state.guesses[seat].map((word) => ({ word, marks: score(state.secret, word) })),
    theirs: state.guesses[other(seat)].map((word) => score(state.secret, word)),
    secret: state.over ? state.secret : null,
  }),
  isPublic: () => false,
});
