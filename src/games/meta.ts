/** How each game is presented in the library. Every game is for two players. */
export interface GameMeta {
  name: string;
  category: 'classic' | 'original';
  blurb: string;
  minutes: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  /** Thumbnail background and ink. */
  colors: [string, string];
}

const game = (
  name: string,
  category: GameMeta['category'],
  difficulty: GameMeta['difficulty'],
  minutes: number,
  colors: [string, string],
  blurb: string,
): GameMeta => ({ name, category, difficulty, minutes, colors, blurb });

export const GAME_META: Record<string, GameMeta> = {
  chess: game('Chess', 'classic', 'Hard', 30, ['#3a2417', '#e9cfa3'], 'The full game of kings, with castling, en passant and promotion.'),
  'connect-four': game('Connect Four', 'classic', 'Easy', 8, ['#1c4fc0', '#ffcc22'], 'Drop discs and line up four before your friend does.'),
  checkers: game('Checkers', 'classic', 'Medium', 20, ['#2f6b45', '#d9533f'], 'Jump, capture and crown your way across the board.'),
  battleship: game('Battleship', 'classic', 'Medium', 15, ['#071b2e', '#6fd3c4'], 'Hide your fleet, then hunt theirs one shot at a time.'),
  'tic-tac-toe': game('Tic-Tac-Toe', 'classic', 'Easy', 2, ['#2f3b36', '#f4f1e8'], 'Three in a row on the café chalkboard.'),
  reversi: game('Reversi', 'classic', 'Medium', 20, ['#1f7a4a', '#ffffff'], 'Trap their discs and flip the whole board your way.'),
  gomoku: game('Gomoku', 'classic', 'Medium', 15, ['#d9a352', '#17130c'], 'Five stones in a line on a fifteen-point grid.'),
  mancala: game('Mancala', 'classic', 'Medium', 12, ['#7a4522', '#8fe0d0'], 'Sow glass seeds and gather the bigger harvest.'),
  'dots-and-boxes': game('Dots and Boxes', 'classic', 'Easy', 8, ['#eef5fd', '#d6473a'], 'Draw lines, close boxes, and keep the chain going.'),
  nim: game('Nim', 'classic', 'Easy', 3, ['#2a1a10', '#ffc94a'], 'Take matches by the row. Whoever takes the last one wins.'),
  'rock-paper-scissors': game('Rock Paper Scissors', 'classic', 'Easy', 2, ['#ffd84d', '#1d2244'], 'Secret hands, simultaneous reveal, loud arguments.'),
  backgammon: game('Backgammon', 'classic', 'Hard', 25, ['#1f5c58', '#e9c98f'], 'Race home, hit blots and bear off before they do.'),
  'word-duel': game('Word Duel', 'classic', 'Medium', 8, ['#f4efe2', '#2e7d4f'], 'Race to crack the same five-letter word.'),
  mastermind: game('Mastermind', 'classic', 'Medium', 10, ['#2b303c', '#b18cf5'], 'One sets a colour code, the other has ten tries to break it.'),
  slapjack: game('Slapjack', 'classic', 'Easy', 6, ['#c0392f', '#fffdf8'], 'Flip cards and slap the jacks first.'),
  territory: game('Territory', 'original', 'Hard', 20, ['#d9bd83', '#137a78'], 'Surround land, capture banners and hold the map.'),
  'treasure-run': game('Treasure Run', 'original', 'Medium', 15, ['#1d7f9c', '#f5e27a'], 'Grab crowns, dodge hidden traps and shove your rival.'),
  shift: game('Shift', 'original', 'Medium', 12, ['#134e4a', '#f26b5b'], 'Slide whole rows to snap three pieces into line.'),
  'hex-clash': game('Hex Clash', 'original', 'Hard', 15, ['#1b1740', '#22d3ee'], 'Build an unbroken chain across the arena. No draws.'),
  'potion-panic': game('Potion Panic', 'original', 'Easy', 12, ['#3a2456', '#7fe0a4'], 'Brew three potions while sabotaging your rival’s shelf.'),
  lightshift: game('Lightshift', 'original', 'Medium', 12, ['#0a0f1f', '#ffe66b'], 'Turn mirrors until the beam lands on your crystal.'),
  'island-wars': game('Island Wars', 'original', 'Medium', 15, ['#12506e', '#f0d692'], 'Cross bridges and conquer the archipelago.'),
  'memory-heist': game('Memory Heist', 'original', 'Medium', 12, ['#3d0f22', '#d9b45a'], 'Remember the loot, scramble the cases, steal the haul.'),
  'nine-mens-morris': game("Nine Men's Morris", 'classic', 'Medium', 10, ['#5d4c40', '#f3e6d2'], 'Line up mills and pick off their pieces on an ancient board.'),
  'ultimate-tic-tac-toe': game('Ultimate Tic-Tac-Toe', 'classic', 'Medium', 8, ['#24305e', '#ffc94a'], 'Nine boards in one. Your square picks where they play next.'),
  dominoes: game('Dominoes', 'classic', 'Easy', 8, ['#7c2f2a', '#fbf4e4'], 'Match the ends and be first to empty your hand.'),
  'crazy-eights': game('Crazy Eights', 'classic', 'Easy', 5, ['#4b2f96', '#fffdf7'], 'Follow suit or rank, and change the game with an eight.'),
  pig: game('Pig', 'classic', 'Easy', 5, ['#ee8f9f', '#4a1522'], 'Push your luck with one die. Roll a one and lose the lot.'),
  'thin-ice': game('Thin Ice', 'original', 'Medium', 5, ['#0f3554', '#c5ecfb'], 'Step, crack a tile, and leave your rival nowhere to stand.'),
  lighthouse: game('Lighthouse', 'original', 'Medium', 8, ['#1c2745', '#ffe08a'], 'Sweep beams through the fog and pin down three hidden boats.'),
  'secret-auction': game('Secret Auction', 'original', 'Medium', 6, ['#123b33', '#d9b45a'], 'Sealed bids, one purse, nine treasures.'),
  'two-truths': game('Two Truths and a Lie', 'classic', 'Easy', 8, ['#fffbe8', '#9b2c2c'], 'How well can you fool your friend?'),
  'same-page': game('Same Page?', 'original', 'Easy', 5, ['#ff7f7f', '#3b0d1a'], 'Answer, then predict what they answered.'),
  'liars-dice': game("Liar's Dice", 'classic', 'Medium', 10, ['#4a2a17', '#ffe9c7'], 'Bid on hidden dice, and call the bluff.'),
  'wall-run': game('Wall Run', 'original', 'Medium', 8, ['#1f4d34', '#ffd66b'], 'Race across, and wall your rival into the long way round.'),
  'move-cards': game('Move Cards', 'original', 'Hard', 10, ['#2d2a32', '#ff8a3d'], 'A tiny duel where the card you use goes to the spare.'),
  bazaar: game('Bazaar', 'original', 'Medium', 10, ['#f3dfb4', '#b8432f'], 'Gather goods and sell before prices fall.'),
  'five-dice': game('Five Dice', 'classic', 'Easy', 12, ['#19446b', '#ffc94a'], 'Three rolls, thirteen lines, one scorecard each.'),
  'gin-rummy': game('Gin Rummy', 'classic', 'Medium', 15, ['#123527', '#fffdf7'], 'Build sets and runs, then knock at the right moment.'),
  football: game('Flick Football', 'original', 'Medium', 10, ['#2f8f4e', '#ffffff'], 'Pull back a player, fire at the ball, first to three goals.'),
  carrom: game('Carrom', 'classic', 'Medium', 12, ['#eccd94', '#3d2210'], 'Flick the striker, pocket your coins and cover the queen.'),
  pool: game('Pool', 'classic', 'Medium', 12, ['#147a6b', '#ffffff'], 'Eight-ball: clear your balls, then sink the black.'),
};

export const FEATURED = ['hex-clash', 'memory-heist', 'chess'];
