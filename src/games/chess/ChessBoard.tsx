import { useState } from 'react';
import type { ChessView } from '../../../supabase/functions/_shared/games/chess.ts';
import type { GameBoardProps } from '../types';
import styles from './ChessBoard.module.css';

// Solid glyphs for both colours; CSS paints them ivory or ebony.
const GLYPH: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const NAME: Record<string, string> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };

function pieces(fen: string) {
  const out: Record<string, string> = {};
  fen.split(' ')[0]!.split('/').forEach((row, r) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) file += Number(ch);
      else out[`${'abcdefgh'[file++]}${8 - r}`] = ch;
    }
  });
  return out;
}

export default function ChessBoard({ view, seat, canMove, myTurn, onMove }: GameBoardProps<ChessView>) {
  const [from, setFrom] = useState<string | null>(null);
  const [promote, setPromote] = useState<string | null>(null);
  const on = pieces(view.fen);
  const active = canMove && myTurn;
  const targets = new Set(view.legal.filter((m) => m.from === from).map((m) => m.to));
  const files = seat === 0 ? [...'abcdefgh'] : [...'hgfedcba'];
  const ranks = seat === 0 ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const mineToMove = view.fen.split(' ')[1];

  function press(square: string) {
    if (from && targets.has(square)) {
      if (view.legal.some((m) => m.from === from && m.to === square && m.promotion)) return setPromote(square);
      onMove({ from, to: square });
      return setFrom(null);
    }
    setFrom(view.legal.some((m) => m.from === square) ? square : null);
    setPromote(null);
  }

  return (
    <div className={styles.wrap}>
      {view.check && <p className={styles.note}>Check!</p>}
      {view.ending && <p className={styles.note}>{view.ending}</p>}
      <div className={styles.board}>
        {ranks.map((rank, row) =>
          files.map((file, col) => {
            const square = `${file}${rank}`;
            const piece = on[square];
            const white = piece === piece?.toUpperCase();
            const light = (row + col) % 2 === 0;
            const moved = view.lastMove?.from === square || view.lastMove?.to === square;
            const checked = view.check && piece?.toLowerCase() === 'k' && (white ? 'w' : 'b') === mineToMove;
            return (
              <button
                key={square}
                type="button"
                disabled={!active}
                aria-label={`${square}${piece ? `, ${white ? 'white' : 'black'} ${NAME[piece.toLowerCase()]}` : ''}`}
                aria-pressed={from === square}
                className={[
                  styles.square,
                  light ? styles.light : styles.dark,
                  moved ? styles.moved : '',
                  from === square ? styles.selected : '',
                  targets.has(square) ? (piece ? styles.capture : styles.target) : '',
                  checked ? styles.checked : '',
                ].join(' ')}
                onClick={() => press(square)}
              >
                {col === 0 && <i className={styles.rank}>{rank}</i>}
                {row === 7 && <i className={styles.file}>{file}</i>}
                {piece && <span className={white ? styles.white : styles.black}>{GLYPH[piece.toLowerCase()]}</span>}
              </button>
            );
          }),
        )}
      </div>
      {promote && from && (
        <div className={styles.promote} role="group" aria-label="Promote to">
          {(['q', 'r', 'b', 'n'] as const).map((p) => (
            <button
              key={p}
              type="button"
              aria-label={NAME[p]}
              onClick={() => {
                onMove({ from, to: promote, promotion: p });
                setPromote(null);
                setFrom(null);
              }}
            >
              {GLYPH[p]}
            </button>
          ))}
        </div>
      )}
      <ol className={styles.history} aria-label="Move history">
        {view.history.map((san, i) => (
          <li key={i}>{i % 2 === 0 ? `${i / 2 + 1}. ${san}` : san}</li>
        ))}
      </ol>
    </div>
  );
}
