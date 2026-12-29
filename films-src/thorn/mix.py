"""Foley-only mix for «الراجل وغصن الشوك» (no music, no voice). Reads events.json → mix.wav"""
import json, sys, os
import numpy as np
from scipy.io import wavfile
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'core', 'audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, add, compress, limit

E = json.load(open(os.path.join(HERE, 'events.json')))
DUR = E['dur']; buf = np.zeros((int(DUR * SR) + SR, 2))
rng = np.random.default_rng(3)

def scratch(d, v=1.0):        # crayon stick-slip: band-passed noise with a grainy amplitude
    n = noise(d); g = np.abs(np.convolve(rng.standard_normal(len(n)) > 1.2, np.ones(240) / 240, 'same'))
    s = bp(n, 1800, 5200) * (0.35 + 1.6 * g)
    strokes = 0.6 + 0.4 * np.sin(2 * np.pi * 3.2 * t_(d) + rng.random() * 6) ** 2
    fade = np.minimum(1, np.minimum(t_(d) / 0.05, (d - t_(d)) / 0.08))
    return norm(s * strokes * fade) * v
def sandstep(v=1.0):
    d = .16; x = lp(bp(noise(d), 300, 3000), 2500) * env_exp(d, .035); return norm(x) * v
def splash(v=1.0):
    d = .9; x = bp(noise(d), 400, 6000) * env_exp(d, .18) + 0.5 * lp(noise(d), 300) * env_exp(d, .08)
    return norm(x) * v
def blob(f0=500, f1=900, d=.09, v=1.0):   # water droplet / gulp
    tt = t_(d); f = np.linspace(f0, f1, len(tt)); ph = np.cumsum(2 * np.pi * f / SR)
    return norm(np.sin(ph) * env_exp(d, d / 3)) * v
def pant(v=1.0):
    d = .22; x = bp(noise(d), 700, 2600) * np.sin(np.pi * t_(d) / d) ** 2; return norm(x) * v
def lap(v=1.0):
    return blob(900, 1500, .05, v) + 0
def pour(d, v=1.0):
    x = bp(noise(d), 500, 4000); tr = sum(blob(600 + 900 * rng.random(), 900 + 900 * rng.random(), .04) for _ in range(1))
    fade = np.minimum(1, np.minimum(t_(d) / 0.1, (d - t_(d)) / 0.2)); x = x * fade * 0.6
    return norm(x) * v
def bark(v=1.0):
    d = .22; tt = t_(d); f = 520 * (1 - 0.35 * tt / d); ph = np.cumsum(2 * np.pi * f / SR)
    x = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.sin(np.pi * tt / d) ** 0.6 + 0.3 * bp(noise(d), 800, 3000) * env_exp(d, .05)
    return norm(lp(x, 3500)) * v
def brush(d, v=1.0):
    x = lp(bp(noise(d), 200, 2500), 1800); g = 0.7 + 0.3 * np.sin(2 * np.pi * 7 * t_(d)); fade = np.sin(np.pi * t_(d) / d) ** 0.7
    return norm(x * g * fade) * v

# paper / room bed (very quiet), with a short dip into silence before the wash
room = lp(brown(DUR + 1), 400) * 0.02
s0, s1 = int(22.6 * SR), int(23.3 * SR); room[s0:s1] *= np.linspace(1, 0.15, s1 - s0)
buf[:len(room), 0] += room; buf[:len(room), 1] += room
for e in E['ev']:
    t, ty = e['t'], e['type']
    if ty == 'scratch': add(buf, scratch(e['dur'], .22), t, pan=rng.uniform(-.5, .5))
    elif ty == 'write': add(buf, scratch(e['dur'], .16), t, pan=.2)
    elif ty == 'step': add(buf, sandstep(.18), t, pan=-.1)
    elif ty == 'splash': add(buf, splash(.45), t)
    elif ty == 'gulp': add(buf, blob(300, 520, .12, .3), t)
    elif ty == 'fill': add(buf, pour(e['dur'], .25), t)
    elif ty == 'pant': add(buf, pant(.10), t, pan=.35)
    elif ty == 'pour': add(buf, pour(e['dur'], .3), t, pan=.2)
    elif ty == 'lap': add(buf, lap(.18), t, pan=.3)
    elif ty == 'bark': add(buf, bark(.32), t, pan=.3)
    elif ty == 'rustle': add(buf, brush(e['dur'], .22), t, pan=.2)
    elif ty == 'brush': add(buf, brush(e['dur'], .3), t, pan=-.3 if e['t'] < 25 else .3)
out = limit(buf * 0.9, .9)
wavfile.write(os.path.join(HERE, 'mix.wav'), SR, (out[:int(DUR * SR)] * 32767).astype(np.int16))
print('mix.wav', DUR, 's')
