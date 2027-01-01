import type { GameEngine } from './types.ts';
import { chess } from './chess.ts';
import { connectFour } from './connect-four.ts';
import { checkers } from './checkers.ts';
import { battleship } from './battleship.ts';
import { ticTacToe } from './tic-tac-toe.ts';
import { reversi } from './reversi.ts';
import { gomoku } from './gomoku.ts';
import { mancala } from './mancala.ts';
import { dotsAndBoxes } from './dots-and-boxes.ts';
import { nim } from './nim.ts';
import { rockPaperScissors } from './rock-paper-scissors.ts';
import { backgammon } from './backgammon.ts';
import { wordDuel } from './word-duel.ts';
import { mastermind } from './mastermind.ts';
import { slapjack } from './slapjack.ts';
import { territory } from './territory.ts';
import { treasureRun } from './treasure-run.ts';
import { shift } from './shift.ts';
import { hexClash } from './hex-clash.ts';
import { potionPanic } from './potion-panic.ts';
import { lightshift } from './lightshift.ts';
import { islandWars } from './island-wars.ts';
import { memoryHeist } from './memory-heist.ts';
import { nineMensMorris } from './nine-mens-morris.ts';
import { ultimateTicTacToe } from './ultimate-tic-tac-toe.ts';
import { dominoes } from './dominoes.ts';
import { crazyEights } from './crazy-eights.ts';
import { pig } from './pig.ts';
import { thinIce } from './thin-ice.ts';
import { lighthouse } from './lighthouse.ts';
import { secretAuction } from './secret-auction.ts';
import { football } from './football.ts';
import { carrom } from './carrom.ts';
import { pool } from './pool.ts';
import { twoTruths } from './two-truths.ts';
import { samePage } from './same-page.ts';
import { liarsDice } from './liars-dice.ts';
import { wallRun } from './wall-run.ts';
import { moveCards } from './move-cards.ts';
import { bazaar } from './bazaar.ts';
import { fiveDice } from './five-dice.ts';
import { ginRummy } from './gin-rummy.ts';

// The server stores state as JSON, so engines are held with erased types here.
export type AnyEngine = GameEngine<unknown, unknown, unknown>;

export const ENGINES: Record<string, AnyEngine> = Object.fromEntries(
  [
    chess,
    connectFour,
    checkers,
    battleship,
    ticTacToe,
    reversi,
    gomoku,
    mancala,
    dotsAndBoxes,
    nim,
    rockPaperScissors,
    backgammon,
    wordDuel,
    mastermind,
    slapjack,
    territory,
    treasureRun,
    shift,
    hexClash,
    potionPanic,
    lightshift,
    islandWars,
    memoryHeist,
    nineMensMorris,
    ultimateTicTacToe,
    dominoes,
    crazyEights,
    pig,
    thinIce,
    lighthouse,
    secretAuction,
    football,
    carrom,
    pool,
    twoTruths,
    samePage,
    liarsDice,
    wallRun,
    moveCards,
    bazaar,
    fiveDice,
    ginRummy,
  ].map((engine) => [engine.id, engine as unknown as AnyEngine]),
);
