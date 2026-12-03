/* Driver (b58 and b75; design package FR-30 and FR-08): the figures row, the speed to 260, where the 260 yards come
   from, the carry for today's ball speed against the model, and the driver sessions.
   The curve and the waterfall are at sea level on medium-firm fairways, like the typical drive. The figures row
   follows the Carry filter (as hit in GSPro, or at sea level). The carry check uses GSPro's own conditions, so the
   model and GSPro are compared like for like. */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !window.LAB) return;
  const X = window.LAB, el = X.el, GOAL = 260, STD = {alt: 0, temp: 75, turf: 'normal'};
  const TURF = ['soft', 'soft', 'normal', 'firm', 'baked'];
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const median = (a) => { const s = a.filter(isNum).sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
  const ok = (name) => { const d = dash.data(name); return d.status === 'ok' ? d.data : null; };
  const r0 = (v) => Math.round(v);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  /* The model's best launch and spin is a search over hundreds of flights, so its results are kept by their inputs:
     the curve by smash target, attack angle and the model fit; the carry check by today's speeds and conditions. */
  const memo = new Map();
  const remember = (key, fn) => { if (memo.has(key)) return memo.get(key); const v = fn(); if (memo.size > 60) memo.clear(); memo.set(key, v); return v; };
  const fitKey = () => { const f = ok('modelfit'); return f ? [f.a, f.b, f.lo, f.hi].map((v) => (isNum(v) ? v.toFixed(4) : '')).join(',') : 'raw'; };
  const mean = (a) => { const v = a.filter(isNum); return v.length ? v.reduce((t, x) => t + x, 0) / v.length : null; };
  const day = (s) => { const d = /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(s + 'T12:00:00Z') : null; return d ? d.toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'}) : '—'; };

  /* The last two weeks' counted drives and the two weeks before, with per-shot roll and smash. Sea-level figures
     use each week's own restatement: the carry from the altitude calc, the total from the goal tracker's ratio. */
  dash.calc('drv260', {
    inputs: ['csvweeks', 'goals', 'altitude', 'modelfit'],
    fn: (csv, goals, alt) => {
      if (!csv || !csv.length || typeof BF !== 'object') return null;
      const p = dash.params(), smT = Number(p.smash_target) || 1.47, aoa = Number(p.aoa) || 0, shot = WB.fitShot || BF.shot;
      const sea = p.cview === 'sea';
      const tr = new Map(((goals && goals.weeks) || []).map((w) => [w.week, isNum(w.ratio) ? w.ratio : 1]));
      const cr = new Map((alt || []).map((a) => [a.week, a.carry > 0 ? a.carry_sea / a.carry : 1]));
      const top = csv[csv.length - 1].week;
      const pick = (a, b) => csv.filter((w) => w.week > top - b && w.week <= top - a).flatMap((w) => w.pts.filter((q) => q.used).map((q) => {
        const fc = sea ? cr.get(w.week) || 1 : 1, ft = sea ? tr.get(w.week) || 1 : 1;
        const carry = isNum(q.carry) ? q.carry * fc : null, total = isNum(q.total) ? q.total * ft : null;
        return {week: w.week, carry, total, roll: isNum(carry) && isNum(total) ? total - carry : null, ball: q.ball_speed, club: q.club_speed,
          smash: isNum(q.ball_speed) && isNum(q.club_speed) && q.club_speed > 0 ? q.ball_speed / q.club_speed : null, launch: q.launch, spin: q.spin, attack: q.attack,
          rawCarry: q.carry};
      }));
      const now = pick(0, 2), before = pick(2, 4);
      const la = median(now.map((q) => q.launch)), sp = median(now.map((q) => q.spin));
      /* Total by ball speed with a solid strike and the best launch and spin for it; and at today's launch and spin. */
      const fk = fitKey();
      const best = remember(`curve|${smT}|${aoa}|${fk}`, () => {
        const out = [];
        for (let bs = 90; bs <= 170; bs += 10) { const b = BF.best(bs, bs / smT, aoa, STD); out.push({bs, total: shot(bs, b.launch, b.spin, STD).total}); }
        return out;
      });
      const curve = best.map((c) => ({bs: c.bs, total: c.total, cur: isNum(la) && isNum(sp) ? shot(c.bs, la, sp, STD).total : null}));
      /* The carry check at GSPro's own conditions. */
      const bsNow = median(now.map((q) => q.ball)), csNow = median(now.map((q) => q.club));
      let carry = null;
      if (isNum(bsNow) && isNum(la) && isNum(sp)) {
        const c = WB.conditions(), cond = {alt: c.altitude_ft || 0, temp: isNum(c.temp_f) ? c.temp_f : 75, turf: TURF[(c.firmness || 3) - 1] || 'normal'};
        const cs = isNum(csNow) ? csNow : bsNow / smT;
        const b = remember(`best|${bsNow.toFixed(1)}|${cs.toFixed(1)}|${aoa}|${cond.alt}|${cond.temp}|${cond.turf}|${fk}`, () => BF.best(bsNow, cs, aoa, cond));
        carry = {mNow: shot(bsNow, la, sp, cond).carry, mBest: shot(bsNow, b.launch, b.spin, cond).carry, launch: b.launch, spin: b.spin};
      }
      /* What the levers read (the averages of the same drives), so the waterfall's model search is kept too. */
      const levKey = [mean(now.map((q) => q.club)), mean(now.map((q) => q.ball)), mean(now.map((q) => q.launch)), mean(now.map((q) => q.spin))].map((v) => (isNum(v) ? v.toFixed(2) : '-')).join(',') + `|${aoa}|${fk}`;
      return {now, before, la, sp, smT, aoa, sea, curve, bsNow, csNow, carry, levKey};
    },
  });

  /* A figure with its change on the two weeks before. better: 'up', 'down' or null when neither is better. */
  function figure(label, now, before, fmt, unit, better, note) {
    const c = el('div', 'ph-fig'), a = median(now), b = median(before);
    c.append(el('div', 'ph-fl', label));
    const v = el('div', 'ph-fv', isNum(a) ? fmt(a) : (note || '—'));
    if (unit && isNum(a)) v.append(el('small', '', unit));
    c.append(v);
    const ch = el('div', 'ph-fd');
    if (isNum(a) && isNum(b)) {
      const dv = a - b, shown = fmt(Math.abs(dv));
      if (Number(shown.replace(/,/g, '')) === 0) ch.append('Level with the 2 weeks before');
      else {
        if (better) ch.className = 'ph-fd ' + ((dv > 0) === (better === 'up') ? 'up' : 'dn');
        ch.append(`${dv > 0 ? 'Up' : 'Down'} ${shown}${unit ? ' ' + unit.trim() : ''} on the 2 weeks before`);
      }
    } else ch.append(isNum(a) ? 'Nothing to compare yet' : note ? 'The monitor sends no club data' : 'No drives yet');
    c.append(ch);
    return c;
  }

  dash.draw('drv260', (box) => {
    X.reset(box);
    const g = WB.golfer(), d = ok('drv260'), q = ok('goals');
    if (!g) return;
    if (!d || !d.now.length) { box.append(el('p', 'wb-note', 'No counted drives in the last two weeks yet. Import a range session with the driver to see the speed to 260.')); return; }
    const N = d.now, B = d.before, col = (a, k) => a.map((s) => s[k]);
    const t = ok('trust'), noClub = !t || t.club === 'not' || !N.some((s) => isNum(s.attack) && s.attack !== 0);

    /* Figures row: the last two weeks' typical drive, eight numbers. */
    const figs = el('div', 'ph-figs ph-drvfigs');
    const f0 = (v) => r0(v).toLocaleString('en-US'), f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2);
    figs.append(
      figure('Carry', col(N, 'carry'), col(B, 'carry'), f0, ' yd', 'up'),
      figure('Roll', col(N, 'roll'), col(B, 'roll'), f0, ' yd', 'up'),
      figure('Total', col(N, 'total'), col(B, 'total'), f0, ' yd', 'up'),
      figure('Ball speed', col(N, 'ball'), col(B, 'ball'), f1, ' mph', 'up'),
      figure('Strike (smash)', col(N, 'smash'), col(B, 'smash'), f2, '', 'up'),
      figure('Launch', col(N, 'launch'), col(B, 'launch'), f1, '°', null),
      figure('Spin', col(N, 'spin'), col(B, 'spin'), f0, ' rpm', null),
      noClub ? figure('Attack angle', [], [], f1, '°', null, 'Not measured') : figure('Attack angle', col(N, 'attack'), col(B, 'attack'), f1, '°', null));
    box.append(figs);
    box.append(el('p', 'wb-sub ph-figs-note', `The middle values of the last two weeks’ ${plural(N.length, 'drive')}, ${d.sea ? 'at sea level' : 'as hit in GSPro (the 260 goal counts drives at sea level)'}; each change is against the two weeks before.`));

    const grid = el('div', 'lab-grid2');
    box.append(grid);
    const bsNow = d.bsNow, csNow = d.csNow;
    const needCs = q && isNum(q.speedFor) ? q.speedFor : null, needBs = isNum(needCs) ? needCs * d.smT : null;
    const typical = q && isNum(q.median) ? q.median : null;

    /* Speed to 260 (b58): total by ball speed, the dot is now. */
    const sc = X.card(grid, 'Speed to 260', `Driver total by ball speed at sea level: the solid line with a good strike and the best launch and spin, the dashed one at ${g.name}’s launch and spin today.`, 'lab-c7');
    const C = d.curve, ys = C.flatMap((c) => [c.total, c.cur]).concat([GOAL, typical]).filter(isNum);
    const yLo = Math.max(0, Math.floor((Math.min(...ys) - 10) / 20) * 20), yHi = Math.ceil((Math.max(...ys) + 10) / 20) * 20;
    X.fig(sc, 290, `Driver total by ball speed against ${GOAL} yards`, (W, H) => {
      const A = X.axes(W, H, {l: 46, r: 16, t: 22, b: 30}, [90, 170], [yLo, yHi], {xl: 'Ball speed (mph)', yl: 'Total (yd)', xgrid: true, yf: (v) => r0(v)});
      let o = A.g;
      o += `<line x1="${A.sx(90)}" x2="${A.sx(170)}" y1="${A.sy(GOAL).toFixed(1)}" y2="${A.sy(GOAL).toFixed(1)}" class="ph-flagline"/><text x="${(A.sx(90) + 6).toFixed(0)}" y="${(A.sy(GOAL) - 6).toFixed(1)}" class="ph-flagtx">${GOAL}</text>`;
      const cur = C.filter((c) => isNum(c.cur));
      if (cur.length > 1) o += `<path d="${X.lp(cur.map((c) => [A.sx(c.bs), A.sy(c.cur)]))}" class="ph-proj ph-cur"/>`;
      o += `<path d="${X.lp(C.map((c) => [A.sx(c.bs), A.sy(c.total)]))}" class="ph-med"/>`;
      if (isNum(needBs) && needBs >= 90 && needBs <= 170) o += `<line x1="${A.sx(needBs).toFixed(1)}" x2="${A.sx(needBs).toFixed(1)}" y1="${A.sy(GOAL).toFixed(1)}" y2="${A.sy(yLo).toFixed(1)}" class="ph-flagline"/><text x="${(A.sx(needBs) - 6).toFixed(1)}" y="${(A.sy(yLo) - 8).toFixed(1)}" text-anchor="end" class="ph-flagtx">${r0(needBs)} mph</text>`;
      if (isNum(bsNow) && isNum(typical) && bsNow >= 90 && bsNow <= 170) o += X.dot(A.sx(bsNow), A.sy(typical), 'var(--color-fg)', `${g.name} now: ${r0(bsNow)} mph ball speed, a typical drive of ${r0(typical)} yards`, null, 7, 1);
      return o;
    });
    X.legend(sc, [['var(--series-1)', 'Good strike, best launch and spin', 'ln'], ['var(--color-fg-muted)', 'Today’s launch and spin', 'ln'], ['var(--color-fg)', `${g.name} now`, 'dt'], ['var(--ph-flag)', `${GOAL} yards`, 'ln']]);
    if (isNum(needBs) && isNum(bsNow)) {
      const lead = el('p', 'wb-sub');
      lead.textContent = `Ball speed ${r0(bsNow)} mph now; ${GOAL} needs about ${r0(needBs)} (${needBs > bsNow ? '+' + r0(needBs - bsNow) : 'reached'}).` +
        (isNum(csNow) && isNum(needCs) ? ` Club speed ${r0(csNow)} mph now; about ${r0(needCs)} needed with a ${d.smT.toFixed(2)} smash.` : '');
      sc.append(lead);
    }

    /* Where the 260 yards come from (b75): now, then strike, launch and spin, and speed. */
    const wf = X.card(grid, `Where the ${GOAL} yards come from`, 'From today’s typical drive, what each change adds at sea level.', 'lab-c5');
    const L = isNum(typical) && typeof WB.levers === 'function' ? remember(`lev|${d.levKey}|${typical.toFixed(1)}`, () => WB.levers(Math.max(0, GOAL - typical))) : null;
    if (!isNum(typical)) wf.append(el('p', 'wb-note', 'Needs drives with ball speed, launch and spin in the last two weeks.'));
    else if (typical >= GOAL) wf.append(el('p', 'wb-note', `${GOAL} is reached: the typical drive is ${r0(typical)} yards.`));
    else if (L) {
      const steps = [['Now', 0, typical, 'var(--color-fg-muted)'], ['Strike', typical, typical + L.strike, 'var(--series-1)'], ['Launch and spin', typical + L.strike, typical + L.strike + L.launch, 'var(--series-3)'], ['Speed', typical + L.strike + L.launch, GOAL, 'var(--series-2)'], [String(GOAL), 0, GOAL, 'var(--ph-flag)']];
      const lo = Math.max(0, Math.floor((typical - 30) / 10) * 10), hi = GOAL + 10;
      X.fig(wf, 290, `From ${r0(typical)} yards to ${GOAL}: strike +${r0(L.strike)}, launch and spin +${r0(L.launch)}, speed +${r0(L.speed)}`, (W, H) => {
        const m = {l: 40, r: 10, t: 22, b: 40}, bw = (W - m.l - m.r) / steps.length;
        const sy = (v) => H - m.b - (Math.max(lo, v) - lo) / (hi - lo) * (H - m.t - m.b);
        let o = '';
        [lo, Math.round((lo + hi) / 2 / 10) * 10, GOAL].forEach((v) => { o += `<line x1="${m.l}" x2="${W - m.r}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}" class="lab-grid"/><text x="${m.l - 6}" y="${(sy(v) + 4).toFixed(1)}" text-anchor="end" class="lab-tick">${v}</text>`; });
        steps.forEach(([name, a, b, colr], i) => {
          const x = m.l + i * bw + bw * 0.16, w = bw * 0.68, y1 = sy(Math.max(a, b)), y0 = sy(Math.min(a, b) || lo), add = i > 0 && i < steps.length - 1;
          const h = Math.max(2, y0 - y1);
          o += `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${colr}"${i === 0 ? ' fill-opacity=".55"' : ''}><title>${name}: ${add ? '+' + r0(b - a) + ' yards' : r0(b) + ' yards'}</title></rect>`;
          o += `<text x="${(x + w / 2).toFixed(1)}" y="${(y1 - 6).toFixed(1)}" text-anchor="middle" class="lab-tick ph-wf-v">${add ? '+' + r0(b - a) : r0(b)}</text>`;
          o += `<text x="${(x + w / 2).toFixed(1)}" y="${(H - m.b + 16).toFixed(1)}" text-anchor="middle" class="lab-tick">${name === 'Launch and spin' ? 'Launch' : name}</text>`;
          if (name === 'Launch and spin') o += `<text x="${(x + w / 2).toFixed(1)}" y="${(H - m.b + 30).toFixed(1)}" text-anchor="middle" class="lab-tick">and spin</text>`;
        });
        return o;
      });
      const tp = ok('trust'), spinPending = tp && tp.spin !== 'ok';
      wf.append(el('p', 'wb-sub', `Strike is hitting the middle of the face (a 1.48 smash) at today’s speed; launch and spin is the best window for that ball speed${spinPending ? ', a rough guess until the spin check passes' : ''}; speed is the rest.`));
    }

    /* Carry for the ball speed (b75): GSPro's typical carry against the model at GSPro's own conditions. */
    const cc = X.card(box, 'Carry for the ball speed', 'GSPro’s typical carry against the flight model at the same ball speed and the same course conditions as GSPro.');
    const rawCarry = median(col(N, 'rawCarry'));
    if (d.carry && isNum(bsNow)) {
      const k = d.carry, mNow = k.mNow, mBest = k.mBest;
      const rows = [
        ['GSPro, typical carry', isNum(rawCarry) ? r0(rawCarry) : '—', `${N.filter((s) => isNum(s.rawCarry)).length} drives`],
        ['Model, today’s launch and spin', r0(mNow), `${d.la.toFixed(1)}°, ${r0(d.sp).toLocaleString('en-US')} rpm`],
        ['Model, best launch and spin', r0(mBest), `${k.launch.toFixed(1)}°, ${r0(k.spin).toLocaleString('en-US')} rpm`],
      ];
      X.table(cc, ['At ' + r0(bsNow) + ' mph ball speed', 'Carry (yd)', 'With'], rows, [1]);
      const gain = mBest - mNow;
      cc.append(el('p', 'wb-sub', `${gain >= 1.5 ? `The best launch and spin would add about ${r0(gain)} yards of carry at today’s speed.` : 'Launch and spin are already close to the best for this ball speed.'}${isNum(rawCarry) && Math.abs(rawCarry - mNow) >= 6 ? ` GSPro’s carry is ${r0(Math.abs(rawCarry - mNow))} yards ${rawCarry > mNow ? 'longer' : 'shorter'} than the model’s at today’s launch and spin; Simulator check tracks that.` : ''}`));
    } else cc.append(el('p', 'wb-note', 'Needs drives with ball speed, launch and spin in the last two weeks.'));
  });

  /* Driver sessions (b75): each session in the date range with its drives; tap one to open its shots. */
  dash.draw('drvsess', (box) => {
    box.replaceChildren();
    const g = WB.golfer(), ims = ok('imports');
    if (!g) return;
    if (!ims) { box.append(el('p', 'wb-note', 'Loading…')); return; }
    const list = ims.filter((i) => i.shots && i.shots.length).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.imported_at || '').localeCompare(String(a.imported_at || '')));
    if (!list.length) { box.append(el('p', 'wb-note', 'No driver sessions in this date range.')); return; }
    const rows = list.slice(0, 20).map((i) => {
      const at = (c) => i.cols.indexOf(c), m = (c) => { const k = at(c); return k < 0 ? null : median(i.shots.map((r) => r[k])); };
      const bs = m('ball_speed'), cs = m('club_speed');
      const b = el('button', 'wb-crumb', day(i.date)); b.type = 'button'; b.title = 'Open this session’s shots';
      b.addEventListener('click', () => (typeof WB.openSession === 'function' ? WB.openSession(i.id) : null));
      const fx = (v, dg) => (isNum(v) ? (dg ? v.toFixed(dg) : r0(v).toLocaleString('en-US')) : '—');
      return [b, String(i.shots.length), fx(bs, 1), fx(isNum(bs) && isNum(cs) && cs > 0 ? bs / cs : null, 2), fx(m('carry')), fx(m('total')), fx(m('launch'), 1), fx(m('spin'))];
    });
    X.table(box, ['Date', 'Drives', 'Ball speed (mph)', 'Smash', 'Carry (yd)', 'Total (yd)', 'Launch (°)', 'Spin (rpm)'], rows, [1, 2, 3, 4, 5, 6, 7]);
    box.append(el('p', 'wb-sub', `Typical (middle) values per session, as hit in GSPro${list.length > 20 ? `; the latest 20 of ${list.length}` : ''}. Tap a date to open its shots.`));
  });
})();
