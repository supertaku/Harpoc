// Native adaptations of puff, burst, slash, ring, lines, ticks, kira and focusLines from Sakuga VFX core.js, in Harpoc's colors.
// Justin Finkelman, MIT. https://github.com/finktheartist/sakuga-vfx • assets/pocket/Sakuga-LICENSE
import { Outline, type Pen } from './pen';

export const hues = { fill: '#FFFDF4', shade: '#F6D691', line: '#47332B', accent: '#FF8A6E', gold: '#FFD369', mint: '#94E7CA' };
const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const out = (t: number) => 1 - (1 - t) ** 3;
const inn = (t: number) => t ** 3;
const back = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
/** Always the same number for the same seed, so every drawing of one effect belongs together. */
const dice = (seed: number, a = 0, b = 1) => {
  const v = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return mix(a, b, v - Math.floor(v));
};
/** How far along something is at `t` seconds when it starts at `from` and takes `life`. Nothing before or after. */
export const during = (t: number, from: number, life: number) => (t < from || t >= from + life ? undefined : (t - from) / life);

const trace = (points: (readonly [number, number])[]) => {
  const line = new Outline();
  points.forEach(([x, y], i) => (i ? line.lineTo(x, y) : line.moveTo(x, y)));
  line.closePath();
  return line;
};
// Two flat colors and an ink line, like a cel.
function cel(g: Pen, line: Outline, width: number, fill: string, shade: string, off: number) {
  g.lineJoin = 'round';
  g.strokeStyle = hues.line;
  g.lineWidth = width * 2;
  g.stroke(line);
  g.save();
  g.clip(line);
  g.fillStyle = shade;
  g.fill(line);
  g.translate(-off * 0.7, -off);
  g.fillStyle = fill;
  g.fill(line);
  g.restore();
}

export function puff(g: Pen, x: number, y: number, k: number, { size = 13, seed = 1, dx = 0, dy = -16 } = {}) {
  const grow = back(clamp(k / 0.26)) * (1 - inn(clamp((k - 0.5) / 0.5)));
  if (grow < 0.05) return;
  const spread = 0.5 + out(k) * 0.9, cloud = new Outline();
  cloud.ellipse(x + dx * out(k), y + dy * out(k), size * grow, size * grow);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + dice(seed + i, 0, 0.6) + k * 0.7, far = dice(seed + i + 9, 0.35, 0.95) * size * spread, r = size * dice(seed + i + 20, 0.5, 0.95) * grow;
    cloud.ellipse(x + dx * out(k) + Math.cos(a) * far, y + dy * out(k) + Math.sin(a) * far, r, r);
  }
  cel(g, cloud, 1.4, hues.fill, hues.shade, size * 0.3);
}

export function burst(g: Pen, x: number, y: number, k: number, { r = 44, seed = 1, fill = hues.fill, shade = hues.gold } = {}) {
  const R = r * out(clamp(k / 0.3)), hollow = 1 + inn(clamp((k - 0.35) / 0.65)) * 1.3, near = R * 0.6 * Math.min(1.9, hollow);
  const spikes = Array.from({ length: 26 }, (_, i) => (i % 2 ? dice(seed + i, 0.34, 0.5) : dice(seed + i, 0.78, 1.12)));
  const star = (size: number, turn: number) => trace(spikes.map((m, i) => {
    const a = seed + turn + (i / spikes.length) * TAU, far = size * (i % 2 ? Math.min(0.98, m * hollow) : m);
    return [x + Math.cos(a) * far, y + Math.sin(a) * far];
  }));
  const gone = 1 - inn(clamp((k - 0.55) / 0.45));
  if (gone < 0.04) return;
  g.fillStyle = hues.accent;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + dice(seed + i + 40, 0, 0.5), far = R * dice(seed + i + 50, 1.25, 1.7), w = dice(seed + i + 60, 0.035, 0.06) * gone;
    if (far > near) g.fill(trace([[x + Math.cos(a - w) * near, y + Math.sin(a - w) * near], [x + Math.cos(a) * far, y + Math.sin(a) * far], [x + Math.cos(a + w) * near, y + Math.sin(a + w) * near]]));
  }
  // It opens from the middle, so what is behind it shows again before it is gone.
  g.save();
  if (k > 0.35) {
    const hole = new Outline();
    hole.ellipse(x, y, R * 2, R * 2);
    g.clip(hole);
  }
  g.lineJoin = 'round';
  g.strokeStyle = hues.line;
  g.lineWidth = 2.4 * gone;
  if (k < 0.5) {
    const big = star(R * 1.14, 0.19);
    g.stroke(big);
    g.fillStyle = shade;
    g.fill(big);
    cel(g, star(R * 0.84, 0), 0.8, fill, shade, 3);
  } else g.stroke(star(R * 1.2, 0.19));
  g.restore();
}

/** A crescent that sweeps round (x, y). Angles run clockwise from the right, as on every canvas. */
export function sweep(g: Pen, x: number, y: number, k: number, { r = 100, from = -Math.PI / 2, to = -Math.PI, thick = 18, fill = hues.gold } = {}) {
  const head = out(clamp(k / 0.5)), tail = inn(clamp((k - 0.2) / 0.8));
  if (head - tail < 0.02) return;
  const n = 26, crescent = (width: number) => {
    const at = (i: number, inside: number): [number, number] => {
      const q = i / n, a = mix(from, to, mix(tail, head, q)), far = r - inside * width * Math.sin(q * Math.PI) ** 0.7;
      return [x + Math.cos(a) * far, y + Math.sin(a) * far];
    };
    return trace([...Array.from({ length: n + 1 }, (_, i) => at(i, 0)), ...Array.from({ length: n + 1 }, (_, i) => at(n - i, 1))]);
  };
  const whole = crescent(thick);
  g.lineJoin = 'round';
  g.strokeStyle = hues.line;
  g.lineWidth = 3.4;
  g.stroke(whole);
  g.fillStyle = fill;
  g.fill(whole);
  g.fillStyle = hues.fill;
  g.fill(crescent(thick * 0.45));
}

/** Speed lines that shoot off in one direction. */
export function lines(g: Pen, x: number, y: number, k: number, { n = 4, angle = 0, long = 46, wide = 22, seed = 1, color = hues.fill } = {}) {
  const c = Math.cos(angle), s = Math.sin(angle);
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const wait = dice(seed + i, 0, 0.25), kk = clamp((k - wait) / (1 - wait));
    if (kk <= 0) continue;
    const off = mix(-wide, wide, (i + 0.5) / n) + dice(seed + i + 7, -3, 3), length = long * dice(seed + i + 14, 0.6, 1.2);
    const a = length * inn(kk) * 1.5, b = length * (0.2 + out(kk) * 1.3), w = dice(seed + i + 21, 1.2, 2.6) * (1 - inn(kk));
    const at = (far: number, side: number): [number, number] => [x + c * far - s * (off + side), y + s * far + c * (off + side)];
    g.fill(trace([at(a, 0), at(mix(a, b, 0.7), w), at(b, 0), at(mix(a, b, 0.7), -w)]));
  }
}

/** Little wedges that fly off where something lands. */
export function ticks(g: Pen, x: number, y: number, k: number, { n = 3, r = 16, long = 10, angle = 0, fan = 0.42, color = hues.accent } = {}) {
  const near = r + long * inn(clamp((k - 0.4) / 0.6)) * 1.25, far = r + long * out(clamp(k / 0.5)) * 1.25, w = 0.07 + 2.2 / (far + 8);
  if (far - near < 0.6) return;
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = angle + (i - (n - 1) / 2) * fan;
    g.fill(trace([[x + Math.cos(a) * near, y + Math.sin(a) * near], [x + Math.cos(a - w) * far, y + Math.sin(a - w) * far], [x + Math.cos(a + w) * far, y + Math.sin(a + w) * far]]));
  }
}

/** A gleam: a star with four points. */
export function kira(g: Pen, x: number, y: number, k: number, { r = 9, color = hues.gold } = {}) {
  const s = r * Math.sin(clamp(k) * Math.PI) ** 0.6, q = s * 0.16;
  if (s < 0.6) return;
  const star = new Outline();
  star.moveTo(0, -s);
  star.quadraticCurveTo(q, -q, s * 0.78, 0);
  star.quadraticCurveTo(q, q, 0, s);
  star.quadraticCurveTo(-q, q, -s * 0.78, 0);
  star.quadraticCurveTo(-q, -q, 0, -s);
  star.closePath();
  g.save();
  g.translate(x, y);
  g.rotate((k - 0.5) * 0.5);
  g.lineJoin = 'round';
  g.strokeStyle = hues.line;
  g.lineWidth = 3;
  g.stroke(star);
  g.fillStyle = color;
  g.fill(star);
  g.restore();
}

export function ring(g: Pen, x: number, y: number, k: number, { rx = 40, ry = 40, thick = 5, color = hues.fill } = {}) {
  const width = thick * (1 - inn(clamp((k - 0.25) / 0.75))), size = 0.28 + out(k);
  if (width < 0.4) return;
  g.beginPath();
  g.ellipse(x, y, rx * size, ry * size);
  g.strokeStyle = hues.line;
  g.lineWidth = width + 3;
  g.stroke();
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

/** The lines round a face in a comic when somebody shouts. They tremble, so `step` picks a fresh set. */
export function focusLines(g: Pen, x: number, y: number, k: number, { rx = 180, ry = 120, far = 520, n = 44, step = 0, color = hues.line } = {}) {
  const enter = out(clamp(k / 0.16)), exit = inn(clamp((k - 0.55) / 0.45));
  for (let i = 0; i < n; i++) {
    const seed = i + step * 50, a = (i / n) * TAU + dice(seed, -0.05, 0.05);
    const c = Math.cos(a), s = Math.sin(a), edge = Math.hypot(rx * c, ry * s) * dice(seed + 100, 0.94, 1.3);
    const near = mix(far * 0.85, edge, enter) + (far - edge) * exit, w = dice(seed + 200, 0.008, 0.028) * (1 - exit * 0.7);
    if (far - near < 4) continue;
    g.fillStyle = dice(seed + 300) < 0.12 ? hues.accent : color;
    g.fill(trace([[x + c * near, y + s * near], [x + Math.cos(a - w) * far, y + Math.sin(a - w) * far], [x + Math.cos(a + w) * far, y + Math.sin(a + w) * far]]));
  }
}
