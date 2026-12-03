// End-to-end test of the workbench page in jsdom with an in-memory stand-in for Claude's database.
// Run: npm install && npm test   (from this folder)
'use strict';
const {JSDOM} = require('jsdom');
const fs = require('fs');
const path = require('path');

const APP = path.join(__dirname, '..', 'app');
let html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
function d3File() {
  for (const dir of require.resolve.paths('d3') || []) { const f = path.join(dir, 'd3', 'dist', 'd3.min.js'); if (fs.existsSync(f)) return f; }
  throw new Error('d3 not found: run npm install in tests/ first');
}
html = html.replace(/<script src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/d3\/[^"]+"><\/script>/, () => '<script>' + fs.readFileSync(d3File(), 'utf8') + '</script>');
for (const f of ['model.js', 'runtime.js', 'app.js', 'import.js', 'watch.js', 'rounds.js', 'shots.js', 'command.js', 'goals.js', 'trust.js', 'calib.js', 'clubs.js', 'compare.js', 'lab.js', 'flight.js', 'swing.js', 'partials.js', 'progress.js', 'bagx.js', 'driver260.js', 'calibx.js', 'swingtag.js', 'datasrc.js', 'weekplan.js', 'eqtest.js', 'drills.js', 'patterns.js', 'heads.js', 'hero.js', 'runner.js', 'coach.js', 'coaching.js', 'insights.js', 'audit.js', 'ask.js', 'askfree.js', 'shell.js']) html = html.replace(`<script src="${f}"></script>`, () => '<script>' + fs.readFileSync(path.join(APP, f), 'utf8') + '</script>');
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>' + fs.readFileSync(path.join(APP, 'style.css'), 'utf8') + '</style>');

// In-memory database with live listeners, shaped like the artifact db capability.
function makeDb(seed) {
  const docs = new Map(Object.entries(seed));
  const listeners = [];
  const snap = (p) => { const v = docs.get(p); return {id: p.split('/').pop(), exists: v !== undefined, data: () => (v === undefined ? undefined : JSON.parse(JSON.stringify(v))), metadata: {fromCache: false, hasPendingWrites: false}}; };
  const fire = () => setTimeout(() => listeners.forEach((l) => l()), 5);
  const inColl = (c, p) => p.startsWith(c + '/') && p.split('/').length === c.split('/').length + 1;
  const ref = (p) => ({
    id: p.split('/').pop(), path: p, get: async () => snap(p),
    set: async (d) => { if (JSON.stringify(d).length > 262144) throw {code: 'invalid_argument'}; docs.set(p, JSON.parse(JSON.stringify(d))); fire(); },
    update: async (d) => { if (!docs.has(p)) throw {code: 'invalid_argument'}; docs.set(p, Object.assign(docs.get(p), JSON.parse(JSON.stringify(d)))); fire(); },
    delete: async () => { docs.delete(p); fire(); },
    onSnapshot: (next) => { const l = () => next(snap(p)); listeners.push(l); setTimeout(l, 1); return () => {}; },
  });
  return {docs, db: {doc: ref, collection: (c) => ({path: c, doc: (id) => ref(c + '/' + id), onSnapshot: (next) => {
    const l = () => { const ds = [...docs.keys()].filter((p) => inColl(c, p)).sort().map(snap); next({docs: ds, size: ds.length, empty: !ds.length, docChanges: () => [], metadata: {fromCache: false}}); };
    listeners.push(l); setTimeout(l, 1); return () => {};
  }})}};
}

// Synthetic GSPro range exports (documented column names), seeded so runs repeat exactly.
let s0 = 7;
const R = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
const N = () => { let u = 0; for (let i = 0; i < 6; i++) u += R(); return u - 3; };
const HDR = 'Shot,Club,Carry,TotalDistance,BallSpeed,ClubSpeed,BackSpin,SideSpin,HLA,VLA,Offline,PeakHeight,Path,AoA,FaceToTarget,FaceToPath';
function rows(n, cs, first, club = 'DR') {
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = cs + N(), b = c * (1.44 + N() * 0.01);
    out.push([first + i, club, (b * 1.58 + N() * 5).toFixed(1), (b * 1.76 + N() * 6).toFixed(1), b.toFixed(1), c.toFixed(1), (2500 + N() * 150).toFixed(0), (N() * 200).toFixed(0), (N() * 2).toFixed(1), (12.5 + N()).toFixed(1), (N() * 9).toFixed(1), '28', N().toFixed(1), (1.5 + N() * 0.6).toFixed(1), N().toFixed(1), N().toFixed(1)].join(','));
  }
  return out;
}
const FILES = {
  'fast_2026-11-10.csv': [HDR, ...rows(15, 97.2, 1), ...rows(6, 84, 16, 'I7')].join('\n'),
  'slow 11-12-2026.csv': [HDR, ...rows(14, 86.0, 1)].join('\n'),
  'both_2026-11-18.csv': [HDR, ...rows(10, 97.0, 1), ...rows(10, 86.3, 11)].join('\n'),
  'history.csv': ['Date,' + HDR, ...rows(8, 96.5, 1).map((r) => '2026-09-01,' + r), ...rows(8, 96.8, 9).map((r) => '2026-09-08,' + r), ...rows(8, 97.4, 17).map((r) => '2026-10-27,' + r)].join('\n'),
  'slow_2026-11-25.csv': [HDR, ...rows(12, 85.6, 1)].join('\n'),
};
if (process.argv.includes('--write-samples')) {
  Object.entries(FILES).forEach(([n, t]) => fs.writeFileSync(path.join(__dirname, 'sample-data', n), t + '\n'));
  console.log('Wrote sample files to tests/sample-data');
  process.exit(0);
}

const M = makeDb({
  'config/golfers': {list: [{id: 'a', name: 'Golfer A', start: '2026-10-26'}, {id: 'b', name: 'Golfer B', start: '2026-10-26'}]},
  'golfers/a/weeks/w05': {week: 5, club_speed: 97.0, ball_speed: 130.2, smash_device: 1.44},
});
const errors = [];
const dom = new JSDOM(html, {
  runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) {
    w.SVGElement.prototype.getComputedTextLength = function () { return (this.textContent || '').length * 6.5; };
    w.HTMLElement.prototype.scrollIntoView = function () {};
    if (!w.TextDecoder) w.TextDecoder = require('util').TextDecoder;
    w.addEventListener('error', (e) => errors.push(e.message));
    w.console.error = (...a) => errors.push(a.map(String).join(' '));
    w.claude = {use: async (n) => (n === 'db' ? M.db : n === 'user' ? {isOwner: async () => true} : n === 'desktop' ? {install: {state: async () => 'unavailable'}} : null)};
  },
});
const w = dom.window, doc = w.document;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const file = (name, text) => ({name, size: text.length, lastModified: Date.parse('2026-11-26T18:00:00'), text: () => Promise.resolve(text)});
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed++; };

(async () => {
  await sleep(300);
  check(w.WB.mode() === 'analysis' && doc.getElementById('import').hidden, 'opens in Analysis outside the desktop app');
  w.WB.setMode('ingest');
  await sleep(50);
  check(!doc.getElementById('import').hidden && doc.getElementById('dashboard').hidden, 'Import view shows the import station only');
  w.WB.setMode('analysis');
  w.WB.setView('bag');
  await sleep(50);
  check(doc.getElementById('dashboard').hidden && !doc.getElementById('bag').hidden && doc.querySelector('[data-goto="bag"]').getAttribute('aria-current') === 'page', 'views show one part of the analysis at a time');
  w.WB.setView('all');
  w.WB.setMode('ingest');
  await sleep(50);

  const P = w.WB.csv;
  const range = P.parse([HDR, ...rows(3, 97, 1)].join('\n'));
  check(range.mapped.length === 16, 'reads all 16 documented GSPro range columns');

  P.start('auto', null, Object.entries(FILES).map(([n, t]) => file(n, t)));
  await sleep(200);
  const S = P.state.sessions;
  const by = (label) => S.find((s) => s.label.startsWith(label));
  check(S.length === 7, 'splits 5 files into 7 sessions by date');
  check(by('fast_').guess === 'a' && by('slow 11').guess === 'b' && by('slow_').guess === 'b', 'sorts sessions to the faster and slower golfer');
  check(by('both_').guess === 'split' && by('both_').parts.a.length === 10 && by('both_').parts.b.length === 10, 'splits a shared session shot by shot');
  const hist = S.filter((s) => s.file === 'history.csv').map((s) => s.date + ':' + w.WB.programWeek('a', s.date)).join(' ');
  check(hist === '2026-09-01:-7 2026-09-08:-6 2026-10-27:1', 'numbers weeks from week 1, older history at 0 or below');

  await P.save();
  await sleep(200);
  const saved = [...M.docs.keys()].filter((k) => k.includes('/sessions/'));
  check(saved.filter((k) => k.startsWith('golfers/a/')).length === 5 && saved.filter((k) => k.startsWith('golfers/b/')).length === 3, 'saves 5 sessions for A and 3 for B');

  const sessDocs = saved.map((k) => M.docs.get(k));
  check(sessDocs.every((d) => d.has_raw === true && d.schema === 2), 'every new session keeps its original CSV lines');
  check([...M.docs.keys()].filter((k) => k.includes('/raw/')).length === 8, 'one original-file record per session');

  P.start('auto', null, [file('fast_2026-11-10.csv', FILES['fast_2026-11-10.csv'])]);
  await sleep(150);
  check(P.state.sessions[0].dup && doc.getElementById('csvsave').disabled, 'skips a session that is already saved');
  doc.getElementById('csvcancel').click();
  await sleep(30);

  // Pick the GSPro export folder: only its CSV files are read, newest first, and saved sessions are skipped.
  const ff = (n, t, when) => Object.assign(file(n, t), {lastModified: Date.parse(when)});
  const picked = [ff('fast_2026-11-10.csv', FILES['fast_2026-11-10.csv'], '2026-11-10T18:00:00'), ff('slow_2026-11-25.csv', FILES['slow_2026-11-25.csv'], '2026-11-25T18:00:00'),
    ff('GSPro.lnk', 'x', '2026-11-26T18:00:00'), ff('.DS_Store', 'x', '2026-11-26T18:00:00'), ff('notes.txt', 'x', '2026-11-26T18:00:00')];
  check(P.folderFiles(picked).csv.map((f) => f.name).join(',') === 'slow_2026-11-25.csv,fast_2026-11-10.csv' && P.folderFiles(picked).other === 3, 'keeps only the folder’s CSV files, newest first');
  P.startFolder(picked, 'GSPro exports');
  await sleep(150);
  const fl = doc.querySelector('[data-draw="folderlast"]');
  check(P.state.files.length === 2 && P.state.sessions.length >= 2 && P.state.sessions.every((x) => x.dup) && doc.getElementById('csvsave').disabled && /^Last picked: GSPro exports, .*2 CSV files\.$/.test(fl.textContent), 'picks the export folder and skips sessions already saved');
  doc.getElementById('csvcancel').click();
  await sleep(30);
  P.startFolder([ff('notes.txt', 'x', '2026-11-26T18:00:00')], 'Downloads');
  await sleep(60);
  check(/No GSPro CSV files in Downloads/.test(fl.textContent) && fl.classList.contains('wb-badc') && !P.state.files.length, 'says so when the folder has no GSPro CSV files');

  // A session saved before originals were kept: same file dropped again attaches the original, adds no session.
  const fastPath = saved.find((k) => M.docs.get(k).file === 'fast_2026-11-10.csv');
  const legacy = Object.assign({}, M.docs.get(fastPath));
  delete legacy.has_raw; delete legacy.schema;
  await M.db.doc(fastPath).set(legacy);
  await M.db.doc(fastPath.replace('/sessions/', '/raw/')).delete();
  await sleep(80);
  const nBefore = [...M.docs.keys()].filter((k) => k.includes('/sessions/')).length;
  P.start('auto', null, [file('fast_2026-11-10.csv', FILES['fast_2026-11-10.csv'])]);
  await sleep(150);
  check(P.plan().length === 1 && P.plan()[0].kind === 'attach', 'offers to attach the original to the older session');
  await P.save();
  await sleep(150);
  check(M.docs.get(fastPath).has_raw === true && M.docs.has(fastPath.replace('/sessions/', '/raw/')) && [...M.docs.keys()].filter((k) => k.includes('/sessions/')).length === nBefore, 'attaches the original without a duplicate session');

  // Older sessions took the file's saved date; a re-drop now reads it from the file name. Same shots, other date: still recognized.
  const slowPath = saved.find((k) => M.docs.get(k).file === 'slow_2026-11-25.csv');
  const legacy2 = Object.assign({}, M.docs.get(slowPath));
  delete legacy2.has_raw; delete legacy2.schema;
  await M.db.doc(slowPath).set(legacy2);
  await M.db.doc(slowPath.replace('/sessions/', '/raw/')).delete();
  await sleep(80);
  P.start('auto', null, [file('slow_2026-11-26.csv', FILES['slow_2026-11-25.csv'])]);
  await sleep(150);
  check(P.state.sessions[0].date === '2026-11-26' && P.plan().length === 1 && P.plan()[0].kind === 'attach', 'recognizes a session saved under another date');
  await P.save();
  await sleep(150);
  check(M.docs.get(slowPath).has_raw === true && [...M.docs.keys()].filter((k) => k.includes('/sessions/')).length === nBefore, 'attaches its original without a duplicate');
  P.start('auto', null, [file('both_2026-11-19.csv', FILES['both_2026-11-18.csv'])]);
  await sleep(150);
  check(P.state.sessions.length > 0 && P.state.sessions.every((s) => s.dup) && P.plan().length === 0, 'recognizes a split session saved under another date');
  doc.getElementById('csvcancel').click();
  await sleep(30);

  // Backup, lose some data, restore: only the missing items come back.
  const backup = JSON.stringify(w.WB.backup());
  const lost = saved.slice(0, 2);
  for (const k of lost) await M.db.doc(k).delete();
  await sleep(80);
  doc.getElementById('restore-text').value = backup;
  doc.getElementById('restore-go').click();
  await sleep(600);
  check(lost.every((k) => M.docs.has(k)) && [...M.docs.keys()].filter((k) => k.includes('/sessions/')).length === nBefore, 'restore brings back exactly the missing sessions');


  P.start('card', 'a', [file('wrong_2026-11-26.csv', [HDR, ...rows(12, 86.2, 1)].join('\n'))]);
  await sleep(150);
  check(/looks like Golfer B/.test(P.state.sessions[0].flag), 'flags a slow session dropped on the faster golfer');
  doc.getElementById('csvcancel').click();

  w.WB.setMode('analysis');
  w.WB.setGolfer('a');
  await sleep(150);
  check(doc.querySelectorAll('[data-draw=trendchart] svg').length === 6, 'draws the six trend charts');
  check(doc.querySelectorAll('#disp-chart circle').length > 0, 'draws where drives land');
  const weeksA = [...doc.querySelectorAll('#log-table tbody tr')].map((tr) => tr.cells[0].textContent).join(',');
  check(weeksA === '5,4,3,1,−6,−7', 'lists A’s weeks newest first');
  const winA = w.dash.data('windows').data;
  w.WB.setGolfer('b');
  await sleep(100);
  const winB = w.dash.data('windows').data;
  check(winB.launch[0] > winA.launch[0], 'the slower golfer gets a higher launch window');
  // GSPro conditions: the SLC preset is assumed until set; carry is restated at sea level; saving changes it.
  const alt = () => doc.querySelector('[data-draw="alttext"]').textContent;
  check(alt().includes('4,450 ft') && alt().includes('at sea level'), 'shows GSPro altitude and carry at sea level');
  const cf = doc.getElementById('cond-form');
  doc.getElementById('cond-box').open = true; doc.getElementById('cond-box').dispatchEvent(new w.Event('toggle'));
  cf.elements.altitude_ft.value = '5000'; cf.requestSubmit();
  await sleep(200);
  check(M.docs.get('config/conditions').altitude_ft === 5000 && alt().includes('5,000 ft') && !alt().includes('preset'), 'saves GSPro conditions');
  check(saved.some((k) => M.docs.has(k) && M.docs.get(k).conditions && M.docs.get(k).conditions.altitude_ft === 4450), 'new sessions record their conditions');

  cf.elements.green_firmness.value = '4'; cf.elements.setting.value = 'outdoor'; cf.elements.ball.value = 'Tour ball'; cf.requestSubmit();
  await sleep(200);
  const cd = M.docs.get('config/conditions');
  check(cd.green_firmness === 4 && cd.setting === 'outdoor' && cd.ball === 'Tour ball' && cd.elevation_mode === 'global', 'saves the rest of the conditions profile');
  w.WB.setMode('ingest');
  await sleep(150);
  const ce = doc.querySelector('[data-draw="histrows"] details.wb-cond-edit');
  ce.open = true;
  ce.querySelector('input[type="number"]').value = '0';
  [...ce.querySelectorAll('button')].find((b) => b.textContent === 'Save conditions').click();
  await sleep(200);
  check(saved.some((k) => M.docs.has(k) && M.docs.get(k).conditions && M.docs.get(k).conditions.altitude_ft === 0 && M.docs.get(k).conditions.ball !== undefined), 'edits one session’s conditions after import');

  // Filter row: a date range and a sea-level view scope the analysis; Imported files still lists everything.
  w.WB.setMode('analysis');
  await sleep(150);
  const trendRows = () => w.dash.data('trend').data;
  const allN = trendRows().length, carrySum = () => trendRows().reduce((t, r) => t + (r.carry || 0), 0), hitSum = carrySum();
  const rangeSel = doc.querySelector('select[data-param="range"]'), cvSel = doc.querySelector('select[data-param="cview"]');
  rangeSel.value = '2'; rangeSel.dispatchEvent(new w.Event('change'));
  await sleep(150);
  check(allN > 2 && trendRows().length <= 2 && w.dash.data('sessionrows').data.length >= allN, 'date range scopes the analysis, not Imported files');
  cvSel.value = 'sea'; cvSel.dispatchEvent(new w.Event('change'));
  await sleep(150);
  rangeSel.value = 'all'; rangeSel.dispatchEvent(new w.Event('change'));
  await sleep(150);
  check(carrySum() < hitSum, 'sea-level view restates carry');
  rangeSel.value = 'all'; rangeSel.dispatchEvent(new w.Event('change')); cvSel.value = 'hit'; cvSel.dispatchEvent(new w.Event('change'));
  await sleep(150);

  // Command center: what's happening, how it's moving, what needs to happen, the week's fairway.
  const cmd = doc.querySelector('[data-draw="cmd"]').textContent;
  check(cmd.includes('What’s happening') && cmd.includes('How it’s moving') && cmd.includes('What needs to happen') && /\d+ of \d+ drives in week .* finish inside a 30-yard fairway/.test(cmd) && doc.querySelector('[data-draw="recent"]').textContent.includes('Last import') && doc.querySelector('[data-draw="signals"]').textContent.includes('Auto-import'), 'command center shows the week, the trend, the plan, the fairway, signals and recent sessions');

  // Goal tracker: 260 median restated total and long-and-straight share, with the speed 260 needs.
  const gl = doc.querySelector('[data-draw="goals"]').textContent;
  check(/: 260 yards\d+ yd/.test(gl) && gl.includes('Long and straight') && /\d+ of \d+ drives in the last 2 weeks/.test(gl) && /260 needs about \d+\.\d mph/.test(gl), 'goal tracker shows 260, long-and-straight and the speed needed');
  // Progress and forecast (b74): the goals' first two weeks against the last two, the weekly total, small multiples,
  // what changed and milestones, the longest drive opening its shot.
  const goalT = doc.querySelector('[data-draw="goals"] table.ph-goalt'), pgT = doc.querySelector('[data-draw="pgtrend"]'), pgS = doc.querySelector('[data-draw="pgsmall"]'), pgC = doc.querySelector('[data-draw="pgchange"]'), pgM = doc.querySelector('[data-draw="pgmiles"]');
  check(goalT && ['Driver total (median)', 'In the corridor', 'Smash', 'Club speed', '½ sand wedge spread', 'Rushed-tempo holes per tournament round', 'Long and straight'].every((t) => goalT.textContent.includes(t)) && /Target/.test(goalT.textContent) && /Change/.test(goalT.textContent),
    'the goal tracker sets the first two weeks against the last two for each goal');
  check(pgT && (pgT.querySelector('svg') || /Two weeks with 5 or more drives/.test(pgT.textContent)) && pgS && pgS.querySelectorAll('.ph-sm').length === 3 && pgM && ['Longest drive', 'Best corridor week', 'First 245+ week', 'Best smash week'].every((t) => pgM.textContent.includes(t)),
    'Progress shows the weekly driver total, three small multiples and the milestones');
  check(pgC && (pgC.querySelectorAll('.lab-dumb').length >= 5 || /Four weeks are needed/.test(pgC.textContent)), 'What changed sets the first two weeks against the last two as dumbbells, or says four weeks are needed');
  const pgOpen = pgM && [...pgM.querySelectorAll('button')].find((b) => b.textContent === 'Open the shot'), pgOS = w.WB.openShot;
  let pgOpened = null;
  w.WB.openShot = (sid, k) => { pgOpened = [sid, k]; };
  if (pgOpen) pgOpen.click();
  w.WB.openShot = pgOS;
  check(pgOpened && typeof pgOpened[0] === 'string' && Number.isInteger(pgOpened[1]), 'the longest drive opens its shot in the inspector');

  // Data trust: a chip says what the monitor data can be trusted for.
  const trust = doc.querySelector('[data-draw="trust"]').textContent;
  check(/Ball data: (good|patchy)/.test(trust) && /Spin: (good|check|missing)/.test(trust) && /Club data: (measured|partly measured|not measured)/.test(trust), 'data trust chip shows ball, spin and club data');

  // Calibration lab: the spin check lists clubs with median spin, a band and the carry it shifts.
  const sc = doc.querySelector('[data-draw="spincheck"]');
  check(sc.querySelector('table') && sc.querySelector('tbody tr') && /rpm/.test(sc.textContent) && sc.textContent.includes('The check, step by step'), 'spin check lists clubs against a typical band');

  // The flight model is fitted to GSPro's carry, and the what-ifs use the fitted model.
  const mf = doc.querySelector('[data-draw="modelfit"]').textContent;
  check(/Fitted on \d+ of .* drives/.test(mf) && w.WB.fitShot(130, 13, 2400, {alt: 0, temp: 75, turf: 'normal'}).fitted === true, 'fits the flight model to GSPro carry');

  // Club by club: each club against windows from the LPGA Tour averages at the golfer's speed, and the Club filter.
  w.WB.setGolfer('a');
  await sleep(150);
  const ct = doc.querySelector('[data-draw="clubtargets"]');
  const i7row = [...ct.querySelectorAll('tr')].find((tr) => tr.textContent.startsWith('7 iron'));
  check(i7row && i7row.textContent.includes('17.0–21.0°') && (i7row.textContent.match(/Low/g) || []).length >= 2 && i7row.textContent.includes('≥ 1.33') && ct.textContent.startsWith('Driver'), 'club by club shows each club against tour windows at its speed');
  w.dash.setParams({club: 'i7'});
  await sleep(150);
  const ctr = doc.querySelector('[data-draw="clubtrend"]');
  check(ctr.querySelectorAll('.wb-trend').length === 6 && ctr.textContent.includes('7 iron: 6 shots') && ctr.querySelector('svg') && doc.getElementById('club-pick').value === 'i7' && ct.querySelector('tr.wb-sel').textContent.startsWith('7 iron'), 'the Club filter shows one club week by week against its windows');
  w.dash.setParams({club: 'all'});
  await sleep(150);
  const heat = doc.querySelector('[data-draw="clubtrend"] .wb-cheat');
  check(heat && [...heat.querySelectorAll('tbody th')].map((t) => t.textContent).join(',') === 'Driver,7 iron' && doc.getElementById('club-pick').value === 'all', 'all clubs show carry by week');
  // Compare two weeks: the latest two side by side with a real-or-noise call, any week on request, and smash by shot over time.
  const cmpd = w.dash.data('cmpdata').data;
  const cmpRows = [...doc.querySelectorAll('[data-draw="cmprows"] tr')].map((tr) => tr.querySelector('th').textContent);
  check(cmpd.key === 'dr' && cmpd.weeks.length >= 4 && cmpd.b === cmpd.weeks[cmpd.weeks.length - 1].week && cmpd.a === cmpd.weeks[cmpd.weeks.length - 2].week && cmpRows.includes('At target smash') && cmpRows.includes('In the fairway') && /Noise|Better|Worse|Changed/.test(doc.querySelector('[data-draw="cmprows"]').textContent) && doc.querySelectorAll('#cmp-a option').length === cmpd.weeks.length, 'compares the latest two weeks with a real-or-noise call');
  w.dash.setParams({cmp_a: cmpd.weeks[0].week});
  await sleep(150);
  check(doc.querySelector('[data-draw="cmpcol"][data-which="a"]').textContent === 'Week ' + w.WB.wk(cmpd.weeks[0].week) && doc.querySelectorAll('[data-draw="strike"] circle').length === cmpd.weeks.reduce((n, x) => n + x.n, 0) && doc.querySelectorAll('[data-draw="strike"] rect').length >= 3, 'picks any week and shows smash by shot over time');
  w.dash.setParams({cmp_a: undefined});
  w.WB.setGolfer('b');
  await sleep(150);

  // Every chart has a table view and Copy as CSV.
  w.WB.setMode('analysis');
  await sleep(200);
  const tbars = doc.querySelectorAll('.wb-tbar:not([hidden])');
  const carryCard = doc.querySelector('[data-draw="trendchart"][data-m="carry"]').closest('.wb-card');
  const tbtn = carryCard.querySelector('.wb-tbar button');
  tbtn.click();
  const ctab = carryCard.querySelector('.wb-ctable table');
  check(tbars.length >= 7 && ctab && ctab.querySelector('th').textContent === 'Week' && ctab.tBodies[0].rows.length > 0, 'charts have a table view and Copy as CSV');

  // Rounds: a round saved from the form is listed, edited in place, kept in backups and restored if lost.
  w.WB.setMode('analysis');
  const rf = doc.getElementById('round-form');
  check(rf && rf.elements.date.value.length === 10 && doc.getElementById('round-mic-hint').hidden === false && doc.getElementById('round-photo-wrap').hidden, 'round form opens with today and no mic or photo where they are unavailable');
  rf.elements.course.value = 'Test Links'; rf.elements.score.value = '78'; rf.elements.r_driving.value = '4'; rf.elements.r_putting.value = '2';
  rf.elements.what.value = 'Fairways in play, two three-putts.';
  doc.getElementById('round-holes-add').click();
  const hin = doc.querySelectorAll('#round-holes tbody tr');
  hin[0].querySelectorAll('input')[0].value = '4'; hin[0].querySelectorAll('input')[0].dispatchEvent(new w.Event('input'));
  hin[0].querySelectorAll('input')[1].value = '5'; hin[0].querySelectorAll('input')[1].dispatchEvent(new w.Event('input'));
  rf.requestSubmit();
  await sleep(250);
  let rk = [...M.docs.keys()].filter((k) => k.includes('/rounds/'));
  const rd = rk.length === 1 ? M.docs.get(rk[0]) : {};
  check(hin.length === 18 && rk.length === 1 && rd.score === 78 && rd.ratings.driving === 4 && rd.ratings.putting === 2 && rd.holes.length === 1 && rd.holes[0].score === 5, 'saves a round with score, ratings and hole scores');
  const rlist = doc.querySelector('[data-draw="rounds"]');
  check(rlist.textContent.includes('Test Links') && rlist.textContent.includes('Putting 2/5'), 'lists the round with its ratings');
  [...rlist.querySelectorAll('button')].find((b) => b.textContent === 'Edit').click();
  check(rf.elements.course.value === 'Test Links' && doc.getElementById('round-save').textContent === 'Update round', 'opens a saved round for editing');
  rf.elements.score.value = '77'; rf.requestSubmit();
  await sleep(250);
  rk = [...M.docs.keys()].filter((k) => k.includes('/rounds/'));
  check(rk.length === 1 && M.docs.get(rk[0]).score === 77, 'updates the round in place');
  const rb = JSON.stringify(w.WB.backup());
  await M.db.doc(rk[0]).delete();
  await sleep(80);
  doc.getElementById('restore-text').value = rb;
  doc.getElementById('restore-go').click();
  await sleep(600);
  check(M.docs.has(rk[0]) && M.docs.get(rk[0]).course === 'Test Links', 'backup and restore bring back a lost round');

  // Offline: a round that can't be saved waits on the device and is saved when the connection is back.
  const realSave = w.WB.save;
  w.WB.save = () => Promise.reject(new Error('offline'));
  rf.elements.course.value = 'Offline Links'; rf.elements.what.value = 'Typed without a connection.'; rf.requestSubmit();
  await sleep(200);
  const kept = doc.getElementById('round-msg').textContent.includes('kept on this device') && ![...M.docs.values()].some((d) => d.course === 'Offline Links');
  w.WB.save = realSave;
  w.dispatchEvent(new w.Event('online'));
  await sleep(400);
  check(kept && [...M.docs.values()].some((d) => d.course === 'Offline Links') && doc.getElementById('round-msg').textContent.includes('kept on this device while offline'), 'keeps a round offline and saves it when back online');

  // Notes from a golfer's phone are added to that golfer's rounds once.
  const nf = {app: 'driver-workbench-notes', format: 1, golfer: 'Golfer A', rounds: [{id: 'ptest1', date: '2026-11-26', kind: 'Practice round', course: 'Phone Course', score: 80, ratings: {driving: 3}, what: 'From the phone'}]};
  const r1 = await w.WB.importNotes(nf);
  await sleep(150);
  const r2 = await w.WB.importNotes(nf);
  const pk = [...M.docs.keys()].find((k) => k.endsWith('/rounds/ptest1'));
  check(r1.ok && pk && M.docs.get(pk).from === 'phone' && M.docs.get(pk).course === 'Phone Course' && /already here/.test(r2.text) && !(await w.WB.importNotes({app: 'x'})).ok, 'imports notes from a phone once');
  // Voice clips from the phone (b71): kept privately with the round as assets; anything that isn't audio is left out.
  const rcaps = w.WB.roundCaps, keepAssets = rcaps.assets;
  let asN = 0;
  rcaps.assets = {upload: async (b) => ({id: 'clip' + (++asN) + '_' + (b && b.size)})};
  const nfc = {app: 'driver-workbench-notes', format: 1, golfer: 'Golfer A', rounds: [{id: 'ptest2', date: '2026-11-27', kind: 'Practice round', course: 'Clip Course', clips: [{data: 'data:audio/mp4;base64,AAAAGGZ0eXBtcDQy', type: 'audio/mp4', secs: 12, at: '2026-11-27T10:00:00Z'}, {data: 'data:text/plain;base64,aGk=', secs: 3}]}]};
  const rc1 = await w.WB.importNotes(nfc);
  await sleep(200);
  rcaps.assets = keepAssets;
  const pk2 = [...M.docs.keys()].find((k) => k.endsWith('/rounds/ptest2')), d2 = pk2 ? M.docs.get(pk2) : null;
  check(rc1.ok && /1 voice clip/.test(rc1.text) && d2 && Array.isArray(d2.clips) && d2.clips.length === 1 && /^clip1_12$/.test(d2.clips[0].asset) && d2.clips[0].secs === 12, 'voice clips from the phone are kept with the round');

  // What's working and what isn't: patterns across rounds with hole-by-hole scores.
  const PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 3, 4, 5, 4, 4, 3, 4, 5];
  for (let k = 0; k < 4; k++) {
    const holes = PARS.map((par, i) => ({hole: i + 1, par, score: par === 3 ? 4 : par === 5 ? 5 : (i + 1) % 2 ? 4 : 5, putts: par === 3 ? 3 : 2, fairway: par === 3 ? null : par === 5, green: par !== 4}));
    await M.db.doc('golfers/a/rounds/pat' + k).set({schema: 1, date: '2026-11-1' + k, course: 'Pattern CC', kind: 'Practice round', holes_played: 18, score: holes.reduce((n, h) => n + h.score, 0), ratings: {driving: 2, approach: 4, short: 4, putting: 2, mental: 4}, what: '', work_on: k === 3 ? 'Lag putting from 40 feet.' : '', holes});
  }
  w.WB.setGolfer('a'); w.dash.setParams({range: 'all'});
  await sleep(250);
  const pat = doc.querySelector('[data-draw="patterns"]').textContent;
  check(pat.includes('Par 5s are the best scoring') && pat.includes('Par 3s cost the most: +1.0 a hole over 16 holes') && pat.includes('Three-putts: 4.0 a round') && pat.includes('Fairways hit: 29% of 56') && pat.includes('Up and down after a missed green: 40% of 40') && pat.includes('Pattern CC, hole 3 (par 3)') && pat.includes('Lag putting from 40 feet'), 'finds what is working and what is not across rounds');
  w.WB.setGolfer('b');
  await sleep(150);

  // Drill-down: golfer, then week, then session, then one shot with its fields and original line.
  w.WB.setMode('analysis');
  await sleep(150);
  const drill = doc.querySelector('[data-draw="drill"]');
  drill.querySelector('tbody button').click();
  await sleep(120);
  drill.querySelector('tbody button').click();
  await sleep(120);
  const nShotRows = drill.querySelectorAll('tbody tr').length;
  drill.querySelector('tbody button').click();
  for (let i = 0; i < 40 && (!drill.querySelector('.wb-line') || drill.querySelector('.wb-line').textContent === 'Loading…'); i++) await sleep(100);
  const crumbs = doc.querySelector('[data-draw="crumbs"]').textContent;
  check(nShotRows > 0 && /Week .*›.*›.*Shot 1/.test(crumbs) && drill.textContent.includes('Ball speed') && drill.querySelector('svg') && /\d/.test(drill.querySelector('.wb-line').textContent), 'drills down to one shot with its fields, flight and original line');
  doc.querySelectorAll('[data-draw="crumbs"] button')[2].click();
  await sleep(150);
  const tb = drill.querySelector('.wb-tagbox');
  tb.open = true;
  const ti = tb.querySelectorAll('input'), ts = tb.querySelectorAll('select');
  ti[0].value = '1'; ti[1].value = '3'; ts[0].value = 'Wedge clock ladder'; ts[1].value = '½';
  [...tb.querySelectorAll('button')].find((b) => b.textContent === 'Save tag').click();
  await sleep(300);
  const tagged = [...M.docs.values()].find((d) => Array.isArray(d.tags) && d.tags.length);
  check(tagged && tagged.tags[0].from === 0 && tagged.tags[0].to === 2 && tagged.tags[0].swing === '½' && drill.textContent.includes('½ swing · Wedge clock ladder'), 'tags a range of shots');
  doc.querySelector('[data-draw="crumbs"] button').click();
  await sleep(120);
  check(drill.querySelector('thead th').textContent === 'Week' && drill.textContent.includes('Review queue'), 'the breadcrumb goes back to the weeks, with the review queue');
  w.WB.setGolfer('a');
  w.dash.setParams({club: 'i7'});
  await sleep(150);
  [...drill.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes('2026-11-10')).querySelector('button').click();
  await sleep(120);
  [...drill.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes('fast_')).querySelector('button').click();
  await sleep(120);
  check(drill.textContent.includes('Showing 7 iron shots only') && drill.querySelectorAll('tbody tr').length === 6, 'the Club filter narrows a session’s shot list');
  w.dash.setParams({club: 'all'});
  doc.querySelector('[data-draw="crumbs"] button').click();
  w.WB.setGolfer('b');
  await sleep(150);

  // The four lab views draw from the same sessions: Ball flight, Swing and strike, Partial shots, Drill studio.
  for (const v of ['flight', 'swing', 'partials', 'drills']) {
    w.WB.setView(v);
    await sleep(150);
    const box = doc.querySelector(`[data-draw="${v}"]`);
    check(box && !doc.getElementById(v).hidden && box.querySelector('.lab-find') && !/couldn’t be worked out/.test(box.textContent) && doc.querySelector(`[data-goto="${v}"]`).getAttribute('aria-current') === 'page', `the ${v} view opens with its finding`);
  }
  const pf = doc.querySelector('[data-draw="partials"]');
  check(/½/.test(pf.textContent) && pf.querySelector('.lab-cov'), 'Partial shots reads the swing-length tag');
  // Every older view leads with its computed finding (design package §3); lab views carry their own.
  const HEAD = {command: /yards to 260|260 is reached/, progress: /(Up|Down|Level) .*260|the trend needs four weeks/, driver: /^260 needs about \d+ mph of ball speed; .+ is at \d+$/, bag: /overlap: \d+ yards|carry hole|Every carry gap|^Only the /, calib: /spin reads|Spin reads inside/, rounds: /cost the most|rated lowest|No rounds|logged/, data: /^[\d,]+ shots stored; [\d,]+ flagged and kept out of the stats$/};
  const heads = [];
  for (const v of Object.keys(HEAD)) {
    w.WB.setView(v);
    await sleep(120);
    const h = doc.querySelector('[data-draw="viewhead"] .ph-h');
    heads.push(v + ': ' + (h ? h.textContent : '(none)'));
    if (!h || !HEAD[v].test(h.textContent)) console.log('HEAD', v, h && h.textContent);
  }
  w.WB.setView('flight');
  await sleep(120);
  const labHead = doc.querySelector('[data-draw="viewhead"]');
  check(heads.every((t, i) => HEAD[Object.keys(HEAD)[i]].test(t.slice(t.indexOf(': ') + 2))) && labHead.querySelector('.ph-vh-sr') && !labHead.querySelector('.ph-h') && doc.querySelector('[data-draw="crumb"]').textContent.includes('Ball flight'), 'each view leads with its finding headline');
  w.WB.setView('all');
  // Command center hero: the range scene with the hero figure, the figures row and the Path-to-260 ruler.
  await sleep(100);
  const hero = doc.querySelector('[data-draw="hero"]'), rul = doc.querySelector('[data-draw="ruler"]');
  const nTr = hero.querySelectorAll('.lab-tracer').length;
  check(nTr > 0 && nTr <= 40 && /Typical drive/.test(hero.textContent) && hero.querySelectorAll('.ph-fig').length === 5 && hero.querySelectorAll('.ph-spark').length === 5 && rul.querySelector('.ph-rseg.now') && rul.querySelector('.ph-rflag') && rul.querySelectorAll('.ph-rlegend li').length === 3, 'the Command center leads with the range scene, figures row and Path-to-260 ruler');
  // Sunlight mode: the Round journal's switch turns the light screen on for this device; other views stay dark.
  w.WB.setView('rounds');
  await sleep(80);
  const sunBtn = doc.getElementById('sun-toggle'), root = doc.documentElement, wasSun = root.getAttribute('data-sun');
  sunBtn.click();
  await sleep(40);
  const sunR = root.getAttribute('data-sun') === 'on' && sunBtn.getAttribute('aria-pressed') === 'true' && doc.querySelector('meta[name="theme-color"]').getAttribute('content') === '#f7f5f0';
  w.WB.setView('bag');
  await sleep(80);
  const sunBag = root.getAttribute('data-sun');
  w.WB.setView('rounds');
  await sleep(80);
  sunBtn.click();
  await sleep(40);
  check(wasSun === 'off' && sunR && sunBag === 'off' && root.getAttribute('data-sun') === 'off' && sunBtn.textContent.includes('Off'), 'sunlight mode turns on in the Round journal and nowhere else');
  w.WB.setView('all');
  // Drill Runner: start a plan, tap shots with their face-spray zones, undo, end, and merge into the day's session.
  w.WB.setGolfer('a'); w.WB.setView('drills');
  await sleep(150);
  const rbox = doc.querySelector('[data-draw="runner"]');
  [...rbox.querySelectorAll('.wb-chipbtn')].find((b) => b.textContent === 'Centered strike').click();
  await sleep(60);
  const rdate = rbox.querySelector('input[type=date]');
  rdate.value = '2026-11-10'; rdate.dispatchEvent(new w.Event('change'));
  doc.getElementById('run-start').click();
  await sleep(120);
  const zoneBtn = (z) => rbox.querySelector(`[data-zone="${z}"]`);
  for (const z of ['Mid center', 'Mid center', 'Low toe']) { zoneBtn(z).click(); await sleep(30); }
  rbox.querySelector('.ph-hit').click(); await sleep(30);
  rbox.querySelector('.ph-hit').click(); await sleep(30);
  [...rbox.querySelectorAll('button')].find((b) => b.textContent === 'Undo last shot').click();
  await sleep(150);
  const runKey = [...M.docs.keys()].find((k) => k.startsWith('golfers/a/runs/')), runDoc = runKey && M.docs.get(runKey);
  check(runDoc && runDoc.date === '2026-11-10' && runDoc.shots.length === 4 && runDoc.shots.map((x) => x.zone || '').join(',') === 'Mid center,Mid center,Low toe,' && rbox.textContent.includes('Shot 5 of 10') && !rbox.textContent.includes('in the run'), 'the Drill Runner logs each shot with its face-spray zone');
  [...rbox.querySelectorAll('button')].find((b) => b.textContent === 'End the run').click();
  await sleep(200);
  check(M.docs.get(runKey).done === true && rbox.textContent.includes('Finished runs') && rbox.querySelector('.ph-run-merge'), 'a finished run offers to merge into the day’s session');
  rbox.querySelector('.ph-run-merge').click();
  await sleep(250);
  const fastKey = [...M.docs.keys()].find((k) => k.startsWith('golfers/a/sessions/') && M.docs.get(k).file === 'fast_2026-11-10.csv');
  const ftags = (M.docs.get(fastKey).tags || []).filter((t) => t.src === 'runner');
  check(ftags.some((t) => t.from === 0 && t.to === 3 && t.drill === 'Centered strike (face spray)') && ftags.filter((t) => t.target).map((t) => t.from + ':' + t.target).join(',') === '0:Mid center,1:Mid center,2:Low toe' && M.docs.get(runKey).merged && rbox.textContent.includes('Merged into'), 'merges the run into the session as block and zone tags');
  doc.getElementById('run-start').click();
  await sleep(120);
  const nRuns = [...M.docs.keys()].filter((k) => k.startsWith('golfers/a/runs/')).length;
  [...rbox.querySelectorAll('button')].find((b) => b.textContent === 'Cancel the run').click();
  await sleep(150);
  check(nRuns === 2 && [...M.docs.keys()].filter((k) => k.startsWith('golfers/a/runs/')).length === 1 && doc.getElementById('run-start'), 'a run with no shots can be cancelled without leaving an empty run');
  // Strike location (b30): a zone tapped in the shot inspector becomes that shot's target; tapping it again clears it.
  const fastSid = fastKey.split('/').pop();
  w.WB.openShot(fastSid, 5);
  await sleep(300);
  const tvw = doc.querySelector('.wb-flviews .wb-top');
  check(tvw && (tvw.querySelector('svg') || /No offline distance/.test(tvw.textContent)) && doc.querySelector('.wb-flviews .wb-flight:not(.wb-top)'), 'the shot inspector shows a top view beside the side view');
  const zbtn = (z) => doc.querySelector(`.wb-zonepick [data-zone="${z}"]`);
  zbtn('High toe').click();
  await sleep(300);
  const ztags = M.docs.get(fastKey).tags, lab5 = (w.dash.data('labshots').data || []).find((x) => x.sid === fastSid && x.k === 5);
  check(ztags[0].from === 5 && ztags[0].to === 5 && ztags[0].target === 'High toe' && ztags.some((t) => t.src === 'runner') && lab5 && lab5.zone === 'High toe' && zbtn('High toe').classList.contains('on'), 'a zone tapped in the shot inspector is saved as that shot’s target');
  zbtn('High toe').click();
  await sleep(300);
  check(!M.docs.get(fastKey).tags.some((t) => t.from === 5 && t.to === 5 && /toe/i.test(t.target || '')) && M.docs.get(fastKey).tags.some((t) => t.src === 'runner') && !zbtn('High toe').classList.contains('on'), 'tapping the logged zone again clears it and keeps the other tags');
  const zoned = (w.dash.data('labshots').data || []).filter((x) => x.zone);
  w.LAB.state.scl = zoned.length ? zoned[0].key : 'dr';
  w.WB.setMore('swing', false); w.WB.setView('swing');
  await sleep(300);
  const swIn = doc.querySelector('[data-draw="swing"] .ph-fold-in .ph-more-btn');
  const swShut = !!swIn && /More detail/.test(swIn.textContent) && /Delivery consistency/.test(swIn.textContent) && ![...doc.querySelectorAll('[data-draw="swing"] h3')].some((h) => h.textContent === 'Delivery consistency');
  swIn.click();
  await sleep(300);
  check(swShut && w.WB.more('swing') && [...doc.querySelectorAll('[data-draw="swing"] h3')].some((h) => h.textContent === 'Delivery consistency') && /Less detail/.test(doc.querySelector('[data-draw="swing"] .ph-fold-in').textContent), 'Swing and strike folds its lower cards under More detail until opened');
  const swBox = doc.querySelector('[data-draw="swing"]'), scH = swBox && [...swBox.querySelectorAll('h3')].find((h) => h.textContent === 'Strike against curve');
  const scRows = scH ? [...scH.parentNode.querySelectorAll('tbody tr')].map((r) => r.cells[0].textContent) : [];
  check(zoned.length === 3 && scH && scRows.includes('Center') && scRows.includes('Toe') && scRows.includes('Low on the face'), 'Swing and strike groups the logged zones heel to toe and high to low');
  // Tournament mode (b33): a tournament round in progress is record only until it is marked complete.
  w.WB.setGolfer('b'); w.WB.setView('rounds');
  await sleep(200);
  const tf = doc.getElementById('round-form'), roundKeys = () => [...M.docs.keys()].filter((k) => k.startsWith('golfers/b/rounds/'));
  const beforeR = new Set(roundKeys());
  tf.elements.kind.value = 'Tournament'; tf.elements.kind.dispatchEvent(new w.Event('change'));
  const liveShown = !doc.getElementById('round-live-wrap').hidden && tf.elements.live.checked;
  tf.elements.course.value = 'Live Links'; tf.elements.what.value = 'Hole 3: pushed the tee shot.';
  tf.requestSubmit();
  await sleep(300);
  const lk = roundKeys().find((k) => !beforeR.has(k)), rl2 = () => doc.querySelector('[data-draw="rounds"]');
  check(liveShown && lk && M.docs.get(lk).live === true && rl2().textContent.includes('record only') && !rl2().textContent.includes('pushed the tee shot') && rl2().textContent.includes('Tournament round in progress'), 'a tournament round in progress is saved record only, with its notes hidden');
  check(w.WB.roundPatterns(w.WB.golfer(), 'Tournament').rounds.every((r) => r.course !== 'Live Links'), 'the round in progress stays out of the patterns');
  [...rl2().querySelectorAll('button')].find((b) => b.textContent === 'Add notes').click();
  check(tf.elements.what.value === '' && !doc.getElementById('round-live-note').hidden && doc.getElementById('round-save').textContent === 'Add to the round', 'adding notes to it shows none of the earlier ones');
  tf.elements.what.value = 'Hole 7: good par save.'; tf.requestSubmit();
  await sleep(300);
  check(/pushed the tee shot[\s\S]*good par save/.test(M.docs.get(lk).what) && M.docs.get(lk).live === true && M.docs.get(lk).course === 'Live Links', 'notes added during the round are kept with the earlier ones');
  [...rl2().querySelectorAll('button')].find((b) => b.textContent === 'Mark the round complete').click();
  await sleep(300);
  check(M.docs.get(lk).live === false && !!M.docs.get(lk).completed_at && rl2().textContent.includes('good par save') && w.WB.roundPatterns(w.WB.golfer(), 'Tournament').rounds.some((r) => r.course === 'Live Links'), 'marking it complete shows the notes and adds it to the patterns');
  // Per-hole journal (b48): the hole template, hole notes under the round and in the filterable list, issue costs.
  const hf = doc.getElementById('round-form');
  hf.elements.kind.value = 'Practice round'; hf.elements.kind.dispatchEvent(new w.Event('change'));
  hf.elements.course.value = 'Note Links';
  doc.getElementById('round-hnotes').open = true;
  const chip = (box, t) => [...doc.getElementById(box).querySelectorAll('button')].find((b) => b.textContent === t);
  chip('hn-issues', 'Tee shot').click(); chip('hn-tempo', 'Rushed').click(); chip('hn-mood', 'Frustrated').click();
  const spk = doc.getElementById('hn-speaker'); spk.value = 'Caddie'; spk.dispatchEvent(new w.Event('change'));
  const hnote = doc.getElementById('round-hnote'); hnote.value = 'Pushed the drive into the trees.'; hnote.dispatchEvent(new w.Event('input', {bubbles: true}));
  const hwell = doc.getElementById('hn-well'); hwell.value = 'Good recovery.'; hwell.dispatchEvent(new w.Event('input', {bubbles: true}));
  doc.getElementById('hn-next').click();
  const hpar = doc.getElementById('hn-par'); hpar.value = '4'; hpar.dispatchEvent(new w.Event('change'));
  const hsc = doc.getElementById('hn-score'); hsc.value = '6'; hsc.dispatchEvent(new w.Event('input', {bubbles: true}));
  chip('hn-issues', 'Putting').click();
  hnote.value = 'Three-putt from 30 feet.'; hnote.dispatchEvent(new w.Event('input', {bubbles: true}));
  const onHole2 = doc.getElementById('hn-title').textContent === 'Hole 2 · par 4' && chip('hn-issues', 'Putting').classList.contains('on') && !chip('hn-issues', 'Tee shot').classList.contains('on');
  const beforeN = new Set(roundKeys());
  hf.requestSubmit();
  await sleep(300);
  const nk = roundKeys().find((k) => !beforeN.has(k)), nd = nk && M.docs.get(nk), h1 = nd && nd.holes.find((h) => h.hole === 1), h2 = nd && nd.holes.find((h) => h.hole === 2);
  check(onHole2 && h1 && h1.issues.join() === 'Tee shot' && h1.tempo === 'Rushed' && h1.mood === 'Frustrated' && h1.speaker === 'Caddie' && h1.note === 'Pushed the drive into the trees.' && h1.well === 'Good recovery.' && h2 && h2.par === 4 && h2.score === 6 && h2.issues.join() === 'Putting', 'the hole template saves issues, tempo, mood, speaker and notes per hole');
  check(rl2().textContent.includes('Pushed the drive into the trees. (Caddie)') && rl2().textContent.includes('Went well: Good recovery.'), 'hole notes show under the round');
  const hnBox = doc.querySelector('[data-draw="holenotes"]');
  const allNotes = hnBox.querySelectorAll('.wb-hn-item').length;
  [...hnBox.querySelectorAll('.wb-hn-chips button')].find((b) => b.textContent === 'Putting').click();
  await sleep(100);
  check(allNotes >= 2 && hnBox.querySelectorAll('.wb-hn-item').length === 1 && hnBox.textContent.includes('Three-putt from 30 feet.'), 'the hole notes list filters by what went wrong');
  for (const [i, dte] of [['p1', '2026-11-01'], ['p2', '2026-11-08'], ['p3', '2026-11-15']]) await M.db.doc('golfers/b/rounds/' + i).set({schema: 1, date: dte, course: 'Pen Links', kind: 'Practice round', holes_played: 18, ratings: {}, what: '', work_on: '', card: null, holes: [{hole: 1, par: 4, score: 6, putts: 2, fairway: false, green: false, issues: ['Penalty']}, {hole: 2, par: 4, score: 4, putts: 2, fairway: true, green: true}]});
  await sleep(300);
  const fin = w.WB.roundFinding(w.WB.golfer());
  check(fin && /^Penalty costs the most: \+2\.0 strokes a hole across 3 rounds$/.test(fin.title) && doc.querySelector('[data-draw="patterns"]').textContent.includes('What the issues cost'), 'a recurring issue becomes the Round journal headline');
  // Auto-import (b08): the installed app watches the export folder and imports each new GSPro file once.
  const FS = {'C:/GSPro/Exports': {'old_2026-11-01.csv': {text: FILES['slow_2026-11-25.csv'], mtime: Date.now() - 864e5}}};
  const at = (p) => { const i = p.lastIndexOf('/'); return FS[p.slice(0, i)][p.slice(i + 1)]; };
  const fakeDesk = {install: {state: async () => 'installed'}, permissions: {state: async () => 'granted', request: async () => ({'full-access': 'granted'}), manage: async () => {}}, os: {platform: async () => 'win32'},
    fs: {readdir: async (p) => { const d = FS[p.replace(/\/$/, '')]; if (!d) throw new Error('ENOENT: ' + p); return Object.keys(d).map((name) => ({name, isFile: true, isDirectory: false, isSymbolicLink: false})); },
      stat: async (p) => ({size: at(p).text.length, mtimeMs: at(p).mtime, isFile: true, isDirectory: false, isSymbolicLink: false}), readFile: async (p) => at(p).text}};
  const useBefore = w.claude.use;
  w.claude.use = async (n) => (n === 'desktop' ? fakeDesk : useBefore(n));
  await w.WB.watch.refresh();
  await w.WB.watch.browseTo('C:/GSPro/Exports');
  const brOk = !!w.WB.watch.state.browse && w.WB.watch.state.browse.csv === 1;
  const sessCount = () => [...M.docs.keys()].filter((k) => /^golfers\/[ab]\/sessions\//.test(k)).length;
  const n0 = sessCount();
  await w.WB.watch.watchHere(false);
  const afterSetup = sessCount();
  FS['C:/GSPro/Exports']['auto_2026-11-27.csv'] = {text: [HDR, ...rows(12, 97.0, 1)].join('\n'), mtime: Date.now() - 60000};
  await w.WB.watch.poll();
  await sleep(300);
  const n1 = sessCount(), autoDoc = [...M.docs.entries()].find(([k, v]) => /\/sessions\//.test(k) && v.file === 'auto_2026-11-27.csv');
  await w.WB.watch.poll();
  await sleep(200);
  check(brOk && afterSetup === n0 && n1 === n0 + 1 && autoDoc && autoDoc[0].startsWith('golfers/a/') && sessCount() === n1 && /^Saved 1 session/.test(w.WB.watch.cfg().log[0].text) && doc.querySelector('[data-draw="watch"]').textContent.includes('Watching C:/GSPro/Exports'), 'the watched folder imports each new GSPro file once, to the golfer by club speed');
  w.WB.watch.stop();
  w.claude.use = useBefore;
  if (autoDoc) { const asid = autoDoc[0].split('/').pop(); await M.db.doc(autoDoc[0]).delete(); for (const k of [...M.docs.keys()].filter((x) => x.startsWith('golfers/a/raw/' + asid))) await M.db.doc(k).delete(); await sleep(150); }
  // Golf notes with hole notes (b72): Import notes from a phone keeps each hole's notes, issues, tempo and speaker.
  const gn = await w.WB.importNotes({app: 'driver-workbench-notes', format: 1, golfer: 'Golfer B', exported_at: '2026-11-28T20:00:00Z', rounds: [{id: 'pgn1test', schema: 1, date: '2026-11-21', kind: 'Tournament', course: 'Phone Links', score: 80, ratings: {mental: 3}, what: 'Front nine steady.', work_on: '', complete: true, photo: null,
    holes: [{hole: 1, par: 4, score: 5, issues: ['Tee shot'], tempo: 'Rushed', speaker: 'Caddie', note: 'Pulled the drive left.'}, {hole: 14, par: 4, score: 7, issues: ['Decision'], note: 'Went for the green from the trees.'}], created_at: '2026-11-21T18:00:00Z', updated_at: '2026-11-21T22:00:00Z', sent_at: null}]});
  await sleep(200);
  const gd = M.docs.get('golfers/b/rounds/pgn1test'), gh1 = gd && gd.holes.find((h) => h.hole === 1);
  check(gn.ok && gd && gd.holes.length === 2 && gh1.issues.join() === 'Tee shot' && gh1.tempo === 'Rushed' && gh1.speaker === 'Caddie' && gh1.note === 'Pulled the drive left.' && gd.holes[1].issues.join() === 'Decision', 'Import notes from a phone keeps the hole notes from Golf notes');
  // Coaching (b67): lessons come in by paste, dictation or file; long transcripts are split and read zback whole.
  w.WB.setGolfer('b'); w.WB.setView('coach');
  await sleep(200);
  const lf = doc.getElementById('coach-form'), lessonKeys = () => [...M.docs.keys()].filter((k) => k.startsWith('golfers/b/lessons/'));
  lf.elements.area.value = 'Putting'; lf.elements.coach.value = 'Sam Putts'; lf.elements.kind.value = 'Lesson'; lf.elements.date.value = '2026-11-20';
  const zlong = 'Keep the putter face square through impact and let the shoulders rock. '.repeat(3000) + 'Homework: gate drill, 20 putts a day.';
  lf.elements.text.value = zlong;
  lf.requestSubmit();
  await sleep(400);
  const zlk1 = lessonKeys()[0], zld1 = zlk1 && M.docs.get(zlk1), zlid = zlk1 && zlk1.split('/').pop();
  const zparts = [...M.docs.keys()].filter((k) => k.startsWith('golfers/b/lesson_text/' + zlid)).sort();
  const zback = await w.WB.lessonText('b', {id: zlid, data: zld1});
  check(zld1 && zld1.area === 'Putting' && zld1.coach === 'Sam Putts' && zld1.parts === 2 && zparts.length === 2 && zback === zlong && lf.elements.text.value === '', 'a lesson saves with its transcript in zparts and reads zback whole');
  const zvtt = 'WEBVTT\n\n1\n00:00:01.000 --> 00:00:04.000\n<v Coach>Let the arms hang.\n\n2\n00:00:04.000 --> 00:00:06.000\nLet the arms hang.\nNow rock the shoulders.\n';
  const zsub = w.WB.coachRead.subtitles(zvtt);
  const zenc = new TextEncoder(), zxml = zenc.encode('<w:document><w:body><w:p><w:r><w:t>Swing thought: turn and hold.</w:t></w:r></w:p><w:p><w:r><w:t>Tempo 3 to 1.</w:t></w:r></w:p></w:body></w:document>'), znm = zenc.encode('word/document.xml');
  const zipBytes = new Uint8Array(30 + znm.length + zxml.length + 46 + znm.length + 22), zv = new DataView(zipBytes.buffer);
  zv.setUint32(0, 0x04034b50, true); zv.setUint16(8, 0, true); zv.setUint32(18, zxml.length, true); zv.setUint32(22, zxml.length, true); zv.setUint16(26, znm.length, true); zipBytes.set(znm, 30); zipBytes.set(zxml, 30 + znm.length);
  const zcd = 30 + znm.length + zxml.length;
  zv.setUint32(zcd, 0x02014b50, true); zv.setUint16(zcd + 10, 0, true); zv.setUint32(zcd + 20, zxml.length, true); zv.setUint32(zcd + 24, zxml.length, true); zv.setUint16(zcd + 28, znm.length, true); zv.setUint32(zcd + 42, 0, true); zipBytes.set(znm, zcd + 46);
  const zeo = zcd + 46 + znm.length;
  zv.setUint32(zeo, 0x06054b50, true); zv.setUint16(zeo + 8, 1, true); zv.setUint16(zeo + 10, 1, true); zv.setUint32(zeo + 12, 46 + znm.length, true); zv.setUint32(zeo + 16, zcd, true);
  const zdx = await w.WB.coachRead.docxText(zipBytes.buffer);
  check(zsub === 'Let the arms hang.\nNow rock the shoulders.' && zdx === 'Swing thought: turn and hold.\nTempo 3 to 1.', 'subtitle and .docx transcripts are read on the device');
  lf.elements.area.value = 'Mental'; lf.elements.coach.value = 'Dr. Lee'; lf.elements.kind.value = 'Call'; lf.elements.date.value = '2026-11-24'; lf.elements.text.value = 'Breathing box before every tee shot. Commit to the target.';
  lf.requestSubmit();
  await sleep(400);
  const zcbox = doc.querySelector('[data-draw="coach"]');
  const zsIn = zcbox.querySelector('.wb-coach-search input');
  zsIn.value = 'gate drill'; zsIn.dispatchEvent(new w.Event('change'));
  await sleep(300);
  const zhits = zcbox.querySelectorAll('.wb-lesson');
  check(lessonKeys().length === 2 && zhits.length === 1 && zhits[0].querySelector('mark') && zhits[0].querySelector('mark').textContent === 'gate drill' && /2 lessons from 2 coaches; the latest is mental/.test(doc.querySelector('.ph-h').textContent), 'lessons are listed, searched across transcripts and summed up in the headline');
  zsIn.value = ''; zsIn.dispatchEvent(new w.Event('change'));
  await sleep(150);
  // Coaching across the years (b86): what is still being called out, new or growing, gone quiet, said by more than one
  // coach, and themes by year, from lessons dated across five years.
  const zyl = (id, date, coach, themes) => w.WB.save(`golfers/b/lessons/${id}`, {schema: 1, date, coach, area: 'Swing', kind: 'Lesson', title: 'Lesson ' + id, insights: {summary: 'Notes.', cues: [], drills: [], goals: [], numbers: [], homework: [], themes}});
  await zyl('zy1', '2021-05-02', 'Brian', ['tempo', 'grip']);
  await zyl('zy2', '2023-06-10', 'Brian', ['Tempo', 'posture']);
  await zyl('zy3', '2026-03-01', 'Craig Welty', ['tempo', 'wedge distance']);
  await zyl('zy4', '2026-09-15', 'Bill Maher', ['wedge distances', 'start line']);
  await zyl('zy5', '2022-02-02', 'Brian', ['grip']);
  await zyl('zy6', '2022-08-02', 'Brian', ['grip']);
  await sleep(300);
  const zyc = doc.querySelector('[data-draw="coach"] .ph-years'), zyt = zyc ? zyc.textContent : '';
  check(/Still being called out/.test(zyt) && /tempo: 3 lessons, 2021–2026 \(Brian, Craig Welty\)/.test(zyt) && /New or growing/.test(zyt) && /wedge distance: 2 in the last year, none before \(Bill Maher, Craig Welty\)/.test(zyt) && /Gone quiet/.test(zyt) && /grip: 3 lessons, 2021–2022; last Aug 2, 2022/.test(zyt) && /More than one coach says it/.test(zyt) && zyc.querySelector('table.ph-years-t') && [...zyc.querySelectorAll('table.ph-years-t thead th')].map((x) => x.textContent).join(' ').includes('2021'),
    'Coaching across the years shows what is still called out, new, gone quiet, shared by coaches, and themes by year');
  for (const id of ['zy1', 'zy2', 'zy3', 'zy4', 'zy5', 'zy6']) await w.WB.remove(`golfers/b/lessons/${id}`);
  await sleep(200);
  // Coaching insights (b68) and the overview (b69): Claude's reading per lesson, homework ticks, playbooks, themes, the coaches compared.
  const asked = [];
  const fakeSample = {json: async (prompt) => { asked.push(prompt.slice(0, 40)); return prompt.startsWith('Several coaches') ? {agree: ['Both coaches want a calm, slower tempo.'], tension: ['The putting coach wants daily reps while the mental coach wants fewer, focused ones.']}
    : {summary: 'Square face through impact.', cues: ['Rock the shoulders', 42], drills: [{name: 'Gate drill', how: 'Putt through two tees.', dose: '20 putts a day'}, {how: 'no name'}], goals: [{goal: 'Make more 6-footers', target: '7 of 10'}], numbers: [{what: 'Putts per round', value: '31'}], homework: [{task: 'Gate drill every day', due: '2026-11-27'}, {task: 'Log putts per round', due: 'soon'}], themes: ['Tempo', 'face']}; }};
  const useB = w.claude.use;
  w.claude.use = async (n) => (n === 'sample' ? fakeSample : useB(n));
  await w.WB.coachRefresh();
  await sleep(100);
  const card = (txt) => [...doc.querySelectorAll('[data-draw="coach"] .wb-lesson')].find((c) => c.textContent.includes(txt));
  for (const who of ['Sam Putts', 'Dr. Lee']) { [...card(who).querySelectorAll('button')].find((b) => b.textContent === 'Read it with Claude').click(); await sleep(250); }
  const pl = [...M.docs.entries()].find(([k, v]) => k.startsWith('golfers/b/lessons/') && v.coach === 'Sam Putts');
  const ins = pl && pl[1].insights;
  check(asked.length === 2 && ins && ins.cues.join() === 'Rock the shoulders' && ins.drills.length === 1 && ins.homework.length === 2 && ins.homework[1].due === '' && ins.themes.join() === 'tempo,face' && card('Sam Putts').textContent.includes('Gate drill: Putt through two tees. (20 putts a day)'), 'Claude reads a lesson into cues, drills, goals, numbers and homework, checked before it is kept');
  const hwBox = [...doc.querySelectorAll('.wb-coach-card')].find((c) => /Open homework/.test(c.textContent));
  const openBefore = hwBox && hwBox.querySelector('h3').textContent;
  card('Sam Putts').querySelector('.wb-hw input').click();
  await sleep(250);
  const openAfter = [...doc.querySelectorAll('.wb-coach-card')].find((c) => /homework/i.test(c.querySelector('h3').textContent)).querySelector('h3').textContent;
  check(openBefore === 'Open homework: 4' && openAfter === 'Open homework: 3' && JSON.stringify(M.docs.get(pl[0]).done) === '[0]', 'homework is ticked off on the lesson and leaves the open list');
  const ovText = doc.querySelector('.wb-coach-ov').textContent;
  check(ovText.includes('Each coach’s playbook') && ovText.includes('Sam Putts · Putting') && ovText.includes('Dr. Lee · Mental') && ovText.includes('tempo: 2 lessons'), 'the overview shows each coach’s playbook and the themes that repeat');
  [...doc.querySelectorAll('.wb-coach-ov button')].find((b) => /Compare the coaches/.test(b.textContent)).click();
  await sleep(300);
  check(M.docs.get('golfers/b/coaching/compare') && M.docs.get('golfers/b/coaching/compare').agree.length === 1 && doc.querySelector('.wb-coach-ov').textContent.includes('Both coaches want a calm, slower tempo.'), 'Claude compares the coaches: where they agree and where they differ');
  w.WB.setView('drills');
  await sleep(200);
  check(doc.querySelector('[data-draw="coachdrills"]').textContent.includes('Gate drill (20 putts a day) · Sam Putts'), 'the Drill studio lists the coaches’ drills and open homework');
  // Transcripts split by size as well as length, so wide characters stay under the db's limit a document.
  const zHindi = 'नमस्ते गोल्फ़ '.repeat(9000), zSplit = w.WB.coachSplit(zHindi), zAscii = w.WB.coachSplit('a'.repeat(200000));
  check(zSplit.length === 2 && zSplit.join('') === zHindi && zSplit.every((p) => Buffer.byteLength(JSON.stringify(p)) <= 220000) && zAscii.length === 2 && zAscii[0].length === 180000, 'long transcripts split under the db’s size limit, wide characters included');
  // A mental lesson shows the mental rating around it and the tournaments that followed, never one still in progress.
  const rfB = w.WB.roundsFor;
  w.WB.roundsFor = () => [{data: {date: '2026-11-10', kind: 'Practice round', ratings: {mental: 3}}}, {data: {date: '2026-11-26', kind: 'Tournament', course: 'Sahalee', score: 78, ratings: {mental: 4}, what: 'Stayed calm after the double on 7.'}}, {data: {date: '2026-11-27', kind: 'Tournament', live: true, what: 'hidden', ratings: {mental: 1}}}];
  const zMe = w.WB.coachAround(w.WB.golfer(), {data: {area: 'Mental', date: '2026-11-24'}});
  w.WB.roundsFor = rfB;
  check(zMe && zMe.rows && zMe.rows[0][1] === 3 && zMe.rows[0][2] === 4 && zMe.tours.length === 1 && zMe.tours[0].what.startsWith('Stayed calm') && zMe.tours[0].score === 78, 'a mental lesson shows the mental rating before and after and the tournament rounds since, never one in progress');
  // A swing lesson shows the driver numbers two weeks either side of it.
  const csB = w.WB.clubShots, zmk = (date, club, ball, offline) => ({club, ball, offline, date});
  const zBefore = [10, 11, 12, 13, 14, 15].map((d, i) => zmk('2026-11-' + d, 90 + i * 0.1, 130, 10)), zAfter = [20, 21, 22, 23, 24, 25].map((d) => zmk('2026-11-' + d, 93, 134, 20));
  w.WB.clubShots = () => new Map([['dr', {key: 'dr', weeks: new Map([[1, zBefore.concat([zmk('2026-10-01', 70, 100, 0)])], [2, zAfter]])}]]);
  const zSw = w.WB.coachAround(w.WB.golfer(), {id: 'zsw', data: {area: 'Swing', date: '2026-11-20'}});
  const zFit = w.WB.coachAround(w.WB.golfer(), {id: 'zfi', data: {area: 'Fitness', date: '2026-12-30'}});
  check(zSw && zSw.rows && zSw.rows[0][1] === 90.25 && zSw.rows[0][2] === 93 && zSw.rows[1][2] === 134 && zSw.rows[2][1] === 100 && zSw.rows[2][2] === 0 && zSw.n.join() === '6,6' && zFit && /Needs 5 drives/.test(zFit.note), 'a swing lesson compares driver club speed, ball speed and fairway rate before and after; too few drives says so');
  w.WB.clubShots = csB;
  w.claude.use = useB;
  w.WB.setView('coach');
  await sleep(100);

  // Data audit rules (Nov 28): impossible shots come out of every number, a club speed above the ball speed on an iron or
  // wedge drops only the club speed, and fixes relabel, move out or keep shots while the stored shots stay as they were.
  const zg = w.WB.golfer().id, zCols = ['club', 'club_speed', 'ball_speed', 'smash', 'launch', 'hla', 'spin', 'axis', 'carry', 'total', 'offline'];
  const zRows = [['DR', 99.6, 128.6, 1.292, 15.1, 5.9, 11235, 25.4, 165.8, 167.3, 58.1], ['DR', 90.2, 128.8, 1.428, 12.5, 1.7, 1671, -5.1, 200.5, 231.6, 0.6], ['I7', 95, 127.7, 1.345, 16, 4.6, 1320, -7.2, 208.5, 214, 9.2], ['PW', 75.5, 69.4, 0.918, 31.5, 0.6, 5754, -2.4, 79.5, 85.6, -0.1], ['DR', 100.1, 95.4, 0.953, 18, -2.7, 864, -38.4, 124.3, 181.7, -16.3]];
  await w.WB.save(`golfers/${zg}/sessions/zaudit`, {schema: 2, week: 1, date: '2026-10-30', file: 'gspro-export10-30-26-20-31-31.csv', driver: 'DR', cols: zCols, shots_json: JSON.stringify(zRows), fp: 'zaudit', src_fp: 'zaudit'});
  await sleep(250);
  let zS = (w.WB.sessionsFor(zg) || []).find((x) => x.id === 'zaudit');
  check(zS && zS.arows[0][0] === 'DR (removed)' && /spin of 11,235 rpm/.test(zS.why[0]) && zS.arows[4][0] === 'DR (removed)' && /above the ball speed/.test(zS.why[4]) && zS.arows[3][0] === 'PW' && zS.arows[3][1] === null && zS.nocs[3] === 75.5 && zS.shots.length === 1, 'impossible shots are removed from every number; a wedge reading club speed above its ball speed keeps its ball numbers');
  w.WB.openShot('zaudit', 4);
  await sleep(250);
  check(doc.querySelector('.wb-inspect') && doc.querySelector('.wb-inspect').textContent.includes('Removed from every number') && [...doc.querySelectorAll('.wb-inspect button')].some((b) => b.textContent === 'Keep this shot'), 'the shot inspector says why a shot was removed and offers to keep it');
  w.WB.openShot('zaudit', 1);
  await sleep(250);
  const zMv = [...doc.querySelectorAll('.wb-inspect button')].find((b) => /^Move this shot to /.test(b.textContent));
  zMv.click();
  await sleep(300);
  const zGv = M.docs.get(`golfers/${zg}/fixes/zaudit`);
  check(zGv && zGv.give && zGv.give[1] && (w.WB.sessionsFor(zGv.give[1]) || []).some((x) => x.id === 'zaudit' && x.arows[1][0] === 'DR' && x.arows[0][0] === 'DR (moved)'), 'one shot moves to the other golfer from the shot inspector and counts there alone');
  await w.WB.save(`golfers/${zg}/fixes/zaudit`, {schema: 1, clubs: {2: 'DR'}, out: {1: 'moved to Iva'}, keep: [0]});
  await sleep(250);
  zS = (w.WB.sessionsFor(zg) || []).find((x) => x.id === 'zaudit');
  check(zS && zS.arows[2][0] === 'DR' && zS.arows[1][0] === 'DR (moved)' && zS.why[1] === 'moved to Iva' && zS.arows[0][0] === 'DR' && zS.shots.length === 2 && JSON.parse(M.docs.get(`golfers/${zg}/sessions/zaudit`).shots_json)[2][0] === 'I7', 'fixes relabel a shot, move one out and keep one the rules would remove; the stored shots are unchanged');
  await w.WB.remove(`golfers/${zg}/fixes/zaudit`);
  await w.WB.remove(`golfers/${zg}/sessions/zaudit`);
  await sleep(250);
  const zo = w.WB.golfers().find((x) => x.id !== zg).id;
  await w.WB.save(`golfers/${zg}/sessions/zmove`, {schema: 2, week: 1, date: '2026-10-30', file: 'move.csv', driver: 'DR', cols: zCols, shots_json: JSON.stringify(zRows.slice(1, 2)), fp: 'zmove', src_fp: 'zmove'});
  await w.WB.save(`golfers/${zg}/fixes/zmove`, {schema: 1, to: zo, why: 'ball speed matches'});
  await sleep(300);
  const zHome = (w.WB.sessionsFor(zg) || []).some((x) => x.id === 'zmove'), zThere = (w.WB.sessionsFor(zo) || []).find((x) => x.id === 'zmove');
  check(!zHome && zThere && zThere.home === zg && zThere.owner === zo && zThere.moved_from.golfer === zg && zThere.shots.length === 1 && w.WB.sessionPath('zmove', zo) === `golfers/${zg}/sessions/zmove`, 'a fix moves a whole session to the other golfer while its doc stays where it was');
  await w.WB.remove(`golfers/${zg}/fixes/zmove`);
  await w.WB.remove(`golfers/${zg}/sessions/zmove`);
  await sleep(250);

  // Data audit: drives filed under the wrong golfer are found by ball speed, moved on one tap, and summarised for checks.
  const zCfg = JSON.parse(JSON.stringify(M.docs.get('config/golfers')));
  await w.WB.save('config/golfers', {list: zCfg.list.map((x) => Object.assign({}, x, {ball: x.id === 'a' ? 130 : 100}))});
  const zDrv = Array.from({length: 8}, (_, i) => ['DR', 78 + (i % 4), 99 + (i % 5) * 0.8, null, 14, 0.5, 2100, 3, 130 + i, 150 + i, 2]);
  await w.WB.save('golfers/a/sessions/zaud1', {schema: 2, week: 2, date: '2026-11-05', file: 'gspro-export11-06-26-18-00-00.csv (split by speed)', driver: 'DR', cols: zCols, shots_json: JSON.stringify(zDrv), fp: 'zaud1', src_fp: 'zaud1'});
  await sleep(300);
  w.WB.setView('data');
  await sleep(400);
  const zAud = doc.querySelector('[data-draw="audit"]');
  const zItem = [...zAud.querySelectorAll('.ph-audit-item')].find((li) => li.textContent.includes('Nov 5, 2026') && li.textContent.includes('Golfer B’s drives filed under Golfer A'));
  const zDate = [...zAud.querySelectorAll('.ph-audit-item')].find((li) => li.textContent.includes('the GSPro file name says') && li.textContent.includes('Nov 6, 2026'));
  check(/sessions and .* shots checked/.test(zAud.textContent) && zItem && zDate && M.docs.get('audit/summary') && M.docs.get('audit/summary').counts.sessions > 0, 'the data audit finds drives filed under the wrong golfer by ball speed and a date unlike the file name, and keeps a summary for checks');
  [...zItem.querySelectorAll('button')].find((b) => b.textContent === 'Move to Golfer B').click();
  await sleep(400);
  check(M.docs.get('golfers/a/fixes/zaud1') && M.docs.get('golfers/a/fixes/zaud1').to === 'b' && (w.WB.sessionsFor('b') || []).some((x) => x.id === 'zaud1') && !(w.WB.sessionsFor('a') || []).some((x) => x.id === 'zaud1'), 'one tap moves the session to the golfer whose drives they are');
  const zUndo = [...doc.querySelectorAll('[data-draw="audit"] .ph-audit-item')].find((li) => li.textContent.includes('counts for Golfer B') && [...li.querySelectorAll('button')].some((b) => b.textContent === 'Undo'));
  zUndo.querySelector('button').click();
  await sleep(400);
  check(!M.docs.has('golfers/a/fixes/zaud1') && (w.WB.sessionsFor('a') || []).some((x) => x.id === 'zaud1'), 'Undo puts the session back');
  // The data behind each question (Nov 28): a session with no driver shows each club against both golfers' certain
  // sessions and the day's other sessions. Its sand wedges fit Golfer B, but its 6 irons are faster than Golfer B has
  // ever hit one, so the data points to Golfer A, and one tap answers every question the data points to.
  const zRun = (club, base, n, launch, spin) => Array.from({length: n}, (_, i) => [club, null, +(base + (i % 6) * 0.9).toFixed(1), null, launch, 1, spin + i * 10, 2, Math.round(base * (club === 'SW' ? 1.2 : 1.45)), Math.round(base * 1.5), 1]);
  const zDr4 = (b) => Array.from({length: 4}, (_, i) => ['DR', null, +(b + (i % 3) * 0.7).toFixed(1), null, 12, 1, 2400, 3, 200 + i, 225 + i, 2]);
  await w.WB.save('golfers/a/sessions/zcerta', {schema: 2, week: 3, date: '2026-11-12', file: 'gspro-export11-12-26-19-40-10.csv', driver: 'DR', cols: zCols, shots_json: JSON.stringify(zDr4(129).concat(zRun('I6', 104, 24, 16, 5200), zRun('SW', 72, 12, 30, 8000))), fp: 'zcerta', src_fp: 'zcerta'});
  await w.WB.save('golfers/b/sessions/zcertb', {schema: 2, week: 3, date: '2026-11-12', file: 'gspro-export11-12-26-17-05-00.csv', driver: 'DR', cols: zCols, shots_json: JSON.stringify(zDr4(100).concat(zRun('I6', 78, 24, 17, 5400), zRun('SW', 59, 12, 31, 8100))), fp: 'zcertb', src_fp: 'zcertb'});
  await w.WB.save('golfers/b/sessions/zwho', {schema: 2, week: 3, date: '2026-11-12', file: 'gspro-export11-12-26-20-10-30.csv', driver: 'I6', cols: zCols, shots_json: JSON.stringify(zRun('I6', 103, 8, 16, 5300).concat(zRun('SW', 66, 10, 31, 8000))), fp: 'zwho', src_fp: 'zwho'});
  // A session whose 6 irons rule Golfer B out but whose sand wedges fit her could hold both golfers: a lean, not an answer.
  await w.WB.save('golfers/b/sessions/zmix', {schema: 2, week: 3, date: '2026-11-12', file: 'gspro-export11-12-26-20-40-00.csv', driver: 'I6', cols: zCols, shots_json: JSON.stringify(zRun('I6', 103, 8, 16, 5300).concat(zRun('SW', 58, 10, 31, 8000))), fp: 'zmix', src_fp: 'zmix'});
  await w.WB.save('config/yardages', {schema: 1, golfers: {a: {i6: {lo: 145, hi: 155}}, b: {i6: {lo: 100, hi: 110}}}});
  await sleep(400);
  w.WB.setView('data');
  await sleep(400);
  const zWho = [...doc.querySelectorAll('[data-draw="audit"] .ph-audit-item')].find((li) => li.textContent.includes('gspro-export11-12-26-20-10-30') && li.textContent.includes('Who hit this session?'));
  const zLean = zWho && zWho.querySelector('.ph-audit-lean'), zEv = zWho && zWho.querySelector('details.ph-audit-ev');
  const zRowI6 = zEv && [...zEv.querySelectorAll('table tbody tr')].find((tr) => tr.textContent.includes('6 iron'));
  const zDay = zEv && [...zEv.querySelectorAll('.ph-audit-day li')].map((li) => li.textContent);
  check(zLean && /Probably Golfer A \(it’s filed under Golfer B\)/.test(zLean.textContent) && /the 6 iron shots here reach 107 mph ball speed, and Golfer B’s fastest 6 iron is 83 mph/.test(zLean.textContent) && /the 6 iron yardage fits what you said for Golfer A \(149 yds against 145–155\)/.test(zLean.textContent) && zLean.classList.contains('ph-lean-strong'),
    'a question with no driver says where the data points: a 6-iron top speed faster than Golfer B has ever hit rules Golfer B out');
  check(zRowI6 && /high 107/.test(zRowI6.textContent) && /best 83/.test(zRowI6.textContent) && /you said 145–155/.test(zRowI6.textContent) && /Golfer A, not Golfer B/.test(zRowI6.textContent) && zDay && zDay.some((t) => /^5:05 pm · Golfer B · 4 drives at 100 mph · sure/.test(t)) && zDay.some((t) => /^7:40 pm · Golfer A · 4 drives at 129 mph · sure/.test(t)) && zDay.some((t) => /^8:10 pm · Golfer B .*this session/.test(t)) && /Thu, Nov 12, 2026, 8:10 pm/.test(zEv.textContent),
    'Show the data lists each club against both golfers’ certain sessions and the day’s sessions by the file’s time');
  const zMix = [...doc.querySelectorAll('[data-draw="audit"] .ph-audit-item')].find((li) => li.textContent.includes('gspro-export11-12-26-20-40-00'));
  const zMixLean = zMix && zMix.querySelector('.ph-audit-lean');
  check(zMixLean && zMixLean.classList.contains('ph-lean-lean') && /Maybe Golfer A \(it’s filed under Golfer B\)/.test(zMixLean.textContent) && /but the sand wedge shots match Golfer B, so both may have hit in this session/.test(zMixLean.textContent),
    'a session whose clubs point to different golfers only leans, and says it could hold both');
  const zMainA = [...zWho.querySelectorAll('button')].find((b) => b.textContent === 'Golfer A');
  const zBulk = [...doc.querySelectorAll('[data-draw="audit"] button')].find((b) => /^Accept the \d+ “Probably” answers$/.test(b.textContent));
  check(zMainA && zMainA.classList.contains('wb-btn-main') && zBulk, 'the golfer the data points to is the main choice, and one button answers every question the data points to');
  zBulk.click();
  await sleep(500);
  const zWf = M.docs.get('golfers/b/fixes/zwho');
  check(zWf && zWf.to === 'a' && zWf.golfer === 'a' && zWf.ok && zWf.ok.who && /^Data: the 6 iron/.test(zWf.why) && (w.WB.sessionsFor('a') || []).some((x) => x.id === 'zwho') && !M.docs.has('golfers/b/fixes/zmix'), 'answering by the data moves the session to Golfer A, with the reason kept in the fix, and leaves the session that only leans');
  await w.WB.remove('golfers/b/sessions/zmix');
  const zDataFixes = [...M.docs.keys()].filter((k) => /^golfers\/[^/]+\/fixes\//.test(k) && /^Data: /.test(String((M.docs.get(k) || {}).why || '')));
  for (const p of zDataFixes.concat(['golfers/b/sessions/zwho', 'golfers/a/sessions/zcerta', 'golfers/b/sessions/zcertb', 'config/yardages'])) await w.WB.remove(p);
  await sleep(300);
  // With ball speeds set in Golfer settings, the import sorts by ball speed: club speed that jumps (72–93 mph) on drives
  // that all leave at about 100 mph no longer splits one golfer's session in two.
  const zJ = [HDR].concat(Array.from({length: 16}, (_, i) => [i + 1, 'DR', 140, 160, (99 + (i % 3) * 0.8).toFixed(1), (72 + (i % 8) * 3).toFixed(1), 2100, 0, 0, 14, 2, 25, 0, 0, 0, 0].join(','))).join('\n');
  w.WB.setMode('ingest');
  await sleep(50);
  P.start('auto', null, [file('jumpy_2026-11-07.csv', zJ)]);
  await sleep(300);
  const zSs = P.state.sessions;
  check(zSs.length === 1 && zSs[0].guess === 'b' && !zSs[0].mixed, 'with ball speeds set, a session whose club speed jumps but ball speed holds goes to one golfer');
  doc.getElementById('csvcancel').click();
  await sleep(50);
  w.WB.setMode('analysis');
  await sleep(50);
  await w.WB.remove('golfers/a/sessions/zaud1');
  await w.WB.save('config/golfers', zCfg);
  await sleep(300);

  // Insight engine (b49): a real change comes with the shots behind it, how sure it is, the evidence and the action.
  const zIns = (wk, club, n, ball) => Array.from({length: n}, (_, i) => ({key: 'dr', used: true, week: wk, swing: null, drill: null, club_speed: club + (i % 5) * 0.2 - 0.4, ball_speed: ball + (i % 5) * 0.3 - 0.6, smash: ball / club, total: 230 + (i % 5), offline: (i % 7) - 3, hla: (i % 5) - 2, axis: (i % 7) - 3}));
  const zI = w.WB.insightChecks(zIns(3, 88, 20, 128).concat(zIns(4, 90, 20, 130)), {half: 15, ratio: () => 1, speedFor: 98, drills: null});
  const zCh = zI.items.find((x) => x.id === 'chg-club_speed');
  check(zI.week === 4 && zI.prev === 3 && zCh && zCh.headline === 'Club speed up 2.0 mph on week 3' && zCh.confidence === 'High' && zCh.shots === '20 and 20 drives' && /standard error/.test(zCh.evidence) && !!zCh.action, 'the insight engine finds a real change with its shots, confidence, evidence and action');
  w.WB.setView('command'); w.WB.setMore('command', true);
  await sleep(250);
  const zDig = w.WB.digestText(w.WB.golfer(), w.WB.digestOf(w.WB.golfer(), zI.week));
  check(doc.querySelector('[data-draw="insights"]').textContent.length > 20 && /^Pin High weekly digest: /.test(zDig) && /Practice: /.test(zDig) && doc.querySelector('[data-draw="digest"]').textContent.includes('Copy the digest') && doc.querySelector('[data-draw="plan"]').textContent.length > 10, 'the Command center shows insights, next week’s plan and the weekly digest');
  // Ask bar: the ten questions and variants are read, answered from the views' numbers, and open their view.
  const AP = (q) => { const x = w.WB.askParse(q); return [x.intent, x.club || '', x.len || ''].join('|'); };
  const want = [['How far am I from 260?', 'far||'], ['When will I reach 260?', 'when||'], ['What changed with the driver this week?', 'changed|dr|'], ['Why do my drives miss?', 'miss|dr|'], ['What should we practice next?', 'practice||'],
    ['How far is my ½ sand wedge?', 'carry|sw|½'], ['How much does my 7-iron roll?', 'roll|i7|'], ['Are my yardages calibrated?', 'calib||'], ['What keeps going wrong in tournaments?', 'tourn||'], ['Compare the two golfers.', 'golfers||'],
    ['how far does my three quarter pitching wedge go', 'carry|pw|¾'], ['when do I get to my 260 goal', 'when||'], ['is my 5 wood straight', 'miss|w5|'], ['what is the weather', '||']];
  const parsed = want.map(([q]) => AP(q));
  check(want.every(([, v], i) => parsed[i] === v), 'the Ask bar reads the ten questions and their variants' + (want.every(([, v], i) => parsed[i] === v) ? '' : ': ' + parsed.join(' / ')));
  w.WB.setGolfer('b'); w.WB.setView('command');
  await sleep(200);
  const askQ = doc.getElementById('ask-q'), askF = doc.getElementById('ask-form'), ansBox = doc.getElementById('ask-answer');
  const askIt = async (q) => { askQ.value = q; askF.dispatchEvent(new w.Event('submit', {cancelable: true, bubbles: true})); await sleep(150); };
  await askIt('How far am I from 260?');
  const openBtn = () => [...ansBox.querySelectorAll('button')].find((b) => /^Open /.test(b.textContent));
  check(/260/.test(ansBox.querySelector('.ph-ans-h').textContent) && ansBox.textContent.includes('Golfer B · How far am I from 260?') && openBtn() && openBtn().textContent === 'Open This week', 'asking in the top bar answers with a headline and the view to open');
  let bad = [];
  for (const q of w.WB.askQuestions) { await askIt(q); const h = ansBox.querySelector('.ph-ans-h'); if (!h || !h.textContent || /couldn’t be worked out|Loading/.test(h.textContent) || /questions I can answer/.test(h.textContent)) bad.push(q + ' → ' + (h ? h.textContent : 'none')); }
  check(!bad.length && !errors.length, 'each of the ten questions gets an answer' + (bad.length ? ': ' + bad.join(' | ') : ''));
  await askIt('Compare the two golfers.');
  const ansHeads = [...ansBox.querySelectorAll('thead th')].map((t) => t.textContent);
  check(ansHeads.includes('Golfer A') && ansHeads.includes('Golfer B') && !ansBox.textContent.includes('Golfer B ·'), 'comparing the golfers shows both side by side');
  await askIt('what is the weather');
  const listed = ansBox.querySelectorAll('.ph-askchips.sm button');
  check(listed.length === 10 && /questions I can answer/.test(ansBox.querySelector('.ph-ans-h').textContent), 'an unknown question lists the ten');
  listed[3].click();
  await sleep(150);
  check(/miss|line|swings/i.test(ansBox.querySelector('.ph-ans-h').textContent) && askQ.value === 'Why do my drives miss?', 'tapping a listed question answers it');
  await askIt('How far does Golfer A hit the 7 iron?');
  check(w.WB.golfer().id === 'a' && ansBox.textContent.includes('Golfer A ·'), 'naming a golfer in the question picks them');
  await askIt('Are my yardages calibrated?');
  openBtn().click();
  await sleep(200);
  check(w.WB.view() === 'calib' && !ansBox.firstChild, 'Open goes to the view and closes the answer');
  // Ask in your own words (b80): a question the ten don't cover goes to Claude with the views' own numbers and a tool
  // for any club week by week; the answer is checked, trimmed and set as text in the same card.
  let askIn = null, askTool = null, askMode = 'ok';
  const askAns = {title: 'The 7 iron is the steadiest club', lines: ['Its carry spread is the smallest in the bag.', 'x'.repeat(900)], table: {head: ['Club', 'Carry spread'], rows: [['7 iron', '4.1 yd'], ['Driver', '9.8 yd']]}, view: 'bag'};
  const askSample = async () => ({text: ''});
  askSample.json = async (input, opts) => {
    askIn = {input, opts};
    if (askMode === 'busy') throw Object.assign(new Error('busy'), {code: 'rate_limited'});
    if (askMode === 'markup') return {title: '<img src=x onerror="alert(1)">', lines: ['<b>bold</b>'], view: 'hack'};
    askTool = await opts.tools[0].execute({club: 'Driver'});
    return askAns;
  };
  w.WB.askFree.useSample(askSample);
  w.WB.setGolfer('b'); w.WB.setView('command');
  await sleep(150);
  await askIt('Which club is the most consistent?');
  await sleep(150);
  check(askIn && /\nDATA:\n/.test(askIn.input) && /QUESTION: Which club is the most consistent\?$/.test(askIn.input) && /"clubs":\[\{"club":"Driver"/.test(askIn.input) && /"question":"How far am I from 260\?"/.test(askIn.input) && /"goal_260":\{"typical_drive_total_yd":\d+/.test(askIn.input) && askIn.opts.tools[0].name === 'club_by_week', 'sends a new question to Claude with the views’ own numbers and a club tool');
  check(askTool && askTool.club === 'Driver' && askTool.weeks.length >= 1 && typeof askTool.weeks[0].carry_yd === 'number', 'the club tool gives a club week by week');
  const askPs = [...ansBox.querySelectorAll('.ph-ans-p')];
  check(ansBox.querySelector('.ph-ans-h').textContent === 'The 7 iron is the steadiest club' && askPs.length === 2 && askPs[1].textContent.length === 420 && ansBox.querySelector('.ph-ans-t') && openBtn() && openBtn().textContent === 'Open Bag' && /Claude’s answer from Golfer B’s numbers/.test(ansBox.textContent) && [...ansBox.querySelectorAll('button')].some((b) => b.textContent === 'Ask again'), 'shows Claude’s answer in the card, trimmed, with the screen to open');
  askMode = 'markup';
  [...ansBox.querySelectorAll('button')].find((b) => b.textContent === 'Ask again').click();
  await sleep(150);
  check(askIn.opts.cache === false && ansBox.querySelector('.ph-ans-h').textContent.startsWith('<img') && !ansBox.querySelector('img, b') && !openBtn(), 'Claude’s words are shown as text, and an unknown screen is dropped');
  askMode = 'busy';
  await askIt('What should Golfer B eat before a round?');
  await sleep(100);
  check(/Too many questions just now/.test(ansBox.querySelector('.ph-ans-h').textContent) && ansBox.querySelectorAll('.ph-askchips.sm button').length === 10, 'says so when Claude is busy, and lists the ten');
  askMode = 'ok';
  await askIt('How far am I from 260?');
  const askInstead = [...ansBox.querySelectorAll('button')].find((b) => b.textContent === 'Ask Claude instead');
  check(askInstead && /260/.test(ansBox.querySelector('.ph-ans-h').textContent), 'the ten answer at once, with Claude one tap away');
  askInstead.click();
  await sleep(150);
  check(/QUESTION: How far am I from 260\?$/.test(askIn.input) && ansBox.querySelector('.ph-ans-h').textContent === 'The 7 iron is the steadiest club', 'asks Claude the same question on request');
  ansBox.querySelector('.ph-ans-x').click();
  await sleep(100);
  w.WB.askFree.useSample(null);
  await askIt('what is the weather');
  check(/questions I can answer/.test(ansBox.querySelector('.ph-ans-h').textContent), 'without Claude, a new question lists the ten as before');
  ansBox.querySelector('.ph-ans-x').click();
  await sleep(100);
  // More detail (b85): each view opens on its main cards; the rest wait under a bar that remembers itself per view.
  w.WB.setMore('command', false); w.WB.setGolfer('b'); w.WB.setView('command');
  await sleep(150);
  const zBar = doc.querySelector('[data-more-bar][data-view="command"]'), zBtn = zBar && zBar.querySelector('.ph-more-btn');
  const zShut = doc.getElementById('ask').hidden && doc.getElementById('digest').hidden && !doc.getElementById('ruler').hidden && zBar && !zBar.hidden && zBtn.getAttribute('aria-expanded') === 'false' && zBtn.textContent.includes('More detail') && zBtn.textContent.includes('Questions to ask') && zBtn.textContent.includes('Weekly digest');
  zBtn.click();
  await sleep(150);
  check(zShut && !doc.getElementById('ask').hidden && zBtn.getAttribute('aria-expanded') === 'true' && zBtn.textContent.includes('Less detail') && w.WB.more('command') && !w.WB.more('progress'), 'More detail folds This week’s lower cards away until it is opened, and remembers it');
  check(doc.querySelectorAll('[data-draw="askchips"] button').length === 10, 'This week lists the ten questions');
  w.WB.setView('progress');
  await sleep(100);
  const zHistShut = doc.getElementById('history').hidden && !doc.getElementById('goals').hidden;
  w.WB.reveal(doc.getElementById('compare'));
  await sleep(100);
  w.WB.setView('all');
  await sleep(100);
  check(zHistShut && w.WB.more('progress') && !doc.getElementById('history').hidden && [...doc.querySelectorAll('[data-more-bar]')].every((b) => b.hidden) && !doc.getElementById('backlog').hidden, 'a link into a fold opens it, and Every view shows every card with no bars');
  // Areas (b85): the rail shows six areas; Clubs, Practice and Data show their screens as tabs and reopen the last one.
  const zRail = [...doc.querySelectorAll('.ph-nav button')].map((b) => b.textContent.trim());
  w.WB.setView('bag');
  await sleep(100);
  const zTabs = doc.querySelector('[data-area-tabs="clubs"]');
  const zBagOk = !!zTabs && !zTabs.hidden && doc.querySelector('[data-area-tabs="practice"]').hidden && zTabs.querySelector('[data-goto="bag"]').getAttribute('aria-current') === 'page' && doc.querySelector('.ph-nav [data-area="clubs"]').getAttribute('aria-current') === 'page';
  w.WB.setView('command');
  await sleep(100);
  const zHomeOk = zTabs.hidden && !doc.querySelector('.ph-nav [data-area="clubs"]').hasAttribute('aria-current');
  doc.querySelector('.ph-nav [data-area="clubs"]').click();
  await sleep(100);
  check(zRail.join('|') === 'This week|Progress|Clubs|Practice|Rounds|Data' && zBagOk && zHomeOk && w.WB.view() === 'bag' && !zTabs.hidden, 'the rail shows six areas, and Clubs shows its screens as tabs and reopens the last one');
  w.WB.setView('all');
  await sleep(100);
  // Driver (b58, b75): the figures row, the speed to 260, where the 260 yards come from, the carry check and the sessions.
  w.WB.setView('driver'); w.WB.setMore('driver', true);
  await sleep(500);
  const dv = doc.querySelector('[data-draw="drv260"]'), dvFigs = dv ? [...dv.querySelectorAll('.ph-fig .ph-fl')].map((e) => e.textContent) : [];
  check(dvFigs.join('|') === 'Carry|Roll|Total|Ball speed|Strike (smash)|Launch|Spin|Attack angle' && dv.querySelector('path.ph-med') && /Speed to 260/.test(dv.textContent) && /Where the 260 yards come from/.test(dv.textContent) && /Carry for the ball speed/.test(dv.textContent), 'the Driver screen shows the figures row, the speed to 260, where the yards come from and the carry check');
  const dvS = doc.querySelector('[data-draw="drvsess"] table');
  check(dvS && dvS.querySelectorAll('tbody tr').length > 0 && dvS.querySelector('tbody button.wb-crumb'), 'Driver sessions lists each session with a date that opens its shots');
  // Simulator check (b35): the 7-iron drift watch and data health.
  w.WB.setView('calib');
  await sleep(300);
  const dwBox = doc.querySelector('[data-draw="driftwatch"]'), dhBox = doc.querySelector('[data-draw="datahealth"]');
  check(dwBox && /7-iron carry|drift watch needs 4 weeks/.test(dwBox.textContent) && dhBox && dhBox.querySelectorAll('ul.ph-health li').length >= 4 && dhBox.querySelectorAll('tbody tr').length >= 1 && /counted at sea level/.test(dhBox.textContent), 'Simulator check shows the 7-iron drift watch and data health');
  // Swing-length tagging (b60): club speed says each wedge shot's swing length; sure blocks are confirmed in one tap.
  const stCols = ['club', 'club_speed', 'ball_speed', 'launch', 'spin', 'carry', 'total', 'offline'];
  const stRow = (cs, carry) => ['LW', cs, Math.round(cs * 112) / 100, 30, 8000, carry, carry + 2, 1];
  const stRows = [70, 70.5, 71, 69.5, 70.2, 70.8].map((c) => stRow(c, 80)).concat([50.5, 51, 51.5, 50.8].map((c) => stRow(c, 50))).concat([38, 38.5, 37.8].map((c) => stRow(c, 30)));
  await w.WB.save('golfers/b/sessions/zswing', {schema: 2, week: 4, date: '2026-11-26', file: 'gspro-export11-26-26-17-00-00.csv', driver: 'DR', cols: stCols, shots_json: JSON.stringify(stRows)});
  w.WB.setView('data'); w.WB.setMore('data', true);
  await sleep(400);
  const stBox = () => doc.querySelector('[data-draw="swingtag"]');
  const stChip = [...stBox().querySelectorAll('.lab-chip')].find((b) => /^Nov 26 · 13 to tag/.test(b.textContent));
  if (stChip) stChip.click();
  await sleep(200);
  const stSays = [...stBox().querySelectorAll('.st-blocks tbody tr')].map((r) => r.children[2].textContent);
  const stBars = stBox().querySelectorAll('.st-strip rect').length;
  const stAll = [...stBox().querySelectorAll('button')].find((b) => /Confirm the 3 sure blocks/.test(b.textContent));
  if (stAll) stAll.click();
  await sleep(400);
  const stTags = (M.docs.get('golfers/b/sessions/zswing') || {}).tags || [];
  check(!!stChip && stSays.join('|') === 'Full · Sure|½ · Sure|¼ · Sure' && stBars === 13 && stTags.length === 3 && stTags.every((t) => t.src === 'speed') && stTags.map((t) => t.swing + ':' + t.from + '-' + t.to).join(',') === 'Full:0-5,½:6-9,¼:10-12', 'swing-length tagging confirms the sure blocks club speed says, as tags on the session');
  // Sources and pipeline (b77): where the data comes from and what happened to it.
  const dsBox = doc.querySelector('[data-draw="datasrc"]');
  const dsSt = dsBox ? [...dsBox.querySelectorAll('tbody tr')].map((r) => r.children[1].textContent) : [];
  check(dsBox && dsBox.querySelectorAll('.ph-fig').length === 5 && dsSt.length === 8 && dsSt[0] === 'In use' && dsSt.filter((x) => x === 'Waiting').length === 3, 'Your data shows the pipeline figures and each data source as in use, ready or waiting');
  // Session type (b78): drill runs are sessions with Drill Runner or drill tags; the filter applies to every view.
  const stAllN = w.dash.data('imports').data.length;
  w.dash.setParams({stype: 'drill'});
  await sleep(150);
  const stDrill = w.dash.data('imports').data;
  w.dash.setParams({stype: 'range'});
  await sleep(150);
  const stRange = w.dash.data('imports').data;
  w.dash.setParams({stype: 'all'});
  await sleep(150);
  check(stDrill.length + stRange.length === stAllN && stDrill.every((x) => w.WB.isDrillRun(x)) && !stRange.some((x) => w.WB.isDrillRun(x)) && doc.querySelector('select[data-param="stype"]'), 'the Sessions filter splits drill runs from range sessions');
  // This week's plan (b12): the coach picks up to three drills with notes; This week and the Drill Runner use them.
  w.WB.setGolfer('b'); w.WB.setView('drills');
  await sleep(300);
  const wpKey = w.WB.planKey('b').key, wpF = doc.querySelector('[data-draw="weekplan"] form');
  const wpPre = !!wpF && wpF.querySelectorAll('select').length === 3 && !w.WB.weekPlan('b');
  wpF.elements.drill0.value = 'Speed ladder'; wpF.elements.note0.value = 'Max intent, full routine';
  wpF.elements.drill1.value = 'Start-line gate'; wpF.elements.note1.value = '';
  wpF.elements.drill2.value = '';
  wpF.dispatchEvent(new w.Event('submit', {cancelable: true, bubbles: true}));
  await sleep(300);
  const wpDoc = M.docs.get('golfers/b/plans/' + wpKey);
  const chip0 = doc.querySelector('.ph-run-plans .wb-chipbtn');
  const wpRun = chip0 ? /This week’s plan/.test(chip0.textContent) : !!doc.querySelector('.ph-run-block-name');
  w.WB.setView('command');
  await sleep(300);
  const wpCard = doc.querySelector('[data-draw="plan"]');
  check(wpPre && wpDoc && wpDoc.items.length === 2 && wpDoc.items[0].drill === 'Speed ladder' && wpDoc.items[0].note === 'Max intent, full routine' && wpRun && wpCard && /Your plan/.test(wpCard.textContent) && /Note: Max intent, full routine/.test(wpCard.textContent) && /Start-line gate/.test(wpCard.textContent), 'the coach’s weekly plan is saved with its notes and leads This week and the Drill Runner');
  await w.WB.remove('golfers/b/plans/' + wpKey);
  await sleep(150);
  // Equipment tests (b11): two setups' shots side by side, with clear differences called out.
  const eqCols = ['club', 'club_speed', 'ball_speed', 'launch', 'spin', 'carry', 'total', 'offline'];
  const eqRows = [];
  for (let q = 0; q < 8; q++) eqRows.push(['DR', 100 + (q % 3) * 0.4, 145 + (q % 3) * 0.5, 13 + (q % 2) * 0.3, 2500 + (q % 4) * 40, 229 + (q % 3), 248 + (q % 3), (q % 2 ? 4 : -4)]);
  for (let q = 0; q < 8; q++) eqRows.push(['DR', 100 + (q % 3) * 0.4, 148 + (q % 3) * 0.5, 13.5 + (q % 2) * 0.3, 2300 + (q % 4) * 40, 239 + (q % 3), 258 + (q % 3), (q % 2 ? 3 : -3)]);
  await w.WB.save('golfers/b/sessions/zeq', {schema: 2, week: 4, date: '2026-11-25', file: 'gspro-export11-25-26-17-30-00.csv', driver: 'DR', cols: eqCols, shots_json: JSON.stringify(eqRows)});
  w.WB.setView('bag'); w.WB.setMore('bag', true);
  await sleep(400);
  const eqF = doc.querySelector('[data-draw="eqtest"] form');
  eqF.elements.name.value = 'Loft test'; eqF.elements.club.value = 'dr'; eqF.elements.club.dispatchEvent(new w.Event('change'));
  eqF.elements.labelA.value = '10.5°'; eqF.elements.sidA.value = 'zeq'; eqF.elements.fromA.value = '1'; eqF.elements.toA.value = '8';
  eqF.elements.labelB.value = '9°'; eqF.elements.sidB.value = 'zeq'; eqF.elements.fromB.value = '9'; eqF.elements.toB.value = '16';
  eqF.dispatchEvent(new w.Event('submit', {cancelable: true, bubbles: true}));
  await sleep(400);
  const eqKey = [...M.docs.keys()].find((k) => /^golfers\/b\/tests\//.test(k)), eqDoc = eqKey ? M.docs.get(eqKey) : null;
  const eqCard = [...doc.querySelectorAll('[data-draw="eqtest"] .ph-eq')].find((c) => /Loft test/.test(c.textContent));
  const eqCarry = eqCard ? [...eqCard.querySelectorAll('tbody tr')].find((r) => /^Carry \(yd\)/.test(r.children[0].textContent)) : null;
  check(eqDoc && eqDoc.a.from === 1 && eqDoc.b.to === 16 && eqDoc.club === 'dr' && eqCarry && eqCarry.children[1].textContent === '230' && eqCarry.children[2].textContent === '240' && /\+10/.test(eqCarry.children[3].textContent) && /Clear/.test(eqCarry.children[4].textContent) && /Carry up 10 yd with B/.test(eqCard.textContent), 'an equipment test compares two setups side by side and calls out clear differences');
  if (eqKey) await w.WB.remove(eqKey);
  await w.WB.remove('golfers/b/sessions/zeq');
  w.WB.setMore('bag', false);
  await sleep(150);
  await w.WB.remove('golfers/b/sessions/zswing');
  w.WB.setMore('data', false);
  await sleep(150);
  w.WB.setMore('driver', false); w.WB.setView('all');
  await sleep(100);
  // Your week (b85 phase 2): the weekly loop on Home in four steps, each opening its screen.
  const zLoop = doc.querySelector('[data-draw="weekloop"] .ph-loop'), zSteps = zLoop ? [...zLoop.querySelectorAll('.ph-step')] : [];
  check(zSteps.length === 4 && ['Import this week’s sessions', 'See what changed', 'Plan the practice', 'Log rounds and lessons'].every((t, i) => zSteps[i].querySelector('b').textContent === t) && zSteps.every((li) => li.querySelector('button')), 'Home shows the week in four steps, each with a button');
  [...zSteps[1].querySelectorAll('button')][0].click();
  await sleep(150);
  check(w.WB.view() === 'progress', 'See what changed opens Progress');
  w.WB.setView('command');
  await sleep(150);
  // Tables as stacked rows on phones: tables of 4 columns or more get column labels on every cell; narrower ones don't.
  w.WB.setView('bag'); w.WB.setMore('bag', true);
  await sleep(250);
  const bagT = doc.getElementById('bag-table'), bagRow = bagT && bagT.tBodies[0] && bagT.tBodies[0].rows[0];
  const bagHead = bagT ? [...bagT.tHead.rows[0].cells].map((c) => c.textContent.trim()) : [];
  const cmpT = doc.querySelector('[data-draw="compare"] table');
  check(bagT && bagT.classList.contains('ph-stack') && bagRow && bagRow.cells[1].getAttribute('data-label') === bagHead[1] && !bagRow.cells[0].hasAttribute('data-label') && bagRow.getAttribute('role') === 'row' && bagT.getAttribute('role') === 'table' && cmpT && !cmpT.classList.contains('ph-stack'), 'wide tables carry column labels for stacked rows on phones');
  // Bag (b51): landing angle against roll share, a page per club (also opened from the whole bag) with roll if the
  // fairways change, and dated bag changes saved, backed up and removed.
  const bgCols = ['club', 'club_speed', 'ball_speed', 'launch', 'spin', 'carry', 'total', 'offline', 'descent'];
  const bgRun = (club, cs, ball, launch, spin, carry, total, desc) => Array.from({length: 6}, (_, i) => [club, cs + (i % 3) * 0.4, ball + (i % 3) * 0.6, launch, spin + i * 20, carry + (i % 3), total + (i % 3), (i % 2 ? 1 : -1) * (2 + i), desc + (i % 2)]);
  const bgSpan = w.dash.params().bagspan;
  w.dash.setParams({bagspan: 'all'});
  await w.WB.save('golfers/b/sessions/zbag', {schema: 2, week: 4, date: '2026-11-26', file: 'gspro-export11-26-26-18-00-00.csv', driver: 'DR', cols: bgCols, shots_json: JSON.stringify(bgRun('DR', 95, 140, 12, 2500, 220, 245, 38).concat(bgRun('I7', 80, 110, 17, 6500, 155, 165, 46), bgRun('PW', 72, 92, 24, 8800, 115, 119, 50))), fp: 'zbag', src_fp: 'zbag'});
  await sleep(400);
  const bgRoll = doc.querySelector('[data-draw="bagroll"]'), bgClub = doc.querySelector('[data-draw="bagclub"]');
  check(bgRoll && bgRoll.querySelector('svg') && /Landing angle sets the roll/.test(bgRoll.textContent) && /Each 5° steeper landing cuts roll by about \d+ points/.test(bgRoll.textContent), 'the bag sets landing angle against roll share');
  const bgI7 = bgClub && [...bgClub.querySelectorAll('.lab-chip')].find((b) => b.textContent === '7 iron');
  if (bgI7) bgI7.click();
  await sleep(150);
  const bgCard = doc.querySelector('[data-draw="bagclub"] .wb-card'), bgFirm = bgCard && bgCard.querySelector('table.ph-firm');
  check(w.dash.params().bagclub === 'i7' && bgCard && bgCard.querySelector('h3').textContent === '7 iron' && /Carry/.test(bgCard.querySelector('.ph-figs').textContent) && bgFirm && bgFirm.tBodies[0].rows.length === 4 && /Soft/.test(bgFirm.textContent) && /Baked/.test(bgFirm.textContent) && /\(GSPro now\)/.test(bgFirm.textContent),
    'a club’s page shows its figures and its roll if the fairways change');
  const bgOpen = [...doc.querySelectorAll('[data-draw="gapchart"] .wb-gap-open')].find((b) => b.textContent === 'Pitching wedge');
  if (bgOpen) bgOpen.click();
  await sleep(150);
  check(bgOpen && w.dash.params().bagclub === 'pw' && doc.querySelector('[data-draw="bagclub"] .wb-card h3').textContent === 'Pitching wedge', 'tapping a club in the whole bag opens its page');
  const bgForm = doc.querySelector('[data-draw="bagver"] form'), bgIn = bgForm && bgForm.querySelector('input[type="text"]'), bgSel = bgForm && bgForm.querySelector('select'), bgDate = bgForm && bgForm.querySelector('input[type="date"]');
  bgDate.value = '2026-11-20'; bgSel.value = 'i7'; bgIn.value = 'New 7 iron: 1° stronger loft';
  bgForm.dispatchEvent(new w.Event('submit', {cancelable: true, bubbles: true}));
  await sleep(300);
  const bgKey = [...M.docs.keys()].find((k) => /^golfers\/b\/bag\/v/.test(k)), bgDoc = bgKey && M.docs.get(bgKey);
  check(bgDoc && bgDoc.date === '2026-11-20' && bgDoc.club === 'i7' && bgDoc.clubName === '7 iron' && bgDoc.change === 'New 7 iron: 1° stronger loft' && /New 7 iron/.test(doc.querySelector('[data-draw="bagver"]').textContent) && (w.WB.backup().golfers.b.bag || []).some((x) => x.data && x.data.change === bgDoc.change),
    'a bag change is saved with its date and club, listed and kept in the backup');
  const bgRm = [...doc.querySelectorAll('[data-draw="bagver"] button')].find((b) => b.textContent === 'Remove');
  bgRm.click(); await sleep(30); bgRm.click(); await sleep(300);
  check(!M.docs.has(bgKey), 'a bag change can be removed');
  // Yardage ranges (b87): Eki's ranges show in the Bag and can be corrected in Golfer settings.
  await w.WB.save('config/yardages', {schema: 1, note: 'n', by: 'Eki', golfers: {a: {i6: {lo: 145, hi: 155}}, b: {pw: {lo: 100, hi: 110}, dr: {lo: 230, hi: 240, of: 'total'}, i5: {lo: 150, hi: 160, est: true}}}});
  await sleep(250);
  const ysPw = [...doc.querySelectorAll('[data-draw="gapchart"] .wb-gap-row')].find((r) => /Pitching wedge/.test(r.textContent));
  check(ysPw && ysPw.querySelector('.wb-gap-said') && /you said 100–110/.test(ysPw.textContent) && /Dashed box/.test(doc.querySelector('[data-draw="gapchart"]').textContent), 'the Bag shows the yardage range Eki gave next to GSPro’s numbers');
  w.WB.setMode('ingest');
  await sleep(250);
  const ysRow = (k) => doc.querySelector(`[data-draw="yardset"] tr[data-club="${k}"]`), ysIn = (k, f) => ysRow(k).querySelector(`input[name=${f}]`);
  const ysShown = ysRow('pw') && ysIn('pw', 'lo').value === '100' && ysIn('pw', 'hi').value === '110' && /filled in/.test(ysRow('i5').textContent) && !/filled in/.test(ysRow('pw').textContent);
  ysIn('pw', 'lo').value = '120'; ysIn('pw', 'hi').value = '112';
  doc.getElementById('yards-form').dispatchEvent(new w.Event('submit', {cancelable: true, bubbles: true}));
  await sleep(200);
  const ysBad = /shorter distance first/.test(doc.getElementById('yards-msg').textContent) && M.docs.get('config/yardages').golfers.b.pw.hi === 110;
  ysIn('pw', 'lo').value = '100'; ysIn('i5', 'lo').value = '152';
  doc.getElementById('yards-form').dispatchEvent(new w.Event('submit', {cancelable: true, bubbles: true}));
  await sleep(300);
  const ysDoc = M.docs.get('config/yardages'), ysB = ysDoc.golfers.b;
  check(ysShown && ysBad && ysB.pw.lo === 100 && ysB.pw.hi === 112 && ysB.i5.lo === 152 && !ysB.i5.est && ysB.dr.of === 'total' && ysDoc.golfers.a.i6.hi === 155 && ysDoc.note === 'n' && ysDoc.by === 'Eki' && ysDoc.edited, 'Golfer settings corrects a golfer’s yardages and keeps everything else');
  w.WB.setMode('analysis');
  await w.WB.remove('config/yardages');
  await sleep(150);
  await w.WB.remove('golfers/b/sessions/zbag');
  w.dash.setParams({bagspan: bgSpan || 'last4', bagclub: null});
  await sleep(200);
  w.WB.setView('command');
  await sleep(150);
  w.WB.setGolfer('b'); w.WB.setView('all');
  await sleep(150);
  w.WB.setView('all');
  await sleep(120);

  // Speed with many shots (b52): flight-model answers kept by their inputs and handed out as copies, shot charts thinned
  // to 1,000 dots with a note, long chart tables capped at 2,000 rows, and shot records reused while a session is unchanged.
  const LB = w.LAB, th = LB.thin(Array.from({length: 5000}, (_, i) => i));
  check(th.length === 1000 && th[0] === 0 && th[999] === 4999 && th.every((v, i) => i === 0 || v > th[i - 1]) && LB.thin([1, 2, 3]).length === 3 && LB.lo([3, -2, 5]) === -2 && LB.hi([3, -2, 5]) === 5 && LB.med([5, 1, 3, 2]) === 2.5 && LB.med([2, null, 1]) !== undefined, 'thins a long list evenly, in order, keeping both ends');
  const cn0 = {alt: 0, temp: 75, turf: 'normal'}, bf1 = w.BF.best(140, 96, 3.5, cn0), bf2 = w.BF.best(140, 96, 3.5, cn0);
  bf2.launch = -99;
  const sh1 = w.BF.shot(140, 12, 2500, cn0);
  sh1.total = -1;
  check(bf1 !== bf2 && w.BF.best(140, 96, 3.5, cn0).launch === bf1.launch && w.BF.shot(140, 12, 2500, cn0).total > 200, 'keeps flight-model answers and hands out copies');
  const bigCols = ['club', 'club_speed', 'ball_speed', 'launch', 'spin', 'carry', 'total', 'offline', 'hla', 'axis'];
  const big = Array.from({length: 1500}, (_, i) => ['DR', 95 + (i % 7) * 0.3, 138 + (i % 11) * 0.4, 11 + (i % 5) * 0.3, 2500 + (i % 13) * 20, 215 + (i % 9), 238 + (i % 9), ((i % 15) - 7) * 1.5, ((i % 9) - 4) * 0.8, ((i % 13) - 6) * 1.2]);
  await w.WB.save('golfers/b/sessions/zbig', {schema: 2, week: 5, date: '2026-11-27', file: 'gspro-export11-27-26-18-00-00.csv', driver: 'DR', cols: bigCols, shots_json: JSON.stringify(big)});
  await sleep(400);
  w.WB.setGolfer('b'); w.dash.setParams({range: 'all', stype: 'all'}); w.WB.setView('swing');
  await sleep(300);
  const rec1 = (w.dash.data('labshots').data || []).filter((x) => x.sid === 'zbig');
  w.dash.render();
  const rec2 = (w.dash.data('labshots').data || []).filter((x) => x.sid === 'zbig');
  check(rec1.length === 1500 && rec2.length === 1500 && rec1[0] === rec2[0] && rec1[1499] === rec2[1499], 'reuses shot records while a session is unchanged');
  const swb = doc.querySelector('[data-draw="swing"]'), swFigs = swb ? [...swb.querySelectorAll('.lab-fig svg')] : [];
  const swDots = swFigs.map((v) => v.querySelectorAll('g.lab-dot').length), swMax = Math.max(0, ...swDots);
  check(swDots.length >= 3 && swMax === 1000 && /The chart shows 1,000 of 1,5\d\d shots, spread evenly; the numbers use all of them\./.test(swb.textContent) && /across 1,?5\d\d full swings/.test(swb.textContent), 'draws at most 1,000 dots per shot chart and says so');
  const tcard = doc.createElement('div'); tcard.className = 'wb-card';
  const tfig = doc.createElement('div'); tcard.append(tfig); doc.body.append(tcard);
  w.chartTable(tfig, 'Long table', ['A', 'B'], Array.from({length: 2500}, (_, i) => [i, i * 2]));
  const ltBtn = [...tcard.querySelectorAll('.wb-tbar button')].find((b) => b.textContent === 'Table');
  ltBtn.click();
  const ttab = tcard.querySelector('table');
  check(ttab && ttab.tBodies[0].rows.length === 2000 && /first 2,000 of 2,500 rows; Copy as CSV has all/.test(ttab.caption.textContent), 'shows the first 2,000 rows of a long chart table');
  tcard.remove();
  await w.WB.remove('golfers/b/sessions/zbig');
  await sleep(300);

  // Ball flight height families (b79): peak height and landing against the club's typical shot; launch says why.
  w.WB.setView('flight');
  await sleep(250);
  const hfNone = doc.querySelector('[data-draw="flight"] .ph-hfam');
  check(hfNone && /Needs peak height and descent|Needs 6 or more full swings with peak height and descent/.test(hfNone.textContent), 'says height families need peak height and descent');
  const hcols = ['club', 'club_speed', 'ball_speed', 'launch', 'hla', 'spin', 'axis', 'carry', 'total', 'offline', 'peak', 'descent'], hcn = {alt: 0, temp: 75, turf: 'normal'};
  const hmk = (la, sp, i) => { const b = 130 + (i % 5) * 0.5, r = w.BF.shot(b, la, sp, hcn); return ['DR', +(b / 1.44).toFixed(1), b, la, ((i % 5) - 2) * 0.5, sp, ((i % 7) - 3) * 0.6, Math.round(r.carry), Math.round(r.total), ((i % 9) - 4) * 1.5, +r.apex.toFixed(1), +r.land.toFixed(1)]; };
  const hrows = [].concat(
    Array.from({length: 30}, (_, i) => hmk(12 + ((i % 5) - 2) * 0.2, 2500 + ((i % 7) - 3) * 40, i)),
    Array.from({length: 6}, (_, i) => hmk(12.5, 4100 + i * 30, i)),
    Array.from({length: 4}, (_, i) => hmk(19 + i * 0.3, 3400, i)),
    Array.from({length: 4}, (_, i) => hmk(7 + i * 0.2, 2400, i)),
    Array.from({length: 4}, (_, i) => hmk(12, 1250 + i * 20, i)));
  await w.WB.save('golfers/b/sessions/zhf', {schema: 2, week: 5, date: '2026-11-28', file: 'gspro-export11-28-26-18-00-00.csv', driver: 'DR', cols: hcols, peak_unit: 'yd', shots_json: JSON.stringify(hrows)});
  await sleep(400);
  const HFd = w.dash.data('flight').data.hf, hfc = (k) => (HFd.rows.find((r) => r.k === k) || {}).n;
  check(HFd.n === 48 && hfc('stock') === 30 && hfc('balloon') === 6 && hfc('sky') === 4 && hfc('low') === 4 && hfc('knuckle') === 4 && HFd.sel === 'balloon', 'sorts drives into normal height, balloon, sky, low and knuckle');
  const hfCard = doc.querySelector('[data-draw="flight"] .ph-hfam'), hfWhy = hfCard && hfCard.nextElementSibling;
  check(hfCard && hfCard.querySelectorAll('.lab-chip').length === 5 && /Balloon 13% \(6\)/.test(hfCard.textContent) && hfCard.querySelector('svg path') && hfWhy && /^Balloon: 6 shots, 13%/.test(hfWhy.textContent) && /too much spin/.test(hfWhy.textContent) && hfWhy.querySelector('table'), 'shows the height families with the most common one explained');
  [...hfCard.querySelectorAll('.lab-chip')].find((b) => /^Knuckle/.test(b.textContent)).click();
  await sleep(250);
  const hfWhy2 = doc.querySelector('[data-draw="flight"] .ph-hfam').nextElementSibling;
  check(/^Knuckle: 4 shots/.test(hfWhy2.textContent) && /too little spin/.test(hfWhy2.textContent) && /Spin[^]*−1,2\d\d rpm/.test(hfWhy2.textContent), 'a tap on a family explains it against normal height');
  w.LAB.state.hf = null;
  await w.WB.remove('golfers/b/sessions/zhf');
  await sleep(300);

  // Skipped rows are listed with their reason; the last import can be undone in one step.
  w.WB.setMode('ingest');
  await sleep(150);
  P.start('auto', null, [file('fast_2026-11-10.csv', FILES['fast_2026-11-10.csv'] + '\nAverage,,,,\nnot a shot,,,\n')]);
  await sleep(150);
  const rj = doc.querySelector('.wb-rejects summary');
  check(rj && rj.textContent.startsWith('2 rows skipped') && rj.textContent.includes('1 summary row') && rj.textContent.includes('1 no ball speed'), 'lists skipped rows with reasons');
  doc.getElementById('csvcancel').click();
  await sleep(150);
  const ubox = doc.querySelector('[data-draw="undobatch"]'), ub = ubox && ubox.querySelector('button');
  const nS0 = [...M.docs.keys()].filter((k) => k.includes('/sessions/')).length;
  check(ub && ubox.textContent.includes('Last import: ' + nS0 + ' sessions'), 'offers to undo the last import');
  ub.click(); ub.click();
  await sleep(1200);
  check([...M.docs.keys()].filter((k) => k.includes('/sessions/') || k.includes('/raw/')).length === 0, 'undo removes the import’s sessions and original files');

  // Accessibility: every control has a label or a name.
  const unlabeled = [...doc.querySelectorAll('input:not([type=hidden]), select, textarea')].filter((e) => !e.closest('label') && !e.getAttribute('aria-label') && !(e.id && doc.querySelector('label[for="' + e.id + '"]')));
  const nameless = [...doc.querySelectorAll('button')].filter((b) => !(b.textContent.trim() || b.getAttribute('aria-label')));
  if (unlabeled.length || nameless.length) console.log('A11Y', unlabeled.map((e) => e.outerHTML.slice(0, 120)).join(' || '), '##', nameless.map((b) => b.outerHTML.slice(0, 120)).join(' || '));
  check(unlabeled.length === 0 && nameless.length === 0, 'every control has a label or a name');

  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);

})();
