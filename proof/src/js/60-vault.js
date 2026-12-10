// ---------- Vault: receipts (with photos), "show me my proof" and the imposter check, the weekly review,
// how much you credit your own work, and the imperfection rep of the week with its history
let VAULT = {proof: false, picks: null, all: false};
const V1_IMP = [                                   // v1's reps, so a rep started before the update keeps its words
  "Send one message after a single read. No re-checking.", "Answer a question in class or a meeting before you’re fully sure.",
  "Hand in one piece of work without the final polish pass.", "Start a task with a messy first draft, on purpose.",
  "Ask a question you think might sound obvious.", "Share something you made at 80%.", "Do one practice rep and don’t redo it, whatever happens.",
  "Say “I’m not sure yet” out loud instead of bluffing.", "Make a decision in two minutes that you’d normally think over all day.",
  "Show someone your work before it feels ready.", "Leave one small thing imperfect and walk away from it.", "Write a note or a post and don’t edit it."
];
const IMP_LIB = {
  school: ["Answer a question in class before you’re fully sure.", "Hand in one assignment without the final polish pass.", "Ask a question you think might sound obvious.",
    "Start an essay with a messy first paragraph, on purpose.", "Study for 25 minutes, then stop, even if it doesn’t feel finished.", "Share an answer with a classmate before checking it twice.",
    "Raise your hand once in a class where you usually stay quiet.", "Hand in a practice test without reviewing every answer twice.", "Say “I’m not sure yet” out loud instead of bluffing."],
  work: ["Send one message after a single read. No re-checking.", "Share a draft at 80% and ask for comments.", "Make a decision in two minutes that you’d normally think over all day.",
    "Speak up in a meeting before you’ve polished the point.", "Leave one slide or page plain instead of perfect.", "Ask for help on something you’d normally struggle with alone.",
    "Skip one extra check before you hit send.", "Give your honest first estimate without padding it.", "Show someone your work before it feels ready."],
  sport: ["Do one practice rep and don’t redo it, whatever happens.", "Play one round or set for fun without keeping score.", "Try the shot or move you avoid, in front of someone.",
    "End practice on a good-enough rep instead of a perfect one.", "Commit to your first choice on every rep for ten minutes.", "Play a practice game where mistakes cost nothing, and take risks.",
    "Ask a coach or teammate for one honest piece of feedback.", "Start a drill without checking your form in a mirror or on video.", "Film one rep and watch it once, without replaying it."],
  life: ["Write a note or a post and don’t edit it.", "Leave one small thing imperfect and walk away from it.", "Cook something new without checking the recipe halfway.",
    "Wear the outfit without changing it twice.", "Send a birthday message without rewriting it.", "Make a phone call you’ve been putting off, unscripted.",
    "Let someone else load the dishwasher their way.", "Take a photo and keep the first one.", "Say no to one thing without over-explaining."]
};
const IMP_GROUPS = [["all", "All"], ["school", "School"], ["work", "Work"], ["sport", "Sport"], ["life", "Everyday"]];
const impList = g => g === "all" || !IMP_LIB[g] ? Object.values(IMP_LIB).flat() : IMP_LIB[g];
const mondayOf = k => { const [y, m, d] = k.split("-").map(Number); return addD(k, -((new Date(y, m - 1, d).getDay() + 6) % 7)); };
function impNow() {
  const p = me(), wk = mondayOf(today());
  if (p.imp && p.imp.g === undefined && p.imp.wk === wk) { p.imp.custom = p.imp.custom || V1_IMP[p.imp.i % V1_IMP.length]; p.imp.g = "all"; }
  if (!p.imp || p.imp.wk !== wk) { const g = p.set.impGroup || "all"; p.imp = {wk, g, i: Math.floor(dn(wk) / 7) % impList(g).length, custom: null, stage: "predict", f: 60, a: 10}; save(); }
  return p.imp;
}
const impText = imp => imp.custom || impList(imp.g)[imp.i % impList(imp.g).length];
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
<p style="font-size:14px">Feeling like a fraud is a feeling, not a fact.</p>
<div class="btns"><button type="button" class="btn dark" data-act="imposter">90-second check</button><a class="btn dark" href="#launch">Launch next</a></div></div>`;
}
function impHistory(log) {
  const rows = log.slice(0, 6);
  if (!rows.length) return "";
  const n = log.length, avg = k => Math.round(log.reduce((s, x) => s + x[k], 0) / n);
  return `<div class="cmp">${rows.map(x => `<div class="r"><span>${short(x.wk)}</span><span class="pair"><span class="track grey"><i style="width:${x.f}%"></i></span><span class="track"><i style="width:${Math.max(2, x.a)}%"></i></span></span><b>${x.f}→${x.a}</b></div>`).join("")}</div>
<p class="note">Grey is what you feared, green is what happened.${n > 1 ? ` Across ${n} reps: feared ${avg("f")} on average, happened ${avg("a")}.` : ""}</p>`;
}
function impCard() {
  const p = me(), imp = impNow(), text = impText(imp);
  let body;
  if (imp.stage === "predict") body = `<div class="chips" role="group" aria-label="Kind of rep">${IMP_GROUPS.map(([k, t]) => `<button type="button" class="chip" data-act="imp-g" data-g="${k}" aria-pressed="${!imp.custom && imp.g === k}">${t}</button>`).join("")}</div>
<label class="f"><span class="row sp"><span>Before: how bad do you think it will go?</span><b id="imp-fv" class="mono-v">${imp.f}</b></span><input type="range" id="imp-f" min="0" max="100" step="5" value="${imp.f}" aria-label="How bad you think it will go, 0 to 100"></label>
<div class="btns"><button type="button" class="btn ghost sm" data-act="imp-swap">Another</button><button type="button" class="btn ghost sm" data-act="imp-own">Write my own</button></div>
<button type="button" class="btn sm full" data-act="imp-did">I did it</button>`;
  else if (imp.stage === "rate") body = `<label class="f"><span class="row sp"><span>After: how bad was it, really?</span><b id="imp-av" class="mono-v">${imp.a}</b></span><input type="range" id="imp-a" min="0" max="100" step="5" value="${imp.a}" aria-label="How bad it really was, 0 to 100"></label>
<button type="button" class="btn sm full" data-act="imp-save">Save · +${KINDS.imperfect.xp} XP</button>`;
  else body = `<p class="note">Done for this week. A new one arrives Monday.</p>`;
  return `<section class="card" aria-label="Imperfection rep"><p class="lbl">Imperfection rep · this week</p><p style="font-size:16px;line-height:1.45">${esc(text)}</p>${body}${impHistory(p.impLog)}</section>`;
}
function receiptList() {
  const p = me(), R = p.receipts;
  if (!R.length) return `<p class="month">Receipts</p><div class="card"><p class="empty">No receipts yet. A Launch makes one. So does a practice rep, a win, or an imperfection rep.</p><a class="btn full" href="#launch">Launch now</a></div>`;
  const shown = VAULT.all ? R : R.slice(0, 40);
  let out = "", m = "";
  for (const r of shown) {
    const mk = r.d.slice(0, 7), ph = r.ph && Photos.url(p.id, r.id);
    if (mk !== m) { if (m) out += "</ul>"; m = mk; out += `<p class="month">${MON[Number(mk.slice(5)) - 1]} ${mk.slice(0, 4)}</p><ul class="rlist">`; }
    out += `<li class="rc">${ph ? `<button type="button" class="thumb" data-act="photo" data-id="${r.id}" aria-label="See the photo"><img src="${ph}" alt=""></button>` : ""}<span class="b"><span class="meta"><span>${short(r.d)} · ${esc(KINDS[r.k].label.toUpperCase())}${r.shipped ? " · SHIPPED" : ""}</span><span class="v">+${r.xp} XP</span></span><span>${esc(r.t)}</span>${r.list && r.list.length ? `<ul>${r.list.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}</span>
<button type="button" class="icon" data-act="r-del" data-id="${r.id}" aria-label="Delete this receipt">${svg("x", 18)}</button></li>`;
  }
  out += "</ul>";
  if (R.length > shown.length) out += `<button type="button" class="btn ghost full" data-act="r-all">Show all ${R.length}</button>`;
  return out;
}

V.vault = () => {
  const p = me(), credit = creditPct();
  return `<header class="top"><div><h1>Vault</h1><p class="sub">Receipts beat feelings.</p></div><button type="button" class="icon" data-act="win-new" aria-label="Add a win">${svg("plus", 20)}</button></header>
<div class="tiles three"><div class="tile"><span class="lbl">Receipts in ${MON[new Date().getMonth()]}</span><b>${monthCount()}</b></div><div class="tile"><span class="lbl">XP · Level ${levelOf(p.xp)}</span><b>${p.xp.toLocaleString("en-US")}</b></div><div class="tile"><span class="lbl">Days on · last 7</span><b>${activeDays()}<small>/7</small></b></div></div>
${credit !== null ? `<p class="note">You credit your own work for ${credit}% of your wins (last 60 days).${credit < 50 ? " Imposter thinking hands the credit to luck. Look again at what you did." : ""}</p>` : ""}
${reviewDue() ? `<button type="button" class="card hot" data-act="review"><span class="lbl v">Weekly review · 3 minutes</span><span>Look back at the week, give yourself credit, pick one focus. +${KINDS.review.xp} XP</span></button>` : ""}
<button type="button" class="card hot proofbtn" data-act="proof" aria-expanded="${VAULT.proof}"><span>Feeling like a fraud? Show me my proof</span>${svg(VAULT.proof ? "x" : "next", 20)}</button>
${VAULT.proof ? proofPanel() : ""}
${impCard()}
<section aria-label="Receipts" class="steps">${receiptList()}</section>`;
};

ACT.proof = () => { VAULT.proof = !VAULT.proof; VAULT.picks = null; render(); };
ACT["r-all"] = () => { VAULT.all = true; render(); };
ACT["r-del"] = el => {
  const p = me(), r = dropReceipt(el.dataset.id); if (!r) return;
  const e = r.ev && evById(r.ev);
  if (e && REPS.includes(r.k)) { e.done[r.k] = Math.max(0, (e.done[r.k] || 0) - 1); save(); }
  VAULT.picks = null; render();
  let undone = false;
  toast("Receipt deleted", () => { undone = true; putBack(r); if (e && REPS.includes(r.k)) { e.done[r.k] = (e.done[r.k] || 0) + 1; save(); } render(); });
  if (r.ph) setTimeout(() => { if (!undone) Photos.del(p.id, r.id); }, 6000);
};
ACT.photo = el => {
  const url = Photos.url(me().id, el.dataset.id), r = me().receipts.find(x => x.id === el.dataset.id);
  if (url) openSheet(`<h2 id="sheet-h">${esc(r ? KINDS[r.k].label + " · " + short(r.d) : "Photo")}</h2><img class="proofimg" src="${url}" alt="${esc(r ? r.t : "Proof photo")}"><button type="button" class="btn ghost full" data-act="close">Close</button>`);
};
ACT["imp-g"] = el => { const p = me(), imp = impNow(); p.set.impGroup = el.dataset.g; imp.g = el.dataset.g; imp.custom = null; imp.i = Math.floor(dn(imp.wk) / 7) % impList(imp.g).length; save(); render(); };
ACT["imp-swap"] = () => { const imp = impNow(); imp.custom = null; imp.i = (imp.i + 1) % impList(imp.g).length; save(); render(); };
ACT["imp-own"] = () => openSheet(`<h2 id="sheet-h">Your own imperfection rep</h2><p class="note">Something small you’d normally redo, polish or avoid. Do it once, imperfectly, on purpose.</p>
<label class="f">This week I’ll…<input type="text" id="imp-t" maxlength="140" autocomplete="off" placeholder="e.g. post my drawing without fixing the hands"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="imp-own-save">Use it</button></div>`, "#imp-t");
ACT["imp-own-save"] = () => {
  const t = (($("#imp-t") || {}).value || "").replace(/\s+/g, " ").trim(); if (!t) return toast("Write it first");
  const imp = impNow(); imp.custom = t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? "" : "."); save(); closeSheet(); render();
};
ACT["imp-did"] = () => { impNow().stage = "rate"; save(); render(); };
ACT["imp-save"] = () => {
  const p = me(), imp = impNow(), text = impText(imp); imp.stage = "done";
  p.impLog.unshift({wk: imp.wk, f: imp.f, a: imp.a, t: text}); p.impLog = p.impLog.slice(0, 104);
  addReceipt("imperfect", `${text} Feared ${imp.f}, actual ${imp.a}.`);
  render(); toast(`Done imperfectly. +${KINDS.imperfect.xp} XP`);
};
let winKind = "win", winPhoto = null;
ACT["win-new"] = () => {
  winKind = "win"; winPhoto = null;
  openSheet(`<h2 id="sheet-h">Add a receipt</h2><div class="seg" role="group" aria-label="Kind"><button type="button" data-act="win-kind" data-k="win" aria-pressed="true">Something I did</button><button type="button" data-act="win-kind" data-k="feedback" aria-pressed="false">Something said</button></div>
<label class="f"><span id="win-l">What did you do? Small counts.</span><textarea id="win-t" maxlength="240" placeholder="e.g. Answered first in class without being sure" style="min-height:96px"></textarea></label>
<label class="f"><span class="row sp"><span>Luck ← → your work</span><b id="win-wv" class="mono-v">70% you</b></span><input type="range" id="win-w" min="0" max="100" step="5" value="70" aria-label="How much was your work, percent"></label>
<label class="btn ghost full" for="win-photo">${svg("camera", 20)} <span id="win-pl">Add a photo (optional)</span><input type="file" id="win-photo" accept="image/*" class="sr"></label>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="win-save">Save · +5 XP</button></div>`, "#win-t");
};
ACT["win-kind"] = el => {
  winKind = el.dataset.k; $$('[data-act="win-kind"]').forEach(b => b.setAttribute("aria-pressed", String(b === el)));
  $("#win-l").textContent = winKind === "win" ? "What did you do? Small counts." : "What did someone say about your work?";
  $("#win-t").placeholder = winKind === "win" ? "e.g. Answered first in class without being sure" : "e.g. Coach: “Your preparation showed.”";
};
ACT["win-save"] = async () => {
  const t = ($("#win-t").value || "").replace(/\s+/g, " ").trim(); if (!t) return toast("Write it down first");
  const w = Number($("#win-w").value), photo = winPhoto;
  addCredit(w);
  const r = addReceipt(winKind, t, {w}); VAULT.picks = null; closeSheet(); render(); toast("Saved. +5 XP");
  if (photo) await addPhoto(r, photo);
};
