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
  'nine-mens-morris': [
    "Each player has nine pieces. First take turns placing them on the 24 points, then slide them along the lines.",
    "Three in a row along a line is a mill: take one of the opponent’s pieces, preferring one outside a mill.",
    "With only three pieces left, you may jump to any empty point.",
    "Win by leaving the opponent with two pieces or no move. Eighty moves without a capture is a draw.",
  ],
  'ultimate-tic-tac-toe': [
    "Nine small boards form one big board. Win a small board with three in a row.",
    "The square you play sends your opponent to the matching board. If it is already decided, they choose freely.",
    "Three small boards in a row wins. If every board is decided without that, it is a draw.",
  ],
  'dominoes': [
    "Double-six tiles, seven each. Play a tile that matches either end of the chain.",
    "If nothing fits, draw until something does. With no tiles left to draw, pass.",
    "Empty your hand to win. If neither player can move, the fewer pips wins.",
  ],
  'crazy-eights': [
    "Seven cards each. Play a card matching the suit or rank of the top card.",
    "Eights are wild: play one on any of your turns and name the next suit.",
    "If you cannot play, draw until you can. The pile is reshuffled when the deck runs out.",
    "First to empty their hand wins.",
  ],
  'pig': [
    "On your turn, roll as often as you like, adding each roll to your turn total.",
    "Hold to add the total to your score. Roll a one and the total is lost and the turn passes.",
    "First to the target wins. The host chooses 100 or 50.",
  ],
  'thin-ice': [
    "On a 7×7 frozen lake, step one tile in any direction, including diagonally.",
    "Then crack any free tile so that nobody can use it.",
    "A player who cannot step on their turn falls through and loses.",
  ],
  'lighthouse': [
    "Each player hides three boats on their own 6×6 sea. Both hide at once.",
    "On your turn either shine a beam, which tells you how many boats are in one row or column, or guess one square.",
    "Find all three boats first to win.",
  ],
  'secret-auction': [
    "Nine treasures worth 1 to 9 are sold one at a time, in a secret order.",
    "Both bid in secret from a purse of 100 coins. Both pay their bids; the higher bid takes the treasure. A tie wins nothing.",
    "Most treasure wins. If level, the player with more coins left wins.",
  ],
  'two-truths': [
    "Write three statements about yourself, one of them false, and mark the lie.",
    "Your opponent picks which one is false: a point for them if right, for you if not.",
    "Two turns each. Most points wins.",
  ],
  'same-page': [
    "Each round shows a this-or-that. Answer it and predict your opponent’s answer.",
    "A correct prediction scores a point. Eight rounds; most points wins.",
  ],
  'liars-dice': [
    "Five hidden dice each. Take turns bidding how many of a face are showing across both hands.",
    "Each bid must raise the count, or keep the count and raise the face. Ones are not wild.",
    "Or call the last bid a lie: everything is revealed and whoever was wrong loses a die.",
    "Lose all your dice and you lose.",
  ],
  'wall-run': [
    "Race your piece to the far side of a 7×7 board.",
    "On your turn, step one square, or place one of your six walls across two squares.",
    "Next to your rival, you may move on to any open square beside them.",
    "A wall may never shut off either player’s last route.",
  ],
  'move-cards': [
    "Five pieces each on a 5×5 board, one of them the captain. Two movement cards in hand and one spare.",
    "Move a piece as one of your cards shows, then swap that card with the spare. With no move, swap a card.",
    "Take the enemy captain, or move your captain onto their captain’s starting square.",
  ],
  'bazaar': [
    "Take one good from the market, or sell any number of one kind from your hand. Hands hold seven.",
    "Each sale takes the best remaining price. Selling three or more at once pays a bonus.",
    "The market closes when three goods have sold out their price lists, or the stalls run low. Most coins wins.",
  ],
  'five-dice': [
    "Roll five dice up to three times, keeping any you like, then fill one line of your scorecard.",
    "Thirteen lines each. Scoring 63 or more on ones to sixes earns a 35 bonus.",
    "Highest total wins.",
  ],
  'gin-rummy': [
    "Ten cards each. On your turn draw from the deck or the discard pile, then throw one away.",
    "Build sets of a rank and runs in a suit. Aces are low.",
    "Knock when your unmatched cards total ten or less. With none unmatched it is gin, worth a 25 bonus.",
    "The other player may add cards to your melds. If they match or beat you, they score with a 25 bonus.",
    "First to 50 points wins, or the leader after twelve hands.",
  ],
  football: [
    "Five players each and one ball. On your turn, drag one of your players back and let go to fire it.",
    "Players and ball bounce off each other, the walls and the posts. Only the ball can go in a goal.",
    "After a goal the other side kicks off. Own goals count for your opponent.",
    "First to three goals wins.",
  ],
  carrom: [
    "Place your striker along your line, then drag it back and let go.",
    "White moves first. Pocket your own coins; each time you do, you shoot again.",
    "The red queen must be covered: pocket one of yours with the same shot or the next, or it returns.",
    "If the striker goes in, your coins from that shot return, plus one more.",
    "Clear all your coins once the queen is covered to win.",
  ],
  pool: [
    "Eight-ball. Drag back from the cue ball and let go.",
    "The first legal pot after the break gives you solids or stripes. Pot one of yours to shoot again.",
    "Hit your own group first. Missing, hitting the wrong ball or potting the cue ball is a foul.",
    "After a foul your opponent may drag the cue ball anywhere before shooting.",
    "Clear your group, then pot the 8. Potting the 8 early loses.",
  ],
};

for (const rules of Object.values(RULES)) rules.push(END);
