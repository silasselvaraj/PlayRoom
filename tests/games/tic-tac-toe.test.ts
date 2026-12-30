// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { LINES, ticTacToe, type TicTacToeState } from '../../supabase/functions/_shared/games/tic-tac-toe.ts';
import type { Seat } from '../../supabase/functions/_shared/games/types.ts';

const start = () => ticTacToe.createState(() => 0);

function play(cells: number[]): TicTacToeState {
  return cells.reduce((state, cell) => {
    const seat = state.turn;
    expect(ticTacToe.validate(state, { cell }, seat)).toBeNull();
    return ticTacToe.apply(state, { cell }, seat, () => 0);
  }, start());
}

describe('tic-tac-toe', () => {
  it('starts empty with the first seat to move', () => {
    expect(ticTacToe.turn(start())).toBe(0);
    expect(ticTacToe.result(start())).toBeNull();
  });

  it('refuses moving out of turn or onto a taken square', () => {
    const state = play([4]);
    expect(ticTacToe.validate(state, { cell: 0 }, 0)).toBe('NOT_YOUR_TURN');
    expect(ticTacToe.validate(state, { cell: 4 }, 1)).toBe('ILLEGAL_MOVE');
  });

  it.each([null, {}, { cell: 9 }, { cell: -1 }, { cell: 1.5 }, { cell: '1' }])('does not parse %j', (input) => {
    expect(ticTacToe.parseAction(input)).toBeNull();
  });

  it.each(LINES.map((line) => [line]))('wins with line %j', (line) => {
    for (const seat of [0, 1] as Seat[]) {
      const board = start().board.map((_, i) => (i === line[0] || i === line[1] ? seat : null));
      const state = ticTacToe.apply({ ...start(), board, turn: seat }, { cell: line[2]! }, seat, () => 0);
      expect(ticTacToe.result(state)).toEqual({ winner: seat });
      expect(state.line).toEqual(line);
      expect(ticTacToe.turn(state)).toBeNull();
    }
  });

  it('draws a full board and accepts nothing more', () => {
    const state = play([0, 1, 2, 4, 3, 5, 7, 6, 8]);
    expect(ticTacToe.result(state)).toEqual({ winner: null });
    expect(ticTacToe.validate(state, { cell: 0 }, 1)).toBe('MATCH_OVER');
  });
});
