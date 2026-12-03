/* Swing-length tagging (b60; design package FR-28, Data hub): the shots of a session in order as a strip (bar height =
   club speed), with the swing length club speed says for each untagged wedge or short-iron shot: its share of the
   club's full-swing speed (the 90th percentile of all its shots) is full from 92%, ¾ from 80%, ½ from 65%, else ¼,
   the same rule Partial shots uses for its suggestions. Neighbouring shots with the same club and the same length form
   a block. A block is sure (high) when it has 3 or more shots whose typical share sits 3 points or more from a
   boundary; close (medium) from 1.5 points; else unsure. Each block can be saved as a tag, with its shots nudged and
   its length changed first; Confirm saves every sure block at once. Tags are added to the session's tags list (never
   replacing a stored one), with src 'speed'. */
(function () {
  'use strict';
  if (!window.WB || !window.dash || !window.LAB) return;
  const X = window.LAB, el = X.el, LENS = ['¼', '½', '¾', 'Full'], CUTS = [0.92, 0.8, 0.65];
  const isShort = (s) => s.cat === 'wedge' || s.key === 'i9' || s.key === 'i8';
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const median = (a) => { const s = a.filter(isNum).sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
  const ok = (name) => { const d = dash.data(name); return d.status === 'ok' ? d.data : null; };
  const lenOf = (r) => (r >= CUTS[0] ? 'Full' : r >= CUTS[1] ? '¾' : r >= CUTS[2] ? '½' : '¼');
  const margin = (r) => Math.min(...CUTS.map((c) => Math.abs(r - c)));
  const CLS = {'¼': 'st-q', '½': 'st-h', '¾': 'st-t', Full: 'st-f'};
  const day = (s) => { const d = /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(s + 'T12:00:00Z') : null; return d ? d.toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'}) : '—'; };
  let cur = null;

  dash.calc('swingtag', {
    inputs: ['labshots', 'imports'],
    fn: (all, ims) => {
      if (!all || !ims) return null;
      const part = new Set(all.filter((s) => s.swing && s.swing !== 'Full').map((s) => s.key));
      const full = {};
      all.filter((s) => s.used && (isShort(s) || part.has(s.key)) && isNum(s.club_speed)).forEach((s) => { (full[s.key] = full[s.key] || []).push(s.club_speed); });
      Object.keys(full).forEach((k) => { full[k] = full[k].length >= 5 ? X.qt(full[k], 0.9) : null; });
      const bySid = new Map();
      all.forEach((s) => { const a = bySid.get(s.sid) || []; a.push(s); bySid.set(s.sid, a); });
      const sessions = [];
      ims.forEach((i) => {
        const shots = (bySid.get(i.id) || []).slice().sort((a, b) => a.k - b.k);
        const cand = shots.filter((s) => s.used && (isShort(s) || part.has(s.key)) && isNum(s.club_speed) && full[s.key]);
        if (!cand.length) return;
        const rows = shots.map((s) => {
          const c = cand.indexOf(s) >= 0, r = c ? s.club_speed / full[s.key] : null;
          return {k: s.k, n: s.n, key: s.key, name: s.name, cs: s.club_speed, carry: s.carry, tagged: s.swing || null, r, says: c && !s.swing ? lenOf(r) : null, used: s.used};
        });
        const blocks = [];
        let b = null;
        rows.forEach((x) => {
          if (!x.says) { b = null; return; }
          if (b && b.key === x.key && b.len === x.says && x.k === b.to + 1) { b.to = x.k; b.rs.push(x.r); }
          else { b = {from: x.k, to: x.k, key: x.key, name: x.name, len: x.says, rs: [x.r]}; blocks.push(b); }
        });
        blocks.forEach((bk) => {
          const m = margin(median(bk.rs)), n = bk.rs.length;
          bk.n = n; bk.conf = n >= 3 && m >= 0.03 ? 'high' : n >= 2 && m >= 0.015 ? 'medium' : 'low';
          delete bk.rs;
        });
        const open = rows.filter((x) => x.says).length;
        if (open) sessions.push({sid: i.id, date: i.date, file: i.file, imported_at: i.imported_at || '', rows, blocks, open});
      });
      sessions.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.imported_at).localeCompare(String(a.imported_at)));
      return {sessions};
    },
  });

  async function addTags(sid, list) {
    const g = WB.golfer(), ims = ok('imports') || [], s = ims.find((i) => i.id === sid);
    if (!g || !s) return false;
    const stored = s._doc && Array.isArray(s._doc.tags) ? s._doc.tags : [], at = new Date().toISOString();
    const add = list.map((t) => ({from: t.from, to: t.to, drill: '', swing: t.len, tee: '', intent: '', target: '', at, src: 'speed'}));
    await WB.patch(WB.sessionPath(sid, g.id), {tags: stored.concat(add)});
    return true;
  }

  dash.draw('swingtag', (box) => {
    box.replaceChildren();
    const g = WB.golfer(), d = ok('swingtag');
    if (!g) return;
    if (!d) { box.append(el('p', 'wb-note', 'Loading…')); return; }
    box.append(el('p', 'wb-sub', 'Club speed says how long a wedge or short-iron swing was: its share of that club’s full-swing speed. Shots in a row with the same club and length form a block. Confirm the sure ones in one tap, or fix a block’s shots or length first. Tags are added to the session and can be removed under Shots.'));
    if (!d.sessions.length) { box.append(el('p', 'wb-note', 'Every wedge and short-iron shot in this date range has a swing length, or there aren’t 5 shots of a club yet to know its full speed.')); return; }
    if (!d.sessions.some((s) => s.sid === cur)) cur = d.sessions[0].sid;
    X.chips(box, d.sessions.slice(0, 8).map((s) => [s.sid, `${day(s.date)} · ${s.open} to tag`]), cur, (id) => { cur = id; dash.schedule(); }, 'Session');
    const S = d.sessions.find((s) => s.sid === cur);
    /* The strip: every shot in order, height = club speed, coloured by its length (tagged solid, suggested pale). */
    const maxCs = Math.max(...S.rows.map((x) => (isNum(x.cs) ? x.cs : 0)), 1), bw = 9, gap = 2, H = 120, W = Math.max(320, S.rows.length * (bw + gap) + 8);
    const wrap = el('div', 'st-wrap');
    let o = `<svg class="st-strip" width="${W}" height="${H + 18}" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="${S.rows.length} shots in order; bar height is club speed">`;
    S.rows.forEach((x, i) => {
      const h = isNum(x.cs) ? Math.max(3, x.cs / maxCs * (H - 6)) : 3, xx = 4 + i * (bw + gap), len = x.tagged || x.says;
      const cls = len ? CLS[len] || 'st-o' : 'st-o';
      o += `<rect x="${xx}" y="${(H - h).toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="2" class="${cls}${x.tagged ? '' : x.says ? ' st-sug' : ' st-none'}"><title>Shot ${x.n}: ${x.name}${isNum(x.cs) ? `, ${x.cs.toFixed(1)} mph club speed` : ''}${x.tagged ? `, tagged ${x.tagged}` : x.says ? `, speed says ${x.says} (${Math.round(x.r * 100)}% of full)` : ''}</title></rect>`;
      if ((i + 1) % 10 === 0) o += `<text x="${xx + bw / 2}" y="${H + 14}" text-anchor="middle" class="lab-tick">${x.n}</text>`;
    });
    o += '</svg>';
    wrap.innerHTML = o;
    box.append(wrap);
    X.legend(box, [['#c7d2fe', '¼'], ['#818cf8', '½'], ['#4f46e5', '¾'], ['#1e1b4b', 'Full'], ['color-mix(in srgb, var(--color-fg) 15%, transparent)', 'Not a wedge or short iron']]);
    box.append(el('p', 'wb-note', 'Pale bars are what club speed says; solid ones are tagged already.'));
    /* Blocks with the length speed says, a confidence, shots to nudge and a length to change. */
    const sure = S.blocks.filter((b) => b.conf === 'high');
    const msg = el('span', 'wb-msg'); msg.hidden = true;
    const say = (t, c) => { msg.textContent = t; msg.className = 'wb-msg ' + c; msg.hidden = false; };
    if (sure.length) {
      const all = el('button', 'wb-btn wb-btn-main', `Confirm the ${sure.length} sure block${sure.length === 1 ? '' : 's'}`);
      all.type = 'button';
      all.addEventListener('click', async () => { all.disabled = true; try { await addTags(S.sid, sure); say('Saved.', 'wb-good'); } catch (e) { say('Not saved.', 'wb-badc'); all.disabled = false; } });
      const act = el('div', 'wb-actions'); act.append(all, msg); box.append(act);
    } else box.append(msg);
    const conf = {high: 'Sure', medium: 'Close to a boundary', low: 'Unsure'};
    const t = el('table', 'wb-table st-blocks');
    t.innerHTML = '<thead><tr><th scope="col">Shots</th><th scope="col">Club</th><th scope="col">Speed says</th><th scope="col">Length</th><th scope="col"><span class="sr-only">Save</span></th></tr></thead>';
    const tb = el('tbody');
    const nOf = (k) => (S.rows.find((x) => x.k === k) || {}).n;
    S.blocks.forEach((b) => {
      const tr = el('tr');
      const shotsTd = el('td', 'st-range');
      const num = (v, lab) => { const i = el('input'); i.type = 'number'; i.min = '1'; i.max = String(S.rows.length); i.step = '1'; i.value = String(v); i.setAttribute('aria-label', lab); return i; };
      const fromI = num(nOf(b.from), `First shot of the ${b.name} block`), toI = num(nOf(b.to), `Last shot of the ${b.name} block`);
      shotsTd.append(fromI, el('span', '', '–'), toI);
      const sel = el('select'); sel.setAttribute('aria-label', `Swing length for shots ${nOf(b.from)} to ${nOf(b.to)}`);
      LENS.forEach((L) => { const op = el('option', '', L === 'Full' ? 'Full' : L + ' swing'); op.value = L; if (L === b.len) op.selected = true; sel.append(op); });
      const save = el('button', 'wb-btn', 'Save'); save.type = 'button';
      save.addEventListener('click', async () => {
        const f = Number(fromI.value) - 1, z = Number(toI.value) - 1;
        if (!Number.isInteger(f) || !Number.isInteger(z) || f < 0 || z < f || z >= S.rows.length) { say('Shots: the first must be 1 or more and not after the last.', 'wb-badc'); return; }
        save.disabled = true;
        try { await addTags(S.sid, [{from: f, to: z, len: sel.value}]); say('Saved.', 'wb-good'); } catch (e) { say('Not saved.', 'wb-badc'); save.disabled = false; }
      });
      const saysTd = el('td', '', `${b.len === 'Full' ? 'Full' : b.len} · ${conf[b.conf]}`);
      saysTd.className = 'st-' + b.conf;
      const lenTd = el('td'); lenTd.append(sel);
      const saveTd = el('td'); saveTd.append(save);
      tr.append(shotsTd, el('td', '', `${b.name} (${b.n})`), saysTd, lenTd, saveTd);
      tb.append(tr);
    });
    t.append(tb);
    box.append(t);
  });
})();
