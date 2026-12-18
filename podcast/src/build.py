#!/usr/bin/env python3
"""Builds the Passing Period site from the recordings.

  python3 src/build.py          levels and encodes new recordings, writes data, feed and offline list
  python3 src/build.py --art    also redraws icons, cover and lock-screen art (needs Playwright)

Recordings come from $PP_WORK/build/<class>/ (see src/studio/README.md). Nothing in the site folder is edited by hand
except what lives in src/app, src/scripts and src/classes.json."""
import json, os, re, sys, glob, shutil, hashlib, subprocess, pathlib, datetime, html
SRC = pathlib.Path(__file__).resolve().parent; SITE = SRC.parent; WORK = pathlib.Path(os.environ.get('PP_WORK', pathlib.Path.home() / 'pp-work'))
sha = lambda b, n=8: hashlib.sha256(b).hexdigest()[:n]
conf = json.load(open(SRC / 'classes.json', encoding='utf-8'))

def encode(cid, ep, title, name, i):
    wav, mp3 = WORK / 'build' / cid / f'{ep}.wav', WORK / 'out' / cid / f'{ep}.mp3'; mp3.parent.mkdir(parents=True, exist_ok=True)
    if not mp3.exists() or mp3.stat().st_mtime < wav.stat().st_mtime: subprocess.run([str(SRC / 'studio' / 'master.sh'), str(wav), str(mp3), title, f'Passing Period: {name}', str(i)], check=True)
    return mp3
def seconds(p): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)]))

def build_class(c):
    cid = c['id']; eps = []; detail = {}; keep = set(); (SITE / 'audio' / cid).mkdir(parents=True, exist_ok=True)
    ids = sorted((p.stem for p in (SRC / 'scripts' / cid).glob('*.txt')), key=lambda s: [int(x) for x in s.split('.')])
    for i, ep in enumerate(ids):
        rec = WORK / 'build' / cid / f'{ep}.json'
        if not rec.exists(): print(f'  {cid} {ep}: not recorded yet, left out'); continue
        d = json.load(open(rec, encoding='utf-8')); m = d['meta']; mp3 = encode(cid, ep, m['title'], c['name'], i + 1); raw = mp3.read_bytes(); name = f'{ep}-{sha(raw)}.mp3'; keep.add(name)
        out = SITE / 'audio' / cid / name
        if not out.exists(): shutil.copy(mp3, out)
        lines = c['flyers'].get(ep, m['title']).split('/'); assert ' '.join(lines) == m['title'], f"{ep}: flyer says {' '.join(lines)!r}, title is {m['title']!r}"
        eps.append({'id': ep, 'u': int(ep.split('.')[0]), 'title': m['title'], 'lines': lines, 'topic': m['topic'], 'desc': m['desc'], 'dur': round(seconds(mp3), 2), 'src': f'audio/{cid}/{name}', 'size': len(raw), 'art': f'art/{cid}-{ep}.png'})
        detail[ep] = {'ch': [[x['t'], x['at']] for x in d['chapters']], 'lines': [[l['s'], l['a'], l['b'], l['c'], l['x']] for l in d['lines']], 'match': m['match'], 'terms': m['term'],
                      'faq': [[f[0], f[1], t] for f, t in zip(m['faq'], d['faq_at'])], 'story': (m['story'][0] + [''])[:3] if m['story'] else None}
    for p in (SITE / 'audio' / cid).glob('*.mp3'):
        if p.name not in keep: p.unlink()
    blob = json.dumps(detail, ensure_ascii=False, separators=(',', ':')).encode(); (SITE / 'data').mkdir(exist_ok=True); (SITE / 'data' / f'{cid}.json').write_bytes(blob)
    out = {k: c[k] for k in ('id', 'name', 'live', 'feed', 'practice', 'about', 'units') if k in c}; out.update(v=sha(blob), eps=eps); feed(c, eps); return out

def feed(c, eps):
    site = conf['site']; x = html.escape; stamp = SRC / 'scripts' / c['id'] / 'published.json'; dates = json.load(open(stamp)) if stamp.exists() else {}
    now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0)
    for i, e in enumerate(eps): dates.setdefault(e['id'], (now - datetime.timedelta(minutes=len(eps) - i)).isoformat())
    json.dump(dates, open(stamp, 'w'), indent=1); rfc = lambda s: datetime.datetime.fromisoformat(s).strftime('%a, %d %b %Y %H:%M:%S +0000'); items = ''
    for e in eps: items += f"""
  <item><title>{x(e['title'])}</title><guid isPermaLink="false">passing-period-{c['id']}-{e['id']}</guid><pubDate>{rfc(dates[e['id']])}</pubDate>
   <description>{x(e['desc'])} {x(c['name'])} {e['id']}: {x(e['topic'])}.</description><link>{site}#/{c['id']}/{e['id']}</link>
   <enclosure url="{site}{e['src']}" length="{e['size']}" type="audio/mpeg"/><itunes:duration>{round(e['dur'])}</itunes:duration><itunes:season>{e['u']}</itunes:season><itunes:episode>{int(e['id'].split('.')[1])}</itunes:episode><itunes:episodeType>full</itunes:episodeType><itunes:explicit>false</itunes:explicit></item>"""
    (SITE / c['feed']).write_text(f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">
 <channel><title>Passing Period: {x(c['name'])}</title><link>{site}</link><language>en-us</language><atom:link href="{site}{c['feed']}" rel="self" type="application/rss+xml"/>
  <description>{x(c['name'])}, explained simply. {x(c['about'])} Voices are computer-made.</description>
  <itunes:author>Passing Period</itunes:author><itunes:type>serial</itunes:type><itunes:explicit>false</itunes:explicit><itunes:block>Yes</itunes:block><itunes:category text="Education"><itunes:category text="Courses"/></itunes:category><itunes:image href="{site}cover-{c['id']}.png"/>{items}
 </channel>
</rss>
""", encoding='utf-8')

def slim(p, n=48):
    from PIL import Image
    Image.open(p).convert('RGB').quantize(n, dither=Image.Dither.NONE).save(p, optimize=True)

def art():
    """Icons, cover and one square flyer per episode, drawn by the app itself in a browser."""
    import http.server, threading, functools
    from playwright.sync_api import sync_playwright
    (SITE / 'art').mkdir(exist_ok=True); h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(SITE)); h.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{srv.server_port}/'
    dial = lambda s: f'<svg width="{s}" height="{s}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.6" fill="#fff" stroke="#000" stroke-width="2"/>' + ''.join(f'<path d="M12 3.1v{1.7 if k % 3 == 0 else .9}" stroke="#000" stroke-width="{.75 if k % 3 == 0 else .5}" transform="rotate({k*30} 12 12)"/>' for k in range(12)) + '<path d="M12 12V2.6A9.4 9.4 0 0 1 16.7 3.86Z" fill="#d81e2c"/><path d="M12 12V5.4M12 12l4 2.3" stroke="#000" stroke-width="1.7" stroke-linecap="round" fill="none"/><circle cx="12" cy="12" r="1.15" fill="#000"/></svg>'
    with sync_playwright() as p:
        b = p.chromium.launch(**({'executable_path': os.environ['PP_CHROME']} if os.environ.get('PP_CHROME') else {})); pg = b.new_page(viewport={'width': 512, 'height': 512})
        for name, size, k in (('icon-180', 180, .8), ('icon-192', 192, .8), ('icon-512', 512, .8), ('icon-maskable-512', 512, .62)):
            pg.set_viewport_size({'width': size, 'height': size}); pg.set_content(f'<body style="margin:0;height:100vh;display:grid;place-items:center;background:#ffe04a">{dial(round(size*k))}'); pg.screenshot(path=str(SITE / f'{name}.png')); slim(SITE / f'{name}.png', 64)
        for c in conf['classes']:
            if not c['live']: continue
            pg.set_viewport_size({'width': 1400, 'height': 1400}); pg.goto(base + 'index.html#/settings'); pg.wait_for_selector('html[data-ready]')
            pg.evaluate("""([d,n])=>{document.body.innerHTML=`<div style="width:1400px;height:1400px;background:#ffe04a;color:#000;padding:90px;display:flex;flex-direction:column;font-family:Archivo"><div style="font-weight:850;font-size:262px;line-height:.9;letter-spacing:-.025em;margin:-14px 0 0 -10px">Passing<br>Period</div><div style="margin:auto auto auto 0">${d}</div><div style="font-weight:800;font-size:96px;letter-spacing:-.015em;line-height:1">${n}</div></div>`;document.body.style.padding=0}""", [dial(560), c['name']]); pg.wait_for_timeout(300); pg.screenshot(path=str(SITE / f"cover-{c['id']}.png"))
            pg.set_viewport_size({'width': 512, 'height': 512})
            for e in next(k for k in json.load(open(SITE / 'data' / 'classes.json'))['classes'] if k['id'] == c['id'])['eps']:
                key = f"{c['id']}/{e['id']}"; pg.goto('about:blank'); pg.goto(base + f'index.html#/flyer/{key}'); pg.wait_for_selector(f'body[data-ready="{key}"]'); pg.locator('.flyer').screenshot(path=str(SITE / e['art'])); slim(SITE / e['art'])
        b.close()
    srv.shutdown()

if __name__ == '__main__':
    for f in (SRC / 'app').iterdir():
        if f.name != 'sw.js': shutil.copy(f, SITE / f.name)
    data = {'show': conf['show'], 'tagline': conf['tagline'], 'classes': [build_class(c) if c['live'] else c for c in conf['classes']]}; (SITE / 'data').mkdir(exist_ok=True)
    json.dump(data, open(SITE / 'data' / 'classes.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    if '--art' in sys.argv: art()
    files = ['index.html', 'app.css', 'app.js', 'archivo.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'] + [f'data/{p.name}' for p in sorted((SITE / 'data').glob('*.json'))] + [e['art'] for c in data['classes'] if c['live'] for e in c['eps'] if (SITE / e['art']).exists()]
    v = hashlib.sha256((SRC / 'app' / 'sw.js').read_bytes()); [v.update((SITE / f).read_bytes()) for f in files if (SITE / f).exists()]
    (SITE / 'sw.js').write_text((SRC / 'app' / 'sw.js').read_text().replace('__VERSION__', v.hexdigest()[:12]).replace('__FILES__', json.dumps(['./'] + files)))
    for c in data['classes']:
        if c['live']: print(f"{c['name']}: {len(c['eps'])} episodes, {sum(e['dur'] for e in c['eps'])/60:.0f} min, {sum(e['size'] for e in c['eps'])/1048576:.1f} MB")
