/* Progress (FR-17; design package v1, b74). Below the goal tracker: the weekly driver total with its middle
   half, the 260 line and the projection; small multiples (club speed against the speed 260 needs, smash against the
   target, corridor % against 65); what changed between the first two weeks and the last two, as dumbbells; and
   milestones, the longest drive opening its shot. Totals and carries are restated at sea level and fairway firmness 3,
   as in the goal tracker. The goal tracker (goals.js) reads the same first-two and last-two windows from here. */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !window.LAB || typeof BF !== 'object') return;
  const X = window.LAB, GOAL = 260, COR = 65, LONG = 250, MILE = 245;
  const TURF = ['soft', 'soft', 'normal', 'firm', 'baked'];
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const vals = (a, k) => a.map((q) => q[k]).filter(isNum);
  const sdOf = (a) => (a.length >= 3 ? X.sd(a) : null);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const wkRange = (w) => (w[0] === w[1] ? `week ${WB.wk(w[0])}` : `weeks ${WB.wk(w[0])}–${WB.wk(w[1])}`);
  const day = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'}) : ''; };

  /* The ½ sand wedge: tagged half swings, or untagged ones whose club speed is 65–80% of the club's 90th percentile (as
     in Partial shots, where these show as suggested). */
  function halfWedges(lab) {
    const sw = lab.filter((s) => s.used && s.key === 'sw' && isNum(s.carry) && s.carry > 3);
    const full = X.qt(vals(sw, 'club_speed'), 0.9);
    return sw.filter((s) => (s.swing ? s.swing === '½' : isNum(s.club_speed) && isNum(full) && s.club_speed / full >= 0.65 && s.club_speed / full < 0.8));
  }
  /* Tournament rounds marked complete, by program week, with their holes played at a rushed tempo. */
  function tourneys(g) {
    const rs = WB.roundsFor(g.id) || [];
    return rs.map((r) => r.data || {}).filter((d) => d.kind === 'Tournament' && d.live !== true && /^\d{4}-\d{2}-\d{2}$/.test(d.date || ''))
      .map((d) => ({week: WB.programWeek(g.id, d.date), rushed: (Array.isArray(d.holes) ? d.holes : []).filter((h) => h && h.tempo === 'Rushed').length, holes: (Array.isArray(d.holes) ? d.holes : []).filter((h) => h && (h.tempo || isNum(h.score))).length}))
      .filter((t) => Number.isInteger(t.week));
  }

  dash.calc('progress', {
    inputs: ['csvweeks', 'goals', 'labshots'],
    fn: (csv, goals, lab) => {
      const g = WB.golfer();
      if (!g || !csv.length) return null;
      const p = dash.params(), c = WB.conditions(), corridor = Number(p.corridor) > 0 ? Number(p.corridor) : 30, half = corridor / 2;
      const smT = Number(p.smash_target) || 1.48, std = {alt: 0, temp: 75, turf: 'normal'};
      const weeks = csv.map((w) => {
        const used = w.pts.filter((q) => q.used), full = used.filter((q) => ['ball_speed', 'launch', 'spin'].every((k) => isNum(q[k])));
        let rT = 1, rC = 1;
        if (full.length >= 3) {
          const avg = (k) => full.reduce((a, q) => a + q[k], 0) / full.length;
          const alt = isNum(w.alt) ? w.alt : c.altitude_ft;
          const hit = BF.shot(avg('ball_speed'), avg('launch'), avg('spin'), {alt, temp: c.temp_f, turf: TURF[(c.firmness || 3) - 1] || 'normal'}), st = BF.shot(avg('ball_speed'), avg('launch'), avg('spin'), std);
          if (hit.total > 0 && st.total > 0) rT = st.total / hit.total;
          if (hit.carry > 0 && st.carry > 0) rC = st.carry / hit.carry;
        }
        const tot = used.filter((q) => isNum(q.total) && q.total > 0).map((q) => q.total * rT), off = used.filter((q) => isNum(q.offline));
        const sm = used.filter((q) => isNum(q.club_speed) && q.club_speed > 0 && isNum(q.ball_speed)).map((q) => q.ball_speed / q.club_speed);
        return {week: w.week, date: w.date, used, rT, rC, nTot: tot.length, med: X.med(tot), p25: X.qt(tot, 0.25), p75: X.qt(tot, 0.75), nOff: off.length, inC: off.filter((q) => Math.abs(q.offline) <= half).length,
          cor: off.length ? (off.filter((q) => Math.abs(q.offline) <= half).length / off.length) * 100 : null, cs: X.med(vals(used, 'club_speed')), nCs: vals(used, 'club_speed').length, sm: X.med(sm), nSm: sm.length};
      });
      const hw = halfWedges(lab), tr = tourneys(g);
      /* One window of weeks pooled: medians of the drives, spreads, the corridor and long-and-straight shares. */
      const pool = (span) => {
        const ws = weeks.filter((w) => w.week >= span[0] && w.week <= span[1]);
        if (!ws.length) return null;
        const D = ws.flatMap((w) => w.used.map((q) => ({q, rT: w.rT, rC: w.rC})));
        const tot = D.filter((d) => isNum(d.q.total) && d.q.total > 0).map((d) => d.q.total * d.rT), car = D.filter((d) => isNum(d.q.carry) && d.q.carry > 0).map((d) => d.q.carry * d.rC);
        const off = D.filter((d) => isNum(d.q.offline)), sm = D.filter((d) => isNum(d.q.club_speed) && d.q.club_speed > 0 && isNum(d.q.ball_speed)).map((d) => d.q.ball_speed / d.q.club_speed);
        const Q = D.map((d) => d.q), wh = hw.filter((s) => s.week >= span[0] && s.week <= span[1]), tt = tr.filter((t) => t.week >= span[0] && t.week <= span[1]);
        return {span, weeks: ws.map((w) => w.week), n: D.length, nTot: tot.length, total: X.med(tot), carry: X.med(car), cs: X.med(vals(Q, 'club_speed')), sm: X.med(sm), launch: X.med(vals(Q, 'launch')), spin: X.med(vals(Q, 'spin')),
          cor: off.length ? (off.filter((d) => Math.abs(d.q.offline) <= half).length / off.length) * 100 : null, nOff: off.length,
          ls: D.filter((d) => isNum(d.q.total) && d.q.total * d.rT >= LONG && isNum(d.q.offline) && Math.abs(d.q.offline) <= half).length,
          startSD: sdOf(vals(Q, 'hla')), curveSD: sdOf(vals(Q, 'axis')), sw: wh.length >= 3 ? X.sd(vals(wh, 'carry')) : null, nSw: wh.length, swTagged: wh.filter((s) => s.swing).length,
          rushed: tt.length ? tt.reduce((a, t) => a + t.rushed, 0) / tt.length : null, nTr: tt.length};
      };
      const prog = weeks.filter((w) => w.week >= 1), base = prog.length >= 2 ? prog : weeks, top = weeks[weeks.length - 1].week, w1 = base[0].week;
      const lastW = [top - 1, top], firstW = [w1, w1 + 1], overlap = firstW[1] >= lastW[0];
      /* Milestones: the longest drive (restated), the best corridor and smash weeks (5 drives or more), the first 245+ week. */
      const ratio = new Map(weeks.map((w) => [w.week, w.rT]));
      let longest = null;
      lab.forEach((s) => { if (s.key !== 'dr' || !s.used || !isNum(s.total) || s.total <= 0) return; const r = ratio.has(s.week) ? ratio.get(s.week) : 1, t = s.total * r; if (!longest || t > longest.t) longest = {t, hit: s.total, sid: s.sid, k: s.k, week: s.week, date: s.date, offline: s.offline}; });
      const best = (k, n, min) => weeks.filter((w) => isNum(w[k]) && w[n] >= min).sort((a, b) => b[k] - a[k] || a.week - b.week)[0] || null;
      const first245 = weeks.filter((w) => isNum(w.med) && w.nTot >= 5 && w.med >= MILE).sort((a, b) => a.week - b.week)[0] || null;
      const bestMed = best('med', 'nTot', 5);
      return {g, corridor, smT, top, firstW, lastW, overlap, first: overlap ? null : pool(firstW), last: pool(lastW), speedFor: goals ? goals.speedFor : null, slope: goals ? goals.slope : null, eta: goals ? goals.eta : null, median: goals ? goals.median : null,
        weeks: weeks.map((w) => ({week: w.week, date: w.date, nTot: w.nTot, med: w.med, p25: w.p25, p75: w.p75, cor: w.cor, nOff: w.nOff, inC: w.inC, cs: w.cs, nCs: w.nCs, sm: w.sm, nSm: w.nSm})),
        miles: {longest, cor: best('cor', 'nOff', 5), sm: best('sm', 'nSm', 5), first245, bestMed}};
    },
  });
  WB.progressWindows = () => { const d = dash.data('progress'); return d.status === 'ok' ? d.data : null; };

  const none = (box, text) => { X.reset(box); box.append(X.el('p', 'wb-note', text)); };
  const ready = (box) => { const d = dash.data('progress'); if (d.status !== 'ok' || !d.data) { none(box, d.status === 'loading' ? 'Loading…' : 'Import GSPro sessions with driver total to see progress.'); return null; } return d.data; };

  /* Weekly driver total: median, middle half (25th–75th percentile), the 260 line and the trend carried forward. */
  dash.draw('pgtrend', (box) => {
    const P = ready(box);
    if (!P) return;
    X.reset(box);
    const s = P.weeks.filter((w) => w.nTot >= 5 && isNum(w.med));
    const card = X.card(box, 'Weekly driver total', `Each week’s typical drive (the dot) and the middle half of its drives (the band), for weeks with 5 or more drives. ${isNum(P.slope) ? `The dashed line carries the trend (${P.slope >= 0 ? '+' : '−'}${Math.abs(P.slope).toFixed(1)} yards a week) forward${P.eta ? (P.eta <= 8 ? ` to 260 in about ${plural(P.eta, 'week')}` : ` for 8 weeks; at that rate 260 is about ${plural(P.eta, 'week')} away`) : ''}.` : 'The trend line starts after four weeks with 5 or more drives.'}`);
    if (s.length < 2) { card.append(X.el('p', 'wb-note', 'Two weeks with 5 or more drives are needed for this chart.')); return; }
    /* The trend is drawn at most 8 weeks ahead, as in the speed outlook, so the logged weeks keep the room. */
    const last = s[s.length - 1], proj = isNum(P.slope) && P.slope > 0 && isNum(P.median) && P.median < GOAL ? Math.min(P.eta || 8, 8) : 0;
    const xEnd = last.week + proj, yLo = Math.min(...s.map((w) => (isNum(w.p25) ? w.p25 : w.med))) - 6, yHi = Math.max(GOAL, ...s.map((w) => (isNum(w.p75) ? w.p75 : w.med))) + 6;
    X.fig(card, 270, `Typical drive by week against ${GOAL} yards`, (W, H) => {
      const A = X.axes(W, H, {l: 46, r: 16, t: 18, b: 30}, [s[0].week - 0.3, Math.max(xEnd, s[0].week + 1) + 0.3], [yLo, yHi], {xf: (v) => (Number.isInteger(v) ? 'Wk ' + WB.wk(v) : ''), yf: (v) => Math.round(v)});
      const band = s.filter((w) => isNum(w.p25) && isNum(w.p75));
      let o = A.g;
      if (band.length >= 2) o += `<path d="${X.lp(band.map((w) => [A.sx(w.week), A.sy(w.p75)]))}L${band.slice().reverse().map((w) => A.sx(w.week).toFixed(1) + ' ' + A.sy(w.p25).toFixed(1)).join('L')}Z" class="lab-band"/>`;
      o += `<line x1="${A.sx(s[0].week - 0.3)}" x2="${A.sx(Math.max(xEnd, s[0].week + 1) + 0.3)}" y1="${A.sy(GOAL).toFixed(1)}" y2="${A.sy(GOAL).toFixed(1)}" class="ph-flagline"/><text x="${(W - 18).toFixed(0)}" y="${(A.sy(GOAL) - 6).toFixed(1)}" text-anchor="end" class="ph-flagtx">${GOAL}</text>`;
      if (proj) o += `<path d="${X.lp([[A.sx(last.week), A.sy(P.median)], [A.sx(last.week + proj), A.sy(Math.min(P.median + P.slope * proj, yHi))]])}" class="ph-proj"/>`;
      o += `<path d="${X.lp(s.map((w) => [A.sx(w.week), A.sy(w.med)]))}" class="ph-med"/>`;
      s.forEach((w) => { o += X.dot(A.sx(w.week), A.sy(w.med), 'var(--series-1)', `Week ${WB.wk(w.week)}: median ${Math.round(w.med)} yds from ${w.nTot} drives (middle half ${Math.round(w.p25)}–${Math.round(w.p75)})`); });
      return o;
    });
    X.legend(card, [['var(--series-1)', 'Median'], ['color-mix(in srgb, var(--series-3) 30%, transparent)', 'Middle half'], ['var(--ph-flag)', `${GOAL} yards`, 'ln'], ['var(--color-fg-muted)', 'Trend carried forward', 'ln']]);
    if (typeof chartTable === 'function') chartTable(card.querySelector('svg'), 'Typical drive by week (at sea level)', ['Week', 'Drives', 'Median (yd)', '25th percentile', '75th percentile'], s.map((w) => [WB.wk(w.week), w.nTot, Math.round(w.med), isNum(w.p25) ? Math.round(w.p25) : '', isNum(w.p75) ? Math.round(w.p75) : '']));
  });

  /* Small multiples: each number by week against its target. */
  dash.draw('pgsmall', (box) => {
    const P = ready(box);
    if (!P) return;
    X.reset(box);
    const grid = X.el('div', 'ph-sm3');
    box.append(grid);
    const specs = [
      {k: 'cs', n: 'nCs', title: 'Club speed', unit: 'mph', target: P.speedFor, tl: isNum(P.speedFor) ? `${P.speedFor.toFixed(1)} needed for ${GOAL}` : 'speed needed', f: (v) => v.toFixed(1)},
      {k: 'sm', n: 'nSm', title: 'Smash', unit: '', target: P.smT, tl: `target ${P.smT.toFixed(2)}`, f: (v) => v.toFixed(2)},
      {k: 'cor', n: 'nOff', title: 'In the corridor', unit: '%', target: COR, tl: `goal ${COR}%`, f: (v) => Math.round(v) + ''},
    ];
    specs.forEach((sp) => {
      const s = P.weeks.filter((w) => w[sp.n] >= 5 && isNum(w[sp.k])), c = X.card(grid, sp.title, '', 'ph-sm');
      const lastV = s.length ? s[s.length - 1][sp.k] : null;
      c.append(X.el('p', 'ph-sm-v', isNum(lastV) ? `${sp.f(lastV)}${sp.unit === '%' ? '%' : sp.unit ? ' ' + sp.unit : ''}` : '—'), X.el('p', 'wb-sub', `Latest week; ${sp.tl}.`));
      if (s.length < 2) { c.append(X.el('p', 'wb-note', 'Needs two weeks with 5 or more drives.')); return; }
      const vs = s.map((w) => w[sp.k]).concat(isNum(sp.target) ? [sp.target] : []), lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi - lo) * 0.15 || Math.abs(hi) * 0.02 || 1;
      X.fig(c, 150, `${sp.title} by week against ${sp.tl}`, (W, H) => {
        const A = X.axes(W, H, {l: 40, r: 10, t: 12, b: 26}, [s[0].week - 0.3, s[s.length - 1].week + 0.3], [lo - pad, hi + pad], {xf: (v) => (Number.isInteger(v) ? WB.wk(v) : ''), yf: (v) => sp.f(v)});
        let o = A.g;
        if (isNum(sp.target)) o += `<line x1="${A.sx(s[0].week - 0.3)}" x2="${A.sx(s[s.length - 1].week + 0.3)}" y1="${A.sy(sp.target).toFixed(1)}" y2="${A.sy(sp.target).toFixed(1)}" class="ph-tline"/>`;
        o += `<path d="${X.lp(s.map((w) => [A.sx(w.week), A.sy(w[sp.k])]))}" class="ph-med"/>`;
        s.forEach((w) => { o += X.dot(A.sx(w.week), A.sy(w[sp.k]), w[sp.k] >= sp.target ? 'var(--ph-turf)' : 'var(--series-1)', `Week ${WB.wk(w.week)}: ${sp.f(w[sp.k])}${sp.unit === '%' ? '%' : ' ' + sp.unit}`, null, 3.5); });
        return o;
      });
      if (typeof chartTable === 'function') chartTable(c.querySelector('svg'), `${sp.title} by week`, ['Week', sp.title + (sp.unit ? ` (${sp.unit})` : ''), 'Drives'], s.map((w) => [WB.wk(w.week), sp.f(w[sp.k]), w[sp.n]]));
    });
    X.legend(box, [['var(--series-1)', 'Below the target'], ['var(--ph-turf)', 'At or above it'], ['var(--accent)', 'Target', 'ln']]);
  });

  /* What changed: the first two weeks against the last two, as dumbbells. Better is green, worse coral. */
  dash.draw('pgchange', (box) => {
    const P = ready(box);
    if (!P) return;
    X.reset(box);
    if (!P.first || !P.last) { box.append(X.el('p', 'wb-note', `Four weeks are needed to compare the first two with the last two (the data runs ${wkRange([P.firstW[0], P.top])}).`)); return; }
    const t0 = wkRange(P.firstW), card = X.card(box, `${t0.charAt(0).toUpperCase() + t0.slice(1)} against ${wkRange(P.lastW)}`, `${plural(P.first.n, 'drive')} against ${plural(P.last.n, 'drive')}. Grey: the first two weeks; blue: the last two. Launch and spin are better when they move toward the driver’s window.`);
    const win = (dash.data('windows').data) || null;
    const toward = (v, w) => (!w || !isNum(v) ? null : v < w[0] ? w[0] - v : v > w[1] ? v - w[1] : 0);
    const rows = [
      ['Club speed', 'cs', (v) => v.toFixed(1) + ' mph', 'up', 0.3],
      ['Smash', 'sm', (v) => v.toFixed(2), 'up', 0.005],
      ['Curve spread', 'curveSD', (v) => v.toFixed(1) + '°', 'down', 0.1],
      ['Launch', 'launch', (v) => v.toFixed(1) + '°', 'launch', 0.2],
      ['Spin', 'spin', (v) => Math.round(v).toLocaleString('en-US') + ' rpm', 'spin', 50],
      ['Carry', 'carry', (v) => Math.round(v) + ' yds', 'up', 1],
      ['Total', 'total', (v) => Math.round(v) + ' yds', 'up', 1],
      ['Start-line spread', 'startSD', (v) => v.toFixed(1) + '°', 'down', 0.1],
      ['In the corridor', 'cor', (v) => Math.round(v) + '%', 'up', 1],
    ];
    const table = [];
    rows.forEach(([label, k, f, dir, eps]) => {
      const a = P.first[k], b = P.last[k];
      if (!isNum(a) || !isNum(b)) { card.append(X.el('p', 'wb-sub', `${label}: not enough data in one of the windows.`)); return; }
      let ch = 0;
      if (Math.abs(b - a) >= eps) {
        if (dir === 'up') ch = b > a ? 1 : -1;
        else if (dir === 'down') ch = b < a ? 1 : -1;
        else { const w = win && (dir === 'launch' ? win.launch : win.spin), da = toward(a, w), db = toward(b, w); ch = da === null ? 0 : db < da ? 1 : db > da ? -1 : 0; }
      }
      const lo = Math.min(a, b), hi = Math.max(a, b), sp = (hi - lo) || Math.abs(a) * 0.05 || 1, d0 = lo - sp * 0.7, d1 = hi + sp * 0.7, Pc = (v) => ((v - d0) / (d1 - d0) * 100).toFixed(1) + '%';
      const row = X.el('div', 'lab-dumb'), trk = X.el('span', 'lab-dtrack'), bar = X.el('i', 'lab-dbar'), da = X.el('i', 'lab-da'), db = X.el('i', 'lab-db');
      bar.style.left = Pc(lo); bar.style.width = `calc(${Pc(hi)} - ${Pc(lo)})`; da.style.left = Pc(a); db.style.left = Pc(b);
      trk.append(bar, da, db);
      row.append(X.el('span', 'lab-dk', label), trk, X.el('span', 'lab-dv ' + (ch > 0 ? 'wb-okc' : ch < 0 ? 'wb-badc' : ''), `${f(a)} → ${f(b)}`));
      card.append(row);
      table.push([label, f(a), f(b), ch > 0 ? 'Better' : ch < 0 ? 'Worse' : 'No clear change']);
    });
    if (typeof chartTable === 'function' && table.length) chartTable(card.querySelector('.lab-dumb'), 'What changed', ['Reading', wkRange(P.firstW), wkRange(P.lastW), 'Change'], table);
  });

  /* Milestones. The longest drive opens its shot in the inspector. */
  dash.draw('pgmiles', (box) => {
    const P = ready(box);
    if (!P) return;
    X.reset(box);
    const M = P.miles, card = X.card(box, 'Milestones', 'Counted at sea level on medium-firm fairways; a week counts with 5 or more drives.'), ul = X.el('ul', 'ph-miles');
    const item = (k, v, sub, act) => { const li = X.el('li'); li.append(X.el('span', 'ph-mk', k), X.el('b', 'ph-mv', v)); if (sub) li.append(X.el('span', 'wb-sub', sub)); if (act) li.append(act); ul.append(li); };
    if (M.longest) {
      const b = X.el('button', 'wb-btn wb-btn-sm', 'Open the shot');
      b.type = 'button';
      b.addEventListener('click', () => { if (typeof WB.openShot === 'function') WB.openShot(M.longest.sid, M.longest.k); });
      item('Longest drive', `${Math.round(M.longest.t)} yds`, `${Math.round(M.longest.hit)} as hit · week ${WB.wk(M.longest.week)}${M.longest.date ? ', ' + day(M.longest.date) : ''}${isNum(M.longest.offline) ? ` · ${Math.abs(Math.round(M.longest.offline))} yds ${M.longest.offline < 0 ? 'left' : 'right'}` : ''}`, b);
    } else item('Longest drive', '—', 'No drives with a total yet.');
    item('Best corridor week', M.cor ? `${Math.round(M.cor.cor)}%` : '—', M.cor ? `Week ${WB.wk(M.cor.week)}: ${M.cor.inC} of ${M.cor.nOff} drives inside the ${P.corridor}-yard corridor` : 'Needs a week with 5 drives or more.');
    item(`First ${MILE}+ week`, M.first245 ? `Week ${WB.wk(M.first245.week)}` : 'Not yet', M.first245 ? `Median ${Math.round(M.first245.med)} yds from ${M.first245.nTot} drives` : M.bestMed ? `Best so far: week ${WB.wk(M.bestMed.week)} at ${Math.round(M.bestMed.med)} yds` : '');
    item('Best smash week', M.sm ? M.sm.sm.toFixed(2) : '—', M.sm ? `Week ${WB.wk(M.sm.week)}: median of ${M.sm.nSm} drives` : 'Needs a week with 5 drives or more.');
    card.append(ul);
  });
})();
