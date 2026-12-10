// ---------- Affirm: lines you believe, played on repeat. Light mode = the device's voice, no setup.
// My voice = your own recording of the line. Belief is scored, and low-belief lines get a bridge line instead,
// because statements you don't believe can make you feel worse (Wood, Perunovic & Lee, 2009). The line coach
// rewrites a line into versions that are easier to believe; the walk-up track plays chosen lines, a best-day
// message and the cue word before an event.
let AFF = {sel: null, rec: false};
let BD = {rec: false};
let recTick = 0;
const TOKENS = /\{(receipts|reps|launches)\}/;
const lineById = id => me().lines.find(l => l.id === id);
function selLine() { const p = me(); return lineById(AFF.sel) || p.lines[0] || null; }
function repLabel(r) {
  if (r.phase === "turn") return "Your turn. Say it.";
  if (r.items.length > 1) return `Part ${r.i + 1} of ${r.items.length}`;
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
function playLines(items, reps, src) {
  Rep.start({items, reps, sayBack: me().set.sayBack, src, onFinish: done => {
    if (done >= 1) affXP();
    if (src === "walkup") { const e = nextEvent(); if (e && daysTo(e) === 0) { e.day.walkup = true; save(); } }
    render();
  }});
}
function stopIfMine(src) {
  const r = Rep.run; if (!r || r.src !== src) return false;
  const done = r.done; Rep.stop(); if (done >= 1) affXP(); render(); return true;
}

// ---------- Walk-up track: starred lines in your order, then the best-day message, then the cue word
function currentCue() { const e = nextEvent(); return (e && e.cue) || me().set.cue || ""; }
function walkLines() {
  const p = me(), order = p.walk.order || [], at = id => { const i = order.indexOf(id); return i < 0 ? 999 : i; };
  return p.lines.filter(l => l.star).sort((a, b) => at(a.id) - at(b.id));
}
function walkItems() {
  const p = me(), items = itemsFor(walkLines()), best = p.best && Clips.url(p.id, "best");
  if (p.walk.best && best) items.push({text: "Best-day message", url: best});
  if (p.walk.cue && currentCue()) items.push({text: `${currentCue()}.`});
  return items;
}
function walkSeconds() {
  const p = me(), words = walkLines().reduce((n, l) => n + fill(l.t).split(/\s+/).length, 0);
  return Math.round(words / 2.4 + walkLines().length * 1 + (p.walk.best && p.best ? p.best : 0) + (p.walk.cue ? 2 : 0));
}

// ---------- Line coach: rewrites that are easier to believe, all on the device
const ABSOLUTES = [[/\balways\b/gi, "usually"], [/\bnever\b/gi, "rarely"], [/\bperfect(ly)?\b/gi, "ready"], [/\bthe best\b/gi, "ready"],
  [/\beveryone\b/gi, "most people"], [/\bnothing\b/gi, "little"], [/\b(completely|totally)\b/gi, "mostly"], [/\bcan[’']t\b/gi, "can’t yet"], [/\bwill win\b/gi, "will compete well"]];
function coach(t) {
  const raw = String(t || "").replace(/\s+/g, " ").trim(), out = [];
  if (!raw) return ["I’m getting better at this every week.", "{name}, you’ve done hard things before.", "My job is the next rep, not the result."];
  const core = raw.replace(/[.!?]+$/, "");
  if (/\b(I|I’m|I'm|I’ve|I've|I’ll|I'll|my|me|myself)\b/.test(core)) {
    const d = core.replace(/\bI am\b/g, "you are").replace(/\bI[’']m\b/g, "you’re").replace(/\bI[’']ve\b/g, "you’ve").replace(/\bI[’']ll\b/g, "you’ll")
      .replace(/\bI\b/g, "you").replace(/\bmyself\b/g, "yourself").replace(/\b[Mm]y\b/g, "your").replace(/\bme\b/g, "you");
    out.push(`{name}, ${d.charAt(0).toLowerCase()}${d.slice(1)}.`);
  } else if (!/\{name\}/.test(core)) out.push(`{name}, ${core.charAt(0).toLowerCase()}${core.slice(1)}.`);
  let soft = core; for (const [re, w] of ABSOLUTES) soft = soft.replace(re, w);
  if (soft !== core) out.push(`${soft}.`);
  const m = core.match(/^(?:I am|I[’']m)\s+(.+)$/i);
  if (m) { const what = m[1].replace(/\b(always|completely|totally|really|so|very)\s+/gi, "").replace(/^the best\b/i, "better"); out.push(`I’m becoming ${what}, one rep at a time.`); }
  else out.push("I’m getting better at this every week.");
  if (!TOKENS.test(core)) out.push(`${core}. I’ve logged {receipts} receipts to back it up.`);
  return [...new Set(out)].slice(0, 4);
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
  const best = p.best && Clips.url(p.id, "best");
  return `<header class="top"><div><h1>Affirm</h1><p class="sub">Pick a line. Play it. Repeat it.</p></div><button type="button" class="icon" data-act="line-new" aria-label="Add a line">${svg("plus", 20)}</button></header>
<div class="seg" role="group" aria-label="Mode"><button type="button" data-act="mode" data-m="light" aria-pressed="${!voice}">Light · play only</button><button type="button" data-act="mode" data-m="voice" aria-pressed="${voice}">My voice</button></div>
${voice && !Rec.ok() ? `<p class="note">This browser can’t record. Open PROOF in Safari on iPhone or iPad to record. Light mode works everywhere.</p>` : ""}
${suggest ? `<div class="card hot"><p class="lbl v">You have ${p.receipts.length} receipts</p><p>Add a line that says so? The number updates itself as you add more.</p><div class="btns"><button type="button" class="btn ghost sm" data-act="tip-no">Not now</button><button type="button" class="btn sm" data-act="tip-rcpt">Add it</button></div></div>` : ""}
<div class="lines" role="list">${p.lines.map(x => lineRow(x, l)).join("") || `<p class="empty">No lines yet. Tap + to write one.</p>`}</div>
${l ? player(l) : ""}
<section class="card" aria-label="Walk-up track"><div class="row sp"><p class="lbl">Walk-up track${walkLines().length ? ` · about ${walkSeconds()} s` : ""}</p><button type="button" class="link" data-act="walk-edit">Edit</button></div>
${walkLines().length ? `<p class="note">${plural(walkLines().length, "starred line")}${p.walk.best && best ? ", your best-day message" : ""}${p.walk.cue && currentCue() ? `, then “${esc(currentCue())}”` : ""}. Play it before an event, earbuds in.</p>
<button type="button" class="btn full" data-act="walkup">${svg(wu ? "pause" : "play", 18)} ${wu ? esc(repLabel(run)) : "Play my walk-up track"}</button>` : `<p class="note">Star the lines you want before an event. They play once each, then your best-day message and cue word.</p>`}</section>
<section class="card" aria-label="Best-day message"><div class="row sp"><p class="lbl">Best-day message</p>${best ? `<span class="pill dim">${mmss(p.best)}</span>` : ""}</div>
<p class="note">${best ? "A message from you on a good day, for the nervous you before the next one." : "On a day that went well, record 20 seconds for your future nervous self: what it felt like, what you did right."}</p>
<button type="button" class="btn ghost full" data-act="best">${best ? "Play, re-record or delete" : "Record a best-day message"}</button></section>`;
};

ACT.mode = el => { Rep.stop(); if (AFF.rec) { Rec.cancel(); AFF.rec = false; clearInterval(recTick); } me().set.mode = el.dataset.m; save(); render(); };
ACT.reps = el => { me().set.reps = Number(el.dataset.n); save(); render(); };
ACT["line-pick"] = el => { if (Rep.run && Rep.run.src === "affirm") Rep.stop(); AFF.sel = el.dataset.id; render(); };
ACT["line-star"] = el => { const l = lineById(el.dataset.id); if (!l) return; l.star = !l.star; save(); render(); };
ACT.play = () => { if (stopIfMine("affirm")) return; const l = selLine(); if (l) playLines(itemsFor([l]), me().set.reps, "affirm"); };
ACT["play-today"] = el => { if (stopIfMine("today")) return; const l = lineById(el.dataset.id); if (l) playLines(itemsFor([l]), me().set.reps, "today"); };
ACT.walkup = () => {
  if (stopIfMine("walkup")) return;
  if (!walkLines().length) return toast("Star a line in Affirm to build your walk-up track");
  playLines(walkItems(), 1, "walkup");
};
ACT["tip-no"] = () => { me().tip.rcpt = 1; save(); render(); };
ACT["tip-rcpt"] = () => {
  const p = me(), l = {id: uid(), t: "You’ve logged {receipts} receipts. You’ve earned your place.", b: 7, star: true, clip: 0};
  p.lines.unshift(l); p.tip.rcpt = 1; AFF.sel = l.id; save(); render(); toast("Added to your lines and walk-up track");
};

// ---------- Walk-up track editor
function walkSheet() {
  const p = me(), lines = walkLines(), best = p.best && Clips.url(p.id, "best"), cue = currentCue();
  openSheet(`<h2 id="sheet-h">Walk-up track</h2><p class="note">Plays once, top to bottom, about ${walkSeconds()} seconds. Star more lines in Affirm to add them.</p>
${lines.length ? `<ul class="rlist">${lines.map((l, i) => `<li class="rc"><span class="b"><span>${esc(fill(l.t))}</span></span><span class="col">
<button type="button" class="icon" data-act="walk-up" data-id="${l.id}" aria-label="Move up"${i ? "" : " disabled"}>${svg("up", 18)}</button><button type="button" class="icon" data-act="walk-down" data-id="${l.id}" aria-label="Move down"${i < lines.length - 1 ? "" : " disabled"}>${svg("down", 18)}</button><button type="button" class="icon" data-act="walk-x" data-id="${l.id}" aria-label="Take out of the track">${svg("x", 18)}</button></span></li>`).join("")}</ul>` : `<p class="empty">No starred lines yet.</p>`}
<label class="ck"><input type="checkbox" id="wk-best"${p.walk.best ? " checked" : ""}${best ? "" : " disabled"}> End with my best-day message${best ? ` (${mmss(p.best)})` : " (record one first)"}</label>
<label class="ck"><input type="checkbox" id="wk-cue"${p.walk.cue ? " checked" : ""}> Finish with my cue word${cue ? `: “${esc(cue)}”` : ""}</label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Done</button><button type="button" class="btn" data-act="walkup"${lines.length ? "" : " disabled"}>Play it</button></div>`);
}
ACT["walk-edit"] = () => walkSheet();
function moveWalk(id, by) {
  const p = me(), ids = walkLines().map(l => l.id), i = ids.indexOf(id), j = i + by;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]]; p.walk.order = ids; save(); walkSheet(); render();
}
ACT["walk-up"] = el => moveWalk(el.dataset.id, -1);
ACT["walk-down"] = el => moveWalk(el.dataset.id, 1);
ACT["walk-x"] = el => { const l = lineById(el.dataset.id); if (l) { l.star = false; save(); walkSheet(); render(); } };

// ---------- Best-day message: recorded on a good day, played at the end of the walk-up track
let bdTick = 0;
function bestSheet(intro) {
  const p = me(), best = p.best && Clips.url(p.id, "best"), run = Rep.run, on = !!(run && run.src === "best");
  let body;
  if (BD.rec) body = `<div class="player"><button type="button" class="round stop" data-act="best-stop" aria-label="Stop recording">${svg("stop", 22)}</button><div class="grow"><p class="status" aria-live="polite"><span class="recdot"></span><span id="bdt">0:00</span></p><p class="note">Up to 30 seconds. Tap the square to stop.</p></div></div>`;
  else if (best) body = `<div class="player"><button type="button" class="round" data-act="best-play" aria-label="${on ? "Stop" : "Play"}">${svg(on ? "pause" : "play", 28)}</button><div class="grow"><p class="status">${on ? "Playing" : "Your message"}</p><p class="note">${mmss(p.best)} · plays at the end of your walk-up track</p></div></div>
<div class="btns"><button type="button" class="btn ghost" data-act="best-start">Re-record</button><button type="button" class="btn danger" data-act="best-del">Delete</button></div>`;
  else body = `<div class="player"><button type="button" class="round rec" data-act="best-start" aria-label="Record a best-day message">${svg("affirm", 26)}</button><p class="note grow" style="font-size:14px;color:var(--ink2)">What did today feel like? What did you do right? Say it to the you who’ll be nervous next time.</p></div>`;
  openSheet(`<h2 id="sheet-h">Best-day message</h2>${intro ? `<p>${esc(intro)}</p>` : ""}${Rec.ok() ? body : `<p class="note">This browser can’t record. Open PROOF from your Home Screen on iPhone or iPad.</p>`}
<button type="button" class="btn ghost full" data-act="close">Done</button>`, null, () => { if (BD.rec) { Rec.cancel(); BD.rec = false; } clearInterval(bdTick); if (Rep.run && Rep.run.src === "best") Rep.stop(); render(); });
}
ACT.best = () => bestSheet("");
ACT["best-start"] = async () => {
  if (!Rec.ok()) return toast("This browser can’t record. Use Safari on iPhone or iPad.");
  Rep.stop();
  try { await Rec.start(); }
  catch (e) { return toast(e && e.name === "NotAllowedError" ? "The microphone is blocked. Allow it for PROOF, then try again." : "The microphone didn’t start here."); }
  BD.rec = true; bestSheet("");
  clearInterval(bdTick);
  bdTick = setInterval(() => { const t = $("#bdt"); if (t) t.textContent = mmss(Rec.secs()); if (Rec.secs() >= 30) ACT["best-stop"](); }, 250);
};
ACT["best-stop"] = async () => {
  clearInterval(bdTick); if (!BD.rec) return; BD.rec = false;
  const res = await Rec.stop(), p = me();
  if (!res || res.secs < 0.6) { bestSheet(""); return toast("That was too short. Try again."); }
  try { await Clips.put(p.id, "best", res.blob); p.best = Math.max(1, Math.round(res.secs)); p.walk.best = true; save(); toast("Saved. It plays at the end of your walk-up track."); }
  catch (e) { toast("Couldn’t save the recording on this device."); }
  bestSheet("");
};
ACT["best-play"] = () => {
  const p = me(), url = Clips.url(p.id, "best");
  if (Rep.run && Rep.run.src === "best") { Rep.stop(); return bestSheet(""); }
  if (!url) return;
  Rep.start({items: [{text: "Best-day message", url}], reps: 1, sayBack: false, src: "best", onFinish: () => bestSheet("")});
  bestSheet("");
};
ACT["best-del"] = async () => { const p = me(); await Clips.del(p.id, "best"); p.best = 0; save(); bestSheet(""); toast("Message deleted"); };

// ---------- Recording a line (My voice)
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

// ---------- Add or edit a line, with the line coach
function lineSheet(l, preset) {
  const isNew = !l, t = l ? l.t : (preset || ""), b = l ? l.b : 7, star = l ? !!l.star : false;
  openSheet(`<h2 id="sheet-h">${isNew ? "New line" : "Edit line"}</h2>
<label class="f">Your line<textarea id="ln-t" maxlength="200" placeholder="e.g. {name}, you belong in that room." style="min-height:96px">${esc(t)}</textarea></label>
<div class="f"><span>Add your name or a live number</span><div class="chips"><button type="button" class="chip" data-act="tok" data-t="{name}">Name</button><button type="button" class="chip" data-act="tok" data-t="{receipts}">Receipts</button><button type="button" class="chip" data-act="tok" data-t="{reps}">Practice reps</button><button type="button" class="chip" data-act="tok" data-t="{launches}">Launches</button></div>
<p class="note">Numbers update by themselves: “I’ve logged {reps} reps” reads as “I’ve logged ${count(REPS)} reps” today.</p></div>
<label class="f"><span class="row sp"><span>How much do you believe it?</span><b id="ln-bv" class="mono-v">${b}/10</b></span><input type="range" id="ln-b" min="1" max="10" step="1" value="${b}"></label>
<div id="ln-bridge" class="card" style="background:var(--bg)"${b >= 6 ? " hidden" : ""}><p style="font-size:14px;line-height:1.45">Hard to believe yet? Lines you don’t believe can backfire. Let the coach rewrite it, or use a bridge line:</p>
<button type="button" class="btn ghost sm wrap" data-act="bridge" data-t="I’m getting better at this every week.">“I’m getting better at this every week.”</button></div>
<button type="button" class="btn ghost full" data-act="coach">Make it believable</button>
<div id="ln-coach" class="stack" hidden></div>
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
ACT.coach = () => {
  const box = $("#ln-coach"); if (!box) return;
  box.innerHTML = `<p class="note">Pick one to use it, then adjust the belief score.</p>` + coach($("#ln-t").value).map(s => `<button type="button" class="btn ghost sm wrap" data-act="bridge" data-t="${esc(s)}">${esc(fill(s))}</button>`).join("");
  box.hidden = false;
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
