import { useState } from 'react';
import type { MemoryView } from '../../../supabase/functions/_shared/games/memory-heist.ts';
import type { GameBoardProps } from '../types';
import styles from './MemoryHeistBoard.module.css';

const LOOT = ['💎', '👑', '🗝️', '🏺', '🖼️', '💰', '⌚', '💍', '🎻', '🗿', '📜', '🔮', '🏆', '🪙', '🎩', '🧭', '🦚', '🕯️'];
const NAMES = ['diamond', 'crown', 'key', 'vase', 'painting', 'money bag', 'watch', 'ring', 'violin', 'statue', 'scroll', 'orb', 'trophy', 'coin', 'top hat', 'compass', 'peacock', 'candle'];

export default function MemoryHeistBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<MemoryView>) {
  const [swap, setSwap] = useState<number[] | null>(null);
  const them = seat === 0 ? 1 : 0;
  const active = canMove && myTurn;
  const between = view.open === null;

  function press(cell: number) {
    if (!swap) return onMove({ type: 'flip', cell });
    const chosen = swap.includes(cell) ? swap.filter((c) => c !== cell) : [...swap, cell];
    if (chosen.length < 2) return setSwap(chosen);
    onMove({ type: 'swap', a: chosen[0], b: chosen[1] });
    setSwap(null);
  }

  const note = view.note;
  return (
    <div className={styles.museum}>
      <p>
        Your haul {view.score[seat]} · Rival {view.score[them]}
      </p>
      {note && (
        <p role="status">
          {note.seat === seat ? 'You' : 'Your rival'}{' '}
          {{ match: 'lifted a pair.', miss: 'missed.', swap: 'swapped two display cases.', heist: 'pulled a heist and stole a pair!' }[note.what]}
        </p>
      )}
      <div className={styles.cases}>
        {view.cards.map((symbol, cell) => {
          const owner = view.owner[cell];
          const swapped = note?.what === 'swap' && note.cells.includes(cell);
          return (
            <button
              key={cell}
              type="button"
              className={[styles.case, symbol !== null ? styles.up : '', owner === seat ? styles.mine : owner === them ? styles.theirs : '', swap?.includes(cell) ? styles.chosen : '', swapped ? styles.moved : ''].join(' ')}
              disabled={!active || owner !== null || view.open === cell}
              aria-label={`case ${cell + 1}: ${symbol === null ? 'closed' : NAMES[symbol]}${owner === seat ? ', yours' : owner === them ? ", rival's" : ''}`}
              onClick={() => press(cell)}
            >
              {symbol === null ? '' : LOOT[symbol]}
            </button>
          );
        })}
      </div>
      <div className={styles.tools}>
        <button type="button" disabled={!active || !between || !view.swaps[seat]} aria-pressed={swap !== null} onClick={() => setSwap(swap ? null : [])}>
          {swap ? 'Cancel swap' : `Swap two cases (${view.swaps[seat]})`}
        </button>
        <button type="button" disabled={!active || !between || !view.heists[seat] || !view.score[them]} onClick={() => onMove({ type: 'heist' })}>
          Heist a pair ({view.heists[seat]})
        </button>
      </div>
      <p>{swap ? 'Choose two closed cases to exchange.' : 'Open two cases. A match is yours and you go again.'}</p>
    </div>
  );
}
