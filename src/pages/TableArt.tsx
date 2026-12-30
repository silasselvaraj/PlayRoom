/** A café table seen from above, set for two. Original artwork. */
export function TableArt({ className }: { className?: string }) {
  const cells = Array.from({ length: 16 }, (_, i) => ({ x: i % 4, y: Math.floor(i / 4) }));
  return (
    <svg className={className} viewBox="0 0 360 300" role="img" aria-label="A game table set for two players">
      <ellipse cx="180" cy="270" rx="140" ry="16" fill="#1d2244" opacity=".1" />
      <circle cx="180" cy="145" r="128" fill="#c98f5a" />
      <circle cx="180" cy="145" r="115" fill="#dcaa74" />

      <g transform="translate(180 145) rotate(-8) translate(-64 -64)">
        <rect x="-8" y="-8" width="144" height="144" rx="12" fill="#1d2244" />
        {cells.map(({ x, y }) => (
          <rect key={`${x}-${y}`} x={x * 32} y={y * 32} width="32" height="32" fill={(x + y) % 2 ? '#6c56c9' : '#fbf6ec'} />
        ))}
        <circle cx="48" cy="48" r="11" fill="#f26b5b" stroke="#b93a2d" strokeWidth="3" />
        <circle cx="80" cy="80" r="11" fill="#ffc94a" stroke="#c28f12" strokeWidth="3" />
        <circle cx="112" cy="48" r="11" fill="#ffc94a" stroke="#c28f12" strokeWidth="3" />
      </g>

      {/* two hands of cards */}
      <g transform="translate(52 178) rotate(-24)">
        <rect width="42" height="60" rx="6" fill="#fffdf8" stroke="#1d2244" strokeWidth="2.5" />
        <path d="M21 20l9 11-9 11-9-11z" fill="#f26b5b" />
      </g>
      <g transform="translate(276 64) rotate(22)">
        <rect width="42" height="60" rx="6" fill="#2f6fd0" stroke="#1d2244" strokeWidth="2.5" />
        <circle cx="21" cy="30" r="10" fill="#7fd8b4" />
      </g>

      {/* die and mug */}
      <g transform="translate(264 196) rotate(14)">
        <rect width="34" height="34" rx="8" fill="#fffdf8" stroke="#1d2244" strokeWidth="2.5" />
        {[[9, 9], [17, 17], [25, 25]].map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r="3" fill="#1d2244" />
        ))}
      </g>
      <g transform="translate(86 70)">
        <circle r="24" fill="#f26b5b" />
        <circle r="17" fill="#6b3f2a" />
        <path d="M-22-8q-18 4-4 18" stroke="#f26b5b" strokeWidth="7" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}
