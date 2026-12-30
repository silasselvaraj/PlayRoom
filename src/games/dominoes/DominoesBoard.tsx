import { useState } from 'react';
import { TILES, type DominoView } from '../../../supabase/functions/_shared/games/dominoes.ts';
import type { GameBoardProps } from '../types';
import styles from './DominoesBoard.module.css';

const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

const Half = ({ n }: { n: number }) => (
  <span className={styles.half}>
    {Array.from({ length: 9 }, (_, i) => <i key={i} className={PIPS[n]!.includes(i) ? styles.pip : ''} />)}
  </span>
);

const Tile = ({ faces }: { faces: [number, number] }) => (
  <span className={styles.tile} role="img" aria-label={`${faces[0]} and ${faces[1]}`}>
    <Half n={faces[0]} />
    <Half n={faces[1]} />
  </span>
);

export default function DominoesBoard({ view, canMove, myTurn, onMove }: GameBoardProps<DominoView>) {
  const [picked, setPicked] = useState<number | null>(null);
  const legal = canMove && myTurn ? view.legal : [];
  const plays = legal.flatMap((m) => (m.type === 'play' ? [m] : []));
  const ends = plays.filter((m) => m.tile === picked);
  const other = legal.find((m) => m.type !== 'play');

  function choose(tile: number) {
    const options = plays.filter((m) => m.tile === tile);
    // Only ask which end when both fit.
    if (options.length === 1) {
      onMove(options[0]);
      setPicked(null);
    } else setPicked(tile);
  }

  return (
    <div className={styles.felt}>
      <p>
        Opponent holds {view.opponentTiles} tiles. {view.boneyard} left to draw.
      </p>
      <div className={styles.chain} role="group" aria-label="Played tiles">
        {view.chain.length ? view.chain.map((faces) => <Tile key={faces.join('-')} faces={faces} />) : <p>No tiles played yet.</p>}
      </div>
      {view.opponentHand && (
        <div className={styles.hand} role="group" aria-label="Opponent's remaining tiles">
          {view.opponentHand.map((t) => <Tile key={t} faces={TILES[t]!} />)}
        </div>
      )}
      <div className={styles.hand} role="group" aria-label="Your tiles">
        {view.hand.map((t) => (
          <button
            key={t}
            type="button"
            className={`${styles.pick} ${picked === t ? styles.picked : ''}`}
            disabled={!plays.some((m) => m.tile === t)}
            aria-label={`Play ${TILES[t]![0]} and ${TILES[t]![1]}`}
            onClick={() => choose(t)}
          >
            <Tile faces={TILES[t]!} />
          </button>
        ))}
      </div>
      {ends.length > 1 && (
        <div className={styles.actions}>
          {ends.map((m) => (
            <button key={m.end} type="button" onClick={() => { onMove(m); setPicked(null); }}>
              Play on the {m.end}
            </button>
          ))}
        </div>
      )}
      {other && (
        <div className={styles.actions}>
          <button type="button" onClick={() => onMove(other)}>{other.type === 'draw' ? 'Draw a tile' : 'Pass'}</button>
        </div>
      )}
    </div>
  );
}
