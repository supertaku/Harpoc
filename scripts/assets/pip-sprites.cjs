// Pip is the only custom actor. 32px cells, face / blink / talk / four right-facing strides.
// Regenerate with node scripts/assets/pip-sprites.cjs.
const fs = require('node:fs');
const { PNG } = require('pngjs');
const palette = {
  x: '493142',
  s: '835047',
  m: 'AF6847',
  a: 'DB9157',
  l: 'F5B973',
  p: 'FF8B76',
  w: 'FFE5AD',
  n: '332539',
  g: '45804D',
  v: 'A4D75C',
  o: 'EB6526',
  y: 'FFA526',
  h: 'FFDC68',
};
const fruit = ['      xxx', '    xxvgx', '  xxxgxx', ' xyhhyyox', ' xyhyyyox', ' xyyyooox', '  xxxxxxx'];
const front = [
  '   xxx          xxx',
  '  xllax xxxxxx xllax',
  '  xmsxllaaaaaalxsmx',
  '  xmalalaaaaaaaamx',
  '  xlaaaaaaaaaaaaamx',
  ' xlaaaaaaaaaaaaaaamx',
  ' xaaaanaaaaaaanaaaax',
  ' xaaaanaassaaanaaaax',
  ' xaappassssssaappaax',
  ' xaaaassnssnssaaaamx',
  ' xmaaasxxxxxxsaaammx',
  '  xmaasssxxsssaammx',
  '  xmaamssssssmaammx',
  '   xmaaaallaaaammx',
  '   xamaalwllaaamax',
  '  xamxmalwwlamxmamx',
  '  xamxsalwwlasxmamx',
  '  xmmxssllllssxmmmx',
  '   xmmmaaaaaammmmx',
  '    xssmmmmmmsssx',
  '    xssxxxxxxsssx',
  '     xx      xxx',
];
const side = [
  '            xxx',
  '          xxalaxx',
  '         xlamssmaxxx',
  '        xlaaaaaaaaaax',
  '       xlaaaaaaaaaaamx',
  '      xlaaaaaaanaaaamxx',
  '    xxlaaaaaaaanaasssssx',
  '  xxlaaaaaaaaappassssnsx',
  ' xlaaaaaaaaaaaaaassxxxx',
  ' xlaaaaaaaaaaaaaasssssx',
  'xlaaaaaaaaaaaaaammmssx',
  'xaaaaaaaaaaaaaammmxxx',
  'xmaaaaaaaaaaaaammmx',
  'xmaaammaaaaaaammmx',
  ' xmaammaaaaaammmmx',
  ' xmmmmmmmmmmmmmmx',
  '  xxssssssssssxx',
];
function sprite(index) {
  const png = new PNG({ width: 32, height: 32 });
  png.data.fill(0);
  function paint(rows, left, top) {
    rows.forEach((row, y) =>
      [...row].forEach((p, x) => {
        if (!palette[p]) return;
        png.data.writeUInt32BE(parseInt(palette[p] + 'FF', 16), 4 * ((top + y) * 32 + x + left));
      }),
    );
  }
  if (index < 3) {
    paint(front, 6, 9);
    if (index === 1) paint(['aaaa     aaaa', ' xxx     xxx'], 10, 15);
    if (index === 2) paint(['nnwnn', ' nnn '], 14, 19);
    paint(fruit, 11, 3);
  } else {
    const beat = index - 3;
    const bob = beat % 2;
    for (const [x, step] of [
      [5, 1],
      [8, -1],
      [15, -1],
      [18, 1],
    ]) {
      const stride = [-2, 0, 2, 0][beat] * step;
      const lift = (beat === 1 && step === 1) || (beat === 3 && step === -1);
      paint(['xxxx', 'xmsx', 'xmsx', 'xsssx', ' xxxx'], x + stride, 26 - (lift ? 2 : 0));
    }
    paint(side, 4, 11 + bob);
    paint(fruit, 16, 5 + bob);
  }
  return png;
}
const sheet = new PNG({ width: 32 * 7, height: 32 });
for (let i = 0; i < 7; i++) PNG.bitblt(sprite(i), sheet, 0, 0, 32, 32, i * 32, 0);
fs.writeFileSync('assets/pocket/pip.png', PNG.sync.write(sheet));
const logo = new PNG({ width: 1024, height: 1024 });
const face = sprite(0);
for (let y = 0; y < 1024; y++)
  for (let x = 0; x < 1024; x++) {
    const u = Math.floor((x - 160) / 22),
      v = Math.floor((y - 130) / 22);
    const color = u >= 0 && v >= 0 && u < 32 && v < 32 ? face.data.readUInt32BE((v * 32 + u) * 4) : 0;
    logo.data.writeUInt32BE(color, 4 * (y * 1024 + x));
  }
fs.writeFileSync('assets/pocket/pip-icon.png', PNG.sync.write(logo));
