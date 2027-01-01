import { useState } from 'react';
import { BONUS, BONUS_AT, CATEGORIES, scoreFor, total, type FiveState } from '../../../supabase/functions/_shared/games/five-dice.ts';
import type { GameBoardProps } from '../types';
import styles from './FiveDiceBoard.module.css';

const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const NONE = [false, false, false, false, false];

export default function FiveDiceBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<FiveState>) {
  const [hold, setHold] = useState(NONE);
  const active = canMove && myTurn;
  const enemy = seat === 0 ? 1 : 0;
  const held = view.rolls ? hold : NONE;
  return (
    <div className={styles.table}>
      <div className={styles.dice} role="group" aria-label="Dice">
        {view.dice.map((d, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={held[i]}
            aria-label={`Die ${i + 1}: ${view.rolls ? d : 'not rolled'}${held[i] ? ', held' : ''}`}
            disabled={!active || !view.rolls || view.rolls >= 3}
            onClick={() => setHold(held.with(i, !held[i]))}
          >
            {view.rolls ? FACES[d - 1] : '·'}
          </button>
        ))}
      </div>
      <button type="button" className={styles.roll} disabled={!active || view.rolls >= 3} onClick={() => onMove({ type: 'roll', hold: held })}>
        {view.rolls ? `Roll again (${3 - view.rolls} left)` : 'Roll'}
      </button>
      <table>
        <thead><tr><th>Line</th><th>You</th><th>Them</th></tr></thead>
        <tbody>
          {CATEGORIES.map((name, i) => {
            const mine = view.cards[seat]![i];
            return (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>
                  {mine ?? (
                    <button
                      type="button"
                      disabled={!active || !view.rolls}
                      aria-label={`Score ${name}`}
                      onClick={() => {
                        onMove({ type: 'score', category: i });
                        setHold(NONE);
                      }}
                    >
                      {active && view.rolls ? scoreFor(view.dice, i) : '–'}
                    </button>
                  )}
                </td>
                <td>{view.cards[enemy]![i] ?? '–'}</td>
              </tr>
            );
          })}
          <tr>
            <th scope="row">Total <small>(+{BONUS} for {BONUS_AT} up top)</small></th>
            <td><b>{total(view.cards[seat]!)}</b></td>
            <td><b>{total(view.cards[enemy]!)}</b></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
