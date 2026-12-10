// ---------- Core: helpers, saved data and profiles, days, XP and receipts, toast and sheet
const OFFLINE = /*__OFFLINE__*/false, PWA = /*__PWA__*/false;
const ON_WEB = /^https?:$/.test(location.protocol);
const STANDALONE = !!((window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true);
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const FAST = !!window.__proofFast;                 // the checks set this: short timers
const FRAMED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();   // Claude's preview: no files, share sheet or microphone
const LS = "proof.v1";
const MAX_PEOPLE = 4;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const pad = n => String(n).padStart(2, "0");
const dk = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dn = k => { const [y, m, d] = k.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const fromN = n => { const d = new Date(n * 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const addD = (k, n) => fromN(dn(k) + n);
const today = () => dk();
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const short = k => { const [, m, d] = k.split("-").map(Number); return `${MON[m - 1]} ${d}`; };
const nice = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-US", {weekday: "short", month: "short", day: "numeric"}); };
const clock = hm => { if (!hm) return ""; const [h, m] = hm.split(":").map(Number); return `${(h % 12) || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`; };
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + "s")}`;
const initial = name => (String(name || "?").trim()[0] || "?").toUpperCase();
const ACT = {};             // button actions by data-act name; each screen adds its own
const V = {};               // screens by route name

// ---------- Icons: stroke icons drawn inline
const IC = {
  today: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  launch: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  affirm: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  vault: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  ready: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M4.2 6l2.6 1.5M17.2 16.5l2.6 1.5M4.2 18l2.6-1.5M17.2 7.5 19.8 6"/>',
  check: '<path d="M5 12.5 10 17l9-10"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
};
const FILLED = {
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>'
};
const svg = (k, size = 24) => FILLED[k]
  ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${FILLED[k]}</svg>`
  : `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const starIcon = on => `<svg width="20" height="20" viewBox="0 0 24 24" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">${IC.star}</svg>`;

// ---------- What a receipt can be, and what it earns
const KINDS = {
  launch: {label: "Launch", xp: 10}, practice: {label: "Practice rep", xp: 5}, pressure: {label: "Pressure rep", xp: 5},
  rehearse: {label: "Rehearsal", xp: 5}, win: {label: "Win", xp: 5}, feedback: {label: "Feedback", xp: 5},
  imperfect: {label: "Imperfection rep", xp: 15}, debrief: {label: "Debrief", xp: 20},
  check: {label: "Imposter check", xp: 5}, review: {label: "Weekly review", xp: 10}
};
const SHIP_XP = 5;                                  // a time box shipped at the good-enough bar earns a bonus
const AFF_XP = 3, AFF_MAX = 3;                     // a played line earns 3 XP, up to 3 times a day
const LEVEL_XP = 300;
const levelOf = xp => Math.floor(xp / LEVEL_XP) + 1;

// Starter lines. {name} and the numbers fill in by themselves when the line is shown or read.
const STARTER = [
  ["{name}, you don’t need to feel ready. You need to start.", 7, true],
  ["Mistakes are information, not a verdict.", 6, false],
  ["You’ve prepared for this. Trust the work.", 6, true],
  ["I’m getting better at this every week.", 7, false]
];
function newProfile(name) {
  return {
    id: uid(), name: String(name || "Me").trim().slice(0, 24) || "Me", created: today(), xp: 0, days: {}, receipts: [], aff: {d: "", n: 0},
    lines: STARTER.map(([t, b, star]) => ({id: uid(), t, b, star, clip: 0})),
    events: [], parked: [], imp: null, impLog: [], tip: {},
    reviews: [], focus: null, credit: [], best: 0, walk: {order: [], best: true, cue: true},
    routine: ["Two slow breaths, longer out than in", "Picture the first minute going well", "Say your cue word, then go"],
    set: {mode: "light", reps: 5, sayBack: false, rate: 1, voice: null, worry: "18:30", cdVoice: true, review: 0, cue: "Smooth", impGroup: "all"}
  };
}
function fixProfile(p) {
  const b = newProfile(p.name);
  for (const k of Object.keys(b)) if (p[k] === undefined || (p[k] === null && k !== "imp" && k !== "focus")) p[k] = b[k];
  p.set = Object.assign(b.set, p.set || {});
  return p;
}

// ---------- Saved data (key proof.v1): every person on this device, each with their own everything
const fresh = () => ({v: 1, upd: 0, active: null, order: [], P: {}, vskip: [], bk: null, pin: null});
let D = fresh();
function adopt(j) {
  if (!j || j.v !== 1 || typeof j.P !== "object") return false;
  D = Object.assign(fresh(), j);
  for (const id of Object.keys(D.P)) fixProfile(D.P[id]);
  D.order = (D.order || []).filter(id => D.P[id]);
  for (const id of Object.keys(D.P)) if (!D.order.includes(id)) D.order.push(id);
  if (!D.P[D.active]) D.active = D.order[0] || null;
  return true;
}
try { adopt(JSON.parse(localStorage.getItem(LS) || "null")); } catch (e) {}
let saveWarned = false;
function save() {
  D.upd = Date.now();
  try { localStorage.setItem(LS, JSON.stringify(D)); }
  catch (e) { if (!saveWarned) { saveWarned = true; toast("This device wouldn’t save. Back up from Settings."); } }
}
const me = () => D.P[D.active] || null;
function addPerson(name) {
  const p = newProfile(name); D.P[p.id] = p; D.order.push(p.id); D.active = p.id; save(); return p;
}

// ---------- Days: a day counts when something gets done. Never miss twice.
function markDay(k = today()) { const p = me(); p.days[k] = (p.days[k] || 0) + 1; }
const isOn = k => !!(me().days[k]);
function last7() { const t = today(); return [...Array(7)].map((_, i) => { const k = addD(t, i - 6); return {k, on: isOn(k), today: i === 6}; }); }
function nmt() {
  const p = me(), t = today(), y = addD(t, -1);
  if (isOn(t)) return {ok: true, msg: "Today counts."};
  if (p.created < t && !isOn(y)) return {ok: false, msg: "You missed yesterday. Don’t miss twice: one Launch keeps you on track."};
  return {ok: true, msg: "On track. One Launch makes today count."};
}
const activeDays = () => last7().filter(d => d.on).length;

// ---------- XP and receipts
function addXP(n) {
  const p = me(), before = levelOf(p.xp);
  p.xp = Math.max(0, p.xp + n);
  const after = levelOf(p.xp);
  if (after > before) setTimeout(() => toast(`Level ${after}. Earned, not given.`), 1800);
}
function addReceipt(k, text, extra) {
  const p = me(), r = Object.assign({id: uid(), k, t: String(text || "").trim().slice(0, 280), d: today(), at: Date.now(), xp: KINDS[k].xp}, extra || {});
  p.receipts.unshift(r); addXP(r.xp); markDay(r.d); save(); return r;
}
function dropReceipt(id) {
  const p = me(), i = p.receipts.findIndex(r => r.id === id); if (i < 0) return null;
  const [r] = p.receipts.splice(i, 1);
  p.xp = Math.max(0, p.xp - (r.xp || 0));
  if (p.days[r.d]) { p.days[r.d]--; if (p.days[r.d] <= 0) delete p.days[r.d]; }
  save(); return r;
}
function putBack(r) {          // undo a deletion: the receipt goes back where it was, by time
  const p = me(); p.receipts.push(r); p.receipts.sort((a, b) => b.at - a.at);
  p.xp += r.xp || 0; markDay(r.d); save();
}
const count = k => me().receipts.filter(r => !k || (Array.isArray(k) ? k.includes(r.k) : r.k === k)).length;
const monthCount = () => { const m = today().slice(0, 7); return me().receipts.filter(r => r.d.slice(0, 7) === m).length; };
const REPS = ["practice", "pressure", "rehearse"];
// {name} and live numbers inside a line
function fill(t) {
  const p = me();
  return String(t).replace(/\{name\}/g, p.name).replace(/\{receipts\}/g, String(p.receipts.length))
    .replace(/\{launches\}/g, String(count("launch"))).replace(/\{reps\}/g, String(count(REPS)));
}

// ---------- Toast (with an optional Undo) and the bottom sheet
let toastTimer = 0;
function toast(msg, undo) {
  const el = $("#toast"); if (!el) return;
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button" id="undo">Undo</button>' : ""}`;
  el.hidden = false;
  el.onclick = e => { if (e.target.id === "undo" && undo) { el.hidden = true; undo(); } };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, undo ? 5000 : 2800);
}
let sheetClose = null;
function openSheet(html, focus, onClose) {
  const s = $("#sheet");
  s.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-labelledby="sheet-h">${html}</div>`;
  s.hidden = false; document.body.classList.add("locked"); sheetClose = onClose || null;
  const f = focus && s.querySelector(focus); if (f) setTimeout(() => { try { f.focus(); } catch (e) {} }, 60);
}
function closeSheet() {
  const s = $("#sheet"); if (s.hidden) return;
  s.hidden = true; s.innerHTML = ""; document.body.classList.remove("locked");
  const f = sheetClose; sheetClose = null; if (f) f();
}
const sheetOpen = () => !$("#sheet").hidden;
