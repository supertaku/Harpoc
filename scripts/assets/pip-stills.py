# Finishes Pip's still pictures from the Blender drawings. python scripts/assets/pip-stills.py DIR (1254 px frames)
import importlib.util, os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('sheets', here + '/pip-sheets.py'); sheets = importlib.util.module_from_spec(spec); spec.loader.exec_module(sheets)
src = sys.argv[1]
RES = 'modules/harpoc-feedback/android/src/main/res/drawable-nodpi'
load = lambda n: Image.open(f'{src}/{n}.png').convert('RGBA')
for name, still in dict(key='key', secret='guard', find='find', fill='mobile', quiet='doze', peek='peek').items():
    sheets.shrink(sheets.ink(load(still)), 512).save(f'assets/pocket/pip-{name}.png', optimize=True)


def bust(m, cx, cy, rx, ry):
    """Head and collar in a rounded badge shape; hat, ears and key may stick out above."""
    w = m.width; mask = Image.new('L', (w, w), 255); d = ImageDraw.Draw(mask)
    d.rectangle((0, cy, w, w), fill=0); d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=255)
    m = m.copy(); m.putalpha(ImageChops.multiply(m.getchannel('A'), mask.filter(ImageFilter.GaussianBlur(1)))); return m


logo = sheets.ink(bust(load('logo'), 680, 800, 560, 300), .011)
box = logo.getbbox(); side = max(box[2] - box[0], box[3] - box[1]) + 20; out = Image.new('RGBA', (side, side), (0, 0, 0, 0))
out.paste(logo.crop(box), ((side - box[2] + box[0]) // 2, (side - box[3] + box[1]) // 2))
out.resize((1024, 1024), Image.LANCZOS).save('assets/pocket/pip-logo.png', optimize=True)
head = sheets.ink(bust(load('hum'), 627, 800, 560, 330), .009)
box = head.getbbox(); side = max(box[2] - box[0], box[3] - box[1]) + 8; out = Image.new('RGBA', (side, side), (0, 0, 0, 0))
out.paste(head.crop(box), ((side - box[2] + box[0]) // 2, side - (box[3] - box[1])))
out.resize((512, 512), Image.LANCZOS).save('assets/pocket/pip-head.png', optimize=True)
out.resize((192, 192), Image.LANCZOS).save(f'{RES}/harpoc_pip_head.webp', quality=90)
