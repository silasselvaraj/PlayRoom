import type { ReactNode } from 'react';

/** Original flat-style avatar faces, drawn on a 64x64 grid. */
interface AvatarArt {
  label: string;
  background: string;
  art: ReactNode;
}

const INK = '#1d2244';
const eyes = (y = 33, gap = 9) => (
  <>
    <circle cx={32 - gap} cy={y} r="2.8" fill={INK} />
    <circle cx={32 + gap} cy={y} r="2.8" fill={INK} />
  </>
);
const smile = (y = 42) => (
  <path d={`M27 ${y}q5 5 10 0`} stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
);

export const AVATARS: Record<string, AvatarArt> = {
  fox: {
    label: 'Fox',
    background: '#ffc94a',
    art: (
      <>
        <path d="M12 12l14 10h12l14-10-3 26-17 18-17-18z" fill="#e8743b" />
        <path d="M15 37l17 19 17-19-11 3-6 8-6-8z" fill="#fff6e6" />
        {eyes(32)}
        <circle cx="32" cy="50" r="3.5" fill={INK} />
      </>
    ),
  },
  frog: {
    label: 'Frog',
    background: '#6c56c9',
    art: (
      <>
        <circle cx="20" cy="22" r="10" fill="#7fd8b4" />
        <circle cx="44" cy="22" r="10" fill="#7fd8b4" />
        <ellipse cx="32" cy="39" rx="23" ry="17" fill="#7fd8b4" />
        {eyes(22, 12)}
        <path d="M20 41q12 10 24 0" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  cat: {
    label: 'Cat',
    background: '#f26b5b',
    art: (
      <>
        <path d="M13 13l13 9h12l13-9v27a19 17 0 01-38 0z" fill="#4d5272" />
        <circle cx="23" cy="33" r="5" fill="#ffc94a" />
        <circle cx="41" cy="33" r="5" fill="#ffc94a" />
        {eyes(33)}
        <path d="M29 42h6l-3 3z" fill="#f7a8a0" />
        <path d="M14 43l12 2M14 49l12-1M50 43l-12 2M50 49l-12-1" stroke="#fff6e6" strokeWidth="1.5" />
      </>
    ),
  },
  owl: {
    label: 'Owl',
    background: '#2f6fd0',
    art: (
      <>
        <path d="M13 14l11 6h16l11-6v27a19 17 0 01-38 0z" fill="#9a6b47" />
        <circle cx="23" cy="31" r="9" fill="#fff6e6" />
        <circle cx="41" cy="31" r="9" fill="#fff6e6" />
        {eyes(31)}
        <path d="M27 39h10l-5 8z" fill="#ffc94a" />
      </>
    ),
  },
  panda: {
    label: 'Panda',
    background: '#7fd8b4',
    art: (
      <>
        <circle cx="16" cy="18" r="8" fill={INK} />
        <circle cx="48" cy="18" r="8" fill={INK} />
        <circle cx="32" cy="36" r="21" fill="#fffdf8" />
        <ellipse cx="23" cy="33" rx="6" ry="7.5" fill={INK} />
        <ellipse cx="41" cy="33" rx="6" ry="7.5" fill={INK} />
        <circle cx="24" cy="32" r="2" fill="#fff" />
        <circle cx="40" cy="32" r="2" fill="#fff" />
        {smile(45)}
      </>
    ),
  },
  octopus: {
    label: 'Octopus',
    background: '#ffd9d3',
    art: (
      <>
        <path d="M13 32a19 19 0 0138 0v18q-4 7-8 0-4 9-8 1-3 8-6 0-4 8-8-1-4 7-8 0z" fill="#6c56c9" />
        <circle cx="23" cy="31" r="5" fill="#fff" />
        <circle cx="41" cy="31" r="5" fill="#fff" />
        {eyes(32)}
        {smile(40)}
      </>
    ),
  },
  robot: {
    label: 'Robot',
    background: '#1d2244',
    art: (
      <>
        <path d="M32 9v9" stroke="#ffc94a" strokeWidth="3" />
        <circle cx="32" cy="9" r="4" fill="#f26b5b" />
        <rect x="13" y="18" width="38" height="33" rx="9" fill="#c9d4ea" />
        <rect x="18" y="26" width="28" height="13" rx="6.5" fill={INK} />
        <circle cx="26" cy="32.5" r="3" fill="#7fd8b4" />
        <circle cx="38" cy="32.5" r="3" fill="#7fd8b4" />
        <path d="M25 45h14" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  ghost: {
    label: 'Ghost',
    background: '#4d5272',
    art: (
      <>
        <path d="M14 56V30a18 18 0 0136 0v26l-6-5-6 5-6-5-6 5-6-5z" fill="#fffdf8" />
        {eyes(31, 7)}
        <ellipse cx="32" cy="41" rx="4" ry="5" fill={INK} />
      </>
    ),
  },
  astronaut: {
    label: 'Astronaut',
    background: '#b9a9f0',
    art: (
      <>
        <circle cx="32" cy="34" r="22" fill="#fffdf8" />
        <rect x="17" y="23" width="30" height="23" rx="11" fill="#2f6fd0" />
        <path d="M22 29q4-4 10-3" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="12" cy="34" r="4" fill="#f26b5b" />
        <circle cx="52" cy="34" r="4" fill="#f26b5b" />
      </>
    ),
  },
  dragon: {
    label: 'Dragon',
    background: '#fff0c2',
    art: (
      <>
        <path d="M17 24l-5-16 14 10M47 24l5-16-14 10" fill="#ffc94a" />
        <path d="M14 34a18 18 0 0136 0v8a18 14 0 01-36 0z" fill="#2e9e74" />
        <ellipse cx="32" cy="46" rx="13" ry="9" fill="#7fd8b4" />
        {eyes(31)}
        <circle cx="27" cy="44" r="2" fill={INK} />
        <circle cx="37" cy="44" r="2" fill={INK} />
      </>
    ),
  },
  bear: {
    label: 'Bear',
    background: '#a8d5ff',
    art: (
      <>
        <circle cx="16" cy="19" r="9" fill="#9a6b47" />
        <circle cx="48" cy="19" r="9" fill="#9a6b47" />
        <circle cx="32" cy="36" r="21" fill="#9a6b47" />
        <ellipse cx="32" cy="44" rx="11" ry="9" fill="#f3ead8" />
        {eyes(31)}
        <ellipse cx="32" cy="40" rx="4" ry="3" fill={INK} />
        {smile(45)}
      </>
    ),
  },
  knight: {
    label: 'Knight',
    background: '#8c2f45',
    art: (
      <>
        <path d="M31 14q4-12 17-9-9 2-9 11z" fill="#ffc94a" />
        <path d="M14 31a18 18 0 0136 0v25H14z" fill="#c9d4ea" />
        <rect x="19" y="29" width="26" height="8" rx="3" fill={INK} />
        <path d="M32 37v19" stroke={INK} strokeWidth="2.5" />
        <path d="M23 45v5M41 45v5" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
};

export const AVATAR_IDS = Object.keys(AVATARS);

export function Avatar({ id, size = 48, title }: { id: string; size?: number; title?: string }) {
  const avatar = AVATARS[id] ?? AVATARS.fox!;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ borderRadius: '28%', flex: 'none', display: 'block' }}
    >
      <rect width="64" height="64" fill={avatar.background} />
      {avatar.art}
    </svg>
  );
}
