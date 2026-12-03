/* Equipment tests (b11): A/B sessions for loft, weight and shaft settings with the numbers side by side.
   A test names a club and two setups; each setup is a session and a range of its shots (shot numbers as GSPro
   numbered them), so A and B can be in one session or two. The table compares the typical values (medians) and the
   spread of carry and offline; a difference counts as clear when it is more than twice its own noise (the standard
   error of the difference of the two means), else it is within the shot-to-shot noise.
   Stored at golfers/{id}/tests/{id}: {schema, name, club, a: {label, sid, from, to}, b: {...}, at}. */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !window.LAB) return;
  const X = window.LAB, el = X.el;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const ok = (name) => { const d = dash.data(name); return d.status === 'ok' ? d.data : null; };
  const median = (a) => { const s = a.filter(isNum).sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
  const mean = (a) => { const v = a.filter(isNum); return v.length ? v.reduce((t, x) => t + x, 0) / v.length : null; };
  const sd = (a) => { const v = a.filter(isNum); if (v.length < 2) return null; const m = mean(v); return Math.sqrt(v.reduce((t, x) => t + (x - m) * (x - m), 0) / (v.length - 1)); };
  const DAYF = new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'});
  const day = (s) => { const d = /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(s + 'T12:00:00Z') : null; return d ? DAYF.format(d) : '—'; };
  /* What each row compares: label, field, decimals, unit, better ('up', 'down', 'spread' or null). */
  const ROWS = [['Club speed', 'club_speed', 1, 'mph', 'up'], ['Ball speed', 'ball_speed', 1, 'mph', 'up'], ['Smash', 'smash', 2, '', 'up'], ['Launch', 'launch', 1, '°', null],
    ['Spin', 'spin', 0, 'rpm', null], ['Carry', 'carry', 0, 'yd', 'up'], ['Total', 'total', 0, 'yd', 'up'], ['Offline', 'offline', 1, 'yd', null]];

  function setupShots(all, s) {
    if (!s || !s.sid) return [];
    return all.filter((x) => x.sid === s.sid && x.used && (!s.club || x.key === s.club) && (!isNum(s.from) || x.n >= s.from) && (!isNum(s.to) || x.n <= s.to))
      .map((x) => Object.assign({smash: isNum(x.ball_speed) && isNum(x.club_speed) && x.club_speed > 0 ? x.ball_speed / x.club_speed : null}, x));
  }

  function compare(box, t, all) {
    const A = setupShots(all, Object.assign({club: t.club}, t.a)), B = setupShots(all, Object.assign({club: t.club}, t.b));
    const card = el('div', 'wb-card ph-eq');
    const hd = el('div', 'lab-effh');
    hd.append(el('b', '', t.name || 'Equipment test'), el('span', 'lab-st', `${t.clubName || t.club} · ${day(t.date)}`));
    card.append(hd);
    if (A.length < 3 || B.length < 3) {
      card.append(el('p', 'wb-note', `Needs 3 or more counted shots in each setup (A has ${A.length}, B has ${B.length}). Check the sessions and shot numbers.`));
    } else {
      const notes = [];
      const rows = ROWS.map(([label, f, dg, unit, better]) => {
        const a = A.map((x) => x[f]), b = B.map((x) => x[f]), ma = median(a), mb = median(b);
        const fx = (v) => (isNum(v) ? (dg ? v.toFixed(dg) : Math.round(v).toLocaleString('en-US')) : '—');
        let diff = '—', verdict = '';
        if (isNum(ma) && isNum(mb)) {
          const d = mb - ma, se = Math.sqrt(Math.pow(sd(a) || 0, 2) / a.filter(isNum).length + Math.pow(sd(b) || 0, 2) / b.filter(isNum).length);
          const clear = se > 0 ? Math.abs(mean(b) - mean(a)) > 2 * se : Math.abs(d) > 0;
          diff = (d > 0 ? '+' : d < 0 ? '−' : '') + fx(Math.abs(d)) + (unit ? ' ' + unit : '');
          verdict = clear ? 'Clear' : 'Within the noise';
          const pri = ['Carry', 'Total', 'Ball speed', 'Spin', 'Launch', 'Smash', 'Offline', 'Club speed'].indexOf(label);
          if (clear && better) notes.push([pri, `${label} ${d > 0 ? 'up' : 'down'} ${fx(Math.abs(d))}${unit ? ' ' + unit : ''} with B`]);
          else if (clear && !better) notes.push([pri, `${label} ${d > 0 ? 'higher' : 'lower'} by ${fx(Math.abs(d))}${unit ? ' ' + unit : ''} with B`]);
        }
        return [label + (unit ? ` (${unit})` : ''), fx(ma), fx(mb), diff, verdict];
      });
      const sp = (arr, f) => sd(arr.map((x) => x[f]));
      [['Carry spread', 'carry'], ['Offline spread', 'offline']].forEach(([label, f]) => {
        const a = sp(A, f), b = sp(B, f);
        rows.push([label + ' (yd, ±1 SD)', isNum(a) ? a.toFixed(1) : '—', isNum(b) ? b.toFixed(1) : '—', isNum(a) && isNum(b) ? (b - a > 0 ? '+' : b - a < 0 ? '−' : '') + Math.abs(b - a).toFixed(1) : '—', isNum(a) && isNum(b) ? (b < a * 0.8 ? 'B tighter' : b > a * 1.25 ? 'B wider' : 'Similar') : '']);
      });
      rows.unshift(['Shots', String(A.length), String(B.length), '', '']);
      notes.sort((x, y) => x[0] - y[0]);
      card.append(el('p', 'ph-sec-find', notes.length ? notes.slice(0, 3).map((x) => x[1]).join('; ') + '.' : 'No clear difference between A and B: every change is within the shot-to-shot noise.'));
      X.table(card, ['', 'A: ' + (t.a.label || 'Setup A'), 'B: ' + (t.b.label || 'Setup B'), 'B − A', ''], rows, [1, 2, 3]);
      card.append(el('p', 'wb-sub', `Typical (middle) values of the counted shots. A: ${day(t.a.date)} shots ${t.a.from || 1}–${t.a.to || A[A.length - 1].n}. B: ${day(t.b.date)} shots ${t.b.from || 1}–${t.b.to || B[B.length - 1].n}. Clear means bigger than twice the noise of the two averages.`));
    }
    const g = WB.golfer();
    if (g && typeof window.confirmButton === 'function') { const a = el('div', 'wb-actions wb-write'); a.append(window.confirmButton('Remove', 'Confirm remove', () => WB.remove(`golfers/${g.id}/tests/${t.id}`))); card.append(a); }
    box.append(card);
  }

  let formSig = '';
  dash.draw('eqtest', (box) => {
    const g = WB.golfer(), all = ok('labshots'), ims = ok('imports');
    if (!g) { box.replaceChildren(); formSig = ''; return; }
    if (!all || !ims) { box.replaceChildren(el('p', 'wb-note', 'Loading…')); formSig = ''; return; }
    const tests = (typeof WB.testsFor === 'function' ? WB.testsFor(g.id) || [] : []).slice().sort((a, b) => String(b.data.at || '').localeCompare(String(a.data.at || '')));
    const sig = [g.id, all.length, ims.length, JSON.stringify(tests.map((t) => [t.id, t.data.at]))].join('|');
    if (formSig === sig && box.children.length) return;
    formSig = sig;
    box.replaceChildren();
    box.append(el('p', 'wb-sub', 'Hit one setup, then the other (in one session or two), and compare them here: loft, weight, shaft or ball. Pick the club, then each setup’s session and its shot numbers.'));
    tests.forEach((t) => compare(box, Object.assign({id: t.id}, t.data), all));
    /* New test. */
    const clubs = new Map();
    all.forEach((s) => { if (s.used && !clubs.has(s.key)) clubs.set(s.key, s.name); });
    if (!clubs.size) { box.append(el('p', 'wb-note', 'No shots in this date range yet.')); return; }
    const f = el('form', 'wb-card ph-eqform wb-write');
    f.append(el('h3', '', 'New equipment test'));
    const field = (label, input) => { const l = el('label', 'ph-eqf'); l.append(el('span', 'ph-wplan-n', label), input); return l; };
    const name = el('input'); name.name = 'name'; name.maxLength = 60; name.placeholder = 'Driver 10.5° against 9°';
    const club = el('select'); club.name = 'club';
    [...clubs.entries()].sort((a, b) => (a[0] === 'dr' ? -1 : b[0] === 'dr' ? 1 : 0)).forEach(([k, n]) => { const o = el('option', '', n); o.value = k; club.append(o); });
    f.append(field('Test', name), field('Club', club));
    /* Shots per session and club, counted in one pass (b52): the pickers used to scan every shot once per session. */
    const cnt = new Map();
    all.forEach((s) => { if (!s.used) return; let m = cnt.get(s.sid); if (!m) { m = {}; cnt.set(s.sid, m); } m[s.key] = (m[s.key] || 0) + 1; });
    const nOf = (sid, key) => (cnt.get(sid) || {})[key] || 0;
    const sessFor = (key) => ims.filter((i) => nOf(i.id, key) > 0).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const side = (tag) => {
      const box2 = el('fieldset', 'ph-eqside');
      box2.append(el('legend', '', `Setup ${tag}`));
      const lab = el('input'); lab.name = 'label' + tag; lab.maxLength = 40; lab.placeholder = tag === 'A' ? '10.5°, stock shaft' : '9°, stock shaft';
      const ses = el('select'); ses.name = 'sid' + tag;
      const from = el('input'); from.name = 'from' + tag; from.type = 'number'; from.min = '1'; from.step = '1'; from.placeholder = 'first';
      const to = el('input'); to.name = 'to' + tag; to.type = 'number'; to.min = '1'; to.step = '1'; to.placeholder = 'last';
      box2.append(field('Setup', lab), field('Session', ses));
      const rng = el('div', 'ph-eqrange'); rng.append(field('From shot', from), field('To shot', to)); box2.append(rng);
      return {box2, ses};
    };
    const A = side('A'), B = side('B');
    const fill = () => {
      const list = sessFor(club.value);
      [A.ses, B.ses].forEach((sel, i) => {
        sel.replaceChildren();
        list.forEach((s) => { const o = el('option', '', `${day(s.date)} · ${nOf(s.id, club.value)} shots`); o.value = s.id; sel.append(o); });
        sel.value = i === 0 && list[1] ? list[1].id : list[0] ? list[0].id : '';
      });
    };
    club.addEventListener('change', fill);
    fill();
    const sides = el('div', 'ph-eqsides'); sides.append(A.box2, B.box2); f.append(sides);
    const msg = el('span', 'wb-msg'); msg.hidden = true;
    const say = (t, c) => { msg.textContent = t; msg.className = 'wb-msg ' + c; msg.hidden = false; };
    const go = el('button', 'wb-btn wb-btn-main', 'Compare and save'); go.type = 'submit';
    const acts = el('div', 'wb-actions'); acts.append(go, msg); f.append(acts);
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const E = f.elements, num = (v) => { if (String(v).trim() === '') return null; const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= 2000 ? n : NaN; };
      const mk = (tag) => {
        const sid = E['sid' + tag].value, s = ims.find((i) => i.id === sid);
        return {label: E['label' + tag].value.trim().slice(0, 40) || 'Setup ' + tag, sid, date: s ? s.date : null, from: num(E['from' + tag].value), to: num(E['to' + tag].value)};
      };
      const a = mk('A'), b = mk('B');
      if (!a.sid || !b.sid) { say('Pick a session for each setup.', 'wb-badc'); return; }
      if ([a.from, a.to, b.from, b.to].some((v) => Number.isNaN(v)) || (isNum(a.from) && isNum(a.to) && a.from > a.to) || (isNum(b.from) && isNum(b.to) && b.from > b.to)) { say('Shot numbers: whole numbers, and the first not after the last.', 'wb-badc'); return; }
      if (a.sid === b.sid && !(isNum(a.from) && isNum(a.to) && isNum(b.from) && isNum(b.to))) { say('In one session, give each setup its own shot numbers.', 'wb-badc'); return; }
      const body = {schema: 1, name: E.name.value.trim().slice(0, 60) || `${clubs.get(club.value)}: ${a.label} against ${b.label}`, club: club.value, clubName: clubs.get(club.value), date: b.date || a.date, a, b, at: new Date().toISOString()};
      go.disabled = true;
      try { await WB.save(`golfers/${g.id}/tests/${WB.newId('t')}`, body); say('Saved.', 'wb-good'); formSig = ''; }
      catch (e) { say(WB.noDb ? 'Saving is off in this view.' : 'That wasn’t saved.', 'wb-badc'); }
      go.disabled = false;
    });
    box.append(f);
  });
})();
