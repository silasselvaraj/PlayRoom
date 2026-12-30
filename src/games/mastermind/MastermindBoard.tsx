import { useState } from 'react';
import { ATTEMPTS, COLOURS, PEGS, type MastermindView } from '../../../supabase/functions/_shared/games/mastermind.ts';
import type { GameBoardProps } from '../types';
import styles from './MastermindBoard.module.css';

// Each colour also carries a shape, so colour is never the only cue.
const PEG = [
  ['ruby', '●'], ['amber', '▲'], ['lime', '■'], ['sky', '◆'], ['violet', '★'], ['pearl', '✚'],
] as const;

function Peg({ colour }: { colour: number | undefined }) {
  if (colour === undefined) return <span className={styles.hole} />;
  const [name, shape] = PEG[colour]!;
  return (
    <span className={`${styles.peg} ${styles[name]}`} role="img" aria-label={name}>
      {shape}
    </span>
  );
}

export default function MastermindBoard({ view, canMove, myTurn, onMove }: GameBoardProps<MastermindView>) {
  const [draft, setDraft] = useState<number[]>([]);
  const active = canMove && myTurn;
  const prompt =
    view.role === 'maker'
      ? view.codeSet ? 'Your code is locked. Watch them try to break it.' : 'Set a secret code of four pegs.'
      : view.codeSet ? 'Break the code.' : 'Waiting for the code to be set…';

  return (
    <div className={styles.vault}>
      <p>{prompt}</p>
      <div className={styles.secret}>
        {Array.from({ length: PEGS }, (_, i) =>
          view.code ? <Peg key={i} colour={view.code[i]} /> : <span key={i} className={styles.hidden}>?</span>,
        )}
      </div>
      <ol className={styles.rows}>
        {Array.from({ length: ATTEMPTS }, (_, row) => {
          const guess = view.guesses[row];
          return (
            <li key={row}>
              <b>{row + 1}</b>
              {Array.from({ length: PEGS }, (_, i) => <Peg key={i} colour={guess?.pegs[i]} />)}
              <span className={styles.score}>{guess ? `${guess.exact} exact, ${guess.near} near` : ''}</span>
            </li>
          );
        })}
      </ol>
      {active && (
        <>
          <div className={styles.draft} aria-label="Your pegs">
            {Array.from({ length: PEGS }, (_, i) => <Peg key={i} colour={draft[i]} />)}
          </div>
          <div className={styles.palette}>
            {Array.from({ length: COLOURS }, (_, c) => (
              <button key={c} type="button" aria-label={`Add ${PEG[c]![0]}`} disabled={draft.length >= PEGS} onClick={() => setDraft([...draft, c])}>
                <Peg colour={c} />
              </button>
            ))}
          </div>
          <button type="button" className={styles.key} disabled={!draft.length} onClick={() => setDraft(draft.slice(0, -1))}>
            Undo
          </button>
          <button
            type="button"
            className={styles.key}
            disabled={draft.length < PEGS}
            onClick={() => {
              onMove({ pegs: draft });
              setDraft([]);
            }}
          >
            {view.role === 'maker' ? 'Lock the code' : 'Try it'}
          </button>
        </>
      )}
    </div>
  );
}
