// Browser test + screenshots of the built UI (mock bridge): node tests/ui-browser.js [outdir]
// Needs puppeteer-core (PUPPETEER_CORE, default: node resolution) and Chrome/Chromium (CHROME).
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const puppeteer = require(process.env.PUPPETEER_CORE || 'puppeteer-core');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const OUT = process.argv[2] || path.join(__dirname, '..', 'build', 'shots');
const URL = 'file://' + path.join(__dirname, '..', 'build', 'web', 'index.html');
const C = require('../web/core.js');
const { seed } = require('./sample-data.js');
let pass = 0, fail = 0;
const check = (n, c, x) => { if (c) { pass++; console.log('ok   ' + n); } else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const NB = '\u00a0';

function legacyDoc() { // v0.0.1 data (items + monthly values) for the current month: the app must migrate it
  const s = new C.Store(null, 'olddevice', () => Date.now() - 86400000);
  seed(C, s, C.currentMonth());
  const d = s.doc; d.schema = 1; return JSON.stringify(d);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'] });
  { // 0.0.2 data (payment-method texts, flat debts) opened in 0.0.3
    const p = await b.newPage(); await p.setViewport({ width: 1280, height: 820 });
    const errors = []; p.on('pageerror', e => errors.push(String(e)));
    await p.goto(URL); await p.evaluate(d => { localStorage.clear(); localStorage.setItem('mc.doc', d); }, JSON.stringify(require('./fixtures/doc-0.0.2.json'))); await p.goto(URL);
    await wait(1600);
    await p.click('[data-tab="pm"]'); await wait(250);
    const names = await p.$$eval('[data-pm] b', l => l.map(x => x.textContent).join(','));
    check('0.0.2 data: method texts became 4 payment methods', names === 'Bargeld,Girokonto,PayPal,Visa Karte', names);
    await p.click('[data-tab="rec"]'); await wait(250);
    const rentId = await p.evaluate(() => MCApp.state.idx.entries.find(x => x.name === 'Rent').id);
    await p.click(`[data-edit="${rentId}"]`); await wait(200);
    const sel = await p.$eval('#f-pm', e => e.options[e.selectedIndex].text);
    check('0.0.2 data: entry pop-up shows the linked payment method', sel.indexOf('Girokonto') === 0, sel);
    await p.keyboard.press('Escape');
    await p.click('[data-tab="debts"]'); await wait(250);
    check('0.0.2 data: each debt shown under its own creditor', (await p.$$('[data-credcard]')).length === 3);
    const sch = await p.evaluate(() => JSON.parse(localStorage.getItem('mc.doc')).schema);
    check('0.0.2 data: saved as schema 3', sch === 3, sch);
    check('0.0.2 data: no JS errors', errors.length === 0, errors);
    await p.close();
  }
  for (const [mode, vp] of [['desktop', { width: 1280, height: 820 }], ['mobile', { width: 412, height: 915, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }]]) {
    const p = await b.newPage(); await p.setViewport(vp);
    const errors = []; p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    const shot = async name => { await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.remove(); }); return p.screenshot({ path: path.join(OUT, mode + '-' + name + '.png') }); };
    const txt = sel => p.$eval(sel, e => e.textContent);
    const tap = async sel => { await p.$eval(sel, e => { e.scrollIntoView({ block: 'center' }); e.click(); }); await wait(120); };
    await p.goto(URL); await p.evaluate(d => { localStorage.clear(); localStorage.setItem('mc.doc', d); }, legacyDoc()); await p.goto(URL);
    await wait(1600);
    // 1. dashboard first, German by default, v0.0.1 data migrated
    check(mode + ': dashboard is the first view (German)', (await txt('.pagehead h1')) === 'Dashboard' && (await p.$eval('[data-tab="rec"]', e => e.textContent.trim())) === 'Fixposten');
    check(mode + ': migrated v0.0.1 data gives the same surplus', (await txt('#surplus')) === '718,02' + NB + '€', await txt('#surplus'));
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('mc.doc')).schema);
    check(mode + ': migrated document saved as schema 3', saved === 3, saved);
    check(mode + ': dashboard lists creditors, bills and quick access', (await p.$$('.quick .qbtn')).length === 8 && (await p.$$('[data-credgo]')).length === 3 && !!(await p.$('#dash-open')));
    await shot('1-dashboard');
    // 2. months: view + debt payments only
    await p.click('[data-tab="month"]'); await wait(250);
    check(mode + ': months has no add buttons for items', (await p.$$('[data-additem], [data-add]')).length === 0);
    const setPay = async v => { await p.evaluate(() => { const e = document.querySelector('[data-pay]'); e.focus(); e.value = ''; }); await p.type('[data-pay]', v); await p.keyboard.press('Enter'); await wait(250); };
    await setPay('1.000,50');
    check(mode + ': payment 1.000,50 updates surplus (shortfall)', (await txt('#surplus')) === '-32,48' + NB + '€', await txt('#surplus'));
    await setPay('12,345');
    check(mode + ': invalid amount flagged', await p.$eval('[data-pay]', e => e.classList.contains('err')));
    await setPay('250');
    check(mode + ': back to 250', (await txt('#surplus')) === '718,02' + NB + '€');
    await shot('2-months');
    await p.click('[data-a="mnext"]'); await wait(200);
    check(mode + ': next month from recurring entries (+ one-off, borrowed cash)', (await txt('#surplus')) === '698,01' + NB + '€', await txt('#surplus'));
    await p.click('[data-entry]'); await wait(200);
    check(mode + ': month row opens read-only details', !!(await p.$('#ed-edit')) && !(await p.$('#f-ok')));
    await shot('3-month-detail');
    await p.keyboard.press('Escape'); await wait(100);
    check(mode + ': Escape closes the pop-up', !(await p.$('#modal')));
    await p.click('[data-a="mprev"]'); await wait(100);
    // 3. recurring
    await p.click('[data-tab="rec"]'); await wait(250);
    const n0 = (await p.$$('[data-edit]')).length;
    check(mode + ': recurring lists the 10 migrated entries', n0 === 10, n0);
    await shot('4-recurring');
    await p.click('[data-add="sub"]'); await wait(250);
    await p.type('#f-name', 'Fitnessstudio'); await p.type('#f-amt', '29,90');
    await tap('#f-cyc button[data-v="custom"]');
    await p.evaluate(() => { const e = document.getElementById('f-every'); e.value = '2'; e.dispatchEvent(new Event('input')); document.getElementById('f-unit').value = 'w'; document.getElementById('f-unit').dispatchEvent(new Event('change')); });
    await tap('#f-end button[data-v="count"]');
    await p.evaluate(() => { const e = document.getElementById('f-count'); e.value = '6'; e.dispatchEvent(new Event('input')); });
    await p.type('#f-scat', 'Fitness'); await p.select('#f-pm', '__new'); await p.type('#f-pm-new', 'Girokonto'); await p.type('#f-prov', 'FitX'); await p.type('#f-note', 'Vertrag bis Juni');
    await wait(150);
    const pv = await txt('#f-preview');
    check(mode + ': schedule preview shows next charges', pv.indexOf('Abbuchungen:') === 0 && pv.indexOf('letzte am') > 0, pv);
    await shot('5-subscription-popup');
    // click outside: must stay open
    await p.mouse.click(3, 3); await wait(150);
    await p.evaluate(() => { const m = document.getElementById('modal'); if (m) m.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    await wait(150);
    check(mode + ': click outside does not close the pop-up', !!(await p.$('#modal')));
    await p.click('#f-ok'); await wait(300);
    check(mode + ': confirming saves and closes', !(await p.$('#modal')) && (await p.$$('[data-edit]')).length === 11);
    const gym = await p.evaluate(() => { const S = MCApp.state, e = S.idx.entries.find(x => x.name === 'Fitnessstudio'); return e && [e.sched.unit, e.sched.every, e.end.type, e.end.count, e.cat, e.method, e.amount, e.provider, S.idx.pmById[e.pmId] && S.idx.pmById[e.pmId].name].join('|'); });
    check(mode + ': subscription stored with custom schedule, provider and new payment method', gym === 'w|2|count|6|Fitness|Girokonto|2990|FitX|Girokonto', gym);
    // edit an entry from a month on (rent +50 €) keeps earlier months
    const rentId = await p.evaluate(() => MCApp.state.idx.entries.find(x => x.name === 'Rent').id);
    await tap(`[data-edit="${rentId}"]`); await wait(200);
    check(mode + ': edit shows the delete button', !!(await p.$('#f-del')));
    await p.keyboard.press('Escape'); await wait(100);
    // 4. debts grouped by creditor (0.0.3)
    await p.click('[data-tab="debts"]'); await wait(300);
    check(mode + ': every migrated debt is its own creditor', (await p.$$('[data-credcard]')).length === 3);
    await p.click('[data-a="addcred"]'); await wait(200);
    await p.type('#c-name', 'Laura'); await p.click('#c-ok'); await wait(300);
    check(mode + ': new creditor opens "add debt" for it', !!(await p.$('#d-label')) && (await p.$eval('#d-cred', e => e.options[e.selectedIndex].text)).indexOf('Laura') === 0);
    await p.type('#d-label', 'Urlaub'); await p.type('#d-amt', '300'); await p.click('#d-ok'); await wait(300);
    const laura = await p.evaluate(() => MCApp.state.idx.creds.find(c => c.name === 'Laura').id);
    await tap(`[data-adddebtc="${laura}"]`); await wait(200);
    await p.type('#d-label', 'Miete'); await p.type('#d-amt', '400'); await p.click('#d-ok'); await wait(300);
    const maxId = await p.evaluate(() => MCApp.state.idx.debts.find(d => d.name === 'Max (friend)').id);
    await tap(`[data-debt="${maxId}"]`); await wait(200);
    await p.select('#d-cred', laura); await p.click('#d-ok'); await wait(300);
    const lc = await p.evaluate(id => { const c = document.querySelector(`[data-credcard="${id}"]`); return [c.querySelectorAll('.subdebt').length, c.querySelector('.credtotal').textContent]; }, laura);
    check(mode + ': Laura groups 3 debts with one total', lc[0] === 3 && lc[1] === '1.400,00' + NB + '€', lc);
    check(mode + ': emptied migrated creditor is hidden', (await p.$$('[data-credcard]')).length === 3);
    check(mode + ': moved debt keeps its own balance', await p.evaluate(id => MCApp.state.idx.debtCred[id], maxId) === laura);
    await p.evaluate(() => { document.getElementById('main').scrollTop = 0; }); await shot('6-debts');
    // payment methods (0.0.3)
    await p.click('[data-tab="pm"]'); await wait(250);
    await p.click('[data-a="addpm"]'); await wait(200); await p.type('#p-name', 'Visa Karte'); await tap('#p-type button[data-v="card"]'); await p.click('#p-ok'); await wait(300);
    check(mode + ': payment methods list (new + created from the pop-up)', (await p.$$('[data-pm]')).length === 2);
    await shot('6b-payment-methods');
    await p.click('[data-tab="month"]'); await wait(250);
    const bankId = await p.evaluate(() => MCApp.state.idx.debts.find(d => d.name === 'Bank loan').id);
    const visa = await p.evaluate(() => MCApp.state.idx.pms.find(x => x.name === 'Visa Karte').id);
    await p.select(`[data-paypm="${bankId}"]`, visa); await wait(250);
    check(mode + ': debt payment "paid with" stored', await p.evaluate((b, m) => { const S = MCApp.state; return S.idx.pays[b].find(x => x.month === S.month).pmId === m; }, bankId, visa));
    // bills (0.0.3)
    await p.click('[data-tab="bills"]'); await wait(300);
    const nb = (await p.$$('.billrow')).length;
    check(mode + ': bills list all living costs and subscriptions of the month, all open (red)', nb === 8 && (await p.$$('.billtog.open')).length === 8, nb);
    await p.click('[data-a="addbill"]'); await wait(200);
    await p.type('#bl-prov', 'Telekom'); await p.type('#bl-name', 'Internet'); await p.type('#bl-amt', '39,99'); await p.select('#bl-pm', visa);
    await shot('7c-bill-popup');
    await p.click('#bl-ok'); await wait(300);
    check(mode + ': manual bill added', (await p.$$('.billrow')).length === 9);
    const tg = await p.$$('.billtog.open'); await tg[0].click(); await wait(250);
    const tg2 = await p.$$('.billtog.open'); await tg2[0].click(); await wait(250);
    check(mode + ': ticking turns bills green and updates the totals', (await p.$$('.billtog.paid')).length === 2 && (await txt('#bills-paid')) !== '0,00' + NB + '€', await txt('#bills-paid'));
    await shot('7b-bills');
    await p.select('#b-prov', 'Telekom'); await wait(250);
    check(mode + ': provider filter', (await p.$$('.billrow')).length === 1 && (await txt('#bills-open')) === '39,99' + NB + '€');
    await p.select('#b-prov', ''); await wait(200);
    const pd = await p.$$('.billtog.paid'); await pd[0].click(); await wait(250);
    check(mode + ': ticking again marks it open', (await p.$$('.billtog.paid')).length === 1);
    // overview, sync
    for (const [tab, name] of [['overview', '7-overview'], ['sync', '8-sync']]) {
      await p.click(`[data-tab="${tab}"]`); await wait(300); await shot(name);
    }
    await p.click('[data-a="pairshow"]'); await wait(400);
    check(mode + ': pairing dialog shows QR', !!(await p.$('svg.qr')));
    await p.keyboard.press('Escape'); await wait(100);
    await p.click('[data-a="suite"]'); await wait(250);
    const apps = await p.$$eval('.applist .row', r => r.length);
    check(mode + ': MYSUITE tag opens the app list', apps >= 9, apps);
    check(mode + ': MYSUITE tag shows v0.0.3', (await txt('.tag')).indexOf('MYCASH v0.0.3') >= 0);
    await p.keyboard.press('Escape'); await wait(100);
    // 5. settings: German and English
    await p.click('#cogbtn'); await wait(250);
    check(mode + ': cog opens settings', (await txt('#modal h3')).indexOf('Einstellungen') >= 0);
    await shot('9-settings-de');
    await p.click('#s-lang button[data-v="en"]'); await wait(300);
    check(mode + ': language switches to English at once', (await txt('#modal h3')).indexOf('Settings') >= 0 && (await p.$eval('[data-tab="rec"]', e => e.textContent.trim())) === 'Recurring');
    await shot('10-settings-en');
    await tap('[data-st="data"]'); await shot('10b-settings-data-en');
    await tap('[data-st="about"]');
    check(mode + ': settings has General, Data, Apps and About', (await p.$$('[data-st]')).length === 4 && (await txt('.setbody')).indexOf('MYCASH v0.0.3') >= 0);
    await p.keyboard.press('Escape'); await wait(100);
    await p.click('[data-tab="dash"]'); await wait(200); await shot('11-dashboard-en');
    await p.click('[data-tab="rec"]'); await wait(200);
    await p.click('[data-add="cost"]'); await wait(200); await shot('12-cost-popup-en');
    await p.keyboard.press('Escape'); await wait(100);
    const prefs = await p.evaluate(() => localStorage.getItem('mc.prefs'));
    check(mode + ': language persisted', prefs && JSON.parse(prefs).lang === 'en', prefs);
    await p.reload(); await wait(1600);
    check(mode + ': English after reload', (await txt('.pagehead h1')) === 'Dashboard' && (await p.$eval('[data-tab="month"]', e => e.textContent.trim())) === 'Months');
    await p.click('#cogbtn'); await wait(200); await p.click('#s-lang button[data-v="de"]'); await wait(200); await p.keyboard.press('Escape'); await wait(100);
    // 6. PDF export (month: landscape, overview: portrait)
    await p.evaluate(() => { window.MC_PDFS = []; window.MC_PDF_CAPTURE = (n, b) => window.MC_PDFS.push([n, b]); });
    await p.click('[data-tab="month"]'); await wait(200);
    await p.click('[data-a="pdfmonth"]'); await wait(200);
    await shot('13-pdf-dialog');
    await p.click('#x-or button[data-v="landscape"]'); await p.click('#x-ok'); await wait(400);
    check(mode + ': PDF saved message', (await txt('#modal h3')).indexOf('PDF gespeichert') >= 0);
    await p.keyboard.press('Escape');
    await p.click('[data-tab="overview"]'); await wait(200);
    await p.click('[data-a="pdfoverview"]'); await wait(200);
    await p.click('#x-or button[data-v="portrait"]'); await p.click('#x-ok'); await wait(400); await p.keyboard.press('Escape');
    await p.click('[data-tab="bills"]'); await wait(200);
    await p.click('[data-a="pdfbills"]'); await wait(200);
    await tap('#x-per button[data-v="range"]'); await p.select('#x-from', await p.evaluate(() => MCApp.state.billMonth)); await p.select('#x-to', await p.evaluate(() => MCApp.state.billMonth));
    await p.click('#x-or button[data-v="landscape"]'); await shot('13b-pdf-bills-dialog');
    await p.click('#x-ok'); await wait(400); await p.keyboard.press('Escape');
    await p.click('[data-tab="debts"]'); await wait(200);
    await tap(`[data-credpdf="${laura}"]`); await wait(200);
    await p.click('#x-or button[data-v="portrait"]'); await p.click('#x-ok'); await wait(400); await p.keyboard.press('Escape');
    const pdfs = await p.evaluate(() => window.MC_PDFS);
    const PN = [['month', 'landscape'], ['overview', 'portrait'], ['bills', 'landscape'], ['creditor', 'portrait']];
    check(mode + ': four PDFs produced', pdfs.length === 4, pdfs.map(x => x[0]));
    const ptext = {};
    pdfs.forEach(([name, b64], i) => {
      const [kind, or] = PN[i] || ['x', 'portrait'];
      const f = path.join(OUT, mode + '-' + kind + '.pdf'), buf = Buffer.from(b64, 'base64');
      fs.writeFileSync(f, buf);
      let info = '';
      try { info = cp.execFileSync('pdfinfo', [f]).toString(); } catch (e) { info = 'ERR ' + e.message; }
      check(mode + ': ' + name + ' is a valid A4 PDF (' + or + ')', buf.slice(0, 5).toString() === '%PDF-' && info.indexOf(or === 'portrait' ? '595.28 x 841.89' : '841.89 x 595.28') >= 0, info.split('\n').filter(l => /Pages|Page size/.test(l)));
      try { cp.execFileSync('pdftoppm', ['-png', '-r', '80', '-f', '1', '-l', '1', f, path.join(OUT, mode + '-14-pdf-' + kind)]); } catch (e) {}
      ptext[kind] = cp.execFileSync('pdftotext', ['-layout', f, '-']).toString();
    });
    const text = ptext.month || '';
    check(mode + ': month PDF has the tables and the MYCASH mark', text.indexOf('Monatsbericht') >= 0 && text.indexOf('MYCASH') >= 0 && text.indexOf('Miete') >= 0 && text.indexOf('Exportiert am') >= 0 && text.indexOf('Überschuss') >= 0 && text.indexOf('Fitnessstudio') >= 0 && text.indexOf('Weitere Rechnungen') >= 0 && text.indexOf('Visa Karte') >= 0, text.slice(0, 300));
    const bt = ptext.bills || '';
    check(mode + ': bills PDF lists paid/open, amounts, provider and payment method', bt.indexOf('Rechnungen – Alle Anbieter') >= 0 && bt.indexOf('Bezahlt') >= 0 && bt.indexOf('Offen') >= 0 && bt.indexOf('Öffnen') < 0 && bt.indexOf('Telekom') >= 0 && bt.indexOf('39,99') >= 0 && bt.indexOf('Visa Karte') >= 0 && bt.indexOf('Exportiert am') >= 0, bt.slice(0, 600));
    const ct = ptext.creditor || '';
    check(mode + ': creditor PDF lists every debt of Laura with history and total', ct.indexOf('Schuldenaufstellung – Laura') >= 0 && ct.indexOf('Urlaub') >= 0 && ct.indexOf('Miete') >= 0 && ct.indexOf('Max (friend)') >= 0 && ct.indexOf('Startbetrag') >= 0 && ct.indexOf('1.400,00') >= 0 && ct.indexOf('Geliehen') >= 0, ct.slice(0, 600));
    const ot = ptext.overview || '';
    check(mode + ': overview PDF groups debts by creditor', ot.indexOf('Gläubiger / Schuld') >= 0 && ot.indexOf('Laura') >= 0 && ot.indexOf('Zahlungen je Gläubiger') >= 0, ot.slice(0, 400));
    // 7. reset all data (two-step confirmation)
    await p.click('#cogbtn'); await wait(200); await tap('[data-st="data"]'); await wait(150); await p.click('#s-reset'); await wait(200);
    check(mode + ': reset needs the checkbox', await p.$eval('#rs-next', e => e.disabled));
    await p.click('#rs-ok1'); await p.click('#rs-next'); await wait(200);
    await p.type('#rs-word', 'loeschen');
    check(mode + ': wrong word keeps the button disabled', await p.$eval('#rs-go', e => e.disabled));
    await p.evaluate(() => { document.getElementById('rs-word').value = ''; }); await p.type('#rs-word', 'LÖSCHEN');
    check(mode + ': the right word enables it', !(await p.$eval('#rs-go', e => e.disabled)));
    await shot('15-reset-confirm');
    await p.click('#rs-go'); await wait(2200);
    const after = await p.evaluate(() => [localStorage.getItem('mc.doc'), localStorage.getItem('mc.prefs'), MCApp.state.idx.entries.length, MCApp.state.idx.debts.length, MCApp.state.idx.pms.length, MCApp.state.idx.creds.length, MCApp.state.idx.bills.length]);
    check(mode + ': reset wiped data and settings', after[1] === null && after.slice(2).every(x => x === 0), after);
    check(mode + ': no JS errors', errors.length === 0, errors);
    await p.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
