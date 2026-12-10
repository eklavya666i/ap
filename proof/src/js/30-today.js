// ---------- Today: the Launch button, the next event, today's line, receipts and XP, never miss twice
const dayLabel = () => new Date().toLocaleDateString("en-US", {weekday: "short", month: "short", day: "numeric"}).toUpperCase();
function todaysLine() { const p = me(); return p.lines.length ? p.lines[dn(today()) % p.lines.length] : null; }
// A parked thought comes back at worry time on the day it was parked (or the next day, if parked after it).
function worryAt(k) { const [h, m] = (me().set.worry || "18:30").split(":").map(Number); const [y, mo, d] = k.split("-").map(Number); return new Date(y, mo - 1, d, h, m).getTime(); }
function dueAt(x) { const k = dk(new Date(x.at)), t = worryAt(k); return x.at < t ? t : worryAt(addD(k, 1)); }
const dueParked = () => me().parked.filter(x => Date.now() >= dueAt(x));
const bar = (label, n, goal) => `<span class="bar"><span class="t"><span>${label}</span><b>${n}/${goal}</b></span><span class="track"><i style="width:${goal ? Math.min(100, Math.round(100 * n / goal)) : 0}%"></i></span></span>`;

function instNote() {
  let hidden = false; try { hidden = !!localStorage.getItem(LS + ".inst"); } catch (e) {}
  if (!PWA || !ON_WEB || STANDALONE || !IOS || hidden) return "";
  return `<div class="inst"><div><b>Put PROOF on your Home Screen</b><span>Tap Share, then Add to Home Screen. Open it once while online; after that it works offline.</span></div><button type="button" class="btn ghost sm" data-act="hideinst">Got it</button></div>`;
}
ACT.hideinst = () => { try { localStorage.setItem(LS + ".inst", "1"); } catch (e) {} render(); };

function eventMini(e) {
  const d = daysTo(e), ph = phaseOf(d);
  return `<a class="card" href="#ready"><span class="row sp"><span class="lbl">Next event · ${esc(TYPES[e.type] || "Event")}</span><span class="pill">${d === 0 ? "TODAY" : "T−" + d}</span></span>
<span><span class="ev-name">${esc(e.name)}</span><span class="sub" style="display:block">${esc(nice(e.date))}${e.time ? " · " + clock(e.time) : ""} · ${ph.label}</span></span>
<span class="next">${esc(ph.next)}</span>
<span class="bars">${bar("Practice reps", e.done.practice || 0, e.goals.practice)}${bar("Pressure reps", e.done.pressure || 0, e.goals.pressure)}</span></a>`;
}
function lineCard(l) {
  const p = me(), run = Rep.run, on = !!(run && run.src === "today");
  const own = p.set.mode === "voice" && l.clip && Clips.url(p.id, l.id);
  return `<section class="card" aria-label="Today’s line"><div class="row sp"><span class="lbl">Today’s line</span><span class="lbl">Belief ${l.b}/10</span></div>
<p class="quote">“${esc(fill(l.t))}”</p>
<div class="row"><button type="button" class="btn sm" data-act="play-today" data-id="${l.id}">${svg(on ? "pause" : "play", 16)} ${on ? esc(repLabel(run)) : `Play ×${p.set.reps || "∞"}`}</button>
<span class="note grow">${own ? "Your voice" : "App voice"}</span><a class="link" href="#affirm">Edit</a></div></section>`;
}

V.today = () => {
  const p = me(), ev = nextEvent(), line = todaysLine(), n = nmt(), due = dueParked(), owed = needsDebrief();
  const focus = p.focus && dn(today()) - dn(p.focus.d) < 7 ? p.focus.t : "";
  return `${instNote()}
<header class="top"><div><p class="lbl">${esc(dayLabel())}</p><h1>Today</h1></div>
<button type="button" class="icon avatar" data-act="who" aria-label="${esc(p.name)}: switch person or open Settings">${esc(initial(p.name))}</button></header>
${due.length ? `<button type="button" class="card warm" data-act="worry"><span class="lbl f">Worry time</span><span>${plural(due.length, "parked thought")} waiting. Look at them now, then let them go or act on them.</span></button>` : ""}
<a class="hero" href="#launch"><span class="row sp"><span class="lbl">Stuck? Overthinking?</span><span class="bolt">${svg("launch")}</span></span><span><span class="w">Launch</span><span class="hs">5-4-3-2-1 · stand up · 2 minutes. Nothing more.</span></span></a>
<div class="tools" role="group" aria-label="Quick tools"><button type="button" class="tool" data-act="reset"><b>Reset</b><span>Messed up · 60 s</span></button><button type="button" class="tool" data-act="imposter"><b>Imposter check</b><span>90 s</span></button><button type="button" class="tool" data-act="park-new"><b>Park a thought</b><span>Till ${clock(p.set.worry)}</span></button></div>
${focus ? `<div class="card"><p class="lbl">This week’s focus</p><p class="quote" style="font-size:17px">${esc(focus)}</p></div>` : ""}
${reviewDue() ? `<button type="button" class="card hot" data-act="review"><span class="lbl v">Weekly review · 3 minutes</span><span>Look back at the week, give yourself credit, pick one focus. +${KINDS.review.xp} XP</span></button>` : ""}
${owed.length ? `<a class="card warm" href="#ready"><span class="lbl f">Debrief waiting</span><span>How did ${esc(owed[0].name)} go? Three wins, one thing to practice. +20 XP.</span></a>` : ""}
${ev ? eventMini(ev) : `<a class="card" href="#ready"><span class="lbl">Next event</span><span>Got a competition, test, interview or performance coming up? Add it and practice toward it.</span></a>`}
${line ? lineCard(line) : ""}
<div class="tiles"><a class="tile" href="#vault"><span class="lbl">Receipts · ${MON[new Date().getMonth()]}</span><b>${monthCount()}</b></a><a class="tile" href="#vault"><span class="lbl">Level ${levelOf(p.xp)}</span><b>${p.xp.toLocaleString("en-US")}<small> XP</small></b></a></div>
<div class="nmt"><span class="dots" aria-hidden="true">${last7().map(d => `<i class="${d.on ? "on" : ""}${d.today ? " t" : ""}"></i>`).join("")}</span><span>${esc(n.msg)}</span></div>
${p.parked.length && !due.length ? `<p class="note">${plural(p.parked.length, "thought")} parked until ${clock(p.set.worry)}.</p>` : ""}`;
};

// ---------- People on this device
function whoSheet() {
  const items = D.order.map(id => { const q = D.P[id]; return `<button type="button" class="step" data-act="switch" data-id="${id}" aria-pressed="${id === D.active}"><span class="n">${esc(initial(q.name))}</span><span class="tx"><b>${esc(q.name)}</b><span>Level ${levelOf(q.xp)} · ${plural(q.receipts.length, "receipt")}</span></span></button>`; }).join("");
  openSheet(`<h2 id="sheet-h">Who’s using PROOF?</h2><div class="steps">${items}</div>
${D.order.length < MAX_PEOPLE ? `<button type="button" class="btn ghost full" data-act="person-new">Add a person</button>` : ""}
<div class="btns"><a class="btn ghost" href="#setup" data-act="close">Settings</a><button type="button" class="btn ghost" data-act="close">Close</button></div>`);
}
ACT.who = () => whoSheet();
ACT.switch = el => {
  Rep.stop(); D.active = el.dataset.id; save(); closeSheet();
  AFF.sel = null; RD.ev = null; RD.tab = null; VAULT.proof = false;
  toast(`Hi, ${me().name}`);
  if (location.hash !== "#today") location.hash = "#today"; else render();
};
function nameSheet(title, value, act) {
  openSheet(`<h2 id="sheet-h">${title}</h2><label class="f">Name<input type="text" id="p-name" maxlength="24" value="${esc(value)}" autocomplete="off"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="${act}">Save</button></div>`, "#p-name");
}
ACT["person-new"] = () => nameSheet("Add a person", "", "person-add");
ACT["person-add"] = () => {
  const n = ($("#p-name").value || "").trim(); if (!n) return toast("Type a name first");
  if (D.order.length >= MAX_PEOPLE) return toast(`Up to ${MAX_PEOPLE} people per device`);
  Rep.stop(); addPerson(n); closeSheet(); AFF.sel = null; RD.ev = null; toast(`Hi, ${n}`);
  if (location.hash !== "#today") location.hash = "#today"; else render();
};
ACT["person-rename"] = () => nameSheet("Rename", me().name, "person-save");
ACT["person-save"] = () => { const n = ($("#p-name").value || "").trim(); if (!n) return toast("Type a name first"); me().name = n.slice(0, 24); save(); closeSheet(); render(); };
ACT["person-del"] = () => {
  openSheet(`<h2 id="sheet-h">Remove ${esc(me().name)}?</h2><p>Their lines, recordings, events and receipts on this device will be deleted. A backup can bring them back.</p>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Keep</button><button type="button" class="btn danger" data-act="person-gone">Remove</button></div>`);
};
ACT["person-gone"] = () => {
  const p = me(); if (!p || D.order.length < 2) return closeSheet();
  Rep.stop(); p.lines.forEach(l => { if (l.clip) Clips.del(p.id, l.id); });
  delete D.P[p.id]; D.order = D.order.filter(id => id !== p.id); D.active = D.order[0]; save();
  closeSheet(); AFF.sel = null; RD.ev = null; toast(`${p.name} removed`); location.hash = "#today"; render();
};

// ---------- Worry time: parked thoughts come back once, at the time set in Settings
function worrySheet() {
  const due = dueParked();
  const list = due.map(x => `<div class="card" style="background:var(--bg)"><p>${esc(x.t)}</p><p class="note">Parked ${esc(short(dk(new Date(x.at))))}</p>
<div class="btns"><button type="button" class="btn ghost sm" data-act="unpark" data-id="${x.id}">Let it go</button><button type="button" class="btn sm" data-act="park-launch" data-id="${x.id}">Act on it</button></div></div>`).join("");
  openSheet(`<h2 id="sheet-h">Worry time</h2><p class="note">You parked these earlier. Most look smaller now. Let each one go, or turn it into a two-minute Launch.</p>${list || '<p class="empty">Nothing left. Nice.</p>'}<button type="button" class="btn ghost full" data-act="close">Done</button>`);
}
ACT.worry = () => worrySheet();
ACT.unpark = el => {
  const p = me(); p.parked = p.parked.filter(x => x.id !== el.dataset.id); save();
  if (dueParked().length) worrySheet(); else { closeSheet(); toast("Let go"); render(); }
};
ACT["park-launch"] = el => {
  const p = me(), x = p.parked.find(y => y.id === el.dataset.id);
  p.parked = p.parked.filter(y => y !== x); save(); closeSheet();
  resetLaunch(); L.task = x ? x.t.slice(0, 120) : ""; L.stall = "scared";
  if (location.hash !== "#launch") location.hash = "#launch"; else render();
};
