import { useState } from 'react';
import type { TruthView } from '../../../supabase/functions/_shared/games/two-truths.ts';
import type { GameBoardProps } from '../types';
import styles from './TwoTruthsBoard.module.css';

export default function TwoTruthsBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<TruthView>) {
  const [statements, setStatements] = useState(['', '', '']);
  const [lie, setLie] = useState<number | null>(null);
  const active = canMove && myTurn;
  const enemy = seat === 0 ? 1 : 0;
  const { last } = view;
  const ready = lie !== null && statements.every((s) => s.trim());
  return (
    <div className={styles.paper}>
      <p>Round {view.round} of 4 · You {view.score[seat]}, them {view.score[enemy]}</p>
      {last && (
        <p className={styles.reveal}>
          The lie was “{last.statements[last.lie]}”. {last.pick === last.lie ? 'Spotted.' : 'Not spotted.'}
        </p>
      )}
      {view.writing && myTurn && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!ready || !active) return;
            onMove({ type: 'write', statements, lie });
            setStatements(['', '', '']);
            setLie(null);
          }}
        >
          <p>Write two truths and one lie, then mark the lie.</p>
          {statements.map((text, i) => (
            <div key={i} className={styles.line}>
              <input type="text" aria-label={`Statement ${i + 1}`} maxLength={120} value={text} onChange={(e) => setStatements(statements.with(i, e.target.value))} />
              <label>
                <input type="radio" name="lie" checked={lie === i} onChange={() => setLie(i)} /> Lie
              </label>
            </div>
          ))}
          <button type="submit" className={styles.action} disabled={!active || !ready}>Send</button>
        </form>
      )}
      {view.writing && !myTurn && <p role="status">Your opponent is writing…</p>}
      {view.statements && (
        <>
          <p role="status">{myTurn ? 'Which one is the lie?' : 'Your opponent is guessing…'}</p>
          {view.statements.map((text, i) => (
            <button key={i} type="button" className={styles.claim} disabled={!active} onClick={() => onMove({ type: 'pick', index: i })}>
              {text}
              {view.myLie === i && <em> (your lie)</em>}
            </button>
          ))}
        </>
      )}
    </div>
  );
}
