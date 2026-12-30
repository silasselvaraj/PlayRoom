import { useState } from 'react';
import {
  FLEET,
  layout,
  shipCells,
  SIZE,
  type BattleshipView,
  type Ship,
  type Shot,
} from '../../../supabase/functions/_shared/games/battleship.ts';
import type { GameBoardProps } from '../types';
import styles from './BattleshipBoard.module.css';

const NAMES = ['Carrier', 'Battleship', 'Cruiser', 'Submarine', 'Destroyer'];
const at = (i: number) => `${'ABCDEFGHIJ'[i % SIZE]}${Math.floor(i / SIZE) + 1}`;

function Sea(props: {
  label: string;
  ships: number[];
  shots: Shot[];
  onPick?: (cell: number) => void;
  radar?: boolean;
}) {
  const shots = new Map(props.shots.map((s) => [s.cell, s.hit]));
  const ships = new Set(props.ships);
  return (
    <section>
      <h2>{props.label}</h2>
      <div className={`${styles.sea} ${props.radar ? styles.radar : ''}`} role="group" aria-label={props.label}>
        {Array.from({ length: SIZE * SIZE }, (_, i) => {
          const hit = shots.get(i);
          return (
            <button
              key={i}
              type="button"
              disabled={!props.onPick || (props.radar && hit !== undefined)}
              aria-label={`${at(i)}${ships.has(i) ? ', ship' : ''}${hit === true ? ', hit' : hit === false ? ', miss' : ''}`}
              className={[styles.cell, ships.has(i) ? styles.ship : '', hit === true ? styles.hit : hit === false ? styles.miss : ''].join(' ')}
              onClick={() => props.onPick?.(i)}
            />
          );
        })}
      </div>
    </section>
  );
}

function Placement({ canMove, onMove }: { canMove: boolean; onMove: (move: unknown) => void }) {
  const [ships, setShips] = useState<Ship[]>([]);
  const [horizontal, setHorizontal] = useState(true);
  const next = ships.length;
  const placed = ships.flatMap((ship, i) => shipCells(ship, FLEET[i]!)!);

  function place(cell: number) {
    if (next >= FLEET.length) return;
    const ship = { x: cell % SIZE, y: Math.floor(cell / SIZE), horizontal };
    const cells = shipCells(ship, FLEET[next]!);
    if (cells && !cells.some((c) => placed.includes(c))) setShips([...ships, ship]);
  }

  function scatter() {
    for (;;) {
      const tryShips = FLEET.map(() => ({
        x: Math.floor(Math.random() * SIZE),
        y: Math.floor(Math.random() * SIZE),
        horizontal: Math.random() < 0.5,
      }));
      if (layout(tryShips)) return setShips(tryShips);
    }
  }

  return (
    <div className={styles.navy}>
      <p>
        {next < FLEET.length
          ? `Place your ${NAMES[next]} (${FLEET[next]} squares), ${horizontal ? 'across' : 'down'}.`
          : 'Fleet ready.'}
      </p>
      <Sea label="Your waters" ships={placed} shots={[]} onPick={canMove ? place : undefined} />
      <div className={styles.tools}>
        <button type="button" onClick={() => setHorizontal(!horizontal)}>Rotate</button>
        <button type="button" onClick={scatter}>Random fleet</button>
        <button type="button" onClick={() => setShips(ships.slice(0, -1))} disabled={!next}>Undo</button>
        <button type="button" disabled={!canMove || next < FLEET.length} onClick={() => onMove({ type: 'place', ships })}>
          Set sail
        </button>
      </div>
    </div>
  );
}

export default function BattleshipBoard({ view, canMove, myTurn, onMove }: GameBoardProps<BattleshipView>) {
  if (view.phase === 'placing' && !view.myShips) return <Placement canMove={canMove} onMove={onMove} />;
  return (
    <div className={styles.navy}>
      {view.phase === 'placing' && <p role="status">Waiting for the enemy fleet…</p>}
      <p>
        Enemy ships sunk: {view.sunk.theirs}/{FLEET.length}. Yours lost: {view.sunk.mine}/{FLEET.length}.
      </p>
      <Sea
        label="Target radar"
        radar
        ships={view.enemyShips.flat()}
        shots={view.myShots}
        onPick={canMove && myTurn ? (cell) => onMove({ type: 'fire', cell }) : undefined}
      />
      <Sea label="Your fleet" ships={(view.myShips ?? []).flat()} shots={view.theirShots} />
    </div>
  );
}
