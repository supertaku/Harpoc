/**
 * How the Harpoc ID hangs, swings and turns. The strap is seven links and the card one heavy stick below them.
 * Everything here runs on the drawing thread, away from React, so a busy app can't make the card stutter.
 */
type Point = { x: number; y: number; px: number; py: number; w: number };
export type Hang = {
  width: number; height: number;
  /** The size of the card's letters. Everything on it follows. */
  em: number;
  card: { width: number; height: number };
  /** From the clip down to the card, and from the card's top edge down to the top of its slot, where the ring pulls. */
  gap: number; rim: number;
  anchor: { x: number; y: number };
  /** The strap's length, from the clip to the card's weight, one link, and how far the strap reaches before it stretches. */
  arm: number; link: number; reach: number;
};
export type Swing = {
  points: Point[];
  /** Turning around the strap, and where that wants to go: half a turn for the back. */
  yaw: number; yawV: number; goal: number; pitch: number;
  /** A finger, and the spot on the card it holds. */
  held?: { x: number; y: number; along: number; side: number };
  shake: number; dizzy: boolean;
  spare: number; rested: number; awake: boolean;
};

const links = 7, h = 1 / 480, gravity = 2600, pull = 5200;
const mass = { strap: 0.6, clip: 5, card: 14 };
const heavy = mass.clip + mass.card + links * mass.strap * 0.5;
export const clipAt = links, weightAt = links + 1;

/** Sizes the card for a screen. `top` and `bottom` are what the phone keeps for itself. */
export function hangIn(width: number, height: number, top = 0, bottom = 0): Hang {
  const foot = bottom + 30, short = height < 520, head = top + (short ? 40 : 66);
  const em = Math.max(9.4, Math.min(20, (width * 0.74) / 18, (height - foot - head - 12) / 29.5));
  const card = { width: 18 * em, height: 27.4 * em };
  const rim = 0.72 * em + 6, gap = 2.75 * em - rim;
  const anchor = { x: width / 2, y: -46 };
  const reach = Math.max(head, (height - foot - gap - card.height) * 0.56) - anchor.y;
  return { width, height, em, card, gap, rim, anchor, arm: gap + card.height * 0.56, link: (reach - (heavy * gravity) / pull) / links, reach };
}

/** Hanging still. With a `drop` it falls in from above. */
export function hangUp({ anchor, reach, arm }: Hang, drop = 0): Swing {
  'worklet';
  const make = (x: number, y: number, m: number): Point => ({ x, y, px: x, py: y, w: m ? 1 / m : 0 });
  const points: Point[] = [];
  for (let i = 0; i <= links; i++)
    points.push(make(anchor.x, i ? anchor.y + (reach * i) / links - drop : anchor.y, i === 0 ? 0 : i === links ? mass.clip : mass.strap));
  points.push(make(anchor.x + (drop ? arm * 0.22 : 0), points[links]!.y + arm * (drop ? 0.975 : 1), mass.card));
  return { points, yaw: 0, yawV: 0, goal: 0, pitch: 0, shake: 0, dizzy: false, spare: 0, rested: 0, awake: true };
}

function solve(a: Point, b: Point, rest: number, soft: number, slack: boolean) {
  'worklet';
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
  if (slack && d < rest) return;
  const push = (d - rest) / (a.w + b.w + soft) / d;
  a.x += dx * push * a.w; a.y += dy * push * a.w;
  b.x -= dx * push * b.w; b.y -= dy * push * b.w;
}

function step(s: Swing, { anchor, arm, link, reach }: Hang) {
  'worklet';
  const { points, held } = s;
  const clip = points[links]!, end = points[links + 1]!;
  const fast = 1500 * h;
  for (let i = 1; i < points.length; i++) {
    const p = points[i]!;
    const drag = 1 - (i < links ? 3 : 0.75) * h;
    let vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag;
    const v = Math.hypot(vx, vy);
    if (i >= links && v > fast) { vx *= fast / v; vy *= fast / v; }
    p.px = p.x; p.py = p.y;
    p.x += vx; p.y += vy + gravity * h * h;
  }
  if (held) {
    const ux = (end.x - clip.x) / arm, uy = (end.y - clip.y) / arm;
    let tx = held.x, ty = held.y;
    const ox = ux * held.along + uy * held.side, oy = uy * held.along - ux * held.side;
    // The strap gives a little more the harder it is pulled, but never lets the card leave the screen.
    const wx = tx - ox - anchor.x, wy = ty - oy - anchor.y, far = Math.hypot(wx, wy);
    if (far > reach) {
      const k = (reach + 150 * (1 - Math.exp((reach - far) / 190))) / far;
      tx = anchor.x + wx * k + ox; ty = anchor.y + wy * k + oy;
    }
    const t = Math.max(0, Math.min(1.25, held.along / arm)), share = 0.3 / ((1 - t) ** 2 + t * t);
    const dx = (tx - clip.x - ox) * share, dy = (ty - clip.y - oy) * share;
    clip.x += dx * (1 - t); clip.y += dy * (1 - t); end.x += dx * t; end.y += dy * t;
  }
  const soft = 1 / (pull * links) / (h * h);
  for (let i = 0; i < links; i++) solve(points[i]!, points[i + 1]!, link, soft, true);
  solve(clip, end, arm, 0, false);
  // The ring rubs a little, so the card stops wobbling before the strap stops swinging.
  const ux = (end.x - clip.x) / arm, uy = (end.y - clip.y) / arm;
  const rub = ((end.x - end.px - clip.x + clip.px) * uy - (end.y - end.py - clip.y + clip.py) * ux) * 1.7 * h;
  end.px += rub * uy; end.py -= rub * ux;
  // A recoiling strap loses some of its spring.
  const rx = clip.x - anchor.x, ry = clip.y - anchor.y, r = Math.hypot(rx, ry) || 1;
  if (!held && r > link * links) {
    const out = (((clip.x - clip.px) * rx + (clip.y - clip.py) * ry) / r) * 9 * h;
    clip.px += (out * rx) / r; clip.py += (out * ry) / r;
    end.px += (out * rx) / r; end.py += (out * ry) / r;
  }
  const vx = (end.x - end.px) / h, vy = (end.y - end.py) / h;
  const aim = s.goal + Math.max(-0.6, Math.min(0.6, vx * 0.0006));
  s.yawV = Math.max(-21, Math.min(21, s.yawV + (-62 * (s.yaw - aim) - 5.6 * s.yawV) * h));
  s.yaw += s.yawV * h;
  s.pitch += (Math.max(-0.35, Math.min(0.35, -vy * 0.00025)) - s.pitch) * 9 * h;
  s.shake = Math.max(0, s.shake + (Math.abs(vx) + Math.abs(vy)) * h * 0.0014 - 0.6 * h);
  if (s.shake > 1.4) { s.shake = 0; s.dizzy = true; }
}

function settled({ held, yaw, yawV, goal, points }: Swing) {
  'worklet';
  if (held || Math.abs(yaw - goal) > 0.004 || Math.abs(yawV) > 0.02) return false;
  for (const p of points) if (Math.hypot(p.x - p.px, p.y - p.py) / h >= 1.6) return false;
  return true;
}

/** Moves on by some seconds. It falls asleep after half a second of stillness, so never at the top of a swing. */
export function advance(s: Swing, hang: Hang, seconds: number) {
  'worklet';
  if (!s.awake) return;
  const passed = Math.max(0, Math.min(seconds, 1 / 24));
  s.spare += passed;
  while (s.spare >= h) { step(s, hang); s.spare -= h; }
  // Whole turns are taken off, so many spins never have to unwind.
  while (s.yaw > Math.PI * 1.5 && s.goal > Math.PI) { s.yaw -= Math.PI * 2; s.goal -= Math.PI * 2; }
  while (s.yaw < -Math.PI * 1.5 && s.goal < -Math.PI) { s.yaw += Math.PI * 2; s.goal += Math.PI * 2; }
  s.rested = settled(s) ? s.rested + passed : 0;
  if (s.rested > 0.5) s.awake = false;
}

export function wake(s: Swing) {
  'worklet';
  s.awake = true;
  s.rested = 0;
}

/** Where a finger is on the card: down from the clip, and sideways from its middle. Nothing beside the card. */
export function touch({ points, yaw }: Swing, { arm, gap, card }: Hang, x: number, y: number) {
  'worklet';
  const clip = points[links]!, end = points[links + 1]!;
  const ux = (end.x - clip.x) / arm, uy = (end.y - clip.y) / arm, dx = x - clip.x, dy = y - clip.y;
  const along = dx * ux + dy * uy, side = dx * uy - dy * ux;
  // Never too thin to grab, not even while it shows its edge.
  const half = Math.max(24, (card.width / 2) * Math.abs(Math.cos(yaw)));
  return along < gap - 12 || along > gap + card.height + 8 || Math.abs(side) > half ? undefined : { x, y, along, side };
}

export function grab(s: Swing, hang: Hang, x: number, y: number) {
  'worklet';
  s.held = touch(s, hang, x, y);
  if (s.held) wake(s);
}

export function drag(s: Swing, x: number, y: number) {
  'worklet';
  if (!s.held) return;
  s.held.x = x;
  s.held.y = y;
}

/** Half a turn, away from the finger. `still` turns it over at once. */
export function turnOver(s: Swing, side: number, still: boolean) {
  'worklet';
  const way = side < 0 ? -1 : 1;
  s.goal += Math.PI * way;
  if (still) {
    s.goal = s.yaw = Math.cos(s.goal) < 0 ? Math.PI : 0;
    s.yawV = 0;
  } else s.points[links + 1]!.px -= 0.5 * way; // A light push, so the strap joins in.
  wake(s);
}

/** Lets go. A throw to the side spins it right round. */
export function letGo(s: Swing, speed: number) {
  'worklet';
  if (!s.held) return;
  s.held = undefined;
  if (Math.abs(speed) > 800) { s.goal += Math.sign(speed) * Math.PI * 2; s.shake += 0.7; }
  wake(s);
}
