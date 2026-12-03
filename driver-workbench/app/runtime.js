/* Pin High (the Driver Workbench) runtime: a small reactive store and drawing registry (window.dash),
   plus the hookup to Claude's db, user and desktop capabilities (window.WB). */
(function () {
  'use strict';
  var datasets = {}, calcs = {}, cache = {}, draws = {}, onDataFns = [];
  var DEFAULTS = {basis: 'logged', smash_target: 1.47, aoa: 3.5, weeks: 8, gain: 0.3, temp: 70, turf: 'normal', bagspan: 'last4', range: 'all', cview: 'hit', corridor: 30, club: 'all', stype: 'all'};
  var params = Object.assign({}, DEFAULTS);
  var store = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } return null; };
  try {
    var saved = JSON.parse(store('wb-params') || 'null');
    if (saved && typeof saved === 'object') Object.keys(DEFAULTS).forEach(function (k) { if (saved[k] !== undefined && saved[k] !== null) params[k] = saved[k]; });
  } catch (e) { /* defaults */ }

  /* Golfers: each has typed weeks and imported sessions, all subscribed at once so switching is instant. */
  var golfers = [], configLoaded = false, configDoc = null, conditionsDoc = null, selected = store('wb-golfer'), raw = {}, subs = {};
  var ID_RE = /^[a-z0-9][a-z0-9_-]{0,30}$/;

  /* The filter row's date range: the last N program weeks of the golfer's data, typed and imported together. */
  function inRange(list) {
    var n = Number(params.range);
    if (!(n > 0) || !Array.isArray(list)) return list;
    var g = selected && raw[selected], top = -Infinity;
    if (g) ((g.imports || []).concat(g.typed || [])).forEach(function (x) { if (Number.isInteger(x.week) && x.week > top) top = x.week; });
    if (!isFinite(top)) return list;
    return list.filter(function (x) { return Number.isInteger(x.week) && x.week > top - n; });
  }
  /* The filter row's session type (b78): drill runs are sessions with Drill Runner or drill tags; range sessions are the
     rest. Course and game sessions join once their GSPro exports can be read (b09, b10). Only imported sessions. */
  function isDrillRun(x) {
    var t = x && x._doc && Array.isArray(x._doc.tags) ? x._doc.tags : [];
    return t.some(function (y) { return y && (y.src === 'runner' || (typeof y.drill === 'string' && y.drill !== '')); });
  }
  function ofType(list) {
    var t = params.stype;
    if (!t || t === 'all' || !Array.isArray(list)) return list;
    return list.filter(function (x) { return t === 'drill' ? isDrillRun(x) : !isDrillRun(x); });
  }
  function golferData(id) {
    var g = selected && raw[selected];
    if (!g) return {status: 'ok', data: []};
    var v = g[id === 'imports_all' ? 'imports' : id];
    if (v === null || v === undefined) return {status: 'loading', data: null};
    return {status: 'ok', data: id === 'imports_all' ? v : id === 'imports' ? ofType(inRange(v)) : inRange(v)};
  }
  function data(id) {
    if (id === 'typed' || id === 'imports' || id === 'imports_all') return golferData(id);
    if (datasets[id]) return datasets[id];
    var c = calcs[id];
    if (!c) return {status: 'missing', data: []};
    if (Object.prototype.hasOwnProperty.call(cache, id)) return cache[id];
    var ins = c.inputs.map(data), res;
    var bad = ins.filter(function (d) { return d.status !== 'ok'; })[0];
    if (bad) res = {status: bad.status === 'loading' ? 'loading' : 'error', data: null};
    else {
      try { res = {status: 'ok', data: c.fn.apply(null, ins.map(function (d) { return d.data; }))}; }
      catch (err) { console.error('calc ' + id, err); res = {status: 'error', data: null, message: String(err && err.message || err)}; }
    }
    cache[id] = res;
    return res;
  }
  function hiddenUp(el) { for (var e = el; e && e.nodeType === 1; e = e.parentElement) { if (e.hidden) return true; } return false; }
  function drawEl(el) {
    var name = el.getAttribute('data-draw'), fn = draws[name];
    if (!fn) return;
    if (el.classList) el.classList.remove('ph-stale');
    try { fn(el); } catch (err) { console.error('draw ' + name, err); }
  }
  /* Every view draws a section only when it is near the screen (b52): drawing every section of every screen at once
     took over a second with 50,000 shots. A section further away keeps its last drawing and is drawn again as it comes
     within about a screen of view. Positions are all read before anything is drawn, so the page is laid out once. */
  /* Parts that start hidden and are shown by another section's drawing (a table body under a summary, say) wait in
     a list; once a later drawing shows them they are watched like the rest. */
  var stale = new Set(), waiting = new Set();
  var lazyIO = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting || !stale.has(e.target)) return;
      stale.delete(e.target); lazyIO.unobserve(e.target);
      if (!hiddenUp(e.target)) drawEl(e.target);
    });
    waiting.forEach(function (el) { if (!hiddenUp(el)) { waiting.delete(el); stale.add(el); lazyIO.observe(el); } });
  }, {rootMargin: '900px 0px'}) : null;
  function runDraws() {
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-draw]')), skipped = [], near = null;
    if (lazyIO && window.WB && typeof WB.view === 'function' && WB.view() === 'all') {
      var vh = window.innerHeight || 800;
      near = new Set();
      els.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.bottom >= -vh && r.top <= 2 * vh) near.add(el); });
    }
    var draw = function (el) {
      if (near && !near.has(el)) { stale.add(el); if (el.classList && el.childNodes.length) el.classList.add('ph-stale'); lazyIO.observe(el); return; }
      if (stale.has(el)) { stale.delete(el); lazyIO.unobserve(el); }
      drawEl(el);
    };
    waiting.clear();
    els.forEach(function (el) { if (hiddenUp(el)) skipped.push(el); else draw(el); });
    skipped.forEach(function (el) { if (!hiddenUp(el)) draw(el); else if (near) waiting.add(el); });
  }
  var queued = false;
  function clearCache() { Object.keys(cache).forEach(function (k) { delete cache[k]; }); }
  function render() {
    queued = false;
    clearCache();
    onDataFns.forEach(function (f) { try { f(); } catch (err) { console.error(err); } });
    runDraws();
  }
  function schedule() { if (queued) return; queued = true; setTimeout(render, 0); }
  function setData(id, rows, status) { datasets[id] = {status: status || 'ok', data: rows}; schedule(); }

  window.dash = {
    data: data,
    calc: function (id, spec) { calcs[id] = spec; },
    draw: function (name, fn) { draws[name] = fn; },
    onData: function (fn) { onDataFns.push(fn); },
    params: function () { return Object.assign({}, params); },
    setParams: function (o) { Object.assign(params, o); store('wb-params', JSON.stringify(params)); schedule(); },
    colors: ['var(--series-1)', 'var(--series-2)', 'var(--series-3)'],
    set: setData,
    schedule: schedule,
    render: render,
    redraw: function (name) {
      clearCache();
      document.querySelectorAll('[data-draw]').forEach(function (el) { if (el.getAttribute('data-draw') === name && !hiddenUp(el)) drawEl(el); });
    },
  };

  var L = {smash: [1.00, 1.56], launch: [-10, 40], spin: [500, 8000]};
  var WB = window.WB = {LIMITS: L, db: null, canWrite: null, noDb: false};
  WB.COLS = ['club_speed', 'ball_speed', 'smash', 'launch', 'hla', 'spin', 'axis', 'carry', 'total', 'offline', 'peak', 'descent', 'attack', 'path', 'face', 'f2p', 'dyn_loft'];
  WB.pad2 = function (n) { return String(n).padStart(2, '0'); };
  WB.num = function (v) { return v === null || v === undefined || v === '' || typeof v === 'boolean' || !isFinite(Number(v)) ? null : Number(v); };
  WB.golfers = function () { return golfers.slice(); };
  function med(a) { if (!a.length) return null; var v = a.slice().sort(function (x, y) { return x - y; }), k = Math.floor(v.length / 2); return v.length % 2 ? v[k] : (v[k - 1] + v[k]) / 2; }
  WB.median = med;
  /* Session fingerprint: the same file or session imported twice gets the same value. */
  WB.fp = function (date, rows, cols) {
    var bi = cols.indexOf('ball_speed'), ci = cols.indexOf('club_speed');
    var s = String(date || '') + '|' + rows.length + '|' + rows.slice(0, 12).map(function (r) { return (bi < 0 ? '' : r[bi]) + '/' + (ci < 0 ? '' : r[ci]); }).join(',');
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return 'f' + h.toString(16).padStart(8, '0');
  };
  /* Date-free session key: the ball and club speeds of every shot, in any order. A session saved under another date
     (for example before dates were read from GSPro file names), or split between golfers, is still recognized. */
  WB.speedPairs = function (rows, cols) {
    var bi = cols.indexOf('ball_speed'), ci = cols.indexOf('club_speed');
    var pv = function (r, i) { var v = i < 0 ? null : r[i]; return v === null || v === undefined || v === '' ? '' : String(v); };
    return rows.map(function (r) { return pv(r, bi) + '/' + pv(r, ci); });
  };
  WB.bodyKey = function (pairs) {
    var s = 'b|' + pairs.length + '|' + pairs.slice().sort().join(','), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return 'b' + h.toString(16).padStart(8, '0');
  };
  /* Saved sessions by fingerprint and by date-free key, so a file dropped again is recognized; whole sessions saved without their original file can have it attached. */
  WB.knownSessions = function () {
    var map = new Map(), bodies = new Map();
    Object.keys(raw).forEach(function (gid) {
      (raw[gid].imports || []).forEach(function (s) {
        var whole = !s.src_fp || s.src_fp === s.fp;
        if (s.fp) map.set(s.fp, {gid: gid, id: s.id, has_raw: s.has_raw, whole: whole});
        if (s.src_fp && !map.has(s.src_fp)) map.set(s.src_fp, {gid: gid, id: s.id, has_raw: s.has_raw, whole: false});
        var d = s._doc || {}, rows = [];
        try { rows = JSON.parse(d.shots_json || '[]'); } catch (e) { rows = []; }
        if (!Array.isArray(rows) || !rows.length) return;
        var pairs = WB.speedPairs(rows, Array.isArray(d.cols) ? d.cols : (s.cols || []));
        var g = whole ? 'one:' + gid + '/' + s.id : 'src:' + s.src_fp, b = bodies.get(g);
        if (b) b.pairs = b.pairs.concat(pairs);
        else bodies.set(g, {pairs: pairs, ref: {gid: gid, id: s.id, has_raw: s.has_raw, whole: whole}});
      });
    });
    bodies.forEach(function (b) { var k = WB.bodyKey(b.pairs); if (!map.has(k)) map.set(k, b.ref); });
    return map;
  };
  /* Everything saved, as one JSON-ready object: golfers, typed weeks, sessions (all clubs and shots) and the backlog.
     Original CSV files stay out: they live in the raw collections and in the export folders. */
  WB.backup = function () {
    var out = {app: 'driver-workbench', format: 1, exported_at: new Date().toISOString(), config: configDoc, conditions: conditionsDoc, yardages: yardDoc, golfers: {}, backlog: []};
    Object.keys(raw).forEach(function (gid) {
      var g = raw[gid];
      out.golfers[gid] = {
        weeks: (g.typed || []).map(function (t) { var o = Object.assign({}, t); var id = o.id; delete o.id; return {id: id, data: o}; }),
        sessions: (g.sdocs || []).map(function (d) { return {id: d.id, data: d.data()}; }),
        rounds: (g.rounds || []).map(function (x) { return {id: x.id, data: x.data}; }),
        runs: (g.runs || []).map(function (x) { return {id: x.id, data: x.data}; }),
        lessons: (g.lessons || []).map(function (x) { return {id: x.id, data: x.data}; }),
        fixes: Object.keys(g.fixes || {}).map(function (id) { return {id: id, data: g.fixes[id]}; }),
        bag: (g.bagv || []).map(function (x) { return {id: x.id, data: x.data}; }),
        plans: (g.plans || []).map(function (x) { return {id: x.id, data: x.data}; }),
        tests: (g.tests || []).map(function (x) { return {id: x.id, data: x.data}; }),
      };
    });
    var bl = datasets.backlog && datasets.backlog.data;
    if (bl) out.backlog = bl.map(function (r) { var o = Object.assign({}, r); var id = o.id; delete o.id; return {id: id, data: o}; });
    return out;
  };
  /* A golfer's typical driver club speed: the speed set for them, else learned from their recent sessions or typed weeks. */
  WB.profileSpeed = function (gid, learnedOnly) {
    var g = golfers.filter(function (x) { return x.id === gid; })[0];
    if (!g) return null;
    if (!learnedOnly && g.speed) return g.speed;
    var r = raw[gid];
    if (!r) return null;
    var meds = (r.imports || []).slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); }).slice(0, 10).map(function (s) {
      var ci = s.cols.indexOf('club_speed'), bi = s.cols.indexOf('ball_speed');
      if (ci < 0) return null;
      return med(s.shots.map(function (row) { var c = row[ci], bl = bi < 0 ? null : row[bi]; return c && (bl === null || (bl / c >= L.smash[0] && bl / c <= L.smash[1])) ? c : null; }).filter(function (v) { return v !== null; }));
    }).filter(function (v) { return v !== null; });
    if (meds.length) return Math.round(med(meds) * 10) / 10;
    var typed = (r.typed || []).map(function (t) { return WB.num(t.club_speed); }).filter(function (v) { return v !== null; });
    return typed.length ? med(typed.slice(-4)) : null;
  };
  /* Program week of a date for a golfer, counting from the Monday their week 1 starts. Earlier dates give 0 or negative weeks. */
  WB.programWeek = function (gid, iso) {
    var g = golfers.filter(function (x) { return x.id === gid; })[0];
    if (!g || !g.start || !/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return null;
    var p = function (s) { var q = s.split('-').map(Number); return Date.UTC(q[0], q[1] - 1, q[2]); };
    return Math.floor((p(iso) - p(g.start)) / (7 * 864e5)) + 1;
  };
  WB.wk = function (w) { return w === null || w === undefined ? '—' : w < 0 ? '−' + Math.abs(w) : String(w); };
  /* Two views of one app: the import station (the GSPro PC) and analysis by player (the iPad). */
  var mode = store('wb-mode');
  /* More detail (b85, design audit of Nov 29): each view opens on the cards that answer its question; the rest
     sit under a More detail bar, closed until opened and remembered per view on this device. Every view shows all. */
  var more = {};
  try { more = JSON.parse(store('wb-more') || '{}') || {}; } catch (e) { more = {}; }
  /* Areas (b85, design audit): the rail shows This week, Progress, Clubs, Practice, Rounds and Data. An area with
     more than one screen shows them as tabs above the screen, and its rail button opens the one used last. */
  var AREAS = {clubs: ['driver', 'flight', 'swing', 'bag', 'partials'], practice: ['drills', 'coach'], data: ['data', 'calib']};
  var AREA_OF = {};
  Object.keys(AREAS).forEach(function (a) { AREAS[a].forEach(function (v) { AREA_OF[v] = a; }); });
  var lastIn = {};
  try { lastIn = JSON.parse(store('wb-area-last') || '{}') || {}; } catch (e) { lastIn = {}; }
  function applyMode() {
    var m = mode === 'ingest' ? 'ingest' : 'analysis';
    document.documentElement.setAttribute('data-mode', m);
    document.querySelectorAll('[data-only]').forEach(function (el) {
      var v = el.getAttribute('data-view');
      el.hidden = el.getAttribute('data-only') !== m || (!!v && view !== 'all' && v !== view) || (el.hasAttribute('data-more') && view !== 'all' && !more[v]) || (el.hasAttribute('data-more-bar') && view === 'all') || (el.hasAttribute('data-area-tabs') && AREA_OF[view] !== el.getAttribute('data-area-tabs'));
    });
    document.querySelectorAll('[data-more-bar]').forEach(function (bar) {
      var v = bar.getAttribute('data-view'), open = !!more[v], btn = bar.querySelector('.ph-more-btn');
      var secs = Array.prototype.slice.call(document.querySelectorAll('[data-more][data-view="' + v + '"]'));
      var names = secs.map(function (x) { return x.getAttribute('data-more'); }).join(' · ');
      if (!btn) return;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-controls', secs.map(function (x) { return x.id; }).join(' '));
      btn.querySelector('.ph-more-t').textContent = open ? 'Less detail' : 'More detail';
      btn.querySelector('.ph-more-l').textContent = open ? 'Hide ' + names : names;
    });
    document.querySelectorAll('[data-goto]').forEach(function (b) { if (b.getAttribute('data-goto') === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    document.querySelectorAll('[data-area]').forEach(function (b) { if (AREA_OF[view] === b.getAttribute('data-area')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  /* The analysis views of the dashboards spec; "all" shows every section on one page. */
  var VIEWS = ['command', 'progress', 'driver', 'flight', 'swing', 'bag', 'partials', 'drills', 'rounds', 'coach', 'calib', 'data', 'all'];
  var view = VIEWS.indexOf(store('wb-view')) >= 0 ? store('wb-view') : 'command';
  WB.view = function () { return view; };
  WB.setView = function (v) {
    if (VIEWS.indexOf(v) < 0) return;
    view = v; store('wb-view', v);
    if (AREA_OF[v]) { lastIn[AREA_OF[v]] = v; store('wb-area-last', JSON.stringify(lastIn)); }
    applyMode(); clearCache(); render();
  };
  WB.areaOf = function (v) { return AREA_OF[v || view] || null; };
  WB.openArea = function (a) { if (!AREAS[a]) return; var v = lastIn[a]; WB.setView(AREAS[a].indexOf(v) >= 0 ? v : AREAS[a][0]); };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-area]') : null;
    if (!b) return;
    WB.openArea(b.getAttribute('data-area'));
    try { window.scrollTo({top: 0}); } catch (err) { /* not every browser scrolls */ }
  });
  WB.mode = function () { return mode === 'ingest' ? 'ingest' : 'analysis'; };
  WB.setMode = function (m, keep) { mode = m; if (keep !== false) store('wb-mode', m); applyMode(); clearCache(); render(); };
  WB.applyMode = applyMode;
  /* Flight-model answers kept by their inputs and the model fit (b52): the fit changes only with the data, so a key
     with the fit's numbers is safe across redraws. Cleared when it grows past 200 answers. */
  var modelKept = new Map();
  WB.modelMemo = function (key, fn) {
    var f = data('modelfit'), fk = f && f.status === 'ok' && f.data ? [f.data.a, f.data.b, f.data.lo, f.data.hi].map(function (v) { return typeof v === 'number' ? v.toFixed(4) : ''; }).join(',') : 'raw';
    var k = key + '|' + fk;
    if (modelKept.has(k)) return modelKept.get(k);
    var v = fn();
    if (modelKept.size > 200) modelKept.clear();
    modelKept.set(k, v);
    return v;
  };
  WB.isDrillRun = isDrillRun;
  WB.more = function (v) { return !!more[v || view]; };
  WB.setMore = function (v, open) { more[v] = !!open; store('wb-more', JSON.stringify(more)); applyMode(); clearCache(); render(); };
  /* Opens the More detail fold that holds an element, for links and answers that point into it. */
  WB.reveal = function (t) {
    var s = t && t.closest ? t.closest('[data-more]') : null, v = s && s.getAttribute('data-view');
    if (v && !more[v]) WB.setMore(v, true);
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.ph-more-btn') : null;
    if (!b) return;
    var bar = b.closest('[data-more-bar]'), v = bar && bar.getAttribute('data-view');
    if (!v) return;
    var wasOpen = !!more[v];
    WB.setMore(v, !wasOpen);
    if (wasOpen && bar.scrollIntoView && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({block: 'center'});
  });
  /* GSPro's conditions: they change carry with no swing change. Until set, the SLC preset from the project notes is assumed. */
  WB.cleanConditions = function (c, d) {
    c = c && typeof c === 'object' ? c : {}; d = d && typeof d === 'object' ? d : {};
    var n = function (v, lo, hi, dv) { var x = WB.num(v); return x !== null && x >= lo && x <= hi ? x : dv; };
    var pick = function (v, ok, dv) { return ok.indexOf(v) >= 0 ? v : dv; };
    return {
      altitude_ft: Math.round(n(c.altitude_ft, -500, 12000, n(d.altitude_ft, -500, 12000, 4450))),
      elevation_mode: pick(c.elevation_mode, ['global', 'course'], pick(d.elevation_mode, ['global', 'course'], 'global')),
      temp_f: Math.round(n(c.temp_f, 20, 120, n(d.temp_f, 20, 120, 75))),
      firmness: Math.round(n(c.firmness, 1, 5, n(d.firmness, 1, 5, 3))),
      green_firmness: Math.round(n(c.green_firmness, 1, 5, n(d.green_firmness, 1, 5, 3))),
      lm_carry: typeof c.lm_carry === 'boolean' ? c.lm_carry : d.lm_carry === true,
      setting: pick(c.setting, ['indoor', 'outdoor'], pick(d.setting, ['indoor', 'outdoor'], 'indoor')),
      ball: (typeof c.ball === 'string' ? c.ball : typeof d.ball === 'string' ? d.ball : '').trim().slice(0, 40)
    };
  };
  WB.conditions = function () { var o = WB.cleanConditions(conditionsDoc || {}); o.assumed = !conditionsDoc; return o; };

  WB.roundsFor = function (gid) { var g = raw[gid]; return g ? g.rounds : null; };
  WB.fixesFor = function (gid) { var g = raw[gid]; return g ? g.fixes : null; };
  WB.sessionsFor = function (gid) { var g = raw[gid]; return g ? g.imports : null; };
  WB.runsFor = function (gid) { var g = raw[gid]; return g ? g.runs : null; };
  WB.lessonsFor = function (gid) { var g = raw[gid]; return g ? g.lessons : null; };
  WB.bagFor = function (gid) { var g = raw[gid]; return g ? g.bagv : null; };
  WB.plansFor = function (gid) { var g = raw[gid]; return g ? g.plans : null; };
  WB.testsFor = function (gid) { var g = raw[gid]; return g ? g.tests : null; };
  /* The week a plan belongs to (b12): the golfer's program week when there is a start date, else the Monday's date. */
  WB.planKey = function (gid, iso) {
    var t = new Date(), d = /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso : new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    var pw = WB.programWeek(gid, d);
    if (typeof pw === 'number' && isFinite(pw)) return {key: 'w' + pw, week: pw, label: 'Week ' + pw};
    var dt = new Date(d + 'T12:00:00Z'), back = (dt.getUTCDay() + 6) % 7;
    dt.setUTCDate(dt.getUTCDate() - back);
    var mon = dt.toISOString().slice(0, 10);
    return {key: 'd' + mon, week: null, label: 'The week of ' + mon};
  };
  /* The coach's plan for a week, or null. */
  WB.weekPlan = function (gid, iso) {
    var k = WB.planKey(gid, iso), list = WB.plansFor(gid) || [];
    var p = list.filter(function (x) { return x.id === k.key; })[0];
    return p && p.data && Array.isArray(p.data.items) ? {key: k.key, label: k.label, items: p.data.items, data: p.data} : null;
  };
  var yardDoc = null;
  WB.statedYards = function () { return yardDoc && yardDoc.golfers && typeof yardDoc.golfers === 'object' ? yardDoc.golfers : null; };
  WB.yardDoc = function () { return yardDoc; };
  WB.rawFor = function (gid) { var g = raw[gid]; return g ? {typed: g.typed, imports: g.imports} : null; };
  WB.golfer = function () { return golfers.filter(function (g) { return g.id === selected; })[0] || null; };
  WB.configLoaded = function () { return configLoaded; };
  WB.setGolfer = function (id) {
    if (!golfers.some(function (g) { return g.id === id; }) || id === selected) return;
    selected = id;
    store('wb-golfer', id);
    clearCache();
    render();
  };
  /* Weeks a golfer has, with the earliest known date of each: used to suggest the week for a new file. */
  WB.weekInfo = function (gid) {
    var g = raw[gid], by = {};
    if (!g) return [];
    var add = function (w, d) {
      w = WB.num(w);
      if (w === null || !Number.isInteger(w)) return;
      var e = by[w] || (by[w] = {week: w, date: null, has_import: false, has_typed: false});
      if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && (!e.date || d < e.date)) e.date = d;
      return e;
    };
    (g.typed || []).forEach(function (r) { var e = add(r.week, r.date); if (e) e.has_typed = true; });
    (g.imports || []).forEach(function (r) { var e = add(r.week, r.date); if (e) e.has_import = true; });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return a.week - b.week; });
  };

  /* Per-shot statistics shared by the import preview and the saved weeks. Rows are arrays matching cols;
     speeds in mph, distances in yards, angles in degrees, spin in rpm. */
  WB.shotStats = function (cols, rows, target) {
    var ix = {};
    cols.forEach(function (c, k) { ix[c] = k; });
    var g = function (r, c) { var k = ix[c]; if (k === undefined) return null; var v = r[k]; return typeof v === 'number' && isFinite(v) ? v : null; };
    var used = [], left = [], dots = [];
    rows.forEach(function (r, n) {
      var club = g(r, 'club_speed'), ball = g(r, 'ball_speed'), la = g(r, 'launch'), sp = g(r, 'spin');
      var sm = club && ball !== null ? ball / club : null;
      var bad = ball === null || (sm !== null && (sm < L.smash[0] || sm > L.smash[1])) || (la !== null && (la < L.launch[0] || la > L.launch[1])) || (sp !== null && (sp < L.spin[0] || sp > L.spin[1]));
      (bad ? left : used).push(r);
      dots.push({i: n + 1, smash: sm, used: !bad, club: club, ball: ball});
    });
    var mean = function (a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : null; };
    var sd = function (a) { if (a.length < 2) return null; var m = mean(a); return Math.sqrt(a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / (a.length - 1)); };
    var col = function (c) { return used.map(function (r) { return g(r, c); }).filter(function (v) { return v !== null; }); };
    var both = used.filter(function (r) { return g(r, 'club_speed') && g(r, 'ball_speed') !== null; });
    var clubs = both.map(function (r) { return g(r, 'club_speed'); }), balls = both.map(function (r) { return g(r, 'ball_speed'); });
    var ratios = both.map(function (r) { return g(r, 'ball_speed') / g(r, 'club_speed'); });
    var dev = col('smash');
    var rd = function (v, d) { return v === null ? null : Math.round(v * Math.pow(10, d)) / Math.pow(10, d); };
    var t = Number(target);
    return {
      n_total: rows.length, n_used: used.length, n_left: left.length,
      club_speed: rd(mean(clubs), 1),
      ball_speed: rd(clubs.length ? mean(balls) : mean(col('ball_speed')), 1),
      smash_device: dev.length ? rd(mean(dev), 3) : ratios.length ? rd(mean(ratios), 3) : null,
      smash_src: dev.length ? 'device' : ratios.length ? 'shots' : null,
      launch: rd(mean(col('launch')), 1), spin: rd(mean(col('spin')), 0), carry: rd(mean(col('carry')), 1), total: rd(mean(col('total')), 1),
      attack: rd(mean(col('attack')), 1), dyn_loft: rd(mean(col('dyn_loft')), 1), club_path: rd(mean(col('path')), 1), face_angle: rd(mean(col('face')), 1),
      sd_club: rd(sd(clubs), 1), sd_ball: rd(sd(clubs.length ? balls : col('ball_speed')), 1), sd_smash: rd(sd(ratios), 3),
      sd_carry: rd(sd(col('carry')), 1), sd_offline: rd(sd(col('offline')), 1), sd_launch: rd(sd(col('launch')), 1), sd_spin: rd(sd(col('spin')), 0),
      pct_target: ratios.length && isFinite(t) ? Math.round(100 * ratios.filter(function (v) { return v >= t - 0.0049; }).length / ratios.length) : null,
      dots: dots,
    };
  };

  function note(id, show, text) {
    var el = document.getElementById(id);
    if (!el) return;
    if (text !== undefined) el.textContent = text;
    el.hidden = !show;
  }
  WB.note = note;
  WB.setReadOnly = function () {
    WB.canWrite = false;
    document.documentElement.classList.add('wb-readonly');
    note('ro-note', true);
  };

  WB.save = function (path, body) {
    if (!WB.db) return Promise.reject({code: 'no_db'});
    var once = function () { return WB.db.doc(path).set(body); };
    return once().catch(function (e) {
      if (e && e.code === 'unavailable') return new Promise(function (r) { setTimeout(r, 400 + Math.random() * 700); }).then(once);
      throw e;
    }).catch(function (e) {
      if (e && e.code === 'invalid_argument' && WB.canWrite !== true) WB.setReadOnly();
      throw e;
    });
  };
  WB.patch = function (path, body) {
    if (!WB.db) return Promise.reject({code: 'no_db'});
    return WB.db.doc(path).update(body);
  };
  WB.remove = function (path) {
    if (!WB.db) return Promise.reject({code: 'no_db'});
    return WB.db.doc(path).delete();
  };
  WB.newId = function (prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  WB.slug = function (name) {
    var base = String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'golfer';
    var id = base, n = 2;
    while (golfers.some(function (g) { return g.id === id; })) id = base + '-' + n++;
    return id;
  };

  var parsedCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  function str(v, n) { return typeof v === 'string' ? v.slice(0, n || 120) : ''; }
  /* One imported session. All clubs are kept (arows: [club, ...cols]); the analysis reads the club marked as the driver (drows).
     Columns a monitor fills with zeros for a club (attack, path, face when it reads no club data) count as not measured.
     Sessions saved before peak_unit was stored hold GSPro's peak height in feet; it is read in yards here. */
  /* Shots with impossible numbers come out of every number: their row is relabelled "… (removed)", which no club
     reads. Limits by kind of club: smash (ball ÷ club speed) above the most a face can give, spin under 300 rpm or above
     the kind's ceiling, launch outside −10° to 40° (woods) or 50°, a spin axis beyond ±60°, a full-swing carry of 5 yards
     or less, club speed under 10 or over 130 mph, ball speed over 190 mph. A wood or hybrid reading club speed above
     its ball speed is removed too; on irons and wedges the ball numbers stay and only the club speed (and smash) is
     dropped. */
  var CATMAX = {wood: [1.56, 8000, 40], hybrid: [1.52, 9000, 50], iron: [1.5, 11000, 50], wedge: [1.4, 13000, 50]};
  function absurd(label, o) {
    var info = typeof clubInfo === 'function' ? clubInfo(label) : null;
    if (!info) return null;
    var cat = info.cat, mx = CATMAX[cat] || CATMAX.iron, b = o.ball_speed, c = o.club_speed, r1 = function (v) { return Math.round(v * 10) / 10; };
    if (b === null || b === undefined || b <= 0) return 'no ball speed';
    if (b > 190) return 'ball speed of ' + r1(b) + ' mph';
    if (typeof c === 'number' && (c > 130 || c < 10)) return 'club speed of ' + r1(c) + ' mph';
    if (typeof c === 'number' && c > 0 && b / c > mx[0]) return 'smash of ' + (b / c).toFixed(2) + ', above what a ' + cat + ' can give';
    if (typeof c === 'number' && c > 0 && b / c < 1 && (cat === 'wood' || cat === 'hybrid')) return 'club speed (' + r1(c) + ' mph) above the ball speed (' + r1(b) + ' mph)';
    if (typeof o.spin === 'number' && (o.spin < 300 || o.spin > mx[1])) return 'spin of ' + Math.round(o.spin).toLocaleString('en-US') + ' rpm';
    if (typeof o.launch === 'number' && (o.launch < -10 || o.launch > mx[2])) return 'launch of ' + o.launch + '°';
    if (typeof o.axis === 'number' && Math.abs(o.axis) > 60) return 'spin axis of ' + o.axis + '°';
    if (cat !== 'wedge' && typeof o.carry === 'number' && o.carry <= 5) return 'carry of ' + o.carry + ' yds';
    return null;
  }
  WB.absurd = absurd;
  /* gid is the golfer whose sessions hold the doc (its home); owner is the golfer it counts for, which differs when a
     fix moved the whole session ({to: owner}). */
  function nameOf(id) { var g = golfers.filter(function (x) { return x.id === id; })[0]; return g ? g.name : id; }
  function sessionRow(d, gid, owner, only) {
    owner = owner || gid;
    var fix = gid && raw[gid] && raw[gid].fixes ? raw[gid].fixes[d.id] || null : null, stamp = owner + '|' + (only ? only.join(',') : '') + '|' + (fix ? JSON.stringify(fix) : '');
    if (parsedCache && parsedCache.has(d)) { var hit = parsedCache.get(d)[stamp]; if (hit) return hit; }
    var b = d.data() || {}, shots = [];
    try {
      var s = JSON.parse(typeof b.shots_json === 'string' ? b.shots_json : '[]');
      if (Array.isArray(s)) shots = s.filter(Array.isArray).slice(0, 2000);
    } catch (e) { shots = []; }
    var cols = Array.isArray(b.cols) ? b.cols.filter(function (c) { return typeof c === 'string'; }).slice(0, 40) : [];
    var ci = cols.indexOf('club'), driver = str(b.driver, 30);
    var dcols = cols.filter(function (c) { return c !== 'club' && WB.COLS.indexOf(c) >= 0; });
    var at = dcols.map(function (c) { return cols.indexOf(c); });
    var pk = dcols.indexOf('peak'), feet = b.peak_unit !== 'yd';
    var arows = shots.map(function (r) {
      var row = at.map(function (k) { var v = r[k]; return typeof v === 'number' && isFinite(v) ? v : null; });
      if (pk >= 0 && feet && row[pk] !== null) row[pk] = Math.round(row[pk] / 3 * 10) / 10;
      return [ci < 0 ? 'All shots' : String(r[ci] || '').slice(0, 30)].concat(row);
    });
    var groups = {};
    arows.forEach(function (r) { (groups[r[0]] = groups[r[0]] || []).push(r); });
    Object.keys(groups).forEach(function (club) {
      var g = groups[club];
      if (g.length < 3) return;
      dcols.forEach(function (c, j) {
        if (c === 'club_speed' || c === 'ball_speed') return;
        if (g.every(function (r) { return r[j + 1] === 0 || r[j + 1] === null; })) g.forEach(function (r) { r[j + 1] = null; });
      });
    });
    /* Fixes (golfers/{id}/fixes/{session}) and the rules: relabels, shots moved out or removed by hand, shots kept
       despite the rules, and the rules themselves. The stored shots are never changed. */
    var why = {}, nocs = {}, ix = {}, keep = fix && Array.isArray(fix.keep) ? fix.keep : [];
    dcols.forEach(function (c, j) { ix[c] = j + 1; });
    arows.forEach(function (r, k) {
      if (only && only.indexOf(k) < 0) { why[k] = 'stays with ' + nameOf(gid); r[0] = r[0] + ' (moved)'; return; }
      if (!only && fix && fix.give && typeof fix.give[k] === 'string' && fix.give[k] !== gid && raw[fix.give[k]]) { why[k] = 'moved to ' + nameOf(fix.give[k]); r[0] = r[0] + ' (moved)'; return; }
      if (fix && fix.clubs && typeof fix.clubs[k] === 'string' && fix.clubs[k]) r[0] = fix.clubs[k].slice(0, 30);
      if (fix && fix.out && typeof fix.out[k] === 'string') { why[k] = fix.out[k].slice(0, 120); r[0] = r[0] + (/^moved/i.test(fix.out[k]) ? ' (moved)' : ' (removed)'); return; }
      var o = {};
      Object.keys(ix).forEach(function (c) { o[c] = r[ix[c]]; });
      var info = typeof clubInfo === 'function' ? clubInfo(r[0]) : null;
      if (info && (info.cat === 'iron' || info.cat === 'wedge') && typeof o.club_speed === 'number' && o.club_speed > 0 && typeof o.ball_speed === 'number' && o.ball_speed / o.club_speed < 1) {
        nocs[k] = o.club_speed;
        if (ix.club_speed) r[ix.club_speed] = null;
        if (ix.smash) r[ix.smash] = null;
        o.club_speed = null;
      }
      if (keep.indexOf(k) >= 0) return;
      var w = absurd(r[0], o);
      if (w) { why[k] = w; r[0] = r[0] + ' (removed)'; }
    });
    var drows = arows.filter(function (r) { return ci < 0 || r[0] === driver; }).map(function (r) { return r.slice(1); });
    var cc = {}, order = [];
    arows.forEach(function (r) { if (/ \((removed|moved)\)$/.test(r[0])) return; if (!cc[r[0]]) { cc[r[0]] = 0; order.push(r[0]); } cc[r[0]]++; });
    var clubs = order.map(function (c) { return {club: c.slice(0, 30), n: cc[c]}; }).slice(0, 30);
    var date = str(b.date, 10), week = WB.num(b.week);
    if (fix && typeof fix.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fix.date)) date = fix.date;
    if ((date !== str(b.date, 10) || owner !== gid) && date) { var pw = WB.programWeek(owner, date); if (pw !== null) week = pw; }
    var row = {
      id: d.id, week: week, date: date, file: str(b.file, 160), units: str(b.units, 40), imported_at: str(b.imported_at, 40),
      driver: driver, clubs: clubs, n_all: shots.length, cols: dcols, shots: drows, arows: arows,
      fp: str(b.fp, 60) || WB.fp(str(b.date, 10), shots, cols), src_fp: str(b.src_fp, 60), date_from: str(b.date_from, 10),
      has_raw: b.has_raw === true, schema: WB.num(b.schema) || 1, _doc: b,
      why: why, nocs: nocs, fix: fix, n_out: Object.keys(why).length, home: gid, owner: owner,
      moved_from: owner !== gid ? {golfer: gid, why: fix && typeof fix.why === 'string' ? fix.why.slice(0, 200) : ''} : null,
    };
    if (parsedCache) { var ent = parsedCache.get(d) || {}; if (Object.keys(ent).length > 8) ent = {}; ent[stamp] = row; parsedCache.set(d, ent); }
    return row;
  }

  function noDb() {
    WB.noDb = true;
    configLoaded = true;
    setData('backlog', [], 'ok');
    note('db-note', true, 'Saving is off in this view. Open the workbench in the Claude app or on claude.ai while signed in. You can still preview a CSV here.');
    schedule();
  }

  async function setupUser() {
    try {
      var user = await window.claude.use('user');
      if (!user) return;
      var own = await user.isOwner();
      if (own === false) WB.setReadOnly();
      else if (own === true) WB.canWrite = true;
    } catch (e) { /* unknown: keep the inputs; a refused write decides */ }
  }

  function drawIcon() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var g = null;
    try { g = c.getContext && c.getContext('2d'); } catch (e) { g = null; }
    if (!g) return null;
    var grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#17673f'); grd.addColorStop(1, '#0a3424');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(0, 200, 256, 56);
    g.strokeStyle = '#f2c230'; g.lineWidth = 13; g.lineCap = 'round';
    g.beginPath(); g.moveTo(60, 190); g.quadraticCurveTo(150, 18, 224, 158); g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(56, 192, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(15,74,51,0.28)';
    [[-12, -10], [2, -15], [14, -5], [-4, 1], [10, 10], [-14, 9], [0, 17], [-20, -1], [20, 4]].forEach(function (p) { g.beginPath(); g.arc(56 + p[0], 192 + p[1], 3.2, 0, Math.PI * 2); g.fill(); });
    return c.toDataURL('image/png');
  }

  async function setupDesktop() {
    var desktop = null;
    try { desktop = await window.claude.use('desktop'); } catch (e) { desktop = null; }
    if (!desktop) return;
    if (desktop.app && desktop.app.dock) {
      document.documentElement.classList.add('wb-app');
      if (!store('wb-mode')) WB.setMode('ingest', false);
      var icon = drawIcon();
      if (icon) { try { desktop.app.dock.setIcon(icon).catch(function () {}); } catch (e) { /* icon optional */ } }
    }
    if (!desktop.install) return;
    var st = 'unavailable';
    try { st = await desktop.install.state(); } catch (e) { st = 'unavailable'; }
    var btn = document.getElementById('install');
    if (!btn || st !== 'available') return;
    btn.hidden = false;
    btn.addEventListener('click', function () {
      desktop.install.request().then(function (r) {
        if (r === 'installed') { btn.textContent = 'Installing as an app…'; btn.disabled = true; }
        else if (r === 'unavailable' || r === 'failed') btn.hidden = true;
      }).catch(function () { /* needs a click: nothing to do */ });
    });
  }

  /* Every golfer's sessions with their fixes applied, including whole sessions a fix moved to them from another golfer.
     Waits until each golfer's sessions and fixes have both arrived. */
  function rebuildSessions() {
    var ids = Object.keys(raw);
    if (!ids.every(function (o) { return raw[o].sdocs && raw[o].fixes; })) return;
    var incoming = {};
    ids.forEach(function (o) { incoming[o] = []; });
    ids.forEach(function (o) {
      raw[o].imports = [];
      raw[o].sdocs.forEach(function (d) {
        var f = raw[o].fixes[d.id], to = f && typeof f.to === 'string' && f.to !== o && raw[f.to] ? f.to : null;
        if (to) { incoming[to].push(sessionRow(d, o, to)); return; }
        raw[o].imports.push(sessionRow(d, o, o));
        /* Shots given to another golfer ({give: {shot: golfer}}) count for that golfer in a session of their own. */
        var by = {};
        if (f && f.give && typeof f.give === 'object') Object.keys(f.give).forEach(function (k) { var t = f.give[k]; if (typeof t === 'string' && t !== o && raw[t] && /^\d+$/.test(k)) (by[t] = by[t] || []).push(Number(k)); });
        Object.keys(by).forEach(function (t) { incoming[t].push(sessionRow(d, o, t, by[t].sort(function (a, b) { return a - b; }))); });
      });
    });
    ids.forEach(function (o) { raw[o].imports = raw[o].imports.concat(incoming[o]); });
  }
  /* Where a session's doc lives: its home golfer, which differs from the golfer it counts for after a move. */
  WB.sessionPath = function (sid, gid) {
    var home = null;
    Object.keys(raw).some(function (o) { if ((raw[o].sdocs || []).some(function (d) { return d.id === sid; })) { home = o; return true; } return false; });
    return 'golfers/' + (home || gid) + '/sessions/' + sid;
  };
  function subscribeGolfer(db, gid) {
    if (subs[gid]) return;
    raw[gid] = {typed: null, imports: null, rounds: null, runs: null, lessons: null, fixes: null, sdocs: null, bagv: null, plans: null, tests: null};
    var rebuild = rebuildSessions;
    var fail = function (k, what) {
      return function () { raw[gid][k] = []; note('db-note', true, 'Some ' + what + ' couldn’t be loaded. Reopen the workbench to try again.'); schedule(); };
    };
    var u1 = db.collection('golfers/' + gid + '/weeks').onSnapshot(function (snap) {
      raw[gid].typed = snap.docs.filter(function (d) { return d.exists; }).map(function (d) { return Object.assign({id: d.id}, d.data()); });
      schedule();
    }, fail('typed', 'typed weeks'));
    var u2 = db.collection('golfers/' + gid + '/sessions').onSnapshot(function (snap) {
      raw[gid].sdocs = snap.docs.filter(function (d) { return d.exists; });
      rebuild();
      schedule();
    }, function () { raw[gid].sdocs = []; rebuildSessions(); note('db-note', true, 'Some imported sessions couldn’t be loaded. Reopen the workbench to try again.'); schedule(); });
    var u6 = db.collection('golfers/' + gid + '/fixes').onSnapshot(function (snap) {
      var m = {};
      snap.docs.forEach(function (d) { if (d.exists) m[d.id] = d.data(); });
      raw[gid].fixes = m;
      rebuild();
      schedule();
    }, function () { raw[gid].fixes = {}; rebuild(); schedule(); });
    var u3 = db.collection('golfers/' + gid + '/rounds').onSnapshot(function (snap) {
      raw[gid].rounds = snap.docs.filter(function (d) { return d.exists; }).map(function (d) { return {id: d.id, data: d.data()}; });
      schedule();
    }, fail('rounds', 'rounds'));
    var u4 = db.collection('golfers/' + gid + '/runs').onSnapshot(function (snap) {
      raw[gid].runs = snap.docs.filter(function (d) { return d.exists; }).map(function (d) { return {id: d.id, data: d.data()}; });
      schedule();
    }, fail('runs', 'drill runs'));
    var u5 = db.collection('golfers/' + gid + '/lessons').onSnapshot(function (snap) {
      raw[gid].lessons = snap.docs.filter(function (d) { return d.exists; }).map(function (d) { return {id: d.id, data: d.data()}; });
      schedule();
    }, fail('lessons', 'coaching lessons'));
    /* Dated bag versions (DR-03, b51): what changed in the bag and when. */
    var u7 = db.collection('golfers/' + gid + '/bag').onSnapshot(function (snap) {
      raw[gid].bagv = snap.docs.filter(function (d) { return d.exists; }).map(function (d) { return {id: d.id, data: d.data()}; });
      schedule();
    }, function () { raw[gid].bagv = []; schedule(); });
    /* Weekly drill plans set by the coach (b12): golfers/{id}/plans/{week key}. */
    var u8 = db.collection('golfers/' + gid + '/plans').onSnapshot(function (snap) {
      raw[gid].plans = snap.docs.filter(function (d) { return d.exists; }).map(function (d) { return {id: d.id, data: d.data()}; });
      schedule();
    }, function () { raw[gid].plans = []; schedule(); });
    /* Equipment tests (b11): golfers/{id}/tests/{id}. */
    var u9 = db.collection('golfers/' + gid + '/tests').onSnapshot(function (snap) {
      raw[gid].tests = snap.docs.filter(function (d) { return d.exists; }).map(function (d) { return {id: d.id, data: d.data()}; });
      schedule();
    }, function () { raw[gid].tests = []; schedule(); });
    subs[gid] = [u1, u2, u3, u4, u5, u6, u7, u8, u9];
  }

  async function boot() {
    setData('backlog', null, 'loading');
    render();
    var c = window.claude;
    if (!c || typeof c.use !== 'function') { noDb(); return; }
    setupUser();
    setupDesktop();
    var db = null;
    try { db = await c.use('db'); } catch (e) { db = null; }
    if (!db) { noDb(); return; }
    WB.db = db;
    var timer = setTimeout(function () {
      var g = selected && raw[selected];
      if (!configLoaded || (g && (g.typed === null || g.imports === null))) note('db-note', true, 'Your saved data can’t be reached yet. Anything shown may be out of date.');
    }, 10000);
    db.doc('config/conditions').onSnapshot(function (snap) { conditionsDoc = snap.exists ? snap.data() : null; schedule(); }, function () {});
    /* The yardages Eki gave for each golfer's clubs (Nov 29), used by the data audit. */
    db.doc('config/yardages').onSnapshot(function (snap) { yardDoc = snap.exists ? snap.data() : null; schedule(); }, function () {});
    db.doc('config/golfers').onSnapshot(function (snap) {
      configDoc = snap.exists ? snap.data() : null;
      var list = configDoc && Array.isArray(configDoc.list) ? configDoc.list : [];
      golfers = list.filter(function (g) { return g && typeof g.id === 'string' && ID_RE.test(g.id) && typeof g.name === 'string'; })
        .map(function (g) {
          var sp = WB.num(g.speed);
          var bs = WB.num(g.ball);
          return {id: g.id, name: g.name.slice(0, 30), start: typeof g.start === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.start) ? g.start : null, speed: sp !== null && sp >= 40 && sp <= 160 ? sp : null, ball: bs !== null && bs >= 60 && bs <= 200 ? bs : null};
        }).slice(0, 8);
      golfers.forEach(function (g) { subscribeGolfer(db, g.id); });
      if (!golfers.some(function (g) { return g.id === selected; })) selected = golfers.length ? golfers[0].id : null;
      if (!snap.metadata || !snap.metadata.fromCache) { configLoaded = true; }
      else if (golfers.length) configLoaded = true;
      if (configLoaded) { clearTimeout(timer); note('db-note', false); }
      schedule();
    }, function () {
      configLoaded = true;
      note('db-note', true, 'The golfer list couldn’t be loaded. Reopen the workbench to try again.');
      schedule();
    });
    db.collection('backlog').onSnapshot(function (snap) {
      setData('backlog', snap.docs.filter(function (d) { return d.exists; }).map(function (d) { return Object.assign({id: d.id}, d.data()); }));
    }, function () { setData('backlog', [], 'ok'); });
  }

  /* Charts redraw when their box changes width. */
  function watchSizes() {
    if (typeof ResizeObserver !== 'function') return;
    var widths = new Map(), pending = new Set(), t = null;
    var ro = new ResizeObserver(function (entries) {
      entries.forEach(function (en) {
        var w = Math.round(en.contentRect.width);
        if (widths.get(en.target) !== w) { widths.set(en.target, w); pending.add(en.target); }
      });
      clearTimeout(t);
      t = setTimeout(function () { pending.forEach(function (el) { if (!hiddenUp(el)) drawEl(el); }); pending.clear(); }, 140);
    });
    document.querySelectorAll('.wb-chartbox[data-draw]').forEach(function (el) { ro.observe(el); });
  }

  window.dash.start = function () { applyMode(); watchSizes(); boot(); };
})();
