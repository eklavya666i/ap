/* Coaching (backlog b67–b69): lessons and calls from the swing, putting, mental and fitness coaches, per golfer.
   A lesson is golfers/{id}/lessons/{lesson} (date, coach area and name, kind, title, source, size); its transcript is
   kept apart in golfers/{id}/lesson_text/{lesson} (and {lesson}-p2, -p3 … for long ones, under 180,000 characters
   each), read only when a lesson is opened or searched. Text comes in by paste, by dictation (the Speak button the
   Round journal wires) or from a file read on this device: .txt, .md, .vtt and .srt subtitles, .docx, and the text of
   simple .pdf files. Owner-only like every other path; never in git. */
(function () {
  'use strict';
  const form = document.getElementById('coach-form');
  if (!form || !window.WB || !window.dash) return;
  const $ = (id) => document.getElementById(id);
  const AREAS = ['Swing', 'Putting', 'Mental', 'Fitness'], KINDS = ['Lesson', 'Call', 'Video review'], PART = 180000, MAXTEXT = 900000;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const button = (text, fn, cls) => { const b = el('button', 'wb-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const localDate = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const fmtDay = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'}) : ''; };
  const words = (t) => (String(t).match(/\S+/g) || []).length;
  const msg = $('coach-msg');
  const say = (t, ok) => { msg.textContent = t || ''; msg.className = 'wb-msg ' + (ok ? 'wb-good' : 'wb-badc'); msg.hidden = !t; };
  let source = 'paste', fileName = '';

  /* Files read on this device. Subtitles lose their numbers and timings; .docx is unzipped in the browser. */
  function subtitles(t) {
    return String(t).replace(/^﻿/, '').replace(/\r/g, '').split('\n')
      .filter((l) => !/^WEBVTT/.test(l) && !/^\d+$/.test(l.trim()) && !/-->/.test(l) && !/^(NOTE|STYLE|REGION)\b/.test(l))
      .map((l) => l.replace(/<[^>]+>/g, '').trim()).filter(Boolean)
      .reduce((out, l) => (out.length && out[out.length - 1] === l ? out : out.concat([l])), []).join('\n');
  }
  async function inflate(data, kind) {
    if (typeof DecompressionStream !== 'function') throw new Error('this browser can’t unpack the file');
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream(kind))).arrayBuffer();
  }
  async function zipEntry(buf, name) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf);
    let e = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('not a .docx file');
    let p = dv.getUint32(e + 16, true);
    const n = dv.getUint16(e + 10, true), dec = new TextDecoder();
    for (let k = 0; k < n && dv.getUint32(p, true) === 0x02014b50; k++) {
      const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), at = dv.getUint32(p + 42, true);
      if (dec.decode(u8.subarray(p + 46, p + 46 + nl)) === name) {
        const start = at + 30 + dv.getUint16(at + 26, true) + dv.getUint16(at + 28, true), data = u8.subarray(start, start + size);
        if (method === 0) return dec.decode(data);
        if (method === 8) return dec.decode(await inflate(data, 'deflate-raw'));
        throw new Error('this .docx is packed in a way that can’t be read here');
      }
      p += 46 + nl + xl + cl;
    }
    throw new Error('no document text in the file');
  }
  async function docxText(buf) {
    const xml = await zipEntry(buf, 'word/document.xml');
    return xml.replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
  }
  /* Simple PDFs only: literal text in plain or Flate streams. Anything else is reported, never guessed. */
  async function pdfText(buf) {
    const u8 = new Uint8Array(buf), bin = new TextDecoder('latin1').decode(u8), out = [];
    const re = /stream\r?\n/g;
    let m;
    while ((m = re.exec(bin)) && out.join('').length < MAXTEXT) {
      const start = m.index + m[0].length, end = bin.indexOf('endstream', start);
      if (end < 0) break;
      const dict = bin.slice(Math.max(0, m.index - 400), m.index);
      let t = null;
      if (/\/FlateDecode/.test(dict)) { try { t = new TextDecoder('latin1').decode(await inflate(u8.subarray(start, end), 'deflate')); } catch (e) { t = null; } }
      else if (!/\/Filter/.test(dict)) t = bin.slice(start, end);
      re.lastIndex = end;
      if (!t || !/T[jJ*]/.test(t)) continue;
      const unesc = (s) => s.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (a, c) => ({n: '\n', r: '', t: '\t', b: '', f: '', '(': '(', ')': ')', '\\': '\\'}[c] !== undefined ? {n: '\n', r: '', t: '\t', b: '', f: '', '(': '(', ')': ')', '\\': '\\'}[c] : String.fromCharCode(parseInt(c, 8))));
      let line = '';
      t.replace(/\[((?:[^\]\\]|\\.)*)\]\s*TJ|\(((?:[^)\\]|\\.)*)\)\s*(?:Tj|'|")|(T\*|Td|TD|ET)/g, (all, arr, str, op) => {
        if (arr !== undefined) { arr.replace(/\(((?:[^)\\]|\\.)*)\)|(-?\d+(?:\.\d+)?)/g, (a, s2, kern) => { if (s2 !== undefined) line += unesc(s2); else if (Number(kern) < -200) line += ' '; return a; }); }
        else if (str !== undefined) line += unesc(str);
        else if (line.trim()) { out.push(line.trim()); line = ''; }
        return all;
      });
      if (line.trim()) out.push(line.trim());
    }
    const text = out.join('\n'), letters = (text.match(/[A-Za-z]/g) || []).length;
    if (text.length < 80 || letters / Math.max(1, text.length) < 0.55) throw new Error('this PDF’s text can’t be read here. Open it, select all the text, copy it and paste it in');
    return text;
  }
  async function readFile(f) {
    const name = String(f.name || 'file'), ext = (name.match(/\.([a-z0-9]+)$/i) || [])[1] || '';
    if (f.size > 20e6) throw new Error('the file is over 20 MB');
    if (/^(txt|md|text)$/i.test(ext) || (!ext && /^text\//.test(f.type))) return (await f.text()).replace(/^﻿/, '');
    if (/^(vtt|srt)$/i.test(ext)) return subtitles(await f.text());
    if (/^docx$/i.test(ext)) return docxText(await f.arrayBuffer());
    if (/^pdf$/i.test(ext)) return pdfText(await f.arrayBuffer());
    throw new Error('use a .txt, .vtt, .srt, .docx or .pdf file');
  }
  WB.coachRead = {subtitles, docxText, pdfText, readFile};

  $('coach-file').addEventListener('change', async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    say('Reading ' + f.name + '…', true);
    try {
      const t = (await readFile(f)).trim();
      if (!t) throw new Error('the file has no text');
      const ta = form.elements.text;
      ta.value = (ta.value.trim() ? ta.value.trim() + '\n\n' : '') + t.slice(0, MAXTEXT);
      source = 'file'; fileName = f.name.slice(0, 120);
      if (!form.elements.title.value) form.elements.title.value = f.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 120);
      say(`Read ${words(t).toLocaleString('en-US')} words from ${f.name}. Check the coach and date, then save.`, true);
    } catch (e) { say('Couldn’t read ' + f.name + ': ' + String((e && e.message) || e) + '.', false); }
  });
  form.elements.text.addEventListener('input', () => { if (source === 'paste' && document.activeElement !== form.elements.text) source = 'dictation'; });

  function reset() {
    form.reset();
    form.elements.date.value = localDate();
    source = 'paste'; fileName = '';
  }
  /* Each part stays under the db's 256 KB a document: at most PART characters and about 220 KB once written, so a
     transcript in Hindi or another script with wide characters splits into more parts. */
  const jsonBytes = (s) => { const j = JSON.stringify(s); let n = 0; for (let i = 0; i < j.length; i++) { const c = j.charCodeAt(i); if (c < 0x80) n++; else if (c < 0x800) n += 2; else if (c >= 0xD800 && c <= 0xDBFF) { n += 4; i++; } else n += 3; } return n; };
  function splitText(text) {
    const parts = [];
    for (let i = 0; i < text.length;) {
      let n = Math.min(PART, text.length - i), b;
      while (n > 2000 && (b = jsonBytes(text.slice(i, i + n))) > 220000) n = Math.floor(n * 215000 / b);
      if (i + n < text.length) { const c = text.charCodeAt(i + n - 1); if (c >= 0xD800 && c <= 0xDBFF) n--; }
      parts.push(text.slice(i, i + n));
      i += n;
    }
    return parts;
  }
  WB.coachSplit = splitText;
  async function saveLesson() {
    const g = WB.golfer(), f = form.elements;
    if (!g) { say('Pick a golfer at the top first.', false); return null; }
    const text = f.text.value.trim().slice(0, MAXTEXT);
    if (!text) { say('Paste the transcript, upload a file or say a summary first.', false); return null; }
    const id = WB.newId('l'), now = new Date().toISOString(), parts = splitText(text);
    const lesson = {schema: 1, date: /^\d{4}-\d{2}-\d{2}$/.test(f.date.value) ? f.date.value : localDate(), area: AREAS.includes(f.area.value) ? f.area.value : AREAS[0],
      coach: f.coach.value.trim().slice(0, 60), kind: KINDS.includes(f.kind.value) ? f.kind.value : KINDS[0], title: f.title.value.trim().slice(0, 120),
      source, file: fileName, chars: text.length, words: words(text), parts: parts.length, insights: null, created_at: now, updated_at: now};
    $('coach-save').disabled = true;
    try {
      for (let k = 0; k < parts.length; k++) await WB.save(`golfers/${g.id}/lesson_text/${id}${k ? '-p' + (k + 1) : ''}`, {text: parts[k], part: k + 1, parts: parts.length});
      await WB.save(`golfers/${g.id}/lessons/${id}`, lesson);
      say(`Saved the ${lesson.area.toLowerCase()} ${lesson.kind.toLowerCase()} from ${fmtDay(lesson.date)}.`, true);
      reset();
      return {gid: g.id, id, lesson};
    } catch (e) { say('Not saved. Try again when the connection is back.', false); return null; }
    finally { $('coach-save').disabled = false; }
  }
  form.addEventListener('submit', async (ev) => { ev.preventDefault(); const r = await saveLesson(); if (r && typeof WB.coachAfterSave === 'function') WB.coachAfterSave(r); });

  /* Transcripts, read on demand and kept in memory for this visit. */
  const texts = new Map();
  async function lessonText(gid, l) {
    const key = gid + '/' + l.id;
    if (texts.has(key)) return texts.get(key);
    const n = Math.max(1, Math.min(10, Number(l.data.parts) || 1)), out = [];
    for (let k = 0; k < n; k++) {
      const s = await WB.db.doc(`golfers/${gid}/lesson_text/${l.id}${k ? '-p' + (k + 1) : ''}`).get();
      const d = s && s.exists ? s.data() : null;
      if (d && typeof d.text === 'string') out.push(d.text);
    }
    const t = out.join('');
    texts.set(key, t);
    return t;
  }
  WB.lessonText = lessonText;

  const LESSONS = (g) => (WB.lessonsFor(g.id) || []).filter((l) => l.data && typeof l.data.date === 'string').sort((a, b) => b.data.date.localeCompare(a.data.date) || String(b.data.created_at).localeCompare(String(a.data.created_at)));
  WB.coachLessons = (g) => LESSONS(g);
  WB.coachFinding = (g) => {
    const ls = LESSONS(g);
    if (!ls.length) return {title: `No coaching notes for ${g.name} yet`, sub: 'Add a lesson, call or video review below: paste the transcript, upload it, or say a short summary.'};
    const coaches = new Set(ls.map((l) => (l.data.coach || l.data.area).toLowerCase())), last = ls[0].data;
    return {title: `${ls.length} lesson${ls.length === 1 ? '' : 's'} from ${coaches.size} coach${coaches.size === 1 ? '' : 'es'}; the latest is ${last.area.toLowerCase()}`,
      sub: `Last: ${last.kind.toLowerCase()} with ${last.coach || 'the ' + last.area.toLowerCase() + ' coach'} on ${fmtDay(last.date)}.`};
  };

  const open = new Set();
  const Q = {q: '', hits: null, busy: false};
  async function search(g) {
    const q = Q.q.trim().toLowerCase();
    if (q.length < 2) { Q.hits = null; dash.redraw('coach'); return; }
    Q.busy = true; dash.redraw('coach');
    const hits = new Map();
    for (const l of LESSONS(g)) {
      let t = '';
      try { t = await lessonText(g.id, l); } catch (e) { t = ''; }
      const meta = [l.data.area, l.data.coach, l.data.kind, l.data.title, l.data.insights ? JSON.stringify(l.data.insights) : ''].join(' ').toLowerCase();
      const snips = [];
      let i = t.toLowerCase().indexOf(q);
      while (i >= 0 && snips.length < 3) { snips.push(t.slice(Math.max(0, i - 70), i + q.length + 90).replace(/\s+/g, ' ')); i = t.toLowerCase().indexOf(q, i + q.length); }
      if (snips.length || meta.includes(q)) hits.set(l.id, snips);
    }
    if (Q.q.trim().toLowerCase() === q) { Q.hits = hits; Q.busy = false; dash.redraw('coach'); }
  }
  function marked(text, q) {
    const p = el('p', 'wb-coach-snip'), lo = text.toLowerCase();
    let at = 0, i = lo.indexOf(q);
    p.append('…');
    while (i >= 0) { p.append(text.slice(at, i)); p.append(el('mark', '', text.slice(i, i + q.length))); at = i + q.length; i = lo.indexOf(q, at); }
    p.append(text.slice(at) + '…');
    return p;
  }

  function lessonCard(g, l) {
    const d = l.data, li = el('li', 'wb-card wb-lesson');
    li.dataset.lesson = l.id;
    li.append(el('h3', '', [fmtDay(d.date), d.area, d.coach, d.kind].filter(Boolean).join(' · ')));
    if (d.title) li.append(el('p', 'wb-lesson-title', d.title));
    li.append(el('p', 'wb-sub', `${(d.words || 0).toLocaleString('en-US')} words · ${d.source === 'file' ? 'from ' + (d.file || 'a file') : d.source === 'dictation' ? 'dictated' : 'typed or pasted'}`));
    if (typeof WB.coachInsightsCard === 'function') WB.coachInsightsCard(li, g, l);
    if (Q.hits && Q.hits.get(l.id) && Q.hits.get(l.id).length) Q.hits.get(l.id).forEach((s) => li.append(marked(s, Q.q.trim().toLowerCase())));
    const acts = el('div', 'wb-actions');
    const isOpen = open.has(l.id);
    acts.append(button(isOpen ? 'Hide the transcript' : 'Read the transcript', () => { if (isOpen) open.delete(l.id); else open.add(l.id); dash.redraw('coach'); }));
    if (typeof window.confirmButton === 'function') {
      const w = el('span', 'wb-write');
      w.append(window.confirmButton('Delete', 'Delete this lesson and its transcript', async () => {
        for (let k = (Number(d.parts) || 1); k >= 1; k--) { try { await WB.remove(`golfers/${g.id}/lesson_text/${l.id}${k > 1 ? '-p' + k : ''}`); } catch (e) { /* none */ } }
        await WB.remove(`golfers/${g.id}/lessons/${l.id}`);
        texts.delete(g.id + '/' + l.id);
      }));
      acts.append(w);
    }
    li.append(acts);
    if (isOpen) {
      const t = el('div', 'wb-lesson-text', 'Loading the transcript…');
      t.tabIndex = 0;
      li.append(t);
      lessonText(g.id, l).then((x) => { t.textContent = x || 'The transcript couldn’t be loaded.'; }, () => { t.textContent = 'The transcript couldn’t be loaded.'; });
    }
    return li;
  }

  dash.draw('coach', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g) return;
    const all = WB.lessonsFor(g.id);
    if (all === null) { box.append(el('p', 'wb-note', 'Loading lessons…')); return; }
    const ls = LESSONS(g);
    const names = [...new Set(ls.map((l) => l.data.coach).filter(Boolean))].sort();
    const dl = $('coach-names');
    if (dl && dl.children.length !== names.length) dl.replaceChildren(...names.map((n) => { const o = el('option'); o.value = n; return o; }));
    if (!ls.length) { box.append(el('p', 'wb-note', `No lessons for ${g.name} yet.`)); return; }
    if (typeof WB.coachOverview === 'function') WB.coachOverview(box, g, ls);
    const sr = el('div', 'wb-coach-search'), lab = el('label', '', 'Search lessons and transcripts'), inp = el('input');
    inp.type = 'search'; inp.value = Q.q; inp.placeholder = 'A coach, a topic or a word';
    inp.addEventListener('change', () => { Q.q = inp.value; search(g); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); Q.q = inp.value; search(g); } });
    lab.append(inp);
    sr.append(lab);
    if (Q.busy) sr.append(el('p', 'wb-sub', 'Searching…'));
    else if (Q.hits) sr.append(el('p', 'wb-sub', `${Q.hits.size} of ${ls.length} lessons match “${Q.q.trim()}”.`));
    box.append(sr);
    const shown = Q.hits ? ls.filter((l) => Q.hits.has(l.id)) : ls;
    const ul = el('ul', 'wb-lessons');
    shown.forEach((l) => ul.append(lessonCard(g, l)));
    box.append(ul);
  });

  reset();
})();
