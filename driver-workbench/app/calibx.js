/* Simulator check (b35; design package FR-13): the 7-iron drift watch and data health.
   Drift watch: the 7 iron is the reference club. Each week's median carry of full 7 irons (5 or more, not drill
   shots) is drawn against the band around the earlier weeks' usual carry (±2 standard deviations, at least
   3 yards); the latest week outside the band is drift, and the unit wants a recheck. The same rule drives the
   signal on This week (WB.drift7).
   Data health: the sessions in the date range by GSPro conditions profile, the sessions restated from altitude,
   the shots flagged as misreads, auto-import against dropped files, and the sessions with an audit answer. */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !window.LAB) return;
  const X = window.LAB, el = X.el, MINW = 5;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const median = (a) => { const s = a.filter(isNum).sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
  const sdv = (a) => { if (a.length < 2) return null; const m = a.reduce((t, v) => t + v, 0) / a.length; return Math.sqrt(a.reduce((t, v) => t + (v - m) * (v - m), 0) / (a.length - 1)); };
  const ok = (name) => { const d = dash.data(name); return d.status === 'ok' ? d.data : null; };
  const plural = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
  const r0 = (v) => Math.round(v);

  /* Weekly medians of full 7-iron carry, and for each week the band from the weeks before it. */
  function series(shots) {
    const by = new Map();
    (shots || []).filter((s) => s.key === 'i7' && s.used && Number.isInteger(s.week) && (!s.swing || s.swing === 'Full') && !s.drill && isNum(s.carry))
      .forEach((s) => { const a = by.get(s.week) || []; a.push(s.carry); by.set(s.week, a); });
    const wk = [...by.entries()].filter(([, a]) => a.length >= MINW).sort((a, b) => a[0] - b[0]).map(([w, a]) => ({w, m: median(a), n: a.length}));
    wk.forEach((x, i) => {
      const ref = wk.slice(0, i).map((y) => y.m);
      if (ref.length >= 3) { x.ref = median(ref); x.band = Math.max(2 * (sdv(ref) || 0), 3); x.out = Math.abs(x.m - x.ref) > x.band; }
    });
    return wk;
  }

  dash.draw('driftwatch', (box) => {
    X.reset(box);
    const g = WB.golfer();
    if (!g) return;
    const wk = series(ok('labshots') || []), last = wk[wk.length - 1];
    if (wk.length < 4) {
      box.append(el('p', 'wb-sub', `The drift watch needs 4 weeks with ${MINW} or more full 7-iron shots (now ${wk.length}). Hit ${MINW} normal 7 irons in each range session to keep it going.`));
      return;
    }
    const d = last.m - last.ref;
    box.append(el('p', 'ph-sec-find', last.out ? `7-iron carry drifted ${plural(r0(Math.abs(d)), 'yard')} ${d > 0 ? 'longer' : 'shorter'} in week ${WB.wk(last.w)}: recheck the unit` : `7-iron carry is steady: week ${WB.wk(last.w)} sits ${plural(r0(Math.abs(d)), 'yard')} from its usual ${r0(last.ref)}`));
    box.append(el('p', 'wb-sub', `The 7 iron is the reference club: when its carry moves outside the usual band with nothing else changed, the simulator or the setup has moved, not the swing. ${g.name}, ${plural(wk.length, 'week')} with ${MINW} or more full 7 irons.`));
    const shown = wk.slice(-12), ys = shown.flatMap((x) => [x.m, isNum(x.ref) ? x.ref - x.band : null, isNum(x.ref) ? x.ref + x.band : null]).filter(isNum);
    const yLo = Math.floor((Math.min(...ys) - 4) / 5) * 5, yHi = Math.ceil((Math.max(...ys) + 4) / 5) * 5;
    const card = X.card(box, '7-iron carry by week', 'Each dot is a week’s median carry; the shaded band is the usual carry from the weeks before, ±2 standard deviations (at least 3 yards).');
    X.fig(card, 240, `7-iron median carry by week against its usual band`, (W, H) => {
      const x0 = shown[0].w - 0.5, x1 = shown[shown.length - 1].w + 0.5;
      const A = X.axes(W, H, {l: 46, r: 16, t: 18, b: 30}, [x0, x1], [yLo, yHi], {xf: (v) => (Number.isInteger(v) ? 'Wk ' + WB.wk(v) : ''), yf: (v) => r0(v)});
      let o = A.g;
      const band = shown.filter((x) => isNum(x.ref));
      if (band.length >= 2) o += `<path d="${X.lp(band.map((x) => [A.sx(x.w), A.sy(x.ref + x.band)]))}L${band.slice().reverse().map((x) => A.sx(x.w).toFixed(1) + ' ' + A.sy(x.ref - x.band).toFixed(1)).join('L')}Z" class="lab-band"/>`;
      if (band.length >= 2) o += `<path d="${X.lp(band.map((x) => [A.sx(x.w), A.sy(x.ref)]))}" class="ph-proj"/>`;
      o += `<path d="${X.lp(shown.map((x) => [A.sx(x.w), A.sy(x.m)]))}" class="ph-med"/>`;
      shown.forEach((x) => { o += X.dot(A.sx(x.w), A.sy(x.m), x.out ? 'var(--series-2)' : 'var(--series-1)', `Week ${WB.wk(x.w)}: median ${r0(x.m)} yards from ${x.n} shots${isNum(x.ref) ? `, usual ${r0(x.ref)} ±${r0(x.band)}` : ''}${x.out ? ': outside the band' : ''}`, null, x.out ? 6 : 4.5); });
      return o;
    });
    X.legend(card, [['var(--series-1)', 'Week’s median carry'], ['var(--series-2)', 'Outside the band'], ['color-mix(in srgb, var(--series-3) 30%, transparent)', 'Usual band'], ['var(--color-fg-muted)', 'Usual carry', 'ln']]);
    box.append(el('p', 'wb-note', 'Bias against outdoor laser carry waits on the range test with a marked ball (parked).'));
  });

  dash.draw('datahealth', (box) => {
    box.replaceChildren();
    const g = WB.golfer(), ims = ok('imports'), shots = ok('labshots') || [];
    if (!g) return;
    if (!ims) { box.append(el('p', 'wb-note', 'Loading…')); return; }
    if (!ims.length) { box.append(el('p', 'wb-note', 'No sessions in this date range.')); return; }
    const cd = WB.conditions();
    const prof = new Map();
    let hiAlt = 0, auto = 0, setOwn = 0;
    ims.forEach((i) => {
      const c = i._doc && i._doc.conditions ? WB.cleanConditions(i._doc.conditions, cd) : null;
      const use = c || cd, key = `${use.altitude_ft.toLocaleString('en-US')} ft · ${use.temp_f}°F · fairway firmness ${use.firmness}`;
      const p = prof.get(key) || {key, sessions: 0, shots: 0, own: false};
      p.sessions++; p.shots += (i.n_all || (i.arows ? i.arows.length : 0)); if (c) p.own = true;
      prof.set(key, p);
      if (use.altitude_ft > 500) hiAlt++;
      if (c) setOwn++;
      if (i._doc && i._doc.via === 'watch') auto++;
    });
    const flagged = shots.filter((s) => !s.used).length, fixes = typeof WB.fixesFor === 'function' ? WB.fixesFor(g.id) : null;
    const answered = fixes ? ims.filter((i) => fixes[i.id]).length : 0;
    const ul = el('ul', 'ph-health');
    const li = (t, warn) => { const x = el('li', warn ? 'warn' : '', t); ul.append(x); };
    li(`${plural(ims.length, 'session')} in this date range: ${auto ? `${auto} brought in by auto-import, ${ims.length - auto} dropped by hand` : 'all dropped by hand (auto-import hasn’t brought one in yet)'}.`);
    li(`${plural(hiAlt, 'session')} hit with GSPro set to altitude; their totals are counted at sea level for the 260 goal.`);
    li(flagged ? `${plural(flagged, 'shot')} of ${shots.length.toLocaleString('en-US')} look like misreads or tops for their club and stay out of the stats (they stay stored; Your data lists them).` : `No shots look like misreads: all ${shots.length.toLocaleString('en-US')} count.`, shots.length && flagged / shots.length > 0.1);
    li(setOwn === ims.length ? 'Every session carries its own GSPro conditions.' : `${plural(ims.length - setOwn, 'session')} carry no conditions of their own, so the import station’s settings (${cd.altitude_ft.toLocaleString('en-US')} ft) are used${cd.assumed ? ', and those are the assumed SLC preset' : ''}.`, !!cd.assumed && setOwn < ims.length);
    if (answered) li(`${plural(answered, 'session')} corrected by an answer in the data audit.`);
    box.append(ul);
    X.table(box, ['GSPro conditions', 'Sessions', 'Shots'], [...prof.values()].sort((a, b) => b.sessions - a.sessions).map((p) => [p.key + (p.own ? '' : ' (import station settings)'), String(p.sessions), p.shots.toLocaleString('en-US')]), [1, 2]);
  });
})();
