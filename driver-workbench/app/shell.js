/* Pin High shell (design package §1): the breadcrumb at the top of every view, the player card in the rail, and the
   current tab kept in view when the rail becomes a sideways-scrolling bar on iPad and phone. */
(function () {
  'use strict';
  if (!window.WB || !window.dash) return;
  const NAMES = {command: 'This week', progress: 'Progress', driver: 'Driver', flight: 'Ball flight', swing: 'Swing and strike', bag: 'Bag', partials: 'Partial shots', drills: 'Drill studio', rounds: 'Round journal', coach: 'Coaching', calib: 'Simulator check', data: 'Your data', all: 'Every view'};
  const RANGE = {all: 'All weeks', 2: 'Last 2 weeks', 4: 'Last 4 weeks', 12: 'Last 12 weeks', 26: 'Last 26 weeks'};
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const chev = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ic sm'); s.setAttribute('aria-hidden', 'true'); const u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-chev'); s.append(u); return s; };
  WB.viewName = (v) => NAMES[v || WB.view()] || 'Pin High';
  /* On iPad and phone the rail is a sideways bar: keep the current view's tab in sight. */
  const showTab = () => {
    if (!window.matchMedia || !window.matchMedia('(max-width: 1100px)').matches) return;
    document.querySelectorAll('.ph-nav [aria-current=page], .ph-tabs:not([hidden]) [aria-current=page]').forEach((b) => { if (b.scrollIntoView) b.scrollIntoView({block: 'nearest', inline: 'center'}); });
  };

  /* Sunlight mode (design package §1): paper and ink for phones used outdoors, in the Round journal and the Drill
     studio, where the Drill Runner is. On by itself on phones; the switch in the Round journal sets it on or off for this device. */
  const SUN_VIEWS = ['rounds', 'drills'], SUNKEY = 'ph-sun';
  let sunMem = null;
  const sunPref = () => { try { return localStorage.getItem(SUNKEY) || sunMem || 'auto'; } catch (e) { return sunMem || 'auto'; } };
  const narrow = () => !!(window.matchMedia && window.matchMedia('(max-width: 600px)').matches);
  const sunOn = () => { const p = sunPref(); return SUN_VIEWS.indexOf(WB.view()) >= 0 && (p === 'on' || (p === 'auto' && narrow())); };
  function applySun() {
    const on = sunOn(), root = document.documentElement;
    if (root.getAttribute('data-sun') !== (on ? 'on' : 'off')) root.setAttribute('data-sun', on ? 'on' : 'off');
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', on ? '#f7f5f0' : document.documentElement.getAttribute('data-look') === 'day' ? '#ffffff' : '#0f1520');
    const b = document.getElementById('sun-toggle');
    if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); const st = b.querySelector('.ph-sunst'); if (st) st.textContent = on ? 'On' : 'Off'; }
  }
  WB.sunOn = sunOn;
  (function () {
    const b = document.getElementById('sun-toggle');
    if (b) b.addEventListener('click', () => { const next = sunOn() ? 'off' : 'on'; sunMem = next; try { localStorage.setItem(SUNKEY, next); } catch (e) { /* kept in memory */ } applySun(); });
    if (window.matchMedia) { const mq = window.matchMedia('(max-width: 600px)'); if (mq.addEventListener) mq.addEventListener('change', applySun); }
  })();

  let lastView = null;
  dash.draw('crumb', (box) => {
    applySun();
    if (WB.view() !== lastView) { lastView = WB.view(); setTimeout(showTab, 30); }
    box.replaceChildren();
    const g = WB.golfer(), p = dash.params();
    const parts = [g ? g.name : 'No golfer', RANGE[p.range] || RANGE.all, p.cview === 'sea' ? 'Carry at sea level' : 'Carry as hit'];
    const c = typeof WB.pickedClub === 'function' ? WB.pickedClub() : null;
    if (c) parts.push(c.name);
    parts.forEach((t) => { box.append(el('span', '', t), chev()); });
    box.append(el('b', '', WB.viewName()));
  });

  dash.draw('playercard', (box) => {
    box.replaceChildren();
    const g = WB.golfer();
    if (!g) return;
    const who = el('div', 'ph-who');
    who.append(el('span', 'ph-av', String(g.name || '?').trim().charAt(0).toUpperCase() || '?'), el('span', '', g.name));
    box.append(who);
    const d = dash.data('imports_all');
    if (d.status === 'ok') {
      const dates = d.data.map((i) => i.date).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x || '')).sort();
      const last = dates[dates.length - 1];
      box.append(el('div', 'ph-psub', d.data.length ? `${d.data.length} session${d.data.length === 1 ? '' : 's'}${last ? ' · last ' + new Date(last + 'T12:00:00Z').toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'}) : ''}` : 'No sessions yet'));
    }
  });

  document.querySelectorAll('.ph-nav [data-goto], .ph-nav [data-area], .ph-tabs [data-goto]').forEach((b) => b.addEventListener('click', () => setTimeout(showTab, 30)));
  setTimeout(showTab, 300);

  /* Tables as stacked rows on phones (backlog b66; design package §1 Shell). Every table of 4 columns or more gets
     its column names on each cell (data-label) and the class ph-stack; under 600 px the CSS shows each row as a small
     block, the first cell as its title and then label-value pairs (two to a line for tables of 7 columns or more),
     instead of scrolling sideways. ARIA roles keep the
     table's meaning for screen readers, since display:block drops it in some browsers. Rows are labelled as they are
     drawn, so redrawn tables and new rows pick it up. */
  const STACK_MIN = 4;
  function headLabels(t) {
    const h = t.tHead, hr = h && h.rows.length ? h.rows[h.rows.length - 1] : null;
    if (!hr) return null;
    const out = [];
    [...hr.cells].forEach((c) => { const txt = c.textContent.replace(/\s+/g, ' ').trim(); for (let i = 0; i < Math.max(1, c.colSpan || 1); i++) out.push(txt); });
    return out;
  }
  function stackTable(t) {
    const labels = headLabels(t);
    if (!labels || labels.length < STACK_MIN) {
      if (t.classList.contains('ph-stack')) { t.classList.remove('ph-stack', 'ph-stack2'); delete t.dataset.phCols; }
      return;
    }
    const sig = labels.join('|');
    if (t.dataset.phCols !== sig || !t.classList.contains('ph-stack')) {
      t.dataset.phCols = sig;
      t.classList.add('ph-stack');
      t.classList.toggle('ph-stack2', labels.length >= 7);
      t.setAttribute('role', 'table');
      t.tHead.setAttribute('role', 'rowgroup');
      [...t.tHead.rows].forEach((r) => { r.setAttribute('role', 'row'); [...r.cells].forEach((c) => c.setAttribute('role', 'columnheader')); });
      [...t.tBodies].forEach((b) => [...b.rows].forEach((r) => { delete r.dataset.ph; }));
    }
    [...t.tBodies].forEach((b) => {
      if (b.getAttribute('role') !== 'rowgroup') b.setAttribute('role', 'rowgroup');
      [...b.rows].forEach((r) => {
        if (r.dataset.ph === '1') return;
        r.dataset.ph = '1';
        r.setAttribute('role', 'row');
        let col = 0;
        [...r.cells].forEach((c, i) => {
          const lab = labels[col] || '';
          if (lab && i > 0) c.setAttribute('data-label', lab); else c.removeAttribute('data-label');
          if (i === 0 && labels[0] && labels[0].length <= 12 && /^[−-]?\d+$/.test(c.textContent.trim())) c.setAttribute('data-rh', labels[0]); else if (i === 0) c.removeAttribute('data-rh');
          c.setAttribute('role', i === 0 && c.tagName === 'TH' ? 'rowheader' : 'cell');
          col += Math.max(1, c.colSpan || 1);
        });
      });
    });
  }
  /* On phones, long explanations show two lines (headline subs three) with More to open them. */
  const PHONE = window.matchMedia ? window.matchMedia('(max-width:600px)') : null;
  function clampText() {
    if (!PHONE || !PHONE.matches) return;
    document.querySelectorAll('.wb-lede, .ph-sub, .lab-sub, main section > p.wb-note').forEach((p) => {
      if (p.dataset.phc === '1' || p.hidden || p.offsetParent === null || !p.textContent.trim()) return;
      p.dataset.phc = '1';
      p.classList.add('ph-clamp');
      if (p.scrollHeight <= p.clientHeight + 2) { p.classList.remove('ph-clamp'); return; }
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ph-more'; b.textContent = 'More';
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', () => { const open = p.classList.toggle('ph-open'); b.textContent = open ? 'Less' : 'More'; b.setAttribute('aria-expanded', String(open)); });
      p.after(b);
    });
  }
  let stackQueued = false;
  function sweep() { stackQueued = false; document.querySelectorAll('table.wb-table').forEach(stackTable); clampText(); }
  WB.stackTables = sweep;
  if (window.MutationObserver) {
    new MutationObserver(() => { if (!stackQueued) { stackQueued = true; (window.requestAnimationFrame || ((f) => setTimeout(f, 0)))(sweep); } })
      .observe(document.body, {childList: true, subtree: true});
  }
  sweep();
})();
