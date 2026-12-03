/* Rounds: notes from rounds and practice rounds, entered on any device (the phone after a round).
   Ratings, what happened, voice notes (Claude dictation where the device offers it, else the keyboard's mic),
   and scorecard photos that Claude can read into hole-by-hole scores.
   Stored per golfer at golfers/{gid}/rounds/{id}; a photo is an artifact asset referenced by its id. */
(function () {
  'use strict';
  const form = document.getElementById('round-form');
  if (!form || !window.WB || !window.dash) return;
  const $ = (id) => document.getElementById(id);
  const RATINGS = [['driving', 'Driving'], ['approach', 'Approach'], ['short', 'Short game'], ['putting', 'Putting'], ['mental', 'Mental game']];
  const KINDS = ['Tournament', 'Practice round', 'Casual round', 'Range or lesson'];
  /* Per-hole journal (b48): what went wrong, tempo, mood and energy, who is speaking, a note and what went well. */
  const ISSUES = ['Tee shot', 'Approach', 'Short game', 'Putting', 'Penalty', 'Decision'], TEMPOS = ['Rushed', 'Smooth', 'Slow'], MOODS = ['Confident', 'Calm', 'Nervous', 'Frustrated', 'Tired'];
  WB.HOLE_ISSUES = ISSUES.slice();
  const hasNote = (h) => !!(h && (h.note || h.well || (Array.isArray(h.issues) && h.issues.length) || h.tempo || h.mood));
  const caps = {dictation: null, assets: null, sample: null, images: false};
  let editing = null;   // {gid, id, created_at} while a saved round is in the form
  let photo = null;     // {id, blob?} of the scorecard photo in the form
  let holes = [];       // [{hole, par, score, putts, fairway, green}]
  let target = null;    // textarea receiving dictation
  const num = (v) => (WB.num ? WB.num(v) : (v === '' || v === null || v === undefined || isNaN(+v) ? null : +v));
  const msg = $('round-msg');
  const say = (t, ok) => { msg.textContent = t || ''; msg.className = 'wb-msg ' + (ok ? 'wb-good' : 'wb-badc'); msg.hidden = !t; };
  const localDate = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const intIn = (v, lo, hi) => { const n = num(v); return n !== null && Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null; };
  const yesNo = (v) => (v === true || v === 'yes' ? true : v === false || v === 'no' ? false : null);

  /* Capabilities arrive later, or never: everything works without them. */
  (async () => {
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return;
    const get = (n) => c.use(n).catch(() => null);
    [caps.dictation, caps.assets, caps.sample] = await Promise.all([get('dictation'), get('assets'), get('sample')]);
    if (caps.sample && typeof caps.sample.limits === 'function') {
      try { caps.images = !!(await caps.sample.limits()).images; } catch (e) { caps.images = false; }
    }
    wireDictation();
    showCaps();
  })();

  function showCaps() {
    const dict = !!caps.dictation;
    document.querySelectorAll('.round-mic').forEach((b) => { b.hidden = !dict; });
    $('round-mic-hint').hidden = dict;
    $('round-photo-wrap').hidden = !caps.assets;
    showPhoto();
  }

  function wireDictation() {
    const d = caps.dictation;
    if (!d) return;
    const live = $('round-live');
    const label = (state) => document.querySelectorAll('.round-mic').forEach((b) => {
      const on = state === 'listening' && target && b.dataset.for === target.id;
      b.textContent = on ? 'Stop' : 'Speak';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    d.onPartial(({text}) => { live.textContent = text || ''; live.hidden = !text; });
    d.onFinal(({text}) => {
      const t = String(text || '').trim();
      if (target && t) { target.value = (target.value.trim() ? target.value.trim() + ' ' : '') + t; target.dispatchEvent(new Event('input', {bubbles: true})); }
      live.textContent = ''; live.hidden = true;
    });
    d.onState(({state}) => { label(state); if (state !== 'listening') live.hidden = true; });
    document.querySelectorAll('.round-mic').forEach((b) => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') { d.stop().catch(() => {}); return; }
      target = $(b.dataset.for);
      d.start().catch((e) => {
        const code = e && (e.code || e.message || e);
        if (code === 'not_granted') { caps.dictation = null; showCaps(); }
      });
    }));
  }

  /* Scorecard photo: shrunk on the device, kept as an asset, read by Claude on request. */
  async function shrink(file, max) {
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      if (k === 1 && file.size < 2.5e6 && /jpe?g/i.test(file.type)) return file;
      const cv = document.createElement('canvas');
      cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      return await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.85));
    } catch (e) { return file; }
  }
  function showPhoto() {
    const img = $('round-thumb'), has = !!photo;
    if (has) img.src = '/_blob/' + photo.id;
    img.hidden = !has;
    $('round-photo-remove').hidden = !has;
    $('round-read').hidden = !(has && caps.sample && caps.images);
    $('round-photo-label').textContent = has ? 'Replace scorecard photo' : 'Add scorecard photo';
  }
  $('round-photo').addEventListener('change', async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f || !caps.assets) return;
    say('Adding the photo…', true);
    try {
      const blob = await shrink(f, 2000);
      const up = await caps.assets.upload(blob);
      photo = {id: up.id, blob};
      showPhoto();
      say('Photo added.' + (caps.sample && caps.images ? ' Tap Read scores to fill in the holes.' : ''), true);
    } catch (e) { say('The photo couldn’t be added. Try again.', false); }
  });
  $('round-photo-remove').addEventListener('click', () => { photo = null; showPhoto(); say('', true); });

  async function askJson(prompt, opts) {
    const s = caps.sample;
    if (typeof s.json === 'function') return s.json(prompt, opts);
    const r = await s(prompt, opts);
    const m = String((r && r.text) || '').match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  }
  function cleanCard(out) {
    const o = out && typeof out === 'object' ? out : {};
    const seen = new Set(), hs = [];
    (Array.isArray(o.holes) ? o.holes : []).forEach((h) => {
      if (!h || typeof h !== 'object') return;
      const hole = intIn(h.hole, 1, 27);
      if (hole === null || seen.has(hole)) return;
      seen.add(hole);
      const txt = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : ''), o2 = {hole, par: intIn(h.par, 3, 6), score: intIn(h.score, 1, 15), putts: intIn(h.putts, 0, 9), fairway: yesNo(h.fairway), green: yesNo(h.green)};
      const tags = Array.isArray(h.issues) ? [...new Set(h.issues.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim().slice(0, 30)))].slice(0, 10) : [];
      if (txt(h.note, 1000)) o2.note = txt(h.note, 1000);
      if (txt(h.well, 200)) o2.well = txt(h.well, 200);
      if (tags.length) o2.issues = tags;
      if (TEMPOS.includes(h.tempo)) o2.tempo = h.tempo;
      if (MOODS.includes(h.mood)) o2.mood = h.mood;
      if (txt(h.speaker, 40)) o2.speaker = txt(h.speaker, 40);
      hs.push(o2);
    });
    hs.sort((a, b) => a.hole - b.hole);
    return {holes: hs, course: typeof o.course === 'string' ? o.course.trim().slice(0, 80) : '', note: typeof o.note === 'string' ? o.note.trim().slice(0, 300) : ''};
  }
  $('round-read').addEventListener('click', async () => {
    if (!photo || !caps.sample) return;
    const btn = $('round-read');
    btn.disabled = true;
    say('Reading the scorecard…', true);
    const g = WB.golfer();
    const name = g ? g.name : 'the golfer';
    const prompt = 'You read golf scorecards from photos. Read the hole-by-hole row for the player named "' + name + '". ' +
      'If no row is labeled with that name, use the row that looks like the player\'s own scores and say so in "note". ' +
      'Return JSON only, in this shape: {"course": string or null, "holes": [{"hole": number, "par": number or null, "score": number or null, ' +
      '"putts": number or null, "fairway": true, false or null, "green": true, false or null}], "note": string or null}. ' +
      'Use null for anything you cannot read with confidence; never guess a number. Fairway and green are true only where the card marks them as hit.';
    try {
      const blob = photo.blob || await (await fetch('/_blob/' + photo.id)).blob();
      const card = cleanCard(await askJson(prompt, {images: [blob], modelTier: 'default'}));
      if (!card.holes.length) say('No hole scores could be read. Type them in, or try a clearer photo.', false);
      else {
        holes = card.holes;
        if (!form.elements.course.value && card.course) form.elements.course.value = card.course;
        drawHoles();
        say('Read ' + card.holes.length + ' holes. Check them against the card, then save.' + (card.note ? ' Note: ' + card.note : ''), true);
      }
    } catch (e) {
      const code = e && e.code;
      if (code === 'not_granted') { caps.sample = null; showPhoto(); say('Reading scorecards wasn’t allowed here. Type the scores in.', false); }
      else if (code === 'rate_limited') say('Too many requests just now. Try again in a minute.', false);
      else say('The scorecard couldn’t be read. Type the scores in, or try again.', false);
    }
    btn.disabled = false;
  });

  /* Hole-by-hole table in the form. */
  function drawHoles() {
    const box = $('round-holes');
    box.textContent = '';
    if (!holes.length) return;
    const wrap = document.createElement('div'); wrap.className = 'wb-holes-wrap';
    const t = document.createElement('table'); t.className = 'wb-holes';
    const hr = t.createTHead().insertRow();
    [['Hole', 'Hole'], ['Par', 'Par'], ['Score', 'Score'], ['Putts', 'Putts'], ['FW', 'Fairway hit'], ['GIR', 'Green in regulation']].forEach(([h, t]) => { const th = document.createElement('th'); th.textContent = h; th.title = t; hr.append(th); });
    const tb = t.createTBody();
    holes.forEach((h, i) => {
      const tr = tb.insertRow();
      const td0 = tr.insertCell(); td0.textContent = h.hole;
      [['par', 3, 6], ['score', 1, 15], ['putts', 0, 9]].forEach(([k, lo, hi]) => {
        const inp = document.createElement('input');
        inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = lo; inp.max = hi;
        inp.value = h[k] === null ? '' : h[k];
        inp.setAttribute('aria-label', k + ' on hole ' + h.hole);
        inp.addEventListener('input', () => { holes[i][k] = intIn(inp.value, lo, hi); totals(); });
        tr.insertCell().append(inp);
      });
      ['fairway', 'green'].forEach((k) => {
        const sel = document.createElement('select');
        [['', '–'], ['yes', 'Hit'], ['no', 'Missed']].forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; sel.append(o); });
        sel.value = h[k] === true ? 'yes' : h[k] === false ? 'no' : '';
        sel.setAttribute('aria-label', k + ' on hole ' + h.hole);
        sel.addEventListener('change', () => { holes[i][k] = yesNo(sel.value); totals(); });
        tr.insertCell().append(sel);
      });
    });
    const tf = t.createTFoot().insertRow(); tf.id = 'round-holes-total';
    wrap.append(t);
    box.append(wrap);
    totals();
  }
  function sums(hs) {
    const tot = (k) => hs.reduce((a, h) => a + (h[k] === null ? 0 : h[k]), 0), cnt = (k, v) => hs.filter((h) => h[k] === v).length;
    const scored = hs.filter((h) => h.score !== null), parred = scored.filter((h) => h.par !== null);
    return {score: scored.length ? tot('score') : null, all: scored.length === hs.length && hs.length > 0,
      toPar: parred.length === scored.length && scored.length ? tot('score') - parred.reduce((a, h) => a + h.par, 0) : null,
      putts: hs.some((h) => h.putts !== null) ? tot('putts') : null, fw: cnt('fairway', true), fwOf: hs.filter((h) => h.fairway !== null).length,
      gir: cnt('green', true), girOf: hs.filter((h) => h.green !== null).length};
  }
  function totals() {
    const row = $('round-holes-total');
    if (!row) return;
    const s = sums(holes);
    row.textContent = '';
    ['Total', '', s.score === null ? '' : s.score + (s.toPar === null ? '' : ' (' + (s.toPar > 0 ? '+' : '') + s.toPar + ')'), s.putts === null ? '' : s.putts,
      s.fwOf ? s.fw + '/' + s.fwOf : '', s.girOf ? s.gir + '/' + s.girOf : ''].forEach((v) => { const td = row.insertCell(); td.textContent = v; });
    if (s.all && holes.filter((h) => h.score !== null).length >= (form.elements.holes.value === '9' ? 9 : 18) && !form.elements.score.value) form.elements.score.value = s.score;
    syncHoleNums();
  }
  $('round-holes-add').addEventListener('click', () => {
    const n = form.elements.holes.value === '9' ? 9 : 18, have = new Set(holes.map((h) => h.hole));
    for (let i = 1; i <= n; i++) if (!have.has(i)) holes.push({hole: i, par: null, score: null, putts: null, fairway: null, green: null});
    holes.sort((a, b) => a.hole - b.hole);
    drawHoles();
  });

  /* A data: URL as a Blob, decoded here rather than fetched. */
  const blobOf = (url) => {
    const m = /^data:([^;,]+)[^,]*;base64,([\s\S]*)$/.exec(url);
    if (!m) return null;
    try { const bin = atob(m[2]), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], {type: m[1]}); } catch (e) { return null; }
  };
  WB.roundCaps = caps; // the capabilities the Round journal found, for tests and support
  /* Notes sent from a golfer's phone (the Golf notes app): a JSON file with rounds, added to the matching golfer's rounds. */
  async function importNotes(data) {
    if (!data || data.app !== 'driver-workbench-notes' || !Array.isArray(data.rounds)) return {ok: false, text: 'That file isn’t a Golf notes file.'};
    const name = typeof data.golfer === 'string' ? data.golfer.trim().toLowerCase() : '';
    const g = WB.golfers().find((x) => x.name.toLowerCase() === name) || WB.golfer();
    if (!g) return {ok: false, text: 'Pick a golfer at the top first.'};
    const have = new Set((WB.roundsFor(g.id) || []).map((r) => r.id));
    let added = 0, skipped = 0, photos = 0, nclips = 0;
    for (const n of data.rounds.slice(0, 200)) {
      if (!n || typeof n.id !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(n.id) || have.has(n.id)) { skipped++; continue; }
      let card = null;
      if (typeof n.photo === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(n.photo) && caps.assets) {
        try { const up = await caps.assets.upload(await (await fetch(n.photo)).blob()); card = {asset: up.id}; photos++; } catch (e) { card = null; }
      }
      /* Voice clips from the phone (b71): kept privately with the round as assets, played in the Round journal. */
      const clips = [];
      if (Array.isArray(n.clips) && caps.assets) {
        for (const c of n.clips.slice(0, 5)) {
          if (!c || typeof c.data !== 'string' || !/^data:audio\/[a-z0-9.+-]+(;[^,;]*)*;base64,/i.test(c.data)) continue;
          try {
            const blob = blobOf(c.data);
            if (!blob || !blob.size) continue;
            const up = await caps.assets.upload(blob);
            clips.push({asset: up.id, secs: Number.isFinite(c.secs) ? Math.max(0, Math.min(60, Math.round(c.secs))) : null, at: typeof c.at === 'string' ? c.at.slice(0, 40) : ''});
            nclips++;
          } catch (e) { /* a clip that can't be kept is left out; the note still comes in */ }
        }
      }
      const ratings = {};
      RATINGS.forEach(([k]) => { const v = intIn(n.ratings && n.ratings[k], 1, 5); if (v !== null) ratings[k] = v; });
      const now = new Date().toISOString();
      const body = {schema: 1, date: /^\d{4}-\d{2}-\d{2}$/.test(n.date) ? n.date : localDate(), course: String(n.course || '').slice(0, 80),
        kind: KINDS.includes(n.kind) ? n.kind : KINDS[1], holes_played: n.holes_played === 9 ? 9 : 18, score: intIn(n.score, 18, 200), ratings,
        what: String(n.what || '').slice(0, 4000), work_on: String(n.work_on || '').slice(0, 2000), card, holes: Array.isArray(n.holes) ? cleanCard({holes: n.holes}).holes : [],
        created_at: typeof n.created_at === 'string' ? n.created_at.slice(0, 40) : now, updated_at: now, from: 'phone', by: String(data.golfer || '').slice(0, 30)};
      if (clips.length) body.clips = clips;
      try { await WB.save('golfers/' + g.id + '/rounds/' + n.id, body); added++; have.add(n.id); } catch (e) { skipped++; }
    }
    const extras = [photos ? `${photos} photo${photos === 1 ? '' : 's'}` : '', nclips ? `${nclips} voice clip${nclips === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ');
    return {ok: true, text: `Added ${added} note${added === 1 ? '' : 's'} to ${g.name}'s rounds` + (extras ? ` with ${extras}` : '') + (skipped ? `; ${skipped} were already here or unreadable.` : '.')};
  }
  WB.importNotes = importNotes;
  const imp = $('round-import');
  if (imp) imp.addEventListener('change', async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    let data = null;
    try { data = JSON.parse(await f.text()); } catch (e) { data = null; }
    const r = await importNotes(data);
    say(r.text, r.ok);
  });

  /* Offline drafts (b62): what's typed is kept on this device; a round that can't be saved waits in a queue and is
     saved when the connection is back. Saving the same round twice writes the same document, so a retry is safe. */
  const mem = new Map();  /* used when this view has no browser storage */
  const store = {get: (k) => { try { if (window.localStorage) return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { /* fall through */ } return mem.has(k) ? mem.get(k) : null; },
    set: (k, v) => { try { if (window.localStorage) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return; } } catch (e) { /* fall through */ } if (v === null) mem.delete(k); else mem.set(k, v); }};
  const DRAFT = 'wb-round-draft', QUEUE = 'wb-round-queue';
  const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  function keepDraft() {
    if (!form.elements.date.value) return;
    const f = form.elements, r = {};
    RATINGS.forEach(([k]) => { r[k] = f['r_' + k].value; });
    store.set(DRAFT, {date: f.date.value, course: f.course.value, kind: f.kind.value, holes: f.holes.value, score: f.score.value, ratings: r,
      what: f.what.value, workon: f.workon.value, live: !!(f.live && f.live.checked), editing, photo: photo ? {id: photo.id} : null, holesList: holes, at: Date.now()});
  }
  function restoreDraft() {
    const d = store.get(DRAFT);
    if (!d || Date.now() - d.at > 14 * 864e5 || !(d.what || d.workon || d.course || d.score)) return false;
    const f = form.elements;
    f.date.value = d.date || localDate(); f.course.value = d.course || ''; f.kind.value = KINDS.includes(d.kind) ? d.kind : KINDS[1];
    f.holes.value = d.holes === '9' ? '9' : '18'; f.score.value = d.score || '';
    RATINGS.forEach(([k]) => { f['r_' + k].value = d.ratings && d.ratings[k] ? d.ratings[k] : ''; });
    f.what.value = d.what || ''; f.workon.value = d.workon || '';
    if (f.live) f.live.checked = !!d.live && f.kind.value === 'Tournament';
    editing = d.editing || null; photo = d.photo && typeof d.photo.id === 'string' ? {id: d.photo.id} : null;
    holes = Array.isArray(d.holesList) ? cleanCard({holes: d.holesList}).holes : [];
    drawHoles(); showPhoto();
    fillHole();
    if (editing) { $('round-save').textContent = editing.live ? 'Add to the round' : 'Update round'; $('round-cancel').hidden = false; }
    syncLive();
    say('Draft restored from this device.', true);
    return true;
  }
  async function flushQueue() {
    const q = store.get(QUEUE) || [];
    if (!q.length) return;
    const left = [];
    for (const job of q) { try { await within(WB.save(job.path, job.body), 8000); } catch (e) { left.push(job); } }
    store.set(QUEUE, left.length ? left : null);
    if (q.length > left.length) say(`Saved ${q.length - left.length} round${q.length - left.length === 1 ? '' : 's'} kept on this device while offline.`, true);
  }
  WB.flushRoundQueue = flushQueue;
  form.addEventListener('input', keepDraft);
  form.addEventListener('change', keepDraft);
  window.addEventListener('online', flushQueue);
  setTimeout(flushQueue, 1500);

  /* Save, edit, reset. */
  function reset() {
    store.set(DRAFT, null);
    form.reset();
    form.elements.date.value = localDate();
    editing = null; photo = null; holes = [];
    drawHoles(); showPhoto();
    $('round-save').textContent = 'Save round';
    $('round-cancel').hidden = true;
    hn = 1;
    syncLive();
    fillHole();
  }
  /* Tournament mode (b33): a tournament round in progress is record only. The checkbox shows for tournaments; while a
     saved round is live, editing adds notes without showing the earlier ones. */
  const join = (a, b) => [String(a || '').trim(), String(b || '').trim()].filter(Boolean).join('\n\n');
  function syncLive() {
    const f = form.elements, t = f.kind.value === 'Tournament', w = $('round-live-wrap'), n = $('round-live-note');
    if (w) w.hidden = !t;
    if (!t && f.live) f.live.checked = false;
    if (n) n.hidden = !(editing && editing.live);
  }
  form.elements.kind.addEventListener('change', () => { const f = form.elements; if (f.kind.value === 'Tournament' && !editing && f.live) f.live.checked = f.date.value === localDate(); syncLive(); });
  function collect() {
    const f = form.elements;
    const date = f.date.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { say('Add the date.', false); return null; }
    const ratings = {};
    RATINGS.forEach(([k]) => { const v = intIn(f['r_' + k].value, 1, 5); if (v !== null) ratings[k] = v; });
    let hs = holes.filter((h) => h.score !== null || h.par !== null || h.putts !== null || h.fairway !== null || h.green !== null || hasNote(h));
    const now = new Date().toISOString(), kind = KINDS.includes(f.kind.value) ? f.kind.value : KINDS[1];
    const live = kind === 'Tournament' && !!(f.live && f.live.checked), orig = editing && editing.orig && typeof editing.orig === 'object' ? editing.orig : {};
    if (editing && editing.live) hs = mergeHoles(Array.isArray(orig.holes) ? cleanCard({holes: orig.holes}).holes : [], hs);
    const what = editing && editing.live ? join(orig.what, f.what.value) : f.what.value.trim(), work = editing && editing.live ? join(orig.work_on, f.workon.value) : f.workon.value.trim();
    const body = Object.assign({}, orig, {schema: 1, date, course: f.course.value.trim().slice(0, 80), kind,
      holes_played: f.holes.value === '9' ? 9 : 18, score: intIn(f.score.value, 18, 200), ratings,
      what: what.slice(0, 4000), work_on: work.slice(0, 2000),
      card: photo ? {asset: photo.id} : null, holes: hs, created_at: editing ? editing.created_at : now, updated_at: now});
    if (live) body.live = true;
    else if (orig.live === true) { body.live = false; body.completed_at = now; }
    return body;
  }
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const g = WB.golfer();
    if (!editing && !g) { say('Pick a golfer at the top first.', false); return; }
    const body = collect();
    if (!body) return;
    const gid = editing ? editing.gid : g.id, id = editing ? editing.id : WB.newId('r');
    const btn = $('round-save');
    btn.disabled = true;
    const path = 'golfers/' + gid + '/rounds/' + id;
    try {
      await within(WB.save(path, body), 8000);
      const was = !!editing;
      reset();
      say(was ? 'Round updated.' : 'Round saved.', true);
    } catch (e) {
      const q = (store.get(QUEUE) || []).filter((j) => j.path !== path);
      q.push({path, body});
      store.set(QUEUE, q);
      reset();
      say('No connection: the round is kept on this device and will be saved when the connection is back.', true);
    }
    btn.disabled = false;
  });
  $('round-cancel').addEventListener('click', () => { reset(); say('', true); });
  function edit(gid, r) {
    const d = r.data, f = form.elements;
    reset();
    editing = {gid, id: r.id, created_at: typeof d.created_at === 'string' ? d.created_at : new Date().toISOString(), orig: d, live: d.live === true};
    f.date.value = d.date || localDate();
    f.course.value = d.course || '';
    f.kind.value = KINDS.includes(d.kind) ? d.kind : KINDS[1];
    f.holes.value = d.holes_played === 9 ? '9' : '18';
    f.score.value = d.score === null || d.score === undefined ? '' : d.score;
    RATINGS.forEach(([k]) => { const v = d.ratings && d.ratings[k]; f['r_' + k].value = v ? String(v) : ''; });
    f.what.value = d.live === true ? '' : d.what || '';
    f.workon.value = d.live === true ? '' : d.work_on || '';
    if (f.live) f.live.checked = d.live === true;
    photo = d.card && typeof d.card.asset === 'string' ? {id: d.card.asset} : null;
    holes = Array.isArray(d.holes) ? cleanCard({holes: d.holes}).holes : [];
    if (d.live === true) holes = holes.map((h) => ({hole: h.hole, par: h.par, score: h.score, putts: h.putts, fairway: h.fairway, green: h.green}));
    hn = 1;
    drawHoles(); showPhoto();
    $('round-save').textContent = d.live === true ? 'Add to the round' : 'Update round';
    $('round-cancel').hidden = false;
    syncLive();
    form.scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  /* The hole notes template in the form (b48): one hole at a time, for the phone. */
  let hn = 1;
  const hnMax = () => (form.elements.holes.value === '9' ? 9 : 18);
  function holeAt(n, make) {
    let h = holes.find((x) => x.hole === n);
    if (!h && make) { h = {hole: n, par: null, score: null, putts: null, fairway: null, green: null}; holes.push(h); holes.sort((a, b) => a.hole - b.hole); }
    return h || null;
  }
  function chipRow(box, list, multi, get, set) {
    box.replaceChildren();
    list.forEach((t) => {
      const b = document.createElement('button'), on = get().includes(t);
      b.type = 'button'; b.className = 'wb-chipbtn' + (on ? ' on' : ''); b.textContent = t; b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.addEventListener('click', () => {
        const cur = get();
        set(multi ? (cur.includes(t) ? cur.filter((x) => x !== t) : cur.concat([t])) : (cur.includes(t) ? [] : [t]));
        fillHole(); keepDraft();
        const again = [...box.children].find((x) => x.textContent === t);
        if (again) again.focus();
      });
      box.append(b);
    });
  }
  function syncHoleNums() {
    if (!$('round-hnotes')) return;
    const h = holeAt(hn, false) || {}, a = document.activeElement;
    if (a !== $('hn-par')) $('hn-par').value = h.par ? String(h.par) : '';
    if (a !== $('hn-score')) $('hn-score').value = h.score === null || h.score === undefined ? '' : h.score;
    $('hn-title').textContent = 'Hole ' + hn + (h.par ? ' · par ' + h.par : '');
  }
  function fillHole() {
    if (!$('round-hnotes')) return;
    hn = Math.max(1, Math.min(hnMax(), hn));
    const h = holeAt(hn, false) || {}, g = WB.golfer(), sp = $('hn-speaker');
    const opts = [g ? g.name : 'Golfer', 'Caddie', 'Coach'];
    if (h.speaker && !opts.includes(h.speaker)) opts.push(h.speaker);
    sp.replaceChildren(...[''].concat(opts).map((o) => { const e = document.createElement('option'); e.value = o; e.textContent = o || '–'; return e; }));
    sp.value = h.speaker || '';
    const keyed = (k) => () => { const x = holeAt(hn, false); return x && x[k] ? [x[k]] : []; };
    const setOne = (k) => (v) => { const x = holeAt(hn, true); if (v.length) x[k] = v[0]; else delete x[k]; };
    chipRow($('hn-issues'), ISSUES, true, () => (holeAt(hn, false) || {}).issues || [], (v) => { const x = holeAt(hn, true); if (v.length) x.issues = v; else delete x.issues; });
    chipRow($('hn-tempo'), TEMPOS, false, keyed('tempo'), setOne('tempo'));
    chipRow($('hn-mood'), MOODS, false, keyed('mood'), setOne('mood'));
    $('round-hnote').value = h.note || '';
    $('hn-well').value = h.well || '';
    $('hn-prev').disabled = hn <= 1; $('hn-next').disabled = hn >= hnMax();
    $('hn-sub').textContent = editing && editing.live ? 'Record only: notes saved earlier in this round stay hidden; what you add is kept with them.' : 'Hole notes are saved with the round.';
    syncHoleNums();
  }
  /* A live round's earlier hole notes are merged with what was added, never shown in the form. */
  function mergeHoles(a, b) {
    const by = new Map(a.map((h) => [h.hole, h]));
    b.forEach((h) => {
      const o = by.get(h.hole) || {};
      const m = Object.assign({}, o, {hole: h.hole, par: h.par, score: h.score, putts: h.putts, fairway: h.fairway, green: h.green});
      const note = join(o.note, h.note), well = [o.well, h.well].filter(Boolean).join('; '), iss = [...new Set([].concat(o.issues || [], h.issues || []))];
      if (note) m.note = note.slice(0, 1000); if (well) m.well = well.slice(0, 200); if (iss.length) m.issues = iss;
      ['tempo', 'mood', 'speaker'].forEach((k) => { if (h[k]) m[k] = h[k]; });
      by.set(h.hole, m);
    });
    return [...by.values()].sort((x, y) => x.hole - y.hole);
  }
  if ($('round-hnotes')) {
    const upd = (k, v) => { const x = holeAt(hn, true); if (v) x[k] = v; else delete x[k]; keepDraft(); };
    $('hn-par').addEventListener('change', () => { holeAt(hn, true).par = intIn($('hn-par').value, 3, 6); drawHoles(); keepDraft(); });
    $('hn-score').addEventListener('input', () => { holeAt(hn, true).score = intIn($('hn-score').value, 1, 15); drawHoles(); keepDraft(); });
    $('hn-speaker').addEventListener('change', () => upd('speaker', $('hn-speaker').value.slice(0, 40)));
    $('round-hnote').addEventListener('input', () => upd('note', $('round-hnote').value.slice(0, 1000)));
    $('hn-well').addEventListener('input', () => upd('well', $('hn-well').value.slice(0, 200)));
    $('hn-prev').addEventListener('click', () => { hn--; fillHole(); });
    $('hn-next').addEventListener('click', () => { hn++; fillHole(); });
    form.elements.holes.addEventListener('change', fillHole);
  }
  /* One hole note: hole, par and score coloured by result, what went wrong, tempo, mood, the note, who said it. */
  function noteItem(h, d) {
    const li = el('li', 'wb-hn-item'), head = el('p', 'wb-hn-h');
    if (d) head.append(el('span', 'wb-hn-where', [d.date, d.kind, d.course].filter(Boolean).join(' · ') + ' · '));
    head.append(el('b', '', 'Hole ' + h.hole));
    if (h.par) head.append(el('span', 'wb-sub', ' · par ' + h.par));
    if (h.score !== null && h.score !== undefined) { const dv = h.par ? h.score - h.par : null; head.append(' ', el('span', 'wb-sc ' + (dv === null ? '' : dv <= -1 ? 'sc-b' : dv === 0 ? 'sc-p' : dv === 1 ? 'sc-o' : 'sc-d'), String(h.score))); }
    li.append(head);
    const tags = [].concat(h.issues || [], h.tempo ? [h.tempo + ' tempo'] : [], h.mood ? [h.mood] : []);
    if (tags.length) { const p = el('p', 'wb-round-ratings'); tags.forEach((t, i) => p.append(el('span', 'wb-chip ' + (i < (h.issues || []).length ? 'warn' : 'none'), t))); li.append(p); }
    if (h.note) li.append(el('p', '', h.note + (h.speaker ? ' (' + h.speaker + ')' : '')));
    if (h.well) li.append(el('p', 'wb-note', 'Went well: ' + h.well));
    return li;
  }
  const HF = {issue: [], course: '', kind: '', hole: ''};
  dash.draw('holenotes', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g) return;
    const rs = WB.roundsFor(g.id);
    if (rs === null) { box.append(el('p', 'wb-note', 'Loading rounds…')); return; }
    const n = Number(dash.params().range), cut = n > 0 ? new Date(Date.now() - n * 7 * 864e5).toISOString().slice(0, 10) : '';
    const rounds = rs.map((r) => Object.assign({id: r.id}, r.data || {})).filter((d) => d.live !== true && /^\d{4}-\d{2}-\d{2}$/.test(d.date || '') && d.date >= cut);
    const all = [];
    rounds.forEach((d) => cleanCard({holes: d.holes}).holes.filter(hasNote).forEach((h) => all.push({d, h})));
    if (!all.length) { box.append(el('p', 'wb-note', `No hole notes for ${g.name} in this date range yet. Add them under Hole notes in the round form.`)); return; }
    const bar = el('div', 'wb-hn-filters');
    const found = [...new Set(all.flatMap(({h}) => h.issues || []))], list = ISSUES.filter((t) => found.includes(t)).concat(found.filter((t) => !ISSUES.includes(t)));
    const chips = el('div', 'wb-hn-chips');
    chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Filter by what went wrong');
    list.forEach((t) => { const on = HF.issue.includes(t), b = el('button', 'wb-chipbtn' + (on ? ' on' : ''), t); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.addEventListener('click', () => { HF.issue = on ? HF.issue.filter((x) => x !== t) : HF.issue.concat([t]); dash.redraw('holenotes'); }); chips.append(b); });
    const sel = (label, key, opts) => { const l = el('label', '', label), s2 = el('select'); [['', 'All']].concat(opts.map((o) => [String(o), String(o)])).forEach(([v, t]) => { const o = el('option', '', t); o.value = v; s2.append(o); }); s2.value = HF[key]; s2.addEventListener('change', () => { HF[key] = s2.value; dash.redraw('holenotes'); }); l.append(s2); return l; };
    const courses = [...new Set(rounds.map((d) => d.course).filter(Boolean))].sort(), kinds = KINDS.filter((k) => rounds.some((d) => d.kind === k));
    const holesN = [...new Set(all.map(({h}) => h.hole))].sort((a, b) => a - b);
    bar.append(chips);
    const row = el('div', 'wb-hn-sels');
    row.append(sel('Course', 'course', courses), sel('Kind', 'kind', kinds), sel('Hole', 'hole', holesN));
    bar.append(row);
    box.append(bar);
    const shown = all.filter(({d, h}) => (!HF.issue.length || (h.issues || []).some((t) => HF.issue.includes(t))) && (!HF.course || d.course === HF.course) && (!HF.kind || d.kind === HF.kind) && (!HF.hole || h.hole === Number(HF.hole)))
      .sort((a, b) => b.d.date.localeCompare(a.d.date) || a.h.hole - b.h.hole);
    box.append(el('p', 'wb-sub', `${shown.length} of ${all.length} hole note${all.length === 1 ? '' : 's'}${shown.length > 200 ? '; the newest 200 are shown' : ''}.`));
    const ul = el('ul', 'wb-hn-list');
    shown.slice(0, 200).forEach(({d, h}) => ul.append(noteItem(h, d)));
    box.append(ul);
  });

  /* The list of rounds for the golfer picked at the top. */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  function liveItem(g, r) {
    const d = r.data || {}, li = el('li', 'wb-card wb-round wb-round-live');
    const scored = (Array.isArray(d.holes) ? d.holes : []).filter((h) => h && typeof h.score === 'number').length;
    li.append(el('h3', '', [d.date, d.kind, d.course].filter(Boolean).join(' · ')));
    const badge = el('p', 'wb-round-ratings');
    badge.append(el('span', 'wb-chip warn', 'In progress · record only'));
    li.append(badge);
    li.append(el('p', 'wb-note', `${scored ? scored + ' hole' + (scored === 1 ? '' : 's') + ' scored' : 'No holes scored yet'}${d.what || d.work_on ? '; notes saved' : ''}. Notes, ratings and stats show once the round is marked complete.`));
    const acts = el('div', 'wb-actions wb-write');
    const add = el('button', 'wb-btn wb-btn-sm', 'Add notes'); add.type = 'button'; add.addEventListener('click', () => edit(g.id, r));
    const done = el('button', 'wb-btn wb-btn-sm wb-btn-main', 'Mark the round complete'); done.type = 'button';
    done.addEventListener('click', async () => { done.disabled = true; try { await WB.patch('golfers/' + g.id + '/rounds/' + r.id, {live: false, completed_at: new Date().toISOString()}); } catch (e) { done.disabled = false; say('Not saved. Try again when the connection is back.', false); } });
    acts.append(add, done);
    if (typeof window.confirmButton === 'function') acts.append(window.confirmButton('Delete', 'Delete this round', () => WB.remove('golfers/' + g.id + '/rounds/' + r.id)));
    li.append(acts);
    return li;
  }
  function item(g, r) {
    const d = r.data || {};
    if (d.live === true) return liveItem(g, r);
    const li = el('li', 'wb-card wb-round');
    const s = sums(Array.isArray(d.holes) ? cleanCard({holes: d.holes}).holes : []);
    const score = typeof d.score === 'number' ? d.score : s.all ? s.score : null;
    li.append(el('h3', '', [d.date, d.kind, d.course].filter(Boolean).join(' · ')));
    const line = el('p', 'wb-round-score');
    line.textContent = score === null ? 'No score entered' : 'Score ' + score + (s.all && s.toPar !== null ? ' (' + (s.toPar > 0 ? '+' : '') + s.toPar + ')' : '') +
      (s.putts !== null ? ' · ' + s.putts + ' putts' : '') + (s.fwOf ? ' · fairways ' + s.fw + '/' + s.fwOf : '') + (s.girOf ? ' · greens ' + s.gir + '/' + s.girOf : '');
    li.append(line);
    const rt = d.ratings && typeof d.ratings === 'object' ? d.ratings : {};
    const chips = el('p', 'wb-round-ratings');
    RATINGS.forEach(([k, l]) => { const v = intIn(rt[k], 1, 5); if (v !== null) chips.append(el('span', 'wb-chip ' + (v >= 4 ? 'ok' : v <= 2 ? 'warn' : 'none'), l + ' ' + v + '/5')); });
    if (chips.childNodes.length) li.append(chips);
    if (typeof d.what === 'string' && d.what) li.append(el('p', '', d.what.slice(0, 4000)));
    if (typeof d.work_on === 'string' && d.work_on) li.append(el('p', 'wb-note', 'Work on: ' + d.work_on.slice(0, 2000)));
    const hnotes = (Array.isArray(d.holes) ? cleanCard({holes: d.holes}).holes : []).filter(hasNote);
    if (hnotes.length) { const ul = el('ul', 'wb-hn-list wb-hn-in'); hnotes.forEach((h) => ul.append(noteItem(h, null))); li.append(ul); }
    if (d.card && typeof d.card.asset === 'string' && /^[A-Za-z0-9_-]+$/.test(d.card.asset)) {
      const a = el('a'); a.href = '/_blob/' + d.card.asset; a.target = '_blank'; a.rel = 'noopener';
      const img = el('img', 'wb-round-thumb'); img.src = a.href; img.alt = 'Scorecard photo, ' + (d.date || ''); img.loading = 'lazy';
      a.append(img); li.append(a);
    }
    if (Array.isArray(d.clips) && d.clips.length) {
      const cl = el('div', 'wb-round-clips');
      d.clips.forEach((c, i) => {
        if (!c || typeof c.asset !== 'string' || !/^[A-Za-z0-9_-]+$/.test(c.asset)) return;
        const row = el('div', 'wb-round-clip'), au = el('audio');
        au.controls = true; au.preload = 'none'; au.src = '/_blob/' + c.asset;
        au.setAttribute('aria-label', `Voice clip ${i + 1} from the phone`);
        row.append(el('span', 'wb-note', `Voice clip ${i + 1}${Number.isFinite(c.secs) && c.secs ? ` · ${c.secs} s` : ''}`), au);
        cl.append(row);
      });
      if (cl.childNodes.length) li.append(cl);
    }
    const acts = el('div', 'wb-actions wb-write');
    const eb = el('button', 'wb-btn wb-btn-sm', 'Edit'); eb.type = 'button'; eb.addEventListener('click', () => edit(g.id, r));
    acts.append(eb);
    if (typeof window.confirmButton === 'function') acts.append(window.confirmButton('Delete', 'Delete this round', () => WB.remove('golfers/' + g.id + '/rounds/' + r.id)));
    li.append(acts);
    return li;
  }
  dash.draw('rounds', (box) => {
    box.textContent = '';
    const g = WB.golfer();
    if (!g) { box.append(el('p', 'wb-note', 'Pick a golfer at the top.')); return; }
    const rs = WB.roundsFor(g.id);
    if (rs === null) { box.append(el('p', 'wb-note', 'Loading rounds…')); return; }
    if (!rs.length) { box.append(el('p', 'wb-note', 'No rounds for ' + g.name + ' yet.')); return; }
    const live = rs.filter((r) => r.data && r.data.live === true);
    if (live.length) box.append(el('p', 'wb-msg wb-warnc wb-live-banner', `Tournament round in progress: record only. Under Rule 4.3a(3) you can record during the round for use afterwards, but not analyze it, so ${live.length === 1 ? 'its' : 'their'} notes, ratings and stats stay hidden and out of the patterns until ${live.length === 1 ? 'it is' : 'they are'} marked complete.`));
    const ul = el('ul', 'wb-rounds');
    rs.slice().sort((a, b) => String((b.data || {}).date).localeCompare(String((a.data || {}).date))).forEach((r) => ul.append(item(g, r)));
    box.append(ul);
  });

  reset();
  restoreDraft();
})();
