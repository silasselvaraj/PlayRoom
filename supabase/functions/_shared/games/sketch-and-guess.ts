// Co-operative: one draws a secret word, the other guesses, then they swap.
// The result is a team score, so nobody "wins".
import { isInt, obj, randInt } from './kit.ts';
import { SKETCH_WORDS } from './prompts.ts';
import type { GameEngine, GameResult, Seat } from './types.ts';

export const ROUNDS = 6;
export const GUESSES = 5;
export const MAX_STROKES = 150;
export const MAX_POINTS = 60;
export const GRID = 1000;
/** Rounds the team must solve to win. */
export const TARGET = 4;

export type Stroke = number[];

export interface SketchState {
  words: string[];
  round: number;
  strokes: Stroke[];
  guesses: string[];
  solved: number;
  last: { word: string; solved: boolean } | null;
  over: GameResult | null;
}

export type SketchAction =
  | { type: 'draw'; strokes: Stroke[] }
  | { type: 'clear' }
  | { type: 'guess'; word: string }
  | { type: 'skip' };

export interface SketchView {
  round: number;
  drawing: boolean;
  /** The secret word, for the drawer only. */
  word: string | null;
  letters: number;
  strokes: Stroke[];
  guesses: string[];
  solved: number;
  last: SketchState['last'];
  over: boolean;
}

export const drawerOf = (round: number): Seat => ((round - 1) % 2) as Seat;

const parseStrokes = (value: unknown): Stroke[] | null => {
  if (!Array.isArray(value) || value.length === 0 || value.length > 40) return null;
  const ok = value.every(
    (s) => Array.isArray(s) && s.length >= 2 && s.length <= MAX_POINTS * 2 && s.length % 2 === 0 && s.every((n) => isInt(n, 0, GRID)),
  );
  return ok ? (value as Stroke[]) : null;
};

function next(state: SketchState, solved: boolean): SketchState {
  const total = state.solved + (solved ? 1 : 0);
  const done = state.round === ROUNDS;
  return {
    ...state,
    solved: total,
    last: { word: state.words[state.round - 1]!, solved },
    round: done ? state.round : state.round + 1,
    strokes: [],
    guesses: [],
    over: done ? { winner: null } : null,
  };
}

export const sketchAndGuess: GameEngine<SketchState, SketchAction, SketchView> = {
  id: 'sketch-and-guess',
  // Guesses arrive while the drawing is still growing.
  simultaneous: true,
  createState(random) {
    const words: string[] = [];
    while (words.length < ROUNDS) {
      const word = SKETCH_WORDS[randInt(random, SKETCH_WORDS.length)]!;
      if (!words.includes(word)) words.push(word);
    }
    return { words, round: 1, strokes: [], guesses: [], solved: 0, last: null, over: null };
  },
  parseAction(input) {
    const a = obj(input);
    if (a.type === 'clear' || a.type === 'skip') return { type: a.type };
    if (a.type === 'draw') {
      const strokes = parseStrokes(a.strokes);
      return strokes ? { type: 'draw', strokes } : null;
    }
    if (a.type !== 'guess' || typeof a.word !== 'string') return null;
    const word = a.word.trim().toLowerCase();
    return /^[a-z]{1,20}$/.test(word) ? { type: 'guess', word } : null;
  },
  validate(state, action, seat) {
    if (state.over) return 'MATCH_OVER';
    const drawing = drawerOf(state.round) === seat;
    if (action.type === 'draw') return drawing && state.strokes.length + action.strokes.length <= MAX_STROKES ? null : 'ILLEGAL_MOVE';
    if (action.type === 'clear') return drawing && state.strokes.length ? null : 'ILLEGAL_MOVE';
    return drawing ? 'ILLEGAL_MOVE' : null;
  },
  apply(state, action) {
    if (action.type === 'draw') return { ...state, strokes: [...state.strokes, ...action.strokes] };
    if (action.type === 'clear') return { ...state, strokes: [] };
    if (action.type === 'skip') return next(state, false);
    const guesses = [...state.guesses, action.word];
    if (action.word === state.words[state.round - 1]) return next(state, true);
    return guesses.length >= GUESSES ? next(state, false) : { ...state, guesses };
  },
  turn: () => null,
  result: (state) => state.over,
  view(state, seat) {
    const drawing = drawerOf(state.round) === seat;
    const word = state.words[state.round - 1]!;
    return {
      round: state.round,
      drawing,
      word: drawing ? word : null,
      letters: word.length,
      strokes: state.strokes,
      guesses: state.guesses,
      solved: state.solved,
      last: state.last,
      over: state.over !== null,
    };
  },
  // Strokes would swamp the move log.
  isPublic: (action) => action.type === 'guess' || action.type === 'skip',
};
