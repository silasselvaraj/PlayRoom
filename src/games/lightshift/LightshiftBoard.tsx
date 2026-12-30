import { useState } from 'react';
import { CRYSTALS, SIZE, SOURCE_ROW, TARGET, type LightView } from '../../../supabase/functions/_shared/games/lightshift.ts';
import type { GameBoardProps } from '../types';
import styles from './LightshiftBoard.module.css';

export default function LightshiftBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<LightView>) {
  const [mirror, setMirror] = useState<'/' | '\\'>('/');
  const them = seat === 0 ? 1 : 0;
  const active = canMove && myTurn;
  const beam = new Set(view.beam);
  const rim = (side: 'top' | 'bottom') => (
    <div className={styles.rim}>
      {Array.from({ length: SIZE }, (_, col) => {
        const owner = CRYSTALS.findIndex((t) => t.side === side && t.col === col);
        return (
          <span key={col} className={owner === -1 ? '' : owner === seat ? styles.mine : styles.theirs}>
            {owner === -1 ? '' : owner === seat ? '◆ you' : '◇ them'}
          </span>
        );
      })}
    </div>
  );

  return (
    <div className={styles.observatory}>
      <p>
        Light your crystal ({seat === 0 ? 'top' : 'bottom'}). You {view.score[seat]} · Them {view.score[them]} · First to {TARGET}
      </p>
      {rim('top')}
      <div className={styles.board}>
        {view.grid.map((tile, cell) => {
          const source = cell === SOURCE_ROW * SIZE;
          const usable = tile === '/' || tile === '\\' ? view.turned !== cell : tile === null && view.stock[seat] > 0 && !source;
          return (
            <button
              key={cell}
              type="button"
              disabled={!active || !usable}
              className={`${styles.tile} ${beam.has(cell) ? styles.lit : ''} ${tile === '#' ? styles.block : ''}`}
              aria-label={`row ${Math.floor(cell / SIZE) + 1} column ${(cell % SIZE) + 1}: ${
                tile === '#' ? 'obstacle' : tile ? `mirror ${tile === '/' ? 'rising' : 'falling'}, press to turn` : `empty${source ? ', beam enters here' : ', press to place a mirror'}`
              }`}
              onClick={() => onMove(tile ? { type: 'turn', cell } : { type: 'place', cell, mirror })}
            >
              {tile === '/' || tile === '\\' ? <span className={tile === '/' ? styles.rising : styles.falling} /> : null}
              {source && !tile ? '➤' : ''}
            </button>
          );
        })}
      </div>
      {rim('bottom')}
      <div className={styles.tools}>
        <span>Mirrors to place: {view.stock[seat]}</span>
        <button type="button" onClick={() => setMirror(mirror === '/' ? '\\' : '/')}>
          New mirror faces {mirror}
        </button>
      </div>
      <p>Turn a mirror or place one. You may not light their crystal.</p>
    </div>
  );
}
