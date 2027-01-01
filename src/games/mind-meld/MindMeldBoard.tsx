import { useState } from 'react';
import { ROUNDS, type MeldView } from '../../../supabase/functions/_shared/games/mind-meld.ts';
import type { GameBoardProps } from '../types';
import styles from './MindMeldBoard.module.css';

export default function MindMeldBoard({ view, seat, canMove, onMove }: GameBoardProps<MeldView>) {
  const [word, setWord] = useState('');
  const enemy = seat === 0 ? 1 : 0;
  const pair = view.history[view.history.length - 1] ?? view.seeds;
  const open = canMove && !view.over && view.myWord === null;
  return (
    <div className={styles.aura}>
      <p>Round {Math.min(view.round, ROUNDS)} of {ROUNDS}</p>
      {!view.over && (
        <>
          <p>Find one word that links:</p>
          <div className={styles.pair}><span>{pair[0]}</span><span>{pair[1]}</span></div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!open || !word.trim()) return;
              onMove({ round: view.round, word });
              setWord('');
            }}
          >
            <input type="text" aria-label="Your word" maxLength={20} autoComplete="off" disabled={!open} value={word} onChange={(e) => setWord(e.target.value.replace(/[^a-z]/gi, ''))} />
            <button type="submit" disabled={!open || !word.trim()}>Send</button>
          </form>
          <p role="status">
            {view.myWord ? `You said “${view.myWord}”. Waiting…` : view.partnerLocked ? 'Your partner is ready.' : ''}
          </p>
        </>
      )}
      {[...view.history].reverse().map((said) => (
        <p key={said.join('-')}>You: <b>{said[seat]}</b> · Them: <b>{said[enemy]}</b></p>
      ))}
      <p>Started from {view.seeds.join(' and ')}.</p>
    </div>
  );
}
