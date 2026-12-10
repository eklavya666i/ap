// ---------- Affirm: lines you believe, played on repeat. Light mode = the device's voice, no setup.
// My voice = your own recording of the line. Belief is scored, and low-belief lines get a bridge line instead,
// because statements you don't believe can make you feel worse (Wood, Perunovic & Lee, 2009).
let AFF = {sel: null, rec: false};
let recTick = 0;
const TOKENS = /\{(receipts|reps|launches)\}/;
const lineById = id => me().lines.find(l => l.id === id);
function selLine() { const p = me(); return lineById(AFF.sel) || p.lines[0] || null; }
function repLabel(r) {
  if (r.phase === "turn") return "Your turn. Say it.";
  if (r.items.length > 1) return `Line ${r.i + 1} of ${r.items.length}`;
  return r.reps ? `Rep ${r.n} of ${r.reps}` : `Rep ${r.n}`;
}
// What gets played: a line with a recording plays the recording in My voice mode; everything else is read aloud.
function itemsFor(lines) {
  const p = me(), mine = p.set.mode === "voice";
  return lines.map(l => ({text: fill(l.t), url: mine && l.clip ? Clips.url(p.id, l.id) : null}));
}
function affXP() {
  const p = me(), t = today();
  if (p.aff.d !== t) p.aff = {d: t, n: 0};
  if (p.aff.n < AFF_MAX) { p.aff.n++; addXP(AFF_XP); markDay(t); save(); toast(`Said and heard. +${AFF_XP} XP`); }
  else toast("Nice. You’ve had today’s affirmation XP.");
}
function playLines(lines, reps, src) {
  Rep.start({items: itemsFor(lines), reps, sayBack: me().set.sayBack, src, onFinish: done => {
    if (done >= 1) affXP();
    if (src === "walkup") { const e = nextEvent(); if (e && daysTo(e) === 0) { e.day.walkup = true; save(); } }
    render();
  }});
}
function stopIfMine(src) {
  const r = Rep.run; if (!r || r.src !== src) return false;
  const done = r.done; Rep.stop(); if (done >= 1) affXP(); render(); return true;
}

function lineRow(x, sel) {
  const on = !!(sel && x.id === sel.id);
  return `<div class="line" role="listitem" data-on="${on ? 1 : 0}"><button type="button" class="pick" data-act="line-pick" data-id="${x.id}" aria-pressed="${on}"><span>${esc(fill(x.t))}</span>
<span class="meta"><span>BELIEF ${x.b}/10</span>${x.clip ? `<span class="v">MY VOICE ${mmss(x.clip)}</span>` : ""}${TOKENS.test(x.t) ? `<span class="v">BACKED BY RECEIPTS</span>` : ""}</span></button>
<span class="side"><button type="button" class="icon${x.star ? " on" : ""}" data-act="line-star" data-id="${x.id}" aria-pressed="${!!x.star}" aria-label="In my walk-up track">${starIcon(x.star)}</button><button type="button" class="icon" data-act="line-edit" data-id="${x.id}" aria-label="Edit this line">${svg("edit", 20)}</button></span></div>`;
}
function player(l) {
  const p = me(), s = p.set, voice = s.mode === "voice", run = Rep.run, mine = !!(run && run.src === "affirm");
  const hasClip = !!(l.clip && Clips.url(p.id, l.id));
  const reps = [[3, "×3"], [5, "×5"], [10, "×10"], [0, "∞"]].map(([n, t]) => `<button type="button" class="chip sq" data-act="reps" data-n="${n}" aria-pressed="${s.reps === n}" aria-label="${n ? "Repeat " + n + " times" : "Repeat until I stop"}">${t}</button>`).join("");
  let main;
  if (voice && AFF.rec) main = `<div class="player"><button type="button" class="round stop" data-act="rec-stop" aria-label="Stop recording">${svg("stop", 22)}</button><div class="grow"><p class="status" aria-live="polite"><span class="recdot"></span><span id="rect">0:00</span></p><p class="note">Recording. Tap the square to stop. Up to 30 seconds.</p></div></div>`;
  else if (voice && !hasClip) main = `<div class="player"><button type="button" class="round rec" data-act="rec-start" aria-label="Record this line">${svg("affirm", 26)}</button><p class="note grow" style="font-size:14px;color:var(--ink2)">Record this line in your own voice. Say it like you mean it.</p></div>`;
  else main = `<div class="player"><button type="button" class="round" data-act="play" aria-label="${mine ? "Stop" : "Play"}">${svg(mine ? "pause" : "play", 28)}</button>
<div class="grow"><p class="status${mine && run.phase === "turn" ? " turn" : ""}" aria-live="polite">${mine ? esc(repLabel(run)) : "Ready"}</p><p class="note">${voice ? `Your voice · ${mmss(l.clip)}` : "App voice · works offline · no setup"}</p>
${voice && !mine ? `<div class="row" style="gap:4px"><button type="button" class="link" data-act="rec-start">Re-record</button><button type="button" class="link" data-act="rec-del" style="color:var(--soft)">Delete recording</button></div>` : ""}</div></div>`;
  return `<section class="card" aria-label="Player"><div class="row sp"><span class="note">Repeat</span><div class="chips" role="group" aria-label="Repeat count">${reps}</div></div>${main}
<label class="ck"><input type="checkbox" id="sayback"${s.sayBack ? " checked" : ""}> Pause after each rep so I can say it back out loud</label></section>`;
}

V.affirm = () => {
  const p = me(), voice = p.set.mode === "voice", l = selLine(), run = Rep.run, wu = !!(run && run.src === "walkup");
  const suggest = p.receipts.length >= 10 && !p.lines.some(x => TOKENS.test(x.t)) && !p.tip.rcpt;
  return `<header class="top"><div><h1>Affirm</h1><p class="sub">Pick a line. Play it. Repeat it.</p></div><button type="button" class="icon" data-act="line-new" aria-label="Add a line">${svg("plus", 20)}</button></header>
<div class="seg" role="group" aria-label="Mode"><button type="button" data-act="mode" data-m="light" aria-pressed="${!voice}">Light · play only</button><button type="button" data-act="mode" data-m="voice" aria-pressed="${voice}">My voice</button></div>
${voice && !Rec.ok() ? `<p class="note">This browser can’t record. Open PROOF in Safari on iPhone or iPad to record. Light mode works everywhere.</p>` : ""}
${suggest ? `<div class="card hot"><p class="lbl v">You have ${p.receipts.length} receipts</p><p>Add a line that says so? The number updates itself as you add more.</p><div class="btns"><button type="button" class="btn ghost sm" data-act="tip-no">Not now</button><button type="button" class="btn sm" data-act="tip-rcpt">Add it</button></div></div>` : ""}
<div class="lines" role="list">${p.lines.map(x => lineRow(x, l)).join("") || `<p class="empty">No lines yet. Tap + to write one.</p>`}</div>
${l ? player(l) : ""}
${p.lines.some(x => x.star) ? `<button type="button" class="btn ghost full" data-act="walkup">${svg(wu ? "pause" : "play", 18)} ${wu ? esc(repLabel(run)) : "Play my walk-up track"}</button><p class="note">Your starred lines, once each. Play it before an event, earbuds in.</p>` : ""}`;
};

ACT.mode = el => { Rep.stop(); if (AFF.rec) { Rec.cancel(); AFF.rec = false; clearInterval(recTick); } me().set.mode = el.dataset.m; save(); render(); };
ACT.reps = el => { me().set.reps = Number(el.dataset.n); save(); render(); };
ACT["line-pick"] = el => { if (Rep.run && Rep.run.src === "affirm") Rep.stop(); AFF.sel = el.dataset.id; render(); };
ACT["line-star"] = el => { const l = lineById(el.dataset.id); if (!l) return; l.star = !l.star; save(); render(); };
ACT.play = () => { if (stopIfMine("affirm")) return; const l = selLine(); if (l) playLines([l], me().set.reps, "affirm"); };
ACT["play-today"] = el => { if (stopIfMine("today")) return; const l = lineById(el.dataset.id); if (l) playLines([l], me().set.reps, "today"); };
ACT.walkup = () => {
  if (stopIfMine("walkup")) return;
  const lines = me().lines.filter(l => l.star);
  if (!lines.length) return toast("Star a line in Affirm to build your walk-up track");
  playLines(lines, 1, "walkup");
};
ACT["tip-no"] = () => { me().tip.rcpt = 1; save(); render(); };
ACT["tip-rcpt"] = () => {
  const p = me(), l = {id: uid(), t: "You’ve logged {receipts} receipts. You’ve earned your place.", b: 7, star: true, clip: 0};
  p.lines.unshift(l); p.tip.rcpt = 1; AFF.sel = l.id; save(); render(); toast("Added to your lines and walk-up track");
};

// ---------- Recording (My voice)
ACT["rec-start"] = async () => {
  if (!Rec.ok()) return toast("This browser can’t record. Use Safari on iPhone or iPad.");
  Rep.stop();
  try { await Rec.start(); }
  catch (e) { return toast(e && e.name === "NotAllowedError" ? "The microphone is blocked. Allow it for PROOF, then try again." : "The microphone didn’t start here."); }
  AFF.rec = true; render();
  clearInterval(recTick);
  recTick = setInterval(() => { const t = $("#rect"); if (t) t.textContent = mmss(Rec.secs()); if (Rec.secs() >= 30) ACT["rec-stop"](); }, 250);
};
ACT["rec-stop"] = async () => {
  clearInterval(recTick); if (!AFF.rec) return; AFF.rec = false;
  const res = await Rec.stop(), p = me(), l = selLine();
  if (!res || res.secs < 0.6 || !l) { render(); return toast("That was too short. Try again."); }
  try { await Clips.put(p.id, l.id, res.blob); l.clip = Math.max(1, Math.round(res.secs)); save(); toast("Saved in your voice"); }
  catch (e) { toast("Couldn’t save the recording on this device."); }
  render();
};
ACT["rec-del"] = async () => { const p = me(), l = selLine(); if (!l) return; await Clips.del(p.id, l.id); l.clip = 0; save(); render(); toast("Recording deleted"); };

// ---------- Add or edit a line
function lineSheet(l) {
  const isNew = !l, t = l ? l.t : "", b = l ? l.b : 7, star = l ? !!l.star : false;
  openSheet(`<h2 id="sheet-h">${isNew ? "New line" : "Edit line"}</h2>
<label class="f">Your line<textarea id="ln-t" maxlength="200" placeholder="e.g. {name}, you belong in that room." style="min-height:96px">${esc(t)}</textarea></label>
<div class="f"><span>Add your name or a live number</span><div class="chips"><button type="button" class="chip" data-act="tok" data-t="{name}">Name</button><button type="button" class="chip" data-act="tok" data-t="{receipts}">Receipts</button><button type="button" class="chip" data-act="tok" data-t="{reps}">Practice reps</button><button type="button" class="chip" data-act="tok" data-t="{launches}">Launches</button></div>
<p class="note">Numbers update by themselves: “I’ve logged {reps} reps” reads as “I’ve logged ${count(REPS)} reps” today. Your name instead of “I” helps too.</p></div>
<label class="f"><span class="row sp"><span>How much do you believe it?</span><b id="ln-bv" class="mono-v">${b}/10</b></span><input type="range" id="ln-b" min="1" max="10" step="1" value="${b}"></label>
<div id="ln-bridge" class="card" style="background:var(--bg)"${b >= 6 ? " hidden" : ""}><p style="font-size:14px;line-height:1.45">Hard to believe yet? Lines you don’t believe can backfire. Try a bridge line:</p>
<button type="button" class="btn ghost sm wrap" data-act="bridge" data-t="I’m getting better at this every week.">“I’m getting better at this every week.”</button>
<button type="button" class="btn ghost sm wrap" data-act="bridge" data-t="Every rep counts. I’ve logged {reps} so far.">“Every rep counts. I’ve logged {reps} so far.”</button></div>
<label class="ck"><input type="checkbox" id="ln-star"${star ? " checked" : ""}> Put it in my walk-up track</label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="line-save" data-id="${l ? l.id : ""}">Save</button></div>
${isNew ? "" : `<button type="button" class="btn danger full" data-act="line-del" data-id="${l.id}">Delete this line</button>`}`, "#ln-t");
}
ACT["line-new"] = () => lineSheet(null);
ACT["line-edit"] = el => { const l = lineById(el.dataset.id); if (l) lineSheet(l); };
ACT.tok = el => {
  const ta = $("#ln-t"); if (!ta) return;
  const a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? ta.value.length, tk = el.dataset.t;
  ta.value = ta.value.slice(0, a) + tk + ta.value.slice(b); ta.focus();
  try { ta.setSelectionRange(a + tk.length, a + tk.length); } catch (e) {}
};
ACT.bridge = el => {
  const ta = $("#ln-t"), r = $("#ln-b"); if (ta) ta.value = el.dataset.t;
  if (r) { r.value = 7; $("#ln-bv").textContent = "7/10"; } $("#ln-bridge").hidden = true;
};
ACT["line-save"] = el => {
  const t = ($("#ln-t").value || "").replace(/\s+/g, " ").trim(), b = Number($("#ln-b").value) || 7, star = $("#ln-star").checked, p = me();
  if (!t) return toast("Write the line first");
  let l = el.dataset.id ? lineById(el.dataset.id) : null;
  if (l) {
    if (l.t !== t && l.clip) { Clips.del(p.id, l.id); l.clip = 0; toast("Line changed. Record it again in My voice."); }
    Object.assign(l, {t, b, star});
  } else { l = {id: uid(), t, b, star, clip: 0}; p.lines.push(l); }
  AFF.sel = l.id; save(); closeSheet(); render();
};
ACT["line-del"] = el => {
  const p = me(), l = lineById(el.dataset.id); if (!l) return;
  if (Rep.run) Rep.stop();
  if (l.clip) Clips.del(p.id, l.id);
  p.lines = p.lines.filter(x => x !== l); AFF.sel = null; save(); closeSheet(); render(); toast("Line deleted");
};
