// Seat 0 sets the code, seat 1 breaks it. A rematch swaps roles.
import { isInt, turnGame, type TurnState } from './kit.ts';

export const COLOURS = 6;
export const PEGS = 4;
export const ATTEMPTS = 10;

export interface MastermindState extends TurnState {
  code: number[] | null;
  guesses: { pegs: number[]; exact: number; near: number }[];
}

export interface MastermindView {
  role: 'maker' | 'breaker';
  codeSet: boolean;
  guesses: MastermindState['guesses'];
  code: number[] | null;
}

export function feedback(code: number[], guess: number[]) {
  const exact = guess.filter((g, i) => code[i] === g).length;
  let common = 0;
  for (let colour = 0; colour < COLOURS; colour += 1) {
    common += Math.min(code.filter((c) => c === colour).length, guess.filter((g) => g === colour).length);
  }
  return { exact, near: common - exact };
}

export const mastermind = turnGame<MastermindState, { pegs: number[] }, MastermindView>({
  id: 'mastermind',
  create: () => ({ code: null, guesses: [], turn: 0, over: null }),
  parse: ({ pegs }) =>
    Array.isArray(pegs) && pegs.length === PEGS && pegs.every((p) => isInt(p, 0, COLOURS - 1))
      ? { pegs: [...(pegs as number[])] }
      : null,
  check: () => null,
  play(state, { pegs }, seat) {
    if (seat === 0) return { ...state, code: pegs, turn: 1 };
    const result = feedback(state.code!, pegs);
    const guesses = [...state.guesses, { pegs, ...result }];
    const over = result.exact === PEGS ? { winner: 1 as const } : guesses.length >= ATTEMPTS ? { winner: 0 as const } : null;
    return { ...state, guesses, over };
  },
  view: (state, seat) => ({
    role: seat === 0 ? 'maker' : 'breaker',
    codeSet: state.code !== null,
    guesses: state.guesses,
    code: seat === 0 || state.over ? state.code : null,
  }),
  isPublic: () => false,
});
