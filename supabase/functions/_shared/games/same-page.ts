// Each round both answer a this-or-that and predict the other's answer.
import { byScore, isInt, obj, shuffle } from './kit.ts';
import { QUESTIONS } from './prompts.ts';
import type { GameEngine, GameResult } from './types.ts';

export const ROUNDS = 8;

export interface Answer {
  mine: number;
  guess: number;
}

export interface PageState {
  questions: number[];
  history: [Answer, Answer][];
  pending: [Answer | null, Answer | null];
  score: [number, number];
  over: GameResult | null;
}

export interface PageView {
  round: number;
  question: [string, string, string] | null;
  history: { question: [string, string, string]; answers: [Answer, Answer] }[];
  locked: boolean;
  partnerLocked: boolean;
  score: [number, number];
}

export const samePage: GameEngine<PageState, Answer & { round: number }, PageView> = {
  id: 'same-page',
  simultaneous: true,
  createState: (random) => ({
    questions: shuffle(QUESTIONS.map((_, i) => i), random).slice(0, ROUNDS),
    history: [], pending: [null, null], score: [0, 0], over: null,
  }),
  parseAction(input) {
    const a = obj(input);
    return isInt(a.round, 1, ROUNDS) && isInt(a.mine, 0, 1) && isInt(a.guess, 0, 1)
      ? { round: a.round, mine: a.mine, guess: a.guess }
      : null;
  },
  validate(state, { round }, seat) {
    if (state.over) return 'MATCH_OVER';
    if (round !== state.history.length + 1) return 'STALE_VERSION';
    return state.pending[seat] === null ? null : 'ILLEGAL_MOVE';
  },
  apply(state, { mine, guess }, seat) {
    const pending = [...state.pending] as PageState['pending'];
    pending[seat] = { mine, guess };
    const [a, b] = pending;
    if (!a || !b) return { ...state, pending };
    const score: [number, number] = [state.score[0] + (a.guess === b.mine ? 1 : 0), state.score[1] + (b.guess === a.mine ? 1 : 0)];
    const history: PageState['history'] = [...state.history, [a, b]];
    return { ...state, history, score, pending: [null, null], over: history.length >= ROUNDS ? byScore(score) : null };
  },
  turn: () => null,
  result: (state) => state.over,
  view: (state, seat) => ({
    round: state.history.length + 1,
    question: state.over ? null : QUESTIONS[state.questions[state.history.length]!]!,
    history: state.history.map((answers, i) => ({ question: QUESTIONS[state.questions[i]!]!, answers })),
    locked: state.pending[seat] !== null,
    partnerLocked: state.pending[seat === 0 ? 1 : 0] !== null,
    score: state.score,
  }),
  isPublic: () => false,
};
