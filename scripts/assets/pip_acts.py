# Pip's poses and performances, twelve drawings a second. A view is (centre x, centre height, width shown).
from math import sin, cos, pi

VIEW = (0, 2.3, 5.2)
FACE = (.04, 2.92, 3.9)
REST_R, REST_L = (-1.04, -.36, 1.0), (1.04, -.36, 1.0)
wave = lambda u, k=1, o=0: sin((u * k + o) * 2 * pi)
clamp = lambda x: max(0., min(1., x))
ease = lambda x: (lambda x: x * x * (3 - 2 * x))(clamp(x))
mix = lambda a, b, k: tuple(p + (q - p) * k for p, q in zip(a, b)) if isinstance(a, tuple) else a + (b - a) * k
bump = lambda u, a, b: sin(pi * clamp((u - a) / (b - a)))


def key(u, *ks):
    """Eased in-betweens: key(u, (0, a), (.4, b), (1, c))"""
    for (t0, a), (t1, b) in zip(ks, ks[1:]):
        if u <= t1: return mix(a, b, ease((u - t0) / (t1 - t0) if t1 > t0 else 1))
    return ks[-1][1]


def blink(i, *at):
    for a in at:
        if i == a or i == a + 2: return dict(lid=.55)
        if i == a + 1: return dict(eyes='shut')
    return {}


def breath(u, k=1, a=.012): return dict(sq=1 + a * wave(u, k), hz=.018 * wave(u, k, -.08), hatz=.012 * wave(u, k, -.16))


def idle(i, n, u):
    look = key(u, (0, (0., 0.)), (.30, (0., 0.)), (.36, (-.8, .1)), (.56, (-.8, .1)), (.62, (.55, .2)), (.80, (.55, .2)), (.86, (0., 0.)), (1, (0., 0.)))
    return dict(**breath(u, 2), look=look, yaw=-6 + look[0] * 9, roll=5 + look[0] * -3, ear=-10 * bump(u, .34, .44), tail=9 * wave(u, 2),
                R=(mix(REST_R, (-1.07, -.36, 1.04), .5 + .5 * wave(u, 2)), 0, True), L=(mix(REST_L, (1.07, -.36, 1.04), .5 + .5 * wave(u, 2)), 0, True), **blink(i, 5, 20))


def talk(i, n, u):
    m = (.9, .45, .12, .75, 1, .5, .2, .85, .6, .1, .8, .4)[i % 12]
    return dict(**breath(u, 1, .02), mouth=m, roll=5 + 5 * wave(u), pitch=-2 + 3 * wave(u, 2), yaw=-4 + 6 * wave(u, 1, .2), look=(.2 * wave(u), .1),
                R=((-1.18, -.75, 1.42 + .12 * wave(u, 2)), -18 + 14 * wave(u, 2), True), L=((1.10, -.42, 1.06 + .05 * wave(u)), 0, True), **blink(i, 8))


def hello(i, n, u):
    up = ease(clamp(u / .22)) * ease(clamp((1 - u) / .16)); hop = bump(u, .10, .32)
    return dict(sq=1 - .10 * bump(u, 0, .12) + .06 * hop - .07 * bump(u, .32, .44), z=.24 * hop, hz=.02 * wave(u, 3), roll=5 + 7 * up * wave(u, 2), yaw=-6 + 8 * up, mouth=clamp(up * 1.1) * (.75 + .25 * wave(u, 4)), hatz=.12 * bump(u, .16, .36), lean=3 * up,
                R=(mix(REST_R, (-1.38, -.30, 2.42), up), 22 * up * wave(u, 4), True), L=(mix(REST_L, (1.22, -.30, 1.34), up), 0, True), tail=14 * wave(u, 4) * up, eyes='smile' if .40 < u < .62 else 'open')


def keyup(i, n, u):
    """He whips the key up, it glints, and he settles with it held high."""
    up = key(u, (0, 0.), (.16, -.12), (.40, 1.12), (.52, .97), (.64, 1.), (1, 1.))
    b = wave(clamp((u - .6) / .4), 1)
    return dict(sq=1 - .09 * bump(u, .02, .24) + .06 * bump(u, .26, .50), z=.16 * bump(u, .28, .52), roll=5 + 6 * up + 2 * b, yaw=-4 + 8 * up, lean=2 * up, mouth=clamp(up * 1.1) * (1 - .15 * abs(b)), look=(-.5 * up, .3 * up) if u < .6 else (.05, .1), hatz=.10 * bump(u, .32, .56), tail=10 * b,
                R=(mix((-1.10, -.62, 1.2), (-1.45, -.45, 2.32), up), 4 * b, False), L=(mix(REST_L, (1.50, -.25, 1.74), up), 7 * b, True), prop='key', ptilt=key(u, (0, -48.), (.18, -62.), (.42, 4.), (.56, -18.), (.68, -14.), (1, -14.)), pz=0)


def guard(i, n, u):
    s = wave(u)
    return dict(**breath(u, 2, .014), roll=4 * s, yaw=-3 + 3 * s, lean=2.2 * s, eyes='smile', pitch=5, R=((-.62, -.95, 1.38 + .02 * wave(u, 2)), 62, True, .55, (.2, 0, 1)), L=((.62, -.95, 1.30 + .02 * wave(u, 2)), -62, True, .55, (-.2, 0, 1)),
                prop='book', hold='chest', ptilt=5 + 3 * s, pz=-.02 + .02 * wave(u, 2), tail=8 * wave(u, 2), footL=.07 * max(0, -s), footR=.07 * max(0, s))


def find(i, n, u):
    x = key(u, (0, 0.), (.22, -1.), (.42, -1.), (.72, 1.), (.90, 1.), (1, 0.)); step = abs(wave(u, 3))
    return dict(**breath(u, 3, .012), x=.12 * x, look=(.9 * x, -.35), yaw=-2 + 13 * x, roll=3 + 4 * x, pitch=6, lean=3 * x, footL=.07 * step * (x > 0), footR=.07 * step * (x < 0), mouth=.28 * bump(u, .42, .52), ear=-8 * bump(u, .24, .36),
                R=(mix((-1.12, -.92, 1.55), (-.72, -.98, 1.60), .5 + .5 * x), 0, False), L=((1.02, -.40, .98), 0, True), prop='lens', ptilt=-16 + 12 * x, tail=12 * wave(u, 3), **blink(i, 11))


def mobile(i, n, u):
    t = bump(u, .10, .40)
    return dict(**breath(u, 1, .015), sq2=0, roll=6 + 3 * wave(u), yaw=-6, pitch=5 * bump(u, .5, .75), mouth=.55 + .4 * t, eyes='smile' if .50 < u < .80 else 'open', look=(-.5, -.1), lean=-1.5 * wave(u),
                R=((-1.22, -.80, 1.56 + .10 * t), 0, False), L=((1.32, -.42, 1.62 + .10 * wave(u, 2)), 12 * wave(u, 2), True), prop='mobile', ptilt=-10 + 5 * wave(u, 2), pz=-.02, tail=10 * wave(u, 2))


def cheer(i, n, u):
    a, b = bump(u, .10, .42), bump(u, .52, .82); hop = max(a, .72 * b); up = ease(u / .16) * ease((1 - u) / .14)
    return dict(z=.52 * hop, sq=1 - .13 * bump(u, 0, .12) + .08 * hop - .11 * bump(u, .42, .54) - .08 * bump(u, .82, .94), hatz=.30 * bump(u, .18, .50) + .16 * bump(u, .60, .86), hatroll=9 * a - 6 * b, mouth=clamp(up * 1.2), roll=5 + 8 * a - 10 * b, flap=.05 * hop, eyes='smile' if .12 < u < .9 else 'open',
                R=(mix(REST_R, (-1.36, -.25, 2.36 - .22 * bump(u, .42, .54)), up), 14 * wave(u, 4), True), L=(mix(REST_L, (1.36, -.25, 2.36 - .22 * bump(u, .42, .54)), up), -14 * wave(u, 4), True), footL=.10 * a, footR=.10 * b, tail=16 * wave(u, 4))


def think(i, n, u):
    tap = max(0, wave(u, 4)) * (u < .5)
    return dict(**breath(u, 1, .012), look=(.6 * cos(u * 2 * pi) * .4 + .45, .85), yaw=5 + 3 * wave(u), roll=12 + 2 * wave(u), pitch=-5, ear=6 * wave(u), R=((-.52, -1.06, 1.62 + .05 * tap), 52, True, .5, (.35, 0, 1)), L=((.42, -.98, 1.18), -70, True, .7, (-1, 0, .1)), tail=6 * wave(u), **blink(i, 15))


def oops(i, n, u):
    k = ease(u / .12) * ease((1 - u) / .18); sh = k * wave(u, 4) * (u > .2)
    return dict(sq=1 - .08 * bump(u, .0, .10) + .05 * bump(u, .10, .26) - .03 * k, z=.14 * bump(u, .06, .24), hatz=.34 * bump(u, .06, .30), hatroll=6 * bump(u, .06, .30), yaw=-4 + 13 * sh, roll=4 - 2 * sh, mouth=.42 * k, look=(-.9 * sh * .5, -.15 * k), ear=24 * k,
                R=(mix(REST_R, (-.98, -.95, 1.80), k), 20 * k, True), L=(mix(REST_L, (.98, -.95, 1.80), k), -20 * k, True))


def doze(i, n, u):
    s = wave(u)
    return dict(sq=1 + .022 * s, hz=-.07 + .035 * s, pitch=11 - 3 * s, roll=11 + 2 * s, yaw=-4, eyes='shut', mouth=.10 * max(0, s), quiet=True, ear=8 + 3 * s, hatz=.10 + .01 * s, hatroll=3,
                R=((-.50, -.92, .98 + .02 * s), 68, True, .55, (.9, 0, .4)), L=((.50, -.92, .92 + .02 * s), -68, True, .55, (-.9, 0, .4)))


def giggle(i, n, u):
    k = ease(u / .14) * ease((1 - u) / .2); j = wave(u, 5) * k
    return dict(sq=1 - .05 * k + .035 * j, lean=4 * j, roll=5 + 6 * j, hz=.03 * j, hatz=.05 * k + .04 * j, hatroll=-4 * j, eyes='smile' if k > .3 else 'open', mouth=k * (.7 + .3 * abs(j)), R=(mix(REST_R, (-.55, -.98, 1.22), k), 60 * k, True), L=(mix(REST_L, (.55, -.98, 1.12), k), -60 * k, True), footL=.10 * max(0, j), footR=.10 * max(0, -j), tail=14 * j)


def letter(i, n, u):
    """Catches a letter and hugs it: a new login to look after."""
    d = key(u, (0, 1.05), (.28, 0.), (.40, .10), (.52, 0.), (1, 0.)); got = u > .26; h = ease((u - .26) / .2)
    return dict(sq=1 + .05 * bump(u, 0, .28) - .08 * bump(u, .26, .46), look=(0, .9 * clamp(d)) if not got else (0, -.4), pitch=-6 * clamp(d) + 5 * h, roll=5 + 4 * h * wave(u, 2), mouth=.8 if u < .30 else .5 + .3 * bump(u, .5, .9), eyes='smile' if u > .56 else 'open', hatz=.08 * bump(u, .28, .5),
                R=(mix((-.90, -.72, 1.95), (-.60, -1.0, 1.28), h), 46, True, .5, (.3, 0, 1)), L=(mix((.90, -.72, 1.95), (.60, -1.0, 1.28), h), -46, True, .5, (-.3, 0, 1)), prop='letter', hold='chest', ptilt=-14 * clamp(d) + 4 * wave(u, 2) * h, pz=-.02 + d * 1.0, tail=12 * wave(u, 3) * h)


def peek(i, n, u):
    """Leaning in from the edge of the screen, one wing on the frame, curious."""
    s = wave(u); w = ease((u - .30) / .12) * ease((.86 - u) / .12)
    return dict(**breath(u, 2, .012), lean=-15 - 1.6 * s, roll=4 - 3 * s, yaw=-14 - 4 * s, look=(-.75, .05) if u < .30 or u > .8 else (-.1, .1), mouth=.75 * w, L=((1.02, -.5, 1.3), 0, True), R=(mix((-1.16, -.55, 1.30), (-1.42, -.45, 2.02), w), 20 * w * wave(u, 5), True), ear=-8 * bump(u, .05, .16), tail=8 * wave(u, 2), **blink(i, 4, 20))


def hum(i, n, u):
    """For the small round window beside a message."""
    return dict(**breath(u, 1), roll=4 + 2 * wave(u), look=key(u, (0, (0., 0.)), (.55, (0., 0.)), (.62, (.6, 0.)), (.84, (.6, 0.)), (.92, (0., 0.)), (1, (0., 0.))), **blink(i, 6))


def chat(i, n, u):
    m = (.9, .45, .12, .75, 1, .5, .2, .85, .6, .1, .8, .4)[i % 12]
    return dict(**breath(u, 1, .015), mouth=m, roll=4 + 5 * wave(u), pitch=-2 + 3 * wave(u, 2), **blink(i, 9))


ACTS = dict(idle=(idle, 28), talk=(talk, 12), hello=(hello, 22), key=(keyup, 24), guard=(guard, 20), find=(find, 28), mobile=(mobile, 20), cheer=(cheer, 20), think=(think, 24), oops=(oops, 20), doze=(doze, 24), giggle=(giggle, 16), letter=(letter, 24), peek=(peek, 28), hum=(hum, 20), chat=(chat, 12))
LOOPS = ('idle', 'talk', 'guard', 'find', 'mobile', 'think', 'doze', 'peek', 'hum', 'chat')
VIEWS = dict(hum=FACE, chat=FACE, cheer=(0, 2.78, 6.2), letter=(0, 2.40, 5.5), peek=(-.30, 2.25, 5.3), key=(-.3, 2.76, 6.2), hello=(0, 2.76, 6.2), oops=(0, 2.76, 6.2), doze=(0, 2.28, 5.2))


def clip(name, only=None):
    fn, n = ACTS[name]; out = []
    for i in range(n):
        p = fn(i, n, i / (n if name in LOOPS else n - 1)); p.pop('sq2', None); p['view'] = VIEWS.get(name, VIEW); out.append(p)
    return out


STILLS = {'rest': dict()}
for _name, _at in dict(idle=0, talk=4, hello=9, key=20, guard=5, find=8, mobile=3, cheer=5, think=6, oops=8, doze=5, giggle=6, letter=18, peek=14, hum=0, chat=4).items(): STILLS[_name] = clip(_name)[_at]
STILLS['logo'] = dict(view=(-.25, 2.6, 4.7), roll=9, yaw=2, mouth=1, look=(-.05, .1), R=((-1.12, -1.0, 1.30), 0, False), L=((.9, -.30, .7), 0, True), prop='key', ptilt=-14, pz=.16)


def town(i, n, u):
    """The fourteen small drawings of Pip who lives in the town: still, blink, talk, four steps, two waves, point, two naps, two cheers."""
    side = dict(yaw=24, roll=3, look=(.35, 0))
    step = lambda s, up: dict(**side, z=.07 * up, lean=3.5 * s, footL=.16 * (s > 0), footR=.16 * (s < 0), R=((-.95, -.5 - .3 * s, 1.05), 0, True), L=((.95, -.5 + .3 * s, 1.05), 0, True), hatz=.05 * up, tail=8 * s)
    up = (-1.38, -.30, 2.36)
    nap = lambda s: dict(sq=.95 + .03 * s, hz=-.12 + .05 * s, pitch=10, roll=8, eyes='shut', R=((-.50, -.92, .98), 68, True, .55, (.9, 0, .4)), L=((.50, -.92, .92), -68, True, .55, (-.9, 0, .4)))
    return [dict(), dict(eyes='shut'), dict(mouth=1), step(-1, 0), step(0, 1), step(1, 0), step(0, 1),
            dict(R=(up, -16, True), mouth=1, roll=8), dict(R=((-1.48, -.30, 2.1), 16, True), mouth=1, roll=2), dict(L=((1.62, -.4, 1.62), 0, True), yaw=12, look=(.6, 0)),
            nap(0), nap(1), dict(R=((-1.36, -.25, 2.2), 0, True), L=((1.36, -.25, 2.2), 0, True), mouth=1), dict(z=.22, R=(up, 0, True), L=((1.38, -.30, 2.36), 0, True), mouth=1, eyes='smile', hatz=.12)][i]


ACTS['town'] = (town, 14); VIEWS['town'] = (0, 2.47, 5.2)
