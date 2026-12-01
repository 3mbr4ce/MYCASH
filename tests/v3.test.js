// 0.0.3: payment methods, creditors, bills; migration 0.0.2 -> 0.0.3; PDF content of the new reports (core part).
'use strict';
const assert = require('assert');
const C = require('../web/core.js');
const FIX = JSON.stringify(require('./fixtures/doc-0.0.2.json')); // written by MYCASH 0.0.2 (schema 2)
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('ok   ' + name); } catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + String(e.stack || e).split('\n').slice(0, 4).join('\n     ')); } }
const doc02 = () => JSON.parse(FIX);
const live = (d, type) => Object.values(d.records).filter(r => !r.del && r.type === type);

t('migration 0.0.2 -> 0.0.3 keeps every existing record unchanged', () => {
  const d = doc02(), before = JSON.stringify(d.records);
  assert.ok(C.migrate(d) > 0);
  assert.strictEqual(d.schema, 3);
  const old = JSON.parse(before);
  for (const k in old) assert.deepStrictEqual(d.records[k], old[k], k);
  assert.strictEqual(C.migrate(d), 0, 'idempotent');
});
t('migration: one payment method per distinct method text (case/space-insensitive), deterministic ids', () => {
  const d = doc02(); C.migrate(d);
  const pms = live(d, 'pm').map(p => p.id + '=' + p.name + ':' + p.ptype).sort();
  assert.deepStrictEqual(pms, ['pmmig|bargeld=Bargeld:cash', 'pmmig|girokonto=Girokonto:bank', 'pmmig|paypal=PayPal:paypal', 'pmmig|visa karte=Visa Karte:card']);
  const idx = C.buildIndex(d);
  const rent = idx.entries.find(e => e.name === 'Rent'), net = idx.entries.find(e => e.name === 'Internet'), cloud = idx.entries.find(e => e.name === 'Cloud');
  assert.strictEqual(C.pmOf(idx, rent).id, 'pmmig|girokonto');
  assert.strictEqual(C.pmOf(idx, net).id, 'pmmig|girokonto');
  assert.strictEqual(C.pmOf(idx, cloud), null);
  assert.strictEqual(C.pmUsage(idx, 'pmmig|girokonto'), 3);
});
t('migration: every 0.0.2 debt becomes its own creditor (person/institution guessed)', () => {
  const d = doc02(); C.migrate(d);
  const idx = C.buildIndex(d), co = C.creditorOverview(idx, '2026-11');
  assert.deepStrictEqual(co.groups.map(g => g.cred.name + ':' + g.cred.ctype + ':' + g.rows.length).sort(), ['Bank loan:institution:1', 'Credit card:institution:1', 'Laura:person:1']);
  const laura = idx.debts.find(x => x.name === 'Laura');
  assert.strictEqual(C.debtFullName(idx, laura), 'Laura');
  assert.strictEqual(co.total, 475000 + 20000 + 120000);
});
t('migration on two devices separately gives identical records (no duplicates)', () => {
  const a = doc02(), b = doc02();
  C.migrate(a); C.migrate(b);
  const m = C.mergeDocs(a, b);
  assert.ok(!m.localChanged && !m.remoteChanged);
  // device B edits the migrated payment method, A migrates again: B's edit wins after sync
  const sb = new C.Store(b, 'B'); sb.updatePm('pmmig|girokonto', { name: 'Girokonto Sparkasse' });
  const m2 = C.mergeDocs(a, b); C.migrate(m2.doc);
  assert.strictEqual(m2.doc.records['pmmig|girokonto'].name, 'Girokonto Sparkasse');
  assert.strictEqual(live(m2.doc, 'pm').length, 4);
});
t('a deleted migrated record is not created again', () => {
  const d = doc02(); C.migrate(d);
  const s = new C.Store(d, 'A'); s.remove('pmmig|paypal');
  assert.strictEqual(C.migrate(d), 0);
  assert.ok(d.records['pmmig|paypal'].del);
  const idx = C.buildIndex(d);
  assert.strictEqual(C.pmName(idx, idx.entries.find(e => e.name === 'Phone plan')), 'PayPal', 'falls back to the old text');
});
t('creditors: group debts, move a debt, per-creditor totals', () => {
  const d = doc02(); C.migrate(d);
  const s = new C.Store(d, 'A');
  const laura = s.addCred({ name: 'Laura', ctype: 'person' });
  const vac = s.addDebt('Laura · Vacation', 30000, '2026-11', '', { credId: laura.id, label: 'Vacation' });
  s.addDebt('Laura · Rent', 40000, '2026-11', '', { credId: laura.id, label: 'Rent' });
  s.setPayment(vac.id, '2026-11', 5000, 'pmmig|girokonto');
  let idx = C.buildIndex(d);
  const old = idx.debts.find(x => x.name === 'Laura');
  s.moveDebt(old.id, laura.id);
  idx = C.buildIndex(d);
  const co = C.creditorOverview(idx, '2026-11');
  const g = co.groups.find(x => x.cred && x.cred.id === laura.id);
  assert.strictEqual(g.rows.length, 3);
  assert.strictEqual(g.total, 25000 + 40000 + 20000);
  assert.ok(!co.groups.some(x => x.id === 'credmig|' + old.id), 'empty migrated creditor hidden');
  assert.strictEqual(C.debtFullName(idx, idx.debtById[vac.id]), 'Laura \u203a Vacation');
  assert.strictEqual(idx.pays[vac.id][0].pmId, 'pmmig|girokonto');
  s.setPayment(vac.id, '2026-11', 6000);
  assert.strictEqual(C.buildIndex(d).pays[vac.id][0].pmId, 'pmmig|girokonto', 'amount change keeps the payment method');
  // unassigned group
  s.moveDebt(vac.id, '');
  const co2 = C.creditorOverview(C.buildIndex(d), '2026-11');
  assert.strictEqual(co2.groups.find(x => x.id === '').rows.length, 1);
});
t('debts created on 0.0.3 without a creditor do not get a migrated creditor', () => {
  const d = doc02(); C.migrate(d);
  const s = new C.Store(d, 'A'); const x = s.addDebt('Misc', 1000, '2026-11', '', { credId: '' });
  C.migrate(d);
  assert.ok(!d.records['credmig|' + x.id]);
});
t('bills: living costs + subscriptions + manual bills, paid/open totals, provider filter', () => {
  const d = doc02(); C.migrate(d);
  const s = new C.Store(d, 'A');
  let idx = C.buildIndex(d);
  const net = idx.entries.find(e => e.name === 'Internet');
  s.updateEntry(net.id, { provider: 'Telekom' });
  s.addBill({ month: '2026-11', provider: 'Vodafone', name: 'Mobile invoice', amount: 2345, due: '2026-11-25' });
  s.addBill({ month: '2026-12', provider: 'vodafone ', name: 'Mobile invoice', amount: 1999 });
  idx = C.buildIndex(d);
  let b = C.billsInMonth(idx, '2026-11');
  assert.deepStrictEqual(b.map(x => x.name), ['Groceries', 'Rent', 'Cloud', 'Streaming', 'Internet', 'Phone plan', 'Mobile invoice']);
  assert.ok(!b.some(x => x.entry && x.entry.kind === 'income'));
  let tt = C.billTotals(b);
  assert.strictEqual(tt.open, 2999 + 35000 + 90000 + 1399 + 3999 + 1500 + 2345);
  s.setBillStatus(net.id, '2026-11', { paid: true, paidDate: '2026-11-16', pmId: 'pmmig|girokonto' });
  const mob = idx.bills.find(x => x.month === '2026-11');
  s.setBillStatus(mob.id, '2026-11', { paid: true, paidDate: '2026-11-26' });
  idx = C.buildIndex(d); b = C.billsInMonth(idx, '2026-11'); tt = C.billTotals(b);
  assert.strictEqual(tt.paid, 3999 + 2345); assert.strictEqual(tt.paidCount, 2);
  assert.strictEqual(b.find(x => x.name === 'Internet').pm.name, 'Girokonto');
  s.setBillStatus(net.id, '2026-11', { paid: false });
  idx = C.buildIndex(d);
  const n2 = C.billsInMonth(idx, '2026-11').find(x => x.name === 'Internet');
  assert.ok(!n2.paid && n2.paidDate === '');
  assert.deepStrictEqual(C.providers(idx), ['Telekom', 'Vodafone']);
  const vf = C.billsBetween(idx, '2026-11', '2026-12', 'VODAFONE');
  assert.deepStrictEqual(vf.map(x => x.month + ':' + x.amount), ['2026-11:2345', '2026-12:1999']);
  assert.strictEqual(C.lastBillAmount(idx, 'Vodafone', '2027-01').amount, 1999);
  // manual bills count as costs of their month
  const sm = C.monthSummary(idx, '2026-11');
  assert.strictEqual(sm.totals.bills, 2345);
  assert.strictEqual(sm.surplus, 250000 - (90000 + 3999 + 35000) - (1500 + 1399 + 2999) - 2345 - (25000 + 10000));
  s.removeBill(mob.id);
  idx = C.buildIndex(d);
  assert.ok(!Object.values(d.records).some(r => r.type === 'bst' && !r.del && r.srcId === mob.id));
});
t('entry fields survive edits: pmId and provider', () => {
  const d = doc02(); C.migrate(d);
  const s = new C.Store(d, 'A'), idx = C.buildIndex(d), rent = idx.entries.find(e => e.name === 'Rent');
  const p = s.addPm({ name: 'DKB', ptype: 'bank' });
  s.updateEntry(rent.id, { pmId: p.id, method: 'DKB', provider: 'Hausverwaltung' });
  const r2 = C.buildIndex(d).entryById[rent.id];
  assert.strictEqual(r2.pmId, p.id); assert.strictEqual(r2.provider, 'Hausverwaltung');
  const n = s.splitEntry(rent.id, '2027-01', { amount: 95000 });
  assert.strictEqual(n.pmId, p.id); assert.strictEqual(n.provider, 'Hausverwaltung');
});
t('0.0.2 device edits an entry (drops pmId): the method text still links the payment method', () => {
  const d = doc02(); C.migrate(d);
  const s = new C.Store(d, 'A'), p = s.addPm({ name: 'DKB Konto', ptype: 'bank' });
  const rent = C.buildIndex(d).entries.find(e => e.name === 'Rent');
  s.updateEntry(rent.id, { pmId: p.id, method: 'DKB Konto' });
  const rec = d.records[rent.id]; delete rec.pmId; // what 0.0.2's makeEntry writes
  assert.strictEqual(C.pmOf(C.buildIndex(d), rec).id, p.id);
});
t('helpers: normKey, type guesses, compat name', () => {
  assert.strictEqual(C.normKey('  Giro   Konto '), 'giro konto');
  assert.strictEqual(C.guessPmType('Kreditkarte'), 'card');
  assert.strictEqual(C.guessPmType('Bar'), 'cash');
  assert.strictEqual(C.guessCredType('Sparkasse'), 'institution');
  assert.strictEqual(C.guessCredType('Max (friend)'), 'person');
  assert.strictEqual(C.debtCompatName('Laura', 'Vacation'), 'Laura · Vacation');
  assert.strictEqual(C.debtCompatName('Laura', ''), 'Laura');
});
t('merge with records unknown to 0.0.2 stays deterministic', () => {
  const a = doc02(); C.migrate(a);
  const sa = new C.Store(a, 'A'); sa.addBill({ month: '2026-11', provider: 'X', amount: 100 });
  const b = JSON.parse(JSON.stringify(a)); const sb = new C.Store(b, 'B');
  const bill = C.buildIndex(a).bills[0];
  sa.setBillStatus(bill.id, '2026-11', { paid: true }); sb.setBillStatus(bill.id, '2026-11', { paid: false, note: 'later' });
  const ab = C.mergeDocs(a, b).doc, ba = C.mergeDocs(b, a).doc;
  assert.strictEqual(JSON.stringify(ab.records['bst|' + bill.id + '|2026-11']), JSON.stringify(ba.records['bst|' + bill.id + '|2026-11']));
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
