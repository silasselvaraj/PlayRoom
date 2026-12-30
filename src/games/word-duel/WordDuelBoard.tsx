import { useState, type FormEvent } from 'react';
import { GUESSES, type Mark, type WordView } from '../../../supabase/functions/_shared/games/word-duel.ts';
import type { GameBoardProps } from '../types';
import styles from './WordDuelBoard.module.css';

const SAID: Record<Mark, string> = { hit: 'right place', near: 'wrong place', miss: 'not in word' };

export default function WordDuelBoard({ view, canMove, myTurn, onMove }: GameBoardProps<WordView>) {
  const [word, setWord] = useState('');
  const used = new Map<string, Mark>();
  for (const guess of view.mine) {
    [...guess.word].forEach((ch, i) => {
      const mark = guess.marks[i]!;
      if (mark === 'hit' || used.get(ch) === undefined || (mark === 'near' && used.get(ch) === 'miss')) used.set(ch, mark);
    });
  }
  const active = canMove && myTurn;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!active || word.length !== 5) return;
    onMove({ word });
    setWord('');
  }

  const grid = (label: string, rows: { letters: string; marks: Mark[] }[]) => (
    <div className={styles.column}>
      <h2>{label}</h2>
      {Array.from({ length: GUESSES }, (_, r) => (
        <div key={r} className={styles.row} aria-label={rows[r] ? [...rows[r].marks].map((m, i) => `${rows[r]!.letters[i] ?? 'letter'} ${SAID[m]}`).join(', ') : 'unused'}>
          {Array.from({ length: 5 }, (_, i) => {
            const mark = rows[r]?.marks[i];
            return (
              <span key={i} className={mark ? styles[mark] : ''} style={{ animationDelay: `${i * 80}ms` }}>
                {rows[r]?.letters[i]?.trim()}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <div className={styles.press}>
      <div className={styles.grids}>
        {grid('You', view.mine.map((g) => ({ letters: g.word, marks: g.marks })))}
        {grid('Opponent', view.theirs.map((marks) => ({ letters: '     ', marks })))}
      </div>
      {view.secret && <p>The word was {view.secret.toUpperCase()}.</p>}
      <form onSubmit={submit}>
        <input
          aria-label="Your guess"
          value={word}
          maxLength={5}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => setWord(e.target.value.toLowerCase().replace(/[^a-z]/g, ''))}
        />
        <button type="submit" disabled={!active || word.length !== 5}>
          Guess
        </button>
      </form>
      <p className={styles.letters} aria-label="Letters tried">
        {[...'abcdefghijklmnopqrstuvwxyz'].map((ch) => (
          <span key={ch} className={used.has(ch) ? styles[used.get(ch)!] : ''}>
            {ch}
          </span>
        ))}
      </p>
    </div>
  );
}
