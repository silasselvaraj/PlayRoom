import { useState } from 'react';
import { BAR, index, type BackgammonView } from '../../../supabase/functions/_shared/games/backgammon.ts';
import type { GameBoardProps } from '../types';
import styles from './BackgammonBoard.module.css';

const PIPS = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export default function BackgammonBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<BackgammonView>) {
  const [from, setFrom] = useState<number | null>(null);
  const active = canMove && myTurn;
  const sign = seat === 0 ? 1 : -1;
  const them = seat === 0 ? 1 : 0;
  // A lone checker on the bar is selected automatically.
  const selected = view.bar[seat] > 0 ? BAR : from;
  const choices = view.legal.filter((m) => m.from === selected);
  const targets = new Map(choices.map((m) => [m.from - m.die, m.die]));
  // Bearing off may be possible with more than one die; use the smallest that works.
  const offDie = choices.filter((m) => m.from - m.die < 0).sort((a, b) => a.die - b.die)[0];

  function press(point: number) {
    const die = targets.get(point);
    if (selected !== null && die !== undefined) {
      onMove({ from: selected, die });
      setFrom(null);
    } else setFrom(view.legal.some((m) => m.from === point) ? point : null);
  }

  const renderPoint = (point: number, top: boolean) => {
    const value = view.points[index(seat, point)]! * sign;
    const count = Math.abs(value);
    return (
      <button
        key={point}
        type="button"
        disabled={!active}
        className={[styles.point, top ? styles.top : '', point % 2 ? styles.odd : '', selected === point ? styles.selected : '', targets.has(point) ? styles.target : ''].join(' ')}
        aria-label={`Point ${point + 1}: ${count ? `${count} ${value > 0 ? 'of yours' : 'of theirs'}` : 'empty'}${targets.has(point) ? ', legal move' : ''}`}
        onClick={() => press(point)}
      >
        {Array.from({ length: Math.min(count, 5) }, (_, i) => (
          <span key={i} className={value > 0 ? styles.mine : styles.theirs}>
            {i === 4 && count > 5 ? count : ''}
          </span>
        ))}
      </button>
    );
  };

  const quadrant = (points: number[], top: boolean) => (
    <div className={styles.quadrant}>
      {points.map((point) => renderPoint(point, top))}
    </div>
  );

  return (
    <div className={styles.case}>
      <p className={styles.dice}>
        {myTurn ? 'Your dice' : 'Their dice'}: <span>{view.rolled.map((d) => PIPS[d]).join(' ')}</span>
        {view.dice.length > 0 && ` to play: ${view.dice.join(', ')}`}
      </p>
      {view.passes.map((pass, i) => (
        <p key={i}>
          {pass.seat === seat ? 'You' : 'Opponent'} rolled {pass.dice.join('-')} and could not move.
        </p>
      ))}
      <div className={styles.board}>
        {quadrant([12, 13, 14, 15, 16, 17], true)}
        {quadrant([18, 19, 20, 21, 22, 23], true)}
        {quadrant([11, 10, 9, 8, 7, 6], false)}
        {quadrant([5, 4, 3, 2, 1, 0], false)}
      </div>
      <div className={styles.trays}>
        <span>
          Bar: you {view.bar[seat]}, them {view.bar[them]}
        </span>
        <button
          type="button"
          disabled={!active || !offDie}
          onClick={() => {
            if (offDie) onMove(offDie);
            setFrom(null);
          }}
        >
          Bear off ({view.off[seat]}/15)
        </button>
        <span>Theirs off: {view.off[them]}</span>
      </div>
      <p>Your home is bottom right. Select a checker, then a highlighted point.</p>
    </div>
  );
}
