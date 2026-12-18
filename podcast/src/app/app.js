/* Passing Period: the app. No libraries. Content comes from data/classes.json and data/<class>.json, which src/build.py writes. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const audio = $('#audio'), view = $('#view'), side = $('#side'), deck = $('#deck');
const ICON = {
  play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 1.8v16.4L18 10z"/></svg>',
  pause: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2h4.4v16H4zM11.6 2H16v16h-4.4z"/></svg>',
  back: '<svg viewBox="0 0 34 34" fill="none" stroke="#000" stroke-width="2.6" aria-hidden="true"><path d="M8.2 9.4A12.2 12.2 0 1 0 17 5.4h-4"/><path d="M17.4.8 12.6 5.4l4.8 4.6"/><text x="17.2" y="22" font-size="11" font-weight="800" font-family="Archivo,Arial" fill="#000" stroke="none" text-anchor="middle">15</text></svg>',
  fwd: '<svg viewBox="0 0 34 34" fill="none" stroke="#000" stroke-width="2.6" aria-hidden="true"><path d="M25.8 9.4A12.2 12.2 0 1 1 17 5.4h4"/><path d="M16.6.8l4.8 4.6-4.8 4.6"/><text x="16.8" y="22" font-size="11" font-weight="800" font-family="Archivo,Arial" fill="#000" stroke="none" text-anchor="middle">30</text></svg>'};

/* ---- what this device remembers ---- */
const KEY = 'passing-period-v1';
let mem = {eps: {}, rate: 1, auto: true, last: null};
try { mem = Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
const prog = id => mem.eps[id] || {p: 0, done: false};

/* ---- content ---- */
let show = null; const detail = {}, ALL = [];        // ALL: every recorded episode, in order
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }
async function boot() {
  show = await getJSON('data/classes.json');
  for (const c of show.classes) if (c.live) for (const e of c.eps) { e.c = c; e.key = c.id + '/' + e.id; e.unit = c.units.find(u => u.n === e.u); ALL.push(e); }
}
const find = key => ALL.find(e => e.key === key);
const load = async c => detail[c.id] || (detail[c.id] = await getJSON('data/' + c.id + '.json?v=' + c.v));
const paper = e => `--paper:var(--${e.unit.paper})`;

/* ---- words for time ---- */
const hms = s => { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };
const mins = s => Math.max(1, Math.round(s / 60)) + ' min';
const longMins = s => { const m = Math.round(s / 60), h = Math.floor(m / 60); return h ? h + ' hr' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min'; };
const left = e => { const g = prog(e.key); return g.done ? 0 : e.dur - g.p; };
const started = e => { const g = prog(e.key); return !g.done && g.p > 8; };
function clock(e) {
  const g = prog(e.key), r = 8.9;
  if (g.done) return '<svg viewBox="0 0 24 24" role="img" aria-label="Heard"><circle cx="12" cy="12" r="11" fill="var(--ink)"/><path d="m7.2 12.4 3.3 3.3 6.4-7" fill="none" stroke="var(--wall)" stroke-width="2.4"/></svg>';
  const a = Math.min(.999, g.p / e.dur) * 2 * Math.PI, x = 12 + r * Math.sin(a), y = 12 - r * Math.cos(a);
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="var(--ink)" stroke-width="2"/>${started(e) ? `<path d="M12 12V${12 - r}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z" fill="var(--hand)"/>` : '<path d="M12 12V5.4M12 12l3.8 2.2" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round" fill="none"/>'}</svg>`;
}

/* ---- titles set to fill the sheet ---- */
const fitHTML = e => `<h1 class="fit" aria-label="${esc(e.title)}">${e.lines.map(l => `<span aria-hidden="true">${esc(l)}</span>`).join('')}</h1>`;
async function fit(root = document) {
  try { await document.fonts.load('850 60px Archivo'); } catch (e) {}
  for (const h of $$('.fit', root)) {
    const W = h.clientWidth; if (!W) continue; const max = Math.min(W * .235, 176), min = W * .1;
    for (const s of h.children) {
      const set = (px, st) => { s.style.fontSize = px + 'px'; s.style.fontStretch = st + '%'; return s.getBoundingClientRect().width; };
      let st = 100, px = 100 * W / set(100, st);
      if (px > max) { let lo = 100, hi = 125; st = 125; px = max; if (set(max, 125) > W) { for (let i = 0; i < 7; i++) { st = (lo + hi) / 2; set(max, st) > W ? hi = st : lo = st; } st = lo; } }
      else if (px < min) { st = 72; px = 100 * W / set(100, st); }
      const w = set(px, st); if (px < max || w > W) set(px * Math.min(1, W / w) * .997, st);
    }
    h.style.minHeight = '0';
  }
}

/* ---- player ---- */
let cur = null, wantAt = null, lineAt = -1, chAt = -1, scrubbing = false, follow = true, ownScroll = 0;
const saved = new Set(); const saving = {};
const AUDIO = 'pperiod-audio', canSave = 'caches' in window;
const onPage = () => cur && route().key === cur.key;
const ready = {};   // saved episodes held as files, for devices whose player skips the offline helper
const prep = async e => { if (ready[e.key] || !saved.has(e.key)) return; try { const r = await (await caches.open(AUDIO)).match(e.src); if (r) ready[e.key] = URL.createObjectURL(await r.blob()); } catch (x) {} };
function setSrc(e) { audio.src = ready[e.key] || (saved.has(e.key) && navigator.serviceWorker && navigator.serviceWorker.controller ? e.src.replace(/^audio\//, 'saved/') : e.src); }
async function start(key, at) {
  const e = find(key); if (!e) return;
  if (!cur || cur.key !== key) {
    stash(); cur = e; lineAt = chAt = -1; mem.last = key; setSrc(e);
    const g = prog(key); if (at == null) at = !g.done && g.p > 8 && g.p < e.dur - 12 ? Math.max(0, g.p - 2) : 0;
  }
  if (at != null) seek(at);
  audio.defaultPlaybackRate = audio.playbackRate = mem.rate; follow = true;
  const p = audio.play(); if (p) p.catch(err => { if (err.name === 'NotSupportedError') trouble(); });
  session(); drawDeck(); if (!detail[e.c.id]) load(e.c).then(() => { tick(true); drawDeck(); }).catch(() => {});
}
function seek(t) { t = Math.max(0, Math.min(t, cur.dur - .3)); if (audio.readyState >= 1) { audio.currentTime = t; wantAt = null; } else wantAt = t; const g = mem.eps[cur.key] = prog(cur.key); g.p = t; tick(true); }
const toggle = () => { if (!cur) return; if (audio.paused) start(cur.key); else audio.pause(); };
const skip = d => { if (cur) seek((wantAt != null ? wantAt : audio.currentTime) + d); };
function stash() { if (!cur) return; const t = wantAt != null ? wantAt : audio.currentTime, g = mem.eps[cur.key] = prog(cur.key); if (t > 1 || !g.done) g.p = t; if (t > cur.dur - 8) { g.done = true; g.p = 0; } g.t = Date.now(); keep(); }
async function trouble() {
  if (!cur) return;
  if (saved.has(cur.key) && !String(audio.src).startsWith('blob:')) {
    const e = cur, at = prog(e.key).p; await prep(e);
    if (ready[e.key] && cur === e) { mem.files = true; keep(); audio.src = ready[e.key]; wantAt = at; audio.defaultPlaybackRate = mem.rate; try { await audio.play(); } catch (x) { toast('Tap play once more.'); } drawDeck(); return; }
  }
  toast(navigator.onLine === false ? "You're offline, and this episode isn't saved on this device." : "The audio didn't load. Check your connection, then press play again."); cur && drawDeck();
}
audio.addEventListener('loadedmetadata', () => { if (wantAt != null) { audio.currentTime = wantAt; wantAt = null; } audio.playbackRate = mem.rate; });
audio.addEventListener('timeupdate', () => tick());
audio.addEventListener('error', () => { if (audio.getAttribute('src')) trouble(); });
for (const ev of ['play', 'pause', 'playing']) audio.addEventListener(ev, () => { if (ev === 'pause') stash(); drawDeck(); marks(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing'; });
audio.addEventListener('ended', () => {
  const e = cur, g = mem.eps[e.key] = prog(e.key); g.done = true; g.p = 0; g.t = Date.now(); keep();
  const n = ALL[ALL.indexOf(e) + 1]; if (mem.auto && n && n.c === e.c) { const was = onPage(); start(n.key, 0); if (was) location.hash = '#/' + n.key; else drawDeck(); } else { drawDeck(); marks(); }
});
addEventListener('pagehide', stash); document.addEventListener('visibilitychange', () => { if (document.hidden) stash(); else tick(true); });
function session() {
  if (!('mediaSession' in navigator) || !cur) return; const m = navigator.mediaSession;
  m.metadata = new MediaMetadata({title: cur.title, artist: 'Passing Period', album: cur.c.name + ' ' + cur.id, artwork: [{src: new URL(cur.art, location.href).href, sizes: '512x512', type: 'image/png'}]});
  const on = (a, f) => { try { m.setActionHandler(a, f); } catch (e) {} };
  on('play', () => start(cur.key)); on('pause', () => audio.pause()); on('seekbackward', () => skip(-15)); on('seekforward', () => skip(30)); on('seekto', d => seek(d.seekTime));
}
let lastPos = 0;
function tick(force) {
  if (!cur) return; const t = wantAt != null ? wantAt : audio.currentTime, d = detail[cur.c.id] && detail[cur.c.id][cur.id];
  if (!audio.paused) { const g = mem.eps[cur.key] = prog(cur.key); if (g.done && t > 5) g.done = false; g.p = t; if (Math.abs(t - lastPos) > 5) { lastPos = t; stash(); try { navigator.mediaSession.setPositionState({duration: cur.dur, playbackRate: audio.playbackRate, position: Math.min(t, cur.dur)}); } catch (e) {} } }
  const L = $('.line i', deck); if (L) L.style.width = 100 * t / cur.dur + '%';
  const r = $('.scrub input', deck); if (r && !scrubbing) { r.value = t; r.setAttribute('aria-valuetext', hms(t) + ' of ' + hms(cur.dur)); }
  const a = $('[data-t=at]', deck), b = $('[data-t=left]', deck); if (a && !scrubbing) a.textContent = hms(t); if (b && !scrubbing) b.textContent = '-' + hms(cur.dur - t);
  if (!d) return;
  let c = 0; d.ch.forEach((x, i) => { if (t >= x[1] - .05) c = i; }); if (c !== chAt || force) { chAt = c; $$('[data-t=ch]', deck).forEach(x => x.textContent = d.ch[c][0]); }
  if (!onPage()) return; const els = $$('.ln', view); if (!els.length) return;
  let i = -1; for (let k = 0; k < d.lines.length; k++) if (t >= d.lines[k][1] - .08) i = k; else break;
  if (i !== lineAt || force) { lineAt = i; els.forEach((x, k) => x.classList.toggle('on', k === i)); if (i >= 0 && follow && !audio.paused) reveal(els[i]); }
  nowBtn();
}
function reveal(el) { const b = el.getBoundingClientRect(), H = innerHeight - deck.offsetHeight; if (b.top > 90 && b.bottom < H * .72) return; ownScroll = Date.now(); scrollTo({top: scrollY + b.top - H * .32, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); }
function nowBtn() { let n = $('.now'); const need = onPage() && !audio.paused && !follow && $('.ln', view) && !$('.panel').hidden; if (need && !n) { n = document.createElement('button'); n.className = 'now'; n.dataset.do = 'now'; n.textContent = "Back to what they're saying"; document.body.append(n); } else if (!need && n) n.remove(); }
for (const ev of ['wheel', 'touchmove']) addEventListener(ev, e => { if (e.target.closest && e.target.closest('#deck,#side')) return; follow = false; nowBtn(); }, {passive: true});

/* ---- the deck at the bottom ---- */
function drawDeck() {
  if (!cur) { deck.hidden = true; return; } deck.hidden = false; deck.style.cssText = paper(cur);
  const pp = `<button class="pp" data-do="toggle" aria-label="${audio.paused ? 'Play' : 'Pause'}">${audio.paused ? ICON.play : ICON.pause}</button>`, full = onPage(), d = detail[cur.c.id] && detail[cur.c.id][cur.id], t = wantAt != null ? wantAt : audio.currentTime;
  if (full && $('.full', deck) && deck.dataset.k === cur.key + !!d) { $('.ctl .pp', deck).outerHTML = pp; tick(true); size(); return; }
  deck.dataset.k = cur.key + !!d;
  deck.innerHTML = full ? `<div class="in full"><div class="scrub"><div class="ticks">${d ? d.ch.slice(1).map(c => `<i style="left:calc(11px + (100% - 22px)*${(c[1] / cur.dur).toFixed(4)})"></i>`).join('') : ''}</div><input type="range" min="0" max="${cur.dur}" step="1" value="${t}" aria-label="Position in the episode"></div>
    <div class="times"><span data-t="at">${hms(t)}</span><span data-t="ch"></span><span data-t="left">-${hms(cur.dur - t)}</span></div>
    <div class="ctl"><button class="sp" data-do="rate" aria-label="Speed, now ${mem.rate} times">${mem.rate}×</button><button class="sk" data-do="back" aria-label="Back 15 seconds">${ICON.back}</button>${pp}<button class="sk" data-do="fwd" aria-label="Forward 30 seconds">${ICON.fwd}</button><span class="hd"></span></div></div>`
    : `<div class="line"><i></i></div><div class="in mini">${pp}<a href="#/${cur.key}"><strong>${esc(cur.title)}</strong><small data-t="ch">${esc(cur.c.name)} ${cur.id}</small></a><time data-t="left">-${hms(cur.dur - t)}</time></div>`;
  tick(true); size();
}
const size = () => document.documentElement.style.setProperty('--deckH', deck.hidden ? '0px' : deck.offsetHeight + 'px');
let pend = 0;
function aim(t) { pend = Math.max(0, Math.min(t, cur.dur - .3)); $('.scrub input', deck).value = pend; $('[data-t=at]', deck).textContent = hms(pend); $('[data-t=left]', deck).textContent = '-' + hms(cur.dur - pend); const d = detail[cur.c.id] && detail[cur.c.id][cur.id]; if (d) { let c = 0; d.ch.forEach((x, i) => { if (pend >= x[1]) c = i; }); $('[data-t=ch]', deck).textContent = d.ch[c][0]; } }
const land = () => { scrubbing = false; follow = true; seek(pend); };
const atX = (s, x) => { const b = s.getBoundingClientRect(); aim((x - b.left - 11) / (b.width - 22) * cur.dur); };
deck.addEventListener('pointerdown', e => { const s = e.target.closest('.scrub'); if (!s || e.button) return; e.preventDefault(); try { s.setPointerCapture(e.pointerId); } catch (x) {} scrubbing = true; atX(s, e.clientX); });
deck.addEventListener('pointermove', e => { const s = scrubbing && $('.scrub', deck); if (s) atX(s, e.clientX); });
for (const ev of ['pointerup', 'pointercancel']) deck.addEventListener(ev, () => { if (scrubbing) land(); });
deck.addEventListener('input', e => { if (e.target.type === 'range') { aim(+e.target.value); land(); } });   // arrow keys and VoiceOver

/* ---- saving episodes for offline ---- */
async function checkSaved() { if (!canSave) return; try { const c = await caches.open(AUDIO), have = new Set((await c.keys()).map(r => new URL(r.url).pathname)); const want = new Set(); for (const e of ALL) { const p = new URL(e.src, location.href).pathname; want.add(p); if (have.has(p)) saved.add(e.key); } for (const p of have) if (!want.has(p)) c.delete(p); } catch (e) {} }
async function save(e) {
  if (!canSave || saved.has(e.key) || saving[e.key] != null) return true; saving[e.key] = 0; marks();
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    const r = await fetch(e.src); if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
    const rd = r.body.getReader(), parts = []; let n = 0, shown = 0; for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; saving[e.key] = n / e.size; if (n - shown > e.size / 12) { shown = n; marks(); } }
    await (await caches.open(AUDIO)).put(e.src, new Response(new Blob(parts, {type: 'audio/mpeg'}), {headers: {'Content-Type': 'audio/mpeg', 'Content-Length': String(n)}}));
    saved.add(e.key); delete saving[e.key]; marks(); return true;
  } catch (err) { delete saving[e.key]; marks(); toast(err && err.name === 'QuotaExceededError' ? 'This device is out of space. Remove some saved episodes in Settings.' : "That didn't save. Check your connection and try again."); return false; }
}
const unsave = async e => { try { await (await caches.open(AUDIO)).delete(e.src); } catch (x) {} saved.delete(e.key); delete ready[e.key]; if (cur === e && String(audio.src).includes('/saved/')) { const at = audio.currentTime, was = !audio.paused; setSrc(e); wantAt = at; if (was) audio.play().catch(() => {}); } marks(); };
const mb = n => Math.round(n / 1048576 * 10) / 10 >= 10 ? Math.round(n / 1048576) + ' MB' : (n / 1048576).toFixed(1) + ' MB';
const saveText = e => saving[e.key] != null ? 'Saving, ' + Math.round(saving[e.key] * 100) + '%' : saved.has(e.key) ? 'Saved for offline' : 'Save for offline';
let bulk = null;
function bulkText(c) { const n = c.eps.filter(e => saved.has(e.key)).length; return bulk === c.id ? `Saving ${Math.min(n + 1, c.eps.length)} of ${c.eps.length}. Tap to stop` : n === c.eps.length ? 'All saved for offline' : `Save ${n ? 'the rest' : 'all'} for offline (${mb(c.eps.filter(e => !saved.has(e.key)).reduce((a, e) => a + e.size, 0))})`; }
function marks() {
  $$('[data-save]').forEach(b => { const e = find(b.dataset.save); b.textContent = saveText(e); }); $$('[data-bulk]').forEach(b => { b.textContent = bulkText(show.classes.find(c => c.id === b.dataset.bulk)); });
  $$('.row').forEach(r => { const e = find(r.dataset.key); const m = $('.m', r); m.className = 'm' + (started(e) ? ' left' : ''); m.innerHTML = rowTime(e); $('svg', r).outerHTML = clock(e); });
  const pb = $('[data-play]', view); if (pb) { const on = cur && cur.key === pb.dataset.play && !audio.paused; pb.innerHTML = (on ? ICON.pause : ICON.play) + '<span>' + playText(find(pb.dataset.play), on) + '</span>'; }
}
const playText = (e, on) => on ? 'Pause' : started(e) ? 'Keep listening' : prog(e.key).done ? 'Play again' : 'Play';
const rowTime = e => (started(e) ? mins(left(e)) + ' left' : mins(e.dur)) + (saved.has(e.key) ? '<small>Saved</small>' : '');

/* ---- pages ---- */
function route() { const p = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean); const c = show.classes.find(x => x.id === p[0] && x.live); return {p: p[0] || '', c, key: c && p[1] ? p[0] + '/' + p[1] : null}; }
const nextUp = () => { const l = mem.last && find(mem.last); if (l && started(l)) return l; if (l) { const i = ALL.indexOf(l); const n = ALL.slice(i).concat(ALL).find(e => !prog(e.key).done); return n || l; } return ALL[0]; };
const strip = c => `<div class="strip" role="img" aria-label="${c.eps.filter(e => prog(e.key).done).length} of ${c.eps.length} episodes heard">${c.eps.map(e => { const g = prog(e.key); return `<i class="${g.done ? 'done' : started(e) ? 'part' : ''}" style="${paper(e)};--p:${(g.p / e.dur).toFixed(3)}"></i>`; }).join('')}</div>`;
const total = c => c.eps.reduce((a, e) => a + e.dur, 0);
const heard = c => { const n = c.eps.filter(e => prog(e.key).done).length; return n ? `, ${n} heard` : ''; };
function home() {
  const e = nextUp(), go = started(e), any = ALL.some(x => prog(x.key).done), soon = show.classes.filter(c => !c.live);
  return `<div class="home"><div class="lead"><p class="hello">${esc(show.tagline)}</p><section class="flyer" style="${paper(e)}"><p class="flyer-top">${go ? 'Pick up where you left off' : any ? 'Up next' : 'Start here'}</p>${fitHTML(e)}<p class="flyer-desc">${esc(e.desc)}</p>
    <div class="flyer-act"><button class="play" data-play="${e.key}">${ICON.play}<span>${playText(e, cur === e && !audio.paused)}</span></button><span class="len">${go ? mins(left(e)) + ' left' : mins(e.dur)}</span></div></section></div>
    <div class="now-on"><h2 class="sec">Classes</h2>${show.classes.filter(c => c.live).map(c => `<a class="cls" href="#/${c.id}"><strong>${esc(c.name)}</strong><em>${c.eps.length} episodes, ${longMins(total(c))}${heard(c)}</em>${strip(c)}</a>`).join('')}</div>
    <section class="ask" id="ask" hidden></section>
    ${soon.length ? `<div class="later"><h2 class="sec">Next on the schedule</h2><p class="hello">These aren't recorded yet.</p><ul class="soon">${soon.map(c => `<li>${esc(c.name)}<small>${esc(c.plan)}</small></li>`).join('')}</ul></div>` : ''}</div>`;
}
/* four questions from different episodes, a new set each day; each one plays its answer */
async function asks() {
  const pool = []; for (const c of show.classes) if (c.live) { let d; try { d = await load(c); } catch (e) { return; } for (const e of c.eps) d[e.id].faq.forEach(f => pool.push([e, f])); }
  const box = $('#ask'); if (!box || !pool.length) return; const day = Math.floor(Date.now() / 864e5), pick = [], step = Math.floor(pool.length / 4) || 1; for (let i = 0; i < Math.min(4, pool.length); i++) pick.push(pool[(day * 7 + i * (step + 1)) % pool.length]);
  box.innerHTML = '<h2 class="sec">Questions people ask</h2>' + pick.map(([e, f]) => `<button data-jump="${e.key}" data-at="${f[2]}"><b>${esc(f[0])}</b><small>Hear the answer in ${esc(e.title)}</small></button>`).join(''); box.hidden = false;
}
const row = (e, on) => `<a class="row" data-key="${e.key}" href="#/${e.key}"${on ? ' aria-current="page"' : ''}><b>${e.id}</b><span><strong>${esc(e.title)}</strong><small>${esc(e.topic)}</small></span><span class="m${started(e) ? ' left' : ''}">${rowTime(e)}</span>${clock(e)}</a>`;
function klass(c, key) {
  return `<div class="chead"><h1>${esc(c.name)}</h1><p>${esc(c.about)}</p>${strip(c)}<div class="acts">${canSave ? `<button class="save" data-bulk="${c.id}">${bulkText(c)}</button>` : ''}${/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? `<a href="${esc('podcast://' + location.host + new URL(c.feed, location.href).pathname)}">Open in Apple Podcasts</a>` : `<a href="${esc(c.feed)}">Podcast feed</a>`}</div></div>
    ${c.units.map(u => { const eps = c.eps.filter(e => e.u === u.n); return eps.length ? `<section class="unit" style="--paper:var(--${u.paper})"><h2><span>Unit ${u.n}: ${esc(u.name)}</span><small>${mins(eps.reduce((a, e) => a + e.dur, 0))}</small></h2>${eps.map(e => row(e, e.key === key)).join('')}</section>` : ''; }).join('')}`;
}
const TABS = [['read', 'Read along'], ['like', "It's like"], ['faq', 'Questions'], ['words', 'Words']];
let tab = 'read';
function episode(e) {
  return `<article style="${paper(e)}"><div class="flyer has-tabs"><p class="flyer-top">${esc(e.c.name)} ${e.id}: ${esc(e.topic)}</p>${fitHTML(e)}<p class="flyer-desc">${esc(e.desc)}</p>
    <div class="flyer-act"><button class="play" data-play="${e.key}"></button><span class="len">${started(e) ? mins(left(e)) + ' left' : mins(e.dur)}</span>${canSave ? `<button class="save" data-save="${e.key}">${saveText(e)}</button>` : ''}</div>
    <div class="tabs" role="tablist" aria-label="This episode">${TABS.map(t => `<button role="tab" id="t-${t[0]}" aria-controls="panel" data-tab="${t[0]}" aria-selected="${tab === t[0]}">${t[1]}</button>`).join('')}</div></div>
    <div class="panel" id="panel" role="tabpanel" aria-labelledby="t-${tab}"></div><div class="after" id="after"></div></article>`;
}
const soften = s => /^([A-Z][a-z]|A )/.test(s) && !/^(Linux|Google|Target|Wi-Fi)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
const WHO = {T: 'Tess', J: 'Jonah', Q: 'Q'};
async function panel(e) {
  const box = $('#panel'); if (!box) return; let d; try { d = (await load(e.c))[e.id]; } catch (x) { box.innerHTML = '<p class="empty">This part needs a connection the first time. Go online, then open the episode again.</p>'; return; }
  if (route().key !== e.key || !$('#panel')) return; const bits = [];
  if (tab === 'read') { let c = -1, who = ''; d.lines.forEach((l, i) => { if (l[3] !== c) { c = l[3]; who = ''; bits.push(`<button class="ch" data-at="${d.ch[c][1]}"><span>${esc(d.ch[c][0])}</span><time>${hms(d.ch[c][1])}</time></button>`); } bits.push(`<button class="ln${l[0] === 'Q' ? ' q' : ''}" data-at="${l[1]}"><b>${who === l[0] ? '' : WHO[l[0]]}</b><span><i>${esc(l[4])}</i></span></button>`); who = l[0]; }); }
  if (tab === 'like') bits.push('<ul class="likes">' + d.match.map(m => `<li><h3>${esc(m[0])} is like</h3><p class="real"><mark>${esc(soften(m[1]))}</mark></p><p class="why">${esc(m[2])}</p></li>`).join('') + '</ul>');
  if (tab === 'faq') bits.push('<ul class="faqs">' + d.faq.map(f => `<li><h3>${esc(f[0])}</h3><p>${esc(f[1])}</p><button class="hear" data-at="${f[2]}">${ICON.play}Hear them answer it (${hms(f[2])})</button></li>`).join('') + '</ul>');
  if (tab === 'words') bits.push('<dl class="words">' + d.terms.map(t => `<div><dt>${esc(t[0])}</dt><dd>${esc(t[1])}</dd></div>`).join('') + '</dl>');
  box.innerHTML = bits.join(''); box.setAttribute('aria-labelledby', 't-' + tab);
  const n = ALL[ALL.indexOf(e) + 1];
  $('#after').innerHTML = (d.story ? `<h2>The real story in this one</h2><p>${esc(d.story[0])}. Source: ${d.story[2] ? `<a href="${esc(d.story[2])}" target="_blank" rel="noopener">${esc(d.story[1])}</a>` : esc(d.story[1])}.</p>` : '') + (e.c.practice ? `<a class="nx" href="${esc(e.c.practice)}">Practice questions for ${esc(e.c.name)}</a>` : '') + (n ? `<a class="nx" href="#/${n.key}">Next: ${esc(n.title)}</a>` : '');
  lineAt = -1; tick(true);
}
/* find: words, questions, comparisons, and the moment somebody says it */
async function finder(q) {
  const out = $('#hits'); q = q.trim().toLowerCase(); if (q.length < 2) { out.innerHTML = '<p class="empty">Search every episode for a word from class. Try salt, DMZ or phishing.</p>'; return; }
  for (const c of show.classes) if (c.live) await load(c); if ($('#q') && $('#q').value.trim().toLowerCase() !== q) return;
  const re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), hi = s => esc(s).replace(re, '<mark>$1</mark>'), hits = [];
  const at = (s, v) => { const i = s.toLowerCase().indexOf(q); return i < 0 ? 0 : v + (i === 0 || /\W/.test(s[i - 1]) ? v : 0); };
  for (const e of ALL) { const d = detail[e.c.id][e.id], src = `${esc(e.c.name)} ${e.id}, ${esc(e.title)}`; let v;
    if ((v = at(e.title, 30) || at(e.topic, 24))) hits.push([v, `<a class="hit" href="#/${e.key}"><b>${hi(e.title)}</b><span>${hi(e.topic)}</span><small>Episode, ${mins(e.dur)}</small></a>`]);
    for (const t of d.terms) if ((v = at(t[0], 40) || at(t[1], 4))) hits.push([v, `<a class="hit" href="#/${e.key}" data-go="words"><b>${hi(t[0])}</b><span>${hi(t[1])}</span><small>${src}</small></a>`]);
    for (const f of d.faq) if ((v = at(f[0], 22) || at(f[1], 5))) hits.push([v, `<button class="hit" data-jump="${e.key}" data-at="${f[2]}"><b>${hi(f[0])}</b><span>${hi(f[1])}</span><small>Hear it at ${hms(f[2])} in ${src}</small></button>`]);
    for (const m of d.match) if ((v = at(m[0], 14) || at(m[1], 6))) hits.push([v, `<a class="hit" href="#/${e.key}" data-go="like"><b>${hi(m[0])} is like ${hi(soften(m[1]))}</b><small>${src}</small></a>`]);
    let k = 0; for (const l of d.lines) if (k < 2 && l[0] !== 'Q' && (v = at(l[4], 3))) { k++; hits.push([v, `<button class="hit" data-jump="${e.key}" data-at="${l[1]}"><span>${WHO[l[0]]}: ${hi(l[4])}</span><small>Hear it at ${hms(l[1])} in ${src}</small></button>`]); } }
  hits.sort((a, b) => b[0] - a[0]); out.innerHTML = hits.length ? hits.slice(0, 40).map(h => h[1]).join('') : `<p class="empty">Nobody says “${esc(q)}” yet. Try a shorter word.</p>`;
}
const findPage = () => `<div class="page find"><h1>Find</h1><label class="sr" for="q">Search every episode</label><input id="q" type="search" placeholder="A word from class" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><div class="hits" id="hits"></div></div>`;
const RATES = [.8, .9, 1, 1.15, 1.3, 1.5];
function settings() {
  const n = ALL.filter(e => saved.has(e.key));
  return `<div class="page"><h1>Settings</h1><section class="set"><h2>Speed</h2><div class="opts">${RATES.map(r => `<button data-rate="${r}" aria-pressed="${mem.rate === r}">${r}×</button>`).join('')}</div></section>
  <section class="set"><label><input type="checkbox" id="auto"${mem.auto ? ' checked' : ''}>Play the next episode when one ends</label></section>
  ${canSave ? `<section class="set"><h2>Saved for offline</h2><p>${n.length ? `${n.length} ${n.length === 1 ? 'episode' : 'episodes'}, ${mb(n.reduce((a, e) => a + e.size, 0))}` : 'Nothing saved on this device yet.'}</p>${n.length ? '<button class="go" data-do="clear">Remove saved episodes</button>' : ''}</section>` : ''}
  <section class="set"><h2>Start over</h2><p>Forget what's been played on this device.</p><button class="go" data-do="reset">Clear my progress</button></section>
  <section class="set"><h2>Keep it on your Home Screen</h2><p>In Safari, tap Share (it may be under •••), then Add to Home Screen. Open it from the new icon once while you're online.</p></section>
  <section class="set"><h2>Who's talking?</h2><p>Tess and Jonah aren't real people. Their voices are made by a computer, and AI wrote the scripts. The break-ins and other news stories really happened, and each episode names its source.</p></section>
  <section class="set"><p>AP is a trademark of the College Board, which isn't involved in this show.</p></section></div>`;
}
let shown = null;
async function draw() {
  const r = route(), e = r.key && find(r.key), wide = matchMedia('(min-width:1000px)').matches;
  if (r.p === 'flyer') return art(location.hash.split('/').slice(2).join('/'));
  const same = shown === location.hash; shown = location.hash; $$('.top nav a').forEach(a => a.hash === location.hash ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.body.classList.toggle('split', !!(r.c && wide)); side.hidden = !(r.c && wide);
  if (r.c && wide) { const y = side.scrollTop, k = e ? e.key : null; side.innerHTML = klass(r.c, k); side.scrollTop = y; const on = $('[aria-current]', side); if (on && !same) { const b = on.offsetTop - side.offsetTop; if (b < y + 60 || b > y + side.clientHeight - 120) side.scrollTop = b - 160; } }
  if (e) { document.title = e.title + ' | Passing Period'; view.innerHTML = episode(e); marks(); fit(view); if (mem.files) prep(e); await panel(e); }
  else if (r.c) { const pick = wide && (nextUp().c === r.c ? nextUp() : r.c.eps[0]); document.title = r.c.name + ' | Passing Period'; if (pick) { location.replace('#/' + pick.key); return; } view.innerHTML = klass(r.c, null); }
  else if (r.p === 'find') { document.title = 'Find | Passing Period'; view.innerHTML = findPage(); finder(''); $('#q').focus(); }
  else if (r.p === 'settings') { document.title = 'Settings | Passing Period'; view.innerHTML = settings(); }
  else { document.title = 'Passing Period'; view.innerHTML = home(); marks(); fit(view); asks(); }
  if (!same) { follow = !!(cur && e && cur.key === e.key); scrollTo(0, 0); }
  drawDeck(); nowBtn();
}
function art(key) { const e = find(key); document.documentElement.classList.add('art'); view.innerHTML = `<div class="flyer" style="${paper(e)}"><p class="flyer-top">${esc(e.c.name)} ${e.id}</p>${fitHTML(e)}<div class="foot">${$('.brand svg').outerHTML}Passing Period</div></div>`; fit(view).then(() => { document.body.dataset.ready = key; }); }

/* ---- taps ---- */
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button,a'); if (!b) return; const D = b.dataset;
  if (D.play) { const e = find(D.play); if (cur === e && !audio.paused) audio.pause(); else { start(D.play); if (!route().key) location.hash = '#/' + D.play; } }
  else if (D.jump) { tab = 'read'; start(D.jump, +D.at); location.hash = '#/' + D.jump; }
  else if (D.at != null) { const k = route().key; start(k, Math.max(0, +D.at - .05)); }
  else if (D.tab) { tab = D.tab; $$('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b)); follow = true; await panel(find(route().key)); const t = $('.tabs').getBoundingClientRect(); if (t.top < 64) scrollTo(0, scrollY + t.top - 76); }
  else if (D.go) tab = D.go;
  else if (D.save) { const e = find(D.save); if (saved.has(e.key)) { await unsave(e); toast('Removed from this device.'); } else if (await save(e)) toast('Saved. It plays without a connection now.'); }
  else if (D.bulk) { const c = show.classes.find(x => x.id === D.bulk); if (bulk) { bulk = null; marks(); return; } if (c.eps.every(e => saved.has(e.key))) return; bulk = c.id; marks(); for (const e of c.eps) { if (bulk !== c.id) break; if (!await save(e)) break; } const ok = c.eps.every(e => saved.has(e.key)); bulk = null; marks(); if (ok) toast('Every episode is saved on this device.'); }
  else if (D.rate) { rate(+D.rate); $$('[data-rate]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.rate === mem.rate)); }
  else if (D.do === 'toggle') toggle(); else if (D.do === 'back') skip(-15); else if (D.do === 'fwd') skip(30);
  else if (D.do === 'rate') rate(RATES[(RATES.indexOf(mem.rate) + 1) % RATES.length]);
  else if (D.do === 'now') { follow = true; const l = $('.ln.on', view); if (l) reveal(l); else if (tab !== 'read') { tab = 'read'; draw(); } nowBtn(); }
  else if (D.do === 'clear') { for (const e of ALL) if (saved.has(e.key)) await unsave(e); view.innerHTML = settings(); toast('Saved episodes removed.'); }
  else if (D.do === 'reset') { if (confirm('Clear what you\'ve listened to on this device? Saved episodes stay.')) { audio.pause(); cur = null; mem.eps = {}; mem.last = null; keep(); drawDeck(); size(); toast('Progress cleared.'); } }
});
function rate(r) { mem.rate = r; audio.playbackRate = audio.defaultPlaybackRate = r; keep(); const s = $('.sp', deck); if (s) { s.textContent = r + '×'; s.setAttribute('aria-label', 'Speed, now ' + r + ' times'); } }
document.addEventListener('input', e => { if (e.target.id === 'q') finder(e.target.value); }); document.addEventListener('change', e => { if (e.target.id === 'auto') { mem.auto = e.target.checked; keep(); } });
document.addEventListener('keydown', e => { if (/INPUT|TEXTAREA|BUTTON|A/.test(e.target.tagName) && !(e.target.tagName === 'BUTTON' && e.key.startsWith('Arrow'))) { if (e.target.getAttribute('role') === 'tab') {} else return; } if (e.key === ' ' && e.target.tagName !== 'BUTTON' && (cur || route().key)) { e.preventDefault(); cur ? toggle() : start(route().key); } if (e.target.getAttribute && e.target.getAttribute('role') === 'tab' && /Left|Right/.test(e.key)) { const t = $$('.tabs button'), i = (t.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : 3)) % 4; t[i].focus(); t[i].click(); } else if (e.key === 'ArrowLeft') skip(-15); else if (e.key === 'ArrowRight') skip(30); });
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600); }
let rw = innerWidth; addEventListener('resize', () => { size(); if (innerWidth !== rw) { rw = innerWidth; shown = null; const y = scrollY; draw().then(() => scrollTo(0, y)); } });
addEventListener('hashchange', draw);

boot().then(async () => { await checkSaved(); const l = mem.last && find(mem.last); if (l && started(l)) { cur = l; setSrc(l); wantAt = prog(l.key).p; load(l.c).then(() => drawDeck()).catch(() => {}); } await draw(); document.documentElement.dataset.ready = '1'; if ('serviceWorker' in navigator && !document.documentElement.classList.contains('art')) navigator.serviceWorker.register('sw.js').catch(() => {}); })
  .catch(() => { view.innerHTML = '<div class="page"><h1>Can\'t load the show</h1><p>Check your connection, then reload this page.</p></div>'; });
})();
