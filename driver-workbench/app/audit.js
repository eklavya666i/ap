/* Data audit (Eki, Nov 28): every stored session of every golfer is checked for drives filed under the wrong golfer
   (by driver ball speed, which reads steadily where club speed jumps), sessions holding both golfers' drives, sessions
   unlike the golfer's normal drives, a club that reads like the driver, single shots whose numbers fit another club,
   sessions with no driver to tell the golfer by, and dates that differ from the GSPro file name. Clear cases are fixes
   to apply; unclear ones are questions. Answers are stored as fixes (golfers/{home}/fixes/{session}), which sit on top
   of the stored shots and can be undone. The owner's device keeps a short summary in audit/summary.
   The data behind each finding (Eki, Nov 28: "give me more data to classify them"): when it was hit, the day's other
   sessions, each club's ball speed and carry against both golfers' certain sessions, and where that points. Golfers'
   club numbers come only from certain sessions (drives at that golfer's ball speed, or one Eki answered), so a session
   filed under the wrong golfer can't blur either golfer's numbers. */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !document.querySelector('[data-draw="audit"]')) return;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const button = (text, fn, cls) => { const b = el('button', 'wb-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const median = (a) => { const v = a.filter(isNum).sort((x, y) => x - y); return v.length ? (v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
  const pct = (a, p) => { const v = a.filter(isNum).sort((x, y) => x - y); return v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : null; };
  const utc = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
  const day = (iso) => { const d = utc(iso); return d ? d.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'}) : '—'; };
  const wday = (iso) => { const d = utc(iso); return d ? d.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'}) : '—'; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const gname = (id) => (WB.golfers().find((g) => g.id === id) || {name: id}).name;
  const r0 = (v) => (isNum(v) ? String(Math.round(v)) : '—');
  const low = (s) => String(s || '').toLowerCase();
  const nameDate = (name) => { const m = String(name || '').match(/gspro[-_ ]?export[-_ ]?(\d{2})-(\d{2})-(\d{2})(?:\D|$)/i); return m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31 ? `20${m[3]}-${m[1]}-${m[2]}` : null; };
  /* The time in a GSPro file name (gspro-exportMM-DD-YY-hh-mm-ss), as minutes after midnight. */
  const nameTime = (name) => { const m = String(name || '').match(/gspro[-_ ]?export[-_ ]?\d{2}-\d{2}-\d{2}-(\d{2})-(\d{2})(?:\D|$)/i); return m && +m[1] <= 23 && +m[2] <= 59 ? +m[1] * 60 + +m[2] : null; };
  const sessTime = (s) => (nameDate(s.file) === s.date ? nameTime(s.file) : null);
  const clock = (t) => { if (!isNum(t)) return ''; const h = Math.floor(t / 60), m = t % 60; return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
  const M = ['ball_speed', 'launch', 'spin', 'carry'];
  const MNAME = {ball_speed: 'Ball speed', launch: 'Launch', spin: 'Spin', carry: 'Carry'};
  const MFMT = {ball_speed: (v) => `${r0(v)} mph`, launch: (v) => (isNum(v) ? `${v.toFixed(1)}°` : '—'), spin: (v) => `${r0(v)} rpm`, carry: (v) => `${r0(v)} yds`};

  /* Counted shots of a session: rows a club reads (not removed or moved), with their numbers. Kept for one audit run. */
  let shotMemo = new WeakMap();
  function shotsOf(s) {
    const had = shotMemo.get(s);
    if (had) return had;
    const ix = {};
    s.cols.forEach((c, j) => { ix[c] = j + 1; });
    const out = [];
    s.arows.forEach((r, k) => {
      const info = typeof clubInfo === 'function' ? clubInfo(r[0]) : null;
      if (!info) return;
      const o = {k, label: r[0], key: info.key, cat: info.cat, name: info.name, order: info.order};
      ['club_speed'].concat(M).forEach((c) => { o[c] = ix[c] && isNum(r[ix[c]]) ? r[ix[c]] : null; });
      out.push(o);
    });
    shotMemo.set(s, out);
    return out;
  }
  /* Each golfer's typical driver ball speed: set in Golfer settings, else the reviewed program weeks' sessions. */
  function anchors() {
    const out = {};
    WB.golfers().forEach((g) => {
      if (isNum(g.ball)) { out[g.id] = g.ball; return; }
      const meds = (WB.sessionsFor(g.id) || []).filter((s) => Number.isInteger(s.week) && s.week >= 1).map((s) => median(shotsOf(s).filter((o) => o.key === 'dr').map((o) => o.ball_speed))).filter(isNum);
      out[g.id] = meds.length ? Math.round(median(meds) * 10) / 10 : null;
    });
    return out;
  }
  /* Whether a session's golfer is certain, and how: drives at that golfer's ball speed (within 12 mph, and 15 or more
     from every other golfer's), or an answer (moved here, named as this golfer's, or kept here). */
  function settledHow(s, gid, A) {
    const fx = s.fix || {};
    if (s.moved_from && fx.to === gid) return 'answer';
    if (fx.golfer === gid || (!s.moved_from && fx.ok && fx.ok.golfer === true)) return 'answer';
    if (!isNum(A[gid])) return null;
    const dr = shotsOf(s).filter((o) => o.key === 'dr' && isNum(o.ball_speed));
    if (dr.length < 3) return null;
    const m = median(dr.map((o) => o.ball_speed));
    return Math.abs(m - A[gid]) <= 12 && Object.keys(A).every((x) => x === gid || !isNum(A[x]) || Math.abs(m - A[x]) >= 15) ? 'drives' : null;
  }
  /* Club profiles of one golfer: median, top end (85th percentile), fastest (98th) and count of each number per club. */
  function profiles(ss) {
    const by = new Map();
    ss.forEach((s) => shotsOf(s).forEach((o) => { const g = by.get(o.key) || {key: o.key, name: o.name, cat: o.cat, label: o.label, v: {}}; M.forEach((c) => { if (isNum(o[c])) (g.v[c] = g.v[c] || []).push(o[c]); }); by.set(o.key, g); }));
    by.forEach((g) => { g.med = {}; M.forEach((c) => { g.med[c] = median(g.v[c] || []); }); g.n = (g.v.ball_speed || []).length; g.top = pct(g.v.ball_speed || [], 0.85); g.max = pct(g.v.ball_speed || [], 0.98); delete g.v; });
    return by;
  }
  const SCALE = {ball_speed: (m) => Math.max(4, m * 0.06), launch: () => 3, spin: (m) => Math.max(600, m * 0.2), carry: (m) => Math.max(8, m * 0.08)};
  function dist(o, p) {
    let d = 0, n = 0;
    M.forEach((c) => { if (isNum(o[c]) && isNum(p.med[c])) { d = Math.max(d, Math.abs(o[c] - p.med[c]) / SCALE[c](p.med[c])); n++; } });
    return n >= 3 ? d : null;
  }

  /* The data behind a finding. Per club (3 shots or more): this session's median and top ball speed and carry, each
     golfer's from certain sessions, and the verdict: a top speed beyond 4% (and 2 mph) over a golfer's fastest with that
     club (20 certain shots or more) rules that golfer out; a top speed within 8% of one golfer's top end and 15% or more
     off the other's fits that golfer. The day's certain sessions add a lean when only one golfer hit them. */
  function evidence(f, s, C) {
    if (!s) return null;
    const gs = WB.golfers(), ids = gs.map((x) => x.id), sh = shotsOf(s), t = sessTime(s);
    const by = new Map();
    sh.forEach((o) => { if (!isNum(o.ball_speed)) return; const a = by.get(o.key) || {key: o.key, name: o.name, order: o.order, v: [], c: []}; a.v.push(o.ball_speed); if (isNum(o.carry)) a.c.push(o.carry); by.set(o.key, a); });
    const clubs = [...by.values()].filter((a) => a.v.length >= 3).sort((a, b) => a.order - b.order).map((a) => {
      const r = {key: a.key, name: a.name, n: a.v.length, med: median(a.v), top: pct(a.v, 0.85), carry: median(a.c), g: {}, out: [], fit: [], both: false}, d = {};
      gs.forEach((x) => {
        const p = C.prof[x.id] && C.prof[x.id].get(a.key);
        if (!p || p.n < 10) { r.g[x.id] = null; return; }
        r.g[x.id] = {med: p.med.ball_speed, top: p.top, max: p.max, carry: p.med.carry, n: p.n};
        if (p.n >= 20 && isNum(p.max) && r.top > p.max * 1.04 + 2) r.out.push(x.id);
        else if (isNum(p.top)) d[x.id] = Math.abs(r.top - p.top) / p.top;
      });
      const near = Object.keys(d).filter((id) => d[id] <= 0.08);
      if (Object.keys(d).length + r.out.length >= 2 && near.length === 1 && Object.keys(d).every((id) => id === near[0] || d[id] >= 0.15)) r.fit = near;
      else if (near.length > 1) r.both = true;
      return r;
    });
    const out = new Set(), why = [];
    const also = (t) => { if (why.length) why[why.length - 1] += ', ' + t; else why.push(t); };
    clubs.forEach((r) => r.out.forEach((id) => out.add(id)));
    const cand = ids.filter((id) => !out.has(id));
    let to = null, strength = 'none';
    if (out.size && cand.length === 1) {
      to = cand[0];
      /* Strong only when the golfer left has certain shots with a club that rules the other out, and no club fits the
         golfer ruled out (that could be both golfers in one session). */
      const contra = clubs.filter((r) => r.fit.length && r.fit[0] !== to);
      strength = clubs.some((r) => r.out.length && r.g[to]) && !contra.length ? 'strong' : 'lean';
      clubs.filter((r) => r.out.length).slice(0, 2).forEach((r) => why.push(`the ${low(r.name)}’s top speed, ${r0(r.top)} mph, is faster than ${r.out.map(gname).join(' or ')} has hit a ${low(r.name)} (fastest ${r.out.map((id) => r0(r.g[id].max)).join(' and ')} mph)`));
      if (contra.length) also(`though the ${contra.map((r) => low(r.name)).join(' and ')} speeds fit ${gname(contra[0].fit[0])}’s (both golfers in one session?)`);
    } else if (out.size && !cand.length) {
      to = 'else'; strength = 'lean';
      const r = clubs.find((x) => x.out.length);
      why.push(`the ${low(r.name)}’s top speed, ${r0(r.top)} mph, is faster than either golfer has hit a ${low(r.name)}`);
    } else {
      const votes = {};
      clubs.forEach((r) => r.fit.forEach((id) => { if (cand.indexOf(id) >= 0) votes[id] = (votes[id] || 0) + 1; }));
      const vk = Object.keys(votes);
      if (vk.length === 1) { to = vk[0]; strength = 'lean'; why.push(`the ${clubs.filter((r) => r.fit[0] === to).map((r) => low(r.name)).join(' and ')} speeds fit ${gname(to)}’s`); }
      else if (vk.length > 1) why.push('some clubs fit one golfer and some the other');
      else if (clubs.some((r) => r.both)) why.push('the speeds fit both golfers');
      else if (!clubs.some((r) => ids.filter((id) => r.g[id]).length >= 2)) why.push('too few certain shots with these clubs to compare');
      else why.push('the speeds fit neither golfer’s usual closely');
    }
    const all = (C.byDay.get(s.date) || []).map((e) => Object.assign({}, e, {me: e.sid === s.id && e.gid === f.gid}));
    all.sort((a, b) => (isNum(a.t) ? a.t : 1e9) - (isNum(b.t) ? b.t : 1e9));
    const sure = [...new Set(all.filter((e) => !e.me && e.how).map((e) => e.gid))];
    if (sure.length === 1) {
      const x = sure[0], note = `the day’s other certain sessions are ${gname(x)}’s`;
      if (strength === 'none' && cand.indexOf(x) >= 0) { to = x; strength = 'lean'; why.unshift(note); }
      else if (to === x) why.push(note);
      else if (strength === 'lean' && to !== 'else') { strength = 'none'; to = null; also('but ' + note); }
      else if (strength === 'strong') { strength = 'lean'; also('though ' + note); }
    }
    const hours = isNum(t) ? gs.map((x) => { const ts = C.hours[x.id] || []; return {id: x.id, near: ts.filter((u) => Math.abs(u - t) <= 60).length, all: ts.length}; }) : null;
    const ev = {t, clubs, day: all.slice(0, 12), hours, to, strength, why};
    if (f.type === 'club') {
      const o = sh.find((x) => x.k === f.k), fi = typeof clubInfo === 'function' ? clubInfo(f.from) : null, ti = typeof clubInfo === 'function' ? clubInfo(f.to) : null, P = C.prof[f.gid] || new Map();
      const pf = fi && P.get(fi.key), pt = ti && P.get(ti.key);
      if (o) ev.extra = {title: `Shot ${f.k + 1} against ${gname(f.gid)}’s usual`, cols: ['', 'This shot', `${f.fromName} usual`, `${f.toName} usual`], rows: M.map((c) => [c, o[c], pf ? pf.med[c] : null, pt ? pt.med[c] : null])};
    }
    if (f.type === 'clubmatch') {
      const a = sh.filter((x) => f.ks.indexOf(x.k) >= 0), P = C.prof[f.gid] || new Map(), pd = P.get('dr'), pc = P.get(f.key);
      ev.extra = {title: `The ${f.ks.length} ${low(f.name)} shots against ${gname(f.gid)}’s usual`, cols: ['', `These ${f.ks.length}`, 'Driver usual', `${f.name} usual`], rows: M.map((c) => [c, median(a.map((x) => x[c])), pd ? pd.med[c] : null, pc ? pc.med[c] : null])};
    }
    return ev;
  }

  function audit() {
    shotMemo = new WeakMap();
    const gs = WB.golfers(), A = anchors(), prof = {}, byDay = new Map(), hours = {}, rows = new Map(), out = {at: new Date().toISOString(), anchors: A, items: [], counts: {sessions: 0, shots: 0, removed: 0, nocs: 0, fixes: 0}};
    gs.forEach((g) => {
      const sure = [];
      hours[g.id] = [];
      (WB.sessionsFor(g.id) || []).forEach((s) => {
        const how = settledHow(s, g.id, A), sh = shotsOf(s), dr = sh.filter((o) => o.key === 'dr' && isNum(o.ball_speed)), t = sessTime(s);
        rows.set(g.id + '|' + s.id, s);
        if (how) { sure.push(s); if (isNum(t)) hours[g.id].push(t); }
        const a = byDay.get(s.date) || [];
        a.push({gid: g.id, sid: s.id, t, n: sh.length, nd: dr.length, dm: dr.length ? median(dr.map((o) => o.ball_speed)) : null, clubs: [...new Set(sh.map((o) => o.name))], how});
        byDay.set(s.date, a);
      });
      prof[g.id] = profiles(sure);
    });
    gs.forEach((g) => out.counts.fixes += Object.keys(WB.fixesFor(g.id) || {}).length);
    gs.forEach((g) => {
      const others = gs.filter((x) => x.id !== g.id && isNum(A[x.id]));
      (WB.sessionsFor(g.id) || []).forEach((s) => {
        out.counts.sessions++; out.counts.shots += s.arows.length;
        Object.keys(s.why || {}).forEach((k) => { if (!/^(moved|stays)/.test(s.why[k])) out.counts.removed++; });
        out.counts.nocs += Object.keys(s.nocs || {}).length;
        const ok = (s.fix && s.fix.ok) || {}, sh = shotsOf(s), dr = sh.filter((o) => o.key === 'dr' && isNum(o.ball_speed));
        const base = {gid: g.id, home: s.home || g.id, sid: s.id, date: s.date, file: s.file, n: sh.length, moved: !!s.moved_from};
        const add = (o) => out.items.push(Object.assign({}, base, o));
        /* Drives: whose they are by ball speed. A drive counts as the other golfer's only within 8 mph of their typical
           ball speed and 20 mph or more from this golfer's. */
        if (dr.length >= 3 && isNum(A[g.id]) && others.length && !ok.golfer && !s.moved_from) {
          const m = median(dr.map((o) => o.ball_speed)), near = others.map((x) => ({id: x.id, d: Math.abs(m - A[x.id])})).sort((a, b) => a.d - b.d)[0];
          const theirs = dr.filter((o) => Math.abs(o.ball_speed - A[near.id]) <= 8 && Math.abs(o.ball_speed - A[g.id]) >= 20), mine = dr.filter((o) => theirs.indexOf(o) < 0);
          if (Math.abs(m - A[g.id]) > 12 && near.d < Math.abs(m - A[g.id]) && theirs.length >= dr.length * 0.8) add({type: 'golfer', to: near.id, m, nd: dr.length, rec: true});
          else if (theirs.length >= 3 && mine.length >= 3) add({type: 'mixed', to: near.id, ks: theirs.map((o) => o.k), m1: median(mine.map((o) => o.ball_speed)), m2: median(theirs.map((o) => o.ball_speed)), nd: dr.length, rec: true});
          else if (dr.length >= 5 && m < 0.75 * A[g.id] && !ok.unlike) add({type: 'unlike', m, nd: dr.length, ks: dr.map((o) => o.k)});
        }
        /* A club that reads like the driver (a club switch missed in GSPro). */
        const dm = dr.length >= 3 ? median(dr.map((o) => o.ball_speed)) : A[g.id];
        if (isNum(dm)) {
          const groups = new Map();
          sh.filter((o) => o.key !== 'dr' && o.cat !== 'wedge' && isNum(o.ball_speed)).forEach((o) => { const a = groups.get(o.key) || []; a.push(o); groups.set(o.key, a); });
          groups.forEach((a, key) => {
            if (a.length < 5 || ok['club:' + key]) return;
            const m = median(a.map((o) => o.ball_speed)), sp = median(a.map((o) => o.spin)), lim = a[0].cat === 'wood' ? 0.98 : a[0].cat === 'hybrid' ? 0.95 : 0.9;
            if (m >= lim * dm && (!isNum(sp) || sp < 3500)) add({type: 'clubmatch', key, label: a[0].label, name: a[0].name, ks: a.map((o) => o.k), m, dm, sp, rec: true});
          });
        }
        /* Single shots whose numbers fit another of the golfer's clubs far better than their own (woods, hybrids, irons). */
        const P = prof[g.id];
        sh.filter((o) => o.cat !== 'wedge' && !ok['shot:' + o.k]).forEach((o) => {
          const own = P.get(o.key);
          if (!own || own.n < 10) return;
          const dOwn = dist(o, own);
          if (!isNum(dOwn) || dOwn <= 4) return;
          let best = null;
          P.forEach((p) => { if (p.key === o.key || p.n < 10 || p.cat === 'wedge') return; const d = dist(o, p); if (isNum(d) && (!best || d < best.d)) best = {p, d}; });
          if (best && best.d < 1.5 && Math.abs(best.p.med.ball_speed - own.med.ball_speed) >= own.med.ball_speed * 0.15) add({type: 'club', k: o.k, from: o.label, to: best.p.label, toName: best.p.name, fromName: o.name, ball: o.ball_speed, carry: o.carry, spin: o.spin, rec: true});
        });
        /* No driver: whose session by the top end of each club's ball speed against each golfer's. */
        if (!dr.length && !ok.who && sh.length && !s.moved_from) {
          const by = new Map();
          sh.forEach((o) => { if (isNum(o.ball_speed)) { const a = by.get(o.key) || []; a.push(o.ball_speed); by.set(o.key, a); } });
          const votes = {};
          let compared = 0;
          by.forEach((v, key) => {
            if (v.length < 3) return;
            const top = pct(v, 0.85), fits = gs.map((x) => { const p = prof[x.id].get(key); return p && p.n >= 10 && isNum(p.top) ? {id: x.id, d: Math.abs(top - p.top) / p.top} : null; }).filter(Boolean).sort((a, b) => a.d - b.d);
            if (fits.length < 2) return;
            compared++;
            if (fits[0].d <= 0.08 && fits[1].d >= 0.15) votes[fits[0].id] = (votes[fits[0].id] || 0) + 1;
          });
          const top = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
          if (top && top[1] === compared && top[0] !== g.id) add({type: 'golfer', to: top[0], nodriver: true, clubs: [...by.keys()].length, rec: true});
          else if (!top || top[1] < compared) add({type: 'who', clubs: [...new Set(sh.map((o) => o.name))].slice(0, 6), top: pct(sh.map((o) => o.ball_speed), 0.85)});
        }
        /* The date against the GSPro file name. */
        const nd = nameDate(s.file);
        if (nd && nd !== s.date && !/ · \d{4}-/.test(s.file) && !ok.date && !(s.fix && s.fix.date)) add({type: 'date', to: nd, rec: true});
      });
    });
    const C = {A, prof, byDay, hours};
    out.items.forEach((f) => { f.ev = f.type === 'date' ? null : evidence(f, rows.get(f.gid + '|' + f.sid), C); });
    return out;
  }
  WB.audit = audit;

  /* Plain words for each finding, and its choices: [label, apply(fix) or null to skip, recommended, choice id]. */
  function describe(f) {
    const who = gname(f.gid), sess = `${who}, ${day(f.date)} · ${String(f.file || 'session').replace(/\.csv$/i, '').slice(0, 44)}`;
    const out = (fx, reason, ks) => { fx.out = Object.assign({}, fx.out); ks.forEach((k) => { fx.out[k] = reason; }); };
    switch (f.type) {
      case 'golfer': return {sess, text: f.nodriver ? `No driver here, but every club’s top speeds match ${gname(f.to)}.` : `${plural(f.nd, 'drive')} at a median ${r0(f.m)} mph ball speed match ${gname(f.to)} (about ${r0(WB.audit.last && WB.audit.last.anchors[f.to])}), not ${who} (about ${r0(WB.audit.last && WB.audit.last.anchors[f.gid])}).`,
        choices: [[`Move to ${gname(f.to)}`, (fx) => { if (f.to === f.home) delete fx.to; else fx.to = f.to; }, true], [`Keep with ${who}`, (fx) => { fx.ok = Object.assign({}, fx.ok, {golfer: true}); }], ['Someone else', (fx) => { out(fx, 'someone else hit it', [...Array(2000).keys()]); fx.ok = Object.assign({}, fx.ok, {golfer: true}); }]]};
      case 'mixed': return {sess, text: `Both golfers’ drives: ${plural(f.ks.length, 'drive')} at a median ${r0(f.m2)} mph are ${gname(f.to)}’s; the rest sit at ${r0(f.m1)} mph.`,
        choices: [[`Give those ${f.ks.length} to ${gname(f.to)}`, (fx) => { fx.give = Object.assign({}, fx.give); f.ks.forEach((k) => { fx.give[k] = f.to; }); fx.ok = Object.assign({}, fx.ok, {golfer: true}); }, true], ['Keep as it is', (fx) => { fx.ok = Object.assign({}, fx.ok, {golfer: true}); }]]};
      case 'unlike': return {sess, text: `${plural(f.nd, 'drive')} at a median ${r0(f.m)} mph ball speed, well under ${who}’s usual ${r0(WB.audit.last && WB.audit.last.anchors[f.gid])}. Half swings, another club or another player?`,
        choices: [['Half swings', (fx) => { fx.clubs = Object.assign({}, fx.clubs); f.ks.forEach((k) => { fx.clubs[k] = 'Unknown (half driver)'; }); fx.ok = Object.assign({}, fx.ok, {unlike: true}); }], ['Another club', (fx) => { fx.clubs = Object.assign({}, fx.clubs); f.ks.forEach((k) => { fx.clubs[k] = 'Unknown club'; }); fx.ok = Object.assign({}, fx.ok, {unlike: true}); }], ['Someone else', (fx) => { out(fx, 'someone else hit it', f.ks); fx.ok = Object.assign({}, fx.ok, {unlike: true}); }], ['Real drives', (fx) => { fx.ok = Object.assign({}, fx.ok, {unlike: true}); }]]};
      case 'clubmatch': return {sess, text: `${plural(f.ks.length, f.name + ' shot')} read like the driver: ${r0(f.m)} mph ball speed against ${r0(f.dm)}${isNum(f.sp) ? `, ${r0(f.sp)} rpm` : ''}. Was GSPro left on the ${f.name.toLowerCase()}?`,
        choices: [['They were drives', (fx) => { fx.clubs = Object.assign({}, fx.clubs); f.ks.forEach((k) => { fx.clubs[k] = 'DR'; }); }, true], [`Keep as ${f.name.toLowerCase()}`, (fx) => { fx.ok = Object.assign({}, fx.ok, {['club:' + f.key]: true}); }]]};
      case 'club': return {sess, text: `Shot ${f.k + 1}, stored as ${f.fromName.toLowerCase()}, reads like ${f.toName.toLowerCase()}: ${r0(f.ball)} mph ball speed, ${r0(f.carry)} yds carry${isNum(f.spin) ? `, ${r0(f.spin)} rpm` : ''}.`,
        choices: [[`Make it ${f.toName.toLowerCase()}`, (fx) => { fx.clubs = Object.assign({}, fx.clubs, {[f.k]: f.to}); }, true], ['Keep it', (fx) => { fx.ok = Object.assign({}, fx.ok, {['shot:' + f.k]: true}); }]]};
      case 'who': return {sess, text: `${plural(f.n, 'shot')} with no driver (${f.clubs.join(', ').toLowerCase()}; top ball speed ${r0(f.top)} mph): their speeds can’t tell the golfer. Who hit them?`,
        choices: WB.golfers().map((x) => [x.name, (fx) => { if (x.id === f.home) delete fx.to; else fx.to = x.id; fx.golfer = x.id; fx.ok = Object.assign({}, fx.ok, {who: true}); }, false, x.id]).concat([['Someone else', (fx) => { out(fx, 'someone else hit it', [...Array(2000).keys()]); fx.ok = Object.assign({}, fx.ok, {who: true}); }, false, 'else'], ['Not sure', (fx) => { fx.ok = Object.assign({}, fx.ok, {who: true}); }, false, 'unsure']])};
      case 'date': return {sess, text: `Saved as ${day(f.date)}, but the GSPro file name says ${day(f.to)}.`,
        choices: [[`Use ${day(f.to)}`, (fx) => { fx.date = f.to; }, true], ['Keep the saved date', (fx) => { fx.ok = Object.assign({}, fx.ok, {date: true}); }]]};
      default: return {sess, text: '', choices: []};
    }
  }
  async function answer(f, apply) {
    const path = `golfers/${f.home}/fixes/${f.sid}`, cur = (WB.fixesFor(f.home) || {})[f.sid] || {}, fx = JSON.parse(JSON.stringify(cur));
    apply(fx);
    fx.schema = 1; fx.by = 'audit'; fx.at = new Date().toISOString();
    if (fx.out) Object.keys(fx.out).forEach((k) => { if (/^\d+$/.test(k) && Number(k) >= ((WB.sessionsFor(f.gid) || []).find((s) => s.id === f.sid) || {arows: []}).arows.length) delete fx.out[k]; });
    await WB.save(path, fx);
  }
  const FIXDESC = (fx) => [fx.to ? `counts for ${gname(fx.to)}` : '', fx.give ? `${plural(Object.keys(fx.give).length, 'shot')} given to ${[...new Set(Object.values(fx.give))].map(gname).join(' and ')}` : '', fx.clubs ? `${plural(Object.keys(fx.clubs).length, 'club')} relabelled` : '', fx.out ? `${plural(Object.keys(fx.out).length, 'shot')} taken out` : '', fx.keep && fx.keep.length ? `${plural(fx.keep.length, 'shot')} kept` : '', fx.date ? `date ${day(fx.date)}` : '', fx.golfer && !fx.to ? `${gname(fx.golfer)}’s, as answered` : ''].filter(Boolean).join('; ');

  /* The data, in words and tables. */
  const leanOf = (f) => (f.ev && (f.type === 'who' || f.type === 'unlike') ? f.ev : null);
  function leanText(f) {
    const v = f.ev, who = v.to === 'else' ? 'someone else' : v.to ? gname(v.to) : '';
    const where = v.to && v.to !== 'else' ? (v.to === f.gid ? ' (where it’s filed)' : ` (filed under ${gname(f.gid)})`) : '';
    return `${v.strength === 'none' ? 'No lean' : `${v.strength === 'strong' ? 'Points to' : 'Leans'} ${who}${where}`}${v.why.length ? ': ' + v.why.join('; ') : ''}.`;
  }
  const dayText = (e) => `${isNum(e.t) ? clock(e.t) : 'Time unknown'} · ${gname(e.gid)} · ${e.nd >= 3 ? `${e.nd} drives at ${r0(e.dm)} mph` : `${plural(e.n, 'shot')}${e.clubs.length ? ' (' + e.clubs.slice(0, 3).map(low).join(', ') + (e.clubs.length > 3 ? '…' : '') + ')' : ''}`}${e.me ? ' · this session' : e.how ? ' · certain' : ''}`;
  const fitText = (r) => [r.fit.length ? gname(r.fit[0]) : r.both ? 'Both' : '', r.out.length ? 'not ' + r.out.map(gname).join(' or ') : ''].filter(Boolean).join(', ') || '—';
  function table(head, body) {
    const t = el('table', 'wb-table ph-audit-t'), th = el('thead'), hr = el('tr'), tb = el('tbody');
    head.forEach((h) => hr.append(el('th', '', h)));
    th.append(hr);
    body.forEach((cells) => { const tr = el('tr'); cells.forEach((c, i) => tr.append(el(i ? 'td' : 'th', '', c))); tb.append(tr); });
    t.append(th, tb);
    return t;
  }
  function dataBox(f) {
    const v = f.ev, gs = WB.golfers(), box = el('details', 'ph-audit-ev');
    box.append(el('summary', '', 'Show the data'));
    box.append(el('p', '', `When: ${wday(f.date)}${isNum(v.t) ? ', ' + clock(v.t) + ' (the file’s time)' : ''}. Filed under ${gname(f.home)}${f.home !== f.gid ? `; counts for ${gname(f.gid)}` : ''}.`));
    if (v.day.length > 1) {
      box.append(el('p', 'ph-audit-h', 'That day'));
      const ul = el('ul', 'ph-audit-day');
      v.day.forEach((e) => ul.append(el('li', e.me ? 'ph-audit-me' : '', dayText(e))));
      box.append(ul);
    } else box.append(el('p', '', 'That day: no other sessions.'));
    if (v.clubs.length) {
      box.append(el('p', 'ph-audit-h', 'Ball speed by club: median / top, and carry'));
      box.append(table(['Club', 'Shots', 'This session'].concat(gs.map((x) => x.name), ['Fits']), v.clubs.map((r) => [r.name, String(r.n), `${r0(r.med)} / top ${r0(r.top)} mph${isNum(r.carry) ? `, ${r0(r.carry)} yds` : ''}`].concat(gs.map((x) => { const g = r.g[x.id]; return g ? `${r0(g.med)} / top ${r0(g.top)} mph, fastest ${r0(g.max)}${isNum(g.carry) ? `, ${r0(g.carry)} yds` : ''} (${g.n} shots)` : 'Too few certain shots'; }), [fitText(r)]))));
    }
    if (v.hours) box.append(el('p', '', `Certain sessions within an hour of ${clock(v.t)}: ${v.hours.map((h) => `${gname(h.id)} ${h.near} of ${h.all}`).join(', ')}.`));
    if (v.extra) {
      box.append(el('p', 'ph-audit-h', v.extra.title));
      box.append(table(v.extra.cols, v.extra.rows.map(([c, ...vals]) => [MNAME[c]].concat(vals.map(MFMT[c])))));
    }
    box.append(el('p', 'wb-sub', 'Top is the 85th percentile; fastest the 98th. Golfers’ numbers come only from certain sessions: drives at that golfer’s ball speed, or ones you answered.'));
    return box;
  }
  function evLines(f) {
    const v = f.ev;
    if (!v) return [];
    const lines = [];
    if (leanOf(f)) lines.push('  Data: ' + leanText(f));
    lines.push(`  When: ${wday(f.date)}${isNum(v.t) ? ' ' + clock(v.t) : ''}. That day: ${v.day.filter((e) => !e.me).map(dayText).join('; ') || 'no other sessions'}.`);
    if (v.clubs.length) lines.push('  Clubs: ' + v.clubs.map((r) => `${low(r.name)} ${r0(r.med)}/top ${r0(r.top)} mph (${WB.golfers().map((x) => { const g = r.g[x.id]; return `${x.name} ${g ? `${r0(g.med)}/top ${r0(g.top)}/fastest ${r0(g.max)}` : '—'}`; }).join(', ')}; fits ${fitText(r)})`).join('; ') + '.');
    return lines;
  }
  const newest = (a, b) => String(b.date || '').localeCompare(String(a.date || '')) || ((b.ev && isNum(b.ev.t) ? b.ev.t : -1) - (a.ev && isNum(a.ev.t) ? a.ev.t : -1));

  let memo = null, busy = false, lastSaved = 0, lastKey = '';
  dash.draw('audit', (box) => {
    box.replaceChildren();
    const gs = WB.golfers();
    if (!gs.length || gs.some((g) => WB.sessionsFor(g.id) === null || WB.fixesFor(g.id) === null)) { box.append(el('p', 'wb-note', 'Loading every golfer’s sessions…')); return; }
    const key = gs.map((g) => [WB.sessionsFor(g.id), WB.fixesFor(g.id)]).flat();
    if (!memo || memo.key.length !== key.length || memo.key.some((v, i) => v !== key[i])) memo = {key, res: audit()};
    const R = memo.res;
    WB.audit.last = R;
    const sum = el('div', 'wb-card ph-audit-sum');
    sum.append(el('p', 'ph-audit-big', `${R.counts.sessions.toLocaleString('en-US')} sessions and ${R.counts.shots.toLocaleString('en-US')} shots checked`));
    sum.append(el('p', '', `${plural(R.counts.removed, 'shot')} removed for impossible numbers; ${plural(R.counts.nocs, 'club speed')} dropped as misreads (club speed above the ball speed on irons and wedges); ${plural(R.counts.fixes, 'session')} with fixes in place.`));
    sum.append(el('p', 'wb-sub', `Golfers are told apart by driver ball speed: ${gs.map((g) => `${g.name} about ${r0(R.anchors[g.id])} mph`).join(', ')}${gs.some((g) => !isNum(g.ball)) ? ' (learned from the reviewed weeks; set it in Golfer settings)' : ' (Golfer settings)'}. Each question has its data under Show the data.`));
    box.append(sum);
    const clear = R.items.filter((f) => f.rec).sort(newest), asks = R.items.filter((f) => !f.rec).sort(newest);
    const say = el('p', 'wb-msg', '');
    say.setAttribute('role', 'status');
    const list = (title, items, all) => {
      const c = el('div', 'wb-card ph-audit-list');
      c.append(el('h3', '', `${title} (${items.length})`));
      if (!items.length) { c.append(el('p', 'wb-note', all ? 'Nothing here.' : 'No questions left.')); return c; }
      if (all) {
        const w = el('div', 'wb-actions wb-write');
        w.append(button(`Apply all ${items.length}`, async () => {
          if (busy) return;
          busy = true; say.textContent = 'Applying…';
          for (const f of items) { const d = describe(f), ch = d.choices.find((x) => x[2]); if (ch) { try { await answer(f, ch[1]); } catch (e) { /* the next run shows it again */ } } }
          busy = false; say.textContent = 'Applied. Each fix can be undone below.';
        }, 'wb-btn-main'), say);
        c.append(w);
      } else {
        c.append(el('p', 'wb-sub', 'Each golfer you name adds that session to that golfer’s numbers, so the questions left get clearer.'));
        /* Questions where a club's top speed rules one golfer out: answer them all with the data's golfer. */
        const sure = items.filter((f) => f.type === 'who' && f.ev && f.ev.strength === 'strong' && gs.some((x) => x.id === f.ev.to));
        if (sure.length) {
          const w = el('div', 'wb-actions wb-write'), msg = el('p', 'wb-msg', '');
          msg.setAttribute('role', 'status');
          w.append(button(`Answer the ${sure.length} the data points to`, async () => {
            if (busy) return;
            busy = true; msg.textContent = 'Answering…';
            for (const f of sure) {
              const to = f.ev.to, why = ('Data: ' + f.ev.why.join('; ')).slice(0, 200);
              try { await answer(f, (fx) => { if (to === f.home) delete fx.to; else fx.to = to; fx.golfer = to; fx.ok = Object.assign({}, fx.ok, {who: true}); fx.why = why; }); } catch (e) { /* the next run shows it again */ }
            }
            busy = false; msg.textContent = 'Answered. Each one can be undone under Fixes in place.';
          }, 'wb-btn-main'), msg);
          c.append(el('p', 'wb-sub', `In ${plural(sure.length, 'question')}, a club’s top speed is faster than one golfer has ever hit it.`), w);
        }
      }
      const ul = el('ul', 'ph-audit-items');
      items.slice(0, 60).forEach((f) => {
        const d = describe(f), li = el('li', 'ph-audit-item'), ln = leanOf(f);
        li.append(el('p', 'ph-audit-s', d.sess), el('p', '', d.text));
        if (ln) { const p = el('p', 'ph-audit-lean ph-lean-' + ln.strength); p.append(el('b', '', 'Data: '), document.createTextNode(leanText(f))); li.append(p); }
        if (f.ev) li.append(dataBox(f));
        const w = el('div', 'wb-actions wb-write');
        d.choices.forEach(([label, fn, rec, id]) => {
          const hi = rec || (f.type === 'who' && ln && ln.strength !== 'none' && id === ln.to);
          w.append(button(label + (rec && !all ? ' (recommended)' : ''), async (e) => { e.target.disabled = true; try { await answer(f, fn); } catch (err) { e.target.disabled = false; e.target.textContent = 'Not saved: try again'; } }, hi ? 'wb-btn-sm wb-btn-main' : 'wb-btn-sm'));
        });
        li.append(w);
        ul.append(li);
      });
      c.append(ul);
      if (items.length > 60) c.append(el('p', 'wb-note', `Showing the newest 60 of ${items.length}; the rest show as these are answered.`));
      return c;
    };
    box.append(list('Questions for you', asks, false), list('Clear fixes', clear, true));
    /* Fixes in place, each with Undo. */
    const fc = el('div', 'wb-card ph-audit-list');
    const fixes = [];
    gs.forEach((g) => Object.entries(WB.fixesFor(g.id) || {}).forEach(([sid, fx]) => { const s = (WB.sessionsFor(g.id) || []).concat(...gs.map((x) => WB.sessionsFor(x.id) || [])).find((x) => x.id === sid); fixes.push({home: g.id, sid, fx, s}); }));
    fc.append(el('h3', '', `Fixes in place (${fixes.length})`));
    if (!fixes.length) fc.append(el('p', 'wb-note', 'None yet.'));
    const ul = el('ul', 'ph-audit-items');
    fixes.sort((a, b) => String(b.fx.at || '').localeCompare(String(a.fx.at || ''))).slice(0, 80).forEach(({home, sid, fx, s}) => {
      const li = el('li', 'ph-audit-item');
      li.append(el('p', 'ph-audit-s', `${gname(home)}, ${s ? day(s.date) + ' · ' + String(s.file || '').replace(/\.csv$/i, '').slice(0, 44) : sid}`), el('p', '', FIXDESC(fx) || 'Checked: kept as it is.'));
      if (fx.why) li.append(el('p', 'wb-sub', fx.why));
      const w = el('div', 'wb-actions wb-write');
      w.append(button('Undo', async (ev) => { ev.target.disabled = true; try { await WB.remove(`golfers/${home}/fixes/${sid}`); } catch (e) { ev.target.disabled = false; } }, 'wb-btn-sm'));
      li.append(w);
      ul.append(li);
    });
    fc.append(ul);
    box.append(fc);
    const copy = el('div', 'wb-actions');
    copy.append(button('Copy the audit as text', async (ev) => {
      const text = [`Pin High data audit, ${new Date(R.at).toLocaleString()}`, `${R.counts.sessions} sessions, ${R.counts.shots} shots; ${R.counts.removed} removed; ${R.counts.nocs} club speeds dropped; ${R.counts.fixes} sessions with fixes.`]
        .concat(...asks.concat(clear).map((f) => { const d = describe(f); return [`- [${f.rec ? 'fix' : 'question'}] ${d.sess}: ${d.text}`].concat(evLines(f)); })).join('\n');
      try { await navigator.clipboard.writeText(text); ev.target.textContent = 'Copied'; } catch (e) { ev.target.textContent = 'Copying isn’t allowed here'; }
    }, 'wb-btn-sm'));
    box.append(copy);
    /* A short summary for checks to read: the owner's device writes it when it changes, at most every 10 minutes. */
    const sk = JSON.stringify([R.counts, R.items.length]);
    if (WB.canWrite === true && (sk !== lastKey || Date.now() - lastSaved > 6e5) && Date.now() - lastSaved > 6e4) {
      lastKey = sk; lastSaved = Date.now();
      const items = asks.concat(clear).slice(0, 150).map((f) => { const d = describe(f), v = f.ev; return {type: f.type, gid: f.gid, sid: f.sid, date: f.date, file: String(f.file || '').slice(0, 60), rec: !!f.rec, text: d.text.slice(0, 220), lean: v && v.strength !== 'none' ? v.to : null, strength: v ? v.strength : null, why: v ? v.why.join('; ').slice(0, 200) : ''}; });
      WB.save('audit/summary', {schema: 1, at: R.at, anchors: R.anchors, counts: R.counts, open: R.items.length, items}).catch(() => {});
    }
  });
})();
