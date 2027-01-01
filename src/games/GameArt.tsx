import type { ReactNode } from 'react';
import { GAME_META } from './meta';

const grid = (n: number, draw: (r: number, c: number) => ReactNode) =>
  Array.from({ length: n * n }, (_, i) => <g key={i}>{draw(Math.floor(i / n), i % n)}</g>);

const hexagon = (x: number, y: number, fill: string) => (
  <path d={`M${x} ${y - 11}l9.5 5.5v11l-9.5 5.5-9.5-5.5v-11z`} fill={fill} stroke="currentColor" strokeWidth="2" />
);

/** One small drawing per game, on a 120×80 card. `currentColor` is the ink. */
const ART: Record<string, ReactNode> = {
  chess: <path d="M50 68h30l-3-9H53zM55 58c2-14-6-14-2-24 3-8 9-10 9-16l6 6c10 4 13 16 6 22l-10-6c-3 6-9 6-11 3 8 7 8 9 7 15z" />,
  'connect-four': grid(4, (r, c) => <circle cx={36 + c * 16} cy={16 + r * 16} r="6" opacity={r + c > 3 || r === 3 ? 1 : 0.25} />),
  checkers: <>
    <ellipse cx="50" cy="52" rx="22" ry="12" /><ellipse cx="50" cy="44" rx="22" ry="12" stroke="#2f6b45" strokeWidth="2" />
    <ellipse cx="76" cy="32" rx="18" ry="10" fill="#f1e3bf" />
  </>,
  battleship: <>
    <path d="M22 52h76l-12 14H36zM44 52V40h24v12M55 40V26h4v14" />
    <path d="M14 72q8-6 16 0t16 0 16 0 16 0 16 0 16 0" fill="none" stroke="currentColor" strokeWidth="3" />
  </>,
  'tic-tac-toe': <path d="M48 12v56M72 12v56M28 30h64M28 50h64M32 16l10 10m0-10L32 26M82 58a7 7 0 1 0 .1 0" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />,
  reversi: grid(2, (r, c) => <circle cx={46 + c * 28} cy={26 + r * 28} r="12" fill={(r + c) % 2 ? '#0c0c0c' : '#fff'} />),
  gomoku: <>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={28 + i * 16} cy={64 - i * 12} r="7" />)}<circle cx="44" cy="28" r="7" fill="#fff" /><circle cx="76" cy="58" r="7" fill="#fff" /></>,
  mancala: <>{[0, 1, 2, 3].map((i) => <g key={i}><ellipse cx={30 + i * 20} cy="40" rx="9" ry="20" opacity="0.3" /><circle cx={28 + i * 20} cy="36" r="4" /><circle cx={33 + i * 20} cy="47" r="4" /></g>)}</>,
  'dots-and-boxes': <><rect x="34" y="14" width="26" height="26" opacity="0.4" /><path d="M34 14h26v26H34zM60 40h26M60 40v26" fill="none" stroke="currentColor" strokeWidth="4" />{grid(3, (r, c) => <circle cx={34 + c * 26} cy={14 + r * 26} r="4" fill="#1d2244" />)}</>,
  nim: <>{[30, 44, 58, 72, 86].map((x, i) => <g key={x} transform={`rotate(${i * 5 - 10} ${x} 45)`}><path d={`M${x} 26v42`} stroke="#e8c58c" strokeWidth="5" /><ellipse cx={x} cy="24" rx="5" ry="8" /></g>)}</>,
  'rock-paper-scissors': <><circle cx="32" cy="46" r="15" /><path d="M52 24h22v34H52z" fill="#fff" stroke="currentColor" strokeWidth="3" /><path d="M86 24l18 34m0-34L86 58" stroke="currentColor" strokeWidth="5" /></>,
  backgammon: <>{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${18 + i * 14} 8h13l-6.5 40z`} opacity={i % 2 ? 1 : 0.45} />)}<circle cx="39" cy="62" r="9" fill="#fff" /><circle cx="67" cy="62" r="9" fill="#20120c" /></>,
  'word-duel': <>{['D', 'U', 'E', 'L'].map((ch, i) => <g key={ch}><rect x={16 + i * 23} y="28" width="20" height="24" /><text x={26 + i * 23} y="46" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff">{ch}</text></g>)}</>,
  mastermind: <>{['#f2606a', '#ffb52e', '#9bdc4a', '#55c3f7'].map((fill, i) => <circle key={fill} cx={33 + i * 18} cy="34" r="8" fill={fill} />)}{[0, 1, 2, 3].map((i) => <circle key={i} cx={46 + i * 9} cy="58" r="3" />)}</>,
  slapjack: <><rect x="42" y="12" width="36" height="52" rx="5" transform="rotate(-8 60 40)" /><text x="60" y="50" textAnchor="middle" fontSize="30" fontWeight="900" fill="#c0392f">J</text></>,
  territory: <><path d="M24 18q22-12 34 6t36-2q10 24-8 42-22 12-36-2t-26 4q-10-26 0-48z" opacity="0.35" /><path d="M46 56V22l22 8-22 8M76 66V40l16 6-16 6" stroke="currentColor" strokeWidth="3" /></>,
  'treasure-run': <><path d="M36 56l4-30 12 14 8-20 8 20 12-14 4 30z" /><path d="M36 62h48" stroke="currentColor" strokeWidth="5" /></>,
  shift: <><rect x="28" y="32" width="18" height="18" /><rect x="51" y="32" width="18" height="18" /><rect x="74" y="32" width="18" height="18" fill="#f7e3b0" /><path d="M36 18h46l-8-7m8 7l-8 7M84 64H38l8-7m-8 7l8 7" fill="none" stroke="currentColor" strokeWidth="4" /></>,
  'hex-clash': <>{hexagon(31, 26, 'currentColor')}{hexagon(50, 26, 'none')}{hexagon(40.5, 43, 'currentColor')}{hexagon(59.5, 43, 'currentColor')}{hexagon(78.5, 43, '#ec4899')}{hexagon(69, 60, 'currentColor')}{hexagon(88, 60, 'currentColor')}</>,
  'potion-panic': <><path d="M52 12h16v6h-3v14l14 24q4 12-9 12H50q-13 0-9-12l14-24V18h-3z" /><circle cx="56" cy="54" r="4" fill="#3a2456" /><circle cx="66" cy="46" r="3" fill="#3a2456" /><circle cx="86" cy="24" r="4" /></>,
  lightshift: <><path d="M8 58h50V18h54" fill="none" stroke="currentColor" strokeWidth="4" /><path d="M48 68l20-20M48 28l20-20" stroke="#9fe8ff" strokeWidth="5" /><path d="M112 8l8 10-8 10-8-10z" /></>,
  'island-wars': <><path d="M28 56L60 26l34 26" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 4" /><ellipse cx="28" cy="58" rx="18" ry="10" /><ellipse cx="60" cy="26" rx="16" ry="9" /><ellipse cx="94" cy="54" rx="18" ry="10" fill="#7a4bc4" /></>,
  'memory-heist': <>{[0, 1, 2].map((i) => <rect key={i} x={24 + i * 26} y="22" width="21" height="32" rx="4" opacity={i === 1 ? 1 : 0.4} />)}<path d="M55 38l5-8 5 8-5 8z" fill="#3d0f22" /><path d="M34 66q26 12 52 0" fill="none" stroke="currentColor" strokeWidth="3" /></>,
  'nine-mens-morris': <><path d="M34 12h52v56H34zM46 24h28v32H46zM60 12v12M60 56v12M34 40h12M74 40h12" fill="none" stroke="currentColor" strokeWidth="2.5" /><circle cx="34" cy="12" r="6" /><circle cx="60" cy="12" r="6" /><circle cx="86" cy="12" r="6" /><circle cx="74" cy="56" r="6" fill="#17100d" /></>,
  'ultimate-tic-tac-toe': <><path d="M48 10v60M72 10v60M30 30h60M30 50h60" fill="none" stroke="currentColor" strokeWidth="3" />{grid(3, (r, c) => <path d={`M${38 + c * 22} ${16 + r * 20}v10M${44 + c * 22} ${16 + r * 20}v10M${36 + c * 22} ${19 + r * 20}h10M${36 + c * 22} ${23 + r * 20}h10`} stroke="currentColor" strokeWidth="0.8" />)}</>,
  dominoes: <g transform="rotate(-10 60 40)"><rect x="24" y="24" width="72" height="34" rx="6" /><path d="M60 28v26" stroke="#7c2f2a" strokeWidth="3" />{[[36, 33], [48, 49], [72, 33], [84, 33], [78, 41], [72, 49], [84, 49]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#241b16" />)}</g>,
  'crazy-eights': <><rect x="30" y="18" width="30" height="44" rx="5" opacity="0.45" transform="rotate(-14 45 40)" /><rect x="50" y="14" width="34" height="52" rx="5" /><text x="67" y="52" textAnchor="middle" fontSize="34" fontWeight="900" fill="#4b2f96">8</text></>,
  pig: <><rect x="40" y="20" width="40" height="40" rx="9" fill="#fffdf8" />{[[50, 30], [70, 30], [60, 40], [50, 50], [70, 50]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" />)}</>,
  'thin-ice': <>{grid(3, (r, c) => <rect x={34 + c * 18} y={13 + r * 18} width="16" height="16" rx="3" opacity={r === 1 && c === 2 ? 0.2 : 0.9} />)}<circle cx="42" cy="57" r="6" fill="#ff7a1a" /><circle cx="78" cy="21" r="6" fill="#5b3fa8" /></>,
  lighthouse: <><path d="M62 30L10 14v34z" opacity="0.35" /><path d="M56 68l5-42h12l5 42z" /><rect x="60" y="16" width="14" height="10" fill="#fff" /><path d="M14 72q8-6 16 0t16 0 16 0 16 0 16 0 16 0" fill="none" stroke="currentColor" strokeWidth="3" /></>,
  'secret-auction': <><rect x="34" y="26" width="52" height="36" rx="3" fill="#fbf3da" /><path d="M34 26l26 20 26-20" fill="none" stroke="#3a2a08" strokeWidth="2" /><circle cx="60" cy="46" r="8" fill="#c23a3a" /><circle cx="94" cy="62" r="8" /><circle cx="100" cy="52" r="8" opacity="0.6" /></>,
  'two-truths': <>{[['✓', 22], ['✓', 40], ['✗', 58]].map(([mark, y], i) => <g key={i}><rect x="30" y={Number(y) - 7} width="46" height="6" opacity="0.4" /><text x="90" y={y} textAnchor="middle" fontSize="16" fontWeight="900">{mark}</text></g>)}</>,
  'same-page': <><rect x="22" y="22" width="34" height="34" rx="10" /><rect x="64" y="22" width="34" height="34" rx="10" /><path d="M44 66h32" stroke="currentColor" strokeWidth="5" /></>,
  'liars-dice': <><path d="M30 20h32l-5 44H35z" opacity="0.8" /><rect x="68" y="36" width="24" height="24" rx="5" /><circle cx="80" cy="48" r="4" fill="#4a2a17" /></>,
  'wall-run': <>{grid(3, (r, c) => <rect x={34 + c * 18} y={14 + r * 18} width="15" height="15" rx="2" opacity="0.35" />)}<path d="M34 31h34M69 32v33" stroke="currentColor" strokeWidth="5" /><circle cx="59" cy="58" r="6" /></>,
  'move-cards': <><rect x="36" y="12" width="36" height="54" rx="5" fill="#f6efe2" transform="rotate(-8 54 40)" /><rect x="60" y="14" width="36" height="54" rx="5" fill="#f6efe2" transform="rotate(8 78 40)" /><circle cx="78" cy="41" r="4" /><circle cx="70" cy="30" r="4" /><circle cx="88" cy="31" r="4" /></>,
  bazaar: <><path d="M26 28l8-14h52l8 14z" /><path d="M32 28v38M88 28v38M30 54h60" stroke="currentColor" strokeWidth="4" /><circle cx="48" cy="46" r="7" /><circle cx="66" cy="46" r="7" fill="#d9a441" /></>,
  'five-dice': <>{[0, 1, 2].map((i) => <rect key={i} x={24 + i * 26} y={24 + (i % 2) * 12} width="22" height="22" rx="5" />)}{[35, 61, 87].map((x, i) => <circle key={x} cx={x} cy={35 + (i % 2) * 12} r="4" fill="#19446b" />)}</>,
  'gin-rummy': <>{[0, 1, 2, 3].map((i) => <rect key={i} x={36 + i * 11} y="20" width="24" height="38" rx="4" stroke="#123527" strokeWidth="2" transform={`rotate(${(i - 1.5) * 10} 60 70)`} />)}</>,
  football: <><rect x="16" y="10" width="88" height="60" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M60 10v60" stroke="currentColor" strokeWidth="2" /><circle cx="36" cy="40" r="10" fill="#e5484d" /><circle cx="60" cy="40" r="6" /><circle cx="84" cy="26" r="10" fill="#3366e0" /><path d="M46 40h6" stroke="currentColor" strokeWidth="3" /></>,
  carrom: <><circle cx="60" cy="40" r="26" fill="none" stroke="currentColor" strokeWidth="2" />{[[22, 14], [98, 14], [22, 66], [98, 66]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="8" />)}<circle cx="60" cy="40" r="7" fill="#d62839" /><circle cx="49" cy="32" r="7" fill="#fff3da" stroke="currentColor" /><circle cx="72" cy="47" r="7" /></>,
  pool: <>{[[52, 24], [68, 24], [60, 37]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill={['#f2c200', '#d5342f', '#151515'][i]} />)}<circle cx="60" cy="62" r="8" /><path d="M60 54v-6" stroke="currentColor" strokeWidth="3" strokeDasharray="3 3" /></>,
};

export function GameArt({ id, className }: { id: string; className?: string }) {
  const [background, ink] = GAME_META[id]?.colors ?? ['#1d2244', '#fbf6ec'];
  return (
    <svg viewBox="0 0 120 80" className={className} style={{ background, color: ink, fill: ink }} aria-hidden="true">
      {ART[id]}
    </svg>
  );
}
