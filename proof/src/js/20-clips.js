// ---------- My voice: recordings kept on this device (IndexedDB), the recorder, and the repeat loop for both modes
const Clips = (() => {
  let dbp = null;
  const urls = new Map();                         // "profile:line" -> object URL, ready before a tap so playback can start inside it
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error("no IndexedDB"));
      const r = indexedDB.open("proof-clips", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("clips");
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction("clips", mode), req = fn(t.objectStore("clips"));
      t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    }));
  }
  const key = (pid, lid) => pid + ":" + lid;
  return {
    // Stored as bytes plus type: Safari has been unreliable with Blobs inside IndexedDB.
    async put(pid, lid, blob) {
      const buf = await blob.arrayBuffer();
      await tx("readwrite", s => s.put({buf, type: blob.type || "audio/mp4"}, key(pid, lid)));
      const k = key(pid, lid); if (urls.has(k)) URL.revokeObjectURL(urls.get(k));
      urls.set(k, URL.createObjectURL(new Blob([buf], {type: blob.type || "audio/mp4"})));
    },
    async del(pid, lid) {
      const k = key(pid, lid); if (urls.has(k)) { URL.revokeObjectURL(urls.get(k)); urls.delete(k); }
      try { await tx("readwrite", s => s.delete(k)); } catch (e) {}
    },
    url: (pid, lid) => urls.get(key(pid, lid)) || null,
    // load every recording of this person into ready URLs; resolves to true if anything new arrived
    async warm(p) {
      let added = false;
      for (const l of p.lines) {
        if (!l.clip || urls.has(key(p.id, l.id))) continue;
        try {
          const rec = await tx("readonly", s => s.get(key(p.id, l.id)));
          if (rec && rec.buf) { urls.set(key(p.id, l.id), URL.createObjectURL(new Blob([rec.buf], {type: rec.type}))); added = true; }
          else { l.clip = 0; added = true; }       // the recording is gone (storage cleared): show the Record button again
        } catch (e) { break; }
      }
      if (added) save();
      return added;
    }
  };
})();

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
