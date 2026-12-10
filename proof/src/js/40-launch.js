// ---------- Launch: name it, say why you're stuck, count down, stand up, two minutes, then a receipt.
// Times come from timestamps, so the countdown stays right if the screen locks or the app is switched away.
const STALLS = [
  ["scared", "Scared", "Do the first two minutes badly on purpose. Messy counts."],
  ["notready", "Not ready", "Start the 80% version of step one. Polish is a later step."],
  ["toobig", "Too big", "Only the first physical step: open it, pick it up, put it in front of you."],
  ["foggy", "Foggy", "Stand, stretch, then write down the next single verb. Do that verb."],
  ["loop", "Looping thought", "Park the thought below, then give this two minutes."]
];
const COUNT_MS = FAST ? 40 : 1000, START_S = FAST ? 1.2 : 120, MORE_S = FAST ? 1 : 600;
const RING_C = 2 * Math.PI * 110;
let L, lTick = 0, wake = null;
function resetLaunch() { clearInterval(lTick); L = {step: "pick", task: "", stall: (L && L.stall) || "scared", park: "", bar: "", n: 5, t0: 0, total: START_S, ended: false, rid: null}; }
resetLaunch();
const inFlow = () => ["count", "up", "timer"].includes(L.step);
const elapsed = () => (Date.now() - L.t0) / 1000;
const remaining = () => Math.max(0, L.total - elapsed());
function screenOn() { try { if (navigator.wakeLock && !wake) navigator.wakeLock.request("screen").then(w => { wake = w; }).catch(() => {}); } catch (e) {} }
function screenFree() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
const speakCue = t => { if (me().set.cdVoice) Voice.play([t]); };

V.launch = () => {
  if (L.step === "count") return `<div class="center"><p class="lbl">Launching</p><p class="big-n" id="cd" aria-live="assertive">${L.n}</p>
<p style="font-size:17px;max-width:300px">${esc(L.task)}</p><button type="button" class="link" data-act="l-cancel">Cancel</button></div>`;
  if (L.step === "up") return `<div class="center" style="align-items:stretch;text-align:left"><p class="lbl v">Now</p><p class="stand">Stand up.</p>
<p style="font-size:17px;line-height:1.45;color:var(--ink2)">Feet on the floor. Walk to where the work is. Open it, pick it up, put it in front of you.</p>
<button type="button" class="btn big" data-act="l-up">I’m up. Start ${mmss(START_S)}</button><button type="button" class="link" data-act="l-cancel" style="align-self:center">Cancel</button></div>`;
  if (L.step === "timer") {
    const rem = remaining(), more = L.total > START_S + 0.5;
    return `<div class="center"><p class="lbl">${more ? "Flow mode · keep going" : "Just two minutes"}</p>
<div class="ringw"><svg viewBox="0 0 260 260" width="260" height="260" aria-hidden="true"><circle cx="130" cy="130" r="110" fill="none" stroke="#22241d" stroke-width="14"/><circle id="ring" cx="130" cy="130" r="110" fill="none" stroke="#c8f24b" stroke-width="14" stroke-linecap="round" stroke-dasharray="${RING_C.toFixed(2)}" stroke-dashoffset="${(RING_C * (1 - rem / L.total)).toFixed(2)}" transform="rotate(-90 130 130)"/></svg>
<div class="in"><p class="tm" id="tm" role="timer">${mmss(rem)}</p><p class="note">${esc(L.task)}</p></div></div>
${L.ended ? `<div style="width:100%;display:flex;flex-direction:column;gap:12px"><p style="font-size:17px">${more ? "Time’s up. Nice run." : "Two minutes done. You started."}</p>
<button type="button" class="btn big" data-act="l-more">Keep going · 10 more minutes</button><button type="button" class="btn ghost full" data-act="l-log">Log it</button></div>`
      : `<button type="button" class="btn ghost" data-act="l-log">Stop and log it</button>`}</div>`;
  }
  if (L.step === "done") {
    const p = me(), r = p.receipts.find(x => x.id === L.rid);
    if (!r) { resetLaunch(); return V.launch(); }
    const st = STALLS.find(s => s[0] === r.stall), at = new Date(r.at);
    return `<header><p class="lbl v">+${r.xp} XP · saved to your Vault</p><h1 style="font-size:40px">You started.</h1></header>
<div class="receipt"><div class="r"><span>RECEIPT</span><span>${short(r.d)} · ${clock(pad(at.getHours()) + ":" + pad(at.getMinutes()))}</span></div><hr>
<div class="r"><span>STARTED</span><span>${esc(r.t)}</span></div><div class="r"><span>STUCK BECAUSE</span><span>${esc(st ? st[1] : "")}</span></div>
<div class="r"><span>TIME IN</span><span>${r.mins} min</span></div><div class="r"><span>GOOD ENOUGH</span><span>${esc(r.bar || "not set")}</span></div>
${r.park ? `<div class="r"><span>PARKED TILL ${clock(p.set.worry)}</span><span>${esc(r.park)}</span></div>` : ""}<hr>
<div class="r"><span>EARNED</span><span>+${r.xp} XP</span></div></div>
<div class="btns"><button type="button" class="btn ghost" data-act="l-again">Launch another</button><a class="btn" href="#today">Done</a></div>`;
  }
  const st = STALLS.find(s => s[0] === L.stall) || STALLS[0];
  return `<header><h1>Launch</h1><p class="sub">Get up and do. Thinking comes later.</p></header>
<label class="f">What are you putting off?<input type="text" id="l-task" value="${esc(L.task)}" placeholder="e.g. Practice test, section 2" maxlength="120" autocomplete="off" enterkeyhint="done"></label>
<div class="f" role="group" aria-labelledby="l-why"><span id="l-why">Why are you stuck?</span><div class="chips">${STALLS.map(([id, label]) => `<button type="button" class="chip" data-act="l-stall" data-id="${id}" aria-pressed="${L.stall === id}">${label}</button>`).join("")}</div></div>
<div class="card"><p class="lbl v">Starter move</p><p style="font-size:16px;line-height:1.45">${esc(st[2])}</p>
${L.stall === "loop" ? `<label class="f">Park the thought. It comes back at ${clock(me().set.worry)}, not before.<input type="text" id="l-park" value="${esc(L.park)}" placeholder="e.g. They’ll see I’m not good enough" maxlength="160" autocomplete="off" enterkeyhint="done"></label>` : ""}</div>
<label class="f">Good enough = (optional)<input type="text" id="l-bar" value="${esc(L.bar)}" placeholder="e.g. one full section, no re-checking" maxlength="120" autocomplete="off" enterkeyhint="done"></label>
<button type="button" class="btn big" data-act="l-go">${svg("launch", 22)} Launch</button>`;
};

ACT["l-stall"] = el => { L.stall = el.dataset.id; render(); };
ACT["l-go"] = () => {
  L.task = (L.task || "").trim() || "The thing I’ve been avoiding";
  if (L.stall === "loop" && (L.park || "").trim()) { me().parked.push({id: uid(), t: L.park.trim().slice(0, 160), at: Date.now()}); save(); }
  L.step = "count"; L.n = 5; screenOn(); render();
  clearInterval(lTick);
  lTick = setInterval(() => {
    L.n--;
    if (L.n <= 0) { clearInterval(lTick); L.step = "up"; speakCue("Stand up."); render(); return; }
    const el = $("#cd"); if (el) el.textContent = L.n;
  }, COUNT_MS);
};
ACT["l-cancel"] = () => { clearInterval(lTick); screenFree(); L.step = "pick"; render(); };
ACT["l-up"] = () => { L.step = "timer"; L.t0 = Date.now(); L.total = START_S; L.ended = false; render(); runTimer(); };
function runTimer() { clearInterval(lTick); lTick = setInterval(tickTimer, FAST ? 40 : 250); }
function tickTimer() {
  if (L.step !== "timer") { clearInterval(lTick); return; }
  const rem = remaining(), tm = $("#tm"), ring = $("#ring");
  if (tm) tm.textContent = mmss(rem);
  if (ring) ring.setAttribute("stroke-dashoffset", (RING_C * (1 - rem / L.total)).toFixed(2));
  if (rem <= 0 && !L.ended) {
    L.ended = true; clearInterval(lTick);
    speakCue(L.total > START_S + 0.5 ? "Time’s up. Nice run." : "Two minutes. You started.");
    render();
  }
}
ACT["l-more"] = () => { L.total = elapsed() + MORE_S; L.ended = false; render(); runTimer(); };
ACT["l-log"] = () => {
  clearInterval(lTick); screenFree();
  const mins = Math.max(1, Math.round(elapsed() / 60));
  const r = addReceipt("launch", L.task, {stall: L.stall, bar: (L.bar || "").trim(), mins, park: L.stall === "loop" ? (L.park || "").trim().slice(0, 160) : ""});
  L.rid = r.id; L.step = "done"; render();
};
ACT["l-again"] = () => { resetLaunch(); render(); };
document.addEventListener("visibilitychange", () => { if (!document.hidden && L.step === "timer" && !L.ended) tickTimer(); });
