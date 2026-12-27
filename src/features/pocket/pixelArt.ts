import { AlphaType, ColorType, Skia, type SkImage } from '@shopify/react-native-skia';

type Rgb = readonly [number, number, number];
export const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export const mix = (a: Rgb, b: Rgb, part: number): Rgb =>
  [0, 1, 2].map((i) => Math.round(a[i]! + (b[i]! - a[i]!) * part)) as unknown as Rgb;

/** The colour of one pixel, or nothing where the picture is clear. A fourth number says how solid it is, up to 255. */
export type Pixel = (x: number, y: number, frame: number) => Rgb | readonly [number, number, number, number] | undefined;
/** Paints a small picture pixel by pixel, its frames side by side, like the sheets of the art pack. */
export function paint(width: number, height: number, frames: number, pixel: Pixel): Uint8Array {
  const bytes = new Uint8Array(width * frames * height * 4);
  for (let f = 0; f < frames; f++) for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const colour = pixel(x, y, f);
    if (!colour) continue;
    const at = (y * width * frames + f * width + x) * 4;
    bytes.set(colour, at);
    if (colour.length === 3) bytes[at + 3] = 255;
  }
  return bytes;
}
export function picture(width: number, height: number, bytes: Uint8Array): SkImage | null {
  return Skia.Image.MakeImage({ width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul }, Skia.Data.fromBytes(bytes), width * 4);
}

const dark = rgb('#3E3452'), light = rgb('#F1F4FA'), metal = rgb('#C3CCDD'), shade = rgb('#8F9BB6');
export const portal = { width: 32, height: 44, turns: 8 } as const;
/** The clear part of the arch, where the place behind it shows. */
export const portalView = { x: 6, y: 6, width: 20, height: 33 } as const;
/**
 * An arch with a slow swirl around its edge, in the colour of the place it leads to. The middle is clear, so the place
 * itself can be seen through it. The first eight pictures are the swirl, and the ninth has its shutter down, for a
 * place without a free character.
 */
export function portalPixels(tint: string): Pixel {
  const base = rgb(tint), deep = mix(mix(base, rgb('#3A2F78'), 0.62), base, 0.1), mid = mix(base, rgb('#6A5BC4'), 0.38), glow = mix(base, rgb('#FFFFFF'), 0.72);
  const middle = 15.5;
  // How far outside the opening a pixel is: below zero is inside.
  const off = (x: number, y: number, r: number) => (y < 16 ? Math.hypot(x - middle, y - 16) - r : Math.abs(x - middle) - r);
  return (x, y, frame) => {
    if (y >= 39) {
      // Two steps up to it.
      const wide = y >= 42 ? 16 : 14.5, edge = Math.abs(x - middle);
      if (edge > wide) return;
      return edge > wide - 1 || y === 43 ? dark : y === 39 || y === 42 ? light : y === 41 ? shade : metal;
    }
    const out = off(x, y, 14.6);
    if (out > 0) return;
    if (out > -1.05) return dark;
    const inner = off(x, y, 9.6);
    if (inner > 0) {
      // Small lamps in the frame, in the colour of the place.
      const lamp = (y === 21 || y === 22 || y === 31 || y === 32) && (Math.abs(x - middle) > 11 && Math.abs(x - middle) < 13);
      if (lamp || (y >= 3 && y <= 4 && Math.abs(x - middle) < 2)) return frame === portal.turns ? shade : glow;
      return inner < 1 ? dark : x < middle - 3 || y < 5 ? light : inner > 3 ? shade : metal;
    }
    // Still just clear enough to tell which place it is.
    if (frame === portal.turns) return y % 4 === 0 ? shade : [...(y % 4 === 3 ? rgb('#737F9B') : rgb('#A4AFC6')), 176] as const;
    const dx = (x - middle) / 9.6, dy = (y - 21) / 16.5, r = Math.hypot(dx, dy);
    const turn = (((Math.atan2(dy, dx) / Math.PI + r * 1.7 - frame / portal.turns) % 1) + 1) % 1;
    if ((x * 7 + y * 13 + frame * 5) % 61 === 0 && r > 0.4) return light;
    const solid = Math.min(1, (r - 0.6) / 0.3);
    if (solid <= 0) return;
    return [...(turn < 0.2 ? glow : turn < 0.45 ? base : turn < 0.74 ? mid : deep), Math.round(255 * solid)] as const;
  };
}

export const doorway = { width: 24, height: 44, sill: 41 } as const;
// E, X, I and T, each three pixels wide, with one pixel between them.
const exit = [[0, '111100110100111'], [4, '101101010101101'], [8, '111010010010111'], [12, '111010010010010']] as const;
/** The frame of the way out: posts, a green EXIT sign, a mat, and daylight behind the door. */
export const doorwayPixels: Pixel = (x, y) => {
  const green = rgb('#2F9E6B'), white = rgb('#F4FFF8');
  if (y < 10) {
    if (x < 1 || x > 22 || ((x === 1 || x === 22) && (y === 0 || y === 9))) return;
    if (x === 1 || x === 22 || y === 0 || y === 9) return dark;
    for (const [from, bits] of exit) {
      const i = x - 4 - from, j = y - 2;
      if (i >= 0 && i < 3 && j >= 0 && j < 5 && bits[j * 3 + i] === '1') return white;
    }
    return y === 8 ? rgb('#237C53') : green;
  }
  if (y >= doorway.sill) return x < 2 || x > 21 ? undefined : y === 43 ? rgb('#2B5E46') : (x + y) % 3 ? rgb('#5BB58A') : rgb('#4AA279');
  if (x < 1 || x > 22) return;
  if (x === 1 || x === 22 || y === 10) return dark;
  if (x < 4 || x > 19 || y < 13) return x === 3 || x === 20 || y === 12 ? dark : x === 2 ? light : metal;
  // Outside it is a bright day.
  return y < 24 ? rgb('#BDEBFF') : y < 32 ? rgb('#E4F8FF') : y < 35 ? rgb('#FFF6CF') : rgb('#A9DE93');
};
