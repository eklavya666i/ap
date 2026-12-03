/* Finding headlines (design package v1.1 §3): each of the seven older views leads with its computed finding and a
   one-line sub instead of its name. The four lab views (Ball flight, Swing and strike, Partial shots, Drill studio) draw
   their own. A view without enough data says so. */
(function () {
  'use strict';
  if (!window.WB || !window.dash) return;
  const GOAL = 260;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const day = (d, y) => d.toLocaleDateString('en-US', y ? {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'} : {month: 'short', day: 'numeric', timeZone: 'UTC'});
  const ok = (name) => { const d = dash.data(name); return d.status === 'ok' ? d.data : null; };

  /* The last two weeks' counted drives, as the goal tracker uses them. */
  function lastTwo() {
    const ws = ok('csvweeks');
    if (!ws || !ws.length) return [];
    const top = ws[ws.length - 1].week;
    return ws.filter((w) => w.week > top - 2).flatMap((w) => w.pts.filter((q) => q.used));
  }
  /* Strike (smash to 1.48 at the same club speed), launch and spin (the model's best window at that ball speed) and
     speed (the rest of the gap), each as model yards at sea level, firmness 3. */
  function levers(gap) {
    const pts = lastTwo(), avg = (k) => mean(pts.map((q) => q[k]).filter(isNum));
    const cs = avg('club_speed'), bs = avg('ball_speed'), la = avg('launch'), sp = avg('spin');
    if (![cs, bs, la, sp].every(isNum) || typeof BF !== 'object') return null;
    const std = {alt: 0, temp: 75, turf: 'normal'}, shot = WB.fitShot || BF.shot, aoa = Number(dash.params().aoa) || 0;
    /* Kept by its inputs (b52): the best-launch search is slow and every redraw asked again. */
    const r = WB.modelMemo(`levers|${[cs, bs, la, sp].map((v) => v.toFixed(2)).join(',')}|${aoa}`, () => {
      const now = shot(bs, la, sp, std).total, bs2 = Math.max(bs, cs * 1.48);
      const strike = Math.max(0, shot(bs2, la, sp, std).total - now);
      const b = BF.best(bs2, cs, aoa, std);
      const launch = b ? Math.max(0, shot(bs2, b.launch, b.spin, std).total - now - strike) : 0;
      return {strike, launch};
    });
    return {strike: r.strike, launch: r.launch, speed: Math.max(0, gap - r.strike - r.launch)};
  }
  WB.levers = levers;
  function lastDate() {
    const im = ok('imports');
    const ds = (im || []).map((i) => i.date).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x || '')).sort();
    return ds.length ? ds[ds.length - 1] : null;
  }

  const HEADS = {
    command() {
      const q = ok('goals');
      if (!q || q.median === null) return null;
      if (q.gap <= 0) return {title: `${Math.round(q.median)} yards: 260 is reached`, sub: `A typical drive over the last two weeks (the middle of ${q.n}), counted at sea level on medium-firm fairways.`};
      const L = levers(q.gap), NAME = {strike: 'strike', launch: 'launch and spin', speed: 'speed'};
      const top = L ? Object.keys(L).sort((a, b) => L[b] - L[a])[0] : null;
      const tr = ok('trust'), spinPending = tr && tr.spin !== 'ok';
      return {
        title: `${Math.round(q.gap)} yards to 260` + (top ? `, and ${NAME[top]} is most of the gap` : ''),
        sub: `A typical drive goes ${Math.round(q.median)} yards (the middle of ${q.n} drives in the last two weeks${q.provisional ? '; it may move until there are 30' : ''}).` +
          (L ? ` Of the gap, a better strike adds about ${Math.round(L.strike)}, better launch and spin about ${Math.round(L.launch)}${spinPending ? ' (a rough guess until the spin check passes)' : ''}, and speed the other ${Math.round(L.speed)}.` : ''),
      };
    },
    progress() {
      const q = ok('goals');
      if (!q || q.median === null) return null;
      if (!isNum(q.slope)) return {title: `${Math.round(q.median)} yards now; the trend needs four weeks with 5 or more drives`, sub: 'A typical drive over the last two weeks. The trend line starts after four weeks with at least 5 drives each.'};
      const s = q.series.slice(-8), span = s[s.length - 1][0] - s[0][0], ch = q.slope * span;
      const t1 = Math.abs(ch) < 0.5 ? `Level over ${span} weeks` : `${ch > 0 ? 'Up' : 'Down'} ${Math.abs(Math.round(ch))} yards in ${span} weeks`;
      let t2 = '260 is not on this trend yet';
      if (q.median >= GOAL) t2 = '260 is reached';
      else if (q.eta) { const ld = lastDate(); if (ld) { const d = new Date(ld + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + q.eta * 7); t2 = `260 arrives around ${day(d, d.getUTCFullYear() !== Number(ld.slice(0, 4)))} on this trend`; } else t2 = `260 is about ${q.eta} weeks away on this trend`; }
      return {title: `${t1}; ${t2}`, sub: `${q.slope >= 0 ? 'Gaining' : 'Losing'} about ${Math.abs(q.slope).toFixed(1)} yards a week: the trend through each week’s typical drive, counting weeks with 5 or more drives.`};
    },
    driver() {
      const q = ok('goals'), g = WB.golfer();
      if (!q || !g) return null;
      const now = median(lastTwo().map((p) => p.ball_speed).filter(isNum));
      if (!isNum(now)) return null;
      return {title: `260 needs about ${Math.round(q.speedFor * q.smT)} mph of ball speed; ${g.name} is at ${Math.round(now)}`,
        sub: `About ${Math.round(q.speedFor)} mph of club speed gets there with a solid strike (a ${q.smT.toFixed(2)} smash) and the best launch and spin. The ball speed now is the typical one over the last two weeks.`};
    },
    bag() {
      const b = ok('bag');
      if (!b) return null;
      const cl = b.clubs.filter((c) => isNum(c.carry) && c.n_used >= 3).sort((x, y) => x.order - y.order);
      if (!cl.length) return null;
      if (cl.length < 2) return {title: `Only the ${cl[0].name.toLowerCase().replace(/^pw$/, 'pitching wedge')} has enough shots to place in the bag`, sub: 'Carry gaps need two clubs or more with 3 counted shots each in these sessions.'};
      const gaps = cl.slice(1).map((c, i) => ({a: cl[i], b: c, d: cl[i].carry - c.carry}));
      const over = gaps.filter((x) => x.d < 7).sort((x, y) => x.d - y.d)[0], hole = gaps.filter((x) => x.d > 18).sort((x, y) => y.d - x.d)[0];
      const sub = `Average carry by club over ${b.sessions} session${b.sessions === 1 ? '' : 's'}; under 7 yards apart is an overlap, over 18 is a hole.`;
      if (over) return {title: `${over.a.name} and ${over.b.name} overlap: ${Math.round(over.d)} yards of carry apart`, sub};
      if (hole) return {title: `${hole.a.name} to ${hole.b.name} leaves a ${Math.round(hole.d)}-yard carry hole`, sub};
      return {title: 'Every carry gap sits between 7 and 18 yards', sub};
    },
    calib() {
      const rows = ok('spincheck');
      if (!rows || !rows.length) return null;
      const dr = rows.find((r) => r.club === 'Driver');
      if (dr && dr.spin < dr.lo) return {title: `Driver spin reads ${Math.round(((dr.lo - dr.spin) / dr.lo) * 100)}% under its typical band, so carry isn’t trusted yet`, sub: `Median ${Math.round(dr.spin).toLocaleString('en-US')} rpm from ${dr.n} drives, against ${Math.round(dr.lo).toLocaleString('en-US')}–${Math.round(dr.hi).toLocaleString('en-US')} rpm. The four-step check is below.`};
      const off = rows.filter((r) => r.reads !== 'In band');
      if (off.length) return {title: `${off[0].club} spin reads ${off[0].reads.toLowerCase()} against its typical band`, sub: `Median ${Math.round(off[0].spin).toLocaleString('en-US')} rpm from ${off[0].n} shots, against ${Math.round(off[0].lo).toLocaleString('en-US')}–${Math.round(off[0].hi).toLocaleString('en-US')} rpm.`};
      return {title: 'Spin reads inside its typical band for every club', sub: 'Drift against the 7-iron needs outdoor laser checks, which come later.'};
    },
    rounds() {
      const g = WB.golfer();
      return g && typeof WB.roundFinding === 'function' ? WB.roundFinding(g) : null;
    },
    coach() {
      const g = WB.golfer();
      return g && typeof WB.coachFinding === 'function' ? WB.coachFinding(g) : null;
    },
    data() {
      const im = ok('imports_all');
      if (!im) return null;
      let total = 0, kept = 0;
      im.forEach((i) => {
        const ix = {};
        i.cols.forEach((c, k) => { ix[c] = k + 1; });
        i.arows.forEach((r) => {
          total++;
          const info = clubInfo(r[0]);
          if (!info) return;
          const get = (c) => (ix[c] === undefined || !isNum(r[ix[c]]) ? null : r[ix[c]]);
          if (shotOk({club: get('club_speed'), ball: get('ball_speed'), launch: get('launch'), spin: get('spin'), carry: get('carry')}, info.cat)) kept++;
        });
      });
      if (!total) return {title: 'No shots stored yet', sub: 'Drop GSPro exports on the import station.'};
      return {title: `${total.toLocaleString('en-US')} shots stored; ${(total - kept).toLocaleString('en-US')} flagged and kept out of the stats`, sub: `${im.length} session${im.length === 1 ? '' : 's'}. Flagged shots look like misreads or tops for their club; they stay stored and show in the shot list.`};
    },
  };
  WB.viewHeadline = (v) => { const f = HEADS[v || WB.view()]; if (!f) return null; try { return f(); } catch (e) { return null; } };

  /* What each screen answers, in plain words, above its computed headline (Eki, Nov 29: "I don't understand what's going
     on on each of the screens"; b85). */
  const PURPOSE = {
    command: 'This week at a glance: how far from 260, what changed and what to work on.',
    progress: 'Getting closer to 260? Each goal, week by week.',
    driver: 'Why the driver goes as far as it does, and what would add yards.',
    flight: 'Where the shots start and curve, and the most common miss.',
    swing: 'What the club did at impact, worked out from the ball.',
    bag: 'How far each club goes, and the gaps between clubs.',
    partials: 'How far the half and three-quarter swings go with each wedge.',
    drills: 'Which drills worked, and what to practice next.',
    rounds: 'Notes from rounds, and what keeps costing strokes.',
    coach: 'Each coach’s lessons, and what they keep saying.',
    calib: 'Can the simulator’s numbers be trusted?',
    data: 'Your imported sessions, and questions about any that look wrong.',
  };
  WB.viewPurpose = (v) => PURPOSE[v || WB.view()] || '';
  dash.draw('viewhead', (box) => {
    box.replaceChildren();
    const v = WB.view();
    if (!WB.golfer() || v === 'all') return;
    if (PURPOSE[v]) box.append(el('p', 'ph-purpose', PURPOSE[v]));
    if (!HEADS[v]) { box.append(el('h1', 'ph-vh-sr', WB.viewName(v))); return; }
    const h = WB.viewHeadline(v);
    box.append(el('h1', 'ph-h', h ? h.title : WB.viewName(v)));
    box.append(el('p', 'ph-sub', h ? h.sub : 'No shots match this selection. Widen the range or session filter.'));
  });
})();
