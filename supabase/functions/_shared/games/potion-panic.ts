import { isInt, other, randInt, shuffle, turnGame, type TurnState } from './kit.ts';
import type { Random, Seat } from './types.ts';

export const INGREDIENTS = ['moonflower', 'scale', 'slime', 'crystal', 'ember'] as const;
export type Ingredient = (typeof INGREDIENTS)[number];
export type Action = 'forage' | 'spill' | 'swipe' | 'ward';
export type Card = Ingredient | Action;

export const DECK_COUNTS: Record<Card, number> = {
  moonflower: 8, scale: 8, slime: 8, crystal: 8, ember: 8, forage: 4, spill: 4, swipe: 3, ward: 4,
};
export const HAND = 5;
export const GOAL = 3;
export const TURN_LIMIT = 200;

export interface Recipe {
  name: string;
  needs: Ingredient[];
}

export const RECIPES: Recipe[] = [
  { name: 'Moonlit Calm', needs: ['moonflower', 'moonflower', 'crystal'] },
  { name: 'Dragon Courage', needs: ['scale', 'scale', 'ember'] },
  { name: 'Bog Remedy', needs: ['slime', 'slime', 'moonflower'] },
  { name: 'Clear Sight', needs: ['crystal', 'crystal', 'slime'] },
  { name: 'Hearth Tonic', needs: ['ember', 'ember', 'scale'] },
  { name: 'Starfall Draught', needs: ['moonflower', 'crystal', 'ember'] },
  { name: 'Swamp Fire', needs: ['slime', 'ember', 'scale'] },
  { name: 'Glass Wing', needs: ['crystal', 'scale', 'moonflower'] },
];

export interface PotionState extends TurnState {
  deck: Card[];
  discard: Card[];
  hands: [Card[], Card[]];
  recipes: [number, number];
  brewed: [number, number];
  turns: number;
  log: { seat: Seat; what: 'brew' | 'discard' | Action | 'blocked'; card?: Card } | null;
}

export interface PotionView {
  hand: Card[];
  opponentCards: number;
  deckSize: number;
  recipe: Recipe;
  opponentRecipe: Recipe;
  brewed: [number, number];
  canBrew: boolean;
  log: PotionState['log'];
}

export type PotionAction = { type: 'brew' } | { type: 'play' | 'discard'; index: number };

function draw(state: PotionState, seat: Seat, random: Random) {
  if (!state.deck.length) {
    state.deck = shuffle(state.discard, random);
    state.discard = [];
  }
  const card = state.deck.pop();
  if (card) state.hands[seat].push(card);
}

/** Indexes of the cards a recipe would use, or null if the hand lacks any. */
function uses(hand: Card[], recipe: Recipe): number[] | null {
  const used: number[] = [];
  for (const need of recipe.needs) {
    const at = hand.findIndex((card, i) => card === need && !used.includes(i));
    if (at === -1) return null;
    used.push(at);
  }
  return used;
}

export const potionPanic = turnGame<PotionState, PotionAction, PotionView>({
  id: 'potion-panic',
  create(random) {
    const deck = shuffle(
      (Object.entries(DECK_COUNTS) as [Card, number][]).flatMap(([card, n]) => Array<Card>(n).fill(card)),
      random,
    );
    const first = randInt(random, RECIPES.length);
    const state: PotionState = {
      deck, discard: [], hands: [deck.splice(0, HAND), deck.splice(0, HAND)],
      recipes: [first, (first + 1 + randInt(random, RECIPES.length - 1)) % RECIPES.length],
      brewed: [0, 0], turns: 0, log: null, turn: 0, over: null,
    };
    draw(state, 0, random);
    return state;
  },
  parse(a) {
    if (a.type === 'brew') return { type: 'brew' };
    return (a.type === 'play' || a.type === 'discard') && isInt(a.index, 0, 60) ? { type: a.type, index: a.index } : null;
  },
  check(state, a, seat) {
    if (a.type === 'brew') return uses(state.hands[seat], RECIPES[state.recipes[seat]]!) ? null : 'ILLEGAL_MOVE';
    const card = state.hands[seat][a.index];
    if (!card) return 'ILLEGAL_MOVE';
    // Wards are never played; they defend automatically.
    return a.type === 'play' && !['forage', 'spill', 'swipe'].includes(card) ? 'ILLEGAL_MOVE' : null;
  },
  play(previous, action, seat, random) {
    const state = structuredClone(previous);
    const enemy = other(seat);
    const hand = state.hands[seat];
    if (action.type === 'brew') {
      const used = uses(hand, RECIPES[state.recipes[seat]]!)!;
      state.discard.push(...used.map((i) => hand[i]!));
      state.hands[seat] = hand.filter((_, i) => !used.includes(i));
      state.brewed[seat] += 1;
      state.recipes[seat] = (state.recipes[seat] + 1 + randInt(random, RECIPES.length - 1)) % RECIPES.length;
      state.log = { seat, what: 'brew' };
    } else {
      const [card] = hand.splice(action.index, 1) as [Card];
      state.discard.push(card);
      if (action.type === 'discard') state.log = { seat, what: 'discard', card };
      else if (card === 'forage') {
        draw(state, seat, random);
        draw(state, seat, random);
        state.log = { seat, what: 'forage' };
      } else {
        const ward = state.hands[enemy].indexOf('ward');
        if (ward !== -1) {
          state.discard.push(...state.hands[enemy].splice(ward, 1));
          state.log = { seat, what: 'blocked', card };
        } else if (card === 'spill') {
          // Spill discards a random ingredient; swipe takes any random card.
          const options = state.hands[enemy].flatMap((c, i) => ((INGREDIENTS as readonly string[]).includes(c) ? [i] : []));
          if (options.length) state.discard.push(...state.hands[enemy].splice(options[randInt(random, options.length)]!, 1));
          state.log = { seat, what: 'spill' };
        } else {
          if (state.hands[enemy].length) {
            state.hands[seat].push(...state.hands[enemy].splice(randInt(random, state.hands[enemy].length), 1));
          }
          state.log = { seat, what: 'swipe' };
        }
      }
    }
    state.turns += 1;
    state.turn = enemy;
    if (state.brewed[seat] >= GOAL) state.over = { winner: seat };
    else if (state.turns >= TURN_LIMIT) {
      const [a, b] = state.brewed;
      state.over = { winner: a === b ? null : a > b ? 0 : 1 };
    } else draw(state, enemy, random);
    return state;
  },
  view: (state, seat) => ({
    hand: state.hands[seat],
    opponentCards: state.hands[other(seat)].length,
    deckSize: state.deck.length,
    recipe: RECIPES[state.recipes[seat]]!,
    opponentRecipe: RECIPES[state.recipes[other(seat)]]!,
    brewed: state.brewed,
    canBrew: uses(state.hands[seat], RECIPES[state.recipes[seat]]!) !== null,
    log: state.log,
  }),
  isPublic: () => false,
});
