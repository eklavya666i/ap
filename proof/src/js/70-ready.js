// ---------- Ready: count down to an event, log practice toward it, run the game-day routine, then debrief
const TYPES = {competition: "Competition", test: "Exam or test", interview: "Interview", presentation: "Presentation", performance: "Performance", other: "Other"};
const PRACTICE = [
  ["practice", "Practice reps", "Normal sessions. Quality over volume."],
  ["pressure", "Pressure reps", "Make it feel like the day: timed, scored, watched."],
  ["rehearse", "Rehearse it", "Eyes closed, run the whole day through, mistake and reset included."]
];
const DAY_STEPS = [
  ["dump", "Worry dump · 10 min", "Write every worry down, then close the page."],
  ["excited", "Say “I’m excited”", "A racing heart means ready, not scared."],
  ["walkup", "Walk-up track", "Your starred lines, earbuds in."],
  ["routine", "Routine + cue word", "Same routine as practice."],
  ["debrief", "Debrief after", "Three wins to the Vault, one thing to practice."]
];
let RD = {tab: null, ev: null};
let dumpTick = 0;
const daysTo = e => dn(e.date) - dn(today());
// Phases: build (4+ days out), sharpen (2–3), the night before (1), game day (0), then the debrief
const phaseOf = d => d >= 4 ? {k: "build", label: "Build phase", next: "Next: a pressure rep that feels like the day"}
  : d >= 2 ? {k: "sharpen", label: "Sharpen phase", next: "Next: a 2-minute guided rehearsal"}
  : d === 1 ? {k: "night", label: "Night before", next: "Tonight: proof replay, pack list, worry dump"}
  : d === 0 ? {k: "day", label: "Game day", next: "Game day: run your routine, then debrief"}
  : {k: "after", label: "Done", next: "Debrief while it’s fresh"};
const evKey = e => e.date + (e.time || "99:99");
function upcoming() { return me().events.filter(e => daysTo(e) >= 0 && !e.debrief).sort((a, b) => evKey(a).localeCompare(evKey(b))); }
function nextEvent() { return upcoming()[0] || null; }
function needsDebrief() { return me().events.filter(e => daysTo(e) < 0 && !e.debrief && !e.skip); }

function practiceTab(e) {
  const rows = PRACTICE.map(([k, name, hint]) => {
    const n = e.done[k] || 0, g = e.goals[k] || 0;
    return `<div class="cnt"><div class="tx"><span class="t"><b>${name}</b><span class="num${g && n >= g ? " ok" : ""}">${n}/${g}</span></span><span class="note">${hint}</span><span class="track"><i style="width:${g ? Math.min(100, Math.round(100 * n / g)) : 0}%"></i></span></div>
<button type="button" class="plus" data-act="rep" data-k="${k}" data-id="${e.id}" aria-label="Log one more: ${name}">+1</button></div>`;
  }).join("");
  const its = e.ifthen || [];
  const plans = its.map((x, i) => `<li class="rc"><span class="b"><span class="meta"><span>IF</span></span><span>${esc(x.i)}</span><span class="meta"><span>THEN</span></span><span>${esc(x.t)}</span></span><button type="button" class="icon" data-act="it-del" data-id="${e.id}" data-i="${i}" aria-label="Delete this plan">${svg("x", 18)}</button></li>`).join("");
  return `${prepCard(e)}<div class="steps">${rows}</div><p class="note">Every rep you log is a receipt in your Vault.</p>
<section class="card" aria-label="If–then plans"><div class="row sp"><p class="lbl">If–then plans · ${its.length}/3</p>${its.length < 3 ? `<button type="button" class="link" data-act="it-new" data-id="${e.id}">Add a plan</button>` : ""}</div>
${plans ? `<ul class="rlist">${plans}</ul>` : `<p class="note">Decide now what you’ll do when it goes wrong. “If I start badly, then I reset and focus on the next one only.”</p>`}</section>`;
}
function dayTab(e) {
  const run = Rep.run, wu = !!(run && run.src === "walkup");
  return `<div class="steps">${DAY_STEPS.map(([k, t, body], i) => {
    const on = !!e.day[k], extra = k === "routine" ? ` ${plural(me().routine.length, "step")}, then “${esc(e.cue || "Smooth")}”.` : k === "walkup" && wu ? ` Playing: ${esc(repLabel(run))}.` : "";
    return `<button type="button" class="step" data-act="day" data-k="${k}" data-id="${e.id}" aria-pressed="${on}"><span class="n">${on ? svg("check", 16) : i + 1}</span><span class="tx"><b>${t}</b><span>${esc(body)}${extra}</span></span></button>`;
  }).join("")}</div>
<div class="btns"><button type="button" class="btn ghost" data-act="rt-edit">Edit routine</button><button type="button" class="btn ghost" data-act="pack" data-id="${e.id}">Pack list${packCount(e)}</button></div>`;
}
function pastList() {
  const done = me().events.filter(e => e.debrief).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  if (!done.length) return "";
  return `<p class="month">Finished</p><ul class="rlist">${done.map(e => `<li class="rc"><span class="b"><span class="meta"><span>${short(e.date)} · ${esc((TYPES[e.type] || "Event").toUpperCase())}</span></span><span>${esc(e.name)}${e.debrief.lesson ? ` · next: ${esc(e.debrief.lesson)}` : ""}</span></span></li>`).join("")}</ul>`;
}

V.ready = () => {
  const p = me(), list = upcoming(), owed = needsDebrief();
  let e = (RD.ev && list.find(x => x.id === RD.ev)) || list[0] || null;
  let html = `<header class="top"><div><h1>Ready</h1><p class="sub">Practice until the day feels familiar.</p></div><button type="button" class="icon" data-act="ev-new" aria-label="Add an event">${svg("plus", 20)}</button></header>`;
  html += owed.map(x => `<div class="card warm"><p class="lbl f">How did it go?</p><p><b>${esc(x.name)}</b> was ${esc(nice(x.date))}. Debrief while it’s fresh: three wins, one thing to practice.</p>
<div class="btns"><button type="button" class="btn ghost sm" data-act="ev-skip" data-id="${x.id}">Skip</button><button type="button" class="btn sm" data-act="debrief" data-id="${x.id}">Debrief · +20 XP</button></div></div>`).join("");
  if (!e) return html + `<div class="card"><p class="lbl">No event yet</p><p>Add your next big moment: a competition, a test, an interview, a presentation or a performance. PROOF counts down to it and tracks your practice.</p>
<button type="button" class="btn full" data-act="ev-new">Add an event</button></div>` + pastList();
  const d = daysTo(e), ph = phaseOf(d), tab = RD.tab || (ph.k === "day" ? "day" : "practice");
  html += `<section class="card" aria-label="Event"><div class="row sp" style="align-items:flex-start"><div><p class="lbl">${esc(TYPES[e.type] || "Event")}</p><p class="ev-name" style="margin-top:4px">${esc(e.name)}</p><p class="sub">${esc(nice(e.date))}${e.time ? " · " + clock(e.time) : ""}</p></div><span class="tminus">${d === 0 ? "Today" : "T−" + d}</span></div>
<div class="phase">${[["build", "Build"], ["sharpen", "Sharpen"], ["night", "Night before"], ["day", "Game day"]].map(([k, t]) => `<span class="${k === ph.k ? "on" : ""}"><i></i>${t}</span>`).join("")}</div>
<p class="next">${esc(ph.next)}</p>
<div class="row wrap"><button type="button" class="link" data-act="ev-edit" data-id="${e.id}">Edit</button><button type="button" class="link" data-act="pack" data-id="${e.id}">Pack list${packCount(e)}</button><button type="button" class="link" data-act="cal" data-id="${e.id}">${svg("cal", 18)} Calendar</button>${list.length > 1 ? `<button type="button" class="link" data-act="ev-cycle" data-id="${e.id}">Next event ›</button>` : ""}</div></section>
<div class="seg" role="group" aria-label="View"><button type="button" data-act="rd-tab" data-t="practice" aria-pressed="${tab === "practice"}">Practice</button><button type="button" data-act="rd-tab" data-t="day" aria-pressed="${tab === "day"}">Game day</button></div>`;
  html += tab === "practice" ? practiceTab(e) : dayTab(e);
  return html + pastList();
};

ACT["rd-tab"] = el => { RD.tab = el.dataset.t; render(); };
ACT["ev-cycle"] = el => { const list = upcoming(), i = list.findIndex(x => x.id === el.dataset.id); RD.ev = list[(i + 1) % list.length].id; RD.tab = null; render(); };
ACT.rep = el => {
  const e = evById(el.dataset.id), k = el.dataset.k; if (!e) return;
  e.done[k] = (e.done[k] || 0) + 1;
  const r = addReceipt(k, `${KINDS[k].label} toward ${e.name}`, {ev: e.id});
  render();
  toast(`${KINDS[k].label} logged · +${r.xp} XP`, () => { dropReceipt(r.id); e.done[k] = Math.max(0, e.done[k] - 1); save(); render(); });
};
ACT.day = el => {
  const e = evById(el.dataset.id), k = el.dataset.k; if (!e) return;
  if (k === "debrief") { if (daysTo(e) > 0) return toast("Debrief after the event"); if (!e.debrief) return debriefSheet(e); return; }
  if (e.day[k]) { e.day[k] = false; save(); return render(); }
  if (k === "dump") return dumpSheet(e);
  if (k === "excited") return excitedSheet(e);
  if (k === "routine") return routineRun(e);
  if (k === "walkup") return ACT.walkup();
};
ACT["ev-skip"] = el => { const e = evById(el.dataset.id); if (e) { e.skip = true; save(); render(); } };
ACT.debrief = el => { const e = evById(el.dataset.id); if (e) debriefSheet(e); };

// ---------- Sheets: event, if–then plan, worry dump, debrief
function eventSheet(e) {
  const t = today(), x = e || {name: "", type: "competition", date: addD(t, 7), time: "", goals: {practice: 12, pressure: 3, rehearse: 4}, cue: "Smooth"};
  openSheet(`<h2 id="sheet-h">${e ? "Edit event" : "Add an event"}</h2>
<label class="f">What is it?<input type="text" id="ev-n" value="${esc(x.name)}" maxlength="60" placeholder="e.g. Regional qualifier" autocomplete="off"></label>
<label class="f">Kind<select id="ev-k">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}"${k === x.type ? " selected" : ""}>${v}</option>`).join("")}</select></label>
<div class="btns"><label class="f">Date<input type="date" id="ev-d" value="${esc(x.date)}"></label><label class="f">Start (optional)<input type="time" id="ev-t" value="${esc(x.time || "")}"></label></div>
<p class="lbl">Practice targets before the day</p>
<div class="tiles three">${PRACTICE.map(([k, name]) => `<label class="f">${name.replace(" reps", "")}<input type="number" id="ev-g-${k}" min="0" max="99" inputmode="numeric" value="${x.goals[k]}"></label>`).join("")}</div>
<label class="f">Cue word for game day<input type="text" id="ev-c" value="${esc(x.cue || "Smooth")}" maxlength="24" autocomplete="off"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="ev-save" data-id="${e ? e.id : ""}">Save</button></div>
${e ? `<button type="button" class="btn danger full" data-act="ev-del" data-id="${e.id}">Delete this event</button>` : ""}`, e ? null : "#ev-n");
}
ACT["ev-new"] = () => eventSheet(null);
ACT["ev-edit"] = el => { const e = evById(el.dataset.id); if (e) eventSheet(e); };
ACT["ev-save"] = el => {
  const name = ($("#ev-n").value || "").trim(), date = $("#ev-d").value, p = me();
  if (!name) return toast("Name the event first");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return toast("Pick a date");
  const goals = {}; for (const [k] of PRACTICE) goals[k] = Math.max(0, Math.min(99, parseInt($("#ev-g-" + k).value, 10) || 0));
  const vals = {name: name.slice(0, 60), type: $("#ev-k").value, date, time: $("#ev-t").value || "", goals, cue: ($("#ev-c").value || "").trim().slice(0, 24) || "Smooth"};
  let e = el.dataset.id ? evById(el.dataset.id) : null;
  if (e) Object.assign(e, vals);
  else { e = Object.assign({id: uid(), done: {practice: 0, pressure: 0, rehearse: 0}, ifthen: [], day: {}, pack: [], debrief: null, skip: false}, vals); p.events.push(e); }
  if (daysTo(e) < 0 && !e.debrief) toast("That date has passed: debrief it from Ready");
  RD.ev = e.id; RD.tab = null; save(); closeSheet(); render();
};
ACT["ev-del"] = el => { const p = me(); p.events = p.events.filter(e => e.id !== el.dataset.id); RD.ev = null; save(); closeSheet(); render(); toast("Event deleted. Its receipts stay in your Vault."); };
ACT["it-new"] = el => {
  openSheet(`<h2 id="sheet-h">If–then plan</h2><p class="note">Pick something that could go wrong, and decide now what you’ll do.</p>
<label class="f">If…<input type="text" id="it-i" maxlength="100" placeholder="e.g. I start badly" autocomplete="off"></label>
<label class="f">Then I…<input type="text" id="it-t" maxlength="100" placeholder="e.g. reset and focus on the next one only" autocomplete="off"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="it-save" data-id="${el.dataset.id}">Save</button></div>`, "#it-i");
};
ACT["it-save"] = el => {
  const e = evById(el.dataset.id), i = ($("#it-i").value || "").trim(), t = ($("#it-t").value || "").trim();
  if (!i || !t) return toast("Fill in both halves");
  e.ifthen = (e.ifthen || []).concat([{i, t}]).slice(0, 3); save(); closeSheet(); render();
};
ACT["it-del"] = el => { const e = evById(el.dataset.id); if (!e) return; e.ifthen.splice(Number(el.dataset.i), 1); save(); render(); };
function dumpSheet(e) {
  const end = Date.now() + (FAST ? 1500 : 600000);
  openSheet(`<h2 id="sheet-h">Worry dump</h2><p class="note">Write every worry down, as fast as it comes. Nothing here is saved: when you close this, it’s gone.</p>
<p class="lbl" id="dump-t">10:00 left</p><textarea id="dump" style="min-height:220px" placeholder="What if…" aria-label="Your worries"></textarea>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Close</button><button type="button" class="btn" data-act="dump-done" data-id="${e.id}">Done. Close the page.</button></div>`, "#dump", () => clearInterval(dumpTick));
  clearInterval(dumpTick);
  dumpTick = setInterval(() => {
    const left = (end - Date.now()) / 1000, el = $("#dump-t");
    if (el) el.textContent = left > 0 ? `${mmss(left)} left` : "Time’s up. Close the page.";
    if (left <= 0) clearInterval(dumpTick);
  }, 500);
}
ACT["dump-done"] = el => { const e = evById(el.dataset.id); if (e) { e.day.dump = true; save(); } closeSheet(); toast("Out of your head. Gone."); render(); };
function debriefSheet(e) {
  openSheet(`<h2 id="sheet-h">Debrief: ${esc(e.name)}</h2><p class="note">Three things that went well, however small. Then one thing to practice next. No grading yourself.</p>
${[1, 2, 3].map(i => `<label class="f">Went well #${i}<input type="text" id="db-${i}" maxlength="140" autocomplete="off"></label>`).join("")}
<label class="f">One thing to practice next<input type="text" id="db-l" maxlength="140" autocomplete="off"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="db-save" data-id="${e.id}">Save · +20 XP</button></div>`, "#db-1");
}
ACT["db-save"] = el => {
  const e = evById(el.dataset.id); if (!e) return closeSheet();
  const wins = [1, 2, 3].map(i => ($("#db-" + i).value || "").trim()).filter(Boolean), lesson = ($("#db-l").value || "").trim();
  if (!wins.length) return toast("Add at least one thing that went well");
  e.debrief = {wins, lesson, at: Date.now()}; e.day.debrief = true;
  addReceipt("debrief", lesson ? `${e.name}. Next to practice: ${lesson}` : e.name, {list: wins, ev: e.id});
  RD.ev = null; RD.tab = null; closeSheet(); render(); toast("Debrief saved · +20 XP");
  if (Rec.ok() && !FRAMED && !me().best) setTimeout(() => bestSheet("Debrief saved. If today went well, record a message for the nervous you before the next one."), FAST ? 50 : 900);
};
