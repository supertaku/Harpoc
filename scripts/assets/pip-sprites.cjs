const fs = require('node:fs');
const { PNG } = require('pngjs');
const kit = require('canvaskit-wasm/bin/canvaskit.js');
// Launcher icons from Pip's portrait (scripts/assets/pip-stills.py). His town sprite comes from pip-town.py.
// Android's themed icons use one colour: Pip's silhouette with open glasses, beak and hat band.
function oneColour(CK) {
  const side = 838, surface = CK.MakeSurface(side, side), c = surface.getCanvas();
  c.clear(CK.TRANSPARENT);
  c.translate(side / 2, side / 2); c.scale(8.4, 8.4); c.translate(-32, -29);
  const paint = new CK.Paint(); paint.setAntiAlias(true); paint.setColor(CK.WHITE);
  const draw = (d, cut, line = 0) => {
    const path = CK.Path.MakeFromSVGString(d);
    paint.setBlendMode(cut ? CK.BlendMode.Clear : CK.BlendMode.SrcOver);
    paint.setStyle(line ? CK.PaintStyle.Stroke : CK.PaintStyle.Fill);
    paint.setStrokeWidth(line); paint.setStrokeCap(CK.StrokeCap.Round); paint.setStrokeJoin(CK.StrokeJoin.Round);
    c.drawPath(path, paint); path.delete();
  };
  const ring = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
  draw('M10 34Q5 21 4.5 12Q14 13 21 18H43Q50 13 59.5 12Q59 21 54 34Q52 53 32 53Q12 53 10 34Z');
  draw('M7 20.5Q32 10 57 20.5Q57 25 47 24Q32 18.5 17 24Q7 25 7 20.5Z', true, 4);
  draw('M7 20.5Q32 10 57 20.5Q57 25 47 24Q32 18.5 17 24Q7 25 7 20.5Z');
  draw('M18 17Q17 4 25.5 3.5Q32 6.5 38.5 3.5Q47 4 46 17Q32 12 18 17Z');
  draw('M18.5 12Q32 7.8 45.5 12', true, 1.8);
  for (const x of [21.5, 42.5]) { draw(ring(x, 34, 7.4), true); draw(ring(x + (x < 32 ? 1 : -1), 34.4, 4)); draw(ring(x + (x < 32 ? 0 : -2), 32.4, 1.3), true); }
  draw('M28.8 34H35.2', true, 1.8);
  draw('M28 40Q32 36.4 36 40Q35 45 32 47Q29 45 28 40Z', true);
  surface.flush();
  const pixels = c.readPixels(0, 0, { width: side, height: side, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB });
  const icon = new PNG({ width: side, height: side });
  icon.data.set(pixels);
  surface.delete();
  fs.writeFileSync('assets/pocket/pip-mono.png', PNG.sync.write(icon));
}

async function launcherIcons() {
  const { generateImageAsync } = require('@expo/image-utils');
  const { source } = await generateImageAsync({ projectRoot: process.cwd() }, {
    src: 'assets/pocket/pip-logo.png', width: 504, height: 504,
    resizeMode: 'contain', backgroundColor: 'transparent',
  });
  const portrait = PNG.sync.read(source);
  // Keep the same visible portrait in a legacy circle and the 66dp center of a 108dp adaptive icon.
  for (const [name, side] of [['pip-legacy', 512], ['pip-icon', 838]]) {
    const logo = new PNG({ width: side, height: side });
    const inset = (side - portrait.width) / 2;
    PNG.bitblt(portrait, logo, 0, 0, portrait.width, portrait.height, inset, inset);
    fs.writeFileSync('assets/pocket/' + name + '.png', PNG.sync.write(logo));
  }

}

(async () => {
  const CK = await kit();
  oneColour(CK);
  await launcherIcons();
})().catch((error) => { console.error(error); process.exitCode = 1; });
