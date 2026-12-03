/* Bag (design package v1, b51; FR-11, DR-03). Below the whole bag: landing angle against roll share, a page per club
   (figures, weekly carry with the bag changes marked, dispersion, and roll if the fairways change), and dated bag
   versions (golfers/{id}/bag/{id}: date, club, what changed). Uses the whole bag's sessions ("Sessions from" above). */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !window.LAB || typeof BF !== 'object') return;
  const X = window.LAB;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const vals = (a, k) => a.map((s) => s[k]).filter(isNum);
  const sdOf = (a) => (a.length >= 3 ? X.sd(a) : null);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const r0 = (v) => (isNum(v) ? String(Math.round(v)) : '—');
  const day = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'}) : '—'; };
  /* The flight model's four fairway levels against the app's firmness scale (1–5). */
  const FIRM = [['1–2', 'soft', 'Soft'], ['3', 'normal', 'Normal'], ['4', 'firm', 'Firm'], ['5', 'baked', 'Baked']];
  const TURF = ['soft', 'soft', 'normal', 'firm', 'baked'];
  /* Short club labels for chart points: DR, 3W, 3H, 7i, PW. */
  const short = (k) => { const m = /^([a-z]+)(\d*)$/.exec(k || ''); if (!m) return String(k || '').toUpperCase(); return m[1] === 'i' ? m[2] + 'i' : m[1] === 'w' || m[1] === 'h' ? m[2] + m[1].toUpperCase() : (m[1] + m[2]).toUpperCase(); };

  dash.calc('bagx', {
    inputs: ['labshots'],
    fn: (lab) => {
      const span = dash.params().bagspan || 'last4', ws = lab.map((s) => s.week).filter(Number.isInteger);
      if (!ws.length) return {clubs: [], span};
      const W = Math.max(...ws), by = new Map();
      lab.filter((s) => s.used && Number.isInteger(s.week) && (span === 'all' || (span === 'latest' ? s.week === W : s.week > W - (span === 'last12' ? 12 : 4))))
        .forEach((s) => { const a = by.get(s.key) || {key: s.key, name: s.name, cat: s.cat, order: s.order, shots: []}; a.shots.push(s); by.set(s.key, a); });
      const clubs = [...by.values()].sort((a, b) => a.order - b.order).map((c) => {
        const S = c.shots, both = S.filter((s) => isNum(s.carry) && s.carry > 0 && isNum(s.total) && s.total >= s.carry);
        return {key: c.key, name: c.name, cat: c.cat, n: S.length, shots: S, carry: X.med(vals(S, 'carry')), total: X.med(vals(S, 'total')), roll: X.med(both.map((s) => s.total - s.carry)),
          share: X.med(both.map((s) => ((s.total - s.carry) / s.total) * 100)), nShare: both.length, descent: X.med(vals(S, 'descent')), nDesc: vals(S, 'descent').length,
          ball: X.med(vals(S, 'ball_speed')), club: X.med(vals(S, 'club_speed')), launch: X.med(vals(S, 'launch')), spin: X.med(vals(S, 'spin')), peak: X.med(vals(S, 'peak')),
          carrySD: sdOf(vals(S, 'carry')), offSD: sdOf(vals(S, 'offline'))};
      });
      return {clubs, span, top: W};
    },
  });
  const ready = (box) => {
    const d = dash.data('bagx');
    X.reset(box);
    if (d.status !== 'ok' || !d.data) { box.append(X.el('p', 'wb-note', d.status === 'loading' ? 'Loading…' : 'Import GSPro sessions to see the bag.')); return null; }
    return d.data;
  };

  /* Landing angle sets the roll: each club's median descent against its median roll share, over the shots themselves. */
  dash.draw('bagroll', (box) => {
    const B = ready(box);
    if (!B) return;
    const pts = B.clubs.filter((c) => c.nDesc >= 3 && c.nShare >= 3 && isNum(c.descent) && isNum(c.share));
    const card = X.card(box, 'Landing angle sets the roll', 'Each club’s median landing (descent) angle against the share of its total that came from roll, from the same sessions as the whole bag. Faint dots are single shots.');
    if (pts.length < 2) { card.append(X.el('p', 'wb-note', 'Needs two clubs with 3 or more shots that carry descent, carry and total. GSPro files without a descent column leave this empty.')); return; }
    /* Least-squares slope across the clubs: roll share points per degree of descent. */
    const mx = pts.reduce((a, c) => a + c.descent, 0) / pts.length, my = pts.reduce((a, c) => a + c.share, 0) / pts.length;
    const sxx = pts.reduce((a, c) => a + (c.descent - mx) ** 2, 0), slope = sxx > 0 ? pts.reduce((a, c) => a + (c.descent - mx) * (c.share - my), 0) / sxx : null;
    if (isNum(slope) && slope < 0) card.append(X.el('p', 'ph-ins1', `Each 5° steeper landing cuts roll by about ${Math.abs(slope * 5).toFixed(0)} points of the total.`));
    const shotsAll = pts.flatMap((c) => c.shots.filter((s) => isNum(s.descent) && isNum(s.carry) && s.carry > 0 && isNum(s.total) && s.total >= s.carry).map((s) => [s.descent, ((s.total - s.carry) / s.total) * 100]));
    const shots = X.thin(shotsAll);
    const xs = shots.map((p) => p[0]).concat(pts.map((c) => c.descent)), ys = shots.map((p) => p[1]).concat(pts.map((c) => c.share));
    const x0 = Math.max(0, X.lo(xs) - 2), x1 = X.hi(xs) + 2, y1 = Math.max(10, X.hi(ys) + 3);
    X.fig(card, 280, 'Median landing angle against roll share by club', (Wd, H) => {
      const A = X.axes(Wd, H, {l: 46, r: 16, t: 14, b: 34}, [x0, x1], [0, y1], {xf: (v) => Math.round(v) + '°', yf: (v) => Math.round(v) + '%'});
      let o = A.g;
      shots.forEach((p) => { o += `<circle cx="${A.sx(p[0]).toFixed(1)}" cy="${A.sy(p[1]).toFixed(1)}" r="2" class="ph-faint"/>`; });
      if (isNum(slope)) o += `<path d="${X.lp([[A.sx(x0), A.sy(Math.max(0, my + slope * (x0 - mx)))], [A.sx(x1), A.sy(Math.max(0, my + slope * (x1 - mx)))]])}" class="ph-tline"/>`;
      pts.forEach((c) => {
        o += X.dot(A.sx(c.descent), A.sy(c.share), 'var(--series-1)', `${c.name}: lands at ${c.descent.toFixed(0)}°, ${c.share.toFixed(0)}% of the total is roll (${r0(c.roll)} yds), ${plural(c.nShare, 'shot')}`, null, 5);
        o += `<text x="${(A.sx(c.descent) + 7).toFixed(1)}" y="${(A.sy(c.share) - 7).toFixed(1)}" class="lab-tick">${short(c.key)}</text>`;
      });
      return o;
    });
    X.legend(card, [['var(--series-1)', 'Club median'], ['var(--color-fg-muted)', 'Single shots'], ['var(--accent)', 'Trend across clubs', 'ln']]);
    X.thinNote(card, shots.length, shotsAll.length, 'single shots');
    if (typeof chartTable === 'function') chartTable(card.querySelector('svg'), 'Landing angle and roll by club', ['Club', 'Descent (°)', 'Roll share (%)', 'Roll (yd)', 'Shots'], pts.map((c) => [c.name, c.descent.toFixed(1), c.share.toFixed(1), r0(c.roll), c.nShare]));
  });

  /* A page per club. The club comes from the chips; the choice is kept with the filters. */
  dash.draw('bagclub', (box) => {
    const B = ready(box);
    if (!B) return;
    const cl = B.clubs.filter((c) => c.n >= 3);
    if (!cl.length) { box.append(X.el('p', 'wb-note', 'Needs a club with 3 shots or more in these sessions.')); return; }
    const want = dash.params().bagclub, c = cl.find((x) => x.key === want) || cl.find((x) => x.key === 'dr') || cl[0];
    X.chips(box, cl.map((x) => [x.key, x.name]), c.key, (k) => dash.setParams({bagclub: k}), 'Club');
    const card = X.card(box, c.name, `${plural(c.n, 'shot')} in these sessions; medians, with spreads as one standard deviation.`);
    const figs = X.el('div', 'ph-figs');
    [['Carry', r0(c.carry), 'yds'], ['Roll', r0(c.roll), 'yds'], ['Total', r0(c.total), 'yds'], ['Ball speed', isNum(c.ball) ? c.ball.toFixed(1) : '—', 'mph'], ['Launch', isNum(c.launch) ? c.launch.toFixed(1) : '—', '°'],
      ['Spin', isNum(c.spin) ? Math.round(c.spin).toLocaleString('en-US') : '—', 'rpm'], ['Descent', isNum(c.descent) ? c.descent.toFixed(0) : '—', '°'], ['Peak', r0(c.peak), 'yds'], ['Carry spread', isNum(c.carrySD) ? '±' + c.carrySD.toFixed(1) : '—', 'yds'], ['Offline spread', isNum(c.offSD) ? '±' + c.offSD.toFixed(1) : '—', 'yds']]
      .forEach(([k, v, u]) => { const f = X.el('div', 'ph-fig'); f.append(X.el('span', 'ph-fk', k), X.el('b', 'ph-fv', v), X.el('span', 'ph-fu', v === '—' ? '' : u)); figs.append(f); });
    card.append(figs);
    /* Weekly carry, with the bag changes for this club (or the whole bag) marked. */
    const g = WB.golfer(), vers = ((g && typeof WB.bagFor === 'function' ? WB.bagFor(g.id) : null) || []).map((v) => v.data || {}).filter((v) => typeof v.date === 'string' && (v.club === 'all' || v.club === c.key));
    const weeks = new Map();
    c.shots.forEach((s) => { if (isNum(s.carry)) { const a = weeks.get(s.week) || []; a.push(s.carry); weeks.set(s.week, a); } });
    const wk = [...weeks.entries()].filter(([, a]) => a.length >= 3).sort((a, b) => a[0] - b[0]).map(([w, a]) => ({week: w, med: X.med(a), p25: X.qt(a, 0.25), p75: X.qt(a, 0.75), n: a.length}));
    const two = X.el('div', 'lab-grid2');
    card.append(two);
    const left = X.el('div', 'lab-c6'), right = X.el('div', 'lab-c6');
    two.append(left, right);
    left.append(X.el('p', 'ph-audit-h', 'Carry by week'));
    if (wk.length >= 2) {
      const marks = vers.map((v) => ({w: g ? WB.programWeek(g.id, v.date) : null, v})).filter((m) => Number.isInteger(m.w) && m.w >= wk[0].week - 0.5 && m.w <= wk[wk.length - 1].week + 0.5);
      const lo = Math.min(...wk.map((w) => w.p25)) - 4, hi = Math.max(...wk.map((w) => w.p75)) + 6;
      X.fig(left, 200, `${c.name} carry by week`, (Wd, H) => {
        const A = X.axes(Wd, H, {l: 40, r: 12, t: 14, b: 26}, [wk[0].week - 0.4, wk[wk.length - 1].week + 0.4], [lo, hi], {xf: (v) => (Number.isInteger(v) ? WB.wk(v) : ''), yf: (v) => Math.round(v)});
        let o = A.g + `<path d="${X.lp(wk.map((w) => [A.sx(w.week), A.sy(w.p75)]))}L${wk.slice().reverse().map((w) => A.sx(w.week).toFixed(1) + ' ' + A.sy(w.p25).toFixed(1)).join('L')}Z" class="lab-band"/>`;
        marks.forEach((m) => { o += `<line x1="${A.sx(m.w).toFixed(1)}" x2="${A.sx(m.w).toFixed(1)}" y1="${A.sy(hi)}" y2="${A.sy(lo)}" class="ph-tline"><title>${day(m.v.date)}: ${String(m.v.change || '').replace(/[<&]/g, '')}</title></line>`; });
        o += `<path d="${X.lp(wk.map((w) => [A.sx(w.week), A.sy(w.med)]))}" class="ph-med"/>`;
        wk.forEach((w) => { o += X.dot(A.sx(w.week), A.sy(w.med), 'var(--series-1)', `Week ${WB.wk(w.week)}: median carry ${Math.round(w.med)} yds from ${w.n} shots`, null, 3.5); });
        return o;
      });
      if (marks.length) left.append(X.el('p', 'wb-sub', `Dashed: ${marks.map((m) => `${day(m.v.date)}, ${m.v.change}`).join('; ')}.`));
    } else left.append(X.el('p', 'wb-note', 'Needs two weeks with 3 shots or more.'));
    /* Dispersion: carry against offline. */
    right.append(X.el('p', 'ph-audit-h', 'Dispersion'));
    const dpAll = c.shots.filter((s) => isNum(s.carry) && isNum(s.offline)), dp = X.thin(dpAll);
    if (dp.length >= 3) {
      const ox = Math.max(10, ...dp.map((s) => Math.abs(s.offline))) * 1.1, cy0 = Math.min(...dp.map((s) => s.carry)) - 5, cy1 = Math.max(...dp.map((s) => s.carry)) + 5;
      X.fig(right, 200, `${c.name} carry against offline`, (Wd, H) => {
        const A = X.axes(Wd, H, {l: 40, r: 12, t: 14, b: 26}, [-ox, ox], [cy0, cy1], {xf: (v) => (v === 0 ? '0' : Math.abs(Math.round(v)) + (v < 0 ? 'L' : 'R')), yf: (v) => Math.round(v)});
        let o = A.g + `<line x1="${A.sx(0)}" x2="${A.sx(0)}" y1="${A.sy(cy1)}" y2="${A.sy(cy0)}" class="ph-tline"/>`;
        dp.forEach((s) => { o += X.dot(A.sx(s.offline), A.sy(s.carry), 'var(--series-1)', `Shot ${s.n}: ${Math.round(s.carry)} yds carry, ${Math.abs(Math.round(s.offline))} yds ${s.offline < 0 ? 'left' : 'right'}`, s.sid + '|' + s.k, 3, 0.75); });
        return o;
      });
      if (typeof X.wireShots === 'function') X.wireShots(right);
      X.thinNote(right, dp.length, dpAll.length);
    } else right.append(X.el('p', 'wb-note', 'Needs 3 shots with carry and offline.'));
    /* Roll if the fairways change: GSPro's own roll and total at today's firmness, moved by the flight model's change in roll
       at each firmness (the club's median ball speed, launch and spin, at the GSPro conditions' altitude). */
    if (isNum(c.ball) && isNum(c.launch) && isNum(c.spin)) {
      const cn = WB.conditions(), cur = TURF[(cn.firmness || 3) - 1] || 'normal';
      const m = FIRM.map(([lab, turf, name]) => ({lab, turf, name, roll: BF.shot(c.ball, c.launch, c.spin, {alt: cn.altitude_ft, temp: cn.temp_f, turf}).roll}));
      const base = (m.find((r) => r.turf === cur) || m[1]).roll, own = isNum(c.roll) && isNum(c.total);
      const rows = m.map((r) => { const d = r.roll - base; return Object.assign(r, {d, roll: own ? Math.max(0, c.roll + d) : r.roll, total: own ? c.total + d : null}); });
      card.append(X.el('p', 'ph-audit-h', 'Roll if the fairways change'));
      const t = X.el('table', 'wb-table ph-firm'), th = X.el('thead'), hr = X.el('tr'), tb = X.el('tbody');
      ['Firmness', 'Fairway', 'Roll (yd)', 'Total (yd)', 'Change'].forEach((h) => hr.append(X.el('th', '', h)));
      th.append(hr);
      rows.forEach((r) => { const tr = X.el('tr', r.turf === cur ? 'ph-cur' : ''); tr.append(X.el('th', '', r.lab), X.el('td', '', r.name + (r.turf === cur ? ' (GSPro now)' : '')), X.el('td', '', r0(r.roll)), X.el('td', '', r0(r.total)), X.el('td', '', r.turf === cur ? '—' : `${r.d >= 0 ? '+' : '−'}${Math.abs(Math.round(r.d))} yds`)); tb.append(tr); });
      t.append(th, tb);
      card.append(t, X.el('p', 'wb-sub', own ? `GSPro’s own roll and total at today’s firmness, moved by the flight model’s change in roll at each firmness (${c.ball.toFixed(1)} mph ball speed, ${c.launch.toFixed(1)}° launch, ${Math.round(c.spin).toLocaleString('en-US')} rpm). The model has four fairway levels, so firmness 1 and 2 read the same.` : 'The flight model’s roll at each firmness; these shots have no GSPro total to start from. The model has four fairway levels, so firmness 1 and 2 read the same.'));
    }
  });

  /* Dated bag versions: what changed in the bag and when, so a jump in a club's numbers can be traced to it. */
  dash.draw('bagver', (box) => {
    X.reset(box);
    const g = WB.golfer();
    if (!g) return;
    const list = typeof WB.bagFor === 'function' ? WB.bagFor(g.id) : null;
    if (list === null) { box.append(X.el('p', 'wb-note', 'Loading…')); return; }
    const B = dash.data('bagx'), clubs = B.status === 'ok' && B.data ? B.data.clubs : [];
    const card = X.card(box, 'Bag changes', `New clubs, lofts, shafts, grips or settings for ${g.name}, by date. Each one is marked on that club’s carry by week.`);
    const rows = list.map((x) => Object.assign({id: x.id}, x.data || {})).filter((v) => typeof v.date === 'string').sort((a, b) => b.date.localeCompare(a.date));
    if (rows.length) {
      const ul = X.el('ul', 'ph-bagv');
      rows.forEach((v) => {
        const li = X.el('li');
        li.append(X.el('b', '', day(v.date)), X.el('span', 'wb-sub', v.club === 'all' ? 'Whole bag' : v.clubName || v.club), X.el('span', '', v.change || ''));
        if (typeof confirmButton === 'function') li.append(confirmButton('Remove', 'Confirm remove', () => WB.remove(`golfers/${g.id}/bag/${v.id}`)));
        ul.append(li);
      });
      card.append(ul);
    } else card.append(X.el('p', 'wb-note', 'No bag changes yet.'));
    const f = X.el('form', 'ph-bagform wb-write'), msg = X.el('p', 'wb-msg', '');
    msg.setAttribute('role', 'status');
    const today = new Date().toISOString().slice(0, 10);
    const dl = X.el('label', '', 'Date'), di = X.el('input'); di.type = 'date'; di.value = today; di.required = true; dl.append(di);
    const cl = X.el('label', '', 'Club'), cs = X.el('select');
    [['all', 'Whole bag']].concat(clubs.map((x) => [x.key, x.name])).forEach(([v, t]) => { const o = X.el('option', '', t); o.value = v; cs.append(o); });
    cl.append(cs);
    const tl = X.el('label', 'ph-bagwhat', 'What changed'), ti = X.el('input'); ti.type = 'text'; ti.maxLength = 160; ti.required = true; ti.placeholder = 'New driver: 10.5° head, stiffer shaft'; tl.append(ti);
    const sb = X.el('button', 'wb-btn wb-btn-main', 'Save the change'); sb.type = 'submit';
    f.append(dl, cl, tl, sb);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const date = di.value, change = ti.value.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !change) { msg.textContent = 'Add a date and what changed.'; return; }
      const club = cs.value, name = club === 'all' ? 'Whole bag' : (clubs.find((x) => x.key === club) || {}).name || club;
      sb.disabled = true; msg.textContent = 'Saving…';
      try { await WB.save(`golfers/${g.id}/bag/v${Date.now().toString(36)}`, {schema: 1, date, club, clubName: name, change: change.slice(0, 160), at: new Date().toISOString()}); ti.value = ''; msg.textContent = 'Saved.'; } catch (err) { msg.textContent = 'Not saved: try again.'; }
      sb.disabled = false;
    });
    card.append(f, msg);
  });
})();
