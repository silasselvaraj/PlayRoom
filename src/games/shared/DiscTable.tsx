// The table for the flicking games: drag a piece back and let go. After each
// shot the same simulation the server ran is played out on screen.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { simulate, type Shot, type Spot, type Table } from '../../../supabase/functions/_shared/games/discs.ts';
import styles from './DiscTable.module.css';

/** Drag distance, in table units, that gives full power. */
const FULL_PULL = 140;

export interface Look {
  fill: string;
  stroke: string;
  text?: string;
  name: string;
}

interface Props {
  table: Table;
  /** Where the discs rest, with any disc being placed already moved. */
  spots: Spot[];
  replay: Shot | null;
  /** Goes up by one with each shot. */
  shots: number;
  look: (disc: number) => Look | null;
  /** Discs that may be shot now. */
  movable: number[];
  onShoot: (disc: number, dx: number, dy: number) => void;
  /** Turns the table so that the second player's side is nearest. */
  flip?: boolean;
  /** Extra room around the playing area for rails and goals. */
  pad: number;
  label: string;
  /** Takes taps on the table in place of shots, while a ball is being placed. */
  onPlace?: ((x: number, y: number) => void) | null;
  children: ReactNode;
}

function useReplay(table: Table, replay: Shot | null, shots: number) {
  const [frame, setFrame] = useState<Spot[] | null>(null);
  // A shot already on the table when the board opens is not shown again.
  const seen = useRef(shots);
  useLayoutEffect(() => {
    if (shots === seen.current) return;
    seen.current = shots;
    if (!replay) return;
    const frames: Spot[][] = [];
    simulate(table, replay, (spots) => frames.push(spots));
    const start = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const i = Math.max(0, Math.floor((now - start) * 0.06));
      setFrame(i < frames.length ? frames[i]! : null);
      if (i < frames.length) id = requestAnimationFrame(tick);
    };
    tick(start);
    return () => {
      cancelAnimationFrame(id);
      setFrame(null);
    };
  }, [shots]);
  return frame;
}

export function DiscTable({ table, spots, replay, shots, look, movable, onShoot, flip, pad, label, onPlace, children }: Props) {
  const { width, height } = table;
  const frame = useReplay(table, replay, shots);
  const shown = frame ?? spots;
  const able = frame ? [] : movable;
  const [aim, setAim] = useState<{ disc: number; x: number; y: number } | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [angle, setAngle] = useState(0);
  const [power, setPower] = useState(60);

  // Bring the whole table on screen, since dragging on it does not scroll.
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    svg.current?.parentElement?.scrollIntoView?.({ block: 'start' });
  }, []);

  const disc = chosen !== null && able.includes(chosen) ? chosen : (able[0] ?? null);

  const point = (e: PointerEvent<SVGSVGElement>) => {
    // The screen matrix allows for the margins left when the table is shrunk to fit.
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
    return flip ? { x: width - x, y: height - y } : { x, y };
  };

  // Pulling back aims the opposite way.
  const pull = aim && shown[aim.disc] ? { x: shown[aim.disc]![0] - aim.x, y: shown[aim.disc]![1] - aim.y } : null;
  const length = pull ? Math.hypot(pull.x, pull.y) : 0;
  const strength = Math.min(length / FULL_PULL, 1);

  const fire = (id: number, ux: number, uy: number, force: number) => {
    const dx = Math.round(ux * force * 1000);
    const dy = Math.round(uy * force * 1000);
    if (Math.hypot(dx, dy) >= 60) onShoot(id, dx, dy);
  };

  return (
    <>
      <svg
        ref={svg}
        className={styles.table}
        viewBox={`${-pad} ${-pad} ${width + pad * 2} ${height + pad * 2}`}
        role="group"
        aria-label={label}
        onPointerDown={(e) => {
          const at = point(e);
          if (onPlace) return onPlace(at.x, at.y);
          // The nearest piece within a finger's width.
          const near = able
            .map((id) => ({ id, far: Math.hypot(shown[id]![0] - at.x, shown[id]![1] - at.y) }))
            .sort((a, b) => a.far - b.far)[0];
          if (!near || near.far > table.radius[near.id]! + 30) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setChosen(near.id);
          setAim({ disc: near.id, ...at });
        }}
        onPointerMove={(e) => aim && setAim({ disc: aim.disc, ...point(e) })}
        onPointerUp={() => {
          if (aim && pull && able.includes(aim.disc) && length > 12) fire(aim.disc, pull.x / length, pull.y / length, strength);
          setAim(null);
        }}
        onPointerCancel={() => setAim(null)}
      >
        <g transform={flip ? `rotate(180 ${width / 2} ${height / 2})` : undefined}>
          {children}
          {shown.map((spot, i) => {
            const style = spot && look(i);
            if (!style) return null;
            const r = table.radius[i]!;
            const ready = able.includes(i);
            return (
              <g key={i} transform={`translate(${spot[0]} ${spot[1]})`}>
                {ready && <circle r={r + 6} className={`${styles.ring} ${i === disc ? styles.picked : ''}`} />}
                <circle r={r} fill={style.fill} stroke={style.stroke} strokeWidth="4" aria-label={style.name} />
                {style.text && (
                  <text textAnchor="middle" dominantBaseline="central" className={styles.number} fontSize={r}>
                    {style.text}
                  </text>
                )}
              </g>
            );
          })}
          {aim && pull && length > 12 && shown[aim.disc] && (
            <line
              className={styles.aim}
              x1={shown[aim.disc]![0]}
              y1={shown[aim.disc]![1]}
              x2={shown[aim.disc]![0] + (pull.x / length) * (50 + strength * 190)}
              y2={shown[aim.disc]![1] + (pull.y / length) * (50 + strength * 190)}
              strokeWidth={5 + strength * 6}
            />
          )}
        </g>
      </svg>
      <details className={styles.sliders}>
        <summary>Aim with sliders instead</summary>
        {able.length > 1 && (
          <label>
            Piece
            <select value={disc ?? ''} onChange={(e) => setChosen(Number(e.target.value))}>
              {able.map((id) => (
                <option key={id} value={id}>{look(id)?.name}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Direction {angle}°
          <input type="range" min={0} max={359} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
        </label>
        <label>
          Power {power}%
          <input type="range" min={10} max={100} value={power} onChange={(e) => setPower(Number(e.target.value))} />
        </label>
        <button
          type="button"
          disabled={disc === null}
          onClick={() => {
            // 0° is straight up the screen.
            const turn = ((angle + (flip ? 180 : 0)) * Math.PI) / 180;
            fire(disc!, Math.sin(turn), -Math.cos(turn), power / 100);
          }}
        >
          Shoot
        </button>
      </details>
    </>
  );
}
