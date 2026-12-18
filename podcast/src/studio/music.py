"""Original theme for Passing Period: a soft electric piano with plucked notes and a light shaker.
Everything here is synthesised from scratch, so there is nothing to license."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 24000
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def rhodes(m, d, vel=1.):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m)
    mod = np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2) * 1.15 * vel; tine = np.sin(2 * np.pi * f * 14 * t) * np.exp(-t * 26) * .10 * vel
    x = np.sin(2 * np.pi * f * t + mod + tine) * np.exp(-t * 1.55); trem = 1 + .10 * np.sin(2 * np.pi * 4.6 * t)
    a = np.minimum(1, t / .006); r = np.minimum(1, (d - t) / .08); return x * a * r * trem * vel
def pluck(m, d, vel=1.):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m)
    x = (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9) + .12 * np.sin(8 * np.pi * f * t) * np.exp(-t * 18)) * np.exp(-t * 5.2)
    return x * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .05) * vel
def shaker(d, vel, g):
    n = int(d * SR); x = g.standard_normal(n) * np.exp(-np.arange(n) / (SR * .022)); return sosfilt(butter(2, 5200, 'high', fs=SR, output='sos'), x) * vel
def verb(x, wet=.22):
    g = np.random.default_rng(11); n = int(1.5 * SR); ir = g.standard_normal(n) * np.exp(-np.arange(n) / (SR * .33)); ir = sosfilt(butter(2, [220, 5000], 'band', fs=SR, output='sos'), ir)
    ir /= np.sqrt((ir ** 2).sum()); return x + wet * fftconvolve(x, ir)[:len(x)]
def put(buf, at, x):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += x[:n]
B = 60 / 92  # one beat
# Dmaj9 - Bm7 - Gmaj9 - A6: warm and unresolved until the end
CH = [(50, [61, 64, 66, 69]), (47, [62, 66, 69, 74]), (43, [62, 66, 69, 71]), (45, [61, 64, 66, 71])]
MEL = [(0, 78), (.75, 81), (1.5, 83), (2.5, 81), (4, 78), (4.75, 76), (5.5, 74), (6.5, 76), (8, 78), (8.75, 81), (9.5, 85), (10.5, 83), (12, 81), (13, 78)]
def song(bars, melody=True, shake=True):
    d = bars * 2 * B + 2.2; x = np.zeros(int(d * SR)); g = np.random.default_rng(5)
    for b in range(bars):
        root, notes = CH[b % 4]; at = b * 2 * B; put(x, at, rhodes(root, 2 * B + .5, .62))
        for k, nt in enumerate(notes): put(x, at + .012 * k, rhodes(nt, 2 * B + .5, .34)); put(x, at + 1.5 * B + .01 * k, rhodes(nt, .8, .17))
    if melody:
        for at, nt in MEL:
            if at * B < bars * 2 * B: put(x, at * B, pluck(nt, 1.1, .30))
    if shake:
        for s in range(int(bars * 4)): put(x, s * B / 2 + (.03 if s % 2 else 0), shaker(.09, .05 if s % 2 else .03, g))
    return verb(x)
def fade(x, a, b):
    n = len(x); e = np.ones(n); i = int(a * SR); j = int(b * SR); e[:i] = np.linspace(0, 1, i) if i else e[:i]; e[n - j:] *= np.cos(np.linspace(0, np.pi / 2, j)) ** 2; return x * e
_c = {}
def bed(kind, ep=''):
    if kind in _c: return _c[kind]
    if kind == 'intro':      # plays alone for a bar, then slides under the hosts' hello and away
        x = song(8); t = np.arange(len(x)) / SR; duck = np.interp(t, [0, 2.1, 2.7, 9.5, 12.5], [1, 1, .24, .20, 0]); x = (x * duck)[:int(12.6 * SR)]
    elif kind == 'sting':    # three notes before the questions
        x = np.zeros(int(2.4 * SR)); [put(x, i * .17, pluck(n, 1.4, .42)) for i, n in enumerate((74, 78, 81))]; [put(x, .34 + .01 * i, rhodes(n, 1.7, .22)) for i, n in enumerate((50, 62, 66, 69))]; x = fade(verb(x, .28), 0, .6)
    else:                    # outro: in under the last word, then out
        x = song(4); x = fade(x[:int(5.5 * SR)], .5, 2.4) * .85
    x = x / np.abs(x).max() * {'intro': .34, 'sting': .26, 'outro': .30}[kind]; _c[kind] = x; return x
