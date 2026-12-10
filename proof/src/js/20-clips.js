// ---------- On-device storage for media: voice recordings (My voice, best-day message) and proof photos (IndexedDB),
// the recorder, and the repeat loop both affirmation modes share
const IDB = (() => {
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error("no IndexedDB"));
      const r = indexedDB.open("proof-clips", 2);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains("clips")) d.createObjectStore("clips");
        if (!d.objectStoreNames.contains("photos")) d.createObjectStore("photos");
      };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  // Media is stored as bytes plus type: Safari has been unreliable with Blobs inside IndexedDB.
  function tx(store, mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction(store, mode), req = fn(t.objectStore(store));
      t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    }));
  }
  return {tx};
})();
function mediaStore(store, fallbackType) {
  const urls = new Map();                         // "profile:item" -> object URL, ready before a tap so playback starts inside it
  const key = (pid, id) => pid + ":" + id;
  const keep = (k, buf, type) => { if (urls.has(k)) URL.revokeObjectURL(urls.get(k)); urls.set(k, URL.createObjectURL(new Blob([buf], {type}))); };
  return {
    async put(pid, id, blob) {
      const buf = await blob.arrayBuffer(), type = blob.type || fallbackType;
      await IDB.tx(store, "readwrite", s => s.put({buf, type}, key(pid, id)));
      keep(key(pid, id), buf, type);
    },
    async del(pid, id) {
      const k = key(pid, id); if (urls.has(k)) { URL.revokeObjectURL(urls.get(k)); urls.delete(k); }
      try { await IDB.tx(store, "readwrite", s => s.delete(k)); } catch (e) {}
    },
    url: (pid, id) => urls.get(key(pid, id)) || null,
    // load these items into ready URLs; resolves to the ids that turned out to be missing (storage cleared), or null if storage failed
    async load(pid, ids) {
      const gone = [];
      for (const id of ids) {
        if (urls.has(key(pid, id))) continue;
        try {
          const rec = await IDB.tx(store, "readonly", s => s.get(key(pid, id)));
          if (rec && rec.buf) keep(key(pid, id), rec.buf, rec.type); else gone.push(id);
        } catch (e) { return null; }
      }
      return gone;
    }
  };
}
const ClipStore = mediaStore("clips", "audio/mp4");
const Clips = {
  put: ClipStore.put, del: ClipStore.del, url: ClipStore.url,
  // every recording of this person (lines, best-day message); true if anything changed
  async warm(p) {
    const ids = p.lines.filter(l => l.clip && !ClipStore.url(p.id, l.id)).map(l => l.id);
    if (p.best && !ClipStore.url(p.id, "best")) ids.push("best");
    if (!ids.length) return false;
    const gone = await ClipStore.load(p.id, ids);
    if (!gone) return false;
    for (const id of gone) { if (id === "best") p.best = 0; else { const l = p.lines.find(x => x.id === id); if (l) l.clip = 0; } }
    if (gone.length) save();
    return true;
  }
};
const PhotoStore = mediaStore("photos", "image/jpeg");
const Photos = {
  url: PhotoStore.url, del: PhotoStore.del,
  // shrink to at most 1200 px on the long side, as JPEG, before keeping it
  async put(pid, rid, file) {
    let blob = file;
    const src = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
      const k = Math.min(1, 1200 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      blob = await new Promise(res => c.toBlob(b => res(b || file), "image/jpeg", 0.82));
    } catch (e) {} finally { URL.revokeObjectURL(src); }
    await PhotoStore.put(pid, rid, blob);
  },
  async warm(p, receipts) {
    const ids = receipts.filter(r => r.ph && !PhotoStore.url(p.id, r.id)).map(r => r.id);
    if (!ids.length) return false;
    const gone = await PhotoStore.load(p.id, ids);
    if (!gone) return false;
    for (const id of gone) { const r = p.receipts.find(x => x.id === id); if (r) r.ph = 0; }
    if (gone.length) save();
    return true;
  }
};

const Rec = (() => {
  let mr = null, stream = null, chunks = [], t0 = 0;
  const pick = () => {
    for (const t of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/aac"])
      try { if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t; } catch (e) {}
    return "";
  };
  return {
    ok: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder),
    get on() { return !!mr; },
    secs: () => (Date.now() - t0) / 1000,
    async start() {
      stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const type = pick();
      mr = new MediaRecorder(stream, type ? {mimeType: type} : undefined);
      chunks = []; mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.start(); t0 = Date.now();
    },
    stop() {
      return new Promise(res => {
        if (!mr) return res(null);
        const m = mr, secs = (Date.now() - t0) / 1000;
        m.onstop = () => {
          const blob = new Blob(chunks, {type: m.mimeType || "audio/mp4"});
          try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
          stream = null; res(blob.size ? {blob, secs} : null);
        };
        mr = null;
        try { m.stop(); } catch (e) { res(null); }
      });
    },
    cancel() { if (mr) { try { mr.onstop = null; mr.stop(); } catch (e) {} mr = null; } if (stream) { try { stream.getTracks().forEach(t => t.stop()); } catch (e) {} stream = null; } }
  };
})();

// The repeat loop. items: [{text, url?}], played in order; one pass through them is one rep.
// Light mode reads the text; a line with a recording plays the recording. Say-it-back adds a pause for your turn.
const Rep = (() => {
  let R = null, tok = 0, timer = 0, audio = null;
  const subs = [];
  const emit = () => subs.forEach(f => { try { f(R); } catch (e) {} });
  const el = () => { if (!audio) { audio = new Audio(); audio.preload = "auto"; audio.setAttribute("playsinline", ""); } return audio; };
  function stop(quiet) {
    tok++; clearTimeout(timer); Voice.stop();
    if (audio) try { audio.pause(); } catch (e) {}
    R = null; if (!quiet) emit();
  }
  function finish() {
    const r = R; stop(true); emit(); if (r && r.onFinish) r.onFinish(r.done);
  }
  function next(my) {
    if (my !== tok || !R) return;
    R.i++;
    if (R.i >= R.items.length) { R.i = 0; R.done++; if (R.reps && R.n >= R.reps) return finish(); R.n++; }
    R.phase = "say"; emit(); step(my);
  }
  function after(my) {
    if (my !== tok || !R) return;
    const it = R.items[R.i];
    if (R.sayBack) { R.phase = "turn"; emit(); timer = setTimeout(() => next(my), FAST ? 60 : Math.max(3200, it.text.length * 65)); }
    else { R.phase = "gap"; timer = setTimeout(() => next(my), FAST ? 30 : 900); }
  }
  function step(my) {
    if (my !== tok || !R) return;
    const it = R.items[R.i];
    if (it.url) {
      const a = el();
      a.onended = () => after(my);
      a.onerror = () => { if (my === tok) { stop(); toast("That recording couldn’t play. Record it again."); } };
      if (a.getAttribute("src") !== it.url) a.src = it.url;
      try { a.currentTime = 0; } catch (e) {}
      const p = a.play();
      if (p && p.catch) p.catch(() => { if (my === tok) { stop(); toast("Tap Play again to hear your recording."); } });
    } else {
      const started = Voice.play([it.text], k => {
        if (my !== tok) return;
        if (k === -3) { stop(); toast("The voice didn’t start. Check the volume and silent switch, or pick another voice in Settings."); }
        if (k === -2) stop();
      }, () => after(my));
      if (!started) { stop(); toast("This device has no speech voice. Use My voice instead."); }
    }
  }
  return {
    // o: {items, reps (0 = until stopped), sayBack, src (which screen started it), onFinish(repsDone)}
    start(o) {
      stop(true);
      if (!o.items.length) { emit(); return; }
      const my = ++tok;
      R = {items: o.items, reps: o.reps, sayBack: !!o.sayBack, src: o.src, n: 1, i: 0, phase: "say", done: 0, onFinish: o.onFinish};
      emit(); step(my);
    },
    stop: () => stop(),
    get run() { return R; },
    sub: f => subs.push(f)
  };
})();
document.addEventListener("visibilitychange", () => { if (document.hidden && Rep.run) Rep.stop(); });
