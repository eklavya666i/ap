/* Insight engine and weekly digest (FR-19, backlog b49), and This week's Next week's plan, Signals and Recent
   sessions (design package v1.1 §3, cards 5, 6 and 8; backlog b73).
   The checks run on the stored sessions every time the data changes, so each import is checked as soon as it lands:
   what moved for real between the last two weeks with drives (a change of at least twice its standard error), the club
   speed trend over up to 8 weeks, the most common miss, and which tagged drills moved their number. Each insight
   carries the metric, the change, the shots behind it, how sure it is, the evidence and the action to take. The weekly
   digest sums up one program week and copies as text for the golfer or a coach. */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !window.LAB) return;
  const X = window.LAB, MINW = 5;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const button = (text, fn, cls) => { const b = el('button', 'wb-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
  const sdv = (a) => { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1)); };
  const median = (a) => { const v = a.filter(isNum).sort((x, y) => x - y); return v.length ? (v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
  const fx = (v, dp) => (!isNum(v) ? '—' : dp === 0 ? Math.round(v).toLocaleString('en-US') : v.toFixed(dp));
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const day = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'}) : ''; };
  const ok = (id) => { const d = dash.data(id); return d.status === 'ok' ? d.data : null; };
  /* Stock drives: the driver, counted, a full swing and not inside a drill block. */
  const stock = (s) => s.key === 'dr' && s.used && Number.isInteger(s.week) && (!s.swing || s.swing === 'Full') && !s.drill;
  function theilSen(pts) {
    const sl = [];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[j][0] !== pts[i][0]) sl.push((pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0]));
    return median(sl);
  }

  /* Metrics checked week on week: label, unit, decimals, which way is better, the smallest change worth a line, weight. */
  const MET = [
    {k: 'club_speed', label: 'Club speed', unit: ' mph', dp: 1, up: true, min: 0.5, w: 1.2, view: 'driver'},
    {k: 'ball_speed', label: 'Ball speed', unit: ' mph', dp: 1, up: true, min: 0.8, w: 1.1, view: 'driver'},
    {k: 'smash', label: 'Smash', unit: '', dp: 2, up: true, min: 0.01, w: 1, view: 'swing'},
    {k: 'std', label: 'Standard total', unit: ' yds', dp: 0, up: true, min: 3, w: 1.2, view: 'driver'},
    {k: 'corr', label: 'In the corridor', unit: '%', dp: 0, up: true, min: 8, w: 1.1, view: 'flight', kind: 'prop'},
    {k: 'hla', label: 'Start-line spread', unit: '°', dp: 1, up: false, min: 0.4, w: 0.8, view: 'flight', kind: 'spread'},
    {k: 'axis', label: 'Curve spread', unit: '°', dp: 1, up: false, min: 0.8, w: 0.8, view: 'flight', kind: 'spread'},
  ];
  const ACT = {
    club_speed: ['Speed work is landing: keep the speed ladder in the plan and check smash holds at the new speed.', 'Slower than the week before: check for a short or tired session; if it repeats next week, put the speed ladder back in the plan.'],
    ball_speed: ['More ball speed: see how much came from strike (smash) and how much from club speed.', 'Less ball speed: check smash first (strike), then club speed.'],
    smash: ['Strike is better: keep a centered-strike block in the warm-up.', 'Strike slipped: log face-spray zones this week to see where on the face it moved (Centered strike drill).'],
    std: ['Longer at standard conditions: the Path to 260 shows what is left and where it comes from.', 'Shorter at standard conditions: compare launch and spin in the Driver screen at the same speed.'],
    corr: ['More drives in play: keep the full routine on every ball.', 'Fewer drives in play: Ball flight shows the most common miss and why; the start-line gate fits a start problem.'],
    hla: ['Start line is tighter: keep the gate drill in the warm-up.', 'Start line is wider: run the start-line gate (10 drives through a 2–3° gate).'],
    axis: ['Curve is steadier: the stock shape is settling.', 'Curve spread widened: run the stock shape window drill.'],
  };
  function stat(m, shots, ctx) {
    if (m.kind === 'prop') {
      const o = shots.filter((s) => isNum(s.offline)), n = o.length;
      if (n < MINW) return null;
      const k = o.filter((s) => Math.abs(s.offline) <= ctx.half).length, p = k / n;
      return {v: p * 100, se: Math.sqrt(Math.max(p * (1 - p), 0.25 / n) / n) * 100, n, k};
    }
    const vals = shots.map((s) => (m.k === 'std' ? (isNum(s.total) && isNum(ctx.ratio(s.week)) ? s.total * ctx.ratio(s.week) : null) : s[m.k])).filter(isNum), n = vals.length;
    if (n < MINW) return null;
    const s = sdv(vals);
    return m.kind === 'spread' ? {v: s, se: s / Math.sqrt(2 * (n - 1)), n} : {v: mean(vals), se: s / Math.sqrt(n), n};
  }
  function changeInsight(m, A, B, d, z, wa, wb) {
    const good = (d > 0) === m.up, wk = `week ${WB.wk(wa)}`;
    const headline = m.kind === 'prop' ? `${fx(B.v, 0)}% of drives in the corridor, ${d > 0 ? 'up' : 'down'} ${fx(Math.abs(d), 0)} points on ${wk}`
      : m.kind === 'spread' ? `${m.k === 'hla' ? 'Start line' : 'Curve'} ${d < 0 ? 'tighter' : 'wider'}: spread ${fx(B.v, 1)}° against ${fx(A.v, 1)}° in ${wk}`
        : `${m.label} ${d > 0 ? 'up' : 'down'} ${fx(Math.abs(d), m.dp)}${m.unit} on ${wk}`;
    const what = m.kind === 'prop' ? `${B.k} of ${B.n} drives in week ${WB.wk(wb)} finished inside the corridor, against ${A.k} of ${A.n} in ${wk}`
      : `${m.kind === 'spread' ? 'The spread (standard deviation)' : 'The average'} of ${B.n} normal drives in week ${WB.wk(wb)} against ${A.n} in ${wk}`;
    return {id: 'chg-' + m.k, kind: 'change', metric: m.label, from: A.v, to: B.v, change: d, good, z,
      figs: `${fx(A.v, m.dp)} → ${fx(B.v, m.dp)}${m.unit}`, shots: `${A.n} and ${B.n} drives`,
      confidence: z >= 3 && A.n >= 15 && B.n >= 15 ? 'High' : 'Medium', headline,
      evidence: `${what}. The change is ${z >= 10 ? 'over 10' : z.toFixed(1)} times its standard error, so it is unlikely to be noise.`,
      action: ACT[m.k][good ? 0 : 1], view: m.view, score: Math.min(z, 6) * m.w};
  }

  /* Every check for one program week (the latest with 5 or more stock drives unless ctx.week names one). */
  function checks(shots, ctx) {
    const dr = (shots || []).filter(stock), by = new Map();
    dr.forEach((s) => { const a = by.get(s.week) || []; a.push(s); by.set(s.week, a); });
    const weeks = [...by.keys()].filter((w) => by.get(w).length >= MINW).sort((a, b) => a - b);
    const out = {weeks, week: null, prev: null, items: [], steady: [], latest: weeks.length ? weeks[weeks.length - 1] : null};
    if (!weeks.length) return out;
    const wb = Number.isInteger(ctx.week) ? ctx.week : out.latest;
    out.week = wb;
    if (!weeks.includes(wb)) return out;
    const before = weeks.filter((w) => w < wb), wa = before.length ? before[before.length - 1] : null;
    out.prev = wa;
    if (wa !== null) MET.forEach((m) => {
      const A = stat(m, by.get(wa), ctx), B = stat(m, by.get(wb), ctx);
      if (!A || !B) return;
      const d = B.v - A.v, se = Math.sqrt(A.se * A.se + B.se * B.se), z = se > 0 ? Math.abs(d) / se : d ? 99 : 0;
      if (z < 2 || Math.abs(d) < m.min) out.steady.push(m.label.toLowerCase());
      else out.items.push(changeInsight(m, A, B, d, z, wa, wb));
    });
    /* Club speed over up to 8 weeks: the Theil–Sen slope of weekly averages, so one odd week can't swing it. */
    const pts = weeks.filter((w) => w <= wb).slice(-8).map((w) => [w, mean(by.get(w).map((s) => s.club_speed).filter(isNum)), by.get(w).length]).filter((q) => isNum(q[1]));
    const sl = pts.length >= 4 ? theilSen(pts) : null;
    if (isNum(sl) && Math.abs(sl) >= 0.25) {
      const n = pts.reduce((t, q) => t + q[2], 0), up = sl > 0, f0 = pts[0][1], f1 = pts[pts.length - 1][1];
      const need = ctx.speedFor, away = up && isNum(need) && need > f1 ? Math.ceil((need - f1) / sl) : null;
      out.items.push({id: 'trend-club', kind: 'trend', metric: 'Club speed trend', from: f0, to: f1, change: sl, good: up,
        figs: `${up ? '+' : '−'}${Math.abs(sl).toFixed(2)} mph a week`, shots: `${n} drives over ${pts.length} weeks`,
        confidence: pts.length >= 6 ? 'High' : 'Medium',
        headline: `Club speed ${up ? 'rising' : 'falling'} ${Math.abs(sl).toFixed(2)} mph a week over ${pts.length} weeks`,
        evidence: `Weekly averages went from ${f0.toFixed(1)} to ${f1.toFixed(1)} mph across weeks ${WB.wk(pts[0][0])}–${WB.wk(pts[pts.length - 1][0])}. The slope is the median of every week-to-week slope (Theil–Sen), which one odd week can't swing.`,
        action: up ? (away ? `At this rate the ${need.toFixed(1)} mph that 260 needs is about ${plural(away, 'week')} away; keep the speed work in the plan.` : 'Keep the speed work in the plan.') : 'Put the speed ladder back in next week’s plan, and check rest and workload.',
        view: 'progress', score: (pts.length >= 6 ? 5 : 3.5) * 1.1});
    }
    /* The most common miss over the last two weeks: drives outside the corridor, named by start line and curve. */
    const named = dr.filter((s) => s.week <= wb && s.week > wb - 2 && isNum(s.offline) && X.patternOf(s));
    if (named.length >= 10) {
      const cnt = new Map();
      named.filter((s) => Math.abs(s.offline) > ctx.half).forEach((s) => { const p = X.patternOf(s); cnt.set(p, (cnt.get(p) || 0) + 1); });
      const top = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0];
      if (top && top[1] >= 3 && top[1] / named.length >= 0.15) {
        const earlier = dr.filter((s) => s.week <= wb - 2 && s.week > wb - 6 && isNum(s.offline) && X.patternOf(s));
        const pb = earlier.length >= 10 ? earlier.filter((s) => Math.abs(s.offline) > ctx.half && X.patternOf(s) === top[0]).length / earlier.length * 100 : null;
        const pct = top[1] / named.length * 100, name = X.PNAME[top[0]] || top[0], start = top[0].split('-')[0];
        out.items.push({id: 'miss', kind: 'miss', metric: 'Most common miss', from: pb, to: pct, change: isNum(pb) ? pct - pb : null, good: isNum(pb) && pct < pb - 5,
          figs: isNum(pb) ? `${Math.round(pb)}% → ${Math.round(pct)}% of drives` : `${Math.round(pct)}% of drives`, shots: `${named.length} drives`,
          confidence: named.length >= 25 ? 'High' : 'Medium',
          headline: `${name} is the most common miss: ${Math.round(pct)}% of drives in the last two weeks`,
          evidence: `${top[1]} of ${named.length} normal drives finished outside the ${ctx.half * 2}-yard corridor as a ${name.toLowerCase()}${isNum(pb) ? `, against ${Math.round(pb)}% in the four weeks before` : ''}. A start beyond ±2° and a curve beyond ±3° name the pattern.`,
          action: start !== 'straight' ? 'Start-line gate: 10 drives through a 2–3° gate of alignment sticks. Ball flight shows whether the face or the path leads.' : 'Stock shape window: 10 stock shapes, then 5 of the opposite shape. Ball flight shows why it curves.',
          view: 'flight', score: 3 + Math.min(pct / 10, 3)});
      }
    }
    /* Tagged drills that moved their number (the Drill studio's before and after), for the latest week only. */
    if (wb === out.latest) ((ctx.drills && ctx.drills.eff) || []).filter((e) => e.verdict === 'Worked' || e.verdict === 'Worse').slice(0, 3).forEach((e) => {
      const f = (v) => (e.dp === 0 ? String(Math.round(v)) : v.toFixed(e.dp)), metric = e.metric.split(',')[0];
      out.items.push({id: 'drill-' + e.name, kind: 'drill', metric, from: e.a, to: e.b, change: e.b - e.a, good: e.verdict === 'Worked',
        figs: `${f(e.a)} → ${f(e.b)}`, shots: `${e.n} tagged shots`, confidence: 'Medium',
        headline: e.verdict === 'Worked' ? `${e.name} worked: ${metric.toLowerCase()} from ${f(e.a)} to ${f(e.b)}` : `${e.name} hasn’t helped yet: ${metric.toLowerCase()} from ${f(e.a)} to ${f(e.b)}`,
        evidence: `Stock shots outside the drill blocks, two weeks before the drill against the weeks after; ${e.n} shots were tagged with it in weeks ${WB.wk(e.w0)}–${WB.wk(e.w1)}. A change over 3% counts.`,
        action: e.verdict === 'Worked' ? 'Keep it in the plan until the number holds for two more weeks.' : 'Swap it for the next prescription, or check the setup with the coach.',
        view: 'drills', score: 3 + Math.min(Math.abs(e.ch) * 20, 2)});
    });
    out.items.sort((a, b) => b.score - a.score);
    return out;
  }
  function ctxOf(goals, drills, week) {
    const p = dash.params(), rmap = new Map(((goals && goals.weeks) || []).map((w) => [w.week, w.ratio]));
    return {half: (Number(p.corridor) > 0 ? Number(p.corridor) : 30) / 2, ratio: (w) => rmap.get(w), speedFor: goals && isNum(goals.speedFor) ? goals.speedFor : null, drills, week};
  }
  WB.insightChecks = checks;
  dash.calc('insights', {inputs: ['labshots', 'goals', 'drills'], fn: (shots, goals, drills) => checks(shots, ctxOf(goals, drills))});

  const VNAME = (v) => (typeof WB.viewName === 'function' ? WB.viewName(v) : v);
  function insightCard(it) {
    const c = el('div', 'ph-ins ' + (it.good ? 'good' : 'watch'));
    const h = el('p', 'ph-ins-h');
    h.append(el('span', 'lab-st ' + (it.good ? 'wb-okc' : 'wb-warnc'), it.good ? 'Good' : 'Watch'), ' ', el('b', '', it.headline));
    const m = el('p', 'ph-ins-m');
    [it.metric, it.figs, it.shots, it.confidence + ' confidence'].forEach((t) => m.append(el('span', 'ph-ins-chip', t)));
    const a = el('p', 'ph-ins-a');
    a.append(el('b', '', 'Do: '), it.action);
    c.append(h, m, el('p', 'wb-sub', it.evidence), a);
    const w = el('div', 'wb-actions');
    w.append(button('Open ' + VNAME(it.view), () => WB.setView(it.view), 'wb-btn-sm'));
    c.append(w);
    return c;
  }
  let showAll = false;
  dash.draw('insights', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g) { box.append(el('p', 'wb-note', 'Pick a golfer at the top.')); return; }
    const d = dash.data('insights');
    if (d.status !== 'ok') { box.append(el('p', 'wb-note', d.status === 'loading' ? 'Loading…' : 'The insights couldn’t be worked out.')); return; }
    const I = d.data;
    if (I.week === null) { box.append(el('p', 'wb-note', 'Insights start once a week has 5 or more normal drives (full swings, not drill shots).')); return; }
    const all = ok('imports_all') || [];
    let lastAt = '';
    all.forEach((i) => { if (i.imported_at > lastAt) lastAt = i.imported_at; });
    box.append(el('p', 'wb-sub', `Week ${WB.wk(I.week)}${I.prev !== null ? ` against week ${WB.wk(I.prev)}` : ''} for ${g.name}${lastAt ? `, checked through the import of ${new Date(lastAt).toLocaleString([], {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})}` : ''}. A change counts when it is at least twice its standard error.`));
    if (!I.items.length) {
      box.append(el('p', 'wb-note', I.prev === null ? 'One week with drives so far: changes show once a second week lands.' : `No real change between weeks ${WB.wk(I.prev)} and ${WB.wk(I.week)}${I.steady.length ? `: ${I.steady.join(', ')} moved within the noise` : ''}.`));
      return;
    }
    const list = el('div', 'ph-ins-list');
    I.items.slice(0, showAll ? 12 : 4).forEach((it) => list.append(insightCard(it)));
    box.append(list);
    if (I.items.length > 4) { const w = el('div', 'wb-actions'); w.append(button(showAll ? 'Show fewer' : `Show all ${I.items.length}`, () => { showAll = !showAll; dash.redraw('insights'); })); box.append(w); }
    if (I.steady.length) box.append(el('p', 'wb-sub', `Within the noise: ${I.steady.join(', ')}.`));
  });

  /* Next week's plan: up to three drills from the prescriptions, each with why, the expected change and the model gain;
     drills from the coaches' latest lessons fill any open places. */
  function current() {
    const shots = (ok('labshots') || []).filter(stock);
    if (!shots.length) return null;
    const top = Math.max(...shots.map((s) => s.week)), r = shots.filter((s) => s.week > top - 2), p = dash.params(), half = (Number(p.corridor) > 0 ? Number(p.corridor) : 30) / 2;
    const av = (k) => mean(r.map((s) => s[k]).filter(isNum)), sp = (k) => sdv(r.map((s) => s[k]).filter(isNum)), off = r.filter((s) => isNum(s.offline));
    return {n: r.length, club: av('club_speed'), smash: av('smash'), launch: av('launch'), spin: av('spin'), hsd: sp('hla'), asd: sp('axis'), corr: off.length ? off.filter((s) => Math.abs(s.offline) <= half).length / off.length * 100 : null};
  }
  const mphMemo = new Map();
  function perMph(cs, smT) {
    if (!isNum(cs) || typeof BF !== 'object') return null;
    const mk = `${cs.toFixed(1)}|${smT}|${Number(dash.params().aoa) || 0}`;
    if (mphMemo.has(mk)) return mphMemo.get(mk);
    const v = perMph0(cs, smT);
    if (mphMemo.size > 50) mphMemo.clear();
    mphMemo.set(mk, v);
    return v;
  }
  function perMph0(cs, smT) {
    const std = {alt: 0, temp: 75, turf: 'normal'}, shot = WB.fitShot || BF.shot, aoa = Number(dash.params().aoa) || 0;
    const tot = (c) => { const b = BF.best(c * smT, c, aoa, std); return shot(c * smT, b ? b.launch : 12, b ? b.spin : 2500, std).total; };
    try { const v = tot(cs + 1) - tot(cs); return isNum(v) ? v : null; } catch (e) { return null; }
  }
  /* The plan is worked out once per change of data: the flight model behind the gains is slow to call. */
  let planMemo = null;
  function planOf(g, suggestOnly) {
    const key = [g.id, ok('drills'), ok('goals'), ok('trust'), ok('labshots'), typeof WB.lessonsFor === 'function' ? WB.lessonsFor(g.id) : null, dash.params().corridor, dash.params().aoa];
    let auto;
    if (planMemo && planMemo.key.length === key.length && planMemo.key.every((v, i) => v === key[i])) auto = planMemo.val;
    else { auto = planOf0(g); planMemo = {key, val: auto}; }
    if (suggestOnly) return auto;
    /* The coach's plan for this week (b12) wins over the suggestions, keeping their reasons and model gains where a
       drill matches. */
    const mine = typeof WB.weekPlan === 'function' ? WB.weekPlan(g.id) : null;
    if (!mine || !mine.items.length) return auto;
    return mine.items.slice(0, 3).map((x) => {
      const a = auto.find((i) => i.name === x.drill) || {};
      return {name: x.drill, why: a.why || '', expect: a.expect || '', gain: a.gain || '', note: x.note || '', from: 'you'};
    });
  }
  function planOf0(g) {
    const dd = ok('drills'), rx = dd ? dd.rx || [] : [], goals = ok('goals'), tr = ok('trust');
    const spinPending = !!(tr && tr.spin !== 'ok'), cur = current(), smT = goals && isNum(goals.smT) ? goals.smT : 1.47;
    const L = goals && isNum(goals.gap) && goals.gap > 0 && typeof WB.levers === 'function' ? WB.levers(goals.gap) : null;
    const corr = cur && isNum(cur.corr) ? `${Math.round(cur.corr)}% of drives in the corridor now` : '';
    const E = {
      'Speed ladder': () => { const y = cur ? perMph(cur.club, smT) : null; return {expect: `Club speed up about 1 mph over four weeks${cur && isNum(cur.club) ? ` (${cur.club.toFixed(1)} mph now)` : ''}`, gain: isNum(y) ? `About +${y.toFixed(1)} yds of total for each mph` : ''}; },
      'Centered strike (face spray)': () => ({expect: `Smash${cur && isNum(cur.smash) ? ` from ${cur.smash.toFixed(2)}` : ''} toward 1.48, with the strike zone logged on each ball`, gain: L ? `+${Math.round(L.strike)} yds at the same club speed` : ''}),
      'Tee height and attack angle ladder': () => ({expect: `Launch and spin into the model’s best window${cur && isNum(cur.launch) && isNum(cur.spin) ? ` (launch ${cur.launch.toFixed(1)}°, spin ${fx(cur.spin, 0)} rpm now)` : ''}`, gain: L ? `+${Math.round(L.launch)} yds${spinPending ? ', estimated until the spin check passes' : ''}` : ''}),
      'Start-line gate': () => ({expect: `Start-line spread${cur && isNum(cur.hsd) ? ` from ${cur.hsd.toFixed(1)}°` : ''} to under 3°`, gain: corr ? `More drives in play (${corr})` : 'More drives in play'}),
      'Stock shape window': () => ({expect: `Curve spread${cur && isNum(cur.asd) ? ` from ${cur.asd.toFixed(1)}°` : ''} down, and fewer curves that flip sides`, gain: corr ? `More drives in play (${corr})` : 'More drives in play'}),
      'Carry book calibration': () => ({expect: 'Indoor carry checked against lasered outdoor carry', gain: 'Yardages to trust on the course'}),
    };
    const items = rx.slice(0, 3).map((r) => Object.assign({name: r.name, why: r.why, from: 'data'}, (E[r.name] || (() => ({expect: '', gain: ''})))()));
    if (items.length < 3 && typeof WB.coachLessons === 'function') {
      const seen = new Set();
      WB.coachLessons(g).filter((l) => l.data.insights).forEach((l) => {
        const k = (l.data.coach || l.data.area).toLowerCase();
        if (seen.has(k)) return;
        seen.add(k);
        (l.data.insights.drills || []).forEach((x) => { if (items.length < 3 && !items.some((i) => i.name === x.name)) items.push({name: x.name, why: `${l.data.coach || 'The ' + l.data.area.toLowerCase() + ' coach'}, ${day(l.data.date)}: ${x.how || 'from the lesson'}`, expect: x.dose ? 'Dose: ' + x.dose : '', gain: '', from: 'coach'}); });
      });
    }
    return items;
  }
  WB.planOf = planOf;
  dash.draw('plan', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g) return;
    const items = planOf(g);
    if (!items.length) { box.append(el('p', 'wb-note', 'Nothing in the latest data needs a drill: keep the stock warm-up and log next week.')); return; }
    const ol = el('ol', 'ph-plan');
    items.forEach((it) => {
      const li = el('li', 'wb-card ph-plan-item'), hd = el('div', 'lab-effh');
      hd.append(el('b', '', it.name), el('span', 'lab-st ' + (it.from === 'coach' ? '' : 'wb-okc'), it.from === 'coach' ? 'From the coach' : it.from === 'you' ? 'Your plan' : 'Suggested'));
      li.append(hd);
      if (it.note) li.append(el('p', 'ph-plan-note', 'Note: ' + it.note));
      if (it.why) li.append(el('p', 'wb-sub', 'Why: ' + it.why));
      if (it.expect) li.append(el('p', '', 'Expected: ' + it.expect));
      if (it.gain) li.append(el('p', '', 'Model gain: ' + it.gain));
      const w = el('div', 'wb-actions');
      w.append(button('Open the drill studio', () => WB.setView('drills'), 'wb-btn-sm'));
      li.append(w);
      ol.append(li);
    });
    box.append(ol);
  });

  /* 7-iron drift: the latest week's median carry against the weeks before (±2σ, at least 3 yards). */
  function drift(shots) {
    const by = new Map();
    (shots || []).filter((s) => s.key === 'i7' && s.used && Number.isInteger(s.week) && (!s.swing || s.swing === 'Full') && !s.drill && isNum(s.carry)).forEach((s) => { const a = by.get(s.week) || []; a.push(s.carry); by.set(s.week, a); });
    const wk = [...by.entries()].filter(([, a]) => a.length >= MINW).sort((a, b) => a[0] - b[0]).map(([w, a]) => ({w, m: median(a), n: a.length}));
    if (wk.length < 4) return {weeks: wk.length, drifting: false};
    const last = wk[wk.length - 1], ref = wk.slice(0, -1).map((x) => x.m), rm = median(ref), rs = sdv(ref) || 0, d = last.m - rm, band = Math.max(2 * rs, 3);
    return {weeks: wk.length, week: last.w, now: last.m, ref: rm, sd: rs, d, band, drifting: Math.abs(d) > band};
  }
  WB.drift7 = drift;

  /* Signals: calibration, course issues, flagged shots, restated altitude, automation, staleness and homework. */
  function signalsOf(g) {
    const out = [], shots = ok('labshots') || [], ims = ok('imports') || [], all = ok('imports_all') || [], tr = ok('trust'), cd = WB.conditions();
    if (tr && tr.spin === 'check') out.push({level: 'warn', text: `Driver spin reads about ${fx(tr.spinMed, 0)} rpm, under its typical band: spin-based numbers are estimates until the spin check passes.`, view: 'calib', btn: 'Open the spin check'});
    if (cd.assumed) out.push({level: 'warn', text: 'GSPro conditions aren’t set, so the SLC preset (4,450 ft) is assumed.', mode: 'ingest', btn: 'Open the import station'});
    const dft = drift(shots);
    if (dft.drifting) out.push({level: 'warn', text: `7-iron carry has drifted ${fx(Math.abs(dft.d), 0)} yards ${dft.d > 0 ? 'longer' : 'shorter'} than its usual ${fx(dft.ref, 0)} in week ${WB.wk(dft.week)}: recheck the unit.`, view: 'calib', btn: 'Open Simulator check'});
    else out.push({level: 'info', text: dft.weeks >= 4 ? `7-iron carry is steady: week ${WB.wk(dft.week)} sits ${plural(Math.round(Math.abs(dft.d)), 'yard')} from its usual ${fx(dft.ref, 0)}.` : `Drift watch needs 4 weeks with 5 or more full 7-irons (now ${dft.weeks}).`, view: 'calib', btn: 'Open Simulator check', good: dft.weeks >= 4});
    const ic = typeof WB.issueCost === 'function' ? (WB.issueCost(g) || []).filter((x) => x.r >= 3 && x.avg > 0.3)[0] : null;
    if (ic) out.push({level: 'warn', text: `${ic.issue} keeps costing strokes: ${ic.avg.toFixed(1)} over par a hole across ${plural(ic.r, 'round')}.`, view: 'rounds', btn: 'Open the Round journal'});
    if (shots.length) {
      const top = Math.max(...shots.map((s) => (Number.isInteger(s.week) ? s.week : -1e9))), wk = shots.filter((s) => s.week === top), bad = wk.filter((s) => !s.used).length;
      if (bad) out.push({level: bad / wk.length > 0.2 ? 'warn' : 'info', text: `${bad} of ${wk.length} shots in week ${WB.wk(top)} look like misreads and stay out of the stats.`, view: 'data', btn: 'Open Shots'});
    }
    const hi = ims.filter((i) => { const c = i._doc && i._doc.conditions, alt = c && isNum(c.altitude_ft) ? c.altitude_ft : cd.altitude_ft; return isNum(alt) && alt > 500; });
    if (hi.length) out.push({level: 'info', text: `${hi.length} of ${plural(ims.length, 'session')} were hit with GSPro set to altitude; their totals are counted at sea level for the 260 goal.`, view: 'calib', btn: 'Open Simulator check'});
    let lastW = null, lastDate = '';
    all.forEach((i) => { if (i._doc && i._doc.via === 'watch' && (!lastW || i.imported_at > lastW.imported_at)) lastW = i; if (i.date > lastDate) lastDate = i.date; });
    out.push(lastW ? {level: 'info', good: true, text: `Auto-import is on: the GSPro PC last brought in ${lastW.file || 'a file'} on ${new Date(lastW.imported_at).toLocaleString([], {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})}. Live capture after each shot waits on the capture agent (b37).`, mode: 'ingest', btn: 'Open the import station'}
      : {level: 'info', text: 'Auto-import hasn’t brought in a file yet: on the GSPro PC, open Pin High and turn on Watch the GSPro export folder. Live capture after each shot waits on the capture agent (b37).', mode: 'ingest', btn: 'Open the import station'});
    if (lastDate && Date.now() - Date.parse(lastDate + 'T12:00:00') > 10 * 864e5) out.push({level: 'warn', text: `No sessions since ${day(lastDate)}. Export this week’s GSPro files and drop them on the import station.`, mode: 'ingest', btn: 'Open the import station'});
    if (typeof WB.coachLessons === 'function') {
      let open = 0, late = 0;
      const today = new Date().toISOString().slice(0, 10);
      WB.coachLessons(g).forEach((l) => { const done = new Set(Array.isArray(l.data.done) ? l.data.done : []); ((l.data.insights && l.data.insights.homework) || []).forEach((h, i) => { if (!done.has(i)) { open++; if (h.due && h.due < today) late++; } }); });
      if (open) out.push({level: late ? 'warn' : 'info', text: `${plural(open, 'homework item')} open from the coaches${late ? `, ${late} past due` : ''}.`, view: 'coach', btn: 'Open Coaching'});
    }
    return out.sort((a, b) => (a.level === 'warn' ? 0 : 1) - (b.level === 'warn' ? 0 : 1));
  }
  WB.signalsOf = signalsOf;
  dash.draw('signals', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g) return;
    const ul = el('ul', 'ph-sig');
    signalsOf(g).forEach((s) => {
      const li = el('li', 'ph-sig-row ' + s.level);
      li.append(el('span', 'lab-st ' + (s.level === 'warn' ? 'wb-warnc' : s.good ? 'wb-okc' : ''), s.level === 'warn' ? 'Check' : s.good ? 'Good' : 'Note'), el('span', 'ph-sig-t', s.text));
      li.append(button(s.btn, () => (s.mode ? WB.setMode(s.mode) : WB.setView(s.view)), 'wb-btn-sm'));
      ul.append(li);
    });
    box.append(ul);
  });

  /* Recent sessions: date, label, source, shots and the driver's median total; a tap opens the session. */
  dash.draw('recent', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g) return;
    const ims = ok('imports'), all = ok('imports_all');
    if (!ims || !all) { box.append(el('p', 'wb-note', 'Loading…')); return; }
    let lastAt = '', batch = 0;
    all.forEach((i) => { if (i.imported_at > lastAt) lastAt = i.imported_at; });
    all.forEach((i) => { if (lastAt && i.imported_at === lastAt) batch++; });
    box.append(el('p', 'wb-sub', lastAt ? `Last import ${new Date(lastAt).toLocaleString([], {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})}: ${plural(batch, 'session')}.` : 'Nothing imported yet.'));
    const list = ims.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.imported_at).localeCompare(String(a.imported_at))).slice(0, 6);
    if (!list.length) { box.append(el('p', 'wb-note', 'No sessions in this date range.')); return; }
    const t = el('table', 'wb-table ph-recent'), hr = t.createTHead().insertRow();
    ['Date', 'Session', 'Source', 'Shots', 'Driver median total'].forEach((h, k) => { const th = el('th', k < 3 ? 'wb-l' : '', h); th.scope = 'col'; hr.append(th); });
    const tb = t.createTBody();
    list.forEach((i) => {
      const tr = tb.insertRow(), ti = i.cols.indexOf('total'), m = ti >= 0 ? median(i.shots.map((r) => r[ti])) : null;
      const th = el('th', 'wb-l', day(i.date) || '—'); th.scope = 'row'; tr.append(th);
      const c1 = tr.insertCell(); c1.className = 'wb-l';
      const b = el('button', 'wb-crumb', String(i.file || 'Session').replace(/\.csv$/i, '').slice(0, 48)); b.type = 'button';
      b.addEventListener('click', () => (typeof WB.openSession === 'function' ? WB.openSession(i.id) : null));
      c1.append(b);
      const c2 = tr.insertCell(); c2.className = 'wb-l'; c2.textContent = 'GSPro range CSV' + (i._doc && i._doc.via === 'watch' ? ', auto-import' : '');
      tr.insertCell().textContent = String(i.n_all || 0);
      tr.insertCell().textContent = isNum(m) ? `${Math.round(m)} yds` : '—';
    });
    const w = el('div', 'wb-scroll');
    w.append(t);
    box.append(w);
  });

  /* The weekly digest: one program week, ready to copy as text. */
  let dWeek = null;
  function weekDates(g, w) {
    if (!g || !/^\d{4}-\d{2}-\d{2}$/.test(g.start || '') || !Number.isInteger(w)) return '';
    const q = g.start.split('-').map(Number), a = Date.UTC(q[0], q[1] - 1, q[2]) + (w - 1) * 7 * 864e5, b = a + 6 * 864e5;
    return `${day(new Date(a).toISOString())}–${day(new Date(b).toISOString())}`;
  }
  function digestOf(g, w) {
    const shots = ok('labshots') || [], ims = (ok('imports') || []).filter((i) => i.week === w), goals = ok('goals'), drills = ok('drills');
    const ctx = ctxOf(goals, drills, w), I = checks(shots, ctx), dr = shots.filter((s) => stock(s) && s.week === w);
    const prevW = I.weeks.filter((x) => x < w).pop(), pr = Number.isInteger(prevW) ? shots.filter((s) => stock(s) && s.week === prevW) : [];
    const nums = MET.filter((m) => !m.kind || m.kind === 'prop').map((m) => {
      const B = stat(m, dr, ctx), A = pr.length ? stat(m, pr, ctx) : null;
      if (!B) return null;
      const d = A ? B.v - A.v : null, se = A ? Math.sqrt(A.se * A.se + B.se * B.se) : null, real = A && se > 0 && Math.abs(d) / se >= 2 && Math.abs(d) >= m.min;
      return `${m.label.toLowerCase()} ${fx(B.v, m.dp)}${m.unit}${A ? ` (${d >= 0 ? '+' : '−'}${fx(Math.abs(d), m.dp)}${m.kind === 'prop' ? ' pts' : ''}${real ? ', real' : ''})` : ''}`;
    }).filter(Boolean);
    const inW = (iso) => WB.programWeek(g.id, String(iso || '').slice(0, 10)) === w;
    const runs = (WB.runsFor(g.id) || []).filter((r) => r.data && r.data.done && inW(r.data.ended_at || r.data.started_at));
    const tags = new Map();
    shots.filter((s) => s.week === w && s.drill).forEach((s) => tags.set(s.drill, (tags.get(s.drill) || 0) + 1));
    const rounds = (WB.roundsFor(g.id) || []).map((r) => r.data || {}).filter((d) => d.live !== true && inW(d.date)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const lessons = typeof WB.coachLessons === 'function' ? WB.coachLessons(g).filter((l) => inW(l.data.date)) : [];
    let open = 0;
    if (typeof WB.coachLessons === 'function') WB.coachLessons(g).forEach((l) => { const done = new Set(Array.isArray(l.data.done) ? l.data.done : []); ((l.data.insights && l.data.insights.homework) || []).forEach((h, i) => { if (!done.has(i)) open++; }); });
    const plan = w === I.latest ? planOf(g).map((p) => p.name) : [];
    return {w, dates: weekDates(g, w), prev: Number.isInteger(prevW) ? prevW : null, sessions: ims.length, shots: ims.reduce((t, i) => t + (i.n_all || 0), 0), drives: dr.length,
      nums, items: I.items.slice(0, 3), runs: runs.length, runShots: runs.reduce((t, r) => t + (Array.isArray(r.data.shots) ? r.data.shots.length : 0), 0),
      tags: [...tags.entries()].map(([k, n]) => `${k} (${n})`), rounds: rounds.map((r) => `${day(r.date)} ${r.course || 'round'}${isNum(r.score) ? ' ' + r.score : ''} (${(r.kind || 'round').toLowerCase()})`),
      lessons: lessons.map((l) => `${l.data.area.toLowerCase()} ${l.data.kind.toLowerCase()} with ${l.data.coach || 'the coach'} (${day(l.data.date)})`), open, plan};
  }
  function digestText(g, D) {
    const L = [`Pin High weekly digest: ${g.name}, week ${WB.wk(D.w)}${D.dates ? ' (' + D.dates + ')' : ''}`];
    L.push(`Practice: ${plural(D.sessions, 'session')}, ${plural(D.shots, 'shot')}, ${plural(D.drives, 'stock drive')}${D.runs ? `; ${plural(D.runs, 'Drill Runner run')} (${D.runShots} shots)` : ''}${D.tags.length ? `; drills tagged: ${D.tags.join(', ')}` : ''}.`);
    if (D.nums.length) L.push(`Driver${D.prev !== null ? ` against week ${WB.wk(D.prev)}` : ''}: ${D.nums.join(', ')}.`);
    if (D.items.length) { L.push('What moved:'); D.items.forEach((it) => L.push(`- ${it.headline}. ${it.action}`)); }
    L.push(D.rounds.length ? `Rounds: ${D.rounds.join('; ')}.` : 'Rounds: none logged.');
    L.push(`Coaching: ${D.lessons.length ? D.lessons.join('; ') : 'no lessons logged'}${D.open ? `; ${plural(D.open, 'homework item')} open` : ''}.`);
    if (D.plan.length) L.push(`Next week: ${D.plan.join('; ')}.`);
    return L.join('\n');
  }
  WB.digestOf = digestOf;
  WB.digestText = digestText;
  dash.draw('digest', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g) return;
    const ims = ok('imports'), shots = ok('labshots');
    if (!ims || !shots) { box.append(el('p', 'wb-note', 'Loading…')); return; }
    const weeks = [...new Set(ims.map((i) => i.week).filter(Number.isInteger))].sort((a, b) => a - b);
    if (!weeks.length) { box.append(el('p', 'wb-note', 'The digest starts with the first imported week.')); return; }
    const w = weeks.includes(dWeek) ? dWeek : weeks[weeks.length - 1], k = weeks.indexOf(w), D = digestOf(g, w);
    const card = el('div', 'wb-card ph-digest'), nav = el('div', 'wb-actions ph-digest-nav');
    const prev = button('Earlier week', () => { dWeek = weeks[k - 1]; dash.redraw('digest'); }, 'wb-btn-sm'), next = button('Later week', () => { dWeek = weeks[k + 1]; dash.redraw('digest'); }, 'wb-btn-sm');
    prev.disabled = k <= 0; next.disabled = k >= weeks.length - 1;
    nav.append(prev, next);
    card.append(el('h3', '', `Week ${WB.wk(w)}${D.dates ? ' · ' + D.dates : ''}`), nav);
    const dl = el('dl', 'ph-digest-dl');
    const row = (k2, v) => { if (!v) return; dl.append(el('dt', '', k2), el('dd', '', v)); };
    row('Practice', `${plural(D.sessions, 'session')}, ${plural(D.shots, 'shot')}, ${plural(D.drives, 'stock drive')}${D.runs ? `; ${plural(D.runs, 'Drill Runner run')}` : ''}${D.tags.length ? `; drills tagged: ${D.tags.join(', ')}` : ''}`);
    row(`Driver${D.prev !== null ? ` against week ${WB.wk(D.prev)}` : ''}`, D.nums.join(', '));
    row('What moved', D.items.length ? D.items.map((it) => it.headline).join('. ') + '.' : 'Nothing moved beyond the noise.');
    row('Rounds', D.rounds.length ? D.rounds.join('; ') : 'None logged');
    row('Coaching', `${D.lessons.length ? D.lessons.join('; ') : 'No lessons logged'}${D.open ? `; ${plural(D.open, 'homework item')} open` : ''}`);
    row('Next week', D.plan.join('; '));
    card.append(dl);
    const msg = el('span', 'wb-msg', '');
    msg.setAttribute('role', 'status');
    const act = el('div', 'wb-actions');
    act.append(button('Copy the digest', async () => {
      const text = digestText(g, D);
      try { await navigator.clipboard.writeText(text); msg.textContent = 'Copied. Paste it into a message to the golfer or a coach.'; }
      catch (e) { const ta = el('textarea', 'ph-digest-text'); ta.value = text; ta.rows = 8; ta.setAttribute('aria-label', 'Weekly digest text'); card.append(ta); ta.select(); msg.textContent = 'Copying isn’t allowed here: the text is selected below.'; }
    }), msg);
    card.append(act);
    box.append(card);
  });
})();
