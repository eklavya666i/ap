#!/usr/bin/env python3
"""Second takes. Finds lines that didn't come back right, records each a few different ways, and keeps the clearest one.
Usage: python retake.py cyber 1.1 [1.2 ...] 2>/dev/null     then run record.py again to put the episode back together."""
import sys, json, hashlib, random, numpy as np
import record as R, check as C

def key_of(subject, ep, l, cast): return hashlib.md5(json.dumps([l['x'], R.speakable(l['x']), cast, l['f'], subject, ep, 4]).encode()).hexdigest()
def score(l, a): pad = np.zeros(4800); h = C.hear(np.concatenate([pad, a, pad])); return C.cer(C.norm(l['x']), C.norm(h)), h

def episode(v, subject, ep, limit=.08, only=None):
    """only: line numbers to look at (from a check run); None looks at every line"""
    _, chapters = R.parse(R.SCRIPTS / subject / f'{ep}.txt'); q = 0; off = int(hashlib.md5(ep.encode()).hexdigest(), 16) % len(R.ASKERS); fixed = 0; i = -1
    for c in chapters:
        for l in c['lines']:
            i += 1
            cast = R.CAST.get(l['s'])
            if l['s'] == 'Q': cast = R.ASKERS[(off + q) % len(R.ASKERS)]; q += 1
            f = R.WORK / 'cache' / f'{key_of(subject, ep, l, cast)}.npy'
            if not f.exists() or (only is not None and i not in only): continue
            was, heard = score(l, np.load(f))
            if was <= limit or len(l['x'].split()) > 14: continue
            best = (was, None, heard); ph = R.chunks(v, l['x']); n = sum(x in R.VOCAB for x in ph[0])
            if len(ph) > 1: continue
            for row in sorted({n, 30, 46, 62, 80, 100}):
                for sp in (cast[1], cast[1] * .93):
                    a = R.voice_chain(R.trim(v.raw(ph[0], cast[0], sp, row=max(row, 1))).astype(np.float64)); s, h = score(l, a)
                    if s < best[0] - .03: best = (s, a, h)
            if best[1] is not None: np.save(f, best[1].astype(np.float32)); fixed += 1
            print(f"  {ep} {l['s']} {was:.2f} -> {best[0]:.2f}  {l['x'][:70]!r}  now heard {best[2][:70]!r}", flush=True)
    print(f'{ep}: {fixed} lines retaken', flush=True); return fixed

if __name__ == '__main__':
    import re, pathlib
    v = R.Voice(2); qa = R.WORK / 'qa'
    for ep in sys.argv[2:]:   # a saved check report (qa/<id>.txt from the queue) narrows it to the flagged lines
        f = qa / f'{ep}.txt'; only = {int(n) for n in re.findall(r'#(\d+) ', f.read_text())} if f.exists() else None
        episode(v, sys.argv[1], ep, only=only)
