#!/usr/bin/env node
// Builds ../bank.js (all content as one data file) and ../sw.js (offline copy with a content-hashed cache name).
// Usage: node src/build.js        (from the business folder or anywhere)
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const here = (...p) => path.join(__dirname, ...p);
const out = (...p) => path.join(__dirname, '..', ...p);

const SETS = [1, 2, 3, 4].map(n => require(here('content', 'u2-set' + n + '.js')));
const LESSONS = require(here('content', 'u2-lessons.js'));
const GUIDE = require(here('content', 'frq-guide.js'));

const UNITS = {
  1: {name: 'Businesses, Competition, and New Ideas', period: '~37 class periods', weight: '20–30%', w: 25, ready: false, topics: {
    '1.1': 'What Is a Business?', '1.2': 'Markets and Competitive Advantage', '1.3': 'PESTEL Factors and the Business Environment',
    '1.4': 'How Do Business Ideas Originate?', '1.5': 'Vision', '1.6': 'Business Ethics', '1.7': 'Organization, Roles, and Responsibilities',
    '1.8': 'Supply Chains'}},
  2: {name: 'Marketing', period: '~34 class periods', weight: '20–30%', w: 25, ready: true, topics: {
    '2.1': 'Marketing to Customers', '2.2': 'Consumer Behavior', '2.3': 'Market Research', '2.4': 'Product',
    '2.5': 'Price', '2.6': 'Place and Channels', '2.7': 'Promotion and Marketing Communications'}},
  3: {name: 'Personal Saving and Borrowing · Business Finance and Accounting', period: '~35 class periods', weight: '25–35%', w: 30, ready: false, topics: {
    '3.1': 'Saving for Future Purchases', '3.2': 'Borrowing, Credit, and Debt', '3.3': 'Accounting and Financial Management',
    '3.4': 'Business Expenses', '3.5': 'Financial Capital', '3.6': 'The Income Statement', '3.7': 'The Balance Sheet and Net Worth',
    '3.8': 'The Cash Flow Statement', '3.9': 'Ethics and Financial Reporting'}},
  4: {name: 'Management and Strategy', period: '~30 class periods', weight: '15–20%', w: 18, ready: false, topics: {
    '4.1': 'Management and Leadership', '4.2': 'Evaluating Performance Using KPIs', '4.3': 'Strategy and Decision Making',
    '4.4': 'Strategic Frameworks: Porter’s Five Forces and SWOT Analysis'}},
  5: {name: 'Personal Goals, Budgeting, and Investing', period: '~24 class periods', weight: 'Not on the exam', w: 0, ready: false, topics: {
    '5.1': 'Taxes, Net Income, and Budgeting', '5.2': 'Managing Personal Risk', '5.3': 'Saving and Investing for Education, Housing, and Retirement Goals'}}
};
const SKILLS = {
  '1.A': 'Describe concepts', '1.B': 'Interpret data', '1.C': 'Explain goals and strategies',
  '2.A': 'Identify a market opportunity', '2.B': 'Test hypotheses', '2.C': 'Desirability, feasibility, viability',
  '3.A': 'Describe factors', '3.B': 'Explain courses of action', '3.C': 'Use decision criteria', '3.D': 'Recommend a course of action',
  '4.A': 'Present data', '4.B': 'Create business communications'
};
const CATS = {1: 'Concept Application', 2: 'Entrepreneurship', 3: 'Decision Making', 4: 'Communication'};

// ---------- small deterministic random numbers, so every build gives the same order ----------
function rng(seedStr) {
  let h = crypto.createHash('sha256').update(seedStr).digest();
  let i = 0;
  return function () {
    if (i + 4 > h.length) { h = crypto.createHash('sha256').update(h).digest(); i = 0; }
    const v = h.readUInt32BE(i); i += 4; return v / 4294967296;
  };
}
function shuffled(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const errors = [], notes = [];
const fail = m => errors.push(m);

const bank = {meta: {}, units: UNITS, skills: SKILLS, cats: CATS, stims: {}, qs: [], sets: {2: []}, frqs: [], lessons: LESSONS, guide: GUIDE};
const seenIds = new Set(), seenStems = new Map();

SETS.forEach(S => {
  const n = S.set, tag = 'Set ' + n;
  Object.keys(S.stims).forEach(k => {
    if (bank.stims[k]) fail(tag + ': duplicate scenario id ' + k);
    bank.stims[k] = Object.assign({}, S.stims[k]);
  });
  if (S.qs.length !== 24) fail(tag + ': has ' + S.qs.length + ' questions, expected 24');
  // answer positions: fixed-order questions keep theirs; the rest are spread to balance A/B/C/D
  const r = rng('ap-business-u2-set' + n);
  const want = [6, 6, 6, 6];
  S.qs.forEach(q => { if (q.fix) want[q.a || 0]--; });
  const free = shuffled(S.qs.filter(q => !q.fix).map(q => q.id), r);
  const slots = [];
  want.forEach((c, pos) => { for (let i = 0; i < Math.max(0, c); i++) slots.push(pos); });
  while (slots.length < free.length) slots.push(Math.floor(r() * 4));
  const posFor = {};
  free.forEach((id, i) => { posFor[id] = slots[i]; });

  const ids = [];
  S.qs.forEach((q, idx) => {
    const where = tag + ' ' + q.id;
    if (seenIds.has(q.id)) fail(where + ': duplicate id'); seenIds.add(q.id);
    if (!/^2\.[1-7]\.[A-D]\.\d+$/.test(q.ek)) fail(where + ': bad essential knowledge code ' + q.ek);
    if (!SKILLS[q.k]) fail(where + ': bad skill ' + q.k);
    if (![1, 2, 3].includes(q.d)) fail(where + ': bad difficulty');
    if (q.st && !S.stims[q.st]) fail(where + ': unknown scenario ' + q.st);
    if (!Array.isArray(q.c) || q.c.length !== 4) fail(where + ': needs 4 choices');
    q.c.forEach((x, j) => { if (!x[0] || !x[1] || x[1].length < 20) fail(where + ': choice ' + j + ' needs text and an explanation'); });
    const texts = q.c.map(x => x[0].trim());
    if (new Set(texts).size !== 4) fail(where + ': repeated choice text');
    const key = (q.st || '') + '|' + q.q.toLowerCase().replace(/[^a-z0-9 ]/g, '');
    if (seenStems.has(key)) fail(where + ': same stem as ' + seenStems.get(key)); seenStems.set(key, q.id);
    const a0 = q.a || 0;
    let order;
    if (q.fix) order = [0, 1, 2, 3];
    else {
      const rq = rng('order-' + q.id);
      const wrong = shuffled([0, 1, 2, 3].filter(j => j !== a0), rq);
      order = wrong.slice(); order.splice(posFor[q.id], 0, a0);
    }
    const t = q.ek.slice(0, 3);
    const outQ = {
      id: q.id, u: 2, t: t, s: +q.k.charAt(0), k: q.k, lo: q.ek.slice(0, 5), ek: q.ek, d: q.d, set: n, n: idx + 1,
      q: q.q, c: order.map(j => q.c[j][0]),
      r: order.map(j => (j === a0 ? 'Correct. ' : 'Incorrect. ') + q.c[j][1]),
      a: order.indexOf(a0)
    };
    if (q.st) outQ.st = q.st;
    if (q.pf) outQ.pf = 1;
    if (!UNITS[2].topics[t]) fail(where + ': topic ' + t + ' not in Unit 2');
    bank.qs.push(outQ); ids.push(q.id);
  });
  // scenario groups must be 4 consecutive questions
  Object.keys(S.stims).forEach(k => {
    const pos = S.qs.map((q, i) => q.st === k ? i : -1).filter(i => i >= 0);
    if (pos.length !== 4 || pos[3] - pos[0] !== 3) fail(tag + ': scenario ' + k + ' should have 4 consecutive questions, has ' + pos.length);
  });
  const f = S.frq;
  if (!f || !f.id || f.parts.length !== 3) fail(tag + ': needs one 3-part FRQ');
  f.parts.forEach(p => { if (!p.earn || p.earn.length < 3 || !p.miss || p.miss.length < 2 || !p.check || !p.need) fail(tag + ' FRQ part ' + p.id + ': needs scoring guide'); });
  bank.frqs.push(Object.assign({set: n, u: 2, type: 'Business Concept Application', points: 3, minutes: 13}, f));
  bank.sets[2].push({n: n, title: 'Practice Set ' + n, ids: ids, frq: f.id, scen: Object.keys(S.stims).map(k => S.stims[k].title), frqTitle: f.title, method: f.method});
});

// lessons cover every topic
Object.keys(UNITS[2].topics).forEach(t => {
  const L = LESSONS[t];
  if (!L || !L.hook || !L.concept || !L.terms || !L.traps) fail('Lesson ' + t + ' is missing parts');
});

// ---------- balance report ----------
const report = [];
bank.sets[2].forEach(set => {
  const qs = set.ids.map(id => bank.qs.find(q => q.id === id));
  const by = f => qs.reduce((m, q) => { const k = f(q); m[k] = (m[k] || 0) + 1; return m; }, {});
  const pos = by(q => 'ABCD'[q.a]);
  const top = by(q => q.t);
  const cat = by(q => q.s);
  const longest = qs.filter(q => { const L = q.c.map(x => x.length); return L[q.a] === Math.max(...L) && L.filter(x => x === L[q.a]).length === 1; }).length;
  report.push('Set ' + set.n + '  answers ' + JSON.stringify(pos) + '  topics ' + JSON.stringify(top) + '  skill cats ' + JSON.stringify(cat) + '  PF ' + qs.filter(q => q.pf).length + '  correct-is-longest ' + longest + '/24');
});

if (errors.length) { console.error('BUILD FAILED\n' + errors.join('\n')); process.exit(1); }

bank.meta = {version: '1.0 (December 2026)', count: bank.qs.length, built: new Date().toISOString().slice(0, 10)};
const js = '/* AP Business with Personal Finance practice bank. Built by src/build.js from src/content; edit those files, not this one. */\nwindow.BANK=' + JSON.stringify(bank) + ';\n';
fs.writeFileSync(out('bank.js'), js);

// service worker with a cache name tied to the content of every file it stores
const FILES = ['./', 'index.html', 'bank.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const hash = crypto.createHash('sha256');
FILES.slice(1).forEach(f => { const p = out(f); if (fs.existsSync(p)) hash.update(fs.readFileSync(p)); });
const ver = hash.digest('hex').slice(0, 12);
const sw = fs.readFileSync(here('sw.template.js'), 'utf8').replace('__VERSION__', 'apbiz-' + ver).replace('__FILES__', JSON.stringify(FILES));
fs.writeFileSync(out('sw.js'), sw);

console.log('Built bank.js: ' + bank.qs.length + ' questions, ' + bank.frqs.length + ' FRQs, ' + Object.keys(LESSONS).length + ' lessons, ' + Object.keys(bank.stims).length + ' scenarios. Cache apbiz-' + ver);
console.log(report.join('\n'));
