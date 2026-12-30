import { useState } from 'react';
import { BRIDGES, ISLANDS, linked, MAX_TROOPS, type IslandView } from '../../../supabase/functions/_shared/games/island-wars.ts';
import type { GameBoardProps } from '../types';
import styles from './IslandWarsBoard.module.css';

export default function IslandWarsBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<IslandView>) {
  const [picked, setPicked] = useState<number | null>(null);
  const them = seat === 0 ? 1 : 0;
  const active = canMove && myTurn;
  const selected = picked !== null && view.owner[picked] === seat ? picked : null;
  const canAttack = (to: number) =>
    selected !== null && view.owner[to] !== seat && linked(selected, to) && view.troops[selected]! >= 2;

  return (
    <div className={styles.sea}>
      <p>
        You (flag ▲) {view.score[seat]} · Rival (flag ●) {view.score[them]} · Turns left {view.turnsLeft[seat]}
        {active ? ` · Actions ${view.ap}` : ''}
      </p>
      {view.note && (
        <p role="status">
          {view.note.seat === seat ? 'You' : 'Your rival'} attacked {ISLANDS[view.note.to]!.name} and {view.note.captured ? 'took it.' : 'was held off.'}
        </p>
      )}
      <div className={styles.chart}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {BRIDGES.map(([a, b]) => (
            <line key={`${a}-${b}`} x1={ISLANDS[a]!.x} y1={ISLANDS[a]!.y} x2={ISLANDS[b]!.x} y2={ISLANDS[b]!.y} />
          ))}
        </svg>
        {ISLANDS.map((island, i) => {
          const owner = view.owner[i]!;
          const mine = owner === seat;
          return (
            <button
              key={island.name}
              type="button"
              style={{ left: `${island.x}%`, top: `${island.y}%` }}
              className={[styles.island, mine ? styles.mine : owner === them ? styles.theirs : '', selected === i ? styles.selected : '', canAttack(i) ? styles.target : ''].join(' ')}
              disabled={!active}
              aria-label={`${island.name}: ${mine ? 'yours' : owner === them ? "rival's" : 'neutral'}, ${view.troops[i]} troops, worth ${island.value}${canAttack(i) ? ', can attack' : ''}`}
              onClick={() => {
                if (canAttack(i)) {
                  onMove({ type: 'attack', from: selected, to: i });
                  setPicked(null);
                } else setPicked(mine ? i : null);
              }}
            >
              <b>
                {mine ? '▲' : owner === them ? '●' : ''} {view.troops[i]}
              </b>
              <small>{'★'.repeat(island.value)}</small>
            </button>
          );
        })}
      </div>
      <p>{selected === null ? 'Choose one of your islands.' : `${ISLANDS[selected]!.name}: attack a highlighted neighbour or reinforce.`}</p>
      <div className={styles.orders}>
        <button
          type="button"
          disabled={!active || selected === null || view.troops[selected]! >= MAX_TROOPS}
          onClick={() => onMove({ type: 'reinforce', island: selected })}
        >
          Reinforce +1
        </button>
        <button type="button" disabled={!active} onClick={() => onMove({ type: 'end' })}>
          End turn
        </button>
      </div>
    </div>
  );
}
