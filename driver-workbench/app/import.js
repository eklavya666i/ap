/* GSPro import station. Files are read on this device and split into sessions by date. Each session is sorted to a golfer by
   club speed (or goes to the golfer whose card it was dropped on), sessions where both golfers hit are split shot by shot,
   sessions already saved are skipped, and every club and shot is kept for history. The analysis uses the driver. */
(function () {
  'use strict';
  const MAX_BYTES = 20 * 1024 * 1024, MAX_ROWS = 100000, MAX_KEEP = 800, MAX_FILES = 300, NEAR = 6;
  const S = {mode: 'auto', golfer: null, files: [], club: null, units: 'auto', sessions: [], choice: {}, week: null, busy: false, reading: 0};

  const FIELDS = [
    ['club', ['club', 'clubname', 'clubtype', 'clubs', 'clubid']],
    ['shotno', ['shot', 'shotno', 'shotnumber', 'shotid', 'no', 'num', 'number', 'id', 'index', 'globalshotnumber']],
    ['date', ['date', 'datetime', 'time', 'timestamp', 'shottime', 'datetimeutc', 'sessiondate', 'rounddate']],
    ['ball_speed', ['ballspeed', 'ballspd', 'ballvelocity', 'speedball', 'bs']],
    ['club_speed', ['clubspeed', 'clubheadspeed', 'clubspd', 'chs', 'clubheadspd', 'swingspeed', 'cs', 'headspeed']],
    ['smash', ['smashfactor', 'smash', 'efficiency', 'smachfactor']],
    ['launch', ['vla', 'launchangle', 'launch', 'verticallaunchangle', 'verticallaunch', 'launchv', 'launchvertical', 'la', 'launchanglev']],
    ['hla', ['hla', 'launchdirection', 'horizontallaunchangle', 'horizontallaunch', 'direction', 'launchh', 'launchhorizontal', 'startdirection']],
    ['spin', ['totalspin', 'spin', 'spinrate', 'totalspinrate', 'ballspin']],
    ['back', ['backspin', 'backspinrate']],
    ['side', ['sidespin', 'sidespinrate']],
    ['axis', ['spinaxis', 'axis', 'spintilt', 'spinaxistilt']],
    ['carry', ['carry', 'carrydistance', 'carrydist', 'carryyards']],
    ['total', ['total', 'totaldistance', 'totaldist', 'totalyards', 'distance']],
    ['offline', ['offline', 'carryoffline', 'lateral', 'carrylateral', 'lateraldistance', 'carrydeviation', 'deviation', 'carryside', 'side', 'offlinecarry', 'carrydeviationdistance']],
    ['peak', ['peakheight', 'apex', 'height', 'maxheight', 'apexheight', 'peak']],
    ['descent', ['descentangle', 'landingangle', 'descent', 'landangle']],
    ['attack', ['aoa', 'attackangle', 'angleofattack', 'attack']],
    ['path', ['path', 'clubpath', 'swingpath']],
    ['face', ['facetotarget', 'faceangle', 'face', 'clubface', 'facetotgt']],
    ['f2p', ['facetopath', 'ftp']],
    ['dyn_loft', ['dynamicloft', 'dynloft', 'loft', 'deliveredloft']],
  ];
  const SYN = new Map();
  FIELDS.forEach(([f, names]) => names.forEach((n) => SYN.set(n, f)));
  const SPEEDS = ['ball_speed', 'club_speed'], DISTS = ['carry', 'total', 'offline', 'peak'];
  const NAMES = {club_speed: 'club speed', ball_speed: 'ball speed', smash: 'smash', launch: 'launch (VLA)', hla: 'direction (HLA)', spin: 'spin', back: 'back spin', side: 'side spin', axis: 'spin axis', carry: 'carry', total: 'total', offline: 'offline', peak: 'peak height', descent: 'descent angle', attack: 'attack angle', path: 'club path', face: 'face to target', f2p: 'face to path', dyn_loft: 'dynamic loft', club: 'club', shotno: 'shot number', date: 'date'};
  const pad2 = WB.pad2, median = WB.median;

  function detectDelim(line) {
    const c = {',': 0, ';': 0, '\t': 0};
    let q = false;
    for (const ch of line) { if (ch === '"') q = !q; else if (!q && ch in c) c[ch]++; }
    if (c['\t'] > c[','] && c['\t'] >= c[';']) return '\t';
    return c[';'] > c[','] ? ';' : ',';
  }
  /* Rows as trimmed cells, each with its original line so the source can be kept beside the parsed shots. */
  function splitRows(text, d) {
    const rows = [];
    let row = [], cell = '', q = false, start = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === d) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        const end = i;
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = ''; rows.push({c: row, raw: text.slice(start, end)}); row = []; start = i + 1;
        if (rows.length > MAX_ROWS) break;
      } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push({c: row, raw: text.slice(start)}); }
    return rows.map((r) => ({c: r.c.map((x) => x.trim()), raw: r.raw})).filter((r) => r.c.some((x) => x !== ''));
  }
  function normHeader(h) {
    let b = String(h || '').replace(/[\[(][^\])]*[\])]/g, ' ').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!SYN.has(b)) {
      const t = b.replace(/(mph|kmh|kph|kmt|mps|ms|yds|yd|yards|meters|metres|m|ft|feet|deg|degrees|rpm)$/, '');
      if (SYN.has(t)) b = t;
    }
    return b;
  }
  function speedUnit(t) {
    t = String(t || '').toLowerCase();
    if (/mph|mi\/h/.test(t)) return 'mph';
    if (/km\/?h|kph|km\/t|kmh/.test(t)) return 'kmh';
    if (/m\/s|mps|\bms\b/.test(t)) return 'ms';
    return null;
  }
  function distUnit(t) {
    t = String(t || '').toLowerCase();
    if (/\byds?\b|yards?/.test(t)) return 'yd';
    if (/\bft\b|feet/.test(t)) return 'ft';
    if (/\bm\b|meters?|metres?/.test(t)) return 'm';
    return null;
  }
  function toNum(s, dec) {
    if (s === null || s === undefined) return null;
    let t = String(s).trim().replace(/−/g, '-');
    if (!t || /^(-|—|n\/?a|null|nan|none)$/i.test(t)) return null;
    let sign = 1;
    let m = t.match(/^(.*?\d.*?)\s*([LR])$/i);
    if (m) { t = m[1]; if (m[2].toUpperCase() === 'L') sign = -1; }
    m = t.match(/^([LR])\s*(.*\d.*)$/i);
    if (m) { t = m[2]; if (m[1].toUpperCase() === 'L') sign = -1; }
    const re = dec === ',' ? /[+-]?\d[\d.]*(?:,\d+)?/ : /[+-]?\d[\d,]*(?:\.\d+)?|[+-]?\.\d+/;
    const hit = t.match(re);
    if (!hit) return null;
    let n = hit[0];
    n = dec === ',' ? n.replace(/\./g, '').replace(',', '.') : n.replace(/,/g, '');
    const v = Number(n);
    return isFinite(v) ? v * sign : null;
  }
  function isDriver(c) { return /^(dr|driver|1w|w1|d|drv|1 wood|wood 1|1-wood)$/i.test(String(c).trim()) || /driver/i.test(String(c)); }
  /* Club speed of a club as a share of driver speed, from tour averages; null when the label isn't a known club. */
  function clubRatio(label) {
    const c = String(label || '').toLowerCase().replace(/[\s_-]+/g, '');
    if (isDriver(label)) return 1;
    let m;
    if ((m = c.match(/^(\d)(?:w|wood)$/) || c.match(/^w(\d)$/))) return {2: 0.97, 3: 0.955, 4: 0.94, 5: 0.925, 7: 0.9, 9: 0.885}[m[1]] || 0.92;
    if ((m = c.match(/^(\d)(?:h|hy|hyb|hybrid)$/) || c.match(/^h(\d)$/))) return 0.89 - 0.01 * (Number(m[1]) - 3);
    if ((m = c.match(/^(\d)(?:i|iron)$/) || c.match(/^i(\d)$/))) return Math.max(0.74, 0.87 - 0.0183 * (Number(m[1]) - 3));
    if (/^(pw|p|pitchingwedge|pitching)$/.test(c)) return 0.74;
    if (/^(gw|aw|uw|gapwedge|approachwedge)$/.test(c)) return 0.72;
    if (/^(sw|sandwedge)$/.test(c)) return 0.7;
    if (/^(lw|lobwedge)$/.test(c)) return 0.68;
    if ((m = c.match(/^(\d{2})(?:°|deg)?$/)) && Number(m[1]) >= 44 && Number(m[1]) <= 64) return 0.74 - (Number(m[1]) - 46) * 0.004;
    return null;
  }
  function fmtDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseDate(s) {
    s = String(s || '').trim();
    let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return m[1] + '-' + pad2(m[2]) + '-' + pad2(m[3]);
    m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + pad2(m[1]) + '-' + pad2(m[2]); }
    if (!/[a-z]{3}|\d{1,2}:\d{2}/i.test(s)) return null;
    const t = Date.parse(s);
    return isFinite(t) ? fmtDate(new Date(t)) : null;
  }
  function nameDate(name) {
    const s = String(name || '');
    let m = s.match(/gspro[-_ ]?export[-_ ]?(\d{2})-(\d{2})-(\d{2})(?:\D|$)/i);
    if (m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) return `20${m[3]}-${m[1]}-${m[2]}`;
    m = s.match(/(20\d{2})[-_.]?(\d{2})[-_.]?(\d{2})/);
    if (m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/(\d{1,2})[-_.](\d{1,2})[-_.](20\d{2})/);
    if (m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) return `${m[3]}-${pad2(m[1])}-${pad2(m[2])}`;
    return null;
  }

  function parse(text) {
    text = String(text || '').replace(/^﻿/, '');
    if (!text.trim()) return {error: 'The file is empty.'};
    const firstLines = text.slice(0, 20000).split(/\r?\n/).slice(0, 12);
    const delim = detectDelim(firstLines.find((l) => l.trim()) || '');
    const rows = splitRows(text, delim);
    let hi = -1, map = null;
    for (let r = 0; r < Math.min(rows.length, 12); r++) {
      const m = {};
      rows[r].c.forEach((h, k) => { const nh = normHeader(h), f = SYN.get(nh); if (f && (m[f] === undefined || nh === 'globalshotnumber')) m[f] = k; });
      if (m.ball_speed !== undefined && Object.keys(m).length >= 3) { hi = r; map = m; break; }
    }
    if (hi < 0) return {error: 'No ball-speed column found. Is this a GSPro shot export?'};
    const header = rows[hi].c, headerRaw = rows[hi].raw;
    let start = hi + 1, unitRow = null, unitRaw = '';
    const nxt = rows[start] ? rows[start].c : null;
    if (nxt) {
      const filled = nxt.filter((c) => c !== '');
      const textOnly = filled.filter((c) => !/\d/.test(c) || /^\[.*\]$/.test(c));
      if (filled.length && textOnly.length / filled.length > 0.6 && filled.some((c) => /mph|deg|rpm|yds?|m\/s|km\/h|°|\[/.test(c.toLowerCase()))) { unitRow = nxt; unitRaw = rows[start].raw; start++; }
    }
    let dots = 0, commas = 0;
    rows.slice(start, start + 30).forEach((r) => r.c.forEach((c) => { if (/^[+-]?\d+,\d+$/.test(c)) commas++; else if (/^[+-]?\d+\.\d+$/.test(c)) dots++; }));
    const dec = delim !== ',' && commas > dots ? ',' : '.';
    const unitText = (f) => (map[f] === undefined ? '' : header[map[f]] + ' ' + (unitRow ? unitRow[map[f]] || '' : ''));
    const detected = {};
    SPEEDS.forEach((f) => { if (map[f] !== undefined) detected[f] = speedUnit(unitText(f)); });
    DISTS.forEach((f) => { if (map[f] !== undefined) detected[f] = distUnit(unitText(f)); });
    const shots = [], clubs = new Map(), rejects = [];
    let summary = 0;
    const reject = (r, why) => { if (rejects.length < 200) rejects.push({line: r + 1, why, text: String(rows[r].raw || '').slice(0, 140)}); };
    for (let r = start; r < rows.length; r++) {
      const row = rows[r].c, rawLine = rows[r].raw;
      const label = [map.club, map.shotno, 0].map((k) => (k === undefined ? '' : row[k] || '')).join(' ').toLowerCase();
      if (/\b(avg|average|averages|mean|median|std|stdev|deviation|min|max|total|totals|summary|consistency)\b/.test(label)) { summary++; reject(r, 'summary row'); continue; }
      const ball = toNum(row[map.ball_speed], dec);
      if (ball === null) { if (row.some((c) => String(c).trim() !== '')) reject(r, 'no ball speed'); continue; }
      const v = {};
      Object.keys(map).forEach((f) => { if (f !== 'club' && f !== 'shotno' && f !== 'date') v[f] = toNum(row[map[f]], dec); });
      const club = map.club !== undefined ? (row[map.club] || '').trim().slice(0, 30) || 'Unlabelled' : 'All shots';
      shots.push({club, v, raw: rawLine, n: map.shotno !== undefined ? toNum(row[map.shotno], dec) : null, d: map.date !== undefined ? parseDate(row[map.date]) : null});
      clubs.set(club, (clubs.get(club) || 0) + 1);
    }
    if (!shots.length) return {error: 'No shots found in this file.'};
    if (shots.every((s) => s.n !== null)) shots.sort((a, b) => (a.d || '').localeCompare(b.d || '') || a.n - b.n);
    const unmapped = header.filter((h, k) => h && !Object.values(map).includes(k)).slice(0, 30);
    return {delim, dec, map, mapped: Object.keys(map), unmapped, detected, unitRow: !!unitRow, shots, clubs, summary, rejects, headerRaw, unitRaw};
  }

  const MODES = {imperial: ['mph', 'yd'], ms: ['ms', 'm'], kmh: ['kmh', 'm']};
  /* All shots of one parsed file in standard units: rows are [club, ...cols], with each shot's date beside it. */
  function standardize(p, mode) {
    const SPD = {mph: 1, ms: 2.2369363, kmh: 0.6213712}, DST = {yd: 1, m: 1.0936133, ft: 1 / 3};
    const unitOf = (f) => (mode !== 'auto' ? (f === 'peak' ? (MODES[mode][1] === 'm' ? 'm' : 'ft') : SPEEDS.includes(f) ? MODES[mode][0] : MODES[mode][1]) : p.detected[f] || (SPEEDS.includes(f) ? 'mph' : f === 'peak' ? 'ft' : 'yd'));
    const assumed = mode === 'auto' && [...SPEEDS, 'carry'].some((f) => p.map[f] !== undefined && !p.detected[f]);
    const hasSpin = p.map.spin !== undefined || p.map.back !== undefined;
    const hasAxis = p.map.axis !== undefined || (p.map.back !== undefined && p.map.side !== undefined);
    const cols = WB.COLS.filter((f) => (f === 'spin' ? hasSpin : f === 'axis' ? hasAxis : p.map[f] !== undefined));
    const rows = p.shots.map((s) => [s.club].concat(cols.map((f) => {
      let v;
      if (f === 'spin') v = s.v.spin !== null && s.v.spin !== undefined ? s.v.spin : (s.v.back !== null && s.v.back !== undefined ? Math.hypot(s.v.back, s.v.side || 0) : null);
      else if (f === 'axis' && (s.v.axis === null || s.v.axis === undefined)) v = typeof s.v.back === 'number' && typeof s.v.side === 'number' && s.v.back > 0 ? Math.atan2(s.v.side, s.v.back) * 180 / Math.PI : null;
      else v = s.v[f];
      if (v === null || v === undefined || !isFinite(v)) return null;
      if (SPEEDS.includes(f)) v *= SPD[unitOf(f)] || 1;
      if (DISTS.includes(f)) v *= DST[unitOf(f)] || 1;
      const d = f === 'smash' ? 3 : f === 'spin' ? 0 : 1;
      return Math.round(v * Math.pow(10, d)) / Math.pow(10, d);
    })));
    const su = unitOf('ball_speed'), du = p.map.carry !== undefined ? unitOf('carry') : 'yd';
    return {cols, rows, raws: p.shots.map((s) => s.raw), dates: p.shots.map((s) => s.d), units: {mph: 'mph', ms: 'm/s', kmh: 'km/h'}[su] + ' and ' + {yd: 'yards', m: 'meters', ft: 'feet'}[du], assumed};
  }

  /* Best split of speeds into a slower and a faster group; a session is mixed when the groups sit well apart. */
  function split2(vals, near) {
    near = near || NEAR;
    const v = vals.slice().sort((a, b) => a - b), n = v.length;
    if (n < 6) return null;
    let best = null;
    for (let i = 3; i <= n - 3; i++) {
      const lo = v.slice(0, i), hi = v.slice(i), ml = lo.reduce((s, x) => s + x, 0) / lo.length, mh = hi.reduce((s, x) => s + x, 0) / hi.length;
      const ss = lo.reduce((s, x) => s + (x - ml) * (x - ml), 0) + hi.reduce((s, x) => s + (x - mh) * (x - mh), 0);
      if (!best || ss < best.ss) best = {ss, ml, mh, nl: lo.length, nh: hi.length, t: (v[i - 1] + v[i]) / 2};
    }
    const sd = Math.sqrt(best.ss / Math.max(1, n - 2));
    return best.mh - best.ml >= near - 1 && best.mh - best.ml >= 2.5 * sd ? Object.assign(best, {sd}) : null;
  }
  function validClubSpeed(row, cols) {
    const ci = cols.indexOf('club_speed'), bi = cols.indexOf('ball_speed');
    const c = ci < 0 ? null : row[ci + 1], b = bi < 0 ? null : row[bi + 1];
    return typeof c === 'number' && c > 0 && (typeof b !== 'number' || (b / c >= WB.LIMITS.smash[0] && b / c <= WB.LIMITS.smash[1])) ? c : null;
  }
  /* Ball speed reads steadily where club speed jumps (a junior's club speed can read 68–93 mph on drives that all leave
     at about 100 mph), so golfers are told apart by driver ball speed once each has one in Golfer settings. */
  function validBallSpeed(row, cols) {
    const bi = cols.indexOf('ball_speed'), b = bi < 0 ? null : row[bi + 1];
    return typeof b === 'number' && b >= 30 && b <= 200 ? b : null;
  }
  function ballRatio(label) {
    if (isDriver(label)) return 1;
    const c = String(label || '').toLowerCase().replace(/[\s_-]+/g, ''), r = clubRatio(label);
    if (!r || /^(pw|p|pitchingwedge|pitching|gw|aw|uw|gapwedge|approachwedge|sw|sandwedge|lw|lobwedge)$/.test(c) || /^\d{2}(°|deg)?$/.test(c)) return null;
    const m = c.match(/^(\d)(?:i|iron)$/) || c.match(/^i(\d)$/), smash = m ? 1.38 - 0.012 * (Number(m[1]) - 3) : /h/.test(c) ? 1.42 : 1.46;
    return r * smash / 1.48;
  }
  function ballProfiles() {
    const prof = WB.golfers().map((g) => ({id: g.id, name: g.name, d: typeof g.ball === 'number' ? g.ball : null}));
    return prof.length >= 2 && prof.every((p) => p.d !== null) ? prof : null;
  }
  function golferName(id) { const g = WB.golfers().find((x) => x.id === id); return g ? g.name : 'this golfer'; }
  function profiles(batchSpeeds) {
    const prof = WB.golfers().map((g) => ({id: g.id, name: g.name, d: WB.profileSpeed(g.id), learned: false}));
    const unknown = prof.filter((p) => p.d === null);
    if (unknown.length === 1 && prof.some((p) => p.d !== null)) {
      const rest = batchSpeeds.filter((v) => prof.every((p) => p.d === null || Math.abs(v - p.d) > NEAR));
      if (rest.length) { unknown[0].d = Math.round(median(rest) * 10) / 10; unknown[0].learned = true; }
    }
    return prof;
  }
  function nearest(cs, ratio, prof) {
    let best = null, bd = Infinity;
    prof.forEach((p) => { if (p.d === null) return; const dd = Math.abs(cs - p.d * ratio); if (dd < bd) { bd = dd; best = p.id; } });
    return best;
  }
  function fileDateInfo(f) {
    const n = nameDate(f.name);
    if (n) return {date: n, from: 'name'};
    if (f.lastModified) return {date: fmtDate(new Date(f.lastModified)), from: 'saved'};
    return {date: fmtDate(new Date()), from: 'today'};
  }
  function driverOf(clubs) {
    if (S.club && clubs.has(S.club)) return S.club;
    const dr = [...clubs.keys()].filter(isDriver).sort((a, b) => clubs.get(b) - clubs.get(a));
    return dr[0] || '';
  }

  /* Files to sessions (one per date), each with a fingerprint, a driver speed, and a golfer guess. */
  function build() {
    const out = [], saved = WB.knownSessions(), seen = new Set();
    S.files.filter((f) => f.parsed).forEach((f) => {
      const st = standardize(f.parsed, S.units), fd = fileDateInfo(f);
      const groups = new Map();
      st.rows.forEach((r, i) => { const d = st.dates[i] || fd.date; if (!groups.has(d)) groups.set(d, []); groups.get(d).push(i); });
      const multi = groups.size > 1;
      const head = f.parsed.headerRaw + (f.parsed.unitRaw ? '\n' + f.parsed.unitRaw : '');
      [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])).forEach(([date, idxAll]) => {
        const idx = idxAll.slice(-MAX_KEEP), rows = idx.map((i) => st.rows[i]), rawLines = idx.map((i) => st.raws[i]);
        const clubs = new Map();
        rows.forEach((r) => clubs.set(r[0], (clubs.get(r[0]) || 0) + 1));
        const driver = driverOf(clubs);
        const dvals = rows.filter((r) => r[0] === driver).map((r) => validClubSpeed(r, st.cols)).filter((v) => v !== null);
        const bvals = rows.filter((r) => r[0] === driver).map((r) => validBallSpeed(r, st.cols)).filter((v) => v !== null);
        const fp = WB.fp(date, rows, ['club'].concat(st.cols)), bk = WB.bodyKey(WB.speedPairs(rows, ['club'].concat(st.cols)));
        const s = {key: f.name + '|' + date, file: f.name, label: multi ? f.name + ' · ' + date : f.name, date, dateFrom: st.dates.some(Boolean) ? 'file' : fd.from,
          cols: st.cols, rows, rawLines, head, units: st.units, assumed: st.assumed, dropped: idxAll.length - rows.length, clubs, driver, dvals, dspeed: median(dvals), bvals, dball: median(bvals), fp, dup: saved.has(fp) || saved.has(bk) || seen.has(fp) || seen.has(bk)};
        const k = saved.get(fp) || saved.get(bk);
        s.attachTo = k && k.whole && !k.has_raw && !seen.has(fp) && !seen.has(bk) ? k : null;
        seen.add(fp); seen.add(bk);
        let mix = dvals.length >= 6 ? split2(dvals) : null;
        if (!mix) {
          const top = [...clubs.entries()].sort((a, b) => b[1] - a[1])[0];
          if (top && top[0] !== driver) { const tv = rows.filter((r) => r[0] === top[0]).map((r) => validClubSpeed(r, st.cols)).filter((v) => v !== null); if (tv.length >= 6) mix = split2(tv); }
        }
        s.mix = mix;
        out.push(s);
      });
    });
    const batch = [];
    out.forEach((s) => { if (s.mix && s.dvals.length >= 6) batch.push(s.mix.ml, s.mix.mh); else if (s.dspeed !== null) batch.push(s.dspeed); });
    let prof = profiles(batch);
    const bprof = ballProfiles(), cprof = prof;
    if (bprof) { prof = bprof; out.forEach((s) => { s.mix = s.bvals.length >= 6 ? split2(s.bvals, 12) : null; }); }
    const known = prof.filter((p) => p.d !== null).length;
    const byClub = (s, votes, pr) => s.rows.map((r) => { const cs = validClubSpeed(r, s.cols), ratio = clubRatio(r[0]); const o = cs !== null && ratio ? nearest(cs, ratio, pr) : null; if (o) votes[o] = (votes[o] || 0) + 1; return o; });
    out.forEach((s) => {
      let votes = {};
      if (bprof) {
        /* Woods, hybrids and irons by ball speed; wedges (often partial swings) follow the session's majority, and a
           wedge-only session falls back to club speed, which the data audit asks about later. */
        s.owner = s.rows.map((r) => { const b = validBallSpeed(r, s.cols), br = ballRatio(r[0]); const o = b !== null && br ? nearest(b, br, prof) : null; if (o) votes[o] = (votes[o] || 0) + 1; return o; });
        if (!Object.keys(votes).length) { votes = {}; s.owner = byClub(s, votes, cprof); }
        s.dspeed = s.dball;
      } else s.owner = byClub(s, votes, prof);
      const tot = Object.values(votes).reduce((a, b) => a + b, 0);
      const top = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
      const share = top && tot ? top[1] / tot : 0;
      const mixed = known >= 2 && s.mix && nearest(s.mix.ml, 1, prof) !== nearest(s.mix.mh, 1, prof);
      s.mixed = !!mixed;
      s.canSplit = known >= 2;
      s.flag = '';
      if (S.mode === 'card') {
        s.guess = mixed ? 'split' : S.golfer;
        if (mixed) s.flag = 'Both golfers’ speeds in one session: split by speed.';
        else if (top && top[0] !== S.golfer && share >= 0.7 && s.dspeed !== null) {
          const pd = prof.find((p) => p.id === S.golfer);
          if (!pd || pd.d === null || Math.abs(s.dspeed - pd.d) > (bprof ? 12 : NEAR)) s.flag = `Driver ${bprof ? 'ball ' : ''}speed ${s.dspeed.toFixed(1)} mph looks like ${golferName(top[0])}’s.`;
        }
      } else {
        s.guess = mixed ? 'split' : top && share >= 0.6 ? top[0] : s.dspeed !== null ? nearest(s.dspeed, 1, prof) : null;
        if (mixed) s.flag = 'Both golfers’ speeds in one session: split by speed.';
        else if (!s.guess) s.flag = 'No club speed to sort by: choose the golfer.';
      }
      const fallback = top ? top[0] : s.guess && s.guess !== 'split' ? s.guess : null;
      s.parts = {};
      s.rows.forEach((r, i) => { const o = s.owner[i] || fallback; if (!o) return; (s.parts[o] = s.parts[o] || []).push(i); });
    });
    S.sessions = out;
    S.prof = prof;
    if (out.length === 1 && !S.weekTouched) S.week = weekFor(golferOf(out[0]) || S.golfer, out[0].date);
  }
  function golferOf(s) { const c = S.choice[s.key]; return c !== undefined ? c : s.guess; }

  /* Weeks count from each golfer's week 1; without one, the next week after their latest. */
  function weekFor(gid, date) {
    if (!gid || gid === 'skip') return null;
    if (gid === 'split') { const ids = WB.golfers().map((g) => g.id); return weekFor(ids[0], date); }
    const pw = WB.programWeek(gid, date);
    if (pw !== null) return pw;
    const info = WB.weekInfo(gid);
    return info.length ? info[info.length - 1].week + 1 : 1;
  }

  const $ = (id) => document.getElementById(id);
  function msg(id) { ['imp-saved', 'imp-week', 'imp-bad', 'imp-unsaved'].forEach((m) => { const el = $(m); if (el) el.hidden = m !== id; }); }
  function refresh() { dash.redraw('dropcards'); dash.redraw('pvstate'); dash.redraw('importpreview'); }

  function start(mode, gid, list, opts) {
    if (WB.canWrite === false || S.busy) return false;
    const files = Array.from(list || []).filter((f) => f && typeof f.name === 'string');
    if (!files.length) return false;
    S.onReady = opts && typeof opts.onReady === 'function' ? opts.onReady : null;
    S.via = opts && opts.via === 'watch' ? 'watch' : null;
    if (mode === 'card' && !gid) mode = 'auto';
    S.mode = mode; S.golfer = gid || null; S.files = []; S.club = null; S.choice = {}; S.week = null; S.weekTouched = false; S.sessions = [];
    msg(null);
    const take = files.slice(0, MAX_FILES);
    S.over = files.length - take.length;
    S.reading = take.length;
    refresh();
    take.forEach((file) => {
      const entry = {name: String(file.name || 'file').slice(0, 140), lastModified: file.lastModified || null, parsed: null, error: null};
      S.files.push(entry);
      const done = () => { S.reading--; if (!S.reading) { build(); refresh(); const pv = $('import-preview'); if (pv && pv.scrollIntoView) pv.scrollIntoView({behavior: 'smooth', block: 'nearest'}); const cb = S.onReady; S.onReady = null; if (cb) cb(); } };
      if (file.size > MAX_BYTES) { entry.error = 'Over 20 MB; export a shorter range of dates.'; done(); return; }
      const read = file.text ? file.text() : new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.onerror = rej; r.readAsText(file); });
      read.then((t) => { const p = parse(t); if (p.error) entry.error = p.error; else entry.parsed = p; }, () => { entry.error = 'Couldn’t be read.'; }).then(done);
    });
  }
  function startText(text) { start('auto', null, [{name: 'Pasted text', lastModified: Date.now(), size: text.length, text: () => Promise.resolve(text)}]); }

  /* A whole folder (picked or dropped): its CSV files only, newest first, so the newest exports are read when a folder
     holds more than MAX_FILES; sessions already saved are skipped as usual. The app keeps no access to the folder. */
  const LAST = 'wb-folder-last';
  let lastMem = null;
  function folderFiles(list) {
    const all = Array.from(list || []).filter((f) => f && typeof f.name === 'string');
    const csv = all.filter((f) => /\.(csv|tsv)$/i.test(f.name) && !/^[.~]/.test(f.name) && f.size !== 0);
    csv.sort((a, b) => (b.lastModified || 0) - (a.lastModified || 0));
    return {csv, other: all.length - csv.length};
  }
  function startFolder(list, folder, mode, gid) {
    const {csv, other} = folderFiles(list);
    const rec = {folder: String(folder || 'the folder').slice(0, 80), at: Date.now(), csv: csv.length, other};
    lastMem = rec;
    try { localStorage.setItem(LAST, JSON.stringify(rec)); } catch (e) { /* storage can be off; the in-memory copy serves */ }
    dash.redraw('folderlast');
    if (!csv.length) return;
    start(mode || 'auto', gid || null, csv);
  }
  /* Files from a drop: a dropped folder is walked (4 levels) for its files. Entries must be taken during the drop event. */
  function dropped(dt) {
    const items = dt && dt.items ? Array.from(dt.items) : [];
    const entries = items.map((it) => (it.kind === 'file' && typeof it.webkitGetAsEntry === 'function' ? it.webkitGetAsEntry() : null)).filter(Boolean);
    const files = Array.from((dt && dt.files) || []);
    if (!entries.some((en) => en.isDirectory)) return Promise.resolve({files, folder: null});
    const out = [];
    const walk = (en, depth) => {
      if (en.isFile) return new Promise((res) => en.file((f) => { out.push(f); res(); }, () => res()));
      if (!en.isDirectory || depth > 4) return Promise.resolve();
      const rd = en.createReader();
      const batch = () => new Promise((res) => rd.readEntries(res, () => res([]))).then((list) => (list.length ? list.reduce((p, c) => p.then(() => walk(c, depth + 1)), Promise.resolve()).then(batch) : null));
      return batch();
    };
    return entries.reduce((p, en) => p.then(() => walk(en, 0)), Promise.resolve()).then(() => ({files: out, folder: (entries.find((en) => en.isDirectory) || {}).name || null}));
  }
  function takeDrop(dt, mode, gid) {
    dropped(dt).then(({files, folder}) => (folder ? startFolder(files, folder, mode, gid) : start(mode, gid, files)));
  }
  dash.draw('folderlast', (el) => {
    let rec = lastMem;
    if (!rec) { try { rec = JSON.parse(localStorage.getItem(LAST) || 'null'); } catch (e) { rec = null; } }
    el.classList.toggle('wb-badc', !!(rec && rec.at && !rec.csv));
    el.textContent = !rec || !rec.at ? '' : rec.csv ? `Last picked: ${rec.folder}, ${new Date(rec.at).toLocaleString('en-US', {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})}, ${rec.csv} CSV file${rec.csv === 1 ? '' : 's'}.`
      : `No GSPro CSV files in ${rec.folder}${rec.other ? ` (${rec.other} other file${rec.other === 1 ? '' : 's'})` : ''}. In GSPro, Export CSV saves them there; then pick the folder again.`;
  });
  (function () {
    const btn = document.getElementById('folder-btn'), inp = document.getElementById('folder-pick');
    if (!btn || !inp) return;
    btn.addEventListener('click', () => { if (WB.canWrite !== false && !S.busy) inp.click(); });
    inp.addEventListener('change', () => {
      const files = Array.from(inp.files || []);
      const rel = files.length && files[0].webkitRelativePath ? files[0].webkitRelativePath.split('/')[0] : '';
      inp.value = '';
      if (files.length) startFolder(files, rel || 'the folder');
    });
  })();

  function tile(grid, lab, val) {
    const c = document.createElement('div');
    const l = document.createElement('div'); l.className = 'wb-lab'; l.textContent = lab;
    const n = document.createElement('div'); n.className = 'wb-num'; n.textContent = val;
    c.append(l, n); grid.append(c);
  }
  function golferSelect(s, onChange) {
    const sel = document.createElement('select');
    sel.className = 'wb-gsel';
    sel.setAttribute('aria-label', 'Golfer for ' + s.label);
    const opts = WB.golfers().map((g) => [g.id, g.name]);
    if (s.canSplit) opts.push(['split', 'Split by speed']);
    opts.push(['skip', 'Skip']);
    if (!golferOf(s)) opts.unshift(['', 'Choose…']);
    opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.append(o); });
    sel.value = golferOf(s) || '';
    sel.addEventListener('change', () => { S.choice[s.key] = sel.value || null; onChange(); });
    return sel;
  }
  function splitText(s) { return Object.entries(s.parts).map(([g, r]) => golferName(g) + ' ' + r.length).join(', '); }

  dash.draw('dropcards', (el) => {
    const list = WB.golfers();
    const key = list.map((g) => g.id + ':' + g.name).join('|') + '#' + WB.configLoaded();
    if (el.dataset.key === key && el.children.length) {
      el.querySelectorAll('.wb-drop').forEach((c) => c.classList.toggle('target', S.files.length > 0 && (c.dataset.g === S.golfer || (c.dataset.g === 'auto' && S.mode === 'auto'))));
      return;
    }
    el.dataset.key = key;
    el.replaceChildren();
    if (!list.length) {
      const p = document.createElement('p'); p.className = 'wb-note';
      p.textContent = WB.configLoaded() ? (WB.noDb ? 'Golfers and saving need you signed in to Claude.' : 'Add a golfer first.') : 'Loading golfers…';
      el.append(p);
      return;
    }
    const cards = [{g: 'auto', main: 'Sort by club speed', sub: 'Drop any GSPro files. Each session goes to ' + list.map((g) => g.name).join(' or ') + ' by club speed; sessions where both hit are split.'}]
      .concat(list.map((g) => ({g: g.id, main: g.name, sub: 'Only ' + g.name + '’s files'})));
    cards.forEach((cd) => {
      const card = document.createElement('label');
      card.className = 'wb-drop wb-write' + (cd.g === 'auto' ? ' wb-drop-auto' : ''); card.dataset.g = cd.g; card.tabIndex = 0;
      const t = document.createElement('span'); t.className = 'wb-drop-main'; t.textContent = cd.main;
      const s = document.createElement('span'); s.className = 'wb-drop-sub'; s.textContent = cd.sub;
      const inp = document.createElement('input');
      inp.type = 'file'; inp.multiple = true; inp.accept = '.csv,.tsv,.txt,text/csv,text/plain,text/comma-separated-values,application/vnd.ms-excel'; inp.className = 'wb-visually-hidden';
      inp.setAttribute('aria-label', cd.g === 'auto' ? 'Choose GSPro files to sort by club speed' : 'Choose ' + cd.main + '’s GSPro files');
      const go = (files) => (cd.g === 'auto' ? start('auto', null, files) : start('card', cd.g, files));
      inp.addEventListener('change', () => { go(inp.files); inp.value = ''; });
      card.append(t, s, inp);
      card.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); card.classList.add('over'); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; });
      card.addEventListener('dragleave', () => card.classList.remove('over'));
      card.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); card.classList.remove('over'); document.documentElement.classList.remove('wb-dragging'); takeDrop(e.dataTransfer, cd.g === 'auto' ? 'auto' : 'card', cd.g === 'auto' ? null : cd.g); });
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
      el.append(card);
    });
  });
  dash.draw('pvstate', () => { const w = $('import-preview'); if (w) w.hidden = !S.files.length; });

  dash.draw('importpreview', (el) => {
    el.replaceChildren();
    if (!S.files.length) return;
    const sb = $('csvsave'), single = S.sessions.length === 1;
    const head = document.createElement('h3');
    if (S.reading) { head.textContent = `Reading ${S.files.length} file${S.files.length === 1 ? '' : 's'}…`; el.append(head); if (sb) sb.disabled = true; return; }
    const bad = S.files.filter((f) => f.error);
    head.textContent = S.mode === 'card' ? `For ${golferName(S.golfer)}: ${S.sessions.length} session${S.sessions.length === 1 ? '' : 's'} from ${S.files.length - bad.length} file${S.files.length - bad.length === 1 ? '' : 's'}` : `${S.sessions.length} session${S.sessions.length === 1 ? '' : 's'} from ${S.files.length - bad.length} file${S.files.length - bad.length === 1 ? '' : 's'}, sorted by club speed`;
    el.append(head);
    if (bad.length || S.over) {
      const ul = document.createElement('ul'); ul.className = 'wb-files';
      bad.forEach((f) => { const li = document.createElement('li'); li.className = 'wb-badc'; li.textContent = f.name + ': ' + f.error; ul.append(li); });
      if (S.over) { const li = document.createElement('li'); li.className = 'wb-badc'; li.textContent = `${S.over} more files weren’t read; drop up to ${MAX_FILES} at a time.`; ul.append(li); }
      el.append(ul);
    }
    const rej = S.files.filter((f) => f.parsed && f.parsed.rejects && f.parsed.rejects.length);
    if (rej.length) {
      const all = rej.flatMap((f) => f.parsed.rejects.map((x) => Object.assign({file: f.name}, x)));
      const by = {}; all.forEach((x) => { by[x.why] = (by[x.why] || 0) + 1; });
      const det = document.createElement('details'); det.className = 'wb-rejects';
      const sm = document.createElement('summary');
      sm.textContent = `${all.length} row${all.length === 1 ? '' : 's'} skipped: ` + Object.entries(by).map(([k, n]) => `${n} ${k}${n === 1 ? '' : 's'}`).join(', ');
      const ul = document.createElement('ul'); ul.className = 'wb-files';
      all.slice(0, 200).forEach((x) => { const li = document.createElement('li'); li.textContent = `${x.file}, line ${x.line}, ${x.why}: ${x.text || '(empty)'}`; ul.append(li); });
      det.append(sm, ul);
      el.append(det);
    }
    const wkWrap = $('csvweek-wrap'), gWrap = $('csvgolfer-wrap');
    if (wkWrap) wkWrap.hidden = !single;
    if (gWrap) gWrap.hidden = !single;
    if (!S.sessions.length) { if (sb) sb.disabled = true; return; }
    const clubSel = $('csvclub'), unitSel = $('csvunits');
    if (clubSel) {
      const all = new Map();
      S.sessions.forEach((s) => s.clubs.forEach((n, c) => all.set(c, (all.get(c) || 0) + n)));
      clubSel.replaceChildren();
      [...all.entries()].sort((a, b) => b[1] - a[1]).forEach(([c, n]) => { const o = document.createElement('option'); o.value = c; o.textContent = `${c} (${n})`; clubSel.append(o); });
      clubSel.value = S.club || S.sessions[0].driver || '';
    }
    if (unitSel) unitSel.value = S.units;
    const pr = (S.prof || []).filter((p) => p.d !== null).map((p) => `${p.name} ${p.d.toFixed(1)} mph${p.learned ? ' (from these files)' : ''}`);
    if (pr.length) { const p = document.createElement('p'); p.className = 'wb-sub'; p.textContent = 'Typical driver club speed used for sorting: ' + pr.join(', ') + '.'; el.append(p); }
    if (single) singleView(el, S.sessions[0]); else batchView(el);
    const jobs = plan(), saves = jobs.filter((j) => j.kind === 'save'), atts = jobs.length - saves.length;
    if (sb) {
      sb.disabled = !jobs.length;
      const attTxt = atts ? `attach ${atts} original file${atts === 1 ? '' : 's'}` : '';
      sb.textContent = !jobs.length ? 'Nothing new to save' : !saves.length ? attTxt.charAt(0).toUpperCase() + attTxt.slice(1) : (single && saves.length === 1 ? `Save to ${golferName(saves[0].gid)} · week ${WB.wk(saves[0].week)}` : `Save ${saves.length} session${saves.length === 1 ? '' : 's'}`) + (atts ? ' · ' + attTxt : '');
    }
  });

  function singleView(el, s) {
    const gsel = $('csvgolfer'), wkIn = $('csvweek');
    if (gsel) {
      gsel.replaceChildren();
      const opts = WB.golfers().map((g) => [g.id, g.name]);
      if (s.canSplit) opts.push(['split', 'Split by speed']);
      if (!golferOf(s)) opts.unshift(['', 'Choose…']);
      opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; gsel.append(o); });
      gsel.value = golferOf(s) || '';
    }
    if (wkIn && document.activeElement !== wkIn) wkIn.value = S.week === null ? '' : String(S.week);
    const drows = s.rows.filter((r) => r[0] === s.driver).map((r) => r.slice(1));
    const st = WB.shotStats(s.cols, drows, Number(dash.params().smash_target));
    const p = document.createElement('p');
    p.textContent = `${s.label} · ${s.date}${s.dateFrom === 'saved' ? ' (when the file was saved)' : ''} · ${s.rows.length} shots (${[...s.clubs.entries()].map(([c, n]) => c + ' ' + n).join(', ')}). Driver analysis uses ${st.n_used} ${s.driver || 'driver'} shots` + (st.n_left ? `; ${st.n_left} left out as likely misreads or tops` : '') + '. Every club is saved for history.';
    el.append(p);
    if (s.dup) { const d = document.createElement('p'); d.className = 'wb-warnc'; d.textContent = s.attachTo ? 'This session is already saved. Saving attaches the original file to it; nothing is duplicated.' : 'This session is already saved, so it will be skipped.'; el.append(d); }
    const grid = document.createElement('div'); grid.className = 'wb-grid wb-pv-tiles';
    const ratio = st.club_speed && st.ball_speed ? st.ball_speed / st.club_speed : null;
    tile(grid, 'Club speed (mph)', F.mph(st.club_speed)); tile(grid, 'Ball speed (mph)', F.mph(st.ball_speed)); tile(grid, 'Ball ÷ club', F.sm(ratio)); tile(grid, 'Launch', F.deg(st.launch)); tile(grid, 'Spin (rpm)', F.int(st.spin)); tile(grid, 'Carry (yd)', F.int(st.carry)); tile(grid, 'Smash spread', F.pm(st.sd_smash, 3));
    el.append(grid);
    const u = document.createElement('p'); u.className = 'wb-sub';
    u.textContent = 'Read as ' + s.units + (S.units === 'auto' ? (s.assumed ? ' (the file doesn’t say; change Units if that’s wrong).' : ' (from the file’s headers).') : ' (set by you).');
    el.append(u);
    const warns = [];
    if (s.flag) warns.push(s.flag);
    if (golferOf(s) === 'split') warns.push('Split: ' + splitText(s) + ' shots.');
    if (st.club_speed === null) warns.push('No club speed in this file, so smash can’t be checked and the session can’t be sorted by speed.');
    if (isDriver(s.driver) && st.club_speed !== null && (st.club_speed < 50 || st.club_speed > 135)) warns.push(`A driver club speed of ${F.mph(st.club_speed)} mph looks wrong. Check Units.`);
    if (st.n_used && st.n_used < MIN_SHOTS) warns.push(`Only ${st.n_used} usable driver shots; ${MIN_SHOTS} or more make the week trustworthy.`);
    if (!s.driver) warns.push('No driver in this session; it is saved for history but adds nothing to the driver analysis.');
    const missing = ['launch', 'spin', 'carry', 'offline', 'attack'].filter((f) => !s.cols.includes(f)).map((f) => NAMES[f]);
    if (missing.length) warns.push('Not in this file: ' + missing.join(', ') + '.');
    const g = golferOf(s);
    const info = g && g !== 'split' && g !== 'skip' ? WB.weekInfo(g).find((w) => w.week === S.week) : null;
    if (info && info.has_import) warns.push(`Week ${WB.wk(S.week)} already has files for ${golferName(g)}; this one is added to it.`);
    else if (info && info.has_typed) warns.push(`Week ${WB.wk(S.week)} has typed numbers for ${golferName(g)}; its numbers will come from these shots. Typed notes stay.`);
    if (warns.length) { const w = document.createElement('ul'); w.className = 'wb-warnlist'; warns.forEach((t) => { const li = document.createElement('li'); li.textContent = t; w.append(li); }); el.append(w); }
  }

  function batchView(el) {
    const jobs = plan(), counts = {};
    jobs.filter((j) => j.kind === 'save').forEach((j) => { counts[j.gid] = (counts[j.gid] || 0) + 1; });
    const att = jobs.filter((j) => j.kind === 'attach').length;
    const dups = S.sessions.filter((s) => s.dup && !s.attachTo).length, open = S.sessions.filter((s) => !s.dup && !golferOf(s)).length;
    const fromSaved = S.sessions.filter((s) => s.dateFrom === 'saved').length;
    const p = document.createElement('p');
    p.textContent = 'To save: ' + (Object.entries(counts).map(([g, n]) => `${golferName(g)} ${n}`).join(', ') || 'none') + '.' + (att ? ` ${att} already saved: their original files will be attached, nothing duplicated.` : '') + (dups ? ` ${dups} already saved, skipped.` : '') + (open ? ` ${open} need a golfer.` : '');
    el.append(p);
    if (fromSaved) { const w = document.createElement('p'); w.className = 'wb-warnc'; w.textContent = `${fromSaved} session${fromSaved === 1 ? ' has' : 's have'} no date in the file or its name, so the date is when the file was saved. Check those weeks after saving.`; el.append(w); }
    const wrap = document.createElement('div'); wrap.className = 'wb-scroll';
    const table = document.createElement('table'); table.className = 'wb-table wb-batch';
    table.innerHTML = '<thead><tr><th>Date</th><th class="wb-l">Session</th><th>Shots</th><th>Driver club speed</th><th class="wb-l">Golfer</th><th>Week</th><th class="wb-l">Note</th></tr></thead>';
    const tb = document.createElement('tbody');
    S.sessions.forEach((s) => {
      const tr = document.createElement('tr');
      if (s.dup) tr.className = 'wb-dim';
      const g = golferOf(s);
      const cells = [s.date + (s.dateFrom === 'saved' ? '*' : ''), s.label, `${s.rows.length} (${s.driver ? (s.clubs.get(s.driver) || 0) + ' ' + s.driver : 'no driver'})`, s.dspeed === null ? '—' : s.dspeed.toFixed(1)];
      cells.forEach((t, i) => { const td = document.createElement('td'); td.textContent = t; if (i === 1) td.className = 'wb-wrap'; tr.append(td); });
      const tdg = document.createElement('td'); tdg.className = 'wb-l';
      if (s.dup) tdg.textContent = s.attachTo ? 'Saved; attach file' : 'Already saved'; else tdg.append(golferSelect(s, () => dash.redraw('importpreview')));
      tr.append(tdg);
      const tdw = document.createElement('td'); tdw.textContent = s.dup || !g || g === 'skip' ? '—' : g === 'split' ? Object.keys(s.parts).map((x) => WB.wk(weekFor(x, s.date))).join(' / ') : WB.wk(weekFor(g, s.date)); tr.append(tdw);
      const tdn = document.createElement('td'); tdn.className = 'wb-wrap'; tdn.textContent = s.dup ? '' : g === 'split' ? 'Split: ' + splitText(s) : s.flag; tr.append(tdn);
      tb.append(tr);
    });
    table.append(tb); wrap.append(table); el.append(wrap);
  }

  /* What a save would write: one job per golfer per session, plus originals attached to sessions saved before files were kept. */
  function plan() {
    const jobs = [], single = S.sessions.length === 1;
    S.sessions.forEach((s) => {
      if (s.dup) { if (s.attachTo) jobs.push({kind: 'attach', s, gid: s.attachTo.gid, id: s.attachTo.id, raws: s.rawLines}); return; }
      const g = golferOf(s);
      if (!g || g === 'skip') return;
      const wk = (gid) => (single && S.week !== null ? S.week : weekFor(gid, s.date));
      if (g === 'split') Object.entries(s.parts).forEach(([gid, idx]) => { if (idx.length) jobs.push({kind: 'save', s, gid, rows: idx.map((i) => s.rows[i]), raws: idx.map((i) => s.rawLines[i]), part: true, week: wk(gid)}); });
      else jobs.push({kind: 'save', s, gid: g, rows: s.rows, raws: s.rawLines, part: false, week: wk(g)});
    });
    return jobs.filter((j) => j.kind === 'attach' || (Number.isInteger(j.week) && Math.abs(j.week) <= 260));
  }
  function docFor(j, now, rawOk) {
    const s = j.s, target = Number(dash.params().smash_target);
    const drows = j.rows.filter((r) => r[0] === s.driver).map((r) => r.slice(1));
    const ds = WB.shotStats(s.cols, drows, target);
    const clubs = new Map();
    j.rows.forEach((r) => clubs.set(r[0], (clubs.get(r[0]) || 0) + 1));
    return {
      schema: 2, week: j.week, date: s.date, date_from: s.dateFrom, file: s.label + (j.part ? ' (split by speed)' : ''), units: s.units, imported_at: now, driver: s.driver,
      clubs: [...clubs.entries()].map(([club, n]) => ({club, n})), n_total: j.rows.length,
      summary: {driver_used: ds.n_used, driver_left: ds.n_left, club_speed: ds.club_speed, ball_speed: ds.ball_speed, launch: ds.launch, spin: ds.spin, carry: ds.carry, total: ds.total},
      cols: ['club'].concat(s.cols), shots_json: JSON.stringify(j.rows), fp: j.part ? s.fp + ':' + j.gid : s.fp, src_fp: s.fp, peak_unit: 'yd', has_raw: !!rawOk, conditions: Object.assign(WB.cleanConditions(WB.conditions()), {assumed: WB.conditions().assumed}),
    };
  }
  /* The session's original CSV lines, in pieces under 200,000 characters: golfers/{id}/raw/{session}, then {session}-p2 and on. */
  function rawPieces(head, lines) {
    const out = [];
    let cur = [], size = 0;
    lines.forEach((l) => {
      if (size + l.length + 1 > 200000 && cur.length) { out.push(cur); cur = []; size = 0; }
      cur.push(l); size += l.length + 1;
    });
    if (cur.length) out.push(cur);
    return out.map((ls, k) => ({head, text: ls.join('\n'), part: k + 1, parts: out.length}));
  }
  async function saveRaw(gid, sid, s, lines, now) {
    const pieces = rawPieces(s.head, lines);
    for (const pc of pieces) {
      const doc = Object.assign({schema: 2, session: sid, file: s.label, date: s.date, saved_at: now}, pc);
      if (!(await saveOne('golfers/' + gid + '/raw/' + sid + (pc.part > 1 ? '-p' + pc.part : ''), doc))) return false;
    }
    return true;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function saveOne(path, doc) {
    for (let k = 0; ; k++) {
      try { await WB.save(path, doc); return true; }
      catch (e) {
        if (k < 3 && e && (e.code === 'resource_exhausted' || e.code === 'unavailable')) { await wait(2000 * (k + 1)); continue; }
        return false;
      }
    }
  }
  async function save() {
    if (S.busy) return null;
    if (S.sessions.length === 1 && S.week !== null && (!Number.isInteger(S.week) || Math.abs(S.week) > 260)) { msg('imp-week'); return null; }
    const jobs = plan();
    if (!jobs.length) { msg('imp-bad'); return {ok: 0, attached: 0, failed: 0, counts: {}}; }
    S.busy = true;
    const sb = $('csvsave'), prog = $('imp-progress');
    if (sb) sb.disabled = true;
    const now = new Date().toISOString(), counts = {};
    let ok = 0, failed = 0, attached = 0;
    for (let i = 0; i < jobs.length; i++) {
      const j = jobs[i];
      if (prog) { prog.hidden = false; prog.textContent = `Saving ${i + 1} of ${jobs.length}…`; }
      if (j.kind === 'attach') {
        if (await saveRaw(j.gid, j.id, j.s, j.raws, now)) {
          try { await WB.patch('golfers/' + j.gid + '/sessions/' + j.id, {has_raw: true}); attached++; } catch (e) { failed++; }
        } else failed++;
      } else {
        const sid = WB.newId('s');
        const rawOk = await saveRaw(j.gid, sid, j.s, j.raws, now);
        const doc = docFor(j, now, rawOk);
        if (S.via) doc.via = S.via;
        if (JSON.stringify(doc).length > 240000) failed++;
        else if (await saveOne('golfers/' + j.gid + '/sessions/' + sid, doc)) { ok++; counts[j.gid] = (counts[j.gid] || 0) + 1; } else failed++;
      }
      if (jobs.length > 1) await wait(120);
    }
    S.busy = false;
    if (prog) prog.hidden = true;
    if (sb) sb.disabled = false;
    if (!ok && !attached) {
      const u = $('imp-unsaved');
      if (u) u.textContent = WB.noDb ? 'Saving is off in this view. Open the workbench in the Claude app or on claude.ai while signed in.' : WB.canWrite === false ? 'Not saved. Only the owner can import.' : 'Not saved. Try again in a moment.';
      msg('imp-unsaved');
      return {ok: 0, attached: 0, failed: failed || jobs.length, counts: {}};
    }
    const dups = S.sessions.filter((s) => s.dup && !s.attachTo).length;
    const sv = $('imp-saved');
    if (sv) sv.textContent = (ok ? `Saved ${ok} session${ok === 1 ? '' : 's'}: ` + Object.entries(counts).map(([g, n]) => `${golferName(g)} ${n}`).join(', ') + '.' : '') + (attached ? ` Attached the original file to ${attached} saved session${attached === 1 ? '' : 's'}.` : '') + (dups ? ` ${dups} already saved were skipped.` : '') + (failed ? ` ${failed} didn’t save; drop those files again.` : '');
    msg('imp-saved');
    const only = Object.keys(counts);
    S.files = []; S.sessions = []; S.choice = {}; S.week = null; S.club = null;
    if (only.length === 1) WB.setGolfer(only[0]);
    refresh();
    return {ok, attached, failed, counts};
  }
  function clear() { if (S.busy) return; S.files = []; S.sessions = []; S.choice = {}; S.week = null; S.club = null; S.onReady = null; S.via = null; msg(null); refresh(); }

  WB.csv = {parse, standardize, toNum, normHeader, clubRatio, split2, start, startText, startFolder, folderFiles, save, plan, clear, golferName, state: S};

  const rebuild = () => { const keep = S.choice; build(); S.choice = keep; dash.redraw('importpreview'); };
  const cl = $('csvclub');
  if (cl) cl.addEventListener('change', () => { S.club = cl.value; rebuild(); });
  const un = $('csvunits');
  if (un) un.addEventListener('change', () => { S.units = un.value; rebuild(); });
  const gs = $('csvgolfer');
  if (gs) gs.addEventListener('change', () => { const s = S.sessions[0]; if (!s) return; S.choice[s.key] = gs.value || null; if (!S.weekTouched) S.week = weekFor(gs.value, s.date); dash.redraw('importpreview'); });
  const wk = $('csvweek');
  if (wk) wk.addEventListener('input', () => { S.week = wk.value === '' ? null : Number(wk.value); S.weekTouched = true; msg(null); dash.redraw('importpreview'); });
  const sb = $('csvsave');
  if (sb) sb.addEventListener('click', save);
  const cx = $('csvcancel');
  if (cx) cx.addEventListener('click', () => { if (S.busy) return; S.files = []; S.sessions = []; S.choice = {}; msg(null); refresh(); });
  const pb = $('csvpaste-go'), pt = $('csvpaste');
  if (pb && pt) pb.addEventListener('click', () => { if (pt.value.trim()) { startText(pt.value); pt.value = ''; const d = pt.closest('details'); if (d) d.open = false; } });

  let depth = 0;
  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0;
  document.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; document.documentElement.classList.add('wb-dragging'); });
  document.addEventListener('dragover', (e) => { if (!hasFiles(e)) return; e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = WB.canWrite === false ? 'none' : 'copy'; });
  document.addEventListener('dragleave', (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) document.documentElement.classList.remove('wb-dragging'); });
  document.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    document.documentElement.classList.remove('wb-dragging');
    if (WB.mode() !== 'ingest') WB.setMode('ingest');
    takeDrop(e.dataTransfer, 'auto', null);
  });
})();
