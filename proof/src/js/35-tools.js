// ---------- Quick tools: mistake reset (60 s), imposter check (90 s), weekly review, park a thought.
// Every one ends in a move, never in more thinking.

// ---------- Mistake reset: three slow breaths, name it, you're not alone, the next small move
let RS = null, rsTick = 0;
const BREATH_MS = FAST ? 60 : 4000;
function resetDraw() {
  const cleanup = () => { clearInterval(rsTick); RS = null; };
  if (RS.step === 0) openSheet(`<h2 id="sheet-h">Reset · 60 seconds</h2><p class="note">Three slow breaths. Breathe out longer than in.</p>
<div class="breath"><span class="circle" id="br-c"></span></div><p class="status" id="br-t" aria-live="polite" style="text-align:center">Breathe in…</p><p class="note" id="br-n" style="text-align:center">Breath 1 of 3</p>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Close</button><button type="button" class="btn" data-act="rs-next">Skip</button></div>`, null, cleanup);
  else if (RS.step === 1) openSheet(`<h2 id="sheet-h">Name it</h2><p class="quote">That was a mistake, not a verdict.</p>
<p style="color:var(--ink2)">Everyone who does hard things misses. Missing means you were in it. You’re in good company.</p>
<button type="button" class="btn full" data-act="rs-next">Next</button>`, null, cleanup);
  else openSheet(`<h2 id="sheet-h">The next small move</h2><label class="f">What’s the next thing you can do in two minutes?<input type="text" id="rs-move" maxlength="120" placeholder="e.g. Redo just the first question" autocomplete="off"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="rs-back">Back to it</button><button type="button" class="btn" data-act="rs-launch">Launch it</button></div>`, "#rs-move", cleanup);
}
function breathe() {
  let half = 0;
  clearInterval(rsTick);
  rsTick = setInterval(() => {
    half++;
    const c = $("#br-c"), t = $("#br-t"), n = $("#br-n");
    if (half >= 6) { clearInterval(rsTick); if (RS && RS.step === 0) { RS.step = 1; resetDraw(); } return; }
    const inhale = half % 2 === 0;
    if (c) c.classList.toggle("in", inhale);
    if (t) t.textContent = inhale ? "Breathe in…" : "And out, slowly…";
    if (n) n.textContent = `Breath ${Math.floor(half / 2) + 1} of 3`;
  }, BREATH_MS);
  requestAnimationFrame(() => { const c = $("#br-c"); if (c) c.classList.add("in"); });
}
ACT.reset = () => { RS = {step: 0}; resetDraw(); breathe(); };
ACT["rs-next"] = () => { if (!RS) return; clearInterval(rsTick); RS.step++; resetDraw(); };
ACT["rs-back"] = () => { const p = me(); markDay(); save(); closeSheet(); toast("Reset. Back to it."); render(); };
ACT["rs-launch"] = () => {
  const move = (($("#rs-move") || {}).value || "").trim(); markDay(); save(); closeSheet();
  resetLaunch(); L.task = move; L.stall = "scared";
  if (location.hash !== "#launch") location.hash = "#launch"; else render();
};

// ---------- Imposter check: catch the thought, name the trap, look at the receipts, a balanced line, then a move
const TRAPS = [
  ["luck", "Luck story", "“I just got lucky.”"],
  ["discount", "Discounting", "“That doesn’t really count.”"],
  ["mind", "Mind-reading", "“They think I’m not good enough.”"],
  ["compare", "Comparing", "“Everyone else is better.”"],
  ["allnone", "All-or-nothing", "“If it’s not perfect, it failed.”"]
];
const THOUGHTS = ["I just got lucky", "They’ll find out I’m not good enough", "Everyone else here is better", "I don’t belong here", "If it isn’t perfect, I failed"];
const BALANCED = {
  luck: ["Luck didn’t log {reps} practice reps. I did.", "Luck might open a door. My work is why I’m still in the room."],
  discount: ["Small wins still count. I have {receipts} receipts.", "If a friend had done what I did, I’d call it real progress."],
  mind: ["I can’t read minds. I can show up prepared.", "What they think is theirs. What I do next is mine."],
  compare: ["I’m comparing my inside to their outside. My job is the next rep.", "I’m ahead of where I was. That’s the race I’m in."],
  allnone: ["Good enough and shipped beats perfect and stuck.", "Mistakes are information, not a verdict."]
};
const EVIDENCE = {luck: ["practice", "pressure", "rehearse", "launch"], discount: ["win", "feedback", "debrief", "imperfect"], mind: ["feedback", "win", "debrief"],
  compare: ["practice", "pressure", "rehearse", "launch", "review"], allnone: ["imperfect", "launch", "debrief"]};
const IC_S = FAST ? 3 : 90;
let IMC = null, icTick = 0;
function icEvidence(trap) {
  const p = me(), R = p.receipts, ks = EVIDENCE[trap] || [];
  let list = R.filter(r => ks.includes(r.k)).slice(0, 4);
  if (list.length < 2) list = list.concat(R.filter(r => !list.includes(r)).slice(0, 4 - list.length));
  const reps = count(REPS), facts = [plural(R.length, "receipt"), reps ? plural(reps, "practice rep") : "", count("launch") ? plural(count("launch"), "launch", "launches") : ""].filter(Boolean).join(" · ");
  const log = p.impLog, imp = trap === "allnone" && log.length ? `Across ${plural(log.length, "imperfection rep")}, you feared ${Math.round(log.reduce((s, x) => s + x.f, 0) / log.length)} on average. What happened averaged ${Math.round(log.reduce((s, x) => s + x.a, 0) / log.length)}.` : "";
  return {list, facts, imp};
}
function icDraw() {
  const p = me(), left = Math.max(0, IC_S - (Date.now() - IMC.t0) / 1000);
  const bar = `<div class="track" aria-hidden="true"><i id="ic-bar" style="width:${Math.min(100, 100 * (1 - left / IC_S))}%"></i></div><p class="note" id="ic-left">${left > 0 ? `${Math.ceil(left)} s left. Thinking has a budget.` : "Time’s up. Pick your move."}</p>`;
  let body;
  if (IMC.step === 0) body = `<h2 id="sheet-h">What’s the thought?</h2><textarea id="ic-t" maxlength="200" placeholder="Write it the way it sounds in your head" style="min-height:90px">${esc(IMC.thought)}</textarea>
<div class="chips">${THOUGHTS.map(t => `<button type="button" class="chip" data-act="ic-pick" data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Close</button><button type="button" class="btn" data-act="ic-next">Next</button></div>`;
  else if (IMC.step === 1) body = `<h2 id="sheet-h">Which trap is it?</h2><p class="quote">“${esc(IMC.thought)}”</p>
<div class="steps">${TRAPS.map(([k, name, ex]) => `<button type="button" class="step" data-act="ic-trap" data-k="${k}" aria-pressed="${IMC.trap === k}"><span class="n">${IMC.trap === k ? svg("check", 16) : ""}</span><span class="tx"><b>${name}</b><span>${esc(ex)}</span></span></button>`).join("")}</div>
<div class="btns"><button type="button" class="btn ghost" data-act="ic-prev">Back</button><button type="button" class="btn" data-act="ic-next"${IMC.trap ? "" : " disabled"}>Next</button></div>`;
  else if (IMC.step === 2) {
    const ev = icEvidence(IMC.trap);
    body = `<h2 id="sheet-h">What the receipts say</h2><p class="quote">${esc(ev.facts || "No receipts yet")}.</p>${ev.imp ? `<p>${esc(ev.imp)}</p>` : ""}
${ev.list.length ? `<ul class="plist dark">${ev.list.map(r => `<li>${esc(KINDS[r.k].label)}: ${esc(r.t)}</li>`).join("")}</ul>` : `<p class="note">No receipts yet. That’s not proof you can’t; it’s proof you haven’t started logging. One Launch fixes it.</p>`}
<div class="btns"><button type="button" class="btn ghost" data-act="ic-prev">Back</button><button type="button" class="btn" data-act="ic-next">Next</button></div>`;
  } else if (IMC.step === 3) {
    const sug = BALANCED[IMC.trap] || BALANCED.allnone;
    if (!IMC.line) IMC.line = sug[0];
    body = `<h2 id="sheet-h">A balanced line</h2><p class="note">Not a pep talk. Something true you can believe.</p>
${sug.map(s => `<button type="button" class="btn ghost sm wrap" data-act="ic-line" data-t="${esc(s)}">${esc(fill(s))}</button>`).join("")}
<label class="f">Your line<textarea id="ic-l" maxlength="200" style="min-height:80px">${esc(IMC.line)}</textarea></label>
<div class="btns"><button type="button" class="btn ghost" data-act="ic-prev">Back</button><button type="button" class="btn" data-act="ic-next">Next</button></div>`;
  } else body = `<h2 id="sheet-h">Now move</h2><p class="quote">“${esc(fill(IMC.line))}”</p><p class="note">The check is done. Thinking more won’t help; doing will.</p>
<button type="button" class="btn big" data-act="ic-launch">${svg("launch", 22)} Launch the next thing</button>
<div class="btns"><button type="button" class="btn ghost" data-act="ic-save">Save it as a line</button><button type="button" class="btn ghost" data-act="ic-done">Done</button></div>`;
  openSheet(bar + body, IMC.step === 0 ? "#ic-t" : null, () => { clearInterval(icTick); IMC = null; });
}
function icFinish() {
  if (!IMC || IMC.saved) return; IMC.saved = true;
  addReceipt("check", `${fill(IMC.line)} (instead of “${IMC.thought}”)`, {trap: IMC.trap});
}
ACT.imposter = () => {
  IMC = {step: 0, t0: Date.now(), thought: "", trap: null, line: "", saved: false}; icDraw();
  clearInterval(icTick);
  icTick = setInterval(() => {
    if (!IMC) return clearInterval(icTick);
    const left = Math.max(0, IC_S - (Date.now() - IMC.t0) / 1000), b = $("#ic-bar"), t = $("#ic-left");
    if (b) b.style.width = Math.min(100, 100 * (1 - left / IC_S)) + "%";
    if (t) t.textContent = left > 0 ? `${Math.ceil(left)} s left. Thinking has a budget.` : "Time’s up. Pick your move.";
  }, 500);
};
ACT["ic-pick"] = el => { const ta = $("#ic-t"); if (ta) ta.value = el.dataset.t; };
ACT["ic-trap"] = el => { IMC.trap = el.dataset.k; icDraw(); };
ACT["ic-line"] = el => { const ta = $("#ic-l"); if (ta) ta.value = el.dataset.t; IMC.line = el.dataset.t; };
ACT["ic-prev"] = () => { if (IMC.step === 3) IMC.line = ($("#ic-l").value || "").trim(); IMC.step = Math.max(0, IMC.step - 1); icDraw(); };
ACT["ic-next"] = () => {
  if (IMC.step === 0) { IMC.thought = ($("#ic-t").value || "").replace(/\s+/g, " ").trim(); if (!IMC.thought) return toast("Write the thought first, or tap one"); }
  if (IMC.step === 1 && !IMC.trap) return toast("Pick the closest trap");
  if (IMC.step === 3) { IMC.line = ($("#ic-l").value || "").replace(/\s+/g, " ").trim(); if (!IMC.line) return toast("Write a line first"); }
  IMC.step++; icDraw();
};
ACT["ic-launch"] = () => { icFinish(); closeSheet(); resetLaunch(); if (location.hash !== "#launch") location.hash = "#launch"; else render(); toast(`Check done. +${KINDS.check.xp} XP`); };
ACT["ic-save"] = () => {
  const p = me(), l = {id: uid(), t: IMC.line, b: 6, star: false, clip: 0};
  icFinish(); p.lines.push(l); AFF.sel = l.id; save(); closeSheet(); render(); toast("Saved to your lines in Affirm");
};
ACT["ic-done"] = () => { icFinish(); closeSheet(); render(); toast(`Check done. +${KINDS.check.xp} XP`); };

// ---------- Credit: how much of your success you put down to your own work (from wins and weekly reviews)
function addCredit(w) { const p = me(); p.credit.unshift({d: today(), w: Math.max(0, Math.min(100, Math.round(w)))}); p.credit = p.credit.slice(0, 200); }
function creditPct(q) {
  const p = q || me(), from = addD(today(), -60), pts = p.credit.filter(c => c.d >= from);
  return pts.length >= 3 ? Math.round(pts.reduce((s, c) => s + c.w, 0) / pts.length) : null;
}

// ---------- Weekly review: the week's receipts, what you did that caused the best ones, one focus for next week
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekReceipts = () => { const from = addD(today(), -6); return me().receipts.filter(r => r.d >= from && r.k !== "review"); };
function reviewDue() {
  const p = me(), last = (p.reviews[0] && p.reviews[0].d) || p.created, gap = dn(today()) - dn(last);
  if (!weekReceipts().length || gap < 6) return false;
  return new Date().getDay() === Number(p.set.review || 0) || gap >= 8;
}
let WR = null;
function reviewDraw() {
  const p = me(), R = weekReceipts();
  let body;
  if (WR.step === 0) {
    const by = ks => R.filter(r => ks.includes(r.k)).length;
    body = `<h2 id="sheet-h">Your week</h2><div class="tiles three"><div class="tile"><span class="lbl">Receipts</span><b>${R.length}</b></div><div class="tile"><span class="lbl">Days on</span><b>${activeDays()}<small>/7</small></b></div><div class="tile"><span class="lbl">Launches</span><b>${by(["launch"])}</b></div></div>
<p class="note">${plural(by(REPS), "practice rep")} · ${plural(by(["win", "feedback"]), "win")} · ${plural(by(["imperfect"]), "imperfection rep")} · ${plural(by(["check"]), "imposter check")}</p>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Later</button><button type="button" class="btn" data-act="wr-next">Next</button></div>`;
  } else if (WR.step === 1) body = `<h2 id="sheet-h">Pick up to 3 that mattered</h2><div class="steps">${R.slice(0, 15).map(r => `<button type="button" class="step" data-act="wr-pick" data-id="${r.id}" aria-pressed="${WR.picks.includes(r.id)}"><span class="n">${WR.picks.includes(r.id) ? svg("check", 16) : ""}</span><span class="tx"><b>${esc(KINDS[r.k].label)} · ${short(r.d)}</b><span>${esc(r.t)}</span></span></button>`).join("")}</div>
<div class="btns"><button type="button" class="btn ghost" data-act="wr-prev">Back</button><button type="button" class="btn" data-act="wr-next"${WR.picks.length ? "" : " disabled"}>Next</button></div>`;
  else if (WR.step < 2 + WR.picks.length) {
    const i = WR.step - 2, r = p.receipts.find(x => x.id === WR.picks[i]) || {t: "", k: "win"}, w = WR.work[i] ?? 70;
    body = `<h2 id="sheet-h">What did you do that made this happen?</h2><p class="note">${i + 1} of ${WR.picks.length}</p><p class="quote">${esc(r.t)}</p>
<label class="f">What you did<input type="text" id="wr-why" maxlength="160" value="${esc(WR.why[i] || "")}" placeholder="e.g. I practiced the hard part first, three days running" autocomplete="off"></label>
<label class="f"><span class="row sp"><span>Luck ← → your work</span><b id="wr-wv" class="mono-v">${w}% you</b></span><input type="range" id="wr-w" min="0" max="100" step="5" value="${w}" aria-label="How much was your work, percent"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="wr-prev">Back</button><button type="button" class="btn" data-act="wr-next">Next</button></div>`;
  } else body = `<h2 id="sheet-h">One focus for next week</h2><label class="f">Just one<input type="text" id="wr-focus" maxlength="120" value="${esc(WR.focus)}" placeholder="e.g. One pressure rep every other day" autocomplete="off"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="wr-prev">Back</button><button type="button" class="btn" data-act="wr-save">Save · +${KINDS.review.xp} XP</button></div>`;
  openSheet(body, WR.step >= 2 ? "input[type=text]" : null, () => { WR = null; });
}
function wrKeep() {
  const i = WR.step - 2;
  if (i >= 0 && i < WR.picks.length) { WR.why[i] = ($("#wr-why").value || "").trim(); WR.work[i] = Number($("#wr-w").value); }
  if (WR.step === 2 + WR.picks.length) WR.focus = ($("#wr-focus").value || "").trim();
}
ACT.review = () => { WR = {step: 0, picks: [], why: [], work: [], focus: ""}; reviewDraw(); };
ACT["wr-pick"] = el => { const id = el.dataset.id; WR.picks = WR.picks.includes(id) ? WR.picks.filter(x => x !== id) : WR.picks.concat(id).slice(-3); reviewDraw(); };
ACT["wr-prev"] = () => { wrKeep(); WR.step = Math.max(0, WR.step - 1); reviewDraw(); };
ACT["wr-next"] = () => { wrKeep(); WR.step++; reviewDraw(); };
ACT["wr-save"] = () => {
  wrKeep();
  const p = me(), picks = WR.picks.map((id, i) => ({id, why: WR.why[i] || "", w: WR.work[i] ?? 70}));
  picks.forEach(x => addCredit(x.w));
  p.reviews.unshift({d: today(), picks, focus: WR.focus}); p.reviews = p.reviews.slice(0, 104);
  if (WR.focus) p.focus = {d: today(), t: WR.focus};
  addReceipt("review", WR.focus ? `Weekly review. Next week’s focus: ${WR.focus}` : "Weekly review", {list: picks.map(x => x.why).filter(Boolean)});
  closeSheet(); render(); toast(`Week reviewed · +${KINDS.review.xp} XP`);
};

// ---------- Park a thought from anywhere
ACT["park-new"] = () => openSheet(`<h2 id="sheet-h">Park a thought</h2><p class="note">Write the loop in one line. It comes back at ${clock(me().set.worry)}, not before. Then go do something.</p>
<label class="f">The thought<input type="text" id="pk-new" maxlength="160" placeholder="e.g. What if I blank in the interview" autocomplete="off"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="park-save">Park it</button></div>`, "#pk-new");
ACT["park-save"] = () => {
  const t = (($("#pk-new") || {}).value || "").trim(); if (!t) return toast("Write the thought first");
  me().parked.push({id: uid(), t: t.slice(0, 160), at: Date.now()}); save(); closeSheet(); render(); toast(`Parked until ${clock(me().set.worry)}`);
};
