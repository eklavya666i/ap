// ---------- Vault: receipts, "show me my proof" for imposter moments, and the imperfection rep of the week
let VAULT = {proof: false, picks: null, all: false};
const IMP = [
  "Send one message after a single read. No re-checking.",
  "Answer a question in class or a meeting before you’re fully sure.",
  "Hand in one piece of work without the final polish pass.",
  "Start a task with a messy first draft, on purpose.",
  "Ask a question you think might sound obvious.",
  "Share something you made at 80%.",
  "Do one practice rep and don’t redo it, whatever happens.",
  "Say “I’m not sure yet” out loud instead of bluffing.",
  "Make a decision in two minutes that you’d normally think over all day.",
  "Show someone your work before it feels ready.",
  "Leave one small thing imperfect and walk away from it.",
  "Write a note or a post and don’t edit it."
];
const mondayOf = k => { const [y, m, d] = k.split("-").map(Number); return addD(k, -((new Date(y, m - 1, d).getDay() + 6) % 7)); };
function impNow() {
  const p = me(), wk = mondayOf(today());
  if (!p.imp || p.imp.wk !== wk) { p.imp = {wk, i: Math.floor(dn(wk) / 7) % IMP.length, stage: "predict", f: 60, a: 10}; save(); }
  return p.imp;
}
function evById(id) { return me().events.find(e => e.id === id); }

function proofPanel() {
  const p = me(), R = p.receipts;
  if (R.length < 3) return `<div class="card volt"><p class="lbl">Your receipts so far</p><p class="quote">${R.length ? plural(R.length, "receipt") : "No receipts yet"}. Every one starts with a move.</p>
<p>Feeling like a fraud is a feeling, not a fact. Go make the next receipt.</p><a class="btn dark full" href="#launch">Launch now</a></div>`;
  if (!VAULT.picks) {
    const one = ks => { const pool = R.filter(r => ks.includes(r.k)).slice(0, 12); return pool.length ? pool[(Math.random() * pool.length) | 0] : null; };
    const picks = [one(["pressure", "practice", "rehearse"]), one(["win", "feedback", "debrief"]), one(["launch", "imperfect"])].filter(Boolean);
    for (const r of R) { if (picks.length >= 3) break; if (!picks.includes(r)) picks.push(r); }
    VAULT.picks = picks.map(r => r.id);
  }
  const picks = VAULT.picks.map(id => R.find(r => r.id === id)).filter(Boolean);
  const reps = count(REPS), launches = count("launch"), evs = p.events.filter(e => e.debrief).length;
  const facts = [plural(R.length, "receipt"), reps ? plural(reps, "practice rep") : "", launches ? plural(launches, "launch", "launches") : "", evs ? `${plural(evs, "event")} finished` : ""].filter(Boolean);
  return `<div class="card volt"><p class="lbl">Your receipts say otherwise</p><p class="quote">${esc(facts.join(". "))}. Nobody lucks into that.</p>
<ul class="plist">${picks.map(r => `<li>${esc(KINDS[r.k].label)}: ${esc(r.t)}</li>`).join("")}</ul>
<p style="font-size:14px">Feeling like a fraud is a feeling, not a fact.</p><a class="btn dark full" href="#launch">Now launch the next thing</a></div>`;
}
function impCard() {
  const p = me(), imp = impNow(), text = IMP[imp.i];
  let body;
  if (imp.stage === "predict") body = `<label class="f"><span class="row sp"><span>Before: how bad do you think it will go?</span><b id="imp-fv" class="mono-v">${imp.f}</b></span><input type="range" id="imp-f" min="0" max="100" step="5" value="${imp.f}" aria-label="How bad you think it will go, 0 to 100"></label>
<div class="btns"><button type="button" class="btn ghost sm" data-act="imp-swap">Give me another</button><button type="button" class="btn sm" data-act="imp-did">I did it</button></div>`;
  else if (imp.stage === "rate") body = `<label class="f"><span class="row sp"><span>After: how bad was it, really?</span><b id="imp-av" class="mono-v">${imp.a}</b></span><input type="range" id="imp-a" min="0" max="100" step="5" value="${imp.a}" aria-label="How bad it really was, 0 to 100"></label>
<button type="button" class="btn sm full" data-act="imp-save">Save · +${KINDS.imperfect.xp} XP</button>`;
  else {
    const log = p.impLog, n = log.length, avg = k => Math.round(log.reduce((s, x) => s + x[k], 0) / n);
    body = `<div class="cmp"><div class="r"><span>Feared</span><span class="track grey"><i style="width:${imp.f}%"></i></span><b>${imp.f}</b></div><div class="r"><span>What happened</span><span class="track"><i style="width:${Math.max(2, imp.a)}%"></i></span><b>${imp.a}</b></div></div>
<p class="note">${n > 1 ? `Across ${n} reps you feared ${avg("f")} on average; what happened averaged ${avg("a")}. ` : ""}A new rep arrives Monday.</p>`;
  }
  return `<section class="card" aria-label="Imperfection rep"><p class="lbl">Imperfection rep · this week</p><p style="font-size:16px;line-height:1.45">${esc(text)}</p>${body}</section>`;
}
function receiptList() {
  const R = me().receipts;
  if (!R.length) return `<p class="month">Receipts</p><div class="card"><p class="empty">No receipts yet. A Launch makes one. So does a practice rep, a win, or an imperfection rep.</p><a class="btn full" href="#launch">Launch now</a></div>`;
  const shown = VAULT.all ? R : R.slice(0, 40);
  let out = "", m = "";
  for (const r of shown) {
    const mk = r.d.slice(0, 7);
    if (mk !== m) { if (m) out += "</ul>"; m = mk; out += `<p class="month">${MON[Number(mk.slice(5)) - 1]} ${mk.slice(0, 4)}</p><ul class="rlist">`; }
    out += `<li class="rc"><span class="b"><span class="meta"><span>${short(r.d)} · ${esc(KINDS[r.k].label.toUpperCase())}</span><span class="v">+${r.xp} XP</span></span><span>${esc(r.t)}</span>${r.list && r.list.length ? `<ul>${r.list.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}</span>
<button type="button" class="icon" data-act="r-del" data-id="${r.id}" aria-label="Delete this receipt">${svg("x", 18)}</button></li>`;
  }
  out += "</ul>";
  if (R.length > shown.length) out += `<button type="button" class="btn ghost full" data-act="r-all">Show all ${R.length}</button>`;
  return out;
}

V.vault = () => {
  const p = me();
  return `<header class="top"><div><h1>Vault</h1><p class="sub">Receipts beat feelings.</p></div><button type="button" class="icon" data-act="win-new" aria-label="Add a win">${svg("plus", 20)}</button></header>
<div class="tiles three"><div class="tile"><span class="lbl">Receipts in ${MON[new Date().getMonth()]}</span><b>${monthCount()}</b></div><div class="tile"><span class="lbl">XP · Level ${levelOf(p.xp)}</span><b>${p.xp.toLocaleString("en-US")}</b></div><div class="tile"><span class="lbl">Days on · last 7</span><b>${activeDays()}<small>/7</small></b></div></div>
<button type="button" class="card hot proofbtn" data-act="proof" aria-expanded="${VAULT.proof}"><span>Feeling like a fraud? Show me my proof</span>${svg(VAULT.proof ? "x" : "next", 20)}</button>
${VAULT.proof ? proofPanel() : ""}
${impCard()}
<section aria-label="Receipts" class="steps">${receiptList()}</section>`;
};

ACT.proof = () => { VAULT.proof = !VAULT.proof; VAULT.picks = null; render(); };
ACT["r-all"] = () => { VAULT.all = true; render(); };
ACT["r-del"] = el => {
  const r = dropReceipt(el.dataset.id); if (!r) return;
  const e = r.ev && evById(r.ev);
  if (e && REPS.includes(r.k)) { e.done[r.k] = Math.max(0, (e.done[r.k] || 0) - 1); save(); }
  VAULT.picks = null; render();
  toast("Receipt deleted", () => { putBack(r); if (e && REPS.includes(r.k)) { e.done[r.k] = (e.done[r.k] || 0) + 1; save(); } render(); });
};
ACT["imp-swap"] = () => { const imp = impNow(); imp.i = (imp.i + 1) % IMP.length; save(); render(); };
ACT["imp-did"] = () => { impNow().stage = "rate"; save(); render(); };
ACT["imp-save"] = () => {
  const p = me(), imp = impNow(); imp.stage = "done";
  p.impLog.unshift({wk: imp.wk, f: imp.f, a: imp.a});
  addReceipt("imperfect", `${IMP[imp.i]} Feared ${imp.f}, actual ${imp.a}.`);
  render(); toast(`Done imperfectly. +${KINDS.imperfect.xp} XP`);
};
let winKind = "win";
ACT["win-new"] = () => {
  winKind = "win";
  openSheet(`<h2 id="sheet-h">Add a receipt</h2><div class="seg" role="group" aria-label="Kind"><button type="button" data-act="win-kind" data-k="win" aria-pressed="true">Something I did</button><button type="button" data-act="win-kind" data-k="feedback" aria-pressed="false">Something said</button></div>
<label class="f"><span id="win-l">What did you do? Small counts.</span><textarea id="win-t" maxlength="240" placeholder="e.g. Answered first in class without being sure" style="min-height:96px"></textarea></label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="win-save">Save · +5 XP</button></div>`, "#win-t");
};
ACT["win-kind"] = el => {
  winKind = el.dataset.k; $$('[data-act="win-kind"]').forEach(b => b.setAttribute("aria-pressed", String(b === el)));
  $("#win-l").textContent = winKind === "win" ? "What did you do? Small counts." : "What did someone say about your work?";
  $("#win-t").placeholder = winKind === "win" ? "e.g. Answered first in class without being sure" : "e.g. Coach: “Your preparation showed.”";
};
ACT["win-save"] = () => {
  const t = ($("#win-t").value || "").replace(/\s+/g, " ").trim(); if (!t) return toast("Write it down first");
  addReceipt(winKind, t); VAULT.picks = null; closeSheet(); render(); toast("Saved. +5 XP");
};
