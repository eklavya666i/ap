/* This week's plan (b12): the coach picks up to three drills for the week, each with a note for the golfer. Until a plan
   is saved, the plan on This week is the one the data and the coaches suggest; once saved, the coach's plan is the
   week's plan, on This week and as the first plan in the Drill Runner, with the notes shown at the range.
   One plan per golfer per week, golfers/{id}/plans/{week key} (WB.planKey): {schema, key, label, items: [{drill, note}],
   at, by}. Saving rewrites only that week's plan; other weeks stay as they are. */
(function () {
  'use strict';
  if (!window.WB || !window.dash) return;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const MAXN = 3, NOTE = 300;
  let shown = '';

  /* The drills to choose from: this week's suggestions first, then the library, then drills the coaches gave. */
  function choices(g) {
    const sug = typeof WB.planOf === 'function' ? (WB.planOf(g, true) || []).map((x) => x.name) : [];
    const lib = (WB.TAGLISTS && WB.TAGLISTS.DRILLS) || [];
    const coach = [];
    if (typeof WB.coachLessons === 'function') WB.coachLessons(g).forEach((l) => ((l.data.insights && l.data.insights.drills) || []).forEach((d) => { if (d && d.name && !coach.includes(d.name)) coach.push(String(d.name).slice(0, 80)); }));
    const out = [], seen = new Set();
    const add = (name, group) => { if (name && !seen.has(name)) { seen.add(name); out.push({name, group}); } };
    sug.forEach((n) => add(n, 'Suggested this week'));
    lib.forEach((n) => add(n, 'Drill library'));
    coach.forEach((n) => add(n, 'From the coaches'));
    return {out, sug};
  }

  dash.draw('weekplan', (box) => {
    const g = WB.golfer();
    if (!g) { box.replaceChildren(); shown = ''; return; }
    const k = WB.planKey(g.id), plan = WB.weekPlan(g.id), list = WB.plansFor(g.id);
    /* Redraw only when the golfer, the week or the saved plan changes, so typing isn't wiped. */
    const sig = [g.id, k.key, plan ? JSON.stringify(plan.items) : '-', list ? list.length : 'l'].join('|');
    if (shown === sig && box.children.length) return;
    shown = sig;
    box.replaceChildren();
    const {out, sug} = choices(g);
    box.append(el('p', 'wb-sub', plan
      ? `${k.label}: ${g.name}’s plan is set. Change a drill or a note and save again; next week starts from the suggestions.`
      : `${k.label}: until you save a plan, This week shows the drills the data and the coaches suggest. Pick up to three and add a note for ${g.name}.`));
    const form = el('form', 'ph-wplan wb-write');
    const rows = [];
    const start = plan ? plan.items : sug.map((n) => ({drill: n, note: ''}));
    for (let i = 0; i < MAXN; i++) {
      const it = start[i] || {drill: '', note: ''};
      const row = el('div', 'ph-wplan-row');
      const lab = el('label', 'ph-wplan-drill');
      lab.append(el('span', 'ph-wplan-n', `Drill ${i + 1}`));
      const sel = el('select'); sel.name = 'drill' + i;
      const none = el('option', '', '— none —'); none.value = ''; sel.append(none);
      let grp = null, last = '';
      out.forEach((c) => {
        if (c.group !== last) { grp = el('optgroup'); grp.label = c.group; sel.append(grp); last = c.group; }
        const o = el('option', '', c.name); o.value = c.name; grp.append(o);
      });
      if (it.drill && !out.some((c) => c.name === it.drill)) { const o = el('option', '', it.drill); o.value = it.drill; sel.append(o); }
      sel.value = it.drill || '';
      lab.append(sel);
      const nl = el('label', 'ph-wplan-note');
      nl.append(el('span', 'ph-wplan-n', 'Note for the golfer'));
      const ta = el('textarea'); ta.name = 'note' + i; ta.rows = 2; ta.maxLength = NOTE; ta.placeholder = 'What to feel, how many balls, what counts as done'; ta.value = it.note || '';
      nl.append(ta);
      row.append(lab, nl);
      form.append(row);
      rows.push([sel, ta]);
    }
    const acts = el('div', 'wb-actions'), msg = el('span', 'wb-msg'); msg.hidden = true;
    const say = (t, c) => { msg.textContent = t; msg.className = 'wb-msg ' + c; msg.hidden = false; };
    const save = el('button', 'wb-btn wb-btn-main', 'Save the week’s plan'); save.type = 'submit';
    acts.append(save);
    const useSug = el('button', 'wb-btn', 'Use the suggestions'); useSug.type = 'button';
    useSug.addEventListener('click', () => { rows.forEach(([s, t], i) => { s.value = sug[i] || ''; t.value = ''; }); say('Filled with this week’s suggestions. Save to keep them.', 'wb-note'); });
    if (sug.length) acts.append(useSug);
    const prev = (list || []).filter((x) => x.id !== k.key && x.data && Array.isArray(x.data.items) && x.data.items.length).sort((a, b) => String(b.data.at || '').localeCompare(String(a.data.at || '')))[0];
    if (prev) {
      const cp = el('button', 'wb-btn', `Copy ${prev.data.label ? prev.data.label.toLowerCase() : 'the last plan'}`); cp.type = 'button';
      cp.addEventListener('click', () => { rows.forEach(([s, t], i) => { const x = prev.data.items[i] || {}; s.value = x.drill || ''; t.value = x.note || ''; }); say('Copied. Save to make it this week’s plan.', 'wb-note'); });
      acts.append(cp);
    }
    acts.append(msg);
    form.append(acts);
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const items = [], seen = new Set();
      rows.forEach(([s, t]) => { const d = s.value.trim(); if (d && !seen.has(d)) { seen.add(d); items.push({drill: d.slice(0, 80), note: t.value.trim().slice(0, NOTE)}); } });
      if (!items.length) { say('Pick at least one drill.', 'wb-badc'); return; }
      save.disabled = true;
      try {
        await WB.save('golfers/' + g.id + '/plans/' + k.key, {schema: 1, key: k.key, label: k.label, items, at: new Date().toISOString(), by: 'Eki'});
        say('Saved: this is the week’s plan on This week and in the Drill Runner.', 'wb-good');
      } catch (e) { say(WB.noDb ? 'Saving is off in this view.' : 'That wasn’t saved.', 'wb-badc'); }
      save.disabled = false;
    });
    box.append(form);
  });
})();
