import { useState } from 'react';
import { BOATS, inLine, SIZE, type Axis, type Beam, type LighthouseView } from '../../../supabase/functions/_shared/games/lighthouse.ts';
import type { GameBoardProps } from '../types';
import styles from './LighthouseBoard.module.css';

const at = (i: number) => `${'ABCDEF'[i % SIZE]}${Math.floor(i / SIZE) + 1}`;
const lineName = (axis: Axis, index: number) => (axis === 'row' ? `row ${index + 1}` : `column ${'ABCDEF'[index]}`);
const CELLS = Array.from({ length: SIZE * SIZE }, (_, i) => i);
const LINES = Array.from({ length: SIZE }, (_, i) => i);

function Waters(props: {
  label: string;
  boats: number[];
  guesses: { cell: number; hit: boolean }[];
  beams: Beam[];
  onGuess?: (cell: number) => void;
  onBeam?: (axis: Axis, index: number) => void;
}) {
  const beam = (axis: Axis, index: number) => {
    const done = props.beams.find((b) => b.axis === axis && b.index === index);
    return (
      <button
        type="button"
        className={`${styles.lamp} ${done ? styles.lit : ''}`}
        disabled={!props.onBeam || !!done}
        aria-label={done ? `Beam on ${lineName(axis, index)}: ${done.count} boats` : `Shine on ${lineName(axis, index)}`}
        onClick={() => props.onBeam?.(axis, index)}
      >
        {done ? done.count : axis === 'row' ? '▶' : '▼'}
      </button>
    );
  };
  // A square is ruled out when a beam found no boats in its line.
  const clear = (cell: number) => props.beams.some((b) => b.count === 0 && inLine(cell, b.axis, b.index));
  return (
    <section>
      <h2>{props.label}</h2>
      <div className={styles.grid} role="group" aria-label={props.label}>
        <span />
        {LINES.map((i) => <span key={i}>{beam('column', i)}</span>)}
        {LINES.map((r) => (
          <div key={r} className={styles.row}>
            {beam('row', r)}
            {CELLS.slice(r * SIZE, r * SIZE + SIZE).map((cell) => {
              const guess = props.guesses.find((g) => g.cell === cell);
              const boat = props.boats.includes(cell);
              return (
                <button
                  key={cell}
                  type="button"
                  className={[styles.cell, clear(cell) ? styles.clear : '', boat ? styles.boat : '', guess ? (guess.hit ? styles.hit : styles.miss) : ''].join(' ')}
                  disabled={!props.onGuess || !!guess}
                  aria-label={`${at(cell)}${boat ? ', boat' : ''}${guess ? (guess.hit ? ', found' : ', empty') : ''}`}
                  onClick={() => props.onGuess?.(cell)}
                />
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function LighthouseBoard({ view, canMove, myTurn, onMove }: GameBoardProps<LighthouseView>) {
  const [picks, setPicks] = useState<number[]>([]);

  if (!view.myBoats) {
    return (
      <div className={styles.night}>
        <p>Hide {BOATS} boats in your fog. {picks.length} placed.</p>
        <Waters
          label="Your waters"
          boats={picks}
          guesses={[]}
          beams={[]}
          onGuess={canMove ? (cell) => setPicks((old) => (old.includes(cell) ? old.filter((c) => c !== cell) : old.length < BOATS ? [...old, cell] : old)) : undefined}
        />
        <button type="button" className={styles.action} disabled={!canMove || picks.length < BOATS} onClick={() => onMove({ type: 'hide', cells: picks })}>
          Hide boats
        </button>
      </div>
    );
  }

  const active = canMove && myTurn && view.phase === 'seeking';
  return (
    <div className={styles.night}>
      <p role="status">
        {view.phase === 'hiding' ? 'Waiting for your opponent to hide their boats…' : `Found ${view.myGuesses.filter((g) => g.hit).length} of ${BOATS}. Shine a beam (▶ ▼) or guess a square.`}
      </p>
      <Waters
        label="Their fog"
        boats={view.enemyBoats}
        guesses={view.myGuesses}
        beams={view.myBeams}
        onGuess={active ? (cell) => onMove({ type: 'guess', cell }) : undefined}
        onBeam={active ? (axis, index) => onMove({ type: 'beam', axis, index }) : undefined}
      />
      <Waters label="Your waters" boats={view.myBoats} guesses={view.theirGuesses} beams={view.theirBeams} />
    </div>
  );
}
