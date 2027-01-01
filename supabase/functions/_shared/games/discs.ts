// Sliding, colliding discs, shared by Football, Carrom and Pool. The server
// runs it to decide a shot and the browser runs it again to animate the same
// shot, so it uses only + - * / and sqrt, which give identical results.
import { isInt } from './kit.ts';

/** Where a disc is, or null once it has left the table. */
export type Spot = [number, number] | null;

export interface Table {
  width: number;
  height: number;
  /** Radius and mass of each disc, by index. A mass of 0 never moves. */
  radius: number[];
  mass: number[];
  /** Constant slowing, units per second per second. */
  friction: number;
  /** Extra slowing in proportion to speed. */
  drag: number;
  /** Speed of a full-power shot. */
  power: number;
  pockets?: { x: number; y: number; r: number }[];
  /** Goals in the top and bottom walls, which only `disc` may enter. */
  goal?: { from: number; to: number; disc: number };
}

/** A shot: which disc, and a direction whose length (up to 1000) is the power. */
export interface Shot {
  from: Spot[];
  disc: number;
  dx: number;
  dy: number;
}

export interface Outcome {
  spots: Spot[];
  /** Discs pocketed, in order. */
  potted: number[];
  /** The first disc the struck one touched. */
  firstHit: number | null;
  /** The end the ball scored in. */
  goal: 'top' | 'bottom' | null;
}

const STEP = 1 / 240;
const MAX_STEPS = 240 * 15;
const WALL = 0.82;
const BOUNCE = 0.94;
export const MIN_PULL = 40;

/** Reads the direction of a shot, or null if it is missing or too weak. */
export function parseAim(a: Record<string, unknown>): { dx: number; dy: number } | null {
  if (!isInt(a.dx, -1000, 1000) || !isInt(a.dy, -1000, 1000)) return null;
  return a.dx * a.dx + a.dy * a.dy >= MIN_PULL * MIN_PULL ? { dx: a.dx, dy: a.dy } : null;
}

export function simulate(table: Table, shot: Shot, onFrame?: (spots: Spot[]) => void): Outcome {
  const { radius, mass, width, height } = table;
  const discs = shot.from.map((spot, i) => ({ i, x: spot?.[0] ?? 0, y: spot?.[1] ?? 0, vx: 0, vy: 0, on: spot !== null }));
  const length = Math.sqrt(shot.dx * shot.dx + shot.dy * shot.dy);
  const speed = (Math.min(length, 1000) / 1000) * table.power;
  const struck = discs[shot.disc]!;
  struck.vx = (shot.dx / length) * speed;
  struck.vy = (shot.dy / length) * speed;

  const potted: number[] = [];
  let firstHit: number | null = null;
  let goal: Outcome['goal'] = null;
  const spots = (): Spot[] => discs.map((d) => (d.on ? [d.x, d.y] : null));

  for (let step = 0; step < MAX_STEPS && !goal; step += 1) {
    let moving = false;
    for (const d of discs) {
      const v = Math.sqrt(d.vx * d.vx + d.vy * d.vy);
      if (!d.on || v === 0) continue;
      d.x += d.vx * STEP;
      d.y += d.vy * STEP;
      const slower = Math.max(0, v - (table.friction + table.drag * v) * STEP);
      d.vx *= slower / v;
      d.vy *= slower / v;
      moving ||= slower > 0;
    }

    for (let a = 0; a < discs.length; a += 1) {
      const p = discs[a]!;
      if (!p.on) continue;
      for (let b = a + 1; b < discs.length; b += 1) {
        const q = discs[b]!;
        if (!q.on) continue;
        const ox = q.x - p.x;
        const oy = q.y - p.y;
        const reach = radius[a]! + radius[b]!;
        const square = ox * ox + oy * oy;
        if (square >= reach * reach || square === 0) continue;
        const pw = mass[a] ? 1 / mass[a]! : 0;
        const qw = mass[b] ? 1 / mass[b]! : 0;
        if (pw + qw === 0) continue;
        if (firstHit === null && (a === shot.disc || b === shot.disc)) firstHit = a === shot.disc ? b : a;
        const apart = Math.sqrt(square);
        const nx = ox / apart;
        const ny = oy / apart;
        // Push them out of each other, the lighter one further.
        const push = (reach - apart) / (pw + qw);
        p.x -= nx * push * pw;
        p.y -= ny * push * pw;
        q.x += nx * push * qw;
        q.y += ny * push * qw;
        const closing = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (closing >= 0) continue;
        const impulse = (-(1 + BOUNCE) * closing) / (pw + qw);
        p.vx -= nx * impulse * pw;
        p.vy -= ny * impulse * pw;
        q.vx += nx * impulse * qw;
        q.vy += ny * impulse * qw;
        moving = true;
      }
    }

    for (const d of discs) {
      if (!d.on || !mass[d.i]) continue;
      const r = radius[d.i]!;
      if (table.pockets?.some((k) => (d.x - k.x) * (d.x - k.x) + (d.y - k.y) * (d.y - k.y) < k.r * k.r)) {
        d.on = false;
        d.vx = 0;
        d.vy = 0;
        potted.push(d.i);
        continue;
      }
      if (d.x < r) [d.x, d.vx] = [r, Math.abs(d.vx) * WALL];
      if (d.x > width - r) [d.x, d.vx] = [width - r, -Math.abs(d.vx) * WALL];
      const mouth = table.goal && table.goal.disc === d.i && d.x > table.goal.from && d.x < table.goal.to;
      if (mouth) {
        if (d.y < -r) goal = 'top';
        if (d.y > height + r) goal = 'bottom';
      } else {
        if (d.y < r) [d.y, d.vy] = [r, Math.abs(d.vy) * WALL];
        if (d.y > height - r) [d.y, d.vy] = [height - r, -Math.abs(d.vy) * WALL];
      }
    }

    if (onFrame && step % 4 === 3) onFrame(spots());
    if (!moving) break;
  }

  const round = (n: number) => Math.round(n * 100) / 100;
  const rest: Spot[] = discs.map((d) => (d.on ? [round(d.x), round(d.y)] : null));
  onFrame?.(rest);
  return { spots: rest, potted, firstHit, goal };
}

/** The nearest clear place to (x, y) for a disc, searching outwards in rows. */
export function freeSpot(table: Table, spots: Spot[], disc: number, x: number, y: number): [number, number] {
  const r = table.radius[disc]!;
  const clear = (px: number, py: number) =>
    px >= r && px <= table.width - r && py >= r && py <= table.height - r &&
    spots.every((s, i) => i === disc || !s || (s[0] - px) ** 2 + (s[1] - py) ** 2 >= (r + table.radius[i]!) ** 2);
  for (let ring = 0; ring < 40; ring += 1) {
    for (let row = -ring; row <= ring; row += 1) {
      for (let col = -ring; col <= ring; col += 1) {
        if (Math.max(Math.abs(row), Math.abs(col)) !== ring) continue;
        const px = x + col * r;
        const py = y + row * r;
        if (clear(px, py)) return [px, py];
      }
    }
  }
  return [x, y];
}
