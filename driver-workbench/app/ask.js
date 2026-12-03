/* Ask bar (backlog b36, FR-18; design package §3): ten questions in plain words, answered from the same numbers the
   views show. An answer is a card: the finding as a headline, one to three sentences with numbers, an optional small
   table, and a button that opens the view. Questions are matched by their words, so "how far does my 7 iron carry" or
   "when does Iva get to 260" work too; a golfer named in the question is picked. A question it doesn't know lists the
   ten. A question the ten don't cover goes to Claude with the views' own numbers (askfree.js, b80); without Claude in
   this view, the ten are listed. */
(function () {
  'use strict';
  if (!window.WB || !window.dash) return;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const icon = (id) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#' + id); s.append(u); return s; };
  const ok = (name) => { const d = dash.data(name); return d && d.status === 'ok' ? d.data : null; };
  const r0 = (v) => String(Math.round(v)), f1 = (v) => v.toFixed(1);
  const sgn = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(d);
  const rpm = (v) => Math.round(v).toLocaleString('en-US');
  const pct = (v) => (isNum(v) ? Math.round(v * 100) + '%' : '—');
  const s_ = (n) => (n === 1 ? '' : 's');
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const listOf = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const fmtDay = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'}) : ''; };

  const QUESTIONS = [
    'How far am I from 260?',
    'When will I reach 260?',
    'What changed with the driver this week?',
    'Why do my drives miss?',
    'What should we practice next?',
    'How far is my ½ sand wedge?',
    'How much does my 7-iron roll?',
    'Are my yardages calibrated?',
    'What keeps going wrong in tournaments?',
    'Compare the two golfers.',
  ];

  /* Reading a question: golfers named, club, swing length, and which of the ten it is. */
  const NUMW = {two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9};
  const norm = (q) => String(q || '').toLowerCase().replace(/¼/g, ' 1/4 ').replace(/½/g, ' 1/2 ').replace(/¾/g, ' 3/4 ').replace(/[‘’]/g, "'").replace(/[?!.,;:()"“”]/g, ' ').replace(/\s+/g, ' ').trim();
  function lenOf(t) {
    if (/(^|[^\d])3\/4($|[^\d])|three[ -]?quarter/.test(t)) return '¾';
    if (/(^|[^\d])1\/4($|[^\d])|\bquarter\b/.test(t)) return '¼';
    if (/(^|[^\d])1\/2($|[^\d])|\bhalf\b/.test(t)) return '½';
    if (/\bfull\b/.test(t)) return 'Full';
    return null;
  }
  function clubOf(t0) {
    const t = t0.replace(/\b(two|three|four|five|six|seven|eight|nine)\b/g, (m) => NUMW[m]);
    let m;
    if (/\b(driver|dr|drives?|tee shots?)\b/.test(t)) return 'dr';
    if ((m = t.match(/\b([2-9])\s*-?\s*(?:w|wood)s?\b/))) return 'w' + m[1];
    if ((m = t.match(/\b([2-9])\s*-?\s*(?:h|hy|hyb|hybrid)s?\b/))) return 'h' + m[1];
    if ((m = t.match(/\b([2-9])\s*-?\s*(?:i|iron)s?\b/))) return 'i' + m[1];
    if (/\b(pw|pitching wedge|pitching)\b/.test(t)) return 'pw';
    if (/\b(gw|aw|gap wedge|approach wedge)\b/.test(t)) return 'gw';
    if (/\b(sw|sand wedge|sand)\b/.test(t)) return 'sw';
    if (/\b(lw|lob wedge|lob)\b/.test(t)) return 'lw';
    if ((m = t.match(/\b(4[4-9]|5\d|6[0-4])\s*(?:°|deg|degree)/))) return 'x' + m[1];
    return null;
  }
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function golfersIn(t) { return WB.golfers().filter((g) => g.name && new RegExp('(^|[^a-z0-9])' + esc(norm(g.name)) + '($|[^a-z0-9])').test(t)); }
  function intentOf(t, club, named) {
    if (named.length >= 2 || /\bcompare\b|\bgolfers\b|\bversus\b|\bvs\b|\bside by side\b|\bboth\b|\bwho is (longer|ahead|better)\b/.test(t)) return 'golfers';
    if (/\b260\b|\bgoal\b/.test(t)) return /\bwhen\b|\breach|\bget to\b|\bhow long\b|\bhow many weeks\b|\bdate\b|\bon track\b/.test(t) ? 'when' : 'far';
    if (/\bcalibrat|\btrust|\baccura|\bspin check\b|\bmisread/.test(t)) return 'calib';
    if (/\btournament|\bcompetition|\bgoing wrong\b|\bon the course\b|\bmy rounds?\b|\bscor(e|ing)\b/.test(t)) return 'tourn';
    if (/\broll/.test(t)) return 'roll';
    if (/\bchang|\bdifferen|\bthis week\b|\blast week\b|\bwhat'?s new\b|\bimprov(ed|ing)\b/.test(t)) return 'changed';
    if (/\bmiss|\bslice|\bhook|\bpush|\bpull|\bspray|\bcurv|\boffline\b|\bstraight|\bfairway/.test(t)) return 'miss';
    if (/\bpractice|\bwork on\b|\bdrills?\b|\bfocus\b|\bnext\b/.test(t)) return 'practice';
    if (/\bhow far\b|\bcarr|\byardage|\bdistance|\bhow long\b|\bgapp?ing\b|\bgaps?\b/.test(t) || club) return 'carry';
    return null;
  }
  function parse(q) {
    const t = norm(q), named = golfersIn(t), club = clubOf(t);
    return {t, named, club, len: lenOf(t), intent: intentOf(t, club, named)};
  }
  WB.askParse = parse;

  /* With Claude here, a typed question goes to the ten only when every word in it is one the ten use (question words,
     their topics, clubs, swing lengths, measures and golfers' names); anything more ("over the season", "when it's
     cold", "best drive") goes to Claude, which also sees the ten answers. A tapped question is always one of the ten. */
  const KNOWN = new Set(('a an the is are am was were be been being do does did i me my mine we our us you your she her hers he him his they their ' +
    'it its this that these those what whats how why when where which who will would can could should shall may might of in on at to for from with by ' +
    'about and or so than then get gets getting going go goes has have had there s now still yet up just really please tell show give much many ' +
    '260 goal reach reaching track weeks week date long compare golfers both versus vs side longer ahead better calibrated calibrate calibration trust trusted ' +
    'accurate accuracy spin check misread misreads tournament tournaments competition competitions wrong course round rounds score scores scoring ' +
    'roll rolls rolling change changed changes changing different difference differences new improve improved improving miss misses missing slice slicing ' +
    'hook hooking push pushing pull pulling spray spraying curve curves curving offline straight fairway fairways practice practicing work drill drills ' +
    'focus next far carry carries carrying yardage yardages distance distances gap gaps gapping hit hits hitting swing swings full half quarter three ' +
    'quarters keeps keep happen happens happening off line left right our driver drive drives dr wood woods hybrid hybrids iron irons wedge wedges ' +
    'pitching approach sand lob pw gw sw lw aw tee shot shots club clubs yards yard yds mph speed ball smash launch total degree degrees deg two four five ' +
    'six seven eight nine 1 2 3 4 5 6 7 8 9 1/2 1/4 3/4 typical average usually normally').split(' '));
  function plain(q) {
    let t = norm(q);
    WB.golfers().forEach((g) => { if (g.name) t = t.replace(new RegExp('(^|[^a-z0-9])' + esc(norm(g.name)) + "(?:'s)?(?=$|[^a-z0-9])", 'g'), '$1 '); });
    return t.replace(/'s\b/g, '').split(/[\s-]+/).filter(Boolean).every((w) => KNOWN.has(w) || /^(4[4-9]|5\d|6[0-4])(°|deg)?$/.test(w));
  }
  WB.askPlain = plain;

  /* Club names for any key, also for clubs the golfer has no shots with yet. */
  function clubName(key) {
    const n = typeof WB.clubName === 'function' ? WB.clubName(key) : null;
    if (n && n !== key) return n;
    let m;
    if (key === 'dr') return 'Driver';
    if ((m = /^w(\d)$/.exec(key))) return m[1] + ' wood';
    if ((m = /^h(\d)$/.exec(key))) return m[1] + ' hybrid';
    if ((m = /^i(\d)$/.exec(key))) return m[1] + ' iron';
    if ((m = /^x(\d+)$/.exec(key))) return m[1] + '° wedge';
    return {pw: 'Pitching wedge', gw: 'Gap wedge', sw: 'Sand wedge', lw: 'Lob wedge'}[key] || key;
  }
  const lname = (key) => clubName(key).replace(/^[A-Z][a-z]/, (x) => x.toLowerCase());

  const wait = () => ({title: 'Loading the numbers…', lines: [], wait: true});
  const none = (title, line, view, extra) => Object.assign({title, lines: line ? [line] : [], view: view || null}, extra || {});

  /* The ten answers. Each returns {title, lines, table, view, anchor, prep}. */
  const A = {
    far() {
      const q = ok('goals');
      if (!q) return wait();
      if (q.median === null) return none('No counted drives in the last two weeks', 'The gap to 260 is measured on a typical drive over the last two weeks (normal full drives, not drill shots). Import a driver session to see it.', 'data');
      const h = WB.viewHeadline('command');
      const L = q.gap > 0 && typeof WB.levers === 'function' ? WB.levers(q.gap) : null;
      const tr = ok('trust'), spinPending = tr && tr.spin !== 'ok';
      const lines = [`A typical drive goes ${r0(q.median)} yards: the middle of ${q.n} drive${s_(q.n)} in the last two weeks, counted at sea level on medium-firm fairways${q.provisional ? '; it may move until there are 30' : ''}.`];
      let table = null;
      if (L) {
        const top = [['strike', L.strike], ['launch and spin', L.launch], ['speed', L.speed]].sort((a, b) => b[1] - a[1])[0];
        lines.push(`The model puts about ${r0(top[1])} of the ${r0(q.gap)} yards on ${top[0]}${spinPending ? '; launch and spin stay an estimate until the spin check passes' : ''}.`);
        table = {head: ['Path to 260', 'Yards'], rows: [['Now', r0(q.median)], ['Strike to a 1.48 smash', '+' + r0(L.strike)], ['Best launch and spin', '+' + r0(L.launch)], ['Speed', '+' + r0(L.speed)], ['Goal', '260']], num: [1]};
      }
      return {title: h ? h.title : `${r0(q.gap)} yards to 260`, lines, table, view: 'command', anchor: '#ruler'};
    },
    when() {
      const q = ok('goals');
      if (!q) return wait();
      if (q.median === null) return none('No counted drives yet', 'The trend needs weeks with 5 drives or more. Import driver sessions to see it.', 'data');
      const h = WB.viewHeadline('progress');
      const lines = [`Now ${r0(q.median)} yards: a typical drive over the last two weeks (${q.n} drive${s_(q.n)}).`];
      if (isNum(q.slope)) lines.push(`The trend is ${sgn(q.slope, 1)} yards a week, through each week’s typical drive (weeks with 5 or more drives).`);
      else lines.push(`The trend needs four weeks with 5 drives or more; there ${q.series.length === 1 ? 'is' : 'are'} ${q.series.length} so far.`);
      const rows = q.series.slice(-6).map(([w, m]) => ['Week ' + WB.wk(w), r0(m)]);
      return {title: h ? h.title : `${r0(q.median)} yards now`, lines, table: rows.length ? {head: ['Week', 'Median total (yd)'], rows, num: [1]} : null, view: 'progress'};
    },
    changed(p) {
      const im = ok('imports');
      if (!im || typeof WB.compareClub !== 'function') return wait();
      const key = p.club || 'dr', nm = lname(key);
      const C = WB.compareClub(im, {key, name: clubName(key)}, undefined, undefined, false);
      if (!C.b) return none(`No ${nm} shots in this date range`, 'Widen the date range at the top, or import a session with this club.', 'progress');
      if (C.a === C.b) return none(`Only one week of ${nm} shots so far`, `Week ${WB.wk(C.b)} has ${C.nB} shot${s_(C.nB)}. A second week makes the comparison.`, 'progress');
      const plain = (r) => { const l = r.label.replace(/\s*\([^)]*\)$/, ''); return r.share ? 'Share ' + l.charAt(0).toLowerCase() + l.slice(1).replace(/^at /, 'at the ') : l; };
      const unit = (r) => (r.share ? '' : r.unit === '°' ? '°' : r.unit ? ' ' + r.unit : '');
      const fx = (v, d) => (d === 0 ? Math.round(v).toLocaleString('en-US') : v.toFixed(d));
      const val = (r, v) => (!isNum(v) ? '—' : r.share ? Math.round(v * 100) + '%' : fx(v, r.d) + unit(r));
      const chg = (r) => (r.share ? sgn(r.dv * 100, 0) + ' points' : (r.dv > 0 ? '+' : r.dv < 0 ? '−' : '±') + fx(Math.abs(r.dv), r.d) + unit(r));
      const rows = C.rows.filter((r) => isNum(r.a) && isNum(r.b));
      /* A change that rounds to nothing at the shown precision isn't headlined, even when it passes the noise test. */
      const zero = (r) => (r.share ? Math.round(Math.abs(r.dv) * 100) === 0 : Number(Math.abs(r.dv).toFixed(r.d)) === 0);
      const real = rows.filter((r) => r.real === true && !zero(r));
      const lines = [`Week ${WB.wk(C.b)} (${C.nB} shot${s_(C.nB)}) against week ${WB.wk(C.a)} (${C.nA} shot${s_(C.nA)}). A change is real when it is at least twice its standard error.`];
      const better = real.filter((r) => r.dir === 'better').map((r) => plain(r).toLowerCase()), worse = real.filter((r) => r.dir === 'worse').map((r) => plain(r).toLowerCase());
      if (better.length || worse.length) lines.push([better.length ? `Better: ${listOf(better)}.` : '', worse.length ? `Worse: ${listOf(worse)}.` : ''].filter(Boolean).join(' '));
      let title;
      if (real.length) { const r = real[0]; title = `${cap(nm)} ${plain(r).toLowerCase()} is ${r.dv > 0 ? 'up' : 'down'} ${chg(r).replace(/^[+−±]/, '')} this week` + (real.length > 1 ? `, with ${real.length - 1} more real change${s_(real.length - 1)}` : ''); }
      else title = `Nothing changed with the ${nm} beyond the shot-to-shot noise this week`;
      return {title, lines, table: {head: ['Measure', 'Week ' + WB.wk(C.a), 'Week ' + WB.wk(C.b), 'Change'], rows: rows.map((r) => [r.label.replace(/\s*\([^)]*\)$/, ''), val(r, r.a), val(r, r.b), chg(r) + (r.real === true && !zero(r) ? (r.dir === 'better' ? ' · better' : r.dir === 'worse' ? ' · worse' : ' · real') : '')]), num: [1, 2, 3]},
        view: 'progress', anchor: '#compare', prep: () => { const pc = WB.pickedClub(); dash.setParams({cmp_a: '', cmp_b: '', club: key === 'dr' && !pc ? 'all' : key}); }};
    },
    miss(p) {
      const all = ok('labshots'), X = window.LAB;
      if (!all || !X) return wait();
      const key = p.club || 'dr', nm = lname(key);
      const cw = (Number(dash.params().corridor) > 0 ? Number(dash.params().corridor) : 30) / 2;
      const sh = all.filter((s) => s.key === key && s.used && s.hla !== null && s.axis !== null && (s.swing === null || s.swing === 'Full'));
      if (sh.length < 6) return none(`Not enough full ${nm} swings with start line and curve yet`, `Ball flight needs 6 in this date range; there ${sh.length === 1 ? 'is' : 'are'} ${sh.length}.`, 'flight');
      const cnt = {};
      sh.forEach((s) => { const k = X.patternOf(s); cnt[k] = (cnt[k] || 0) + 1; });
      const miss = Object.entries(cnt).filter(([k]) => k !== 'straight-straight').sort((a, b) => b[1] - a[1]);
      const off = sh.filter((s) => X.fin(s.offline)), inC = off.filter((s) => Math.abs(s.offline) <= cw);
      const fair = off.length ? ` ${Math.round(inC.length / off.length * 100)}% land inside the ${cw * 2}-yard fairway.` : '';
      if (!miss.length) return {title: `Every ${nm} shot starts and curves on line`, lines: [`${sh.length} full ${nm} swings in this date range, all within ±2° of start and ±3° of curve.${fair}`], view: 'flight', prep: () => { X.state.club = key; X.state.pat = null; }};
      const [pat, n] = miss[0], selSh = sh.filter((s) => X.patternOf(s) === pat), name = X.PNAME[pat];
      const lines = [`${n} of ${sh.length} full ${nm} swings in this date range fit this pattern.${fair} Directions assume a right-handed golfer.`];
      let table = null;
      if (selSh.length >= 3 && inC.length >= 3) {
        const M = (a, k) => X.med(a.map((s) => s[k]).filter(X.fin));
        const dAx = M(selSh, 'axis') - M(inC, 'axis'), dH = M(selSh, 'hla') - M(inC, 'hla'), cat = (sh[0] && sh[0].cat) || 'wood', dp = X.dplane(key, cat);
        const a1 = (v) => Math.abs(v).toFixed(1);
        if (X.fin(dAx) && X.fin(dH)) lines.push(`They curve ${a1(dAx)}° more to the ${dAx < 0 ? 'left' : 'right'} than shots in the fairway, which points to a face about ${a1(dAx / dp.k)}° more ${dAx < 0 ? 'closed' : 'open'} to the path, and start ${a1(dH)}° further ${dH < 0 ? 'left' : 'right'}. Face and path are inferred from the ball (±1.5°) until the monitor sends club data.`);
        const U = [['hla', 'Start line', '°', 1], ['axis', 'Curve (spin axis)', '°', 1], ['launch', 'Launch', '°', 1], ['spin', 'Spin', ' rpm', 0], ['smash', 'Smash', '', 2]];
        const fm = (v, u, d) => (X.fin(v) ? (d === 0 ? rpm(v) : v.toFixed(d)) + u : '—');
        table = {head: ['Median', 'In the fairway', name], rows: U.map(([k, l, u, d]) => [l, fm(M(inC, k), u, d), fm(M(selSh, k), u, d)]), num: [1, 2]};
      }
      return {title: `${name} is the most common ${nm} miss: ${Math.round(n / sh.length * 100)}% of shots`, lines, table, view: 'flight', prep: () => { X.state.club = key; X.state.pat = pat; }};
    },
    practice() {
      const d = ok('drills');
      if (!d) return wait();
      const rx = d.rx.slice(0, 3), best = d.eff.find((e) => e.verdict === 'Worked');
      const worked = best ? `${best.name} worked: ${best.metric.split(',')[0].toLowerCase()} from ${best.dp === 0 ? r0(best.a) : best.a.toFixed(best.dp)} to ${best.dp === 0 ? r0(best.b) : best.b.toFixed(best.dp)}.` : '';
      if (!rx.length) return {title: 'Nothing urgent in the latest data', lines: [worked || 'Keep the stock routine, and tag drill blocks (or use the Drill Runner) so the Drill studio can check what works.'], view: 'drills'};
      const lines = [`From what the latest sessions flag${d.rx.length > 3 ? `; ${d.rx.length - 3} more wait` : ''}. The top ${rx.length === 1 ? 'one goes' : rx.length + ' go'} on next week’s plan.`];
      if (worked) lines.push(worked);
      return {title: `Next up: ${listOf(rx.map((r, i) => (i ? r.name.charAt(0).toLowerCase() + r.name.slice(1) : r.name)))}`, lines, table: {head: ['Drill', 'Why'], rows: rx.map((r) => [r.name, r.why || ''])}, view: 'drills'};
    },
    carry(p) {
      const P = ok('partials'), B = ok('bag');
      if (!P || !B) return wait();
      if (!p.club) {
        const cl = B.clubs.filter((c) => isNum(c.carry)).sort((a, b) => a.order - b.order);
        if (!cl.length) return none('No club shots in this date range yet', 'Import a GSPro session to see carry by club.', 'data');
        return {title: 'Name a club and a swing length', lines: ['For example: how far is my ½ sand wedge, or how far does my 7-iron carry. Carry by club for now:'],
          table: {head: ['Club', 'Carry', 'Total', 'Shots'], rows: cl.map((c) => [c.name, r0(c.carry), isNum(c.total) ? r0(c.total) : '—', String(c.n_used)]), num: [1, 2, 3]}, view: 'bag'};
      }
      const key = p.club, nm = lname(key), L = p.len || 'Full', label = L === 'Full' ? 'full' : L;
      const cells = P.cells.filter((c) => c.key === key && c.n >= 1), cell = cells.find((c) => c.len === L);
      const book = cells.length ? {head: ['Swing', 'Carry (yd)', 'Spread', 'Shots'], rows: cells.map((c) => [c.len, isNum(c.mean) ? r0(c.mean) : '—', isNum(c.sd) ? '±' + f1(c.sd) : '—', String(c.n)]), num: [1, 2, 3]} : null;
      if (cell && cell.n >= 3 && isNum(cell.sd)) {
        const sug = cell.n - cell.tagged;
        const lines = [`${cell.n} shots in this date range: ${cell.tagged} tagged with the swing length${sug ? `, ${sug} suggested from club speed` : ''}. The target is 3 yards of spread${cell.sd <= 3 ? ', and this is inside it' : ''}.`];
        if (isNum(cell.roll)) lines.push(`It rolls about ${r0(cell.roll)}% of its total${isNum(cell.launch) ? `; launch ${f1(cell.launch)}°` : ''}${isNum(cell.spin) ? `, spin ${rpm(cell.spin)} rpm` : ''}.`);
        return {title: `The ${label} ${nm} carries ${r0(cell.mean)} yards, ±${f1(cell.sd)}`, lines, table: book, view: 'partials'};
      }
      if (L !== 'Full') {
        const have = cell ? cell.n : 0, full = P.ok.slice().sort((a, b) => b.mean - a.mean);
        const table = book || (full.length ? {head: ['Club and swing', 'Carry (yd)', 'Spread', 'Shots'], rows: full.map((c) => [`${c.len === 'Full' ? 'Full' : c.len} ${lname(c.key)}`, r0(c.mean), '±' + f1(c.sd), String(c.n)]), num: [1, 2, 3]} : null);
        return none(have ? `Only ${have} ${label} ${nm} shot${s_(have)} so far` : `No ${label} ${nm} shots yet`, `The yardage book needs 3 shots a swing length. Tag the swing length on wedge blocks, or run the wedge clock ladder in the Drill Runner.${!book && full.length ? ' What the book has so far:' : ''}`, 'partials', {table});
      }
      const b = B.clubs.find((c) => c.key === key);
      if (!b || !isNum(b.carry)) return none(`No ${nm} shots in these sessions`, 'Widen the date range, or import a session with this club.', 'bag');
      return {title: `The ${nm} carries ${r0(b.carry)} yards on average` + (isNum(b.total) ? `, ${r0(b.total)} total` : ''),
        lines: [`${b.n_used} counted shot${s_(b.n_used)} over ${b.sessions} session${s_(b.sessions)}${isNum(b.carry_sd) ? `; carry spread ±${f1(b.carry_sd)} yards` : ''}.`], table: book, view: 'bag', anchor: '#clubs', prep: () => dash.setParams({club: key})};
    },
    roll(p) {
      const B = ok('bag');
      if (!B) return wait();
      const cl = B.clubs.filter((c) => isNum(c.carry) && isNum(c.total)).sort((a, b) => a.order - b.order);
      const table = cl.length ? {head: ['Club', 'Carry', 'Roll', 'Landing'], rows: cl.map((c) => [c.name, r0(c.carry), r0(c.total - c.carry), isNum(c.descent) ? r0(c.descent) + '°' : '—']), num: [1, 2, 3]} : null;
      if (!p.club) {
        if (!cl.length) return none('No carry and total in these sessions yet', 'Roll is GSPro’s total minus carry.', 'bag');
        const most = cl.slice().sort((a, b) => (b.total - b.carry) - (a.total - a.carry))[0];
        return {title: `The ${lname(most.key)} rolls the most: ${r0(most.total - most.carry)} yards`, lines: ['Roll is GSPro’s total minus carry, and depends on the fairway firmness set in GSPro. Name a club to see one.'], table, view: 'bag'};
      }
      const key = p.club, nm = lname(key), b = B.clubs.find((c) => c.key === key);
      if (!b || !isNum(b.carry)) return none(`No ${nm} shots in these sessions`, 'Widen the date range, or import a session with this club.', 'bag');
      if (!isNum(b.total)) return none(`GSPro’s total isn’t in these ${nm} sessions`, 'Roll is total minus carry, so files without a Total column can’t show it.', 'bag');
      const roll = b.total - b.carry;
      const lines = [`Carry ${r0(b.carry)} and total ${r0(b.total)} yards, from ${b.n_used} counted shot${s_(b.n_used)} over ${b.sessions} session${s_(b.sessions)}.`];
      if (isNum(b.descent)) lines.push(`It lands at ${r0(b.descent)}° of descent; steeper landings roll less. Roll also follows the fairway firmness set in GSPro.`);
      return {title: `The ${nm} rolls about ${r0(roll)} yards: ${r0(roll / b.total * 100)}% of its total`, lines, table, view: 'bag', anchor: '#clubs', prep: () => dash.setParams({club: key})};
    },
    calib() {
      const rows = ok('spincheck');
      if (!rows) return wait();
      if (!rows.length) return none('No clubs to check yet', 'The spin check needs shots with spin from the driver, 3 wood, 7 iron, pitching wedge or sand wedge.', 'calib');
      const h = WB.viewHeadline('calib');
      return {title: h ? h.title : 'Spin check', lines: [h ? h.sub.replace(/\s*The four-step check is below\.$/, '') : '', 'GSPro’s carry depends on spin, so carry is trusted when spin reads inside its band. Checks against an outdoor laser come later (the range test).'].filter(Boolean),
        table: {head: ['Club', 'Median spin', 'Typical band', 'Reads'], rows: rows.map((r) => [r.club, rpm(r.spin) + ' rpm', `${rpm(r.lo)}–${rpm(r.hi)}`, r.reads]), num: [1, 2]}, view: 'calib'};
    },
    tourn(p) {
      const g = WB.golfer(), kind = /tournament|competition/.test(p.t) ? 'Tournament' : null, where = kind ? 'tournament' : '';
      if (typeof WB.roundPatterns !== 'function') return wait();
      const P = WB.roundPatterns(g, kind);
      if (P === null) return wait();
      if (!P.rounds.length) return none(kind ? 'No tournament rounds in this date range' : 'No rounds in this date range', 'Save rounds in the Round journal with hole-by-hole scores, or import notes from a phone.', 'rounds');
      const n = P.rounds.length, bad = P.verdicts.bad;
      const lines = [`${n} ${where ? where + ' ' : ''}round${s_(n)} in this date range, ${P.holes} with hole-by-hole scores.`];
      if (bad.length > 1) lines.push(bad.slice(1, 3).join(' '));
      const st = P.stats, ot = P.otherStats;
      if (kind && st && ot && isNum(st.toPar) && isNum(ot.toPar)) lines.push(`Tournaments average ${sgn(st.toPar, 1)} to par per 18 holes, against ${sgn(ot.toPar, 1)} in other rounds.`);
      const R = [['To par per 18', (x) => sgn(x.toPar, 1)], ['Fairways', (x) => pct(x.fairways)], ['Greens', (x) => pct(x.gir)], ['Putts per 18', (x) => (isNum(x.putts) ? f1(x.putts) : '—')], ['Three-putts per 18', (x) => (isNum(x.three) ? f1(x.three) : '—')], ['Doubles or worse per 18', (x) => f1(x.doubles)]];
      const table = st ? (kind ? {head: ['', 'Tournaments', 'Other rounds'], rows: R.map(([l, f]) => [l, f(st), ot ? f(ot) : '—']), num: [1, 2]} : {head: ['', 'All rounds'], rows: R.map(([l, f]) => [l, f(st)]), num: [1]}) : null;
      const title = bad.length ? bad[0].replace(/\.$/, '') : `Nothing stands out across ${n} ${where ? where + ' ' : ''}round${s_(n)} yet`;
      if (!bad.length) lines.push(P.holes ? 'More rounds with hole-by-hole scores and ratings bring out the patterns.' : 'Hole-by-hole scores and ratings bring out the patterns.');
      return {title, lines: lines.slice(0, 3), table, view: 'rounds', anchor: '#patterns'};
    },
    golfers() {
      const list = WB.golfers();
      if (list.length < 2) return none('Only one golfer so far', 'Add a second golfer on the import station to compare.', 'data');
      if (typeof importWeeksOf !== 'function' || typeof mergeWeeks !== 'function') return wait();
      const target = Number(dash.params().smash_target);
      const cols = list.map((g) => {
        const r = WB.rawFor(g.id);
        if (!r || r.typed === null || r.imports === null) return {g, loading: true};
        const weeks = mergeWeeks(r.typed, importWeeksOf(r.imports, target));
        return {g, last: weeks.length ? weeks[weeks.length - 1] : null};
      });
      if (cols.some((c) => c.loading)) return wait();
      const have = cols.filter((c) => c.last);
      if (have.length < 2) return none('Only one golfer has driver weeks so far', 'Each golfer needs a week of driver shots, imported or typed.', 'command');
      /* Lead with the best measure both golfers have in their latest week: carry, total, ball speed, then club speed. */
      const BY = [
        [(l) => l.carry, (a, b, d) => `${a} carries the driver ${r0(d)} yard${s_(Math.round(d))} farther than ${b}`, (a, b, v) => `${a} and ${b} carry the driver about the same: ${r0(v)} yards`, 1],
        [(l) => l.total, (a, b, d) => `${a} hits the driver ${r0(d)} yard${s_(Math.round(d))} farther in total than ${b}`, (a, b, v) => `${a} and ${b} hit the driver about the same total: ${r0(v)} yards`, 1],
        [(l) => l.ball_speed, (a, b, d) => `${a} has ${f1(d)} mph more driver ball speed than ${b}`, (a, b, v) => `${a} and ${b} have about the same driver ball speed: ${f1(v)} mph`, 0.5],
        [(l) => l.club_speed, (a, b, d) => `${a} swings the driver ${f1(d)} mph faster than ${b}`, (a, b, v) => `${a} and ${b} swing the driver at about the same speed: ${f1(v)} mph`, 0.5],
      ];
      const by = BY.find(([f]) => have.filter((c) => isNum(f(c.last))).length >= 2);
      if (!by) return none('The golfers’ latest weeks have no driver numbers in common', 'Import a driver session for each golfer.', 'command');
      const ranked = have.filter((c) => isNum(by[0](c.last))).sort((a, b) => by[0](b.last) - by[0](a.last));
      const [x, y] = ranked, d = by[0](x.last) - by[0](y.last);
      const title = d >= by[3] ? by[1](x.g.name, y.g.name, d) : by[2](x.g.name, y.g.name, by[0](x.last));
      const sm = (c) => (isNum(c.last.club_speed) && isNum(c.last.ball_speed) && c.last.club_speed ? c.last.ball_speed / c.last.club_speed : null);
      const lines = [`Each golfer’s latest week: ${have.map((c) => `${c.g.name} week ${WB.wk(c.last.week)}${c.last.date ? ` (${fmtDay(c.last.date)})` : ''}`).join(', ')}.${by !== BY[0] ? ' Carry isn’t in both, so this compares what is.' : ''}`];
      if (by !== BY[3] && isNum(x.last.club_speed) && isNum(y.last.club_speed)) lines.push(`Club speed ${f1(x.last.club_speed)} against ${f1(y.last.club_speed)} mph${isNum(sm(x)) && isNum(sm(y)) ? `; smash ${sm(x).toFixed(2)} against ${sm(y).toFixed(2)}` : ''}.`);
      const R = [['Club speed (mph)', (l) => l.club_speed, 1], ['Ball speed (mph)', (l) => l.ball_speed, 1], ['Smash', (l) => (l.club_speed && isNum(l.ball_speed) ? l.ball_speed / l.club_speed : null), 2], ['Launch (°)', (l) => l.launch, 1], ['Spin (rpm)', (l) => l.spin, 0], ['Carry (yd)', (l) => l.carry, 0], ['Total (yd)', (l) => l.total, 0]];
      const cell = (c, f, dd) => { if (!c.last) return '—'; const v = f(c.last); return isNum(v) ? (dd === 0 ? rpm(v) : v.toFixed(dd)) : '—'; };
      return {title, lines, table: {head: ['Driver, latest week'].concat(cols.map((c) => c.g.name)), rows: R.map(([l, f, dd]) => [l].concat(cols.map((c) => cell(c, f, dd)))), num: cols.map((_, i) => i + 1)}, view: 'command', anchor: '[data-draw="compare"]'};
    },
  };

  /* The question being answered; the card is recomputed on every redraw, so it follows the golfer and the filters. */
  const S = {q: null, sig: '', scroll: false, free: false};
  const FREE = () => (WB.askFree && WB.askFree.ready() ? WB.askFree : null);
  function answerFor(q) {
    const p = parse(q), F = FREE();
    if (S.free && WB.askFree) { const c = WB.askFree.card(q); if (c) return c; }
    if (!p.intent) {
      if (F) return {title: 'Ask Claude about this?', lines: ['It isn’t one of the ten questions below. Claude can answer it from the same numbers the screens show.'], free: 'idle', list: true};
      return {title: 'Here are the questions I can answer so far', lines: ['Tap one, or ask it in your own words. Any club works for the carry and roll questions, and naming a golfer picks them.'], list: true};
    }
    if (p.intent !== 'golfers' && !WB.golfer()) return none('Pick a golfer at the top first', '', null);
    try { return Object.assign({intent: p.intent}, A[p.intent](p)); } catch (e) { console.error('ask', e); return none('That answer couldn’t be worked out', 'Try another question, or open the view.', null); }
  }
  function ask(text, fromList) {
    const q = String(text || '').trim().slice(0, 200);
    if (!q) return;
    const p = parse(q);
    if (p.intent !== 'golfers' && p.named.length === 1) { const cur = WB.golfer(); if (!cur || cur.id !== p.named[0].id) WB.setGolfer(p.named[0].id); }
    S.q = q; S.sig = ''; S.scroll = true;
    if (WB.askFree) WB.askFree.stop();
    S.free = !!FREE() && (!p.intent || (!fromList && !plain(q)));
    const inp = document.getElementById('ask-q');
    if (inp && inp.value !== q) inp.value = q;
    if (S.free) WB.askFree.start(q);
    dash.redraw('askanswer');
  }
  /* The same question to Claude: from a card of the ten, or again with fresh numbers. */
  function askClaude(again) {
    if (!S.q || !FREE()) return;
    S.free = true; S.sig = '';
    WB.askFree.start(S.q, again);
  }
  WB.ask = ask;
  WB.askQuestions = QUESTIONS.slice();
  WB.askAnswers = A;
  function close() { if (WB.askFree) WB.askFree.stop(); S.q = null; S.sig = ''; S.free = false; dash.redraw('askanswer'); }

  function chips(box, small) {
    const wrap = el('div', 'ph-askchips' + (small ? ' sm' : ''));
    QUESTIONS.forEach((q) => { const b = el('button', 'wb-chipbtn', q); b.type = 'button'; b.addEventListener('click', () => ask(q, true)); wrap.append(b); });
    box.append(wrap);
  }

  dash.draw('askanswer', (box) => {
    if (!S.q) { if (box.firstChild) box.replaceChildren(); S.sig = ''; return; }
    const a = answerFor(S.q), g = WB.golfer();
    const who = a.list || a.intent === 'golfers' || !g ? '' : g.name + ' · ';
    const sig = JSON.stringify([S.q, who, a.title, a.lines, a.table, a.view, !!a.list, a.free || '', a.note || '', !!FREE()]);
    if (sig === S.sig && box.firstChild) return;
    S.sig = sig;
    box.replaceChildren();
    const top = el('div', 'ph-ans-top'), qp = el('p', 'ph-ans-q');
    qp.append(icon('i-ask'), el('span', '', who + S.q));
    const x = el('button', 'ph-ans-x');
    x.type = 'button'; x.setAttribute('aria-label', 'Close the answer'); x.append(icon('i-x'));
    x.addEventListener('click', close);
    top.append(qp, x);
    box.append(top);
    const h = el('h2', 'ph-ans-h', a.title);
    h.tabIndex = -1;
    box.append(h);
    (a.lines || []).filter(Boolean).slice(0, 3).forEach((t) => box.append(el('p', 'ph-ans-p', t)));
    if (a.table && a.table.rows.length) {
      const wrap = el('div', 'wb-scroll'), t = el('table', 'wb-table ph-ans-t'), th = el('thead'), hr = el('tr'), tb = el('tbody');
      const num = new Set(a.table.num || []);
      a.table.head.forEach((c, i) => { const e = el('th', i === 0 || !num.has(i) ? 'wb-l' : '', c); e.scope = 'col'; hr.append(e); });
      th.append(hr);
      a.table.rows.forEach((r) => { const tr = el('tr'); r.forEach((c, i) => tr.append(el(i === 0 ? 'th' : 'td', i === 0 ? 'wb-l' : num.has(i) ? '' : 'wb-wrap', String(c)))); tr.firstChild.scope = 'row'; tb.append(tr); });
      t.append(th, tb); wrap.append(t); box.append(wrap);
    }
    if (a.note) box.append(el('p', 'wb-note ph-ans-note', a.note));
    if (a.free === 'asking') box.classList.add('ph-ans-busy'); else box.classList.remove('ph-ans-busy');
    if (a.list) chips(box, true);
    const F = FREE();
    let crow = null;
    if (F && !a.wait && a.free !== 'asking') {
      const lbl = a.free === 'other' ? `Ask Claude about ${g ? g.name : 'this golfer'}` : a.free === 'idle' ? 'Ask Claude' : a.free ? 'Ask again' : 'Ask Claude instead';
      const b = el('button', 'wb-btn wb-btn-sm ph-ans-claude', lbl);
      b.type = 'button';
      b.addEventListener('click', () => askClaude(a.free === 'done' || a.free === 'error'));
      crow = el('div', 'wb-actions');
      crow.append(b);
      box.append(crow);
    }
    if (a.view) {
      const acts = el('div', 'wb-actions'), go = el('button', 'wb-btn wb-btn-main', 'Open ' + (WB.viewName ? WB.viewName(a.view) : a.view));
      go.type = 'button';
      go.addEventListener('click', () => {
        if (typeof a.prep === 'function') { try { a.prep(); } catch (e) { console.error(e); } }
        close();
        WB.setView(a.view);
        const t = a.anchor ? document.querySelector(a.anchor) : null;
        if (t && WB.reveal) WB.reveal(t);
        setTimeout(() => { const e = a.anchor ? document.querySelector(a.anchor) || t : document.getElementById('top'); if (e && e.scrollIntoView) e.scrollIntoView({block: 'start'}); }, 80);
      });
      if (crow) crow.prepend(go);
      else { acts.append(go); box.append(acts); }
    }
    if (S.scroll) {
      S.scroll = false;
      if (box.scrollIntoView) box.scrollIntoView({block: 'nearest'});
      const ae = document.activeElement;
      if (!ae || ae === document.body || box.closest('main') && !ae.closest('#ask-form')) h.focus({preventScroll: true});
    }
  });

  dash.draw('askchips', (box) => { if (!box.firstChild) chips(box, false); });

  /* The Ask field in the top bar. */
  function wire() {
    const f = document.getElementById('ask-form'), inp = document.getElementById('ask-q'), dl = document.getElementById('ask-list');
    if (!f || !inp || f.dataset.wired) return;
    f.dataset.wired = '1';
    if (dl && !dl.firstChild) QUESTIONS.forEach((q) => { const o = document.createElement('option'); o.value = q; dl.append(o); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      ask(inp.value);
      try { if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) inp.blur(); } catch (err) { /* keep focus */ }
    });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.q) { close(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
