# Turns the Blender drawings into film strips: one bold ink line round the figure, then a grid of frames.
# python scripts/assets/pip-sheets.py FRAMES_DIR   (frames come from pip-model.py, clip mode, 640 px)
import glob, os, shutil, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

LOOPS = ('idle', 'talk', 'guard', 'find', 'mobile', 'think', 'doze', 'peek', 'hum', 'chat', 'juggle', 'packed', 'yawn')
SMALL = ('hum', 'chat')
COLS = 5
NATIVE = ('peek', 'talk', 'guard', 'find', 'think', 'key', 'letter', 'cheer', 'oops', 'giggle', 'hum', 'chat', 'write', 'angry')  # Kotlin's PipAct
ONLY = ('peek', 'write')  # seen on Android's own screens and nowhere else
RES = 'modules/harpoc-feedback/android/src/main/res/drawable-nodpi'


def ink(m, k=.0068):
    r = m.width * k
    a = np.asarray(m.getchannel('A')) / 255
    edge = np.zeros((m.height, m.width, 4), np.uint8)
    edge[..., :3] = (48, 20, 14)
    edge[..., 3] = np.clip(r + .5 - distance_transform_edt(a < .5), 0, 1) * 255
    out = Image.fromarray(edge, 'RGBA')
    out.alpha_composite(m)
    return out


def shrink(m, s):  # premultiplied, so the edges keep their colour
    a = np.asarray(m).astype(np.float32); a[..., :3] *= a[..., 3:] / 255
    p = [np.asarray(Image.fromarray(a[..., i]).resize((s, s), Image.LANCZOS)) for i in range(4)]
    al = np.clip(p[3], 0, 255); d = np.maximum(al, 1) / 255
    return Image.fromarray(np.dstack([np.clip(c / d, 0, 255) for c in p[:3]] + [al]).astype(np.uint8), 'RGBA')


def strip(name, files, out):
    cell = 208 if name in SMALL else 400
    n = len(files); rows = -(-n // COLS)
    sheet = Image.new('RGBA', (cell * COLS, cell * rows), (0, 0, 0, 0))
    for i, f in enumerate(files):
        sheet.paste(shrink(ink(Image.open(f).convert('RGBA')), cell), (i % COLS * cell, i // COLS * cell))
    p = f'{RES}/harpoc_act_{name}.webp' if name in ONLY else f'{out}/{name}.webp'
    sheet.save(p, quality=80, method=5, alpha_quality=88)
    if name in NATIVE and name not in ONLY: shutil.copyfile(p, f'{RES}/harpoc_act_{name}.webp')
    return name, dict(frames=n, rows=rows, loop=name in LOOPS), os.path.getsize(p)


if __name__ == '__main__':
    out = 'assets/pocket/pip'; os.makedirs(out, exist_ok=True)
    names = sorted({os.path.basename(f)[:-8] for f in glob.glob(sys.argv[1] + '/*-*.png')})
    want = sys.argv[2].split(',') if len(sys.argv) > 2 else names
    with ThreadPoolExecutor(4) as pool:
        for name, info, size in pool.map(lambda n: strip(n, sorted(glob.glob(f'{sys.argv[1]}/{n}-*.png')), out), want): print(name, info, size // 1024, 'KB')
