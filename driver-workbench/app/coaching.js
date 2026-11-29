/* Coaching insights (b68) and the Coaching view's overview (b69). Claude reads each lesson's transcript for the
   coach's cues, drills, goals, numbers and homework (stored as the lesson's `insights`), right after a lesson is
   saved or from a button. Each lesson shows the numbers around it: driver club and ball speed for swing and fitness
   lessons (14 days either side), putts and the mental rating from rounds for putting and mental (28 days either
   side). The overview shows each coach's playbook, open homework (ticked off on the lesson), themes that repeat
   across lessons, and, on request, where the coaches agree or pull in different directions (golfers/{id}/coaching/
   compare). The Drill studio lists the coaches' drills and open homework. */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !document.getElementById('coach-form')) return;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const button = (text, fn, cls) => { const b = el('button', 'wb-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const fmtDay = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'}) : ''; };
  const med = (a) => { const v = a.filter(isNum).sort((x, y) => x - y); return v.length ? (v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
  const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const VIEW = {Swing: ['flight', 'swing'], Putting: ['rounds'], Mental: ['rounds'], Fitness: ['driver']};
  let sample = null;
  (async () => { try { sample = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('sample') : null; } catch (e) { sample = null; } dash.redraw('coach'); })();
  async function ask(prompt) {
    if (typeof sample.json === 'function') return sample.json(prompt, {modelTier: 'default'});
    const r = await sample(prompt, {modelTier: 'default'});
    const m = String((r && r.text) || '').match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  }
  const busy = new Set(), errs = new Map();

  /* What Claude returns is checked and trimmed before it is kept. */
  function clean(o) {
    o = o && typeof o === 'object' ? o : {};
    const list = (a, n, f) => (Array.isArray(a) ? a.map(f).filter(Boolean).slice(0, n) : []);
    return {
      summary: str(o.summary, 600),
      cues: list(o.cues, 8, (x) => str(x, 160) || null),
      drills: list(o.drills, 6, (x) => (x && str(x.name, 80) ? {name: str(x.name, 80), how: str(x.how, 240), dose: str(x.dose, 80)} : null)),
      goals: list(o.goals, 5, (x) => (x && str(x.goal, 160) ? {goal: str(x.goal, 160), target: str(x.target, 80)} : null)),
      numbers: list(o.numbers, 8, (x) => (x && str(x.what, 80) && (str(x.value, 40) || isNum(x.value)) ? {what: str(x.what, 80), value: isNum(x.value) ? String(x.value) : str(x.value, 40)} : null)),
      homework: list(o.homework, 8, (x) => (x && str(x.task, 200) ? {task: str(x.task, 200), due: /^\d{4}-\d{2}-\d{2}$/.test(String(x.due || '')) ? x.due : ''} : null)),
      themes: list(o.themes, 5, (x) => str(x, 30).toLowerCase() || null),
    };
  }
  async function read(gid, l) {
    if (!sample || busy.has(l.id)) return;
    busy.add(l.id); errs.delete(l.id); dash.redraw('coach');
    try {
      const d = l.data, g = WB.golfers().find((x) => x.id === gid), text = await WB.lessonText(gid, l), cut = text.length > 60000;
      if (!text.trim()) throw new Error('empty');
      const prompt = 'You read transcripts and notes of golf coaching sessions for a junior golfer and pull out what the golfer should take away. ' +
        `Coach: the ${d.area.toLowerCase()} coach${d.coach ? ', ' + d.coach : ''}. Kind: ${d.kind}. Date: ${d.date}. Golfer: ${g ? g.name : 'the golfer'}.\n` +
        'Return JSON only, in this shape: {"summary": string (two or three plain sentences), "cues": [string] (the coach\'s key cues or thoughts, in their words where possible, at most 8), ' +
        '"drills": [{"name": string, "how": string (one sentence), "dose": string or null (reps, sets or time)}] (at most 6), "goals": [{"goal": string, "target": string or null}] (at most 5), ' +
        '"numbers": [{"what": string, "value": string}] (numbers the coach mentioned, such as speeds, distances, counts or ratings, at most 8), ' +
        '"homework": [{"task": string, "due": "YYYY-MM-DD" or null}] (at most 8), "themes": [string] (one or two words each, such as "tempo", "start line", "speed training", "routine", at most 5)}. ' +
        'Use only what the transcript says; leave a list empty rather than guess.\n' +
        `Transcript${cut ? ' (the first 60,000 characters)' : ''}:\n"""\n${text.slice(0, 60000)}\n"""`;
      const ins = clean(await ask(prompt));
      await WB.patch(`golfers/${gid}/lessons/${l.id}`, {insights: ins, insights_at: new Date().toISOString()});
    } catch (e) {
      const code = e && e.code;
      if (code === 'not_granted') sample = null;
      errs.set(l.id, code === 'rate_limited' ? 'Too many requests just now. Try again in a minute.' : code === 'not_granted' ? 'Reading with Claude isn’t allowed in this view.' : 'Claude couldn’t read this one. Try again.');
    }
    busy.delete(l.id);
    dash.redraw('coach');
  }
  WB.coachReadLesson = read;
  WB.coachRefresh = async () => { try { sample = await window.claude.use('sample'); } catch (e) { sample = null; } dash.redraw('coach'); dash.redraw('coachdrills'); };
  WB.coachAfterSave = (r) => { if (sample) read(r.gid, {id: r.id, data: r.lesson}); };

  /* Numbers around a lesson. */
  function around(g, l) {
    const d = l.data, day = 864e5, t0 = Date.parse(d.date + 'T12:00:00Z');
    const win = (x, a, b) => { const t = Date.parse(String(x) + 'T12:00:00Z'); return isFinite(t) && t >= t0 + a * day && t < t0 + b * day; };
    if (d.area === 'Swing' || d.area === 'Fitness') {
      const im = dash.data('imports_all');
      if (!im || im.status !== 'ok' || typeof WB.clubShots !== 'function') return null;
      let dr = null;
      try { dr = WB.clubShots(im.data, 'dr').get('dr'); } catch (e) { dr = null; }
      const shots = dr && dr.weeks ? [].concat(...[...dr.weeks.values()]).filter((s) => s && s.date) : [], A = shots.filter((s) => win(s.date, -14, 0)), B = shots.filter((s) => win(s.date, 0, 15));
      if (A.length < 5 || B.length < 5) return {note: `Needs 5 drives in the two weeks before and after; there are ${A.length} and ${B.length}.`};
      const rows = [['Club speed (mph)', med(A.map((s) => s.club)), med(B.map((s) => s.club)), 1], ['Ball speed (mph)', med(A.map((s) => s.ball)), med(B.map((s) => s.ball)), 1]];
      if (d.area === 'Swing') { const pct = (a) => { const o = a.filter((s) => isNum(s.offline)); return o.length ? o.filter((s) => Math.abs(s.offline) <= 15).length / o.length * 100 : null; }; rows.push(['In the 30-yard fairway (%)', pct(A), pct(B), 0]); }
      return {rows, n: [A.length, B.length], span: '14 days', unit: 'drives'};
    }
    const rs = (WB.roundsFor(g.id) || []).map((r) => r.data || {}).filter((r) => r.live !== true && /^\d{4}-\d{2}-\d{2}$/.test(r.date || ''));
    const A = rs.filter((r) => win(r.date, -28, 0)), B = rs.filter((r) => win(r.date, 0, 29));
    /* After a mental lesson, the tournament rounds that followed it (complete ones only) with what happened. */
    const tours = d.area !== 'Mental' ? [] : B.filter((r) => r.kind === 'Tournament').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
      .map((r) => ({date: r.date, course: str(r.course, 60), score: isNum(r.score) ? r.score : null, mental: r.ratings && isNum(r.ratings.mental) ? r.ratings.mental : null, what: str(r.what, 220)}));
    if (!A.length || !B.length) return {note: `Needs a round in the four weeks before and after; there ${A.length === 1 ? 'is' : 'are'} ${A.length} and ${B.length}.`, tours};
    if (d.area === 'Putting') {
      const per18 = (list, f) => { let n = 0, holes = 0; list.forEach((r) => (Array.isArray(r.holes) ? r.holes : []).forEach((h) => { if (h && isNum(h.putts)) { n += f(h.putts); holes++; } })); return holes ? n / holes * 18 : null; };
      return {rows: [['Putts per 18', per18(A, (p) => p), per18(B, (p) => p), 1], ['Three-putts per 18', per18(A, (p) => (p >= 3 ? 1 : 0)), per18(B, (p) => (p >= 3 ? 1 : 0)), 1]], n: [A.length, B.length], span: '28 days', unit: 'rounds'};
    }
    const avg = (list) => { const v = list.map((r) => r.ratings && r.ratings.mental).filter(isNum); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    return {rows: [['Mental game rating (1–5)', avg(A), avg(B), 1]], n: [A.length, B.length], span: '28 days', unit: 'rounds', tours};
  }
  WB.coachAround = around;

  async function toggleDone(g, l, i) {
    const done = new Set(Array.isArray(l.data.done) ? l.data.done : []);
    if (done.has(i)) done.delete(i); else done.add(i);
    try { await WB.patch(`golfers/${g.id}/lessons/${l.id}`, {done: [...done].sort((a, b) => a - b)}); } catch (e) { /* the list stays as it was */ }
  }
  function homeworkList(g, l, items) {
    const ul = el('ul', 'wb-hw');
    const done = new Set(Array.isArray(l.data.done) ? l.data.done : []);
    items.forEach(({h, i}) => {
      const li = el('li'), lab = el('label', 'wb-hw-item'), cb = el('input');
      cb.type = 'checkbox'; cb.checked = done.has(i); cb.className = 'wb-write';
      cb.addEventListener('change', () => toggleDone(g, l, i));
      lab.append(cb, el('span', done.has(i) ? 'wb-hw-done' : '', h.task + (h.due ? ` (by ${fmtDay(h.due)})` : '')));
      li.append(lab); ul.append(li);
    });
    return ul;
  }

  WB.coachInsightsCard = (li, g, l) => {
    const d = l.data, ins = d.insights;
    if (!ins) {
      if (busy.has(l.id)) li.append(el('p', 'wb-note', 'Claude is reading the transcript…'));
      else if (sample) { const w = el('div', 'wb-actions wb-write'); w.append(button('Read it with Claude', () => read(g.id, l))); li.append(w); }
      if (errs.has(l.id)) li.append(el('p', 'wb-msg wb-badc', errs.get(l.id)));
      return;
    }
    if (ins.summary) li.append(el('p', 'wb-lesson-sum', ins.summary));
    if (ins.themes && ins.themes.length) { const p = el('p', 'wb-round-ratings'); ins.themes.forEach((t) => p.append(el('span', 'wb-chip none', t))); li.append(p); }
    const sect = (title, items, f) => { if (!items || !items.length) return; li.append(el('h4', 'wb-lesson-h', title)); const ul = el('ul', 'wb-lesson-list'); items.forEach((x) => ul.append(el('li', '', f(x)))); li.append(ul); };
    sect('Cues', ins.cues, (x) => x);
    sect('Drills', ins.drills, (x) => x.name + (x.how ? ': ' + x.how : '') + (x.dose ? ` (${x.dose})` : ''));
    sect('Goals', ins.goals, (x) => x.goal + (x.target ? ` (target: ${x.target})` : ''));
    sect('Numbers mentioned', ins.numbers, (x) => `${x.what}: ${x.value}`);
    if (ins.homework && ins.homework.length) { li.append(el('h4', 'wb-lesson-h', 'Homework')); li.append(homeworkList(g, l, ins.homework.map((h, i) => ({h, i})))); }
    const a = around(g, l);
    if (a) {
      li.append(el('h4', 'wb-lesson-h', 'Numbers around this lesson'));
      if (a.note) li.append(el('p', 'wb-note', a.note));
      else {
        const fx = (v, k) => (isNum(v) ? v.toFixed(k) : '—'), t = el('table', 'wb-table wb-around'), hr = t.createTHead().insertRow();
        ['', 'Before', 'After', 'Change'].forEach((x, k) => { const th = el('th', k ? '' : 'wb-l', x); th.scope = 'col'; hr.append(th); });
        const tb = t.createTBody();
        a.rows.forEach(([lab, b, c, k]) => { const tr = tb.insertRow(), th = el('th', 'wb-l', lab); th.scope = 'row'; tr.append(th); tr.insertCell().textContent = fx(b, k); tr.insertCell().textContent = fx(c, k); const r = isNum(b) && isNum(c) ? +(c - b).toFixed(k) : null; tr.insertCell().textContent = r === null ? '—' : r === 0 ? '0' : (r > 0 ? '+' : '−') + Math.abs(r).toFixed(k); });
        const w = el('div', 'wb-scroll'); w.append(t); li.append(w);
        li.append(el('p', 'wb-sub', `${a.span} either side of ${fmtDay(d.date)}: ${a.n[0]} and ${a.n[1]} ${a.unit}. A change this small can be noise.`));
      }
      if (a.tours && a.tours.length) {
        li.append(el('h4', 'wb-lesson-h', 'Tournament rounds since'));
        const ul = el('ul', 'wb-lesson-list');
        a.tours.forEach((t) => ul.append(el('li', '', `${fmtDay(t.date)} · ${t.course || 'Tournament'}${t.score !== null ? ' · ' + t.score : ''}${t.mental !== null ? ` · mental ${t.mental}/5` : ''}${t.what ? ': ' + t.what + (t.what.length >= 220 ? '…' : '') : ''}`)));
        li.append(ul);
      }
      const vs = VIEW[d.area] || [];
      if (vs.length) { const w = el('div', 'wb-actions'); vs.forEach((v) => w.append(button('Open ' + WB.viewName(v), () => WB.setView(v)))); li.append(w); }
    }
    if (busy.has(l.id)) li.append(el('p', 'wb-note', 'Claude is reading the transcript again…'));
    else if (sample) { const w = el('div', 'wb-actions wb-write'); w.append(button('Read it again with Claude', () => read(g.id, l), 'wb-btn-sm')); li.append(w); }
  };

  /* Overview: playbooks, open homework, themes, and the coaches compared. */
  const cmp = new Map(), cmpBusy = new Set();
  async function loadCompare(gid) {
    if (cmp.has(gid)) return;
    cmp.set(gid, null);
    try { const s = await WB.db.doc(`golfers/${gid}/coaching/compare`).get(); cmp.set(gid, s && s.exists ? s.data() : false); } catch (e) { cmp.set(gid, false); }
    dash.redraw('coach');
  }
  async function compare(g, ls) {
    if (!sample || cmpBusy.has(g.id)) return;
    cmpBusy.add(g.id); dash.redraw('coach');
    try {
      const lines = ls.filter((l) => l.data.insights).slice(0, 30).map((l) => { const d = l.data, i = d.insights; return `- ${d.date}, ${d.area.toLowerCase()} coach ${d.coach || '(unnamed)'}: ${i.summary} Cues: ${i.cues.join('; ')}. Drills: ${i.drills.map((x) => x.name).join('; ')}. Homework: ${i.homework.map((x) => x.task).join('; ')}.`; });
      const out = await ask('Several coaches work with the same junior golfer. From what each said (below), list where they agree and where they pull in different directions. ' +
        'Return JSON only: {"agree": [string] (at most 5), "tension": [string] (at most 5)}. Each item is one plain sentence naming the coaches. Use only what is below; leave a list empty when there is nothing.\n' + lines.join('\n'));
      const o = out && typeof out === 'object' ? out : {};
      const doc = {agree: (Array.isArray(o.agree) ? o.agree : []).map((x) => str(x, 240)).filter(Boolean).slice(0, 5), tension: (Array.isArray(o.tension) ? o.tension : []).map((x) => str(x, 240)).filter(Boolean).slice(0, 5), lessons: lines.length, at: new Date().toISOString()};
      await WB.save(`golfers/${g.id}/coaching/compare`, doc);
      cmp.set(g.id, doc);
    } catch (e) { cmp.set(g.id, Object.assign({}, cmp.get(g.id) || {}, {err: 'Claude couldn’t compare the coaches just now. Try again.'})); }
    cmpBusy.delete(g.id);
    dash.redraw('coach');
  }
  const who = (d) => d.coach || 'The ' + d.area.toLowerCase() + ' coach';
  /* Across the years (Eki, Nov 29: Brian's lessons go back five years, Bill Maher's two, and Craig Welty's too; show what keeps
     getting called out so the gaps show, and what is emerging). Themes are Claude's one- or two-word tags on each lesson,
     matched in lower case with a trailing s dropped. "The last year" counts back 12 months from today. */
  const normTheme = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/([a-z]{3,})s$/, '$1');
  const fmtYDay = (t) => new Date(t).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'});
  function acrossYears(ls) {
    const c = el('div', 'wb-card wb-coach-card ph-years'), Y = 365.25 * 864e5, now = Date.now(), th = new Map();
    ls.forEach((l) => {
      const d = l.data, t = Date.parse((d.date || '') + 'T12:00:00Z');
      if (!isFinite(t)) return;
      [...new Set((d.insights.themes || []).map(normTheme).filter(Boolean))].forEach((k) => {
        const a = th.get(k) || {label: k, ts: [], coaches: new Set(), years: new Map()};
        a.ts.push(t); a.coaches.add(who(d)); a.years.set(d.date.slice(0, 4), (a.years.get(d.date.slice(0, 4)) || 0) + 1);
        th.set(k, a);
      });
    });
    const all = [...th.values()].map((a) => { a.ts.sort((x, y) => x - y); a.n = a.ts.length; a.first = a.ts[0]; a.last = a.ts[a.n - 1]; a.recent = a.ts.filter((t) => now - t <= Y).length; a.before = a.n - a.recent; return a; });
    const dates = ls.map((l) => l.data.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '')).sort(), coaches = new Set(ls.map((l) => who(l.data)));
    c.append(el('h3', '', 'Across the years'));
    if (!all.length) { c.append(el('p', 'wb-note', 'As lessons from different years come in, this shows what the coaches keep calling out, what is still open, what is new and what has gone quiet.')); return c; }
    c.append(el('p', 'wb-sub', `${ls.length} lesson${ls.length === 1 ? '' : 's'} from ${dates[0].slice(0, 4)} to ${dates[dates.length - 1].slice(0, 4)}, ${coaches.size} coach${coaches.size === 1 ? '' : 'es'}. Themes are Claude’s tags on each lesson.`));
    const coachList = (a) => [...a.coaches].sort().join(', ');
    const span = (a) => { const y0 = new Date(a.first).getUTCFullYear(), y1 = new Date(a.last).getUTCFullYear(); return y0 === y1 ? String(y0) : `${y0}–${y1}`; };
    let shown = 0;
    const sec = (title, note, items, line) => {
      if (!items.length) return;
      shown++;
      c.append(el('p', 'wb-lesson-h', title));
      if (note) c.append(el('p', 'wb-sub', note));
      const ul = el('ul', 'wb-lesson-list');
      items.slice(0, 6).forEach((a) => ul.append(el('li', '', line(a))));
      c.append(ul);
    };
    const still = all.filter((a) => a.n >= 3 && a.last - a.first >= Y / 2 && a.recent >= 1).sort((a, b) => b.n - a.n);
    sec('Still being called out', 'Raised in 3 or more lessons over six months or more, and again in the last year: the gaps that haven’t closed.', still, (a) => `${a.label}: ${a.n} lessons, ${span(a)} (${coachList(a)}); last ${fmtYDay(a.last)}`);
    sec('New or growing', 'Raised more in the last 12 months than in all the time before.', all.filter((a) => a.recent >= 2 && a.recent > a.before && still.indexOf(a) < 0).sort((a, b) => b.recent - a.recent), (a) => `${a.label}: ${a.recent} in the last year${a.before ? `, ${a.before} before` : ', none before'} (${coachList(a)})`);
    sec('Gone quiet', 'Raised 3 or more times before but not in the last 12 months: maybe sorted, worth checking.', all.filter((a) => a.n >= 3 && a.recent === 0).sort((a, b) => b.n - a.n), (a) => `${a.label}: ${a.n} lessons, ${span(a)}; last ${fmtYDay(a.last)}`);
    sec('More than one coach says it', '', all.filter((a) => a.coaches.size >= 2).sort((a, b) => b.coaches.size - a.coaches.size || b.n - a.n), (a) => `${a.label}: ${coachList(a)} (${a.n} lessons)`);
    const years = [...new Set(dates.map((d) => d.slice(0, 4)))];
    const top = all.filter((a) => a.n >= 2).sort((a, b) => b.n - a.n).slice(0, 10);
    if (years.length >= 2 && top.length) {
      shown++;
      c.append(el('p', 'wb-lesson-h', 'Themes by year'));
      const t = el('table', 'wb-table ph-years-t'), th2 = el('thead'), hr = el('tr'), tb = el('tbody');
      ['Theme'].concat(years, ['Coaches']).forEach((h) => hr.append(el('th', '', h)));
      th2.append(hr);
      top.forEach((a) => {
        const tr = el('tr');
        tr.append(el('th', 'wb-l', a.label));
        years.forEach((y) => { const n = a.years.get(y) || 0, td = el('td', n ? 'ph-yr-on' : 'ph-yr-off', n ? String(n) : '·'); td.style.setProperty('--n', String(Math.min(1, n / 4))); tr.append(td); });
        tr.append(el('td', '', coachList(a)));
        tb.append(tr);
      });
      t.append(th2, tb);
      const wrap = el('div', 'wb-scroll');
      wrap.append(t);
      c.append(wrap);
    }
    if (!shown) c.append(el('p', 'wb-note', 'Nothing repeats yet. A theme shows here once it comes up in two lessons or more.'));
    return c;
  }
  function openHomework(ls) {
    const out = [];
    ls.forEach((l) => { const done = new Set(Array.isArray(l.data.done) ? l.data.done : []); ((l.data.insights && l.data.insights.homework) || []).forEach((h, i) => { if (!done.has(i)) out.push({l, h, i}); }); });
    return out;
  }
  WB.coachOverview = (box, g, ls) => {
    const withIns = ls.filter((l) => l.data.insights);
    if (!withIns.length) { if (sample) box.append(el('p', 'wb-note', 'Each lesson gets Claude’s reading: the cues, drills, goals and homework. Tap Read it with Claude on a lesson.')); return; }
    const ov = el('div', 'wb-coach-ov');
    /* Each coach's playbook: cues and drills from their latest two lessons Claude has read. */
    const by = new Map();
    withIns.forEach((l) => { const k = (l.data.coach || l.data.area).toLowerCase(); const a = by.get(k) || []; a.push(l); by.set(k, a); });
    const pb = el('div', 'wb-card wb-coach-card');
    pb.append(el('h3', '', 'Each coach’s playbook'));
    const grid = el('div', 'wb-playbooks');
    [...by.values()].forEach((list) => {
      const last = list.slice(0, 2), d = list[0].data, c = el('div', 'wb-playbook');
      c.append(el('h4', '', `${who(d)} · ${d.area}`), el('p', 'wb-sub', `Latest: ${fmtDay(d.date)} · ${list.length} lesson${list.length === 1 ? '' : 's'}`));
      const cues = [...new Set(last.flatMap((l) => l.data.insights.cues || []))].slice(0, 6), drills = [...new Set(last.flatMap((l) => (l.data.insights.drills || []).map((x) => x.name)))].slice(0, 4);
      if (cues.length) { const ul = el('ul', 'wb-lesson-list'); cues.forEach((x) => ul.append(el('li', '', x))); c.append(el('p', 'wb-lesson-h', 'Cues'), ul); }
      if (drills.length) c.append(el('p', '', 'Drills: ' + drills.join(', ')));
      grid.append(c);
    });
    pb.append(grid);
    ov.append(pb);
    /* Open homework, newest lesson first. */
    const hw = openHomework(withIns);
    const hc = el('div', 'wb-card wb-coach-card');
    hc.append(el('h3', '', hw.length ? `Open homework: ${hw.length}` : 'No open homework'));
    if (hw.length) {
      const groups = new Map();
      hw.slice(0, 24).forEach((x) => { const a = groups.get(x.l.id) || {l: x.l, items: []}; a.items.push(x); groups.set(x.l.id, a); });
      [...groups.values()].forEach(({l, items}) => { hc.append(el('p', 'wb-sub', `${who(l.data)} · ${fmtDay(l.data.date)}`)); hc.append(homeworkList(g, l, items.map((x) => ({h: x.h, i: x.i})))); });
    }
    ov.append(hc);
    /* Across the years (b86). */
    ov.append(acrossYears(withIns));
    /* Themes that come up in two or more lessons. */
    const th = new Map();
    withIns.forEach((l) => (l.data.insights.themes || []).forEach((t) => { const a = th.get(t) || {t, lessons: 0, coaches: new Set()}; a.lessons++; a.coaches.add(who(l.data)); th.set(t, a); }));
    const rep = [...th.values()].filter((x) => x.lessons >= 2).sort((a, b) => b.lessons - a.lessons);
    const tc = el('div', 'wb-card wb-coach-card');
    tc.hidden = withIns.some((l) => l.data.insights.themes && l.data.insights.themes.length) && rep.length > 0 && new Set(withIns.map((l) => String(l.data.date || '').slice(0, 4))).size >= 2;
    tc.append(el('h3', '', 'Themes that keep coming up'));
    if (rep.length) { const ul = el('ul', 'wb-lesson-list'); rep.slice(0, 8).forEach((x) => ul.append(el('li', '', `${x.t}: ${x.lessons} lessons (${[...x.coaches].join(', ')})`))); tc.append(ul); }
    else tc.append(el('p', 'wb-note', 'No theme has come up in two lessons yet.'));
    ov.append(tc);
    /* Where the coaches agree or pull in different directions. */
    if (by.size >= 2) {
      loadCompare(g.id);
      const c = cmp.get(g.id), cc = el('div', 'wb-card wb-coach-card');
      cc.append(el('h3', '', 'Where the coaches agree and differ'));
      if (c && (c.agree || c.tension)) {
        const part = (title, items) => { if (!items || !items.length) return; cc.append(el('p', 'wb-lesson-h', title)); const ul = el('ul', 'wb-lesson-list'); items.forEach((x) => ul.append(el('li', '', x))); cc.append(ul); };
        part('They agree', c.agree); part('They pull in different directions', c.tension);
        if (!(c.agree || []).length && !(c.tension || []).length) cc.append(el('p', 'wb-note', 'Nothing stood out either way.'));
        if (c.at) cc.append(el('p', 'wb-sub', `From ${c.lessons} lessons, ${fmtDay(c.at.slice(0, 10))}.`));
      }
      if (c && c.err) cc.append(el('p', 'wb-msg wb-badc', c.err));
      if (cmpBusy.has(g.id)) cc.append(el('p', 'wb-note', 'Claude is comparing the coaches…'));
      else if (sample) { const w = el('div', 'wb-actions wb-write'); w.append(button(c && c.at ? 'Compare them again' : 'Compare the coaches with Claude', () => compare(g, withIns))); cc.append(w); }
      ov.append(cc);
    }
    box.append(ov);
  };

  /* The Drill studio's card: the coaches' drills and open homework, from each coach's latest lesson. */
  dash.draw('coachdrills', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g || typeof WB.coachLessons !== 'function') return;
    const ls = WB.coachLessons(g).filter((l) => l.data.insights);
    if (!ls.length) { box.append(el('p', 'wb-note', 'Drills and homework from the coaches show here once a lesson is in Coaching and Claude has read it.')); return; }
    const latest = new Map();
    ls.forEach((l) => { const k = (l.data.coach || l.data.area).toLowerCase(); if (!latest.has(k)) latest.set(k, l); });
    const ul = el('ul', 'wb-lesson-list');
    [...latest.values()].forEach((l) => {
      const i = l.data.insights, done = new Set(Array.isArray(l.data.done) ? l.data.done : []);
      (i.drills || []).forEach((x) => ul.append(el('li', '', `${x.name}${x.dose ? ` (${x.dose})` : ''} · ${who(l.data)}, ${fmtDay(l.data.date)}`)));
      (i.homework || []).forEach((h, k) => { if (!done.has(k)) ul.append(el('li', '', `Homework: ${h.task} · ${who(l.data)}`)); });
    });
    if (!ul.children.length) box.append(el('p', 'wb-note', 'The latest lessons name no drills or open homework.'));
    else box.append(ul);
    const w = el('div', 'wb-actions');
    w.append(button('Open Coaching', () => WB.setView('coach')));
    box.append(w);
  });
})();
