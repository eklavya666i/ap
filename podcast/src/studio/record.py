#!/usr/bin/env python3
"""Passing Period recorder.

Turns a script in src/scripts/<class>/<id>.txt into a finished episode:
  $PP_WORK/build/<class>/<id>.wav   lines placed on a timeline, voices levelled, light room, music
  $PP_WORK/build/<class>/<id>.json  chapters, transcript lines and question start times

Usage: python record.py cyber 1.1 [1.2 ...]
"""
import sys, os, re, json, random, hashlib, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

HERE = pathlib.Path(__file__).resolve().parent; SCRIPTS = HERE.parent / 'scripts'
WORK = pathlib.Path(os.environ.get('PP_WORK', pathlib.Path.home() / 'pp-work')); sys.path.insert(0, str(HERE))
from tts import Voice, trim, SR

CAST = {'T': ('af_heart', 0.965), 'J': ('am_puck', 1.0)}
ASKERS = [('af_bella', 1.0), ('am_fenrir', 1.0), ('af_nova', 0.98), ('am_liam', 0.96), ('af_sarah', 1.0), ('am_echo', 1.0)]
NAMES = {'T': 'Tess', 'J': 'Jonah', 'Q': 'Student'}

# How things are said out loud. Left side is what the transcript shows.
SAY = [
    (r'\bI\.T\.', '[IT](/ˌItˈi/)'), (r'\bSIEMs\b', '[SIEMs](/sˈɪmz/)'), (r'\bSIEM\b', '[SIEM](/sˈɪm/)'),
    (r'\bVLANs\b', '[VLANs](/vˈilænz/)'), (r'\bVLAN\b', '[VLAN](/vˈilæn/)'),
    (r'\bWPA3\b', '[WPA3](/dˌʌbəljupˌiˈA θɹˈi/)'), (r'\bWPA2\b', '[WPA2](/dˌʌbəljupˌiˈA tˈu/)'),
    (r'\bSHA-256\b', '[SHA-256](/ʃˈɑ tˌufɪftisˈɪks/)'), (r'\bSHA-1\b', '[SHA-1](/ʃˈɑ wˈʌn/)'),
    (r'\bMD5\b', '[MD5](/ˌɛmdˌifˈIv/)'), (r'\bAES\b(?!-\d)', '[AES](/ˌAˌiˈɛs/)'),
    (r'\bchmod\b', '[chmod](/sˌiˈAʧ mˈɑd/)'), (r'\bfandation\b', '[fandation](/fændˈAʃən/)'), (r'\bNIDS\b', '[NIDS](/nˈɪdz/)'), (r'\bNIPS\b', '[NIPS](/nˈɪps/)'),
    (r'\bRuBAC\b', '[RuBAC](/ɹˈubæk/)'), (r'\bRBAC\b', '[RBAC](/ˈɑɹbæk/)'), (r'\bDLP\b', '[DLP](/dˌiˌɛlpˈi/)'),
    (r'\bMiraiP?\b', '[Mirai](/mɪɹˈI/)'), (r'\bArup\b', '[Arup](/ˈɛɹəp/)'), (r'\bLouvre\b', '[Louvre](/lˈuvɹə/)'),
    (r'\bossifrage\b', '[ossifrage](/ˈɑsəfɹɪʤ/)'), (r'\bransomware\b', '[ransomware](/ɹˈænsəmwˌɛɹ/)'),
]

def speakable(t):
    for pat, rep in SAY:   # never rewrite inside a pronunciation that's already been set
        t = ''.join(p if p.startswith('[') and p.endswith('/)') else re.sub(pat, rep, p) for p in re.split(r'(\[[^\]]+\]\(/[^)]*/\))', t))
    return t

def shown(t):
    t = re.sub(r'\[([^\]]+)\]\(/[^)]*/\)', r'\1', t)
    return t.replace('I.T.', 'IT')

def parse(path):
    meta = {'match': [], 'term': [], 'faq': [], 'story': []}; chapters = []; body = False
    for raw in open(path, encoding='utf-8'):
        s = raw.strip()
        if not body:
            if s == '---': body = True; continue
            m = re.match(r'@(\w+)\s+(.*)', s)
            if not m: continue
            k, v = m.groups()
            if k in ('match', 'term', 'faq', 'story'): meta[k].append([p.strip() for p in v.split('::')])
            else: meta[k] = v
            continue
        if not s: continue
        if s.startswith('# '): chapters.append({'t': s[2:], 'lines': []}); continue
        m = re.match(r'([TJQ])([<>+-]*):\s+(.*)', s)
        assert m, f'{path}: cannot read line: {s[:80]}'
        chapters[-1]['lines'].append({'s': m.group(1), 'f': m.group(2), 'x': m.group(3)})
    nq = sum(1 for c in chapters for l in c['lines'] if l['s'] == 'Q')
    assert nq == len(meta['faq']), f"{path}: {nq} questions asked, {len(meta['faq'])} written answers"
    return meta, chapters

def chunks(v, text, limit=330):
    """Keep a line in one breath when it fits; otherwise split on sentences into even pieces."""
    ph = v.phon(speakable(text))
    if len(ph) <= limit: return [ph]
    sents = re.split(r'(?<=[.!?])\s+', text); n = int(np.ceil(len(ph) / limit)); goal = len(ph) / n; out = []; cur = ''
    for s in sents:
        t = (cur + ' ' + s).strip()
        if cur and len(v.phon(speakable(t))) > goal * 1.15: out.append(cur); cur = s
        else: cur = t
    out.append(cur)
    return [v.phon(speakable(c)) for c in out]

_hp = butter(2, 75, 'high', fs=SR, output='sos'); _air = butter(1, 5200, 'high', fs=SR, output='sos'); _mud = butter(2, [180, 340], 'band', fs=SR, output='sos')
def voice_chain(x):
    """Rumble out, a touch less boxiness, a touch more air, then match level line by line."""
    x = sosfilt(_hp, x); x = x - .16 * sosfilt(_mud, x) + .18 * sosfilt(_air, x)
    w = int(.4 * SR)
    if len(x) < w: r = np.sqrt((x ** 2).mean())
    else:
        e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'valid')[::int(.1 * SR)]); r = np.sqrt((e[e > e.max() * .25] ** 2).mean())
    x = x * (.085 / max(r, 1e-4))
    a = np.abs(x); env = np.maximum(a, .02); k = np.where(env > .28, (.28 + (env - .28) * .45) / env, 1.)  # soft knee on peaks
    return x * k

def room(seed=3):
    """A small, quiet room: a few early reflections and a short soft tail."""
    g = np.random.default_rng(seed); n = int(.22 * SR); ir = g.standard_normal(n) * np.exp(-np.arange(n) / (SR * .045))
    ir = sosfilt(butter(2, [250, 4200], 'band', fs=SR, output='sos'), ir); ir /= np.sqrt((ir ** 2).sum())
    out = ir * .055
    for ms, amp in ((7, .10), (13, .07), (21, .05), (31, .03)): out[int(ms * SR / 1000)] += amp
    return out

def take(v, l, cast, rng):
    voice, sp = cast; f = l['f']; words = len(l['x'].split())
    sp *= 1 + rng.uniform(-.02, .02)
    if '+' in f: sp *= 1.05
    if '-' in f: sp *= .93
    if l['x'].rstrip().endswith('?') and words < 12: sp *= 1.02
    parts = []
    for i, ph in enumerate(chunks(v, l['x'])):
        n = sum(c in VOCAB for c in ph); row = n if n >= 62 else int(min(62, max(n, 46 + rng.randint(-4, 5))))
        a = trim(v.raw(ph, voice, sp, row=row))
        if i: parts.append(np.zeros(int(rng.uniform(.2, .3) * SR), dtype=np.float32))
        parts.append(a)
    return voice_chain(np.concatenate(parts).astype(np.float64))

def gap(prev, l, rng):
    if prev is None: return 0
    if '<' in l['f']: return rng.uniform(-.06, .02)
    if '>' in l['f']: return rng.uniform(.75, .95)
    if l['s'] == 'Q': return rng.uniform(.5, .65)
    if prev['s'] == 'Q': return rng.uniform(.3, .42)
    if prev['s'] == l['s']: return rng.uniform(.32, .45)
    w = len(l['x'].split())
    if w <= 4: return rng.uniform(.1, .2)
    return rng.uniform(.16, .26) if prev['x'].rstrip().endswith('?') else rng.uniform(.2, .34)

def render(subject, ep, v):
    import music
    src = SCRIPTS / subject / f'{ep}.txt'; meta, chapters = parse(src)
    out = WORK / 'build' / subject; cache = WORK / 'cache'; out.mkdir(parents=True, exist_ok=True); cache.mkdir(exist_ok=True)
    rng = random.Random(f'{subject}-{ep}'); items = []; t = .25; q = 0; prev = None; chap = []; lines = []; faq_at = []; beds = []
    off = int(hashlib.md5(ep.encode()).hexdigest(), 16) % len(ASKERS)
    for ci, c in enumerate(chapters):
        intro = c['t'] == 'Intro'
        if ci:
            if intro: beds.append((t + .28, 'intro')); t += 2.6
            elif c['t'] == 'FAQ': beds.append((t + .3, 'sting')); t += 1.75
            elif chapters[ci - 1]['t'] == 'Intro': t += 1.0
            else: t += rng.uniform(.75, .95)
            prev = None
        chap.append({'t': 'Welcome' if intro else ('Questions people ask' if c['t'] == 'FAQ' else c['t']), 'at': round(t, 2)})
        for l in c['lines']:
            cast = CAST.get(l['s'])
            if l['s'] == 'Q': cast = ASKERS[(off + q) % len(ASKERS)]; q += 1
            key = hashlib.md5(json.dumps([l['x'], speakable(l['x']), cast, l['f'], subject, ep, 4]).encode()).hexdigest(); f = cache / f'{key}.npy'
            lr = random.Random(key)
            a = np.load(f) if f.exists() else take(v, l, cast, lr)
            if not f.exists(): np.save(f, a.astype(np.float32))
            t += gap(prev, l, rng); items.append((t, a))
            lines.append({'s': l['s'], 'x': shown(l['x']), 'a': round(t, 2), 'b': round(t + len(a) / SR, 2), 'c': ci})
            if l['s'] == 'Q': faq_at.append(round(t, 2))
            t += len(a) / SR; prev = l
    beds.append((t - .35, 'outro')); total = t + 5.2
    mix = np.zeros(int(total * SR) + SR)
    for at, a in items: i = int(at * SR); mix[i:i + len(a)] += a
    mix += fftconvolve(mix, room())[:len(mix)]
    for at, kind in beds:
        b = music.bed(kind, ep); i = int(at * SR); n = min(len(b), len(mix) - i); mix[i:i + n] += b[:n]
    mix = mix[:int(total * SR)]; pk = np.abs(mix).max(); mix = mix * (.89 / pk) if pk > .89 else mix
    sf.write(out / f'{ep}.wav', mix.astype(np.float32), SR)
    info = {'meta': meta, 'dur': round(total, 2), 'chapters': chap, 'lines': lines, 'faq_at': faq_at}
    json.dump(info, open(out / f'{ep}.json', 'w'), ensure_ascii=False)
    words = sum(len(l['x'].split()) for l in lines)
    print(f"{subject} {ep}: {total/60:.1f} min, {words} words, {words/(total/60):.0f} wpm, {len(lines)} lines", flush=True)

from kokoro_onnx.config import DEFAULT_VOCAB as VOCAB
if __name__ == '__main__':
    subject, eps = sys.argv[1], sys.argv[2:]
    v = Voice(2)
    for e in eps: render(subject, e, v)
