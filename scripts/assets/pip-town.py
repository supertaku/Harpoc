# Settles the Blender drawings of Pip onto the town's 64px grid with a small palette. python scripts/assets/pip-town.py DIR
import glob, sys
import numpy as np
from PIL import Image
P = np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in '431e14 2a1712 7d2f18 a5421c c75c2b f6cba4 fce6cf 163f45 21545a 3f7b78 e0921f ffc94d 874420 c97c3b eaa55c f27a0c 5f7a1c 93ae35 ffffff b8600f d8674f'.split()], np.float32)
N, K = 64, 10
files = sorted(glob.glob(sys.argv[1] + '/town-*.png'))
sheet = np.zeros((N, N * len(files), 4), np.uint8)
for c, f in enumerate(files):
    m = np.asarray(Image.open(f).convert('RGBA').resize((N * K, N * K), Image.LANCZOS)).astype(np.float32)
    near = ((m[:, :, None, :3] - P) ** 2 * (.9, 1.2, .9)).sum(-1).argmin(-1)
    solid = m[..., 3] > 128
    for y in range(N):
        for x in range(N):
            s = solid[y * K:y * K + K, x * K:x * K + K]
            if s.mean() < .5: continue
            v = np.bincount(near[y * K:y * K + K, x * K:x * K + K][s], minlength=len(P)).astype(float); v[:2] *= 1.15; v[18] *= 1.6
            sheet[y, c * N + x] = (*P[v.argmax()], 255)
    # one clean ink pixel all round
    a = sheet[:, c * N:c * N + N, 3] > 0; g = np.zeros_like(a)
    g[1:] |= a[:-1]; g[:-1] |= a[1:]; g[:, 1:] |= a[:, :-1]; g[:, :-1] |= a[:, 1:]
    sheet[:, c * N:c * N + N][g & ~a] = (*P[0], 255)
Image.fromarray(sheet, 'RGBA').save('assets/pocket/pip.png' if len(sys.argv) < 3 else sys.argv[2])
