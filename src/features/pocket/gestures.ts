// Body language. Distances are in body heights, so it reads the same at any zoom.
type Frames = { ms: number; loop?: boolean; at: number[]; x?: number[]; y?: number[]; turn?: number[]; wide?: number[]; tall?: number[] };

export const gestures = {
  hop: { ms: 340, at: [0, 0.2, 0.55, 0.85, 1], y: [0, 0, -0.26, 0, 0], wide: [1, 1.12, 0.94, 1.1, 1], tall: [1, 0.86, 1.08, 0.9, 1] },
  hops: { ms: 330, loop: true, at: [0, 0.15, 0.55, 0.9, 1], y: [0, 0, -0.2, 0, 0], tall: [1, 0.9, 1.06, 0.92, 1] },
  startle: { ms: 460, at: [0, 0.12, 0.42, 0.75, 1], y: [0, -0.05, -0.5, 0, 0], wide: [1, 0.86, 0.94, 1.14, 1], tall: [1, 1.18, 1.08, 0.84, 1] },
  bounce: { ms: 860, loop: true, at: [0, 0.1, 0.5, 0.9, 1], y: [0, -0.1, -0.95, -0.1, 0], wide: [1.1, 0.95, 1, 0.95, 1.1], tall: [0.84, 1.08, 1, 1.08, 0.84] },
  sway: { ms: 900, loop: true, at: [0, 0.25, 0.75, 1], x: [0, -0.06, 0.06, 0], turn: [0, -7, 7, 0] },
  giggle: { ms: 260, loop: true, at: [0, 0.5, 1], y: [0, -0.05, 0], wide: [1, 1.05, 1], tall: [1, 0.94, 1] },
  shiver: { ms: 130, loop: true, at: [0, 0.25, 0.75, 1], x: [0, -0.03, 0.03, 0] },
  sneeze: { ms: 620, at: [0, 0.35, 0.5, 0.7, 1], y: [0, -0.08, 0.02, 0, 0], tall: [1, 1.12, 0.76, 0.9, 1], wide: [1, 0.94, 1.16, 1.06, 1] },
  stretch: { ms: 1200, at: [0, 0.4, 0.7, 1], tall: [1, 1.13, 1.13, 1], wide: [1, 0.93, 0.93, 1] },
  nod: { ms: 1700, loop: true, at: [0, 0.6, 0.72, 0.8, 1], tall: [1, 0.9, 0.88, 1.03, 1], turn: [0, 5, 7, -1, 0] },
  flop: { ms: 900, at: [0, 0.35, 0.5, 0.65, 1], turn: [0, 82, 74, 82, 82], y: [0, 0.04, 0, 0.04, 0.04] },
  left: { ms: 340, at: [0, 0.5, 1], x: [0, -0.3, -0.34], y: [0, -0.1, 0] },
  right: { ms: 340, at: [0, 0.5, 1], x: [0, 0.3, 0.34], y: [0, -0.1, 0] },
  wobble: { ms: 420, loop: true, at: [0, 0.25, 0.75, 1], turn: [0, -6, 6, 0] },
  gallop: { ms: 580, loop: true, at: [0, 0.5, 1], turn: [-7, 7, -7], y: [0, -0.05, 0] },
  munch: { ms: 420, loop: true, at: [0, 0.5, 1], tall: [1, 0.965, 1] },
  dig: { ms: 520, loop: true, at: [0, 0.45, 1], turn: [0, 9, 0], y: [0, 0.03, 0] },
  shrink: { ms: 420, at: [0, 1], tall: [1, 0.82], wide: [1, 0.95] },
} satisfies Record<string, Frames>;

export type Gesture = keyof typeof gestures;
export const gestureOf = (name: Gesture): Frames => gestures[name];
