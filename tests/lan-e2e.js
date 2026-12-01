// LAN sync end-to-end between real sync nodes (Go desktop node and/or the Android Java node on a JVM),
// with the app's own merge (web/core.js + web/sync.js).
//   node tests/lan-e2e.js go go | go java | java go | java java
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const C = require('../web/core.js'), S = require('../web/sync.js');
const ROOT = path.join(__dirname, '..');
// GO_PEER: built desktop/cmd/mycash-peer binary; JAVA: java 17+; JVMPEER_CP: classpath with the compiled
// android/test/jvmpeer + android/src/.../net classes. See README ("Tests").
const GO_PEER = process.env.GO_PEER || 'mycash-peer';
const JAVA = process.env.JAVA || 'java';
const JCP = process.env.JVMPEER_CP || '';
if (!JCP) { console.error('set JVMPEER_CP (and GO_PEER, JAVA) - see README'); process.exit(2); }

class Device {
  constructor(kind, name, port) {
    this.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mycash-' + kind + '-'));
    const args = ['-dir', this.dir, '-name', name, '-port', String(port)];
    this.p = kind === 'go' ? spawn(GO_PEER, args) : spawn(JAVA, ['-cp', JCP, 'JvmPeer', ...args]);
    this.p.stderr.on('data', d => process.stderr.write('[' + name + '] ' + d));
    this.seq = 0; this.wait = {}; this.events = []; this.buf = '';
    this.ready = new Promise(res => { this.onReady = res; });
    this.p.stdout.on('data', d => {
      this.buf += d; let i;
      while ((i = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, i); this.buf = this.buf.slice(i + 1);
        const m = JSON.parse(line);
        if (m.ev === 'ready') { this.info = m.info; this.onReady(); }
        else if (m.ev) { this.events.push(m.ev); if (m.ev === 'change') this.reload(); }
        else if (this.wait[m.id]) { this.wait[m.id](m.r); delete this.wait[m.id]; }
      }
    });
    this.store = new C.Store(null, name, Date.now);
    this.native = { call: (m, a) => this.call(m, a) };
  }
  call(m, a) { const id = ++this.seq; return new Promise(res => { this.wait[id] = res; this.p.stdin.write(JSON.stringify({ id, m, a: a || [] }) + '\n'); }); }
  async save() { await this.call('save', [JSON.stringify(this.store.doc)]); }
  async reload() { const t = await this.call('load'); const d = C.parseDoc(t); if (d) this.store.doc = C.mergeDocs(this.store.doc, d).doc; }
  sync(peerId) { return S.syncWithPeer(this.native, peerId, () => this.store.doc, d => { this.store.doc = d; return this.save(); }); }
  stop() { this.p.kill(); }
}

let pass = 0, fail = 0;
function check(name, cond, extra) { if (cond) { pass++; console.log('ok   ' + name); } else { fail++; console.log('FAIL ' + name + (extra ? ' ' + JSON.stringify(extra) : '')); } }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const loop = qr => { const p = qr.split(';'); p[1] = '127.0.0.1'; return p.join(';'); };

(async () => {
  const [ka, kb] = [process.argv[2] || 'go', process.argv[3] || 'go'];
  console.log(`# host=${ka} client=${kb}`);
  const base = 48100 + Math.floor(Math.random() * 400) * 2;
  const A = new Device(ka, 'Host-' + ka, base), B = new Device(kb, 'Client-' + kb, base + 1);
  await Promise.all([A.ready, B.ready]);
  check('both nodes listening', A.info.listening && B.info.listening, [A.info, B.info]);
  try {
    const ps = await A.call('pairStart');
    check('QR text has MYCASH1 prefix and 5 parts', ps.qr.startsWith('MYCASH1;') && ps.qr.split(';').length === 5, ps.qr);
    check('QR matrix rendered', ps.matrix.n >= 21 && ps.matrix.rows.length === ps.matrix.n);
    const j = await B.call('pairJoin', [loop(ps.qr)]);
    check('join reaches host', j.ok && j.hostName === 'Host-' + ka, j);
    const st = await A.call('pairStatus');
    check('host shows a 6-digit code after hello', st.state === 'code' && /^\d{6}$/.test(st.code) && st.peerName === 'Client-' + kb, st);
    const bad = await B.call('pairConfirm', [st.code === '123456' ? '654321' : '123456']);
    check('wrong code refused', !bad.ok && bad.error === 'wrong code', bad);
    const ok = await B.call('pairConfirm', [st.code]);
    check('right code pairs', ok.ok && ok.peer && ok.peer.name === 'Host-' + ka, ok);
    const pa = await A.call('peers'), pb = await B.call('peers');
    check('both sides list each other', pa.length === 1 && pb.length === 1 && pa[0].id === B.info.deviceId && pb[0].id === A.info.deviceId, { pa, pb });
    const aId = A.info.deviceId, bId = B.info.deviceId;

    // data on both sides
    const bank = A.store.addDebt('Bank', 500000, '2026-11');
    A.store.setPayment(bank.id, '2026-11', 25000);
    A.store.addItem('income', 'Salary', '', true, '2026-11', 250000);
    await A.save();
    const max = B.store.addDebt('Max', 80000, '2026-11');
    // mixed versions: A writes a v0.0.1 legacy item, B a v0.0.2 recurring entry
    B.store.addEntry({ kind: 'cost', name: 'Rent', amount: 90000, cat: 'Rent', sched: { cyc: 'monthly', start: '2026-11-01', day: 1 }, end: { type: 'none' } });
    await B.save();
    let r = await B.sync(aId);
    check('first sync ok (received + sent)', r.ok && r.received && r.sent, r);
    await sleep(300);
    const mig = d => { const c = JSON.parse(JSON.stringify(d)); C.migrate(c); return C.buildIndex(c); };
    const ia = mig(A.store.doc), ib = mig(B.store.doc);
    check('host got the client data', !!ia.debtById[max.id] && ia.entries.length === 2, { debts: ia.debts.length, entries: ia.entries.length });
    check('client got the host data (legacy item migrated)', !!ib.debtById[bank.id] && ib.entries.length === 2);
    check('both migrate to the same entry ids', ia.entries.map(e => e.id).sort().join() === ib.entries.map(e => e.id).sort().join());
    check('surplus identical on both', C.monthSummary(ia, '2026-11').surplus === C.monthSummary(ib, '2026-11').surplus && C.monthSummary(ia, '2026-11').surplus === 250000 - 90000 - 25000);
    check('host UI was told to reload', A.events.includes('change'));

    // concurrent edit of the same payment: newer wins; deletions travel; reverse direction (host pulls client)
    A.store.setPayment(bank.id, '2026-12', 10000); await A.save();
    await sleep(5);
    B.store.doc = JSON.parse(JSON.stringify(B.store.doc)); B.store.lastTs = Math.max(B.store.lastTs, A.store.lastTs);
    B.store.setPayment(bank.id, '2026-12', 20000); B.store.removeDebt(max.id); await B.save();
    r = await A.sync(bId);
    check('reverse sync (host -> client) ok', r.ok, r);
    await sleep(300);
    const ja = C.buildIndex(A.store.doc), jb = C.buildIndex(B.store.doc);
    check('newer payment wins on both', C.paymentIn(ja, bank.id, '2026-12') === 20000 && C.paymentIn(jb, bank.id, '2026-12') === 20000,
      [C.paymentIn(ja, bank.id, '2026-12'), C.paymentIn(jb, bank.id, '2026-12')]);
    check('deleted debt gone on both', !ja.debtById[max.id] && !jb.debtById[max.id]);
    r = await B.sync(aId);
    check('nothing to do when in sync', r.ok && !r.received && !r.sent, r);
    const pl = await B.call('peers');
    check('last sync time recorded', pl[0].lastSync > 0);

    // conflict retry: host changes between pull and push
    const orig = B.native.call; let once = true;
    B.native = { call: async (m, a) => { if (m === 'push' && once) { once = false; A.store.addDebt('Late', 100, '2026-11'); await A.save(); } return orig.call(B, m, a); } };
    B.store.addDebt('FromB', 100, '2026-11'); await B.save();
    r = await B.sync(aId);
    await sleep(300);
    const ka2 = C.buildIndex(A.store.doc), kb2 = C.buildIndex(B.store.doc);
    check('conflict is retried and both end equal', r.ok && ka2.debts.length === kb2.debts.length && ka2.debts.length === 3, { r, a: ka2.debts.length, b: kb2.debts.length });

    // 0.0.3: payment methods, creditors, bills and bill status travel; B acts like a 0.0.2 device for one edit
    const giro = A.store.addPm({ name: 'Girokonto', ptype: 'bank' });
    const laura = A.store.addCred({ name: 'Laura', ctype: 'person' });
    const vac = A.store.addDebt('Laura · Urlaub', 30000, '2026-11', '', { credId: laura.id, label: 'Urlaub' });
    A.store.setPayment(vac.id, '2026-11', 5000, giro.id);
    const tel = A.store.addBill({ month: '2026-11', provider: 'Telekom', name: 'Internet', amount: 3999, cat: 'Phone & Internet' });
    A.store.setBillStatus(tel.id, '2026-11', { paid: true, paidDate: '2026-11-20', pmId: giro.id });
    await A.save();
    r = await B.sync(aId);
    check('0.0.3 records sync (pm, cred, debt, bill, status)', r.ok, r);
    await sleep(300);
    let ia3 = C.buildIndex(A.store.doc), ib3 = C.buildIndex(B.store.doc);
    const bOf = (ix) => C.billsInMonth(ix, '2026-11').find(x => x.srcId === tel.id);
    check('client sees creditor, sub-debt and payment method', ib3.debtCred[vac.id] === laura.id && ib3.pmById[giro.id] && C.pmOf(ib3, ib3.pays[vac.id][0]).id === giro.id);
    check('client sees the bill as paid', bOf(ib3) && bOf(ib3).paid && bOf(ib3).paidDate === '2026-11-20');
    // a 0.0.2 device edits the debt (patch keeps unknown fields) and writes a payment without pmId
    B.store.patch(vac.id, { name: 'Laura · Urlaub 2026', start: 35000 });
    B.store.put({ id: 'pay|' + vac.id + '|2026-12', type: 'pay', debtId: vac.id, month: '2026-12', amount: 7000 });
    await B.save();
    r = await B.sync(aId);
    await sleep(300);
    ia3 = C.buildIndex(A.store.doc); ib3 = C.buildIndex(B.store.doc);
    check('after a 0.0.2-style edit the debt stays under its creditor on both', r.ok && ia3.debtCred[vac.id] === laura.id && ib3.debtCred[vac.id] === laura.id && ia3.debtById[vac.id].start === 35000);
    check('creditor totals identical on both', JSON.stringify(C.creditorOverview(ia3, '2026-12').groups.map(g => [g.id, g.total])) === JSON.stringify(C.creditorOverview(ib3, '2026-12').groups.map(g => [g.id, g.total])));
    // migrating 0.0.2 data separately on both devices gives the same records (no duplicates after sync)
    const fix = require('./fixtures/doc-0.0.2.json');
    const fa = JSON.parse(JSON.stringify(fix)), fb = JSON.parse(JSON.stringify(fix));
    C.migrate(fa); C.migrate(fb);
    A.store.doc = C.mergeDocs(A.store.doc, fa).doc; await A.save();
    B.store.doc = C.mergeDocs(B.store.doc, fb).doc; await B.save();
    r = await B.sync(aId);
    await sleep(300);
    ia3 = C.buildIndex(A.store.doc); ib3 = C.buildIndex(B.store.doc);
    check('separately migrated 0.0.2 data merges without duplicates', r.ok && ia3.pms.length === ib3.pms.length && ia3.pms.length === 5 && ia3.creds.length === ib3.creds.length && ia3.creds.length === 4, { pa: ia3.pms.map(x => x.name), ca: ia3.creds.map(x => x.name) });

    // unpaired device refused
    await A.call('removePeer', [bId]);
    r = await B.call('pull', [aId]);
    check('removed device can no longer pull', !r.ok && r.error === 'not paired', r);

    // 0.0.2: device-local prefs and "reset all data"
    await B.call('setPrefs', [JSON.stringify({ lang: 'en', pdfOrientation: 'landscape' })]);
    const pf = JSON.parse((await B.call('prefs')) || '{}');
    check('prefs round trip', pf && pf.lang === 'en' && pf.pdfOrientation === 'landscape', pf);
    const rs = await B.call('reset');
    const after = await B.call('info'), ld = await B.call('load'), pr2 = await B.call('peers'), pf2 = await B.call('prefs');
    check('reset wipes data, prefs, pairings and makes a new device id', rs.ok && after.deviceId !== bId && (!ld || Object.keys(C.parseDoc(ld).records).length === 0) && pr2.length === 0 && !(pf2 && pf2.lang), { rs, after, ld: (ld || '').slice(0, 80), pr2, pf2 });
  } catch (e) { fail++; console.log('FAIL exception ' + e.stack); }
  A.stop(); B.stop();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
