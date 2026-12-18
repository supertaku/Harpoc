// Original four-frame, right-facing corgi walk cycle for the Pocket streets.
const { PNG } = require('pngjs');
const fs = require('node:fs');
const colors = { k: '512e29', o: 'e98a3a', h: 'ffbe61', w: 'fff1d1', p: 'e9696c', b: '228e87', s: 'a95435' };
const sheet = new PNG({ width: 128, height: 32 });
for (let frame = 0; frame < 4; frame++) {
  const stride = [-2, 0, 2, 0][frame];
  const bob = frame % 2;
  function block(x, y, w, h, key) {
    const value = parseInt(colors[key], 16);
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        const p = (j * sheet.width + i + frame * 32) * 4;
        sheet.data[p] = value >> 16;
        sheet.data[p + 1] = (value >> 8) & 255;
        sheet.data[p + 2] = value & 255;
        sheet.data[p + 3] = 255;
      }
    }
  }
  function patch(x, y, rows) {
    rows.forEach((row, dy) => [...row].forEach((c, dx) => {
      if (c !== '.') block(x + dx, y + dy, 1, 1, c);
    }));
  }
  patch(1, 13 + stride, ['.kkk...', 'kwwwk..', 'kwwook.', '.kooook', '..kkoook', '...kkook']);
  for (const [x, step] of [[10, -1], [20, 1], [7, 1], [17, -1]]) {
    const foot = x + stride * step;
    block(foot, 22, 5, 6 - bob, 'k');
    block(foot + 1, 23, 3, 3, x % 2 ? 'o' : 's');
    block(foot + 1, 26 - bob, 3, 1, 'w');
  }
  patch(5, 15 + bob, [
    '...kkkkkkkkkkkkk...', '..khhhhhhhhhhoookk.', '.khoooooooooooooowk',
    'khoooooooooooooowwk', 'koooooooooooooowwwk', 'kooooooooooooowwwwk',
    'ksooooooooowwwwwwwk', '.kssooowwwwwwwwwwk.', '..kkkkkkkkkkkkkkk..',
  ]);
  block(17, 15 + bob, 3, 7, 'b');
  block(19, 21 + bob, 2, 2, 'h');
  patch(15, 6 + bob, [
    '.kk......kk.....', '.khk....khk.....', '.kphk..khpk.....', '.kpohkkhook.....',
    '.khoooooohok....', 'khoooooowwook...', 'koooooowwwook...', 'kooooookwwook...',
    'ksoooookwwwwkkk.', '.kooooowwwwwwkk.', '.kwwwwwwwwwwwwk.', '..kwwwwwwwwkkk..',
    '...kkkkkkkkpk...', '..........kk....',
  ]);
}
fs.writeFileSync('assets/pocket/puppy.png', PNG.sync.write(sheet));
