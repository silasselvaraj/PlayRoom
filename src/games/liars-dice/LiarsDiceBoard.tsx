import { useState } from 'react';
import { higher, type LiarView } from '../../../supabase/functions/_shared/games/liars-dice.ts';
import type { GameBoardProps } from '../types';
import styles from './LiarsDiceBoard.module.css';

const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const Dice = ({ dice, label }: { dice: number[]; label: string }) => (
  <p className={styles.dice} role="img" aria-label={`${label}: ${dice.join(', ')}`}>
    {dice.map((d, i) => <span key={i}>{FACES[d - 1]}</span>)}
  </p>
);

export default function LiarsDiceBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<LiarView>) {
  const [count, setCount] = useState(1);
  const [face, setFace] = useState(2);
  const active = canMove && myTurn;
  const total = view.dice.length + view.opponentDice;
  const bid = { count: Math.min(count, total), face };
  const { last } = view;
  const enemy = seat === 0 ? 1 : 0;
  return (
    <div className={styles.tavern}>
      <p>Opponent has {view.opponentDice} dice. {total} on the table.</p>
      {last && (
        <div className={styles.reveal}>
          <p>
            Called “{last.bid.count} × {FACES[last.bid.face - 1]}”: there were {last.found}. {last.loser === seat ? 'You lose' : 'They lose'} a die.
          </p>
          <Dice dice={last.dice[seat]} label="Your last roll" />
          <Dice dice={last.dice[enemy]} label="Their last roll" />
        </div>
      )}
      <p className={styles.bid} role="status">
        {view.bid ? `${view.bid.by === seat ? 'You' : 'They'} bid ${view.bid.count} × ${FACES[view.bid.face - 1]}` : 'No bid yet.'}
      </p>
      <Dice dice={view.dice} label="Your dice" />
      <div className={styles.controls}>
        <label>
          How many
          <input type="number" min={1} max={total} value={bid.count} onChange={(e) => setCount(Math.max(1, Math.round(Number(e.target.value)) || 1))} />
        </label>
        <div role="group" aria-label="Face" className={styles.faces}>
          {FACES.map((f, i) => (
            <button key={f} type="button" aria-label={`Face ${i + 1}`} aria-pressed={face === i + 1} onClick={() => setFace(i + 1)}>{f}</button>
          ))}
        </div>
      </div>
      <div className={styles.actions}>
        <button type="button" disabled={!active || !higher(bid, view.bid)} onClick={() => onMove({ type: 'bid', ...bid })}>
          Bid {bid.count} × {FACES[face - 1]}
        </button>
        <button type="button" disabled={!active || !view.bid} onClick={() => onMove({ type: 'call' })}>Liar!</button>
      </div>
    </div>
  );
}
