// ---------- Coach view: a PIN-locked, read-only summary of everyone on this device, plus a summary to send.
// The PIN is a light lock (like the math apps' parent page), not encryption.
let coachOpen = false;
const pinHash = s => { let h = 2166136261; for (const c of "proof|" + s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
function stats(q) {
  const t = today(), wk = addD(t, -6), mo = t.slice(0, 7), R = q.receipts, W = R.filter(r => r.d >= wk);
  const by = (list, ks) => list.filter(r => ks.includes(r.k)).length;
  const days = [...Array(7)].map((_, i) => !!q.days[addD(t, i - 6)]);
  const up = q.events.filter(e => dn(e.date) >= dn(t) && !e.debrief).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")))[0] || null;
  const last = q.events.filter(e => e.debrief).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
  const log = q.impLog, avg = k => log.length ? Math.round(log.reduce((s, x) => s + x[k], 0) / log.length) : null;
  return {week: W.length, month: R.filter(r => r.d.slice(0, 7) === mo).length, launches: by(W, ["launch"]), reps: by(W, REPS), wins: by(W, ["win", "feedback"]),
    checks: by(W, ["check"]), days, on: days.filter(Boolean).length, up, last, feared: avg("f"), happened: avg("a"), imps: log.length, credit: creditPct(q),
    focus: q.focus && dn(t) - dn(q.focus.d) < 7 ? q.focus.t : ""};
}
function summaryText() {
  const lines = [`PROOF summary · ${nice(today())}`];
  for (const id of D.order) {
    const q = D.P[id], s = stats(q);
    lines.push("", `${q.name} · level ${levelOf(q.xp)}, ${q.xp.toLocaleString("en-US")} XP`,
      `Last 7 days: ${s.on} of 7 days on · ${plural(s.week, "receipt")} (${plural(s.launches, "launch", "launches")}, ${plural(s.reps, "practice rep")}, ${plural(s.wins, "win")})`);
    if (s.up) lines.push(`Next: ${s.up.name}, ${nice(s.up.date)} (${dn(s.up.date) - dn(today()) === 0 ? "today" : "in " + plural(dn(s.up.date) - dn(today()), "day")}) · practice ${s.up.done.practice || 0}/${s.up.goals.practice} · pressure ${s.up.done.pressure || 0}/${s.up.goals.pressure} · rehearsal ${s.up.done.rehearse || 0}/${s.up.goals.rehearse}`);
    if (s.last) lines.push(`Last debrief, ${s.last.name}: ${s.last.debrief.wins.join("; ")}${s.last.debrief.lesson ? `. Next to practice: ${s.last.debrief.lesson}` : ""}`);
    if (s.imps) lines.push(`Imperfection reps: ${s.imps}, feared ${s.feared} on average, what happened ${s.happened}`);
    if (s.credit !== null) lines.push(`Credits own work for ${s.credit}% of wins`);
    if (s.focus) lines.push(`This week’s focus: ${s.focus}`);
  }
  return lines.join("\n");
}
V.coach = () => {
  const head = `<header class="row"><a class="icon" href="#setup" aria-label="Back to Settings">${svg("back", 20)}</a><h1>Coach view</h1></header>`;
  if (!D.pin) return head + `<section class="card"><p>Choose a 4-digit PIN. The coach view shows a read-only summary of everyone on this device.</p>
<label class="f">New PIN<input type="password" id="pin-new" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>
<button type="button" class="btn full" data-act="pin-set">Save PIN</button><p class="note">A light lock so the summary isn’t the first thing anyone sees. It doesn’t encrypt anything.</p></section>`;
  if (!coachOpen) return head + `<section class="card"><label class="f">PIN<input type="password" id="pin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>
<button type="button" class="btn full" data-act="pin-open">Open</button></section>`;
  const cards = D.order.map(id => {
    const q = D.P[id], s = stats(q);
    return `<section class="card"><div class="row sp"><h2>${esc(q.name)}</h2><span class="pill dim">Level ${levelOf(q.xp)}</span></div>
<div class="nmt"><span class="dots" aria-hidden="true">${s.days.map((on, i) => `<i class="${on ? "on" : ""}${i === 6 ? " t" : ""}"></i>`).join("")}</span><span>${s.on} of the last 7 days</span></div>
<div class="tiles three"><div class="tile"><span class="lbl">Receipts this week</span><b>${s.week}</b></div><div class="tile"><span class="lbl">Launches</span><b>${s.launches}</b></div><div class="tile"><span class="lbl">Practice reps</span><b>${s.reps}</b></div></div>
${s.up ? `<p><b>Next:</b> ${esc(s.up.name)}, ${esc(nice(s.up.date))}</p><span class="bars">${bar("Practice", s.up.done.practice || 0, s.up.goals.practice)}${bar("Pressure", s.up.done.pressure || 0, s.up.goals.pressure)}${bar("Rehearsal", s.up.done.rehearse || 0, s.up.goals.rehearse)}</span>` : `<p class="note">No event coming up.</p>`}
${s.last ? `<p><b>Last debrief, ${esc(s.last.name)}:</b> ${esc(s.last.debrief.wins.join("; "))}${s.last.debrief.lesson ? `. <b>Next:</b> ${esc(s.last.debrief.lesson)}` : ""}</p>` : ""}
${s.imps ? `<p class="note">Imperfection reps: ${s.imps}. Feared ${s.feared} on average; what happened averaged ${s.happened}.</p>` : ""}
${s.credit !== null ? `<p class="note">Credits their own work for ${s.credit}% of wins.</p>` : ""}
${s.focus ? `<p class="note">This week’s focus: ${esc(s.focus)}</p>` : ""}</section>`;
  }).join("");
  return head + `<p class="note">Read-only. Nothing here can be changed.</p>${cards}
<button type="button" class="btn full" data-act="coach-share">Send a summary</button>
<div class="btns"><button type="button" class="btn ghost" data-act="pin-lock">${svg("lock", 18)} Lock</button><button type="button" class="btn ghost" data-act="pin-change">Change PIN</button></div>`;
};
ACT["pin-set"] = () => { const v = (($("#pin-new") || {}).value || "").trim(); if (!/^\d{4}$/.test(v)) return toast("Use 4 digits"); D.pin = pinHash(v); save(); coachOpen = true; render(); };
ACT["pin-open"] = () => { const v = (($("#pin") || {}).value || "").trim(); if (pinHash(v) === D.pin) { coachOpen = true; render(); } else { toast("Wrong PIN"); const i = $("#pin"); if (i) { i.value = ""; i.focus(); } } };
ACT["pin-lock"] = () => { coachOpen = false; render(); };
ACT["pin-change"] = () => { D.pin = null; save(); render(); };
ACT["coach-share"] = async () => {
  const text = summaryText();
  if (!FRAMED && navigator.share) { try { await navigator.share({title: "PROOF summary", text}); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(text); toast("Summary copied. Paste it into a message."); }
  catch (e) { openSheet(`<h2 id="sheet-h">Summary</h2><p class="note">Select it and copy.</p><textarea readonly style="min-height:240px">${esc(text)}</textarea><button type="button" class="btn ghost full" data-act="close">Close</button>`); }
};
window.addEventListener("hashchange", () => { if (!/coach/.test(location.hash)) coachOpen = false; });
