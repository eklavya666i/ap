/* Your data: where the data comes from and what happened to it (b77; design package FR-01, Data hub cards 4 and 5).
   Pipeline figures for the golfer in the date range: files stored, shots stored, shots flagged as misreads, sessions
   restated from altitude, shots with a tag. The sources table lists each way data comes in, whether it is in use,
   ready, or waiting (and on what). */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !window.LAB) return;
  const X = window.LAB, el = X.el;
  const ok = (name) => { const d = dash.data(name); return d.status === 'ok' ? d.data : null; };
  const n0 = (v) => Number(v || 0).toLocaleString('en-US');
  const day = (s) => { const d = /^\d{4}-\d{2}-\d{2}/.test(s || '') ? new Date(String(s).slice(0, 10) + 'T12:00:00Z') : null; return d ? d.toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'}) : ''; };

  dash.draw('datasrc', (box) => {
    box.replaceChildren();
    const g = WB.golfer(), ims = ok('imports'), all = ok('imports_all'), shots = ok('labshots') || [];
    if (!g) return;
    if (!ims || !all) { box.append(el('p', 'wb-note', 'Loading…')); return; }
    const cd = WB.conditions();
    const stored = ims.reduce((t, i) => t + (i.n_all || (i.arows ? i.arows.length : 0)), 0);
    const flagged = shots.filter((s) => !s.used).length;
    const alt = ims.filter((i) => { const c = i._doc && i._doc.conditions ? WB.cleanConditions(i._doc.conditions, cd) : cd; return c.altitude_ft > 500; }).length;
    const tagged = shots.filter((s) => s.swing || s.drill || s.zone || s.tee || s.intent).length;
    /* Pipeline figures. */
    const figs = el('div', 'ph-figs ph-pipe');
    const fig = (label, v, note) => { const c = el('div', 'ph-fig'); c.append(el('div', 'ph-fl', label), el('div', 'ph-fv', v), el('div', 'ph-fd', note)); figs.append(c); };
    fig('Files', n0(ims.length), `${n0(all.length)} in all, any date`);
    fig('Shots stored', n0(stored), 'every club, as GSPro exported them');
    fig('Flagged', n0(flagged), 'misreads kept out of the stats');
    fig('From altitude', n0(alt), 'sessions counted at sea level for 260');
    fig('Tagged', n0(tagged), 'shots with a swing, drill or target tag');
    box.append(figs);
    box.append(el('p', 'wb-sub', `${g.name}, in this date range. Nothing is deleted: flagged shots and tags sit on top of the stored shots and can be undone.`));
    /* Sources: in use, ready, or waiting. */
    const rounds = (typeof WB.roundsFor === 'function' && WB.roundsFor(g.id)) || [], lessons = (typeof WB.lessonsFor === 'function' && WB.lessonsFor(g.id)) || [];
    const watch = all.filter((i) => i._doc && i._doc.via === 'watch'), hand = all.length - watch.length;
    const lastOf = (a) => a.reduce((m, i) => (String(i.date || '') > m ? String(i.date || '') : m), '');
    const phone = rounds.filter((r) => r.data && r.data.from === 'phone').length, photos = rounds.filter((r) => r.data && r.data.card && r.data.card.asset).length;
    const S = [
      ['GSPro range sessions (Export CSV)', hand ? 'In use' : 'Ready', hand ? `${n0(hand)} file${hand === 1 ? '' : 's'} dropped on the import station; latest ${day(lastOf(all))}` : 'Drop a GSPro CSV on the import station'],
      ['Auto-import from the GSPro PC', watch.length ? 'In use' : 'Ready', watch.length ? `${n0(watch.length)} file${watch.length === 1 ? '' : 's'}; latest ${day(lastOf(watch))}` : 'On the GSPro PC, open Pin High and turn on Watch the GSPro export folder'],
      ['Golf notes from the phone', phone ? 'In use' : 'Ready', phone ? `${n0(phone)} round${phone === 1 ? '' : 's'} imported from the phone` : 'Waits on the first notes file from the phone'],
      ['Scorecard photos', photos ? 'In use' : 'Ready', photos ? `${n0(photos)} round${photos === 1 ? '' : 's'} with a photo, read by Claude` : 'Add a photo to a round in the Round journal'],
      ['Coaching transcripts', lessons.length ? 'In use' : 'Ready', lessons.length ? `${n0(lessons.length)} lesson${lessons.length === 1 ? '' : 's'}` : 'Add lessons and transcripts in Coaching'],
      ['GSPro round shots (PlayerShots)', 'Waiting', 'Waits on a sample export from this GSPro build'],
      ['GSPro practice games and putting', 'Waiting', 'Waits on a sample export of each game'],
      ['Live capture after each shot', 'Waiting', 'Waits on the capture agent on the GSPro PC'],
    ];
    const rows = S.map(([name, st, note]) => { const b = el('span', 'ph-src ph-src-' + st.toLowerCase().replace(/\s+/g, ''), st); return [name, b, note]; });
    X.table(box, ['Source', 'Status', 'What it holds'], rows, []);
  });
})();
