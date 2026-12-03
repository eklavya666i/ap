/* Ask in your own words (b80, FR-18). A question the ten answers don't cover goes to Claude with the views' own numbers:
   a sheet built from the same calculations the screens show (the ten answers, every club's numbers, the driver week by
   week, height families, partial-shot yardages, the plan, coaching, rounds and sessions), plus one tool that gives any
   club week by week. Claude answers in the card's shape: the finding, one to three sentences, an optional table and the
   screen to open. Numbers about the golfer come only from the sheet; when it can't answer, it says what is missing.
   Answers are checked and trimmed before they are shown, set as text, and not stored. Tournament rounds still in
   progress stay out (Rule 4.3a(3)). Without Claude in this view, the ten questions are listed as before. */
(function () {
  'use strict';
  if (!window.WB || !window.dash) return;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const ok = (name) => { const d = dash.data(name); return d && d.status === 'ok' ? d.data : null; };
  const X = window.LAB;
  const med = (a) => (X ? X.med(a) : null);
  const sd = (a) => (X ? X.sd(a) : null);
  const vals = (a, k) => a.map((s) => s[k]).filter(isNum);
  const r = (v, d) => (isNum(v) ? Math.round(v * Math.pow(10, d || 0)) / Math.pow(10, d || 0) : null);
  const str = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');

  /* Screens Claude may point to, with what lives there. */
  const VIEWS = {
    command: 'This week: the gap to 260, its levers, insights and the weekly digest',
    progress: 'Progress: the 260 goal tracker, trend, milestones, history and week against week',
    driver: 'Driver: speed needed for 260, dispersion, launch and spin window, driver sessions',
    flight: 'Ball flight: start-line and curve patterns, height families (balloon, sky, low, knuckle)',
    swing: 'Swing and strike: face and path, delivery consistency, launch against spin',
    bag: 'Bag: every club’s carry, total, roll and gaps, bag changes and equipment tests',
    partials: 'Partial shots: the wedge yardage book by swing length',
    drills: 'Drill studio: what each drill changed, this week’s plan, the drill library',
    rounds: 'Round journal: rounds, hole notes and what keeps going wrong',
    coach: 'Coaching: lessons, cues, drills and homework from the coaches',
    calib: 'Simulator check: the spin check, the flight model fitted to GSPro, drift and data health',
    data: 'Your data: sessions, imports and the data audit',
  };

  let sample = null, override = null;
  (async () => {
    try { sample = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('sample') : null; } catch (e) { sample = null; }
    dash.redraw('askanswer');
  })();
  const fn = () => override || sample;

  /* Each club's full swings in the date range: medians, spreads, the fairway share, its most common miss and, with peak
     height and descent, its height families. */
  function clubsOf(lab, cw) {
    const by = new Map();
    lab.forEach((s) => { if (!s.used || (s.swing && s.swing !== 'Full')) return; const c = by.get(s.key) || {key: s.key, name: s.name, order: s.order, sh: []}; c.sh.push(s); by.set(s.key, c); });
    return [...by.values()].filter((c) => c.sh.length >= 3).sort((a, b) => a.order - b.order).map((c) => {
      const S = c.sh, off = S.filter((s) => isNum(s.offline)), both = S.filter((s) => isNum(s.carry) && s.carry > 0 && isNum(s.total) && s.total >= s.carry);
      const o = {club: c.name, shots: S.length, carry_yd: r(med(vals(S, 'carry'))), total_yd: r(med(vals(S, 'total'))), carry_spread_yd: r(sd(vals(S, 'carry')), 1),
        offline_spread_yd: r(sd(vals(S, 'offline')), 1), in_fairway_pct: off.length ? Math.round(off.filter((s) => Math.abs(s.offline) <= cw).length / off.length * 100) : null,
        ball_speed_mph: r(med(vals(S, 'ball_speed')), 1), club_speed_mph: r(med(vals(S, 'club_speed')), 1), smash: r(med(vals(S, 'smash')), 2), launch_deg: r(med(vals(S, 'launch')), 1),
        spin_rpm: r(med(vals(S, 'spin'))), peak_yd: r(med(vals(S, 'peak')), 1), landing_deg: r(med(vals(S, 'descent'))), roll_share_pct: both.length ? r(med(both.map((s) => (s.total - s.carry) / s.total * 100))) : null};
      const pat = S.filter((s) => s.hla !== null && s.axis !== null);
      if (pat.length >= 6 && X) {
        const cnt = {};
        pat.forEach((s) => { const k = X.patternOf(s); cnt[k] = (cnt[k] || 0) + 1; });
        const miss = Object.entries(cnt).filter(([k]) => k !== 'straight-straight').sort((a, b) => b[1] - a[1])[0];
        o.straight_pct = Math.round((cnt['straight-straight'] || 0) / pat.length * 100);
        if (miss) o.most_common_miss = `${X.PNAME[miss[0]]} ${Math.round(miss[1] / pat.length * 100)}%`;
      }
      if (typeof WB.heightFamilies === 'function') {
        const H = WB.heightFamilies(S);
        if (H.rows) o.height_families_pct = Object.fromEntries(H.rows.map((x) => [x.k === 'stock' ? 'normal' : x.k, Math.round(x.share)]));
      }
      Object.keys(o).forEach((k) => { if (o[k] === null) delete o[k]; });
      return o;
    });
  }

  /* The ten answers, as the card would show them. */
  function answers() {
    const A = WB.askAnswers, P = WB.askParse;
    if (!A || !P) return [];
    const base = P(''), out = [];
    (WB.askQuestions || []).forEach((q) => {
      const p = P(q);
      if (!p.intent || !A[p.intent]) return;
      try {
        const a = A[p.intent](Object.assign({}, base, p));
        if (!a || a.wait) return;
        const o = {question: q, answer: str(a.title, 200), detail: (a.lines || []).map((x) => str(x, 400)).filter(Boolean)};
        if (a.table && a.table.rows && a.table.rows.length) o.table = [a.table.head].concat(a.table.rows.slice(0, 12));
        out.push(o);
      } catch (e) { /* that answer is left out */ }
    });
    return out;
  }

  function facts(g) {
    const p = dash.params(), cw = (Number(p.corridor) > 0 ? Number(p.corridor) : 30) / 2, today = new Date().toISOString().slice(0, 10);
    const lab = ok('labshots') || [];
    const F = {
      today,
      golfer: {name: g.name, program_start: g.start || null, program_week_now: typeof WB.programWeek === 'function' ? WB.programWeek(g.id, today) : null, typical_driver_ball_speed_mph: isNum(g.ball) ? g.ball : null},
      filters: {date_range: p.range === 'all' ? 'all weeks' : `the last ${p.range} weeks`, sessions: p.stype === 'drill' ? 'drill blocks only' : p.stype === 'range' ? 'range work without drills' : 'all sessions', carry: p.cview === 'sea' ? 'restated at sea level' : 'as hit', fairway_width_yd: cw * 2},
      definitions: 'Typical means the median. The 260 goal is the median total of normal full drives over the last two weeks, at sea level on medium-firm fairways, provisional under 30 drives. Weeks are program weeks. A miss starts more than 2° off line or curves more than 3°.',
    };
    const q = ok('goals');
    if (q && q.median !== null) {
      F.goal_260 = {typical_drive_total_yd: r(q.median), drives_last_2_weeks: q.n, provisional: !!q.provisional, gap_yd: r(q.gap), previous_2_weeks_yd: r(q.prevMedian), trend_yd_per_week: r(q.slope, 1), weeks_to_260_at_trend: isNum(q.eta) ? q.eta : null,
        club_speed_needed_mph: r(q.speedFor, 1), target_smash: q.smT, long_and_straight_pct: isNum(q.ls) ? Math.round(q.ls * 100) : null, weekly_typical_total_yd: (q.weeks || []).slice(-10).map((w) => ['week ' + WB.wk(w.week), r(w.median), w.n])};
      if (q.gap > 0 && typeof WB.levers === 'function') { const L = WB.levers(q.gap); if (L) F.goal_260.gap_by_lever_yd = {strike_to_target_smash: r(L.strike), best_launch_and_spin: r(L.launch), speed: r(L.speed)}; }
    }
    F.answers = answers();
    F.clubs = clubsOf(lab, cw);
    const cv = ok('csvweeks');
    if (cv && cv.length) F.driver_by_week = cv.slice(-12).map((w) => ({week: WB.wk(w.week), date: w.date, drives: w.n_used, club_speed_mph: w.club_speed, ball_speed_mph: w.ball_speed, smash: w.smash_device, launch_deg: w.launch, spin_rpm: w.spin, carry_avg_yd: w.carry, total_avg_yd: w.total, offline_spread_yd: w.sd_offline, at_target_smash_pct: w.pct_target}));
    const P = ok('partials');
    if (P && P.cells) F.partial_yardages = P.cells.filter((c) => c.n >= 1).map((c) => ({club: c.name, swing: c.len, shots: c.n, carry_yd: r(c.mean, 1), spread_yd: r(c.sd, 1)}));
    const YS = typeof WB.statedYards === 'function' ? WB.statedYards() : null, said = YS && YS[g.id];
    if (said && typeof yardText === 'function') { const o = {}; Object.keys(said).forEach((k) => { const t = yardText(said[k]); if (t) o[k] = t; }); if (Object.keys(o).length) F.yardages_stated_by_the_coach = o; }
    try {
      const plan = typeof WB.planOf === 'function' ? WB.planOf(g) : [];
      const wp = typeof WB.weekPlan === 'function' ? WB.weekPlan(g.id, today) : null;
      F.practice = {suggested: (plan || []).slice(0, 4).map((x) => ({drill: x.name, why: str(x.why, 200), expect: str(x.expect, 160)})), this_weeks_plan: wp ? wp.items.slice(0, 8).map((x) => ({drill: str(x.drill, 80), note: str(x.note, 200)})) : []};
    } catch (e) { /* no plan */ }
    if (typeof WB.coachLessons === 'function') {
      const L = WB.coachLessons(g).filter((l) => l.data && l.data.insights).sort((a, b) => String(b.data.date).localeCompare(String(a.data.date))).slice(0, 4);
      if (L.length) F.coaching = L.map((l) => { const i = l.data.insights, done = new Set(Array.isArray(l.data.done) ? l.data.done : []); return {date: l.data.date, coach: str(l.data.coach, 40) || `${l.data.area} coach`, summary: str(i.summary, 400), cues: (i.cues || []).slice(0, 5).map((c) => str(c, 120)), open_homework: (i.homework || []).filter((h, k) => !done.has(k)).slice(0, 4).map((h) => str(h.task, 160))}; });
    }
    const rs = typeof WB.roundsFor === 'function' ? WB.roundsFor(g.id) : null;
    if (rs && rs.length) {
      F.rounds = rs.filter((x) => x.data && x.data.live !== true).sort((a, b) => String(b.data.date).localeCompare(String(a.data.date))).slice(0, 6).map((x) => {
        const H = Array.isArray(x.data.holes) ? x.data.holes.filter((h) => h && isNum(h.score)) : [], sc = H.reduce((t, h) => t + h.score, 0), par = H.reduce((t, h) => t + (isNum(h.par) ? h.par : 0), 0);
        return {date: x.data.date, kind: str(x.data.kind, 30), course: str(x.data.course, 60), holes: H.length, score: H.length ? sc : null, to_par: H.length && par ? sc - par : null};
      });
    }
    const sr = ok('sessionrows');
    if (sr && sr.length) F.latest_sessions = sr.slice(0, 8).map((s) => ({date: s.date, week: Number.isInteger(s.week) ? WB.wk(s.week) : null, shots: s.n_all, clubs: (s.clubs || []).slice(0, 8).map((c) => `${c.club} ${c.n}`).join(', ')}));
    const t = ok('trust');
    if (t) F.monitor = {ball_data: t.ball, spin: t.spin === 'ok' ? 'good' : t.spin === 'check' ? 'waits on the spin check' : 'missing', club_data: t.club};
    return F;
  }

  /* The tool: one club week by week in the date range. */
  function clubWeeks(g, name) {
    const lab = ok('labshots') || [], want = String(name || '').trim().toLowerCase();
    const P = WB.askParse ? WB.askParse(want) : null;
    const pick = lab.find((s) => s.name.toLowerCase() === want) || (P && P.club ? lab.find((s) => s.key === P.club) : null);
    if (!pick) throw new Error(`No ${name} shots in this date range. Clubs with shots: ${[...new Set(lab.map((s) => s.name))].join(', ')}.`);
    const by = new Map();
    lab.forEach((s) => { if (s.key !== pick.key || !s.used || (s.swing && s.swing !== 'Full') || !Number.isInteger(s.week)) return; const a = by.get(s.week) || []; a.push(s); by.set(s.week, a); });
    const weeks = [...by.keys()].sort((a, b) => a - b).slice(-26).map((w) => {
      const S = by.get(w);
      return {week: WB.wk(w), shots: S.length, carry_yd: r(med(vals(S, 'carry'))), total_yd: r(med(vals(S, 'total'))), ball_speed_mph: r(med(vals(S, 'ball_speed')), 1), launch_deg: r(med(vals(S, 'launch')), 1), spin_rpm: r(med(vals(S, 'spin'))), peak_yd: r(med(vals(S, 'peak')), 1), offline_spread_yd: r(sd(vals(S, 'offline')), 1)};
    });
    return {club: pick.name, golfer: g.name, weeks};
  }

  /* What Claude returns is checked and trimmed before it is shown. */
  const NUMCELL = /^[−+±-]?[\d,.]+\s*(%|°|yd|yds|yards|mph|rpm)?$/;
  function clean(o) {
    if (typeof o === 'string') { try { const m = o.match(/\{[\s\S]*\}/); o = m ? JSON.parse(m[0]) : null; } catch (e) { o = null; } }
    o = o && typeof o === 'object' ? o : {};
    const title = str(o.title, 140);
    const lines = (Array.isArray(o.lines) ? o.lines : typeof o.lines === 'string' ? [o.lines] : []).map((x) => str(x, 420)).filter(Boolean).slice(0, 3);
    let table = null;
    if (o.table && Array.isArray(o.table.head) && Array.isArray(o.table.rows)) {
      const head = o.table.head.slice(0, 5).map((x) => str(String(x), 40));
      const rows = o.table.rows.filter(Array.isArray).slice(0, 8).map((row) => head.map((_, i) => str(row[i] === null || row[i] === undefined ? '' : String(row[i]), 60)));
      if (head.length >= 2 && rows.length) table = {head, rows, num: head.map((_, i) => i).filter((i) => i > 0 && rows.every((x) => x[i] === '' || NUMCELL.test(x[i])))};
    }
    const view = typeof o.view === 'string' && VIEWS[o.view] ? o.view : null;
    if (!title && !lines.length) return null;
    return {title: title || 'Claude’s answer', lines, table, view};
  }

  /* One question at a time; a new one or closing the card stops the last. */
  const S = {cur: null};
  const keyOf = (q, g) => q + '|' + (g ? g.id : '');
  async function start(q, again) {
    const g = WB.golfer(), s = fn();
    if (!g || !s) return false;
    if (S.cur && S.cur.ctrl && S.cur.status === 'asking') S.cur.ctrl.abort();
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const cur = {key: keyOf(q, g), q, gid: g.id, name: g.name, status: 'asking', step: `Reading ${g.name}’s numbers…`, ans: null, err: '', at: null, ctrl};
    S.cur = cur;
    const step = (t) => { if (S.cur === cur) { cur.step = t; dash.redraw('askanswer'); } };
    dash.redraw('askanswer');
    try {
      const data = facts(g);
      let json = JSON.stringify(data);
      if (json.length > 30000) { delete data.latest_sessions; delete data.coaching; json = JSON.stringify(data); }
      const prompt = [
        'You answer questions in Pin High, an app that follows a junior golfer’s golf simulator practice (GSPro range sessions) toward a 260-yard driver.',
        `The question comes from ${g.name}’s coach.`,
        'Rules:',
        '- For anything about this golfer, use only the numbers in DATA or from the club_by_week tool. Never invent or estimate a number that is not there.',
        '- If DATA can’t answer the question, say so plainly in the title and say which data or screen would answer it.',
        '- General golf explanations are fine when asked; keep them short and say they are general.',
        `- Write plainly and briefly in English. Use the golfer’s name (${g.name}). Units: yards, mph, degrees, rpm.`,
        '- For "view", pick the screen where the numbers live: ' + Object.entries(VIEWS).map(([k, v]) => `${k} (${v})`).join('; ') + '.',
        'Return JSON only: {"title": "the finding in under 12 words", "lines": ["one to three short sentences with the key numbers"], "table": null or {"head": ["column names"], "rows": [["cells as text"]]} with at most 8 rows and 5 columns, "view": "a screen id" or null}.',
        'DATA:',
        json,
        'QUESTION: ' + q,
      ].join('\n');
      const tools = [{
        name: 'club_by_week',
        description: `Week-by-week numbers for one club of ${g.name} in the selected date range: shots, typical carry, total, ball speed, launch, spin, peak height, and offline spread. Use it for questions about how a club changed over time.`,
        inputSchema: {type: 'object', properties: {club: {type: 'string', description: 'The club as named in DATA.clubs, such as "Driver", "7 iron" or "Pitching wedge"'}}, required: ['club']},
        execute: (input) => { const c = input && input.club; step(`Reading the ${String(c || 'club').slice(0, 30)} week by week…`); return clubWeeks(g, c); },
      }];
      const opts = {modelTier: 'default', tools};
      if (ctrl) opts.signal = ctrl.signal;
      if (again) opts.cache = false;
      step('Claude is reading the numbers…');
      const raw = typeof s.json === 'function' ? await s.json(prompt, opts) : (await s(prompt, opts)).text;
      if (S.cur !== cur) return true;
      const a = clean(raw);
      if (!a) throw Object.assign(new Error('empty'), {code: 'empty'});
      cur.ans = a; cur.status = 'done'; cur.at = new Date();
    } catch (e) {
      if (S.cur !== cur) return true;
      const code = e && e.code;
      if (ctrl && ctrl.signal.aborted) { cur.status = 'cancelled'; } else {
        if (code === 'not_granted' && !override) sample = null;
        cur.status = 'error';
        cur.err = code === 'rate_limited' ? 'Too many questions just now. Try again in a minute.' : code === 'not_granted' ? 'Asking Claude isn’t allowed in this view.' : 'Claude couldn’t answer that just now. Try again, or pick a question below.';
      }
    }
    dash.redraw('askanswer');
    return true;
  }
  function stop() { if (S.cur && S.cur.ctrl && S.cur.status === 'asking') S.cur.ctrl.abort(); S.cur = null; }

  /* The card for a question: the answer, or where it stands. */
  function card(q) {
    const g = WB.golfer(), c = S.cur;
    if (!c || c.q !== q || !g) return null;
    if (c.gid !== g.id) return {title: `Ask again for ${g.name}`, lines: [`That answer was about ${c.name}.`], free: 'other'};
    if (c.status === 'asking') return {title: 'Asking Claude…', lines: [c.step], free: 'asking'};
    if (c.status === 'done') {
      const t = c.at ? c.at.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}) : '';
      return Object.assign({}, c.ans, {free: 'done', note: `Claude’s answer from ${c.name}’s numbers in this date range${t ? ', ' + t : ''}. Check anything important on the screen it points to.`});
    }
    if (c.status === 'error') return {title: c.err, lines: [], free: 'error', list: true};
    return null;
  }

  WB.askFree = {
    ready: () => !!fn(),
    start, stop, card,
    facts: (g) => facts(g || WB.golfer()),
    clubWeeks: (name) => clubWeeks(WB.golfer(), name),
    clean,
    /* Tests and the desktop app can hand in their own Claude call. */
    useSample: (f) => { override = typeof f === 'function' ? f : null; dash.redraw('askanswer'); },
  };
})();
