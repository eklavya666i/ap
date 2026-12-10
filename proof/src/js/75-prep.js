// ---------- Event prep: today's prep by phase, guided rehearsal (imagery, PETTLEP), pack list, proof replay,
// the pre-performance routine and cue word, "I'm excited", and Add to Calendar (.ics)
const PRESSURE_IDEAS = {
  competition: "Play a practice round for score, with a small consequence for a bad hole, set or game.",
  test: "Do one timed section with no notes and your phone in another room.",
  interview: "Answer three likely questions out loud to someone, timed, no notes.",
  presentation: "Run it standing, out loud, with someone watching.",
  performance: "Do a full run-through in your outfit, without stopping.",
  other: "Do a full run-through under the real time limit, with someone watching."
};
const PACK_SUGGEST = {
  competition: ["Gear and spares", "Water", "Snacks", "Layers for the weather", "Directions and start time"],
  test: ["ID or admission ticket", "Pencils and an eraser", "Approved calculator", "Water", "A watch"],
  interview: ["Copies of your resume", "Questions to ask them", "Directions and parking", "Water", "Phone charged, on silent"],
  presentation: ["Slides on two devices", "Clicker and charger", "Notes", "Water", "Adapter for the screen"],
  performance: ["Outfit", "Instrument or script", "Music or notes", "Water", "Warm-up plan"],
  other: ["Water", "Snacks", "Directions", "Phone charged"]
};
const TOOL_WORD = {competition: "your gear", test: "your pencil", interview: "your folder", presentation: "the clicker", performance: "your instrument or script", other: "what you’ll hold"};
const packOf = e => (e.pack = e.pack || []);
const packCount = e => { const pk = packOf(e); return pk.length ? ` ${pk.filter(x => x.ok).length}/${pk.length}` : ""; };

function prepCard(e) {
  const ph = phaseOf(daysTo(e)), its = (e.ifthen || []).length, pk = packOf(e);
  const row = (title, sub, act, label) => `<div class="prep"><span class="tx"><b>${title}</b><span>${sub}</span></span>${act ? `<button type="button" class="btn sm" data-act="${act}" data-id="${e.id}">${label}</button>` : ""}</div>`;
  let rows = "";
  if (ph.k === "build") rows = row("One pressure rep", esc(PRESSURE_IDEAS[e.type] || PRESSURE_IDEAS.other) + " Log it below.", "", "");
  else if (ph.k === "sharpen") rows = row("Guided rehearsal", "Two minutes, eyes closed, voice-guided. Counts as a rehearsal rep.", "rehearse-go", "Start")
    + row("Read your if–then plans", its ? `${plural(its, "plan")} below. Read each one out loud.` : "None yet. Add one below.", "", "")
    + row("Lighter practice", "Fewer, better reps now. You’re sharpening, not building.", "", "");
  else if (ph.k === "night") rows = row("Proof replay", "Look back at what you’ve done to get here.", "replay", "Open")
    + row("Pack list", pk.length ? `${pk.filter(x => x.ok).length} of ${pk.length} packed.` : "Nothing on it yet.", "pack", "Open")
    + row("Worry dump", "Ten minutes tonight, or in the morning. Nothing is kept.", "dump-go", "Start")
    + row("Guided rehearsal", "One last calm run-through.", "rehearse-go", "Start");
  else return "";
  return `<section class="card" aria-label="Today’s prep"><p class="lbl v">Today’s prep · ${esc(ph.label)}</p><div class="steps">${rows}</div></section>`;
}
ACT["dump-go"] = el => { const e = evById(el.dataset.id); if (e) dumpSheet(e); };

// ---------- Guided rehearsal: the day rehearsed in the mind's eye, read aloud with pauses (PETTLEP imagery)
let GR = null;
function grScript(e) {
  const cue = (e && e.cue) || me().set.cue || "Smooth", tool = TOOL_WORD[(e && e.type) || "other"];
  return [
    ["Get comfortable. Close your eyes. Breathe in slowly, and let it go.", 6],
    [`It’s ${e ? "the day of " + e.name : "the big day"}. See the place: the light, the space, the people around you.`, 8],
    [`Feel what you’re wearing, your feet on the ground, ${tool} in your hands.`, 8],
    ["Hear the sounds around you. Your heart is beating faster. That’s energy. You’re excited.", 8],
    ["Run your routine, step by step, at real speed.", 12],
    ["Now begin. See yourself start calmly and well.", 10],
    [`Something goes wrong. Notice it. Run your reset. Say your cue word: ${cue}. Back to the next one.`, 10],
    ["See yourself finishing, steady. Notice how it feels to have done it.", 8],
    ["Open your eyes. You’ve rehearsed it. It’s familiar now.", 1]
  ];
}
function grDraw() {
  const s = GR.script, i = Math.min(GR.i, s.length - 1);
  openSheet(`<h2 id="sheet-h">Guided rehearsal</h2><p class="note">Step ${i + 1} of ${s.length}${Voice.ok ? " · read aloud" : ""}</p>
<div class="track" aria-hidden="true"><i style="width:${Math.round(100 * i / (s.length - 1))}%"></i></div>
<p class="bigline" aria-live="polite">${esc(s[i][0])}</p>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Stop</button><button type="button" class="btn" data-act="gr-next">${i < s.length - 1 ? "Next" : "Finish"}</button></div>`, null, () => { if (GR) { clearTimeout(GR.t); GR.tok++; Voice.stop(); GR = null; } });
}
function grStep() {
  if (!GR) return;
  const my = GR.tok, [text, pause] = GR.script[GR.i], wait = () => { if (!GR || my !== GR.tok) return; GR.t = setTimeout(() => grAdvance(my), FAST ? 30 : pause * 1000); };
  grDraw();
  if (!Voice.ok || !Voice.play([text], k => { if (k === -3 || k === -2) wait(); }, wait)) GR.t = setTimeout(() => grAdvance(my), FAST ? 40 : Math.max(3000, text.length * 70) + pause * 1000);
}
function grAdvance(my) {
  if (!GR || my !== GR.tok) return;
  GR.i++;
  if (GR.i >= GR.script.length) return grFinish();
  GR.tok++; grStep();
}
function grFinish() {
  const e = GR && GR.e && evById(GR.e);
  GR.tok++; Voice.stop(); GR = null; closeSheet();
  if (e) { e.done.rehearse = (e.done.rehearse || 0) + 1; addReceipt("rehearse", `Guided rehearsal for ${e.name}`, {ev: e.id}); }
  else addReceipt("rehearse", "Guided rehearsal");
  render(); toast(`Rehearsed · +${KINDS.rehearse.xp} XP`);
}
ACT["rehearse-go"] = el => { const e = el && el.dataset.id ? evById(el.dataset.id) : nextEvent(); Rep.stop(); GR = {i: 0, tok: 1, t: 0, e: e ? e.id : null, script: grScript(e)}; grStep(); };
ACT["gr-next"] = () => { if (!GR) return; clearTimeout(GR.t); Voice.stop(); GR.i++; if (GR.i >= GR.script.length) return grFinish(); GR.tok++; grStep(); };

// ---------- Pack list
function packSheet(e) {
  const pk = packOf(e);
  openSheet(`<h2 id="sheet-h">Pack list · ${esc(e.name)}</h2>
${pk.length ? `<div class="steps">${pk.map((x, i) => `<div class="cnt"><label class="ck grow"><input type="checkbox" class="pk" data-id="${e.id}" data-i="${i}"${x.ok ? " checked" : ""}> ${esc(x.t)}</label><button type="button" class="icon" data-act="pack-x" data-id="${e.id}" data-i="${i}" aria-label="Remove ${esc(x.t)}">${svg("x", 18)}</button></div>`).join("")}</div>`
    : `<p class="empty">Nothing on the list yet.</p><button type="button" class="btn ghost full" data-act="pack-suggest" data-id="${e.id}">Start with suggestions for ${esc((TYPES[e.type] || "this event").toLowerCase())}</button>`}
<div class="row"><input type="text" id="pk-t" maxlength="60" placeholder="Add an item" autocomplete="off" aria-label="New item"><button type="button" class="btn sm" data-act="pack-add" data-id="${e.id}">Add</button></div>
<button type="button" class="btn ghost full" data-act="close">Done</button>`);
}
ACT.pack = el => { const e = evById(el.dataset.id); if (e) packSheet(e); };
ACT["pack-suggest"] = el => { const e = evById(el.dataset.id); packOf(e).push(...(PACK_SUGGEST[e.type] || PACK_SUGGEST.other).map(t => ({t, ok: false}))); save(); packSheet(e); render(); };
ACT["pack-add"] = el => { const e = evById(el.dataset.id), t = (($("#pk-t") || {}).value || "").trim(); if (!t) return; packOf(e).push({t: t.slice(0, 60), ok: false}); save(); packSheet(e); render(); setTimeout(() => { const i = $("#pk-t"); if (i) i.focus(); }, 60); };
ACT["pack-x"] = el => { const e = evById(el.dataset.id); packOf(e).splice(Number(el.dataset.i), 1); save(); packSheet(e); render(); };

// ---------- Proof replay: the night before, what you've done to get here
ACT.replay = el => {
  const e = evById(el.dataset.id), R = me().receipts, mine = R.filter(r => r.ev === e.id), by = k => mine.filter(r => r.k === k).length;
  openSheet(`<h2 id="sheet-h">Proof replay</h2><p class="quote">For ${esc(e.name)}: ${plural(by("practice"), "practice rep")}, ${plural(by("pressure"), "pressure rep")}, ${plural(by("rehearse"), "rehearsal")}.</p>
<p>And ${plural(R.length, "receipt")} in total. You didn’t get here by luck.</p>
${R.length ? `<ul class="plist dark">${R.filter(r => ["pressure", "win", "feedback", "debrief", "launch"].includes(r.k)).slice(0, 5).map(r => `<li>${esc(KINDS[r.k].label)}: ${esc(r.t)}</li>`).join("")}</ul>` : ""}
<button type="button" class="btn full" data-act="walkup">${svg("play", 18)} Play my walk-up track</button><button type="button" class="btn ghost full" data-act="close">Done</button>`);
};

// ---------- Routine and cue word: the same steps every time, then the cue word
let RR = null;
function routineDraw() {
  const steps = me().routine, cue = (RR.e && evById(RR.e) && evById(RR.e).cue) || me().set.cue || "Smooth";
  if (RR.i < steps.length) openSheet(`<h2 id="sheet-h">Your routine</h2><p class="note">Step ${RR.i + 1} of ${steps.length}</p><p class="bigline">${esc(steps[RR.i])}</p>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Stop</button><button type="button" class="btn" data-act="rr-next">Next</button></div>`, null, () => { RR = null; });
  else openSheet(`<h2 id="sheet-h">Cue word</h2><p class="cue">${esc(cue)}</p><p class="note" style="text-align:center">Say it. Then go.</p><button type="button" class="btn big" data-act="rr-done">Go</button>`, null, () => { RR = null; });
}
function routineRun(e) { RR = {i: 0, e: e ? e.id : null}; routineDraw(); }
ACT["rr-next"] = () => { if (!RR) return; RR.i++; if (RR.i === me().routine.length) { const e = RR.e && evById(RR.e), cue = (e && e.cue) || me().set.cue; if (cue && me().set.cdVoice) Voice.play([cue + "."]); } routineDraw(); };
ACT["rr-done"] = () => { const e = RR && RR.e && evById(RR.e); if (e && daysTo(e) === 0) { e.day.routine = true; } markDay(); save(); closeSheet(); render(); toast("Go."); };
ACT["rt-edit"] = () => {
  const steps = me().routine;
  openSheet(`<h2 id="sheet-h">Edit routine</h2><p class="note">The same few steps before every start, in practice and on the day. Up to six.</p>
${[0, 1, 2, 3, 4, 5].map(i => `<label class="f">Step ${i + 1}<input type="text" id="rt-${i}" maxlength="80" value="${esc(steps[i] || "")}" autocomplete="off"></label>`).join("")}
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="rt-save">Save</button></div>`, "#rt-0");
};
ACT["rt-save"] = () => {
  const steps = [0, 1, 2, 3, 4, 5].map(i => (($("#rt-" + i) || {}).value || "").trim()).filter(Boolean);
  if (!steps.length) return toast("Keep at least one step");
  me().routine = steps; save(); closeSheet(); render(); toast("Routine saved");
};

// ---------- "I'm excited": nerves named as energy (Brooks, 2014)
function excitedSheet(e) {
  openSheet(`<h2 id="sheet-h">Say “I’m excited”</h2><p>Your heart’s racing. That’s your body getting ready. It feels the same as excitement, so call it that.</p>
<p class="cue" style="font-size:40px">“I’m excited.”</p><p class="note" style="text-align:center">Say it out loud. Not “calm down”. Excited.</p>
<div class="btns"><button type="button" class="btn ghost" data-act="ex-hear">${svg("play", 18)} Hear it</button><button type="button" class="btn" data-act="ex-done" data-id="${e.id}">I said it</button></div>`);
}
ACT["ex-hear"] = () => { if (!Voice.play(["I’m excited."])) toast("No speech voice on this device"); };
ACT["ex-done"] = el => { const e = evById(el.dataset.id); if (e) { e.day.excited = true; save(); } closeSheet(); render(); };

// ---------- Add to Calendar: the event, a daily practice reminder until it, and worry time, as one .ics file
const icsEsc = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsDay = k => k.replace(/-/g, "");
const icsAt = (k, hm) => `${icsDay(k)}T${hm.replace(":", "")}00`;
function icsFold(line) { const out = []; let s = line; while (s.length > 72) { out.push(s.slice(0, 72)); s = " " + s.slice(72); } out.push(s); return out.join("\r\n"); }
function buildIcs(e, o) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PROOF//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  const ev = (id, props) => L.push("BEGIN:VEVENT", `UID:${id}@proof`, `DTSTAMP:${stamp}`, ...props, "END:VEVENT");
  if (o.event) ev(`${e.id}-event`, [...(e.time ? [`DTSTART:${icsAt(e.date, e.time)}`, "DURATION:PT2H"] : [`DTSTART;VALUE=DATE:${icsDay(e.date)}`, `DTEND;VALUE=DATE:${icsDay(addD(e.date, 1))}`]),
    `SUMMARY:${icsEsc(e.name)}`, `DESCRIPTION:${icsEsc("Game day. Open PROOF for your routine and walk-up track.")}`,
    "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc("Tomorrow: " + e.name)}`, "END:VALARM"]);
  if (o.practice && daysTo(e) > 0) ev(`${e.id}-practice`, [`DTSTART:${icsAt(today(), o.ptime)}`, "DURATION:PT30M", `RRULE:FREQ=DAILY;UNTIL=${icsDay(addD(e.date, -1))}T235959`,
    `SUMMARY:${icsEsc("PROOF practice · " + e.name)}`, `DESCRIPTION:${icsEsc("Do a rep, then log it in PROOF.")}`, "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:Practice", "END:VALARM"]);
  if (o.worry) ev(`${me().id}-worry`, [`DTSTART:${icsAt(today(), me().set.worry)}`, "DURATION:PT15M", "RRULE:FREQ=DAILY", "SUMMARY:PROOF worry time",
    `DESCRIPTION:${icsEsc("Look at your parked thoughts, then let them go or act on them.")}`]);
  L.push("END:VCALENDAR");
  return L.map(icsFold).join("\r\n") + "\r\n";
}
function calSheet(e) {
  openSheet(`<h2 id="sheet-h">Add to Calendar</h2><p class="note">One file with the events you pick. Your calendar app adds them.</p>
<label class="ck"><input type="checkbox" id="cal-ev" checked> ${esc(e.name)}, ${esc(nice(e.date))}${e.time ? " " + clock(e.time) : ""}, with a reminder the day before</label>
${daysTo(e) > 0 ? `<label class="ck"><input type="checkbox" id="cal-pr" checked> A daily practice reminder until then</label><label class="f">Practice time<input type="time" id="cal-pt" value="17:00"></label>` : ""}
<label class="ck"><input type="checkbox" id="cal-wo"> Daily worry time at ${clock(me().set.worry)}</label>
<button type="button" class="btn full" data-act="cal-open" data-id="${e.id}">${svg("cal", 18)} Add to Calendar</button>
<button type="button" class="btn ghost full" data-act="cal-share" data-id="${e.id}">Share the file instead</button>
<p class="note">If your phone saves the file instead of opening Calendar, open it from Files and tap Add All.</p>`);
}
function calText(el) {
  const e = evById(el.dataset.id), o = {event: $("#cal-ev").checked, practice: !!($("#cal-pr") && $("#cal-pr").checked), ptime: ($("#cal-pt") && $("#cal-pt").value) || "17:00", worry: $("#cal-wo").checked};
  if (!o.event && !o.practice && !o.worry) { toast("Pick at least one"); return null; }
  return {e, text: buildIcs(e, o), name: `proof-${e.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "event"}.ics`};
}
ACT.cal = el => { const e = evById(el.dataset.id); if (e) calSheet(e); };
ACT["cal-open"] = el => {
  if (FRAMED) return toast("Add to Calendar works in the app on your Home Screen.");
  const c = calText(el); if (!c) return;
  const url = URL.createObjectURL(new Blob([c.text], {type: "text/calendar"})), a = document.createElement("a");
  a.href = url; if (IOS) a.target = "_blank"; else a.download = c.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
};
ACT["cal-share"] = async el => {
  if (FRAMED) return toast("Sharing works in the app on your Home Screen.");
  const c = calText(el); if (!c) return;
  const f = new File([c.text], c.name, {type: "text/calendar"});
  if (navigator.share && navigator.canShare && navigator.canShare({files: [f]})) { try { await navigator.share({files: [f]}); } catch (e) {} return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = c.name; document.body.appendChild(a); a.click(); a.remove();
};
