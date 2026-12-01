// Unit tests for the 0.0.2 schedule logic (recurring entries), the v0.0.1 -> 0.0.2 migration and sync of
// migrated data: node tests/schedule.test.js
'use strict';
const assert = require('assert');
const C = require('../web/core.js');
let n = 0, failed = 0;
function t(name, fn) { try { fn(); n++; console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e.stack || e.message).split('\n').slice(0, 3).join('\n     ')); } }
function clock(start) { let x = start || 1000; return () => x += 10; }
const E = (sched, end, amount) => ({ kind: 'cost', name: 'x', amount: amount || 100, sched, end: end || { type: 'none' } });
const occ = (e, a, b) => C.occurrences(e, a, b);

t('dates: helpers', () => {
  assert.ok(C.isDate('2028-02-29')); assert.ok(!C.isDate('2027-02-29')); assert.ok(!C.isDate('2026-13-01')); assert.ok(!C.isDate('2026-1-01'));
  assert.strictEqual(C.addDays('2026-12-31', 1), '2027-01-01');
  assert.strictEqual(C.addDays('2026-03-01', -1), '2026-02-28');
  assert.strictEqual(C.addMonthsDate('2026-01-31', 1), '2026-02-28');
  assert.strictEqual(C.addMonthsDate('2026-11-15', 14), '2028-01-15');
  assert.strictEqual(C.formatDate('2026-11-05'), '05.11.2026');
  assert.strictEqual(C.parseDateInput('5.11.2026'), '2026-11-05');
  assert.strictEqual(C.parseDateInput('05.11.26'), '2026-11-05');
  assert.strictEqual(C.parseDateInput('2026-11-05'), '2026-11-05');
  assert.strictEqual(C.parseDateInput('31.02.2026'), null);
  assert.strictEqual(C.lastDay('2028-02'), '2028-02-29');
});
t('cycle: monthly on a day, clamped to short months, "last day"', () => {
  const e = E({ unit: 'm', every: 1, start: '2026-01-31' });
  assert.deepStrictEqual(occ(e, '2026-01-01', '2026-04-30'), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  const l = E({ unit: 'm', every: 1, start: '2026-02-10', last: true });
  assert.deepStrictEqual(occ(l, '2026-01-01', '2026-03-31'), ['2026-02-28', '2026-03-31']);
});
t('cycle: charge day before the start day starts next month', () => {
  const e = E({ unit: 'm', every: 1, start: '2026-11-20', day: 5 });
  assert.deepStrictEqual(occ(e, '2026-11-01', '2027-01-31'), ['2026-12-05', '2027-01-05']);
  assert.strictEqual(C.firstOccurrence(e), '2026-12-05');
});
t('cycle: every N months, yearly', () => {
  const q = E({ unit: 'm', every: 3, start: '2026-02-15' });
  assert.deepStrictEqual(occ(q, '2026-01-01', '2026-12-31'), ['2026-02-15', '2026-05-15', '2026-08-15', '2026-11-15']);
  assert.deepStrictEqual(occ(q, '2026-06-01', '2026-10-31'), ['2026-08-15']);
  const y = E({ cyc: 'yearly', unit: 'm', every: 12, start: '2024-02-29' });
  assert.deepStrictEqual(occ(y, '2024-01-01', '2028-12-31'), ['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  assert.strictEqual(C.normSched(y.sched).cyc, 'yearly');
});
t('cycle: custom days and weeks (several charges in one month)', () => {
  const w = E({ cyc: 'custom', unit: 'w', every: 1, start: '2026-11-02' });
  assert.deepStrictEqual(C.occurrencesInMonth(w, '2026-11'), ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']);
  assert.strictEqual(C.occurrencesInMonth(w, '2026-12').length, 4);
  const d = E({ cyc: 'custom', unit: 'd', every: 10, start: '2026-12-25' });
  assert.deepStrictEqual(occ(d, '2027-01-01', '2027-02-10'), ['2027-01-04', '2027-01-14', '2027-01-24', '2027-02-03']);
  assert.deepStrictEqual(occ(d, '2026-01-01', '2026-12-24'), []);
});
t('end: after N charges, after N months, on a date, once', () => {
  const c = E({ unit: 'm', every: 1, start: '2026-11-01' }, { type: 'count', count: 3 });
  assert.deepStrictEqual(occ(c, '2026-01-01', '2030-01-01'), ['2026-11-01', '2026-12-01', '2027-01-01']);
  assert.strictEqual(C.lastOccurrence(c), '2027-01-01');
  assert.deepStrictEqual(occ(c, '2026-12-15', '2030-01-01'), ['2027-01-01']); // counting starts at the first charge
  const m = E({ unit: 'm', every: 1, start: '2026-11-15' }, { type: 'months', months: 12 });
  const all = occ(m, '2026-01-01', '2030-01-01');
  assert.strictEqual(all.length, 12); assert.strictEqual(all[11], '2027-10-15');
  const dt = E({ unit: 'w', every: 2, start: '2026-11-02' }, { type: 'date', date: '2026-12-14' });
  assert.deepStrictEqual(occ(dt, '2026-01-01', '2030-01-01'), ['2026-11-02', '2026-11-16', '2026-11-30', '2026-12-14']);
  assert.strictEqual(C.lastOccurrence(dt), '2026-12-14');
  const o = E({ cyc: 'once', unit: 'm', every: 1, start: '2026-12-24' }, { type: 'none' });
  assert.deepStrictEqual(occ(o, '2026-01-01', '2030-01-01'), ['2026-12-24']);
  assert.strictEqual(C.makeEntry(o).end.type, 'count');
});
t('end: date before the first charge -> no charges, status ended', () => {
  const e = E({ unit: 'm', every: 1, start: '2026-11-20', day: 5 }, { type: 'date', date: '2026-12-01' });
  assert.deepStrictEqual(occ(e, '2026-01-01', '2030-01-01'), []);
  assert.strictEqual(C.entryStatus(e, '2026-11-01'), 'ended');
});
t('status, next charge, monthly equivalent', () => {
  const e = E({ unit: 'm', every: 1, start: '2026-11-01' }, { type: 'count', count: 2 }, 1000);
  assert.strictEqual(C.entryStatus(e, '2026-10-01'), 'upcoming');
  assert.strictEqual(C.entryStatus(e, '2026-11-20'), 'active');
  assert.strictEqual(C.entryStatus(e, '2027-01-01'), 'ended');
  assert.strictEqual(C.nextOccurrence(e, '2026-11-02'), '2026-12-01');
  assert.strictEqual(C.nextOccurrence(e, '2026-12-02'), null);
  assert.strictEqual(C.nextOccurrence(E({ unit: 'm', every: 24, start: '2026-01-10' }), '2026-02-01'), '2028-01-10');
  assert.strictEqual(C.monthlyEquivalent(E({ unit: 'm', every: 12, start: '2026-01-01' }, null, 12000)), 1000);
  assert.strictEqual(C.monthlyEquivalent(E({ unit: 'w', every: 1, start: '2026-01-01' }, null, 1000)), 4348);
});
t('normalisation: bad input gets safe defaults', () => {
  const s = C.normSched({ unit: 'x', every: -3, start: 'nope', day: 99 }, '2026-11-28');
  assert.deepStrictEqual(s, { cyc: 'monthly', unit: 'm', every: 1, start: '2026-11-28', day: 31, last: false });
  assert.deepStrictEqual(C.normEnd({ type: 'date', date: 'bad' }), { type: 'none' });
  assert.deepStrictEqual(C.normEnd({ type: 'count', count: 0 }), { type: 'count', count: 1 });
});
t('month projection: summary from entries (weekly x5, quarterly, ended, income)', () => {
  const s = new C.Store(null, 'A', clock());
  s.addEntry({ kind: 'income', name: 'Salary', amount: 250000, sched: { unit: 'm', every: 1, start: '2026-01-28' } });
  s.addEntry({ kind: 'cost', name: 'Rent', cat: 'Rent', amount: 90000, sched: { unit: 'm', every: 1, start: '2026-01-01' } });
  s.addEntry({ kind: 'cost', name: 'Market', cat: 'Food', amount: 2000, sched: { cyc: 'custom', unit: 'w', every: 1, start: '2026-11-02' } });
  s.addEntry({ kind: 'sub', name: 'Insurance', amount: 30000, sched: { unit: 'm', every: 3, start: '2026-02-15' } });
  s.addEntry({ kind: 'sub', name: 'Old', amount: 999, sched: { unit: 'm', every: 1, start: '2025-01-01' }, end: { type: 'date', date: '2026-10-31' } });
  const idx = C.buildIndex(s.doc), m = C.monthSummary(idx, '2026-11');
  assert.strictEqual(m.totals.income, 250000);
  assert.strictEqual(m.totals.costs, 90000 + 5 * 2000);
  assert.strictEqual(m.totals.subs, 30000);
  assert.strictEqual(m.costs.find(r => r.entry.name === 'Market').dates.length, 5);
  assert.strictEqual(m.surplus, 250000 - 100000 - 30000);
  assert.strictEqual(C.monthSummary(idx, '2026-12').totals.subs, 0);
  assert.strictEqual(C.monthSummary(idx, '2026-10').totals.subs, 999);
  const up = C.upcoming(idx, '2026-11-25', 10, ['cost', 'sub']);
  assert.deepStrictEqual(up.map(x => x.date + ' ' + x.entry.name), ['2026-11-30 Market', '2026-12-01 Rent']);
});
t('split: new amount from a month on keeps the history', () => {
  const s = new C.Store(null, 'A', clock());
  const r = s.addEntry({ kind: 'cost', name: 'Rent', amount: 90000, sched: { unit: 'm', every: 1, start: '2026-01-03' } });
  const nw = s.splitEntry(r.id, '2026-07', { amount: 95000 });
  const idx = C.buildIndex(s.doc);
  assert.notStrictEqual(nw.id, r.id);
  assert.strictEqual(C.monthSummary(idx, '2026-06').totals.costs, 90000);
  assert.strictEqual(C.monthSummary(idx, '2026-07').totals.costs, 95000);
  assert.strictEqual(C.monthSummary(idx, '2030-07').totals.costs, 95000);
  assert.strictEqual(idx.entryById[nw.id].sched.start, '2026-07-03');
  assert.deepStrictEqual(idx.entryById[r.id].end, { type: 'date', date: '2026-06-30' });
  // count end is shared: 10 charges in total
  const c = s.addEntry({ kind: 'sub', name: 'Course', amount: 5000, sched: { unit: 'm', every: 1, start: '2026-01-10' }, end: { type: 'count', count: 10 } });
  const c2 = s.splitEntry(c.id, '2026-05', { amount: 6000 });
  const i2 = C.buildIndex(s.doc);
  assert.strictEqual(C.occurrences(i2.entryById[c.id], '2020-01-01', '2040-01-01').length, 4);
  assert.strictEqual(C.occurrences(i2.entryById[c2.id], '2020-01-01', '2040-01-01').length, 6);
  // quarterly keeps its rhythm
  const q = s.addEntry({ kind: 'sub', name: 'Q', amount: 100, sched: { unit: 'm', every: 3, start: '2026-01-15' } });
  const q2 = s.splitEntry(q.id, '2026-05', { amount: 200 });
  assert.strictEqual(C.buildIndex(s.doc).entryById[q2.id].sched.start, '2026-07-15');
  // a split at/before the start just updates
  const u = s.splitEntry(r.id, '2026-01', { name: 'Rent flat' });
  assert.strictEqual(u.id, r.id);
});

// ---------- migration ----------
function legacyDoc(dev, clk) {
  const s = new C.Store(null, dev || 'A', clk || clock());
  const sal = s.addItem('income', 'Salary', '', true, '2026-09', 250000);
  s.setItemAmount(sal.id, '2026-12', 260000);
  const rent = s.addItem('cost', 'Rent', 'Rent', true, '2026-09', 90000);
  s.stopItem(rent.id, '2027-02');
  s.addItem('cost', 'Repair', 'Other', false, '2026-10', 12000);
  s.addItem('sub', 'Cloud', '', true, '2026-10', 2999, 12);
  s.addItem('sub', 'Quarterly', '', true, '2026-09', 3000, 3);
  const z = s.addItem('cost', 'Gone', 'Other', true, '2026-09', 100); s.removeItem(z.id);
  const b = s.addDebt('Bank', 500000, '2026-09'); s.setPayment(b.id, '2026-10', 25000);
  return s;
}
function legacyTotals(doc, months) { // v0.0.1 semantics (item + val records)
  const idx = C.buildIndex(doc), out = {};
  months.forEach(m => { let t = 0; idx.items.forEach(it => { const a = C.itemAmount(idx, it, m); if (a !== null) t += (it.kind === 'income' ? a : -a); }); out[m] = t; });
  return out;
}
const MONTHS = C.monthsBetween('2026-07', '2028-03');
function newTotals(doc) {
  const idx = C.buildIndex(doc), out = {};
  MONTHS.forEach(m => { const s = C.monthSummary(idx, m); out[m] = s.totals.income - s.totals.costs - s.totals.subs; });
  return out;
}
t('migration: v0.0.1 items give the same month totals (no data loss)', () => {
  const s = legacyDoc();
  const before = legacyTotals(s.doc, MONTHS), recs = JSON.stringify(Object.keys(s.doc.records).filter(k => !/^(mig|credmig\||pmmig\|)/.test(k)).map(k => s.doc.records[k]));
  assert.ok(C.migrate(s.doc) > 0);
  assert.deepStrictEqual(newTotals(s.doc), before);
  // legacy records untouched
  assert.strictEqual(JSON.stringify(Object.keys(s.doc.records).filter(k => !/^(mig|credmig\||pmmig\|)/.test(k)).map(k => s.doc.records[k])), recs);
  assert.strictEqual(s.doc.schema, C.SCHEMA);
  const idx = C.buildIndex(s.doc);
  const names = idx.entries.map(e => e.name + ':' + e.amount).sort();
  assert.deepStrictEqual(names, ['Cloud:2999', 'Quarterly:3000', 'Rent:90000', 'Repair:12000', 'Salary:250000', 'Salary:260000']);
  const rep = idx.entries.find(e => e.name === 'Repair');
  assert.strictEqual(rep.sched.cyc, 'once');
  assert.strictEqual(idx.entries.find(e => e.name === 'Rent').end.date, '2027-01-31');
  assert.strictEqual(idx.entries.find(e => e.name === 'Cloud').sched.every, 12);
});
t('migration: idempotent and identical on two devices', () => {
  const a = legacyDoc('A'); const b = { format: 'mycash', schema: 1, records: JSON.parse(JSON.stringify(a.doc.records)) };
  C.migrate(a.doc);
  assert.strictEqual(C.migrate(a.doc), 0);
  C.migrate(b);
  const m = C.mergeDocs(a.doc, b);
  assert.ok(!m.localChanged && !m.remoteChanged, 'both devices derive the same records');
});
t('migration: user edits win over a later migration on another device', () => {
  const a = legacyDoc('A'); const b = { format: 'mycash', schema: 1, records: JSON.parse(JSON.stringify(a.doc.records)) };
  C.migrate(a.doc);
  const sa = new C.Store(a.doc, 'A', clock(1e9));
  const rent = C.buildIndex(sa.doc).entries.find(e => e.name === 'Rent');
  sa.updateEntry(rent.id, { amount: 91000, note: 'edited in 0.0.2' });
  C.migrate(b); // device B migrates later (wall clock) but derives the same deterministic records
  let m = C.mergeDocs(b, sa.doc); C.migrate(m.doc);
  assert.strictEqual(m.doc.records[rent.id].amount, 91000);
  m = C.mergeDocs(sa.doc, b); C.migrate(m.doc);
  assert.strictEqual(m.doc.records[rent.id].amount, 91000);
});
t('migration: a v0.0.1 device changing a legacy item afterwards is taken over', () => {
  const a = legacyDoc('A', clock(1000));
  C.migrate(a.doc);
  // old device: works on the legacy records only (it ignores entries)
  const old = new C.Store(JSON.parse(JSON.stringify(a.doc)), 'OLD', clock(5e9));
  const sal = Object.values(old.doc.records).find(r => r.type === 'item' && r.name === 'Salary');
  old.setItemAmount(sal.id, '2027-06', 270000);
  old.addItem('cost', 'New gym', 'Leisure', true, '2027-01', 3000);
  const legacyNow = legacyTotals(old.doc, MONTHS);
  const m = C.mergeDocs(a.doc, old.doc);
  C.migrate(m.doc);
  assert.deepStrictEqual(newTotals(m.doc), legacyNow);
  // deleting the legacy item on the old device removes its entries
  const old2 = new C.Store(JSON.parse(JSON.stringify(m.doc)), 'OLD', clock(6e9));
  old2.removeItem(sal.id);
  const m2 = C.mergeDocs(m.doc, old2.doc); C.migrate(m2.doc);
  assert.ok(!C.buildIndex(m2.doc).entries.some(e => e.name === 'Salary'));
});
t('migration: a v0.0.1 device keeps working with a 0.0.2 document', () => {
  const a = legacyDoc('A'); C.migrate(a.doc);
  const s = new C.Store(a.doc, 'B', clock(9e9));
  s.addEntry({ kind: 'cost', name: 'Only in 0.0.2', amount: 100, sched: { unit: 'm', every: 1, start: '2026-11-01' } });
  // what v0.0.1 does with it: parse, merge, its own index ignores unknown types
  const remote = C.parseDoc(JSON.stringify(s.doc));
  assert.ok(remote);
  const m = C.mergeDocs({ format: 'mycash', schema: 1, records: {} }, remote);
  assert.strictEqual(Object.keys(m.doc.records).length, Object.keys(s.doc.records).length);
});
t('merge: entries from two devices, edits and deletes (last writer wins)', () => {
  const a = new C.Store(null, 'A', clock(1000)), b = new C.Store(null, 'B', clock(5000));
  const x = a.addEntry({ kind: 'sub', name: 'Music', amount: 999, sched: { unit: 'm', every: 1, start: '2026-11-01' } });
  b.doc = C.mergeDocs(b.doc, a.doc).doc; b.lastTs = 1e6;
  b.updateEntry(x.id, { amount: 1099 });
  const y = b.addEntry({ kind: 'income', name: 'Bonus', amount: 50000, sched: { cyc: 'once', unit: 'm', every: 1, start: '2026-12-15' } });
  a.remove(y.id); // a does not know y yet
  let m = C.mergeDocs(a.doc, b.doc);
  assert.strictEqual(m.doc.records[x.id].amount, 1099);
  assert.ok(!m.doc.records[y.id].del);
});

console.log('\n' + n + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
