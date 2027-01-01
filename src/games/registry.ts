import { lazy } from 'react';
import type { GameUi } from './types';

export const GAME_UIS: Record<string, GameUi> = {
  'chess': {
    Board: lazy(() => import('./chess/ChessBoard')),
  },
  'connect-four': {
    Board: lazy(() => import('./connect-four/ConnectFourBoard')),
  },
  'checkers': {
    Board: lazy(() => import('./checkers/CheckersBoard')),
  },
  'battleship': {
    Board: lazy(() => import('./battleship/BattleshipBoard')),
  },
  'tic-tac-toe': {
    Board: lazy(() => import('./tic-tac-toe/TicTacToeBoard')),
  },
  'reversi': {
    Board: lazy(() => import('./reversi/ReversiBoard')),
  },
  'gomoku': {
    Board: lazy(() => import('./gomoku/GomokuBoard')),
  },
  'mancala': {
    Board: lazy(() => import('./mancala/MancalaBoard')),
  },
  'dots-and-boxes': {
    Board: lazy(() => import('./dots-and-boxes/DotsBoard')),
    options: [{ key: 'size', label: 'Board', choices: [{ value: 4, label: '4×4' }, { value: 3, label: '3×3' }, { value: 5, label: '5×5' }] }],
  },
  'nim': {
    Board: lazy(() => import('./nim/NimBoard')),
    options: [
      { key: 'setup', label: 'Rows', choices: [{ value: 'classic', label: '3, 5, 7' }, { value: 'small', label: '1, 3, 5' }, { value: 'large', label: '3, 5, 7, 9' }] },
      { key: 'limit', label: 'Take up to', choices: [{ value: 0, label: 'Any number' }, { value: 3, label: 'Three' }] },
    ],
  },
  'rock-paper-scissors': {
    Board: lazy(() => import('./rock-paper-scissors/RpsBoard')),
    options: [{ key: 'target', label: 'Rounds to win', choices: [{ value: 3, label: '3' }, { value: 2, label: '2' }, { value: 5, label: '5' }] }],
  },
  'backgammon': {
    Board: lazy(() => import('./backgammon/BackgammonBoard')),
  },
  'word-duel': {
    Board: lazy(() => import('./word-duel/WordDuelBoard')),
  },
  'mastermind': {
    Board: lazy(() => import('./mastermind/MastermindBoard')),
  },
  'slapjack': {
    Board: lazy(() => import('./slapjack/SlapjackBoard')),
  },
  'territory': {
    Board: lazy(() => import('./territory/TerritoryBoard')),
  },
  'treasure-run': {
    Board: lazy(() => import('./treasure-run/TreasureRunBoard')),
  },
  'shift': {
    Board: lazy(() => import('./shift/ShiftBoard')),
  },
  'hex-clash': {
    Board: lazy(() => import('./hex-clash/HexClashBoard')),
  },
  'potion-panic': {
    Board: lazy(() => import('./potion-panic/PotionPanicBoard')),
  },
  'lightshift': {
    Board: lazy(() => import('./lightshift/LightshiftBoard')),
  },
  'island-wars': {
    Board: lazy(() => import('./island-wars/IslandWarsBoard')),
  },
  'memory-heist': {
    Board: lazy(() => import('./memory-heist/MemoryHeistBoard')),
  },
  'nine-mens-morris': {
    Board: lazy(() => import('./nine-mens-morris/MorrisBoard')),
  },
  'ultimate-tic-tac-toe': {
    Board: lazy(() => import('./ultimate-tic-tac-toe/UltimateBoard')),
  },
  'dominoes': {
    Board: lazy(() => import('./dominoes/DominoesBoard')),
  },
  'crazy-eights': {
    Board: lazy(() => import('./crazy-eights/CrazyEightsBoard')),
  },
  'pig': {
    Board: lazy(() => import('./pig/PigBoard')),
    options: [{ key: 'target', label: 'Play to', choices: [{ value: 100, label: '100' }, { value: 50, label: '50' }] }],
  },
  'thin-ice': {
    Board: lazy(() => import('./thin-ice/ThinIceBoard')),
  },
  'lighthouse': {
    Board: lazy(() => import('./lighthouse/LighthouseBoard')),
  },
  'secret-auction': {
    Board: lazy(() => import('./secret-auction/SecretAuctionBoard')),
  },
  'two-truths': {
    Board: lazy(() => import('./two-truths/TwoTruthsBoard')),
  },
  'same-page': {
    Board: lazy(() => import('./same-page/SamePageBoard')),
  },
  'liars-dice': {
    Board: lazy(() => import('./liars-dice/LiarsDiceBoard')),
  },
  'wall-run': {
    Board: lazy(() => import('./wall-run/WallRunBoard')),
  },
  'move-cards': {
    Board: lazy(() => import('./move-cards/MoveCardsBoard')),
  },
  'bazaar': {
    Board: lazy(() => import('./bazaar/BazaarBoard')),
  },
  'five-dice': {
    Board: lazy(() => import('./five-dice/FiveDiceBoard')),
  },
  'gin-rummy': {
    Board: lazy(() => import('./gin-rummy/GinRummyBoard')),
  },
  football: {
    Board: lazy(() => import('./football/FootballBoard')),
  },
  carrom: {
    Board: lazy(() => import('./carrom/CarromBoard')),
  },
  pool: {
    Board: lazy(() => import('./pool/PoolBoard')),
  },
};
