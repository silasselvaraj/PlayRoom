// The one source of each game's rules: shown in the app and written to
// docs/RULES.md by "npm run docs:rules".
const END = 'Either player may resign. An opponent silent for two minutes may be claimed against.';

export const RULES: Record<string, string[]> = {
  chess: [
    'Standard FIDE movement, including castling, en passant and promotion to queen, rook, bishop or knight.',
    'Checkmate wins. Stalemate, insufficient material, threefold repetition and the fifty-move rule draw automatically.',
    'The first player is White; colours swap on a rematch.',
  ],
  'connect-four': [
    'Seven columns, six rows. Take turns dropping one disc into a column that is not full.',
    'Four in a row horizontally, vertically or diagonally wins. A full board is a draw.',
  ],
  checkers: [
    'American/English draughts on the dark squares of an 8×8 board. Dark moves first.',
    'Men move and capture diagonally forward only. Kings move and capture one diagonal step in any direction.',
    'Capturing is compulsory, and a capturing piece must keep jumping while it can. You may choose among captures.',
    'A man reaching the far row is crowned, which ends the turn.',
    'A player with no legal move loses. Forty moves each with no capture and no man moved is a draw.',
  ],
  battleship: [
    'Each player hides ships of 5, 4, 3, 3 and 2 squares on a 10×10 sea. Ships may touch but not overlap.',
    'Both place at once. Then take turns firing one shot, hit or miss.',
    'Sinking a ship reveals it. Sink the whole fleet to win.',
    'Ship positions stay on the server: your opponent’s device never receives them.',
  ],
  'tic-tac-toe': [
    'Take turns marking one empty square. The first player draws crosses.',
    'Three of your marks in a line wins. A full board with no line is a draw.',
  ],
  reversi: [
    'On 8×8, place a disc so that it traps a straight line of the opponent’s discs against one of yours. Trapped discs flip.',
    'Black moves first. A player with no legal move passes.',
    'When neither can move, the most discs wins.',
  ],
  gomoku: [
    'Take turns placing a stone on a 15×15 board. Black moves first.',
    'Five or more in an unbroken line wins: overlines count. No forbidden moves. A full board is a draw.',
  ],
  mancala: [
    'Kalah with six pits of four seeds each. Pick up one of your pits and sow one seed per pit, anticlockwise, skipping the opponent’s store.',
    'Last seed in your store: take another turn.',
    'Last seed in an empty pit of yours with seeds opposite: capture both into your store.',
    'When one side is empty, the other player keeps the seeds left on their side. Most seeds wins; 24 each draws.',
  ],
  'dots-and-boxes': [
    'Take turns drawing one line between neighbouring dots.',
    'Completing a box claims it and earns another turn. Most boxes wins; equal boxes draw.',
    'The host chooses a 3×3, 4×4 or 5×5 board.',
  ],
  nim: [
    'Take turns removing matches from a single row.',
    'Whoever takes the last match wins.',
    'The host chooses the rows and whether at most three may be taken at once.',
  ],
  'rock-paper-scissors': [
    'Both choose in secret. Choices are revealed only when both have locked in.',
    'Rock beats scissors, scissors beats paper, paper beats rock. Ties score nothing.',
    'First to the target number of rounds wins.',
  ],
  backgammon: [
    'Move all fifteen checkers home, then bear them off. First to bear off all fifteen wins.',
    'Each die is a separate move; doubles give four moves. A point holding two or more enemy checkers is blocked.',
    'A single checker hit goes to the bar and must re-enter before anything else moves.',
    'You must use both dice if you can; if only one can be used, it must be the larger when possible.',
    'You may bear off once all your checkers are home. A larger die may bear off your rearmost checker.',
    'Opening roll: one die each, higher starts with both. Dice are rolled by the server; a turn with no legal move passes automatically.',
    'Single game, no doubling cube.',
  ],
  'word-duel': [
    'Both hunt the same hidden five-letter word, taking turns. Each has six guesses.',
    'Green: right letter, right place. Gold: in the word, elsewhere. Grey: not there. Repeated letters count only as often as they appear.',
    'You see only your opponent’s colours, not their letters.',
    'A round ends after the second player’s guess: if one player has solved it, they win; if both, it is a draw.',
    'Any five letters may be guessed. Unsolved after six rounds is a draw.',
  ],
  mastermind: [
    'The first player sets a secret code of four pegs from six colours; repeats are allowed.',
    'The second has ten guesses. "Exact" is the right colour in the right place; "near" is the right colour elsewhere.',
    'Cracking the code wins for the breaker; surviving ten guesses wins for the maker. A rematch swaps roles.',
  ],
  slapjack: [
    'The deck is split in two. Take turns flipping your top card onto the pile.',
    'When a jack is on top, flipping stops and the first slap to reach the server wins the pile, shuffled under your cards.',
    'Slap anything else and you give your top card to your opponent.',
    'With no cards left you can still slap the next jack to get back in. Miss it, or slap wrongly, and you lose.',
    'A slap aimed at a card that has already changed is ignored. After 600 flips, more cards wins.',
    'If neither can flip and no jack shows, the pile is dealt again.',
  ],
  territory: [
    'On 9×9, take turns claiming an empty square. You may also pass.',
    'A connected group with no empty square directly beside it is captured and removed.',
    'You may not claim a square that leaves your own group surrounded without capturing, or that recreates an earlier position.',
    'Two passes in a row, or 160 turns, ends the game.',
    'Score: your pieces plus empty areas bordered only by you. The second player adds 2.5, so there are no draws.',
  ],
  'treasure-run': [
    'Explore an 8×8 island. You have 3 actions a turn and 15 turns each.',
    'A step costs one action. Walking into your rival is a shove: it costs two and steals up to 2 points.',
    'Coins score 1, rings 3, crowns 5. The first to collect one of each gains 5 more.',
    'Hidden traps cost up to 2 points and end your turn. Boots give 2 extra actions.',
    'Highest score when the treasure or the turns run out wins.',
  ],
  shift: [
    'On 6×6, either place a piece on an empty square or slide one row or column by a square, wrapping around.',
    'A straight run of three or more scores its length minus two, then clears. All runs on the board score at once, for both players.',
    'Runs do not wrap. You may not immediately reverse the last slide.',
    'First to 5 points with the lead wins. After 150 moves the higher score wins.',
  ],
  'hex-clash': [
    'On an 11×11 hex board, take turns claiming a cell. Pieces never move.',
    'The first player joins top to bottom, the second left to right. The first unbroken chain wins. Draws are impossible.',
  ],
  'potion-panic': [
    'Deck of 55: eight each of five ingredients, 4 Forage, 4 Spill, 3 Swipe, 4 Ward. You start with five cards and draw one at the start of your turn.',
    'Then do one thing: brew your recipe from three matching cards, play an action card, or discard a card.',
    'Forage draws two. Spill discards a random ingredient from your rival. Swipe steals a random card.',
    'A Ward in hand automatically blocks one Spill or Swipe and is used up.',
    'First to brew three potions wins. After 200 turns, more potions wins.',
  ],
  lightshift: [
    'A beam enters from the left. Light your crystal to score: the first player’s is above the board, the second’s below.',
    'On your turn, turn one mirror or place a new one (three per round).',
    'You may not light your opponent’s crystal, nor turn back the mirror just turned.',
    'After a score the board is rebuilt. First to 2 wins; after 80 moves the higher score wins.',
  ],
  'island-wars': [
    'Twelve islands joined by bridges. You have 3 actions a turn and 12 turns each.',
    'Reinforce: add one troop to your island (maximum 6). Attack: from your island with at least 2, strike a linked island; all but one troop goes.',
    'More attackers than defenders captures it, with the difference surviving. Otherwise defenders lose one fewer than the attackers, but keep at least 1.',
    'Lose every island and you lose. Otherwise most island points after all turns wins; total troops breaks ties.',
  ],
  'memory-heist': [
    'A 6×6 grid hides 18 pairs. Open two cases; a match scores and you go again.',
    'Instead of opening cases you may swap two closed ones (twice a game) or steal one of your rival’s pairs (once).',
    'Most pairs when all are taken wins.',
    'Closed cards are never sent to either player.',
  ],
};

for (const rules of Object.values(RULES)) rules.push(END);
