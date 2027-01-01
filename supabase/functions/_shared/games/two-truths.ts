// One writes three statements, one of them false; the other hunts the lie.
import { byScore, isInt, other, turnGame, type TurnState } from './kit.ts';
import type { Seat } from './types.ts';

export const ROUNDS = 4;

export interface TruthState extends TurnState {
  round: number;
  /** Set while a guess is awaited. */
  claim: { statements: string[]; lie: number } | null;
  score: [number, number];
  last: { statements: string[]; lie: number; pick: number; by: Seat } | null;
}

export type TruthAction = { type: 'write'; statements: string[]; lie: number } | { type: 'pick'; index: number };

export interface TruthView {
  round: number;
  statements: string[] | null;
  /** Only the writer knows while the guess is open. */
  myLie: number | null;
  writing: boolean;
  score: [number, number];
  last: TruthState['last'];
}

const writerOf = (round: number): Seat => ((round - 1) % 2) as Seat;

export const twoTruths = turnGame<TruthState, TruthAction, TruthView>({
  id: 'two-truths',
  create: () => ({ round: 1, claim: null, score: [0, 0], last: null, turn: 0, over: null }),
  parse(a) {
    if (a.type === 'pick') return isInt(a.index, 0, 2) ? { type: 'pick', index: a.index } : null;
    if (a.type !== 'write' || !Array.isArray(a.statements) || a.statements.length !== 3 || !isInt(a.lie, 0, 2)) return null;
    const statements = a.statements.map((s) => (typeof s === 'string' ? s.trim() : ''));
    return statements.every((s) => s.length > 0 && s.length <= 120) ? { type: 'write', statements, lie: a.lie } : null;
  },
  check: (state, action) => ((action.type === 'write') === (state.claim === null) ? null : 'ILLEGAL_MOVE'),
  play(state, action, seat) {
    if (action.type === 'write') {
      return { ...state, claim: { statements: action.statements, lie: action.lie }, turn: other(seat) };
    }
    const claim = state.claim!;
    const score = [...state.score] as TruthState['score'];
    // Spot the lie for a point; fool your friend and the writer gets it.
    score[action.index === claim.lie ? seat : other(seat)] += 1;
    const last = { ...claim, pick: action.index, by: seat };
    const done = state.round === ROUNDS;
    // The guesser writes next.
    return { ...state, claim: null, score, last, round: done ? state.round : state.round + 1, over: done ? byScore(score) : null };
  },
  view: (state, seat) => ({
    round: state.round,
    statements: state.claim?.statements ?? null,
    myLie: state.claim && writerOf(state.round) === seat ? state.claim.lie : null,
    writing: !state.claim,
    score: state.score,
    last: state.last,
  }),
  isPublic: (action) => action.type === 'pick',
});
