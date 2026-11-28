/* Auto-import from the GSPro export folder (backlog b08). In the Pin High app installed on the GSPro PC, choose the
   folder GSPro's Export CSV writes to once; while the app is open it checks that folder every 15 seconds and imports
   each new CSV with the usual checks (golfer by club speed, sessions already saved skipped, original lines kept),
   exactly like a dropped file. Files already in the folder when it is chosen are left alone unless asked.
   Reading files needs the desktop app's "full-access" permission, which the person allows with a click; the desktop
   app asks again after each newly published version, so the watch pauses until then and says so. The folder and the
   list of files already handled are kept on this computer only. */
(function () {
  'use strict';
  if (!window.WB || !window.dash) return;
  const KEY = 'wb-watch', EVERY = 15000, SETTLE = 8000, MAXLOG = 20, MAXBYTES = 20e6, BATCH = 10;
  let mem = null, timer = null, box = null;
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v) return v; } catch (e) { /* memory copy below */ } return mem; };
  const keep = (v) => { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* kept in memory for this session */ } };
  const cfg = () => { const v = load() || {}; return {path: typeof v.path === 'string' ? v.path : '', on: !!v.on, seen: v.seen && typeof v.seen === 'object' ? v.seen : {}, log: Array.isArray(v.log) ? v.log : []}; };
  const S = {fs: false, perm: 'unknown', platform: '', last: null, busy: false, err: '', browse: null};
  const isCsv = (n) => /\.(csv|tsv)$/i.test(n) && !/^[.~]/.test(n);
  const sig = (f) => f.mtime + ':' + f.size;
  const join = (a, b) => (/[\\/]$/.test(a) ? a + b : a + '/' + b);
  const drive = (t) => /^[A-Za-z]:$/.test(t);
  function up(p) {
    const t = String(p).replace(/[\\/]+$/, '');
    if (!t) return '/';
    if (t === '~') return '~';
    if (drive(t)) return t + '/';
    const i = Math.max(t.lastIndexOf('/'), t.lastIndexOf('\\'));
    if (i < 0) return '~';
    const h = t.slice(0, i);
    return drive(h) ? h + '/' : h || '/';
  }
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const button = (text, fn, cls) => { const b = el('button', 'wb-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const clock = (ms) => new Date(ms).toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'});
  const msgOf = (e) => String((e && e.message) || e || '').slice(0, 120);

  async function desk() {
    try { const d = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('desktop') : null; return d && d.fs ? d : null; } catch (e) { return null; }
  }
  async function permOf(d) { try { return await d.permissions.state('full-access'); } catch (e) { return 'unavailable'; } }
  async function listCsv(d, path) {
    const out = [];
    for (const e of await d.fs.readdir(path)) {
      if (!e.isFile || !isCsv(e.name)) continue;
      try { const st = await d.fs.stat(join(path, e.name)); out.push({name: e.name, full: join(path, e.name), size: st.size, mtime: Math.round(st.mtimeMs)}); } catch (x) { /* gone meanwhile */ }
    }
    return out;
  }
  function addLog(c, file, text) {
    const last = c.log[0];
    if (last && last.file === file && last.text === text) { last.at = Date.now(); return; }
    c.log.unshift({at: Date.now(), file: String(file).slice(0, 200), text: String(text).slice(0, 200)});
    c.log = c.log.slice(0, MAXLOG);
  }

  /* Hand new files to the import, then save; a file counts as done only when its save fully went through. */
  function importList(c, list) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => { if (!settled) { settled = true; resolve(); } };
      const names = list.map((x) => x.f.name).join(', ');
      const started = WB.csv.start('auto', null, list.map((x) => x.file), {via: 'watch', onReady: async () => {
        try {
          const I = WB.csv.state, n = I.sessions.length, dups = I.sessions.filter((s) => s.dup && !s.attachTo).length;
          const r = await WB.csv.save();
          if (r && !r.failed) {
            list.forEach((x) => { c.seen[x.f.name] = sig(x.f); });
            const who = Object.entries(r.counts || {}).map(([g, k]) => WB.csv.golferName(g) + ' ' + k).join(', ');
            addLog(c, names, r.ok ? `Saved ${r.ok} session${r.ok === 1 ? '' : 's'}${who ? ' (' + who + ')' : ''}${dups ? `; ${dups} already saved` : ''}.` : n ? 'Already saved: nothing new.' : 'No shots found in the file.');
            if (!r.ok) WB.csv.clear();
          } else {
            addLog(c, names, 'Not saved yet; it tries again at the next check.');
            WB.csv.clear();
          }
        } catch (e) { S.err = msgOf(e); WB.csv.clear(); }
        finish();
      }});
      if (started === false) finish();
      setTimeout(finish, 120000);
    });
  }

  async function poll() {
    const c = cfg();
    if (S.busy || !c.on || !c.path) return;
    const d = await desk();
    S.fs = !!d;
    if (!d) { draw(); return; }
    S.perm = await permOf(d);
    if (S.perm !== 'granted') { draw(); return; }
    const I = WB.csv && WB.csv.state;
    if (!I || I.busy || I.reading || I.files.length || WB.canWrite === false) { draw(); return; }  /* an import is open on screen: next check */
    S.busy = true; S.err = '';
    try {
      const files = await listCsv(d, c.path), now = Date.now();
      S.last = now;
      const fresh = files.filter((f) => c.seen[f.name] !== sig(f) && f.size > 0 && now - f.mtime > SETTLE).sort((a, b) => a.mtime - b.mtime).slice(0, BATCH);
      const list = [];
      for (const f of fresh) {
        if (f.size > MAXBYTES) { c.seen[f.name] = sig(f); addLog(c, f.name, 'Over 20 MB: export a shorter range of dates.'); continue; }
        try { const text = await d.fs.readFile(f.full, 'utf8'); list.push({f, file: {name: f.name, lastModified: f.mtime, size: f.size, text: () => Promise.resolve(text)}}); }
        catch (x) { addLog(c, f.name, 'Couldn’t be read yet: ' + msgOf(x)); }
      }
      if (list.length) await importList(c, list);
      keep(c);
    } catch (e) { S.err = msgOf(e); }
    S.busy = false;
    draw();
  }
  function schedule() {
    if (timer) { clearInterval(timer); timer = null; }
    const c = cfg();
    if (c.on && c.path) timer = setInterval(poll, EVERY);
  }

  /* Actions, each from a click: the permission dialog may only open from one. */
  async function allow() {
    const d = await desk();
    if (!d) return;
    try { const r = await d.permissions.request(['full-access']); S.perm = r['full-access']; } catch (e) { S.err = msgOf(e); }
    draw();
    if (S.perm === 'granted') poll();
  }
  async function manage() { const d = await desk(); if (!d) return; try { await d.permissions.manage(); } catch (e) { /* closed */ } S.perm = await permOf(d); draw(); }
  async function browseTo(path) {
    const d = await desk();
    if (!d) return;
    if (S.perm !== 'granted') { S.perm = await permOf(d); if (S.perm !== 'granted') { await allow(); if (S.perm !== 'granted') return; } }
    try {
      const ents = await d.fs.readdir(path);
      const dirs = ents.filter((e) => e.isDirectory && !/^[.$]/.test(e.name)).map((e) => e.name).sort((a, b) => a.localeCompare(b));
      S.browse = {path, dirs: dirs.slice(0, 300), more: Math.max(0, dirs.length - 300), csv: ents.filter((e) => e.isFile && isCsv(e.name)).length, err: ''};
    } catch (e) { S.browse = Object.assign({path, dirs: [], more: 0, csv: 0}, S.browse || {}, {err: 'Can’t open ' + path + ': ' + msgOf(e)}); }
    draw();
  }
  async function watchHere(importExisting) {
    const d = await desk();
    if (!d || !S.browse || S.browse.err) return;
    const c = cfg();
    c.path = S.browse.path; c.on = true; c.seen = {};
    try { if (!importExisting) (await listCsv(d, c.path)).forEach((f) => { c.seen[f.name] = sig(f); }); } catch (e) { S.err = msgOf(e); }
    addLog(c, c.path, importExisting ? 'Watching; importing the files already here.' : 'Watching for new files.');
    keep(c);
    S.browse = null;
    schedule(); draw();
    await poll();
  }
  function stop() { const c = cfg(); c.on = false; keep(c); schedule(); draw(); }
  async function resume() { const c = cfg(); if (!c.path) return; c.on = true; keep(c); schedule(); draw(); await poll(); }

  function draw() { if (box) render(box); }
  function render(b) {
    b.replaceChildren();
    const c = cfg();
    b.append(el('h3', '', 'Watch the GSPro export folder'));
    if (!S.fs) {
      b.append(el('p', 'wb-note', 'In the Pin High app installed on the GSPro PC, this watches the folder GSPro exports to and imports each new file by itself. Install the app from the Claude desktop app on that PC, open it, and choose the folder here.'));
      return;
    }
    b.append(el('p', 'wb-watch-st', !c.path ? 'No folder chosen yet.' : (c.on ? 'Watching ' : 'Not watching ') + c.path + (c.on && S.last ? ` · last checked ${clock(S.last)}` : '')));
    if (c.on && c.path && S.perm === 'prompt') { b.append(el('p', 'wb-msg wb-warnc', 'Paused: reading the folder needs your OK on this version of the app. It asks again after each update.')); b.append(button('Allow and keep watching', allow, 'wb-btn-main')); }
    else if (S.perm === 'denied') { b.append(el('p', 'wb-msg wb-badc', 'File access is turned off for this app, so it can’t read the folder.')); b.append(button('Turn file access on', manage)); }
    else if (S.perm === 'unavailable') b.append(el('p', 'wb-msg wb-badc', 'File access isn’t available in this window. Open the installed Pin High app on the GSPro PC.'));
    if (S.err) b.append(el('p', 'wb-msg wb-badc', 'Last check failed: ' + S.err));
    const acts = el('div', 'wb-actions');
    acts.append(button(c.path ? 'Choose another folder' : 'Choose the folder to watch', () => browseTo(c.path || '~/Documents'), c.path ? '' : 'wb-btn-main'));
    if (c.path) acts.append(c.on ? button('Stop watching', stop) : button('Start watching', resume));
    if (c.path && c.on && S.perm === 'granted') acts.append(button('Check now', () => poll()));
    b.append(acts);
    if (S.browse) renderBrowse(b);
    if (c.log.length) {
      const ul = el('ul', 'wb-watch-log');
      c.log.slice(0, 6).forEach((x) => { const li = el('li'); li.append(el('span', 'wb-sub', clock(x.at) + ' · '), el('span', 'wb-watch-file', x.file), el('span', '', ' · ' + x.text)); ul.append(li); });
      b.append(ul);
    }
    b.append(el('p', 'wb-note', 'Checks every 15 seconds while this app is open. A new file is imported like a dropped one: each session goes to a golfer by club speed, and sessions already saved are skipped. The folder is remembered on this computer only.'));
  }
  function renderBrowse(b) {
    const B = S.browse, w = el('div', 'wb-browse');
    w.append(el('p', 'wb-browse-path', B.path));
    const roots = el('div', 'wb-browse-roots');
    [['Home', '~'], ['Documents', '~/Documents'], ['Desktop', '~/Desktop'], ['Downloads', '~/Downloads']].concat(S.platform === 'win32' ? [['C:', 'C:/'], ['D:', 'D:/']] : [])
      .forEach(([l, p]) => roots.append(button(l, () => browseTo(p), 'wb-btn-sm')));
    roots.append(button('Up one folder', () => browseTo(up(B.path)), 'wb-btn-sm'));
    w.append(roots);
    if (B.err) w.append(el('p', 'wb-msg wb-badc', B.err));
    w.append(el('p', 'wb-sub', `${B.csv} CSV file${B.csv === 1 ? '' : 's'} in this folder.${B.more ? ` ${B.more} more folders aren’t listed.` : ''}`));
    const ul = el('ul', 'wb-browse-list');
    B.dirs.forEach((n) => { const li = el('li'); li.append(button(n, () => browseTo(join(B.path, n)), 'wb-browse-dir')); ul.append(li); });
    if (!B.dirs.length) ul.append(el('li', 'wb-note', 'No folders inside.'));
    w.append(ul);
    const acts = el('div', 'wb-actions');
    if (!B.err) acts.append(button('Watch this folder', () => watchHere(false), 'wb-btn-main'));
    if (!B.err && B.csv) acts.append(button(`Watch it and import the ${B.csv} already here`, () => watchHere(true)));
    acts.append(button('Cancel', () => { S.browse = null; draw(); }));
    w.append(acts);
    b.append(w);
  }
  dash.draw('watch', (b) => { box = b; render(b); });

  async function refresh() {
    const d = await desk();
    S.fs = !!d;
    if (d) {
      try { S.platform = await d.os.platform(); } catch (e) { S.platform = ''; }
      S.perm = await permOf(d);
    }
    schedule();
    draw();
    if (d && S.perm === 'granted' && cfg().on) await poll();
  }
  WB.watch = {poll, refresh, browseTo, watchHere, stop, resume, cfg, state: S};
  refresh();
})();
