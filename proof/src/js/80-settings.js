// ---------- Settings (people, voice, habits, backup) and the first-run welcome
V.setup = () => {
  const p = me(), s = p.set, vs = Voice.ok ? Voice.voices() : [];
  const people = D.order.map(id => {
    const q = D.P[id], on = id === D.active;
    return `<div class="cnt"><span class="icon avatar" aria-hidden="true">${esc(initial(q.name))}</span><div class="tx"><b>${esc(q.name)}${on ? ' <span class="pill">Using now</span>' : ""}</b><span class="note">Level ${levelOf(q.xp)} · ${plural(q.receipts.length, "receipt")}</span></div>
${on ? `<button type="button" class="btn ghost sm" data-act="person-rename">Rename</button>` : `<button type="button" class="btn ghost sm" data-act="switch" data-id="${id}">Switch</button>`}</div>`;
  }).join("");
  const q = v => Voice.quality(v) === 3 ? " (Premium)" : Voice.quality(v) === 2 ? " (Enhanced)" : "";
  return `<header class="row"><a class="icon" href="#today" aria-label="Back to Today">${svg("back", 20)}</a><h1>Settings</h1></header>
<section class="card"><p class="lbl">People on this device</p><div class="steps">${people}</div>
${D.order.length < MAX_PEOPLE ? `<button type="button" class="btn ghost full" data-act="person-new">Add a person</button>` : `<p class="note">Up to ${MAX_PEOPLE} people per device.</p>`}
${D.order.length > 1 ? `<button type="button" class="btn danger full" data-act="person-del">Remove ${esc(p.name)} from this device</button>` : ""}</section>
<section class="card"><p class="lbl">Voice for Light mode</p>${Voice.ok ? `<label class="f">Voice<select id="v-sel"><option value="">Best voice on this device</option>${vs.map(v => `<option value="${esc(v.voiceURI)}"${v.voiceURI === s.voice ? " selected" : ""}>${esc(v.name)}${q(v)}</option>`).join("")}</select></label>
<label class="f"><span class="row sp"><span>Speed</span><b id="v-rv" class="mono-v">${Number(s.rate).toFixed(2)}×</b></span><input type="range" id="v-rate" min="0.7" max="1.3" step="0.05" value="${s.rate}"></label>
<button type="button" class="btn ghost full" data-act="v-test">Test the voice</button>
<p class="note">For a more natural voice on iPhone or iPad: Settings › Accessibility › Spoken Content › Voices › English, then download an Enhanced or Premium voice.</p>` : `<p class="note">This browser has no speech voices. My voice mode still works.</p>`}</section>
<section class="card"><p class="lbl">Habits</p>
<label class="ck"><input type="checkbox" id="s-sayback"${s.sayBack ? " checked" : ""}> Pause after each rep so I can say it back</label>
<label class="ck"><input type="checkbox" id="s-cd"${s.cdVoice ? " checked" : ""}> Say “Stand up” and the two-minute call out loud in Launch</label>
<label class="f">Worry time: parked thoughts come back then<input type="time" id="s-worry" value="${esc(s.worry)}"></label>
<label class="f">Weekly review day<select id="s-review">${DAYS.map((d, i) => `<option value="${i}"${Number(s.review || 0) === i ? " selected" : ""}>${d}</option>`).join("")}</select></label>
<label class="f">Cue word when no event has its own<input type="text" id="s-cue" maxlength="24" value="${esc(s.cue || "")}" autocomplete="off"></label></section>
<section class="card"><p class="lbl">Coach view</p><p class="note">A PIN-locked, read-only summary of everyone on this device, for a parent or coach, with a summary you can send.</p>
<a class="btn ghost full" href="#coach">${svg("lock", 18)} Open coach view</a></section>
<section class="card"><p class="lbl">Back up</p><p class="note">Everything is saved on this device only. Back up now and then, and to move to a new device. Voice recordings stay on this device and aren’t in the backup.</p>
<div class="btns"><button type="button" class="btn" data-act="backup">Back up</button><label class="btn ghost" for="rst">Restore<input type="file" id="rst" accept="application/json,.json,text/plain" class="sr"></label></div>
${D.bk ? `<p class="note">Last backup: ${esc(nice(D.bk))}.</p>` : ""}</section>
<section class="card"><p class="lbl">About</p><p class="note">PROOF: move first, keep the receipts. It works offline once it’s on your Home Screen, and nothing leaves this device.</p></section>`;
};
ACT["v-test"] = () => { if (!Voice.play([`Hi ${me().name}. If you can hear me, the voice is working.`], k => { if (k === -3) toast("No sound came out. Check the volume and the silent switch, or pick another voice."); })) toast("This browser has no speech voice"); };

V.welcome = () => `<div class="center" style="align-items:stretch;text-align:left;gap:26px">
<div><p class="wordmark">PROOF<i>.</i></p><p class="tag">Move first. Keep the receipts.</p></div>
<ul class="welcome-list"><li><b>01</b><span>Stuck or overthinking? Launch: 5-4-3-2-1, stand up, two minutes.</span></li><li><b>02</b><span>Every start, rep and win becomes a receipt. Receipts beat feelings.</span></li><li><b>03</b><span>Lines you believe, on repeat, in the app’s voice or your own.</span></li><li><b>04</b><span>Practice toward your next big event, then run a game-day routine.</span></li></ul>
<label class="f">What should PROOF call you?<input type="text" id="w-name" maxlength="24" placeholder="First name" autocomplete="given-name" enterkeyhint="go"></label>
<button type="button" class="btn big" data-act="w-start">Start</button>
<p class="note">Up to ${MAX_PEOPLE} people can share a device, each with their own everything. Nothing leaves the device.</p>
<label class="btn ghost full" for="rst">Restore a backup<input type="file" id="rst" accept="application/json,.json,text/plain" class="sr"></label></div>`;
ACT["w-start"] = () => {
  const el = $("#w-name"), n = ((el && el.value) || "").trim();
  if (!n) { toast("Type your name first"); if (el) el.focus(); return; }
  addPerson(n); if (location.hash !== "#today") location.hash = "#today"; else render();
};
