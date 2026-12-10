// ---------- Router, events, backup and restore, offline copy
const TABS = [["today", "Today"], ["launch", "Launch"], ["affirm", "Affirm"], ["vault", "Vault"], ["ready", "Ready"]];
let lastRoute = null;
function route() { const r = (location.hash.replace(/^#\/?/, "") || "today").split("/")[0]; return V[r] && r !== "welcome" ? r : "today"; }
function render() {
  const p = me();
  if (!p) { document.body.className = "welcome"; $("#view").innerHTML = V.welcome(); $("#tabs").innerHTML = ""; return; }
  const r = route();
  if (lastRoute === "launch" && r !== "launch" && L.step === "done") resetLaunch();
  lastRoute = r;
  document.body.className = [r === "launch" && inFlow() ? "focus" : "", sheetOpen() ? "locked" : ""].join(" ").trim();
  $("#view").innerHTML = V[r]();
  $("#tabs").innerHTML = `<div class="in">${TABS.map(([k, t]) => `<a href="#${k}"${k === r ? ' aria-current="page"' : ""}>${svg(k)}${t}</a>`).join("")}</div>`;
  if (r === "launch" && L.step === "timer" && !L.ended) runTimer();
  if (r === "affirm" || r === "today") Clips.warm(p).then(added => { if (added && me() === p) render(); }).catch(() => {});
  if (r === "vault" || (r === "launch" && L.step === "done")) Photos.warm(p, VAULT.all ? p.receipts : p.receipts.slice(0, 40)).then(added => { if (added && me() === p) render(); }).catch(() => {});
}
Rep.sub(() => { if (["affirm", "today", "ready"].includes(route()) && me()) render(); });

// ---------- Backup and restore through the share sheet (from the math apps)
async function backup() {
  if (FRAMED) return toast("Back up from the app on your Home Screen. This preview can’t save files.");
  const k = today(), name = `proof-backup-${k}.json`, data = JSON.stringify(Object.assign({}, D, {bk: k}));
  const done = msg => { D.bk = k; save(); render(); toast(msg); };
  if (IOS && navigator.share && navigator.canShare) {
    for (const type of ["application/json", "text/plain"]) {
      const f = new File([data], name, {type});
      if (!navigator.canShare({files: [f]})) continue;
      try { await navigator.share({files: [f]}); done("Backed up"); } catch (e) {}
      return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], {type: "application/json"})); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  done("Backup saved");
}
let pendingRestore = null;
function restore(file) {
  const r = new FileReader();
  r.onload = () => {
    let j = null; try { j = JSON.parse(r.result); } catch (e) {}
    if (!j || j.v !== 1 || typeof j.P !== "object") return toast("That file isn’t a PROOF backup");
    const n = Object.keys(j.P).length;
    if (!me()) { applyRestore(j); return; }
    pendingRestore = j;
    openSheet(`<h2 id="sheet-h">Replace everything here?</h2><p>The backup has ${plural(n, "person", "people")}. Restoring replaces all people, lines, events and receipts on this device. Voice recordings already on this device stay.</p>
<div class="btns"><button type="button" class="btn ghost" data-act="close">Cancel</button><button type="button" class="btn" data-act="restore-go">Restore</button></div>`);
  };
  r.readAsText(file);
}
function applyRestore(j) { Rep.stop(); adopt(j); save(); AFF.sel = null; RD.ev = null; closeSheet(); toast("Restored"); if (location.hash !== "#today") location.hash = "#today"; else render(); }
ACT["restore-go"] = () => { if (pendingRestore) applyRestore(pendingRestore); pendingRestore = null; };
ACT.backup = () => backup();
ACT.close = () => closeSheet();

// ---------- Events
document.addEventListener("click", e => {
  const t = e.target.closest("[data-act]"); if (!t) return;
  const f = ACT[t.dataset.act]; if (f) f(t, e);
});
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && sheetOpen()) return closeSheet();
  if (e.key === "Enter" && e.target.id === "w-name") return ACT["w-start"]();
  if (e.key === "Enter" && e.target.tagName === "INPUT" && /^(l-task|l-park|l-bar)$/.test(e.target.id)) e.target.blur();
  if (e.key === "Enter" && e.target.id === "pin") return ACT["pin-open"]();
  if (e.key === "Enter" && e.target.id === "pin-new") return ACT["pin-set"]();
  if (e.key === "Enter" && e.target.id === "pk-t") { const b = $('[data-act="pack-add"]'); if (b) ACT["pack-add"](b); }
  if (e.key === "Enter" && e.target.id === "pk-new") return ACT["park-save"]();
});
document.addEventListener("input", e => {
  const el = e.target, id = el.id, p = me();
  if (id === "l-task") L.task = el.value; else if (id === "l-park") L.park = el.value; else if (id === "l-bar") L.bar = el.value;
  else if (id === "ln-b") { const b = Number(el.value); $("#ln-bv").textContent = b + "/10"; $("#ln-bridge").hidden = b >= 6; }
  else if (id === "imp-f" && p) { p.imp.f = Number(el.value); $("#imp-fv").textContent = el.value; }
  else if (id === "imp-a" && p) { p.imp.a = Number(el.value); $("#imp-av").textContent = el.value; }
  else if (id === "v-rate" && p) { p.set.rate = Number(el.value); $("#v-rv").textContent = Number(el.value).toFixed(2) + "×"; }
  else if (id === "wr-w") $("#wr-wv").textContent = el.value + "% you";
  else if (id === "win-w") $("#win-wv").textContent = el.value + "% you";
});
document.addEventListener("change", e => {
  const el = e.target, id = el.id, p = me();
  if (id === "rst") { if (el.files && el.files[0]) restore(el.files[0]); el.value = ""; return; }
  if (!p) return;
  if (id === "sayback" || id === "s-sayback") { p.set.sayBack = el.checked; if (Rep.run) Rep.run.sayBack = el.checked; return save(); }
  if (id === "s-cd") { p.set.cdVoice = el.checked; return save(); }
  if (id === "s-worry") { if (el.value) { p.set.worry = el.value; save(); } return; }
  if (id === "v-sel") { p.set.voice = el.value || null; if (el.value) Voice.retry(el.value); return save(); }
  if (id === "imp-f" || id === "imp-a" || id === "v-rate") return save();
  if (id === "l-photo" && el.files && el.files[0]) { const r = p.receipts.find(x => x.id === L.rid); if (r) addPhoto(r, el.files[0]); return; }
  if (id === "win-photo" && el.files && el.files[0]) { winPhoto = el.files[0]; const l = $("#win-pl"); if (l) l.textContent = "Photo ready"; return; }
  if (el.classList.contains("pk")) { const ev = evById(el.dataset.id), it = ev && packOf(ev)[Number(el.dataset.i)]; if (it) { it.ok = el.checked; save(); render(); } return; }
  if (id === "wk-best") { p.walk.best = el.checked; save(); return render(); }
  if (id === "wk-cue") { p.walk.cue = el.checked; save(); return render(); }
  if (id === "s-review") { p.set.review = Number(el.value); return save(); }
  if (id === "s-cue") { p.set.cue = el.value.trim().slice(0, 24); return save(); }
});
window.addEventListener("hashchange", () => { closeSheet(); render(); window.scrollTo(0, 0); });
render();
window.PROOF = {get D() { return D; }, get L() { return L; }, get AFF() { return AFF; }, Rep, Voice, Clips, Photos, Rec};

// ---------- Offline copy. A new version takes over between screens, never mid-countdown or mid-recording.
const canReload = () => !Rep.run && !inFlow() && !Rec.on && !sheetOpen() && !GR;
if (PWA && ON_WEB && "serviceWorker" in navigator) {
  const had = !!navigator.serviceWorker.controller;
  let pending = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!had) { toast("Saved for offline use"); return; }
    if (canReload()) location.reload(); else pending = true;
  });
  window.addEventListener("hashchange", () => { if (pending && canReload()) location.reload(); });
  navigator.serviceWorker.register("sw.js").then(reg => {
    let checked = Date.now();
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && Date.now() - checked > 36e5) { checked = Date.now(); reg.update().catch(() => {}); }
    });
  }).catch(() => {});
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
}
