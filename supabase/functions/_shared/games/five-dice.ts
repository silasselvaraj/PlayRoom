// Roll up to three times, then fill one line of your scorecard.
import { byScore, isInt, other, randInt, turnGame, type TurnState } from './kit.ts';

export const CATEGORIES = [
  'Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes',
  'Three of a kind', 'Four of a kind', 'Full house', 'Small straight', 'Large straight', 'Five alike', 'Chance',
] as const;
export const BONUS_AT = 63;
export const BONUS = 35;

export function scoreFor(dice: number[], category: number): number {
  const counts = [1, 2, 3, 4, 5, 6].map((face) => dice.filter((d) => d === face).length);
  const sum = dice.reduce((a, b) => a + b, 0);
  const most = Math.max(...counts);
  const run = counts.map((n) => (n ? 'x' : ' ')).join('').split(' ').reduce((best, part) => Math.max(best, part.length), 0);
  if (category < 6) return counts[category]! * (category + 1);
  switch (category) {
    case 6: return most >= 3 ? sum : 0;
    case 7: return most >= 4 ? sum : 0;
    case 8: return counts.includes(3) && counts.includes(2) ? 25 : 0;
    case 9: return run >= 4 ? 30 : 0;
    case 10: return run >= 5 ? 40 : 0;
    case 11: return most === 5 ? 50 : 0;
    default: return sum;
  }
}

export const total = (card: (number | null)[]) => {
  const upper = card.slice(0, 6).reduce<number>((a, b) => a + (b ?? 0), 0);
  return card.reduce<number>((a, b) => a + (b ?? 0), 0) + (upper >= BONUS_AT ? BONUS : 0);
};

export interface FiveState extends TurnState {
  dice: number[];
  rolls: number;
  cards: [(number | null)[], (number | null)[]];
}

export type FiveAction = { type: 'roll'; hold: boolean[] } | { type: 'score'; category: number };

export const fiveDice = turnGame<FiveState, FiveAction, FiveState>({
  id: 'five-dice',
  create: () => ({
    dice: [1, 2, 3, 4, 5], rolls: 0, cards: [Array(13).fill(null), Array(13).fill(null)], turn: 0, over: null,
  }),
  parse(a) {
    if (a.type === 'score') return isInt(a.category, 0, 12) ? { type: 'score', category: a.category } : null;
    return a.type === 'roll' && Array.isArray(a.hold) && a.hold.length === 5 && a.hold.every((h) => typeof h === 'boolean')
      ? { type: 'roll', hold: [...(a.hold as boolean[])] }
      : null;
  },
  check(state, action, seat) {
    if (action.type === 'roll') return state.rolls < 3 ? null : 'ILLEGAL_MOVE';
    return state.rolls > 0 && state.cards[seat][action.category] === null ? null : 'ILLEGAL_MOVE';
  },
  play(state, action, seat, random) {
    if (action.type === 'roll') {
      // Nothing can be held before the first roll.
      const dice = state.dice.map((d, i) => (state.rolls > 0 && action.hold[i] ? d : 1 + randInt(random, 6)));
      return { ...state, dice, rolls: state.rolls + 1 };
    }
    const cards = structuredClone(state.cards);
    cards[seat][action.category] = scoreFor(state.dice, action.category);
    const done = cards.every((card) => card.every((line) => line !== null));
    return { ...state, cards, rolls: 0, turn: other(seat), over: done ? byScore(cards.map(total)) : null };
  },
  view: (state) => state,
});
