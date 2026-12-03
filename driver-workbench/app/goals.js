/* Goal tracker (FR-17) and the Driver screen's path to 260 (FR-08), with the dashboards spec's definitions:
   260 is the median driver total over the last 2 weeks (30 or more drives), restated at sea level, fairway firmness 3;
   long and straight is a drive of 250 or more, restated the same way, finishing inside the fairway corridor. */
(function () {
  'use strict';
  if (!window.WB || !window.dash || typeof BF !== 'object') return;
  const GOAL = 260, LONG = 250, MIN_N = 30;
  const TURF = ['soft', 'soft', 'normal', 'firm', 'baked'];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  function theilSen(pts) {
    const sl = [];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[j][0] !== pts[i][0]) sl.push((pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0]));
    return sl.length ? median(sl) : null;
  }

  dash.calc('goals', {
    inputs: ['csvweeks'],
    fn: (csv) => {
      const p = dash.params(), c = WB.conditions(), corridor = Number(p.corridor) > 0 ? Number(p.corridor) : 30;
      const std = {alt: 0, temp: 75, turf: 'normal'};
      const weeks = csv.map((w) => {
        const used = w.pts.filter((q) => q.used && typeof q.total === 'number' && q.total > 0);
        const full = used.filter((q) => ['ball_speed', 'launch', 'spin'].every((k) => typeof q[k] === 'number'));
        if (used.length < 3 || full.length < 3) return null;
        const avg = (k) => full.reduce((a, q) => a + q[k], 0) / full.length;
        const alt = typeof w.alt === 'number' ? w.alt : c.altitude_ft;
        const asHit = BF.shot(avg('ball_speed'), avg('launch'), avg('spin'), {alt, temp: c.temp_f, turf: TURF[(c.firmness || 3) - 1] || 'normal'}).total;
        const atStd = BF.shot(avg('ball_speed'), avg('launch'), avg('spin'), std).total;
        const r = asHit > 0 && atStd > 0 ? atStd / asHit : 1;
        const drives = used.map((q) => ({total: q.total * r, offline: q.offline}));
        return {week: w.week, ratio: r, drives, median: median(drives.map((d) => d.total))};
      }).filter(Boolean);
      if (!weeks.length) return null;
      const top = weeks[weeks.length - 1].week, last2 = weeks.filter((w) => w.week > top - 2).flatMap((w) => w.drives);
      const med = median(last2.map((d) => d.total));
      const prev2 = weeks.filter((w) => w.week > top - 4 && w.week <= top - 2).flatMap((w) => w.drives), prevMedian = median(prev2.map((d) => d.total));
      const ls = last2.filter((d) => d.total >= LONG && typeof d.offline === 'number' && Math.abs(d.offline) <= corridor / 2).length;
      const series = weeks.filter((w) => w.drives.length >= 5).map((w) => [w.week, w.median]);
      const slope = series.length >= 4 ? theilSen(series.slice(-8)) : null;
      const eta = med !== null && med < GOAL && slope > 0.2 ? Math.ceil((GOAL - med) / slope) : null;
      /* Club speed that reaches 260 with the target smash and the best launch and spin for it (bisection on the model). */
      const smT = Number(p.smash_target) || 1.47, aoa = Number(p.aoa) || 0;
      /* The search depends only on the smash target, attack angle and the model fit, so its answer is kept (b52):
         every redraw used to repeat 18 best-launch searches. */
      const hi = WB.modelMemo(`speedFor|${smT}|${aoa}`, () => {
        const totalAt = (cs) => { const b = BF.best(cs * smT, cs, aoa, std); return (WB.fitShot || BF.shot)(cs * smT, b ? b.launch : 12, b ? b.spin : 2500, std).total; };
        let lo = 60, h = 130;
        for (let i = 0; i < 18; i++) { const mid = (lo + h) / 2; if (totalAt(mid) < GOAL) lo = mid; else h = mid; }
        return h;
      });
      return {median: med, prevMedian, prevN: prev2.length, n: last2.length, provisional: last2.length < MIN_N, gap: med === null ? null : GOAL - med, ls, lsN: last2.length, corridor, series, slope, eta, speedFor: hi, smT,
        weeks: weeks.map((w) => ({week: w.week, median: w.median, n: w.drives.length, ratio: w.ratio}))};
    },
  });

  /* The goal tracker (design package v1): the 260 figure, then the first two weeks against the last two for each goal
     (windows from progress.js), the projection and the club speed 260 needs. */
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  dash.draw('goals', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g) return;
    const d = dash.data('goals');
    if (d.status !== 'ok' || !d.data) { box.append(el('p', 'wb-note', d.status === 'loading' ? 'Loading…' : 'Import GSPro CSVs with driver total to track the goals.')); return; }
    const q = d.data, P = typeof WB.progressWindows === 'function' ? WB.progressWindows() : null;
    const a = el('div', 'wb-card wb-goal ph-goal');
    a.append(el('h3', '', `${g.name}: ${GOAL} yards`));
    a.append(el('p', 'wb-num', q.median === null ? '—' : Math.round(q.median) + ' yd'));
    a.append(el('p', 'wb-note', `A typical drive over the last 2 weeks (the middle of ${q.n} drives, counted at sea level on medium-firm fairways)` + (q.provisional ? `; that’s fewer than the ${MIN_N} the goal needs, so it may still move.` : '.')));
    a.append(el('p', '', q.median !== null && q.median >= GOAL ? 'Goal reached.' : q.eta ? `At the current rate (${q.slope.toFixed(1)} yd a week), about ${q.eta} weeks to ${GOAL}.` : 'Not enough rising weeks yet to project a date.'));
    if (P && P.last) {
      const F = P.first, L = P.last, wr = (w) => (w[0] === w[1] ? `Week ${WB.wk(w[0])}` : `Weeks ${WB.wk(w[0])}–${WB.wk(w[1])}`);
      const pct = (v) => Math.round(v) + '%', yd = (v) => Math.round(v) + ' yds';
      const rows = [
        ['Driver total (median)', F && F.total, L.total, GOAL, yd, 1, `${GOAL} yds`],
        ['In the corridor', F && F.cor, L.cor, 65, pct, 1, '65%'],
        ['Smash', F && F.sm, L.sm, P.smT, (v) => v.toFixed(2), 1, P.smT.toFixed(2)],
        ['Club speed', F && F.cs, L.cs, q.speedFor, (v) => v.toFixed(1) + ' mph', 1, `${q.speedFor.toFixed(1)} mph, for ${GOAL}`],
        ['½ sand wedge spread', F && F.sw, L.sw, 3, (v) => v.toFixed(1) + ' yds', -1, '3 yds'],
        ['Rushed-tempo holes per tournament round', F && F.rushed, L.rushed, 0, (v) => v.toFixed(1), -1, '0'],
        ['Long and straight (250+ in the corridor)', F && F.nTot ? (F.ls / F.nTot) * 100 : null, L.nTot ? (L.ls / L.nTot) * 100 : null, null, pct, 1, 'Higher'],
      ];
      const t = el('table', 'wb-table ph-goalt'), hr = el('tr'), th = el('thead'), tb = el('tbody');
      ['Goal', F ? wr(P.firstW) : 'First two weeks', wr(P.lastW), 'Target', 'Change'].forEach((h) => hr.append(el('th', '', h)));
      th.append(hr);
      rows.forEach(([label, fv, lv, target, f, dir, tl]) => {
        const tr = el('tr');
        tr.append(el('th', 'wb-l', label), el('td', '', isNum(fv) ? f(fv) : '—'));
        const met = isNum(lv) && isNum(target) && (dir > 0 ? lv >= target : lv <= target);
        tr.append(el('td', met ? 'wb-okc' : '', isNum(lv) ? f(lv) + (met ? ' ✓' : '') : '—'), el('td', '', tl));
        let ch = '—', cls = '';
        if (isNum(fv) && isNum(lv)) { const dv = lv - fv, better = dv * dir > 0, txt = f(Math.abs(dv)); ch = Math.abs(dv) < 1e-9 || txt === f(0) ? 'No change' : `${dv > 0 ? '+' : '−'}${txt}`; cls = ch === 'No change' ? '' : better ? 'wb-okc' : 'wb-badc'; }
        tr.append(el('td', cls, ch));
        tb.append(tr);
      });
      t.append(th, tb);
      const wrap = el('div', 'wb-scroll');
      wrap.append(t);
      a.append(wrap);
      const notes = [];
      if (!F) notes.push(`The first two weeks show once four weeks are in (the data runs ${wr([P.firstW[0], P.top]).toLowerCase()}).`);
      if (!isNum(L.sw)) notes.push('½ sand wedge: needs 3 half swings in a window, tagged or suggested from club speed as in Partial shots.');
      if (!isNum(L.rushed)) notes.push('Rushed tempo: needs tournament rounds marked complete, with tempo in the per-hole journal.');
      if (notes.length) a.append(el('p', 'wb-note', notes.join(' ')));
    }
    a.append(el('p', 'wb-note', `Long and straight: ${q.ls} of ${q.lsN} drives in the last 2 weeks went ${LONG} yards or more (at sea level) and finished inside a ${q.corridor}-yard fairway. Change the fairway width in the filter row.`));
    a.append(el('p', 'wb-note', `With a ${q.smT.toFixed(2)} smash and the best launch and spin, ${GOAL} needs about ${q.speedFor.toFixed(1)} mph of club speed.`));
    box.append(a);
  });
})();
