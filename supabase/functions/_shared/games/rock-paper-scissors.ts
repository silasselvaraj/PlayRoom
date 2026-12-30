import { isInt, obj } from './kit.ts';
import type { GameEngine, GameResult, Seat } from './types.ts';

export const CHOICES = ['rock', 'paper', 'scissors'] as const;
export type Choice = (typeof CHOICES)[number];
export const TARGETS = [3, 2, 5];

export interface RpsState {
  target: number;
  round: number;
  picks: [Choice | null, Choice | null];
  history: { picks: [Choice, Choice]; winner: Seat | null }[];
  score: [number, number];
  over: GameResult | null;
}

export interface RpsView {
  target: number;
  round: number;
  myPick: Choice | null;
  opponentLocked: boolean;
  history: RpsState['history'];
  score: [number, number];
}

const BEATS: Record<Choice, Choice> = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

export const rockPaperScissors: GameEngine<RpsState, { round: number; choice: Choice }, RpsView> = {
  id: 'rock-paper-scissors',
  simultaneous: true,
  createState: (_random, options = {}) => ({
    target: TARGETS.includes(options.target as number) ? (options.target as number) : TARGETS[0]!,
    round: 1,
    picks: [null, null],
    history: [],
    score: [0, 0],
    over: null,
  }),
  parseAction(input) {
    const { round, choice } = obj(input);
    return isInt(round, 1, 1000) && CHOICES.includes(choice as Choice) ? { round, choice: choice as Choice } : null;
  },
  validate(state, action, seat) {
    if (state.over) return 'MATCH_OVER';
    // The round number stops a late submission landing in the next round.
    if (action.round !== state.round) return 'STALE_VERSION';
    return state.picks[seat] ? 'ILLEGAL_MOVE' : null;
  },
  apply(state, { choice }, seat) {
    const picks = state.picks.with(seat, choice) as RpsState['picks'];
    const [a, b] = picks;
    if (!a || !b) return { ...state, picks };
    const winner: Seat | null = a === b ? null : BEATS[a] === b ? 0 : 1;
    const score = [...state.score] as [number, number];
    if (winner !== null) score[winner] += 1;
    return {
      ...state,
      round: state.round + 1,
      picks: [null, null],
      history: [...state.history, { picks: [a, b], winner }],
      score,
      over: winner !== null && score[winner] >= state.target ? { winner } : null,
    };
  },
  turn: () => null,
  result: (state) => state.over,
  view: (state, seat) => ({
    target: state.target,
    round: state.round,
    myPick: state.picks[seat],
    opponentLocked: state.picks[seat === 0 ? 1 : 0] !== null,
    history: state.history,
    score: state.score,
  }),
  isPublic: () => false,
};
