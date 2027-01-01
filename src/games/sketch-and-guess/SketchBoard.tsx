import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { GRID, GUESSES, MAX_POINTS, ROUNDS, TARGET, type SketchView, type Stroke } from '../../../supabase/functions/_shared/games/sketch-and-guess.ts';
import type { GameBoardProps } from '../types';
import styles from './SketchBoard.module.css';

const line = (stroke: Stroke) => stroke.reduce((out, n, i) => out + (i % 2 ? `,${n} ` : String(n)), '');

/** Draws at once; sends finished strokes whenever the last send has landed. */
function Canvas({ strokes, drawing, canMove, onMove }: { strokes: Stroke[]; drawing: boolean; canMove: boolean; onMove: (move: unknown) => void }) {
  const [pending, setPending] = useState<Stroke[]>([]);
  const [current, setCurrent] = useState<Stroke | null>(null);
  const inFlight = useRef(0);

  useEffect(() => {
    if (!canMove) return;
    if (inFlight.current) {
      const sent = inFlight.current;
      inFlight.current = 0;
      setPending((old) => old.slice(sent));
      return;
    }
    if (pending.length) {
      const batch = pending.slice(0, 40);
      inFlight.current = batch.length;
      onMove({ type: 'draw', strokes: batch });
    }
  }, [canMove, pending]);

  const point = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const clamp = (v: number) => Math.max(0, Math.min(GRID, Math.round(v * GRID)));
    return [clamp((e.clientX - box.left) / box.width), clamp((e.clientY - box.top) / box.height)];
  };
  const finish = () => {
    if (current) setPending((old) => [...old, current.length < 4 ? [...current, ...current] : current]);
    setCurrent(null);
  };

  return (
    <>
      <svg
        className={styles.canvas}
        viewBox={`0 0 ${GRID} ${GRID}`}
        role="img"
        aria-label={drawing ? 'Your drawing area' : 'Their drawing'}
        onPointerDown={(e) => {
          if (!drawing) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setCurrent(point(e));
        }}
        onPointerMove={(e) => {
          if (!current) return;
          const [x, y] = point(e) as [number, number];
          const far = Math.hypot(x - current[current.length - 2]!, y - current[current.length - 1]!) > 12;
          if (far && current.length < MAX_POINTS * 2) setCurrent([...current, x, y]);
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
      >
        {[...strokes, ...pending, ...(current ? [current] : [])].map((stroke, i) => <polyline key={i} points={line(stroke)} />)}
      </svg>
      {drawing && (
        <button type="button" className={styles.action} disabled={!canMove || !strokes.length} onClick={() => onMove({ type: 'clear' })}>
          Clear
        </button>
      )}
    </>
  );
}

export default function SketchBoard({ view, canMove, onMove }: GameBoardProps<SketchView>) {
  const [guess, setGuess] = useState('');
  return (
    <div className={styles.studio}>
      <p>
        Word {view.round} of {ROUNDS} · solved {view.solved} (need {TARGET})
      </p>
      {view.last && <p role="status">{view.last.solved ? 'Got it' : 'Missed'}: “{view.last.word}”.</p>}
      <h2>{view.drawing ? `Draw: ${view.word}` : `Guess the ${view.letters}-letter word`}</h2>
      {!view.over && <Canvas key={view.round} strokes={view.strokes} drawing={view.drawing} canMove={canMove} onMove={onMove} />}
      <p>
        {view.guesses.length ? `Guesses: ${view.guesses.join(', ')}.` : ''} {GUESSES - view.guesses.length} left.
      </p>
      {!view.drawing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!canMove || !guess.trim()) return;
            onMove({ type: 'guess', word: guess });
            setGuess('');
          }}
        >
          <input type="text" aria-label="Your guess" value={guess} maxLength={20} autoComplete="off" onChange={(e) => setGuess(e.target.value.replace(/[^a-z]/gi, ''))} />
          <button type="submit" className={styles.action} disabled={!canMove || !guess.trim()}>Guess</button>
          <button type="button" className={styles.action} disabled={!canMove} onClick={() => onMove({ type: 'skip' })}>Give up</button>
        </form>
      )}
    </div>
  );
}
