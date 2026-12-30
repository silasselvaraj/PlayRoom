import type { ComponentType } from 'react';

export interface GameBoardProps<View = unknown> {
  view: View;
  /** 0 moved first. */
  seat: 0 | 1;
  /** False while sending, disconnected or after the match. */
  canMove: boolean;
  /** True when the server says it is this player's turn. */
  myTurn: boolean;
  onMove: (move: unknown) => void;
}

export interface GameOption {
  key: string;
  label: string;
  choices: { value: string | number; label: string }[];
}

export interface GameUi {
  /** Lazy, so each game's code and styles load only when played. */
  Board: ComponentType<GameBoardProps<never>>;
  /** Host settings offered in the lobby. */
  options?: GameOption[];
}
