import { useState } from 'react';
import type { PageView } from '../../../supabase/functions/_shared/games/same-page.ts';
import type { GameBoardProps } from '../types';
import styles from './SamePageBoard.module.css';

export default function SamePageBoard({ view, seat, canMove, onMove }: GameBoardProps<PageView>) {
  const [draft, setDraft] = useState<{ round: number; mine?: number; guess?: number }>({ round: view.round });
  const picks = draft.round === view.round ? draft : { round: view.round };
  const enemy = seat === 0 ? 1 : 0;
  const open = canMove && !view.locked;
  const row = (label: string, key: 'mine' | 'guess') => (
    <div role="group" aria-label={label} className={styles.row}>
      <span>{label}</span>
      {[0, 1].map((i) => (
        <button key={i} type="button" aria-pressed={picks[key] === i} disabled={!open} onClick={() => setDraft({ ...picks, [key]: i })}>
          {view.question![i + 1]}
        </button>
      ))}
    </div>
  );
  return (
    <div className={styles.card}>
      <p>You {view.score[seat]} · Them {view.score[enemy]}</p>
      {view.question && (
        <>
          <h2>{view.round}/8 · {view.question[0]}</h2>
          {row('Your answer', 'mine')}
          {row('Their answer will be', 'guess')}
          <button
            type="button"
            className={styles.lock}
            disabled={!open || picks.mine === undefined || picks.guess === undefined}
            onClick={() => onMove({ round: view.round, mine: picks.mine, guess: picks.guess })}
          >
            {view.locked ? 'Locked in' : 'Lock in'}
          </button>
          <p role="status">{view.locked ? 'Waiting for your opponent…' : view.partnerLocked ? 'Your opponent is ready.' : ''}</p>
        </>
      )}
      {[...view.history].reverse().map(({ question, answers }) => (
        <p key={question[0]} className={styles.past}>
          <b>{question[0]}:</b> you {question[answers[seat].mine + 1]} {answers[enemy].guess === answers[seat].mine ? '(they knew)' : ''} · them{' '}
          {question[answers[enemy].mine + 1]} {answers[seat].guess === answers[enemy].mine ? '(you knew)' : ''}
        </p>
      ))}
    </div>
  );
}
