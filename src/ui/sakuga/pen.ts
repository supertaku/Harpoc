import { ClipOp, PaintStyle, Skia, StrokeCap, StrokeJoin, createPicture, type SkCanvas, type SkPath, type SkPicture } from '@shopify/react-native-skia';

const degrees = 180 / Math.PI;
const round = (x: number, y: number, rx: number, ry: number) => Skia.XYWHRect(x - rx, y - ry, rx * 2, ry * 2);

/** An outline, drawn with the same words a browser's canvas uses. */
export class Outline {
  private line = Skia.PathBuilder.Make();
  moveTo(x: number, y: number) { this.line.moveTo(x, y); }
  lineTo(x: number, y: number) { this.line.lineTo(x, y); }
  quadraticCurveTo(a: number, b: number, x: number, y: number) { this.line.quadTo(a, b, x, y); }
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { this.line.cubicTo(a, b, c, d, x, y); }
  /** Goes on from the last point, along part of a circle. */
  arc(x: number, y: number, r: number, from: number, to: number) {
    // Always clockwise, as in a browser.
    this.line.arcToOval(round(x, y, r, r), from * degrees, ((to - from) * degrees + 360) % 360, false);
  }
  ellipse(x: number, y: number, rx: number, ry: number) { this.line.addOval(round(x, y, rx, ry)); }
  roundRect(x: number, y: number, width: number, height: number, r: number) {
    this.line.addRRect(Skia.RRectXY(Skia.XYWHRect(x, y, width, height), r, r));
  }
  addPath(other: Outline) { this.line.addPath(other.path()); }
  closePath() { this.line.close(); }
  path(): SkPath { return this.line.build(); }
}

const mixed = new Map<string, Float32Array>();
function color(name: string) {
  const known = mixed.get(name) ?? Skia.Color(name);
  mixed.set(name, known);
  return known;
}
const caps = { round: StrokeCap.Round, butt: StrokeCap.Butt };
const joins = { round: StrokeJoin.Round, miter: StrokeJoin.Miter };
const plain = { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt' as keyof typeof caps, lineJoin: 'miter' as keyof typeof joins, miterLimit: 10 };

/** The part of a browser's canvas that Sakuga VFX draws with, on Skia. Its drawings can be used here as they are. */
export class Pen {
  fillStyle = plain.fillStyle;
  strokeStyle = plain.strokeStyle;
  lineWidth = plain.lineWidth;
  lineCap = plain.lineCap;
  lineJoin = plain.lineJoin;
  miterLimit = plain.miterLimit;
  private kept: (typeof plain)[] = [];
  private current = new Outline();
  private paint = Skia.Paint();
  constructor(private canvas: SkCanvas) { this.paint.setAntiAlias(true); }

  save() {
    const { fillStyle, strokeStyle, lineWidth, lineCap, lineJoin, miterLimit } = this;
    this.kept.push({ fillStyle, strokeStyle, lineWidth, lineCap, lineJoin, miterLimit });
    this.canvas.save();
  }
  restore() {
    Object.assign(this, this.kept.pop());
    this.canvas.restore();
  }
  translate(x: number, y: number) { this.canvas.translate(x, y); }
  rotate(angle: number) { this.canvas.rotate(angle * degrees, 0, 0); }
  scale(x: number, y = x) { this.canvas.scale(x, y); }
  clip(shape: Outline) { this.canvas.clipPath(shape.path(), ClipOp.Intersect, true); }

  beginPath() { this.current = new Outline(); }
  moveTo(x: number, y: number) { this.current.moveTo(x, y); }
  lineTo(x: number, y: number) { this.current.lineTo(x, y); }
  quadraticCurveTo(a: number, b: number, x: number, y: number) { this.current.quadraticCurveTo(a, b, x, y); }
  ellipse(x: number, y: number, rx: number, ry: number) { this.current.ellipse(x, y, rx, ry); }
  closePath() { this.current.closePath(); }

  fill(shape = this.current) {
    this.paint.setStyle(PaintStyle.Fill);
    this.paint.setColor(color(this.fillStyle));
    this.canvas.drawPath(shape.path(), this.paint);
  }
  fillRect(x: number, y: number, width: number, height: number) {
    this.paint.setStyle(PaintStyle.Fill);
    this.paint.setColor(color(this.fillStyle));
    this.canvas.drawRect(Skia.XYWHRect(x, y, width, height), this.paint);
  }
  stroke(shape = this.current) {
    this.paint.setStyle(PaintStyle.Stroke);
    this.paint.setColor(color(this.strokeStyle));
    this.paint.setStrokeWidth(this.lineWidth);
    this.paint.setStrokeCap(caps[this.lineCap]);
    this.paint.setStrokeJoin(joins[this.lineJoin]);
    this.paint.setStrokeMiter(this.miterLimit);
    this.canvas.drawPath(shape.path(), this.paint);
  }
}

export const sketch = (width: number, height: number, draw: (pen: Pen) => void): SkPicture =>
  createPicture((canvas) => draw(new Pen(canvas)), Skia.XYWHRect(0, 0, width, height));
