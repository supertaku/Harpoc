import {
  ClipOp, FillType, FilterMode, MipmapMode, PaintStyle, Skia, StrokeCap, StrokeJoin, TextAlign, TileMode, createPicture, rect, rrect,
  type SkCanvas, type SkImage, type SkPath, type SkPicture, type SkRect, type SkTypefaceFontProvider,
} from '@shopify/react-native-skia';
import { clipAt, weightAt, type Hang, type Swing } from './cardSwing';
import type { Period } from './daylight';

const ink = '#47332B', metal = '#DDE3E6';
const cream = { card: '#FFF9E8', on: ink, rule: '#E3D3B0', rear: '#FFD369', onRear: ink, strap: '#FFD369', under: '#D9A53C', page: '#2F7275' };
/** The card dresses for the time of day, like the sky over the town. */
export const looks = {
  morning: { ...cream, sky: '#FFEFC2', far: '#CDE9D6', near: '#9FD3C4' },
  afternoon: { ...cream, sky: '#AEE4F5', far: '#8FD3E6', near: '#6FBFD4' },
  sunset: { card: '#FFC49F', on: ink, rule: '#E8986F', sky: '#FFEBB5', far: '#FFD08A', near: '#F0A35E', rear: '#A8481F', onRear: '#FFF3DC', strap: '#C65A2B', under: '#8A3816', page: '#2F7275' },
  evening: { card: '#344373', on: '#FFF8D8', rule: '#5A6AA0', sky: '#1E2A54', far: '#2B3A6C', near: '#46589A', rear: '#94E7CA', onRear: '#23443B', strap: '#94E7CA', under: '#5FB497', page: '#17474B' },
} satisfies Record<Period, unknown>;
type Look = (typeof looks)[Period];

/** Only what the card says. No login ever comes near it. */
export type CardWords = { name?: string; safe: string; since: string; counts: { count: number; label: string }[] };
export type CardFilms = { idle: SkImage; dizzy?: SkImage | null };
export type CardArt = {
  look: Look;
  /** The front below and above Pip, and the back. */
  under: SkPicture; over: SkPicture; back: SkPicture;
  /** The whole card, and what is inside its border. Both have the slot in them. */
  body: SkPath; inner: SkPath; keyhole: SkPath;
  photo: SkRect; seal: { x: number; y: number; r: number };
};
// The same strips as PipActor, five drawings a row.
export const films = { idle: { frames: 28, zoom: 1 }, dizzy: { frames: 32, zoom: 1.096 } };
const columns = 5;

const fill = (color: string) => {
  'worklet';
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  return paint;
};
const line = (color: string, width: number, cap?: StrokeCap) => {
  'worklet';
  const paint = fill(color);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(width);
  // Not as a default above: the drawing thread doesn't get names used only there.
  paint.setStrokeCap(cap ?? StrokeCap.Butt);
  paint.setStrokeJoin(StrokeJoin.Round);
  return paint;
};
const round = (x: number, y: number, width: number, height: number, r: number) => {
  'worklet';
  return rrect(rect(x, y, width, height), r, r);
};

/** Two rows of little houses, with some of their windows lit. */
function houses(canvas: SkCanvas, { x, y, width, height }: SkRect, { far, near }: Look) {
  const across = 158, tall = 56, unit = Math.max(width / across, (height * 0.62) / tall);
  const box = (color: string, left: number, top: number, w: number, h: number) => {
    const paint = fill(color);
    paint.setAntiAlias(false);
    canvas.drawRect(rect(left, top, w, h), paint);
  };
  const house = (color: string, left: number, wide: number, up: number) => {
    box(color, left, 60 - up, wide, up);
    // A stepped roof with small eaves.
    for (let s = 0, w = wide + 6; w > 3; s++, w -= 6) box(color, left - 3 + s * 3, 57 - up - s * 3, w, 3);
  };
  canvas.save();
  canvas.translate(x + (width - across * unit) / 2, y + height - 60 * unit);
  canvas.scale(unit, unit);
  const plots = [[13, 30], [19, 24], [11, 30], [16, 27]] as const;
  plots.forEach((_, i) => house(far, i * 42 + 21, 24, [25, 30, 23, 28][i]!));
  plots.forEach(([up, wide], i) => {
    house(near, i * 42, wide, up);
    box(near, i * 42 + wide - 9, 47 - up, 4, 10);
    if (i !== 1) box('#FFD369', i * 42 + 5, 63 - up, 5, 5);
    if (i % 2 === 0) box('#FFD369', i * 42 + wide - 10, 63 - up, 5, 5);
  });
  canvas.restore();
}

/** Draws both sides once. They are only turned and moved after that. */
export function drawCard(fonts: SkTypefaceFontProvider, logo: SkImage, { em, card: { width, height } }: Hang, look: Look, words: CardWords): CardArt {
  const write = (text: string, family: 'Pixel' | 'Round', size: number, color: string, { wide = width, lines = 1, tight = 1.2, align = TextAlign.Left } = {}) => {
    const letters = { color: Skia.Color(color), fontFamilies: [family], fontSize: size, heightMultiplier: tight };
    const text_ = Skia.ParagraphBuilder.Make({ textAlign: align, maxLines: lines, ellipsis: '…', textStyle: letters }, fonts).pushStyle(letters).addText(text).pop().build();
    text_.layout(wide);
    return text_;
  };
  const inside = 3 + 1.05 * em, room = width - inside * 2;
  // The slot is a real hole, so the ring and whatever is behind the card show through it. `rim` is how far to stay off the edges.
  const cut = (rim: number) => Skia.PathBuilder.Make().addRRect(round(rim, rim, width - rim * 2, height - rim * 2, 1.4 * em - rim))
    .addRRect(round(width / 2 - 2 * em + 3 - rim, 0.72 * em + 6 - rim, 4 * em - 6 + rim * 2, 1.2 * em - 6 + rim * 2, 0.6 * em - 3 + rim)).setFillType(FillType.EvenOdd).build();
  const body = cut(0), inner = cut(3);
  const base = (canvas: SkCanvas, color: string) => {
    canvas.drawPath(body, fill(ink));
    canvas.drawPath(inner, fill(color));
  };

  // From the bottom up, and Pip's photo gets whatever is left.
  const small = Math.max(13, 0.8 * em);
  const counts = words.counts.map(({ count, label }) => [write(String(count), 'Round', 1.6 * em, look.on, { tight: 1.1 }), write(label, 'Round', small, look.on)] as const);
  const wides = counts.map((pair) => Math.max(...pair.map((text) => text.getLongestLine())));
  const countsTop = height - 3 - 0.8 * em - Math.max(...counts.map(([count, label]) => count.getHeight() + label.getHeight()));
  const rule = countsTop - 0.35 * em - 1.25;
  const safe = write(words.safe, 'Round', Math.max(13, 0.92 * em), look.on, { wide: room, tight: 1.3 });
  const safeTop = rule - 1.25 - 0.5 * em - safe.getHeight();
  const name = words.name ? write(words.name, 'Round', Math.max(1.2, Math.min(1.75, 21 / words.name.length)) * em, look.on, { wide: room, lines: 2, tight: 1.12 }) : undefined;
  const nameTop = safeTop - (name?.getHeight() ?? 0);
  const top = 3 + 2.5 * em, photoTop = top + 2.4 * em;
  const photo = rect(inside, photoTop, room, nameTop - 0.42 * em - photoTop);
  const title = write('Harpoc ID', 'Pixel', 1.5 * em, look.on, { tight: 1 });
  const whole = rect(0, 0, width, height);

  const under = createPicture((canvas) => {
    base(canvas, look.card);
    title.paint(canvas, inside, top + em - title.getHeight() / 2);
    canvas.save();
    canvas.clipRRect(rrect(photo, 0.9 * em, 0.9 * em), ClipOp.Intersect, true);
    canvas.drawRect(photo, fill(look.sky));
    houses(canvas, photo, look);
    canvas.restore();
  }, whole);
  const over = createPicture((canvas) => {
    canvas.drawRRect(round(photo.x + 1.25, photo.y + 1.25, photo.width - 2.5, photo.height - 2.5, 0.9 * em - 1.25), line(ink, 2.5));
    name?.paint(canvas, inside, nameTop);
    safe.paint(canvas, inside, safeTop);
    canvas.drawLine(inside, rule, width - inside, rule, line(look.rule, 2.5));
    const between = (room - wides.reduce((sum, wide) => sum + wide, 0)) / Math.max(1, counts.length - 1);
    let left = inside;
    counts.forEach(([count, label], i) => {
      count.paint(canvas, left, countsTop);
      label.paint(canvas, left, countsTop + count.getHeight());
      left += wides[i]! + between;
    });
  }, whole);
  const back = createPicture((canvas) => {
    base(canvas, look.rear);
    const found = write('If found,\nreturn to Pip', 'Pixel', 1.55 * em, look.onRear, { lines: 2, tight: 1.12, align: TextAlign.Center });
    const since = write(words.since, 'Round', Math.max(13, 0.95 * em), look.onRear, { wide: room, lines: 2, tight: 1.3, align: TextAlign.Center });
    const side = 12 * em;
    let y = 3 + 1 * em + (height - 6 - 1 * em - side - 0.85 * em - found.getHeight() - since.getHeight()) / 2;
    canvas.drawImageRectOptions(logo, rect(0, 0, logo.width(), logo.height()), rect((width - side) / 2, y, side, side), FilterMode.Linear, MipmapMode.Linear);
    found.paint(canvas, 0, y += side + 0.4 * em);
    since.paint(canvas, inside, y + found.getHeight() + 0.45 * em);
  }, whole);
  const keyhole = Skia.Path.MakeFromSVGString('M8 0a6 6 0 0 1 3.4 11L14 21H2l2.6-10A6 6 0 0 1 8 0z')!;
  return { look, under, over, back, body, inner, keyhole, photo, seal: { x: width - inside - em, y: top + em, r: em } };
}

const degrees = 180 / Math.PI;
/** Everything on screen for one moment, from the strap at the top to the light on the card. */
export function paintCard(canvas: SkCanvas, s: Swing, hang: Hang, { look, under, over, back, body, inner, keyhole, photo, seal }: CardArt, { idle, dizzy }: CardFilms, film: { dizzy: boolean; frame: number }) {
  'worklet';
  const { em, gap, rim, card: { width: cw, height: ch }, arm } = hang;
  const clip = s.points[clipAt]!, end = s.points[weightAt]!, { yaw, pitch } = s;
  const ux = (end.x - clip.x) / arm, uy = (end.y - clip.y) / arm, lean = Math.atan2(-ux, uy), turn = Math.cos(yaw), edge = Math.sin(yaw);
  const half = em * 0.86;

  // Its shadow on the page.
  const shadow = fill('#0B2A2D');
  shadow.setAlphaf(0.28);
  canvas.save();
  canvas.translate(clip.x + em * 0.9, clip.y + em * 1.1);
  canvas.rotate(lean * degrees, 0, 0);
  canvas.translate(0, gap);
  canvas.scale(Math.max(0.02, Math.abs(turn)), 1);
  canvas.drawRRect(round(-cw / 2, 0, cw, ch, 1.4 * em), shadow);
  canvas.restore();

  // The strap: a smooth curve through its points, twisting more towards the card.
  const curve: { x: number; y: number; turn: number; wide: number }[] = [];
  for (let i = 0; i < clipAt; i++) {
    const a = s.points[Math.max(0, i - 1)]!, b = s.points[i]!, c = s.points[i + 1]!, d = s.points[Math.min(clipAt, i + 2)]!;
    for (let j = 0; j < 7; j++) {
      const t = j / 7, t2 = t * t, t3 = t2 * t;
      const mix = (p: number, q: number, r: number, o: number) => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - o) * t2 + (3 * q - p - 3 * r + o) * t3);
      curve.push({ x: mix(a.x, b.x, c.x, d.x), y: mix(a.y, b.y, c.y, d.y), turn: 0, wide: 0 });
    }
  }
  curve.push({ x: clip.x, y: clip.y, turn: 0, wide: 0 });
  const left: { x: number; y: number }[] = [], right: { x: number; y: number }[] = [], last = curve.length - 1;
  for (let i = 0; i <= last; i++) {
    const p = curve[i]!, a = curve[Math.max(0, i - 1)]!, b = curve[Math.min(last, i + 1)]!, d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    p.wide = Math.cos((yaw * i) / last);
    p.turn = Math.atan2(a.x - b.x, b.y - a.y);
    const w = Math.max(1, Math.abs(p.wide) * half), nx = ((b.y - a.y) / d) * w, ny = ((a.x - b.x) / d) * w;
    left.push({ x: p.x - nx, y: p.y - ny });
    right.push({ x: p.x + nx, y: p.y + ny });
  }
  const border = line(ink, 6);
  for (const side of [left, right]) canvas.drawPath(Skia.PathBuilder.Make().addPoly(side, false).build(), border);
  for (let from = 0; from < last;) {
    // One piece for each stretch that shows the same side.
    const front = curve[from + 1]!.wide >= 0;
    let to = from + 1;
    while (to < last && curve[to + 1]!.wide >= 0 === front) to++;
    const piece = Skia.PathBuilder.Make().addPoly([...left.slice(from, to + 1), ...right.slice(from, to + 1).reverse()], true).build();
    canvas.drawPath(piece, fill(front ? look.strap : look.under));
    canvas.drawPath(piece, line(front ? look.strap : look.under, 0.8));
    from = to;
  }
  // Small keyholes run down the strap and turn with it.
  const stamp = fill(ink);
  stamp.setAlphaf(0.75);
  for (let i = 1, gone = 0, next = em * 1.2; i <= last; i++) {
    const p = curve[i]!;
    gone += Math.hypot(p.x - curve[i - 1]!.x, p.y - curve[i - 1]!.y);
    if (gone < next) continue;
    next += em * 2.3;
    if (Math.abs(p.wide) < 0.3) continue;
    canvas.save();
    canvas.translate(p.x, p.y);
    canvas.rotate(p.turn * degrees, 0, 0);
    canvas.scale(Math.abs(p.wide) * em * 0.041, em * 0.041);
    canvas.translate(-8, -6);
    canvas.drawPath(keyhole, stamp);
    canvas.restore();
  }

  // The ring goes through a small eye under the clip and through the slot in the card. It is seen a little from the side,
  // so one half passes in front of the card and the other half behind it.
  const thin = Math.max(0.2, Math.abs(turn));
  const tilt = lean + Math.max(-0.5, Math.min(0.5, (curve[last - 1]!.turn - lean) / 2)), sin = Math.sin(tilt), cos = Math.cos(tilt);
  const top = { x: clip.x - sin * em, y: clip.y + cos * em }, deep = gap + rim + em * 0.15;
  const low = { x: clip.x + ux * deep, y: clip.y + uy * deep };
  const tall = Math.hypot(low.x - top.x, low.y - top.y) / 2, across = tall * 0.98 * Math.cos(0.86 - yaw), near = turn >= 0 ? 1 : -1;
  const ring = (front: boolean) => {
    const way = (front ? near : -near) * across, more = front ? 0 : 0.2, points: { x: number; y: number }[] = [];
    for (let i = 0; i <= 26; i++) {
      const t = -Math.PI / 2 - more + ((Math.PI + more * 2) * i) / 26;
      points.push({ x: Math.cos(t) * way, y: Math.sin(t) * tall });
    }
    const arc = Skia.PathBuilder.Make().addPoly(points, false).build(), cap = front ? StrokeCap.Round : StrokeCap.Butt;
    canvas.save();
    canvas.translate((top.x + low.x) / 2, (top.y + low.y) / 2);
    canvas.rotate(Math.atan2(top.x - low.x, low.y - top.y) * degrees, 0, 0);
    canvas.drawPath(arc, line(ink, em * 0.5, cap));
    canvas.drawPath(arc, line(front ? metal : '#93A2A9', em * 0.5 - 4.4, cap));
    canvas.restore();
  };
  ring(false);

  // The card turns around the edge of its slot, so the ring never slides off it.
  canvas.save();
  canvas.translate(clip.x, clip.y);
  canvas.rotate(lean * degrees, 0, 0);
  canvas.translate(0, gap + rim);
  const sp = Math.sin(pitch), cp = Math.cos(pitch), away = 1000, mid = cw / 2;
  // Turned around the slot and seen from close by. `z` is the layer of the card, two in front and two behind.
  const layer = (z: number) => [
    turn, 0, z * edge - mid * turn,
    edge * sp, cp, -mid * edge * sp - rim * cp - z * turn * sp,
    (edge * cp) / away, -sp / away, 1 - (mid * edge * cp - rim * sp + z * turn * cp) / away,
  ];
  const showsBack = turn < 0;
  if (Math.abs(edge) > 0.01 || Math.abs(pitch) > 0.01) {
    const side = fill(ink);
    for (let z = -2; z <= 2; z++) {
      canvas.save();
      canvas.concat(layer(z));
      canvas.drawPath(body, side);
      canvas.restore();
    }
    // Edge-on there is nothing else to see.
    if (Math.abs(turn) < 0.05) {
      canvas.drawRect(rect(-2, 1.2 * em, 4, ch - rim - 2 * em), side);
    }
  }
  canvas.concat(layer(showsBack ? -2 : 2));
  if (showsBack) {
    canvas.translate(cw, 0);
    canvas.scale(-1, 1);
  }
  const light = edge * 60 + lean * 70;
  if (showsBack) canvas.drawPicture(back);
  else {
    canvas.drawPicture(under);
    const act = film.dizzy && dizzy ? 'dizzy' : 'idle', strip = act === 'dizzy' ? dizzy! : idle;
    const { frames, zoom } = films[act], frame = film.frame % frames;
    const cell = strip.width() / columns, side = 11.2 * em * zoom;
    canvas.save();
    canvas.clipRRect(rrect(photo, 0.9 * em, 0.9 * em), ClipOp.Intersect, true);
    canvas.drawImageRectOptions(strip, rect((frame % columns) * cell + 0.5, Math.floor(frame / columns) * cell + 0.5, cell - 1, cell - 1),
      rect(photo.x + (photo.width - side) / 2, photo.y + photo.height + 0.35 * em - side, side, side), FilterMode.Linear, MipmapMode.None);
    canvas.restore();
    canvas.drawPicture(over);
    // The seal shines differently from every side.
    const shine = Skia.Paint(), span = 4.23 * em, start = seal.x + 3.2 * em - (0.5 + light * 0.008) * 6.4 * em;
    shine.setAntiAlias(true);
    shine.setShader(Skia.Shader.MakeLinearGradient({ x: start - span * 0.906, y: seal.y - span * 0.423 }, { x: start + span * 0.906, y: seal.y + span * 0.423 },
      ['#94E7CA', '#FFF3B8', '#FFB3A0', '#CFE6FF', '#94E7CA', '#FFF3B8'].map((color) => Skia.Color(color)), null, TileMode.Clamp));
    canvas.drawCircle(seal.x, seal.y, seal.r - 1.25, shine);
    canvas.drawCircle(seal.x, seal.y, seal.r - 1.25, line(ink, 2.5));
    canvas.save();
    canvas.translate(seal.x - 0.4 * em, seal.y - 0.525 * em);
    canvas.scale(em * 0.05, em * 0.05);
    canvas.drawPath(keyhole, fill(ink));
    canvas.restore();
  }
  // Two stripes of light slide over it.
  const gleam = fill('#FFFFFF');
  gleam.setAlphaf(0.2);
  canvas.clipPath(inner, ClipOp.Intersect, true);
  const slope = 0.268 * (ch / 2), middle = mid + ((light - 32) / 100) * 2.2 * cw;
  for (const [from, to] of [[-0.166, 0], [0.056, 0.097]] as const) {
    const a = middle + from * cw, b = middle + to * cw;
    canvas.drawPath(Skia.PathBuilder.Make().addPoly([{ x: a + slope, y: 0 }, { x: b + slope, y: 0 }, { x: b - slope, y: ch }, { x: a - slope, y: ch }], true).build(), gleam);
  }
  canvas.restore();

  // The eye, the front half of the ring, and the clip that holds the strap with one rivet.
  canvas.save();
  canvas.translate(clip.x - sin * em * 0.86, clip.y + cos * em * 0.86);
  canvas.rotate(tilt * degrees, 0, 0);
  canvas.scale(Math.max(0.45, thin), 1);
  canvas.drawCircle(0, 0, em * 0.4, line(ink, em * 0.42));
  canvas.drawCircle(0, 0, em * 0.4, line(metal, Math.max(1.4, em * 0.42 - 4)));
  canvas.restore();
  ring(true);
  canvas.save();
  canvas.translate(clip.x, clip.y);
  canvas.rotate(tilt * degrees, 0, 0);
  canvas.scale(thin, 1);
  const wide = half * 2 + 9, high = em * 1.45, up = -high * 0.66, crimp = round(-wide / 2, up, wide, high, 5);
  canvas.drawRRect(crimp, fill(metal));
  canvas.save();
  canvas.clipRRect(crimp, ClipOp.Intersect, true);
  canvas.drawRect(rect(-wide / 2, up + high * 0.72, wide, high * 0.28), fill('#AAB6BC'));
  canvas.drawRect(rect(-wide / 2 + 4, up + 5, wide - 8, 3), fill('#FFFFFF'));
  canvas.restore();
  canvas.drawRRect(crimp, line(ink, 3));
  canvas.drawCircle(0, up + high * 0.48, em * 0.17, fill('#7F8D94'));
  canvas.drawCircle(0, up + high * 0.48, em * 0.17, line(ink, 1.8));
  canvas.restore();
}
