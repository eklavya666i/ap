#!/usr/bin/env python3
"""Listens back to every recorded line and compares what was heard with what was written.
Usage: python check.py cyber 1.1 [1.2 ...] 2>/dev/null   (prints only the lines worth a look)"""
import sys, os, re, json, glob, pathlib, numpy as np, soundfile as sf, sherpa_onnx
from scipy.signal import resample_poly
WORK = pathlib.Path(os.environ.get('PP_WORK', pathlib.Path.home() / 'pp-work'))
d = [p for p in glob.glob(str(WORK / 'models' / '**' / 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8'), recursive=True) if os.path.isdir(p)][-1] + '/'
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=d + 'encoder.int8.onnx', decoder=d + 'decoder.int8.onnx', joiner=d + 'joiner.int8.onnx', tokens=d + 'tokens.txt', num_threads=2, model_type='nemo_transducer')
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = '_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()
def num(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + num(n % 100))
    return num(n // 1000) + ' thousand' + ('' if n % 1000 == 0 else ' ' + num(n % 1000)) if n < 1000000 else str(n)
def norm(s):
    s = s.lower().replace('’', "'").replace('%', ' percent').replace('$', ' dollars '); s = re.sub(r'(\d),(\d)', r'\1\2', s); s = re.sub(r'\d+', lambda m: ' ' + num(int(m.group())) + ' ', s)
    for a, b in (('wi-fi', 'wifi'), ('wi fi', 'wifi'), ('log in', 'login'), ('okay', 'ok'), ('mm-hm', 'mhm'), ('mm-hmm', 'mhm'), ('all right', 'alright'), ('and', ''), (' a ', ' '), ('uh', ''), ('um', '')): s = s.replace(a, b)
    return re.sub(r"[^a-z]", '', re.sub(r'\b(hmm|hm|oh|ooh|ah|huh)\b', '', s))
def cer(a, b):
    if not a: return 0 if not b else 1
    D = np.arange(len(b) + 1)
    for i, x in enumerate(a, 1):
        P = D.copy(); D[0] = i
        for j, y in enumerate(b, 1): D[j] = min(P[j] + 1, D[j - 1] + 1, P[j - 1] + (x != y))
    return D[-1] / len(a)
def hear(x):
    s = rec.create_stream(); s.accept_waveform(16000, resample_poly(x, 2, 3).astype(np.float32)); rec.decode_stream(s); return s.result.text
if __name__ == '__main__':
    subject, eps = sys.argv[1], sys.argv[2:]; lim = .10
    for ep in eps:
        info = json.load(open(WORK / 'build' / subject / f'{ep}.json')); x, sr = sf.read(WORK / 'build' / subject / f'{ep}.wav', dtype='float32'); bad = 0; tot = n = 0
        for i, l in enumerate(info['lines']):
            h = hear(x[max(0, int((l['a'] - .05) * sr)):int((l['b'] + .12) * sr)]); e = cer(norm(l['x']), norm(h)); tot += e * len(norm(l['x'])); n += len(norm(l['x']))
            if e > lim: bad += 1; print(f"  {ep} #{i} {l['s']} {e:.2f}\n     wrote: {l['x']}\n     heard: {h}")
        gaps = [b['a'] - a['b'] for a, b in zip(info['lines'], info['lines'][1:])]
        print(f"{ep}: {len(info['lines'])} lines, {100*(1-tot/n):.1f}% match, {bad} to look at; gaps {min(gaps):.2f}-{max(gaps):.2f}s", flush=True)
