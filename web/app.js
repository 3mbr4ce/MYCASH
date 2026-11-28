/* MYCASH UI (shared by Android and Windows). Plain DOM, re-rendered on every change.
 * 0.0.2: Dashboard, Months (view + debt payments), Recurring entries, Debts, Overview, Sync, Settings (EN/DE, reset),
 * PDF export, pop-ups that only close via Escape/back or their buttons. */
(function () {
  'use strict';
  var C = window.MCCore, N = window.MCN, I = window.MCI18n, VERSION = '0.0.2';
  var S = {
    store: null, idx: null, info: null, peers: [], view: 'dash', month: C.currentMonth(),
    layout: 'mobile', syncing: {}, lastSyncMsg: '', modal: null, lang: 'de', prefs: {}, showEnded: false
  };
  var T = function (s, v) { return I.t(S.lang, s, v); };

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function eur(c, o) { return C.formatMoney(c, o); }
  var ICONS = {
    home: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    sync: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    up: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    down: '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    phone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    min: '<path d="M5 12h14"/>', max: '<rect width="16" height="16" x="4" y="4" rx="1"/>',
    wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
    cog: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>'
  };
  function ic(n, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24">' + (ICONS[n] || '') + '</svg>'; }
  function appIcon(letters, cls) {
    var fs = letters.length > 2 ? 330 : 420;
    return '<svg class="' + (cls || 'appicon') + '" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="224" fill="#121214"/>' +
      '<text x="512" y="560" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, Segoe UI, Roboto, Arial, sans-serif" font-weight="700" font-size="' + fs + '" fill="#F2F3F5">' + esc(letters) + '</text>' +
      '<circle cx="820" cy="204" r="72" fill="#8be5f3"/></svg>';
  }
  function tagHTML() { return '<b>MYSUITE</b> · MYCASH v' + VERSION; }
  function toast(msg, bad) {
    var t = $('#toast'); if (t) t.remove();
    t = document.createElement('div'); t.id = 'toast'; if (bad) t.className = 'bad'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { if (t.parentNode) t.remove(); }, 3200);
  }
  function xBtn() { return '<button class="btn ghost icon x" data-a="close" title="' + esc(T('Close (Esc)')) + '">' + ic('x') + '</button>'; }
  function confirmBox(text, yes, cb, back) {
    openModal('<h3>' + esc(text) + '</h3><div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary danger-b" id="cy">' + esc(yes) + '</button></div>', back);
    $('#cy').onclick = function () { S.modal = null; closeModal(); cb(); };
  }

  // ---------- language-aware labels ----------
  function monthName(m) { return I.months(S.lang)[m - 1]; }
  function monthLabel(k, short) { var y = k.slice(0, 4), m = parseInt(k.slice(5, 7), 10), n = monthName(m); return (short ? I.short(S.lang, m) : n) + ' ' + y; }
  function fdate(d, short) { return C.formatDate(d, short); }
  function catLabel(c) { return c ? T(c) : ''; }
  function kindLabel(k) { return k === 'income' ? T('Income') : k === 'sub' ? T('Subscription') : T('Living cost'); }
  function kindTitle(k) { return k === 'income' ? T('Income') : k === 'sub' ? T('Subscriptions') : T('Living costs'); }
  function errText(e) { return T(e || 'Invalid amount'); }
  /** "Monthly on day 5", "Every 2 weeks", ... */
  function schedText(e) {
    var sc = C.normSched(e.sched), d = sc.last ? T('the last day') : T('day {d}', { d: sc.day });
    if (sc.cyc === 'once') return T('One-off on {d}', { d: fdate(sc.start) });
    if (sc.unit === 'w') return sc.every === 1 ? T('Weekly') : T('Every {n} weeks', { n: sc.every });
    if (sc.unit === 'd') return sc.every === 1 ? T('Daily') : T('Every {n} days', { n: sc.every });
    if (sc.every === 1) return T('Monthly on {d}', { d: d });
    if (sc.every === 12) { var f = C.firstOccurrence(e) || sc.start; return T('Yearly on {d}', { d: fdate(f, true) }); }
    return T('Every {n} months on {d}', { n: sc.every, d: d });
  }
  function endText(e) {
    var en = C.normEnd(e.end), sc = C.normSched(e.sched), last = C.lastOccurrence(e);
    if (sc.cyc === 'once') return '';
    if (en.type === 'none') return T('no end date');
    if (en.type === 'count') return T('{n} charges, last on {d}', { n: en.count, d: last ? fdate(last) : '–' });
    if (en.type === 'months') return T('for {n} months', { n: en.months }) + (last ? ' · ' + T('last on {d}', { d: fdate(last) }) : '');
    return T('until {d}', { d: fdate(en.date) });
  }
  function datesText(dates) {
    if (dates.length === 1) return T('on {d}', { d: fdate(dates[0], true) });
    return dates.length + '× · ' + dates.map(function (d) { return fdate(d, true); }).join(', ');
  }

  // ---------- data ----------
  function reindex() { S.idx = C.buildIndex(S.store.doc); }
  var saveTimer = null;
  function commit() { // after every change: recompute, re-render, save
    reindex(); render();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 150);
  }
  function saveNow() { clearTimeout(saveTimer); saveTimer = null; return N.call('save', [JSON.stringify(S.store.doc)]).then(function (r) { if (!r || !r.ok) toast(T('Could not save') + ': ' + ((r && r.error) || '?'), true); }); }
  function useDoc(d) { // every document that comes in (start, sync, peer push) is migrated first
    var changed = C.migrate(d) > 0;
    S.store = new C.Store(d, S.info.deviceId); reindex();
    return changed;
  }
  function reloadFromNative() { // a paired device replaced our file: merge it in (never drop local edits)
    return N.call('load').then(function (t) {
      var d = C.parseDoc(t); if (!d) return;
      var m = C.mergeDocs(S.store.doc, d), mig = C.migrate(m.doc) > 0;
      if (m.localChanged || mig) { S.store = new C.Store(m.doc, S.info.deviceId); reindex(); render(); }
      if (m.remoteChanged || mig) saveNow();
    });
  }
  function savePrefs() { return N.call('setPrefs', [JSON.stringify(S.prefs)]); }

  // ---------- layout ----------
  function tabs() {
    return [['dash', T('Dashboard'), 'home'], ['month', T('Months'), 'calendar'], ['rec', T('Recurring'), 'repeat'], ['debts', T('Debts'), 'wallet'],
      ['overview', T('Overview'), 'chart'], ['sync', T('Sync'), 'sync']];
  }
  function render() {
    var app = $('#app'); if (!app || !S.store) return;
    var sc = $('#main') ? $('#main').scrollTop : 0, focusId = document.activeElement && document.activeElement.id;
    document.body.className = S.layout;
    document.documentElement.lang = S.lang;
    var V = { dash: viewDash, month: viewMonth, rec: viewRec, debts: viewDebts, overview: viewOverview, sync: viewSync }[S.view] || viewDash;
    var body = V(), html = '', TB = tabs();
    var cog = '<button class="cog" data-a="settings" id="cogbtn" title="' + esc(T('Settings')) + '" aria-label="' + esc(T('Settings')) + '">' + ic('cog') + '</button>';
    if (S.layout === 'desktop') {
      html += '<div class="topbar" id="tb"><div class="brand">' + appIcon('C$', 'logo') + 'MYCASH</div><div class="tabs">';
      TB.forEach(function (t) { html += '<button class="tab' + (S.view === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2]) + esc(t[1]) + '</button>'; });
      html += '</div><div class="drag" id="drag"></div>';
      if (N.platform === 'windows') html += '<div class="winbtns"><button data-win="min" title="' + esc(T('Minimize')) + '">' + ic('min') + '</button><button data-win="max" title="' + esc(T('Maximize')) + '">' + ic('max') + '</button><button class="close" data-win="close" title="' + esc(T('Close')) + '">' + ic('x') + '</button></div>';
      html += '</div><div id="main"><div class="page">' + body + '</div></div>';
      html += '<div class="footer"><button class="tag" data-a="suite">' + tagHTML() + '</button><span class="grow"></span><span>' + esc(syncFooter()) + '</span>' + cog + '</div>';
      if (N.platform === 'windows') ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'].forEach(function (e) { html += '<div class="edge ' + e + '" data-edge="' + e + '"></div>'; });
    } else {
      html += '<div id="main"><div class="page">' + body + '</div></div>';
      html += '<div class="bottomnav">';
      TB.forEach(function (t) { html += '<button class="' + (S.view === t[0] ? 'on' : '') + '" data-tab="' + t[0] + '">' + ic(t[2]) + '<span>' + esc(t[1]) + '</span></button>'; });
      html += '</div><div class="tagrow"><span class="grow"></span><button class="tag" data-a="suite">' + tagHTML() + '</button><span class="grow right">' + cog + '</span></div>';
    }
    app.innerHTML = html;
    $('#main').scrollTop = sc;
    if (focusId && document.getElementById(focusId) && !$('#modal')) { var el = document.getElementById(focusId); el.focus(); }
    bindPage();
  }
  function syncFooter() {
    if (!S.info) return '';
    var n = S.peers.length;
    if (!S.info.listening) return T('Sync off') + ': ' + (S.info.listenError || T('port in use'));
    return n ? (n === 1 ? T('1 paired device') : T('{n} paired devices', { n: n })) + (S.lastSyncMsg ? ' · ' + S.lastSyncMsg : '') : T('No paired devices');
  }
  function monthSwitcher() {
    var cur = C.currentMonth();
    return '<div class="monthsw"><button class="btn ghost icon" data-a="mprev" title="' + esc(T('Previous month')) + '">' + ic('left') + '</button>' +
      '<span class="lbl">' + esc(monthLabel(S.month)) + '</span>' +
      '<button class="btn ghost icon" data-a="mnext" title="' + esc(T('Next month')) + '">' + ic('right') + '</button>' +
      (S.month !== cur ? '<button class="btn small" data-a="mtoday">' + esc(T('Today')) + '</button>' : '') + '</div>';
  }
  function sumRow(label, v, sign) {
    return '<div class="row"><span class="name muted">' + esc(label) + '</span><span class="num">' + (v ? sign + ' ' : '') + eur(v) + '</span></div>';
  }
  function surplusCard(s, title) {
    var t = s.totals, neg = s.surplus < 0;
    return '<div class="card bar ' + (neg ? 'bad' : 'good') + '"><h2>' + (neg ? ic('alert') + esc(T('Shortfall')) : ic('check') + esc(T('Surplus'))) + (title ? '<span class="sum muted small">' + esc(title) + '</span>' : '') + '</h2>' +
      '<div class="big num ' + (neg ? 'bad-t' : 'good-t') + '" id="surplus">' + eur(s.surplus) + '</div>' +
      '<div class="muted small">' + esc(neg ? T('Your planned spending is higher than your income this month.') : T('Left over after income, costs, subscriptions and debt payments.')) + '</div>' +
      '<div class="sumrows" style="margin-top:12px">' +
      sumRow(T('Income'), t.income, '+') + (t.borrowedCash ? sumRow(T('Borrowed cash'), t.borrowedCash, '+') : '') +
      sumRow(T('Living costs'), t.costs, '-') + sumRow(T('Subscriptions'), t.subs, '-') + sumRow(T('Debt payments'), t.payments, '-') +
      '<div class="row total"><span class="name">' + esc(neg ? T('Shortfall') : T('Surplus')) + '</span><span class="num ' + (neg ? 'bad-t' : 'good-t') + '">' + eur(s.surplus) + '</span></div></div></div>';
  }

  // ---------- dashboard ----------
  function viewDash() {
    var cur = C.currentMonth(), td = C.today(), s = C.monthSummary(S.idx, cur), ov = C.debtOverview(S.idx, cur);
    var h = '<div class="pagehead"><h1>' + esc(T('Dashboard')) + '</h1><span class="muted">' + esc(monthLabel(cur)) + '</span></div>';
    var month = surplusCard(s, monthLabel(cur));
    var open = ov.rows.filter(function (r) { return r.status === 'open'; });
    var debts = '<div class="card"><h2>' + ic('wallet') + esc(T('Remaining debt')) + '<span class="sum num">' + eur(ov.total) + '</span></h2>';
    if (!ov.rows.length) debts += '<div class="muted small">' + esc(T('No debts yet.')) + '</div>';
    else debts += '<div class="muted small" style="margin-bottom:4px">' + esc(T('{a} open of {b} · end of {m}', { a: open.length, b: ov.rows.length, m: monthLabel(cur) })) + '</div>';
    ov.rows.forEach(function (r) {
      var base = r.debt.start + r.borrowed, pct = base > 0 ? Math.max(0, Math.min(100, Math.round(100 * (base - r.remaining) / base))) : 100;
      debts += '<div class="row click" data-debt="' + esc(r.debt.id) + '"><span class="name">' + esc(r.debt.name) +
        '<div class="progress"><div style="width:' + pct + '%"></div></div></span><span class="num' + (r.status === 'paid' ? ' good-t' : '') + '">' + (r.status === 'paid' ? esc(T('Paid off')) : eur(r.remaining)) + '</span></div>';
    });
    debts += '</div>';
    var up = C.upcoming(S.idx, td, 30, ['cost', 'sub', 'income']).slice(0, 8);
    var next = '<div class="card"><h2>' + ic('clock') + esc(T('Next 30 days')) + '</h2>';
    if (!up.length) next += '<div class="muted small">' + esc(T('No charges in the next 30 days.')) + ' <button class="btn small" data-tab="rec">' + esc(T('Add recurring entries')) + '</button></div>';
    up.forEach(function (u) {
      var inc = u.entry.kind === 'income';
      next += '<div class="row click" data-entry="' + esc(u.entry.id) + '"><span class="datebadge">' + esc(fdate(u.date, true)) + '</span><span class="name">' + esc(u.entry.name) + '<span class="sub">' + esc(kindLabel(u.entry.kind)) + (u.date === td ? ' · ' + esc(T('today')) : '') + '</span></span><span class="num ' + (inc ? 'good-t' : '') + '">' + (inc ? '+' : '-') + ' ' + eur(u.amount) + '</span></div>';
    });
    next += '</div>';
    var qa = [['rec', 'repeat', T('Recurring')], ['month', 'calendar', T('Months')], ['debts', 'wallet', T('Debts')], ['overview', 'chart', T('Overview')],
      ['a:pdf', 'file', T('PDF export')], ['sync', 'sync', T('Sync')], ['a:settings', 'cog', T('Settings')], ['a:addentry', 'plus', T('New entry')]];
    var quick = '<div class="card"><h2>' + ic('home') + esc(T('Quick access')) + '</h2><div class="quick">';
    qa.forEach(function (q) {
      var attr = q[0].slice(0, 2) === 'a:' ? 'data-a="' + q[0].slice(2) + '"' : 'data-tab="' + q[0] + '"';
      quick += '<button class="qbtn" ' + attr + '>' + ic(q[1]) + '<span>' + esc(q[2]) + '</span></button>';
    });
    quick += '</div></div>';
    if (S.layout === 'desktop') return h + '<div class="grid two"><div class="col">' + month + quick + '</div><div class="col">' + debts + next + '</div></div>';
    return h + '<div class="grid">' + month + debts + next + quick + '</div>';
  }

  // ---------- months (view; the only input is the month's debt payments) ----------
  function viewMonth() {
    var s = C.monthSummary(S.idx, S.month), t = s.totals;
    var sum = surplusCard(s);
    var d = '<div class="card"><h2>' + ic('wallet') + esc(T('Debt payments')) + '<span class="sum num">' + eur(t.payments) + '</span></h2>';
    if (!s.debts.length) d += '<div class="empty">' + ic('wallet') + esc(S.idx.debts.length ? T('No open debts in {m}.', { m: monthLabel(S.month) }) : T('No debts yet.')) + '<div class="btns" style="justify-content:center"><button class="btn" data-a="adddebt">' + ic('plus') + esc(T('Add debt')) + '</button></div></div>';
    else d += '<div class="muted small" style="margin:-4px 0 6px">' + esc(T('Enter what you want to pay on each debt this month.')) + '</div>';
    s.debts.forEach(function (x) {
      var over = x.payment > x.before + x.borrowed;
      d += '<div class="drow"><div class="top"><span class="name">' + esc(x.debt.name) + '</span>' +
        '<input class="amt" id="pay-' + esc(x.debt.id) + '" data-pay="' + esc(x.debt.id) + '" inputmode="decimal" placeholder="0,00" value="' + esc(C.formatInput(x.payment, true)) + '" aria-label="' + esc(T('Payment to {n}', { n: x.debt.name })) + '"></div>' +
        '<div class="meta"><span>' + esc(T('Owed at start')) + ' <b class="num">' + eur(x.before) + '</b></span>' +
        (x.borrowed ? '<span class="warn-t">' + esc(T('Borrowed')) + ' <b class="num warn-t">+' + eur(x.borrowed) + '</b></span>' : '') +
        '<span>' + esc(T('Left after')) + ' <b class="num ' + (x.after <= 0 ? 'good-t' : '') + '">' + eur(x.after) + '</b></span>' +
        (over ? '<span class="warn-t">' + ic('alert') + ' ' + esc(T('more than owed')) + '</span>' : '') + '</div></div>';
    });
    d += '</div>';
    var inc = entryCard('income', 'up', s.incomes, t.income);
    var cost = entryCard('cost', 'receipt', s.costs, t.costs);
    var subs = entryCard('sub', 'repeat', s.subs, t.subs);
    var exp = '<button class="btn" data-a="pdfmonth">' + ic('file') + esc(T('Export PDF')) + '</button>';
    var head = S.layout === 'desktop' ? '<div class="pagehead"><h1>' + esc(T('Months')) + '</h1>' + monthSwitcher() + exp + '</div>' : '<div class="pagehead">' + monthSwitcher() + '</div><div class="btns" style="margin:-8px 0 12px">' + exp + '</div>';
    var hint = '<div class="hint">' + ic('info') + '<span>' + esc(T('Income, living costs and subscriptions come from Recurring. Here you only plan the debt payments.')) + ' <button class="linkbtn" data-tab="rec">' + esc(T('Open Recurring')) + '</button></span></div>';
    if (S.layout === 'desktop') return head + hint + '<div class="grid two"><div class="col">' + sum + d + '</div><div class="col">' + inc + cost + subs + '</div></div>';
    return head + hint + '<div class="grid">' + sum + d + inc + cost + subs + '</div>';
  }
  function entryCard(kind, icon, rows, total) {
    var h = '<div class="card"><h2>' + ic(icon) + esc(kindTitle(kind)) + '<span class="sum num">' + eur(total) + '</span></h2>';
    if (!rows.length) h += '<div class="muted small" style="padding:4px 0 2px">' + esc(T('Nothing in {m}.', { m: monthLabel(S.month) })) + '</div>';
    var line = function (r) {
      return '<div class="row click" data-entry="' + esc(r.entry.id) + '"><span class="name">' + esc(r.entry.name) + '<span class="sub">' + esc(datesText(r.dates)) + (r.dates.length > 1 ? ' · ' + esc(T('{a} each', { a: eur(r.per) })) : '') + '</span></span><span class="num">' + eur(r.amount) + '</span></div>';
    };
    if (kind === 'cost') {
      var groups = {}, order = [];
      rows.forEach(function (r) { var c = r.entry.cat || 'Other'; if (!groups[c]) { groups[c] = []; order.push(c); } groups[c].push(r); });
      order.sort(function (a, b) { var x = C.COST_CATEGORIES.indexOf(a), y = C.COST_CATEGORIES.indexOf(b); if (x < 0) x = 99; if (y < 0) y = 99; return x - y || (a < b ? -1 : 1); });
      order.forEach(function (c) {
        var st = 0; groups[c].forEach(function (r) { st += r.amount; });
        h += '<div class="catlabel"><span>' + esc(catLabel(c)) + '</span><span class="num">' + eur(st) + '</span></div>';
        groups[c].forEach(function (r) { h += line(r); });
      });
    } else rows.forEach(function (r) { h += line(r); });
    return h + '</div>';
  }

  // ---------- recurring ----------
  function viewRec() {
    var td = C.today(), cur = C.currentMonth(), s = C.monthSummary(S.idx, cur);
    var h = '<div class="pagehead"><h1>' + esc(T('Recurring')) + '</h1>' +
      (S.layout === 'desktop' ? '<button class="btn" data-add="income">' + ic('plus') + esc(T('Income')) + '</button><button class="btn" data-add="cost">' + ic('plus') + esc(T('Living cost')) + '</button><button class="btn primary" data-add="sub">' + ic('plus') + esc(T('Subscription')) + '</button>' : '') + '</div>';
    if (S.layout !== 'desktop') h += '<div class="btns addrow" style="margin:-8px 0 12px"><button class="btn small" data-add="income">' + ic('plus') + esc(T('Income')) + '</button><button class="btn small" data-add="cost">' + ic('plus') + esc(T('Living cost')) + '</button><button class="btn small primary" data-add="sub">' + ic('plus') + esc(T('Subscription')) + '</button></div>';
    h += '<div class="hint">' + ic('info') + '<span>' + esc(T('Enter regular income, fixed costs and subscriptions once. Each runs like a standing order (Dauerauftrag): without end, for a number of charges or months, or until a date. Months shows them automatically.')) + '</span></div>';
    var ended = 0;
    var card = function (kind, icon) {
      var list = S.idx.entries.filter(function (e) { return e.kind === kind; }), tot = kind === 'income' ? s.totals.income : kind === 'sub' ? s.totals.subs : s.totals.costs;
      var c = '<div class="card"><h2>' + ic(icon) + esc(kindTitle(kind)) + '<span class="sum num" title="' + esc(monthLabel(cur)) + '">' + eur(tot) + '</span></h2>';
      var shown = 0;
      list.forEach(function (e) {
        var st = C.entryStatus(e, td);
        if (st === 'ended') { ended++; if (!S.showEnded) return; }
        shown++;
        var sc = C.normSched(e.sched), et = endText(e), nx = C.nextOccurrence(e, td);
        var chips = (kind !== 'income' && e.cat ? '<span class="chip">' + esc(catLabel(e.cat)) + '</span> ' : '') +
          (st === 'ended' ? '<span class="chip">' + esc(T('ended')) + '</span> ' : st === 'upcoming' ? '<span class="chip dot">' + esc(T('starts {d}', { d: fdate(C.firstOccurrence(e)) })) + '</span> ' : '');
        var eq = sc.cyc !== 'monthly' && sc.cyc !== 'once' && st !== 'ended' ? '<span class="sub num">≈ ' + eur(C.monthlyEquivalent(e)) + ' / ' + esc(T('month')) + '</span>' : '';
        c += '<div class="row click' + (st === 'ended' ? ' dim' : '') + '" data-edit="' + esc(e.id) + '"><span class="name">' + esc(e.name) + ' ' + chips +
          '<span class="sub">' + esc(schedText(e)) + (et ? ' · ' + esc(et) : '') + (nx && st !== 'ended' ? ' · ' + esc(T('next {d}', { d: fdate(nx) })) : '') + '</span></span>' +
          '<span class="amtcol"><span class="num">' + eur(e.amount) + '</span>' + eq + '</span></div>';
      });
      if (!shown) c += '<div class="muted small" style="padding:4px 0 2px">' + esc(T('No entries yet.')) + '</div>';
      c += '<button class="btn add" data-add="' + kind + '">' + ic('plus') + esc(kind === 'income' ? T('Add income') : kind === 'sub' ? T('Add subscription') : T('Add living cost')) + '</button></div>';
      return c;
    };
    var ci = card('income', 'up'), cc = card('cost', 'receipt'), cs = card('sub', 'repeat');
    var foot = ended || S.showEnded ? '<div class="btns" style="justify-content:center"><button class="btn ghost small" data-a="toggleended">' + esc(S.showEnded ? T('Hide ended entries') : T('Show {n} ended entries', { n: ended })) + '</button></div>' : '';
    if (S.layout === 'desktop') return h + '<div class="grid two"><div class="col">' + ci + cs + '</div><div class="col">' + cc + '</div></div>' + foot;
    return h + '<div class="grid">' + ci + cc + cs + '</div>' + foot;
  }

  // ---------- debts ----------
  function viewDebts() {
    var cur = C.currentMonth(), ov = C.debtOverview(S.idx, cur);
    var h = '<div class="pagehead"><h1>' + esc(T('Debts')) + '</h1><button class="btn primary" data-a="adddebt">' + ic('plus') + esc(T('Add debt')) + '</button></div>';
    var open = ov.rows.filter(function (r) { return r.status === 'open'; }).length;
    h += '<div class="card bar"><h2>' + ic('wallet') + esc(T('Total owed')) + '</h2><div class="big num">' + eur(ov.total) + '</div><div class="muted small">' + esc(T('{a} open of {b} · end of {m} (includes payments planned up to then)', { a: open, b: ov.rows.length, m: monthLabel(cur) })) + '</div></div>';
    if (!ov.rows.length) return h + '<div class="card" style="margin-top:12px"><div class="empty">' + ic('wallet') + esc(T('Add every debt once with its name and the amount you owe now. Payments you plan in a month lower it, borrowing more raises it.')) + '</div></div>';
    h += '<div class="grid' + (S.layout === 'desktop' ? ' two' : '') + '" style="margin-top:12px">';
    ov.rows.forEach(function (r) {
      var base = r.debt.start + r.borrowed, pct = base > 0 ? Math.max(0, Math.min(100, Math.round(100 * (base - r.remainingAll) / base))) : 100;
      h += '<div class="card"><div class="drow click" data-debt="' + esc(r.debt.id) + '" style="padding:0;cursor:pointer"><div class="top"><span class="name" style="font-size:16px">' + esc(r.debt.name) + '</span>' +
        (r.status === 'paid' ? '<span class="chip good-t">' + ic('check') + ' ' + esc(T('Paid off')) + '</span>' : '') + ic('pencil') + '</div>' +
        '<div class="big num" style="font-size:24px;margin-top:6px">' + eur(r.remaining) + '</div>' +
        '<div class="progress"><div style="width:' + pct + '%"></div></div>' +
        '<div class="meta"><span>' + esc(T('Start')) + ' ' + esc(monthLabel(r.debt.startMonth, true)) + ' <b class="num">' + eur(r.debt.start) + '</b></span>' +
        (r.borrowed ? '<span>' + esc(T('Borrowed')) + ' <b class="num">+' + eur(r.borrowed) + '</b></span>' : '') +
        '<span>' + esc(T('Paid')) + ' <b class="num">' + eur(r.paid) + '</b></span>' +
        (r.remainingAll !== r.remaining ? '<span>' + esc(T('After all planned')) + ' <b class="num">' + eur(r.remainingAll) + '</b></span>' : '') + '</div></div>' +
        '<div class="btns" style="margin-top:10px"><button class="btn ghost small" data-borrow="' + esc(r.debt.id) + '">' + ic('up') + esc(T('Borrowed more')) + '</button></div></div>';
    });
    return h + '</div>';
  }

  // ---------- overview ----------
  function overviewRange() {
    var cur = C.currentMonth(), rg = C.dataRange(S.idx, cur);
    var from = rg.from < C.addMonths(cur, -24) ? C.addMonths(cur, -24) : rg.from;
    var to = rg.to > C.addMonths(cur, 5) ? rg.to : C.addMonths(cur, 5);
    if (to > C.addMonths(cur, 24)) to = C.addMonths(cur, 24);
    if (from > cur) from = cur;
    return C.monthsBetween(from, to);
  }
  function owedAt(m) { var owed = 0; S.idx.debts.forEach(function (d) { if (m >= d.startMonth) owed += Math.max(0, C.debtBalance(S.idx, d, m)); }); return owed; }
  function viewOverview() {
    var cur = C.currentMonth(), months = overviewRange(), ov = C.debtOverview(S.idx, cur);
    var h = '<div class="pagehead"><h1>' + esc(T('Overview')) + '</h1><button class="btn" data-a="pdfoverview">' + ic('file') + esc(T('Export PDF')) + '</button></div>';
    var g = '<div class="card"><h2>' + ic('wallet') + esc(T('All debts')) + '<span class="sum num">' + eur(ov.total) + '</span></h2>';
    if (!ov.rows.length) g += '<div class="muted small">' + esc(T('No debts yet.')) + '</div>';
    var maxv = 1; ov.rows.forEach(function (r) { maxv = Math.max(maxv, r.debt.start + r.borrowed); });
    ov.rows.forEach(function (r) {
      g += '<div class="row click" data-debt="' + esc(r.debt.id) + '"><span class="name">' + esc(r.debt.name) + '<span class="sub">' + esc(r.status === 'paid' ? T('paid off') : T('after all planned: {a}', { a: eur(r.remainingAll) })) + '</span>' +
        '<div class="progress"><div style="width:' + Math.round(100 * Math.max(0, r.remaining) / maxv) + '%;background:var(--ms-accent)"></div></div></span><span class="num">' + eur(r.remaining) + '</span></div>';
    });
    g += '</div>';
    var rows = months.map(function (m) { return C.monthSummary(S.idx, m); });
    var debtsSeen = S.idx.debts;
    var t = '<div class="card"><h2>' + ic('chart') + esc(T('Month by month')) + '</h2>';
    if (S.layout === 'desktop') {
      t += '<div class="scrollx"><table class="t"><tr><th>' + esc(T('Month')) + '</th><th>' + esc(T('Income')) + '</th><th>' + esc(T('Living costs')) + '</th><th>' + esc(T('Subscriptions')) + '</th><th>' + esc(T('Debt payments')) + '</th><th>' + esc(T('Surplus')) + '</th><th>' + esc(T('Still owed')) + '</th></tr>';
      rows.forEach(function (s) {
        t += '<tr class="click' + (s.month === cur ? ' cur' : '') + '" data-month="' + s.month + '"><td>' + esc(monthLabel(s.month, true)) + '</td><td>' + eur(s.totals.income + s.totals.borrowedCash) + '</td><td>' + eur(s.totals.costs) + '</td><td>' + eur(s.totals.subs) + '</td><td>' + eur(s.totals.payments) + '</td>' +
          '<td class="' + (s.surplus < 0 ? 'bad-t' : 'good-t') + '">' + eur(s.surplus) + '</td><td>' + eur(owedAt(s.month)) + '</td></tr>';
      });
      t += '</table></div>';
      if (debtsSeen.length) {
        t += '<h2 style="margin-top:20px">' + ic('down') + esc(T('Payments per debt')) + '</h2><div class="scrollx"><table class="t"><tr><th>' + esc(T('Month')) + '</th>';
        debtsSeen.forEach(function (d) { t += '<th>' + esc(d.name) + '</th>'; });
        t += '</tr>';
        rows.forEach(function (s) {
          t += '<tr class="click' + (s.month === cur ? ' cur' : '') + '" data-month="' + s.month + '"><td>' + esc(monthLabel(s.month, true)) + '</td>';
          debtsSeen.forEach(function (d) {
            var x = null; s.debts.forEach(function (y) { if (y.debt.id === d.id) x = y; });
            t += '<td>' + (x ? (x.payment ? '<span>-' + eur(x.payment) + '</span>' : '<span class="muted">' + eur(0) + '</span>') + (x.borrowed ? '<br><span class="warn-t small">+' + eur(x.borrowed) + '</span>' : '') + '<br><span class="muted small">' + esc(T('left')) + ' ' + eur(x.after) + '</span>' : '<span class="muted">–</span>') + '</td>';
          });
          t += '</tr>';
        });
        t += '</table></div>';
      }
    } else {
      rows.forEach(function (s) {
        var neg = s.surplus < 0;
        t += '<div class="row click" data-month="' + s.month + '" style="display:block' + (s.month === cur ? ';background:rgba(88,101,242,.10);border-radius:6px;padding-left:6px;padding-right:6px' : '') + '"><div style="display:flex;gap:8px"><b style="flex:1">' + esc(monthLabel(s.month)) + '</b><span class="num ' + (neg ? 'bad-t' : 'good-t') + '">' + eur(s.surplus) + '</span></div>' +
          '<div class="muted small" style="margin-top:4px">' + esc(T('In')) + ' ' + eur(s.totals.income + s.totals.borrowedCash) + ' · ' + esc(T('Costs')) + ' ' + eur(s.totals.costs + s.totals.subs) + ' · ' + esc(T('Paid')) + ' ' + eur(s.totals.payments) + '</div>';
        s.debts.forEach(function (x) {
          if (!x.payment && !x.borrowed) return;
          t += '<div class="small" style="display:flex;gap:8px;margin-top:3px"><span style="flex:1" class="muted">' + esc(x.debt.name) + '</span>' + (x.payment ? '<span class="num">-' + eur(x.payment) + '</span>' : '') + (x.borrowed ? '<span class="num warn-t">+' + eur(x.borrowed) + '</span>' : '') + '<span class="num muted">' + esc(T('left')) + ' ' + eur(x.after) + '</span></div>';
        });
        t += '</div>';
      });
    }
    t += '</div>';
    return h + '<div class="grid">' + g + t + '</div>';
  }

  // ---------- sync view ----------
  function viewSync() {
    var i = S.info || {}, h = '<div class="pagehead"><h1>' + esc(T('Sync')) + '</h1></div>';
    var dev = '<div class="card bar' + (i.listening ? '' : ' warn') + '"><h2>' + ic(N.platform === 'android' ? 'phone' : 'monitor') + esc(T('This device')) + '</h2>' +
      '<div class="row click" data-a="rename"><span class="name"><b>' + esc(i.name || '') + '</b><span class="sub">' + esc(T('Name shown on your other devices · tap to change')) + '</span></span>' + ic('pencil') + '</div>' +
      '<div class="row"><span class="name">' + (i.listening ? esc(T('Ready on your local network')) : esc(T('Sync is off')) + ': ' + esc(i.listenError || T('could not open port'))) + '<span class="sub">' + esc((i.ips && i.ips.length ? i.ips.join(', ') : T('no network address')) + ' · ' + T('port') + ' ' + (i.port || '')) + '</span></span>' + ic('wifi') + '</div>' +
      '<div class="muted small" style="margin-top:8px">' + esc(T('Devices talk to each other directly in your home network. No internet, no cloud. Keep MYCASH open on both devices while syncing.')) + '</div></div>';
    var pair = '<div class="card"><h2>' + ic('qr') + esc(T('Pair a device')) + '</h2><div class="muted small">' + esc(T('On one device show the code, on the other scan it. Then type the 6-digit code that appears.')) + '</div><div class="btns">' +
      '<button class="btn primary" data-a="pairshow">' + ic('qr') + esc(T('Show pairing code')) + '</button>' +
      (N.canScan ? '<button class="btn" data-a="pairscan">' + ic('camera') + esc(T('Scan code')) + '</button>' : '') +
      '<button class="btn" data-a="pairtext">' + ic('link') + esc(T('Enter pairing text')) + '</button></div></div>';
    var list = '<div class="card"><h2>' + ic('sync') + esc(T('Paired devices')) + (S.peers.length ? '<span class="sum"><button class="btn small" data-a="syncall">' + ic('sync') + esc(T('Sync all')) + '</button></span>' : '') + '</h2>';
    if (!S.peers.length) list += '<div class="muted small">' + esc(T('No paired devices yet.')) + '</div>';
    S.peers.forEach(function (p) {
      var busy = S.syncing[p.id];
      list += '<div class="row"><span style="color:var(--ms-muted)">' + ic(p.kind === 'android' ? 'phone' : 'monitor') + '</span><span class="name"><b>' + esc(p.name) + '</b><span class="sub">' + esc(p.addr + ':' + p.port) + ' · ' + esc(p.lastSync ? T('synced {t}', { t: ago(p.lastSync) }) : T('never synced')) + '</span></span>' +
        '<button class="btn small" data-sync="' + esc(p.id) + '"' + (busy ? ' disabled' : '') + '>' + ic('sync') + esc(busy ? T('Syncing…') : T('Sync now')) + '</button>' +
        '<button class="btn ghost small icon" data-unpair="' + esc(p.id) + '" title="' + esc(T('Remove')) + '">' + ic('trash') + '</button></div>';
    });
    list += '</div>';
    var how = '<div class="card"><h2>' + ic('check') + esc(T('How merging works')) + '</h2><div class="muted small">' + esc(T('Every debt, payment and recurring entry is kept as its own record with the time of its last change. When two devices sync, each record keeps the newest version, so edits on different devices never overwrite each other unless both changed the same record; then the later change wins. Deleted records stay deleted on all devices.')) + '</div>' +
      '<div class="muted small" style="margin-top:8px">' + esc(T('Use MYCASH 0.0.2 on all paired devices: version 0.0.1 still syncs, but it does not show the new recurring entries.')) + '</div></div>';
    if (S.layout === 'desktop') return h + '<div class="grid two"><div class="col">' + dev + pair + '</div><div class="col">' + list + how + '</div></div>';
    return h + '<div class="grid">' + dev + pair + list + how + '</div>';
  }
  function ago(ms) {
    var d = Math.round((Date.now() - ms) / 1000);
    if (d < 60) return T('just now'); if (d < 3600) return T('{n} min ago', { n: Math.floor(d / 60) }); if (d < 86400) return T('{n} h ago', { n: Math.floor(d / 3600) });
    var t = new Date(ms); return t.getDate() + '.' + (t.getMonth() + 1) + '.' + t.getFullYear();
  }

  // ---------- events ----------
  function go(view) { S.view = view; if (view === 'sync') refreshSync(); closeModal(true); render(); $('#main').scrollTop = 0; }
  function bindPage() {
    $$('[data-tab]').forEach(function (b) { b.onclick = function () { go(b.getAttribute('data-tab')); }; });
    $$('[data-a]').forEach(function (b) { if (!b.closest('#modal')) b.onclick = function (e) { action(b.getAttribute('data-a'), e); }; });
    $$('[data-win]').forEach(function (b) { b.onclick = function () { N.win(b.getAttribute('data-win')); }; });
    $$('[data-edge]').forEach(function (b) { b.onmousedown = function (e) { e.preventDefault(); N.win('resize', { n: 12, s: 15, w: 10, e: 11, nw: 13, ne: 14, sw: 16, se: 17 }[b.getAttribute('data-edge')]); }; });
    var dr = $('#drag') || null;
    if (dr && N.platform === 'windows') {
      dr.onmousedown = function (e) { if (e.button === 0) N.win('drag'); };
      dr.ondblclick = function () { N.win('max'); };
      var br = $('.brand'); if (br) { br.onmousedown = dr.onmousedown; br.ondblclick = dr.ondblclick; }
    }
    $$('[data-pay]').forEach(function (inp) {
      var id = inp.getAttribute('data-pay');
      var apply = function () {
        var r = C.parseMoney(inp.value);
        if (!r.ok) { inp.classList.add('err'); toast(errText(r.error) + ' – ' + T('use e.g. 1.234,56'), true); return; }
        inp.classList.remove('err');
        if (r.cents !== C.paymentIn(S.idx, id, S.month)) { S.store.setPayment(id, S.month, r.cents); commit(); }
        else inp.value = C.formatInput(r.cents, true);
      };
      inp.onchange = apply;
      inp.onkeydown = function (e) { if (e.key === 'Enter') { inp.blur(); } };
      inp.onfocus = function () { setTimeout(function () { try { inp.select(); } catch (e) {} }, 0); };
    });
    $$('[data-entry]').forEach(function (r) { r.onclick = function () { entryDetail(S.idx.entryById[r.getAttribute('data-entry')]); }; });
    $$('[data-edit]').forEach(function (r) { r.onclick = function () { entryDialog(S.idx.entryById[r.getAttribute('data-edit')]); }; });
    $$('[data-add]').forEach(function (b) { b.onclick = function () { entryDialog(null, b.getAttribute('data-add')); }; });
    $$('[data-borrow]').forEach(function (b) { b.onclick = function () { borrowDialog(S.idx.debtById[b.getAttribute('data-borrow')]); }; });
    $$('[data-debt]').forEach(function (b) { b.onclick = function () { debtDialog(S.idx.debtById[b.getAttribute('data-debt')]); }; });
    $$('[data-month]').forEach(function (b) { b.onclick = function () { S.month = b.getAttribute('data-month'); go('month'); }; });
    $$('[data-sync]').forEach(function (b) { b.onclick = function () { syncPeer(b.getAttribute('data-sync'), true); }; });
    $$('[data-unpair]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-unpair'), p = S.peers.filter(function (x) { return x.id === id; })[0];
        confirmBox(T('Remove {n}? Remove MYCASH’s pairing on the other device too.', { n: p ? p.name : T('device') }), T('Remove'), function () {
          N.call('removePeer', [id]).then(function (l) { S.peers = l || []; render(); });
        });
      };
    });
  }
  function action(a) {
    if (a === 'mprev') { S.month = C.addMonths(S.month, -1); render(); }
    else if (a === 'mnext') { S.month = C.addMonths(S.month, 1); render(); }
    else if (a === 'mtoday') { S.month = C.currentMonth(); render(); }
    else if (a === 'adddebt') debtDialog(null);
    else if (a === 'addentry') entryDialog(null, 'cost');
    else if (a === 'suite') suiteDialog();
    else if (a === 'close') closeModal();
    else if (a === 'rename') renameDialog();
    else if (a === 'pairshow') pairShow();
    else if (a === 'pairscan') pairScan();
    else if (a === 'pairtext') pairTextDialog();
    else if (a === 'syncall') syncAll(true);
    else if (a === 'settings') settingsDialog('general');
    else if (a === 'toggleended') { S.showEnded = !S.showEnded; render(); }
    else if (a === 'pdf') exportDialog(null);
    else if (a === 'pdfmonth') exportDialog('month');
    else if (a === 'pdfoverview') exportDialog('overview');
  }

  // ---------- dialogs ----------
  // Pop-ups never close on a click/tap outside. They close with Escape (Android: back), their X/Cancel buttons or
  // when the entry is confirmed.
  function openModal(html, onClose) {
    closeModal(true);
    var m = document.createElement('div'); m.id = 'modal';
    m.innerHTML = '<div class="dlg" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    S.modal = { onClose: onClose };
    $$('[data-a="close"]', m).forEach(function (b) { b.onclick = function () { closeModal(); }; });
    var f = $('input.txt, input.amt', m); if (f && S.layout === 'desktop') f.focus();
    return m;
  }
  /** quiet: replaced by another dialog (no onClose callback). */
  function closeModal(quiet) {
    var m = $('#modal'); if (m) m.remove();
    var mo = S.modal; S.modal = null;
    if (!quiet && mo && mo.onClose) mo.onClose();
  }
  function amountField(id, cents, label) {
    return '<label class="f" for="' + id + '">' + esc(label || T('Amount')) + '</label><input class="amt txt" style="width:100%;text-align:left" id="' + id + '" inputmode="decimal" placeholder="0,00" value="' + esc(cents ? C.formatInput(cents) : '') + '">';
  }
  function readAmount(id, allowEmpty) {
    var el = $('#' + id), r = C.parseMoney(el.value);
    if (!r.ok || (r.empty && !allowEmpty)) { el.classList.add('err'); toast(r.ok ? T('Enter an amount') : errText(r.error) + ' – ' + T('use e.g. 1.234,56'), true); el.focus(); return null; }
    return r.cents;
  }
  function readName(id) {
    var el = $('#' + id), v = el.value.trim();
    if (!v) { el.classList.add('err'); toast(T('Enter a name'), true); el.focus(); return null; }
    return v.slice(0, 80);
  }
  function monthSelect(id, value) {
    var h = '<select class="txt" id="' + id + '">', from = C.addMonths(C.currentMonth(), -36), to = C.addMonths(C.currentMonth(), 36);
    if (value < from) from = value; if (value > to) to = value;
    C.monthsBetween(from, to).forEach(function (m) { h += '<option value="' + m + '"' + (m === value ? ' selected' : '') + '>' + esc(monthLabel(m)) + '</option>'; });
    return h + '</select>';
  }
  function seg(id, items, value) {
    return '<div class="seg" id="' + id + '">' + items.map(function (x) { return '<button type="button" data-v="' + esc(x[0]) + '" class="' + (String(x[0]) === String(value) ? 'on' : '') + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
  }
  function bindSegs(m, onChange) {
    $$('.seg', m).forEach(function (sg) { $$('button', sg).forEach(function (b) { b.onclick = function () { $$('button', sg).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); if (onChange) onChange(sg.id); }; }); });
  }
  function segVal(id) { var b = $('#' + id + ' button.on'); return b ? b.getAttribute('data-v') : ''; }
  function enterSubmits(m, sel) { $$('input', m).forEach(function (i) { if (i.type === 'date' || i.type === 'checkbox') return; i.onkeydown = function (e) { if (e.key === 'Enter') $(sel).click(); }; }); }
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Esc') && $('#modal')) { e.preventDefault(); closeModal(); }
  });

  // ----- recurring entry editor (income, living cost, subscription) -----
  var SUB_CATS = ['Streaming', 'Music', 'Software', 'Cloud', 'Gaming', 'News', 'Fitness', 'Insurance', 'Mobile', 'Other'];
  function entryDialog(e, kind) {
    kind = e ? e.kind : (kind || 'cost');
    var isNew = !e, td = C.today();
    var sc = C.normSched(e ? e.sched : { unit: 'm', every: 1, start: td }), en = C.normEnd(e ? e.end : null);
    var cyc = sc.cyc, unit = sc.unit, every = sc.every;
    var hasPast = e && C.firstOccurrence(e) && C.firstOccurrence(e) < C.firstDay(C.currentMonth());
    var title = isNew ? T('New entry') : T('Edit entry');
    var dayOpts = '';
    for (var d = 1; d <= 31; d++) dayOpts += '<option value="' + d + '"' + (!sc.last && sc.day === d ? ' selected' : '') + '>' + d + '.</option>';
    dayOpts += '<option value="last"' + (sc.last ? ' selected' : '') + '>' + esc(T('Last day of the month')) + '</option>';
    var h = '<h3>' + esc(title) + xBtn() + '</h3>' +
      seg('f-kind', [['income', T('Income')], ['cost', T('Living cost')], ['sub', T('Subscription')]], kind) +
      '<label class="f" for="f-name">' + esc(T('Name')) + '</label><input class="txt" id="f-name" maxlength="80" value="' + esc(e ? e.name : '') + '" placeholder="">' +
      amountField('f-amt', e ? e.amount : 0, T('Amount per charge')) +
      '<div id="f-catbox"></div>' +
      '<div class="fs"><div class="fsh">' + ic('calendar') + esc(T('When it is charged')) + '</div>' +
      seg('f-cyc', [['monthly', T('Monthly')], ['months', T('Every N months')], ['yearly', T('Yearly')], ['custom', T('Custom')], ['once', T('One-off')]], cyc) +
      '<div class="frow" id="f-everyrow"><div><label class="f" for="f-every">' + esc(T('Every')) + '</label><input class="txt" id="f-every" type="number" min="1" max="999" inputmode="numeric" value="' + every + '"></div>' +
      '<div id="f-unitbox"><label class="f" for="f-unit">' + esc(T('Unit')) + '</label><select class="txt" id="f-unit"><option value="d"' + (unit === 'd' ? ' selected' : '') + '>' + esc(T('days')) + '</option><option value="w"' + (unit === 'w' ? ' selected' : '') + '>' + esc(T('weeks')) + '</option><option value="m"' + (unit === 'm' ? ' selected' : '') + '>' + esc(T('months')) + '</option></select></div></div>' +
      '<div class="frow"><div><label class="f" for="f-start" id="f-startl">' + esc(T('First charge')) + '</label><input class="txt" id="f-start" type="date" value="' + esc(sc.start) + '"></div>' +
      '<div id="f-daybox"><label class="f" for="f-day">' + esc(T('Charge day')) + '</label><select class="txt" id="f-day">' + dayOpts + '</select></div></div>' +
      '<div id="f-endbox"><label class="f">' + esc(T('Ends')) + '</label>' +
      seg('f-end', [['none', T('Never')], ['count', T('After N charges')], ['months', T('After N months')], ['date', T('On a date')]], en.type) +
      '<div class="frow"><div id="f-countbox"><label class="f" for="f-count">' + esc(T('Number of charges')) + '</label><input class="txt" id="f-count" type="number" min="1" max="9999" inputmode="numeric" value="' + (en.count || 12) + '"></div>' +
      '<div id="f-monthsbox"><label class="f" for="f-months">' + esc(T('Number of months')) + '</label><input class="txt" id="f-months" type="number" min="1" max="1200" inputmode="numeric" value="' + (en.months || 12) + '"></div>' +
      '<div id="f-datebox"><label class="f" for="f-enddate">' + esc(T('Last possible charge date')) + '</label><input class="txt" id="f-enddate" type="date" value="' + esc(en.date || C.lastDay(C.addMonths(C.currentMonth(), 11))) + '"></div></div></div>' +
      '<div class="muted small" id="f-preview" style="margin-top:10px"></div></div>' +
      '<label class="f" for="f-method" id="f-methodl"></label><input class="txt" id="f-method" maxlength="60" value="' + esc(e ? e.method || '' : '') + '">' +
      '<label class="f" for="f-note">' + esc(T('Note (optional)')) + '</label><input class="txt" id="f-note" maxlength="300" value="' + esc(e ? e.note || '' : '') + '">';
    if (hasPast) h += '<div class="fs"><div class="fsh">' + ic('clock') + esc(T('Apply changes to amount or schedule')) + '</div>' + seg('f-scope', [['from', T('From a month on')], ['all', T('All charges, also past ones')]], 'from') +
      '<div id="f-frombox"><label class="f" for="f-from">' + esc(T('From month')) + '</label>' + monthSelect('f-from', C.currentMonth()) + '</div><div class="muted small" style="margin-top:6px">' + esc(T('Earlier months keep the old values.')) + '</div></div>';
    h += '<div class="acts">' + (e ? '<button class="btn danger" id="f-del">' + ic('trash') + esc(T('Delete')) + '</button>' : '') +
      '<span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="f-ok">' + esc(isNew ? T('Add') : T('Save')) + '</button></div>';
    var m = openModal(h);
    m.querySelector('.dlg').classList.add('wide');
    var curCat = e ? e.cat || '' : '';
    function catBox() {
      var k = segVal('f-kind'), b = $('#f-catbox');
      if (k === 'cost') {
        var cat = C.COST_CATEGORIES.indexOf(curCat) >= 0 ? curCat : 'Rent';
        b.innerHTML = '<label class="f">' + esc(T('Category')) + '</label>' + seg('f-cat', C.COST_CATEGORIES.map(function (c) { return [c, catLabel(c)]; }), cat);
        bindSegs(b, function () { curCat = segVal('f-cat'); });
        curCat = cat;
      } else if (k === 'sub') {
        b.innerHTML = '<label class="f" for="f-scat">' + esc(T('Category (optional)')) + '</label><input class="txt" id="f-scat" maxlength="40" list="f-scats" value="' + esc(C.COST_CATEGORIES.indexOf(curCat) >= 0 && curCat !== 'Other' ? '' : catLabel(curCat)) + '"><datalist id="f-scats">' + SUB_CATS.map(function (c) { return '<option value="' + esc(catLabel(c)) + '">'; }).join('') + '</datalist>';
        $('#f-scat').oninput = function () { curCat = $('#f-scat').value.trim(); };
      } else b.innerHTML = '';
      $('#f-methodl').textContent = k === 'income' ? T('Account (optional)') : T('Payment method / account (optional)');
      $('#f-name').placeholder = k === 'income' ? T('Salary') : k === 'sub' ? T('Streaming') : T('Rent');
    }
    function readSched() {
      var c = segVal('f-cyc'), s = { cyc: c, start: $('#f-start').value, unit: 'm', every: 1 };
      if (c === 'months') s.every = parseInt($('#f-every').value, 10) || 0;
      else if (c === 'yearly') s.every = 12;
      else if (c === 'custom') { s.every = parseInt($('#f-every').value, 10) || 0; s.unit = $('#f-unit').value; }
      var dv = $('#f-day').value;
      if (dv === 'last') { s.last = true; s.day = 31; } else s.day = parseInt(dv, 10);
      if (c === 'once' || c === 'yearly') { s.last = false; s.day = C.isDate(s.start) ? parseInt(s.start.slice(8), 10) : 1; }
      return s;
    }
    function readEnd() {
      var t = segVal('f-end');
      return { type: t, count: parseInt($('#f-count').value, 10) || 0, months: parseInt($('#f-months').value, 10) || 0, date: $('#f-enddate').value };
    }
    function refresh() {
      var c = segVal('f-cyc'), et = segVal('f-end'), u = $('#f-unit').value;
      $('#f-everyrow').style.display = c === 'months' || c === 'custom' ? '' : 'none';
      $('#f-unitbox').style.display = c === 'custom' ? '' : 'none';
      $('#f-daybox').style.display = c === 'monthly' || c === 'months' || (c === 'custom' && u === 'm') ? '' : 'none';
      $('#f-endbox').style.display = c === 'once' ? 'none' : '';
      $('#f-startl').textContent = c === 'once' ? T('Date') : T('First charge');
      $('#f-countbox').style.display = et === 'count' ? '' : 'none';
      $('#f-monthsbox').style.display = et === 'months' ? '' : 'none';
      $('#f-datebox').style.display = et === 'date' ? '' : 'none';
      if ($('#f-frombox')) $('#f-frombox').style.display = segVal('f-scope') === 'from' ? '' : 'none';
      // live preview of the next charges
      var s = readSched(), pv = $('#f-preview');
      if (!C.isDate(s.start)) { pv.textContent = ''; return; }
      var tmp = { sched: s, end: readEnd() }, next = C.occurrences(tmp, s.start, C.addDays(s.start, 3660), 4);
      var last = C.lastOccurrence({ sched: C.normSched(s), end: c === 'once' ? { type: 'count', count: 1 } : C.normEnd(tmp.end) });
      pv.textContent = next.length ? T('Charges: {l}', { l: next.map(function (x) { return fdate(x); }).join(', ') }) + (c !== 'once' && next.length >= 4 ? ', …' : '') + (last && c !== 'once' ? ' · ' + T('last on {d}', { d: fdate(last) }) : '') : T('No charge with these settings.');
    }
    bindSegs(m, function (id) { if (id === 'f-kind') catBox(); refresh(); });
    catBox(); refresh();
    ['f-every', 'f-unit', 'f-start', 'f-day', 'f-count', 'f-months', 'f-enddate'].forEach(function (id) { var el = $('#' + id); el.oninput = refresh; el.onchange = function () { if (id === 'f-start' && C.isDate(el.value) && $('#f-day').value !== 'last') $('#f-day').value = String(parseInt(el.value.slice(8), 10)); refresh(); }; });
    $('#f-ok').onclick = function () {
      var name = readName('f-name'); if (name === null) return;
      var cents = readAmount('f-amt'); if (cents === null) return;
      if (!cents) { toast(T('Enter an amount'), true); $('#f-amt').focus(); return; }
      var s = readSched(), en2 = readEnd(), k = segVal('f-kind');
      if (!C.isDate(s.start)) { toast(T('Enter a valid date'), true); $('#f-start').focus(); return; }
      if ((s.cyc === 'months' || s.cyc === 'custom') && !(s.every >= 1 && s.every <= 999)) { toast(T('Enter a number from 1 to 999'), true); $('#f-every').focus(); return; }
      if (s.cyc !== 'once') {
        if (en2.type === 'count' && !(en2.count >= 1)) { toast(T('Enter the number of charges'), true); $('#f-count').focus(); return; }
        if (en2.type === 'months' && !(en2.months >= 1)) { toast(T('Enter the number of months'), true); $('#f-months').focus(); return; }
        if (en2.type === 'date' && (!C.isDate(en2.date) || en2.date < s.start)) { toast(T('The end date must be after the first charge'), true); $('#f-enddate').focus(); return; }
      }
      var cat = k === 'cost' ? (segVal('f-cat') || 'Other') : k === 'sub' ? I.key(S.lang, ($('#f-scat') && $('#f-scat').value.trim()) || '') : '';
      var f = { kind: k, name: name, amount: cents, cat: cat, method: $('#f-method').value.trim(), note: $('#f-note').value.trim(), sched: s, end: en2 };
      if (isNew) { S.store.addEntry(f); S.modal = null; closeModal(true); commit(); toast(T('{n} added', { n: name })); return; }
      var schedChanged = JSON.stringify(C.normSched(s)) !== JSON.stringify(C.normSched(e.sched)) || JSON.stringify(C.normEnd(en2)) !== JSON.stringify(C.normEnd(e.end));
      if (hasPast && segVal('f-scope') === 'from' && (cents !== e.amount || schedChanged || k !== e.kind)) {
        var r = S.store.splitEntry(e.id, $('#f-from').value, f);
        if (!r) { toast(T('No charges left after that month'), true); return; }
        S.store.updateEntry(e.id, { name: name, cat: cat, method: f.method, note: f.note });
      } else S.store.updateEntry(e.id, f);
      closeModal(true); commit(); toast(T('Saved'));
    };
    if ($('#f-del')) $('#f-del').onclick = function () {
      confirmBox(T('Delete {n} in all months?', { n: e.name }), T('Delete'), function () { S.store.remove(e.id); commit(); }, function () { entryDialog(S.idx.entryById[e.id]); });
    };
    enterSubmits(m, '#f-ok');
  }

  /** Read-only details of an entry (from Months / Dashboard). */
  function entryDetail(e) {
    if (!e) return;
    var month = S.view === 'month' ? S.month : C.currentMonth(), dates = C.occurrencesInMonth(e, month), nx = C.nextOccurrence(e, C.today());
    var h = '<h3>' + esc(e.name) + xBtn() + '</h3><div class="muted small">' + esc(kindLabel(e.kind)) + (e.cat ? ' · ' + esc(catLabel(e.cat)) : '') + '</div>' +
      '<div class="sumrows" style="margin-top:12px">' +
      '<div class="row"><span class="name muted">' + esc(T('Amount per charge')) + '</span><span class="num">' + eur(e.amount) + '</span></div>' +
      '<div class="row"><span class="name muted">' + esc(T('Schedule')) + '</span><span>' + esc(schedText(e)) + '</span></div>' +
      (endText(e) ? '<div class="row"><span class="name muted">' + esc(T('Ends')) + '</span><span>' + esc(endText(e)) + '</span></div>' : '') +
      '<div class="row"><span class="name muted">' + esc(T('In {m}', { m: monthLabel(month) })) + '</span><span class="num">' + (dates.length ? esc(datesText(dates)) + ' = ' + eur(dates.length * e.amount) : '–') + '</span></div>' +
      '<div class="row"><span class="name muted">' + esc(T('Next charge')) + '</span><span class="num">' + (nx ? esc(fdate(nx)) : esc(T('ended'))) + '</span></div>' +
      (e.method ? '<div class="row"><span class="name muted">' + esc(e.kind === 'income' ? T('Account') : T('Payment method')) + '</span><span>' + esc(e.method) + '</span></div>' : '') +
      (e.note ? '<div class="row"><span class="name muted">' + esc(T('Note')) + '</span><span style="white-space:normal">' + esc(e.note) + '</span></div>' : '') +
      '</div><div class="acts"><button class="btn" id="ed-edit">' + ic('pencil') + esc(T('Edit in Recurring')) + '</button><span class="grow"></span><button class="btn primary" data-a="close">' + esc(T('OK')) + '</button></div>';
    openModal(h);
    $('#ed-edit').onclick = function () { S.view = 'rec'; render(); entryDialog(e); };
  }

  function debtDialog(d) {
    var isNew = !d, h;
    if (isNew) {
      h = '<h3>' + esc(T('Add debt')) + xBtn() + '</h3>' +
        '<label class="f" for="d-name">' + esc(T('Name')) + '</label><input class="txt" id="d-name" maxlength="80" placeholder="' + esc(T('Bank loan, Max, credit card…')) + '">' +
        amountField('d-amt', 0, T('Amount owed now')) +
        '<label class="f" for="d-month">' + esc(T('From month')) + '</label>' + monthSelect('d-month', S.view === 'month' ? S.month : C.currentMonth()) +
        '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="d-ok">' + esc(T('Add')) + '</button></div>';
      var m = openModal(h);
      $('#d-ok').onclick = function () {
        var name = readName('d-name'); if (name === null) return;
        var c = readAmount('d-amt'); if (c === null) return;
        S.store.addDebt(name, c, $('#d-month').value); closeModal(true); commit(); toast(T('{n} added', { n: name }));
      };
      enterSubmits(m, '#d-ok');
      return;
    }
    var t = C.debtTotals(S.idx, d), hist = [];
    (S.idx.pays[d.id] || []).forEach(function (p) { if (p.month >= d.startMonth) hist.push({ m: p.month, kind: 'pay', amount: p.amount }); });
    (S.idx.borrows[d.id] || []).forEach(function (b) { if (b.month >= d.startMonth) hist.push({ m: b.month, kind: 'borrow', amount: b.amount, rec: b }); });
    hist.sort(function (a, b) { return a.m < b.m ? -1 : a.m > b.m ? 1 : 0; });
    var cm = C.currentMonth();
    h = '<h3>' + esc(d.name) + xBtn() + '</h3>' +
      '<div class="muted small">' + esc(T('Owed now (end of {m})', { m: monthLabel(cm) })) + ': <b class="num" style="color:var(--ms-text)">' + eur(C.debtBalance(S.idx, d, cm < d.startMonth ? d.startMonth : cm)) + '</b></div>' +
      '<label class="f" for="d-name">' + esc(T('Name')) + '</label><input class="txt" id="d-name" maxlength="80" value="' + esc(d.name) + '">' +
      amountField('d-amt', d.start, T('Start amount')) +
      '<label class="f" for="d-month">' + esc(T('Start month')) + '</label>' + monthSelect('d-month', d.startMonth) +
      '<label class="f">' + esc(T('History')) + '</label><div class="sumrows">' +
      '<div class="row"><span class="name muted">' + esc(monthLabel(d.startMonth, true)) + ' · ' + esc(T('start')) + '</span><span class="num">' + eur(d.start) + '</span></div>';
    hist.forEach(function (x) {
      h += '<div class="row"><span class="name muted">' + esc(monthLabel(x.m, true)) + ' · ' + (x.kind === 'pay' ? esc(T('paid')) : esc(T('borrowed')) + (x.rec.note ? ' (' + esc(x.rec.note) + ')' : '')) + '</span>' +
        '<span class="num ' + (x.kind === 'pay' ? 'good-t' : 'warn-t') + '">' + (x.kind === 'pay' ? '-' : '+') + eur(x.amount) + '</span>' +
        (x.kind === 'borrow' ? '<button class="btn ghost small icon" data-delb="' + esc(x.rec.id) + '" title="' + esc(T('Delete')) + '">' + ic('trash') + '</button>' : '') + '</div>';
    });
    h += '<div class="row total"><span class="name">' + esc(T('After all planned')) + '</span><span class="num">' + eur(d.start + t.borrowed - t.paid) + '</span></div></div>' +
      '<div class="acts"><button class="btn danger" id="d-del">' + ic('trash') + esc(T('Delete')) + '</button><button class="btn" id="d-borrow">' + ic('up') + esc(T('Borrowed more')) + '</button><span class="grow"></span><button class="btn primary" id="d-ok">' + esc(T('Save')) + '</button></div>';
    var m2 = openModal(h);
    $('#d-ok').onclick = function () {
      var name = readName('d-name'); if (name === null) return;
      var c = readAmount('d-amt'); if (c === null) return;
      var p = {}, mo = $('#d-month').value;
      if (name !== d.name) p.name = name; if (c !== d.start) p.start = c; if (mo !== d.startMonth) p.startMonth = mo;
      if (Object.keys(p).length) S.store.patch(d.id, p);
      closeModal(true); commit();
    };
    $('#d-del').onclick = function () { confirmBox(T('Delete {n} with all its payments?', { n: d.name }), T('Delete'), function () { S.store.removeDebt(d.id); commit(); }, function () { debtDialog(S.idx.debtById[d.id]); }); };
    $('#d-borrow').onclick = function () { borrowDialog(d); };
    $$('[data-delb]', m2).forEach(function (b) { b.onclick = function () { S.store.remove(b.getAttribute('data-delb')); commit(); debtDialog(S.idx.debtById[d.id]); }; });
    enterSubmits(m2, '#d-ok');
  }

  function borrowDialog(d) {
    var cm = S.view === 'month' ? S.month : C.currentMonth(), mo = cm < d.startMonth ? d.startMonth : cm;
    var h = '<h3>' + esc(T('Borrowed more')) + ' · ' + esc(d.name) + xBtn() + '</h3>' +
      '<div class="muted small">' + esc(T('Raises what you owe {n}.', { n: d.name })) + '</div>' +
      amountField('b-amt', 0, T('Amount borrowed')) +
      '<label class="f" for="b-month">' + esc(T('Month')) + '</label>' + monthSelect('b-month', mo) +
      '<label class="f" for="b-note">' + esc(T('Note (optional)')) + '</label><input class="txt" id="b-note" maxlength="120">' +
      '<label class="chk"><input type="checkbox" id="b-cash">' + esc(T('I got this as money – add it to that month’s money in')) + '</label>' +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="b-ok">' + esc(T('Add')) + '</button></div>';
    var m = openModal(h);
    $('#b-ok').onclick = function () {
      var c = readAmount('b-amt'); if (c === null) return;
      if (!c) { toast(T('Enter an amount'), true); return; }
      var month = $('#b-month').value;
      if (month < d.startMonth) { toast(T('Month is before the debt starts'), true); return; }
      S.store.addBorrow(d.id, month, c, $('#b-note').value.trim(), $('#b-cash').checked); closeModal(true); commit();
      toast(d.name + ': +' + eur(c));
    };
    enterSubmits(m, '#b-ok');
  }

  function suiteDialog() {
    var apps = (window.MYSUITE_APPS && window.MYSUITE_APPS.apps) || [];
    var h = '<h3>MYSUITE' + xBtn() + '</h3><div class="muted small">' + esc(T('All MY apps')) + '</div><div class="applist" style="margin-top:8px">';
    apps.forEach(function (a) {
      h += '<div class="row">' + appIcon(a.letters) + '<span class="name"><b>' + esc(a.name) + '</b>' + (a.paused ? ' <span class="chip">' + esc(T('Paused')) + '</span>' : '') + '<span class="sub" style="white-space:normal">' + esc(a.description) + '</span></span></div>';
    });
    h += '</div><div class="muted small" style="margin-top:12px">' + esc(T('This is {t}. List bundled {d}.', { t: 'MYSUITE · MYCASH v' + VERSION, d: (window.MYSUITE_APPS && window.MYSUITE_APPS.bundled) || '' })) + '</div>';
    openModal(h);
  }

  function renameDialog() {
    var m = openModal('<h3>' + esc(T('Device name')) + xBtn() + '</h3><label class="f" for="r-name">' + esc(T('Shown on your other devices')) + '</label><input class="txt" id="r-name" maxlength="40" value="' + esc(S.info.name) + '">' +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="r-ok">' + esc(T('Save')) + '</button></div>');
    $('#r-ok').onclick = function () { var n = readName('r-name'); if (n === null) return; N.call('setName', [n]).then(function (i) { S.info = i; closeModal(true); render(); }); };
    enterSubmits(m, '#r-ok');
  }

  // ----- settings: language, reset -----
  // Settings window (MYSUITE §4: sidebar with General, Apps and About pinned at the bottom; on phones the same
  // sections as tabs at the top).
  function settingsDialog(tab) {
    tab = tab || S.setTab || 'general'; S.setTab = tab;
    var plat = N.platform === 'android' ? 'Android' : N.platform === 'windows' ? 'Windows' : T('Browser preview');
    var secs = [['general', T('General'), 'cog'], ['data', T('Data'), 'alert'], ['apps', T('Apps'), 'home'], ['about', T('About'), 'info']];
    var body = '';
    if (tab === 'general') body = '<div class="fsh">' + ic('globe') + esc(T('Language')) + '</div>' + seg('s-lang', [['de', 'Deutsch'], ['en', 'English']], S.lang) +
      '<div class="muted small" style="margin-top:8px">' + esc(T('Amounts always use the German format, e.g. 1.234,56 €.')) + '</div>';
    else if (tab === 'data') body = '<div class="fs danger-zone" style="margin-top:0"><div class="fsh">' + ic('alert') + esc(T('Reset all data')) + '</div><div class="muted small">' + esc(T('Deletes everything MYCASH stored on this device: debts, payments, recurring entries, pairings with other devices, the device name, settings and the app cache.')) + '</div>' +
      '<div class="btns"><button class="btn danger" id="s-reset">' + ic('trash') + esc(T('Reset all data…')) + '</button></div></div>';
    else if (tab === 'apps') {
      body = '<div class="fsh">' + ic('home') + esc(T('All MY apps')) + '</div><div class="applist">';
      ((window.MYSUITE_APPS && window.MYSUITE_APPS.apps) || []).forEach(function (a) {
        body += '<div class="row">' + appIcon(a.letters) + '<span class="name"><b>' + esc(a.name) + '</b>' + (a.paused ? ' <span class="chip">' + esc(T('Paused')) + '</span>' : '') + '<span class="sub" style="white-space:normal">' + esc(a.description) + '</span></span></div>';
      });
      body += '</div>';
    } else body = '<div class="about">' + appIcon('C$') + '<div><b>MYCASH</b> v' + VERSION + '<div class="tag" style="padding:0;cursor:default">' + tagHTML() + '</div></div></div>' +
      '<div class="muted small" style="margin-top:12px">' + esc(plat) + (S.info ? ' · ' + esc(S.info.name || '') : '') + '<br>' + esc(T('All data stays on your devices. Sync only works in your local network.')) + '</div>';
    var nav = '<div class="setnav">';
    secs.forEach(function (x) { nav += '<button class="' + (x[0] === tab ? 'on' : '') + (x[0] === 'about' ? ' pin' : '') + '" data-st="' + x[0] + '">' + ic(x[2]) + '<span>' + esc(x[1]) + '</span></button>'; });
    nav += '</div>';
    var h = '<h3>' + ic('cog') + esc(T('Settings')) + xBtn() + '</h3><div class="setwrap">' + nav + '<div class="setbody">' + body + '</div></div>' +
      '<div class="acts"><span class="grow"></span><button class="btn primary" data-a="close">' + esc(T('Done')) + '</button></div>';
    var m = openModal(h);
    m.querySelector('.dlg').classList.add('settings');
    $$('[data-st]', m).forEach(function (b) { b.onclick = function () { settingsDialog(b.getAttribute('data-st')); }; });
    bindSegs(m, function () {
      var l = segVal('s-lang'); if (l === S.lang) return;
      S.lang = l; S.prefs.lang = l; savePrefs(); render(); settingsDialog('general');
    });
    if ($('#s-reset')) $('#s-reset').onclick = resetStep1;
  }
  function resetStep1() {
    var h = '<h3 class="bad-t">' + ic('alert') + esc(T('Reset all data?')) + xBtn() + '</h3>' +
      '<div class="muted">' + esc(T('This deletes on this device:')) + '</div><ul class="small list">' +
      '<li>' + esc(T('all debts, payments and borrowings')) + '</li><li>' + esc(T('all recurring income, living costs and subscriptions')) + '</li>' +
      '<li>' + esc(T('all pairings with other devices and this device’s sync identity')) + '</li><li>' + esc(T('settings, language and the app cache')) + '</li></ul>' +
      '<div class="muted small">' + esc(T('Paired devices keep their own copy. Remove the pairing there too, otherwise the next sync brings the data back.')) + '</div>' +
      '<label class="chk"><input type="checkbox" id="rs-ok1">' + esc(T('I understand that this cannot be undone.')) + '</label>' +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn danger" id="rs-next" disabled>' + esc(T('Continue')) + '</button></div>';
    openModal(h, function () { settingsDialog('data'); });
    $('#rs-ok1').onchange = function () { $('#rs-next').disabled = !$('#rs-ok1').checked; };
    $('#rs-next').onclick = resetStep2;
  }
  function resetStep2() {
    var word = T('DELETE');
    var h = '<h3 class="bad-t">' + ic('alert') + esc(T('Last step')) + xBtn() + '</h3>' +
      '<div class="muted">' + esc(T('Type {w} to delete all MYCASH data on this device.', { w: word })) + '</div>' +
      '<input class="txt codein" id="rs-word" autocomplete="off" autocapitalize="characters" spellcheck="false" style="margin-top:14px;letter-spacing:.1em">' +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary dangerfill" id="rs-go" disabled>' + ic('trash') + esc(T('Delete everything')) + '</button></div>';
    openModal(h, function () { settingsDialog('data'); });
    var inp = $('#rs-word');
    setTimeout(function () { inp.focus(); }, 50);
    inp.oninput = function () { $('#rs-go').disabled = inp.value.trim().toUpperCase() !== word; };
    $('#rs-go').onclick = function () {
      if (inp.value.trim().toUpperCase() !== word) return;
      $('#rs-go').disabled = true;
      clearTimeout(saveTimer); saveTimer = null; S.resetting = true;
      N.call('reset').then(function (r) {
        if (!r || !r.ok) { S.resetting = false; toast(T('Reset failed') + ': ' + ((r && r.error) || '?'), true); return; }
        S.modal = null; closeModal(true);
        document.getElementById('app').innerHTML = '<div class="empty" style="margin-top:30vh">' + ic('check') + esc(T('All data deleted. MYCASH restarts…')) + '</div>';
        // the native side restarts the app; the browser preview reloads itself
      });
    };
  }

  // ---------- PDF export ----------
  function exportDialog(kind) {
    var h = '<h3>' + ic('file') + esc(T('Export PDF')) + xBtn() + '</h3><div class="muted small">' + esc(T('DIN A4 report with white background and simple tables.')) + '</div>';
    if (!kind) h += '<label class="f">' + esc(T('Report')) + '</label>' + seg('x-kind', [['month', T('Month')], ['overview', T('Overview')]], 'month');
    h += '<div id="x-monthbox"><label class="f" for="x-month">' + esc(T('Month')) + '</label>' + monthSelect('x-month', S.view === 'month' ? S.month : C.currentMonth()) + '</div>' +
      '<label class="f">' + esc(T('Orientation')) + '</label>' + seg('x-or', [['portrait', T('Portrait')], ['landscape', T('Landscape')]], S.prefs.pdfOrientation || 'portrait') +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="x-ok">' + ic('file') + esc(T('Create PDF')) + '</button></div>';
    var m = openModal(h);
    var k = function () { return kind || segVal('x-kind'); };
    var upd = function () { $('#x-monthbox').style.display = k() === 'month' ? '' : 'none'; };
    bindSegs(m, upd); upd();
    $('#x-ok').onclick = function () {
      var land = segVal('x-or') === 'landscape', which = k(), mo = $('#x-month').value, b = $('#x-ok');
      S.prefs.pdfOrientation = land ? 'landscape' : 'portrait'; savePrefs();
      b.disabled = true;
      var doc, name;
      try {
        if (which === 'month') { doc = monthPdf(mo, land); name = 'MYCASH-' + mo + '.pdf'; }
        else { doc = overviewPdf(land); name = 'MYCASH-' + T('Overview') + '-' + C.today() + '.pdf'; }
      } catch (err) { b.disabled = false; toast(T('PDF could not be created') + ': ' + err, true); return; }
      N.call('savePdf', [name, doc.base64()]).then(function (r) {
        b.disabled = false;
        if (!r || r.cancel) return;
        if (!r.ok) { toast(T('PDF could not be saved') + ': ' + (r.error || '?'), true); return; }
        S.modal = null; closeModal(true);
        pdfSaved(r, name);
      });
    };
  }
  function pdfSaved(r, name) {
    var can = N.platform === 'android' ? [['share', T('Share'), 'share'], ['open', T('Open'), 'file']] : N.platform === 'windows' ? [['open', T('Open'), 'file'], ['folder', T('Show in folder'), 'link']] : [];
    var h = '<h3>' + ic('check') + esc(T('PDF saved')) + xBtn() + '</h3><div class="muted small" style="word-break:break-all">' + esc(r.path || r.name || name) + '</div><div class="acts">';
    can.forEach(function (c) { h += '<button class="btn" data-pdf="' + c[0] + '">' + ic(c[2]) + esc(c[1]) + '</button>'; });
    h += '<span class="grow"></span><button class="btn primary" data-a="close">' + esc(T('Done')) + '</button></div>';
    var m = openModal(h);
    $$('[data-pdf]', m).forEach(function (b) { b.onclick = function () { N.call('pdfAction', [b.getAttribute('data-pdf'), r.uri || r.path || '']).then(function (x) { if (x && !x.ok) toast(x.error || '?', true); }); }; });
  }
  function exportStamp() {
    var d = new Date();
    return T('Exported {d}, {t}', { d: C.formatDate(C.today(d)), t: C.pad2(d.getHours()) + ':' + C.pad2(d.getMinutes()) });
  }
  function pdfBase(title, subtitle, land, blocks) {
    return window.MCPdf.report({ landscape: land, title: title, subtitle: subtitle, exported: exportStamp(), brand: 'MYCASH v' + VERSION,
      markLabel: T('Export from MYCASH'), pageLabel: function (i, n) { return T('Page {i} of {n}', { i: i, n: n }); }, blocks: blocks });
  }
  function monthPdf(month, land) {
    var s = C.monthSummary(S.idx, month), t = s.totals, neg = s.surplus < 0, COL = window.MCPdf.COL;
    var dates = function (r) { return r.dates.map(function (x) { return fdate(x, true); }).join(', '); };
    var blocks = [];
    var sum = [[T('Income'), '+ ' + eur(t.income)]];
    if (t.borrowedCash) sum.push([T('Borrowed cash'), '+ ' + eur(t.borrowedCash)]);
    sum.push([T('Living costs'), '- ' + eur(t.costs)], [T('Subscriptions'), '- ' + eur(t.subs)], [T('Debt payments'), '- ' + eur(t.payments)]);
    blocks.push({ title: T('Summary'), cols: [{ h: T('Item'), w: 3 }, { h: T('Amount'), w: 1.2, align: 'right' }], rows: sum,
      foot: [neg ? T('Shortfall') : T('Surplus'), { t: eur(s.surplus), color: neg ? COL.bad : COL.good }] });
    blocks.push({ title: T('Income'), empty: T('No entries'), cols: land ? [{ h: T('Name'), w: 3 }, { h: T('Schedule'), w: 3 }, { h: T('Charged on'), w: 2.2 }, { h: T('Account'), w: 2 }, { h: T('Amount'), w: 1.6, align: 'right' }] : [{ h: T('Name'), w: 3 }, { h: T('Charged on'), w: 2 }, { h: T('Amount'), w: 1.5, align: 'right' }],
      rows: s.incomes.map(function (r) { return land ? [r.entry.name, schedText(r.entry), dates(r), r.entry.method || '', eur(r.amount)] : [r.entry.name, dates(r), eur(r.amount)]; }),
      foot: land ? [T('Total'), '', '', '', eur(t.income)] : [T('Total'), '', eur(t.income)] });
    blocks.push({ title: T('Living costs'), empty: T('No entries'), cols: land ? [{ h: T('Category'), w: 2 }, { h: T('Name'), w: 3 }, { h: T('Schedule'), w: 3 }, { h: T('Charged on'), w: 2 }, { h: T('Payment method'), w: 2 }, { h: T('Amount'), w: 1.6, align: 'right' }] : [{ h: T('Category'), w: 1.6 }, { h: T('Name'), w: 2.6 }, { h: T('Charged on'), w: 1.6 }, { h: T('Amount'), w: 1.4, align: 'right' }],
      rows: s.costs.slice().sort(function (a, b) { var x = C.COST_CATEGORIES.indexOf(a.entry.cat), y = C.COST_CATEGORIES.indexOf(b.entry.cat); return x - y; }).map(function (r) { return land ? [catLabel(r.entry.cat), r.entry.name, schedText(r.entry), dates(r), r.entry.method || '', eur(r.amount)] : [catLabel(r.entry.cat), r.entry.name, dates(r), eur(r.amount)]; }),
      foot: land ? [T('Total'), '', '', '', '', eur(t.costs)] : [T('Total'), '', '', eur(t.costs)] });
    blocks.push({ title: T('Subscriptions'), empty: T('No entries'), cols: land ? [{ h: T('Name'), w: 3 }, { h: T('Category'), w: 2 }, { h: T('Schedule'), w: 3 }, { h: T('Charged on'), w: 2 }, { h: T('Payment method'), w: 2 }, { h: T('Amount'), w: 1.6, align: 'right' }] : [{ h: T('Name'), w: 2.6 }, { h: T('Schedule'), w: 2.6 }, { h: T('Charged on'), w: 1.4 }, { h: T('Amount'), w: 1.4, align: 'right' }],
      rows: s.subs.map(function (r) { return land ? [r.entry.name, catLabel(r.entry.cat), schedText(r.entry), dates(r), r.entry.method || '', eur(r.amount)] : [r.entry.name, schedText(r.entry), dates(r), eur(r.amount)]; }),
      foot: land ? [T('Total'), '', '', '', '', eur(t.subs)] : [T('Total'), '', '', eur(t.subs)] });
    blocks.push({ title: T('Debt payments'), empty: T('No open debts'), cols: [{ h: T('Debt'), w: 2.6 }, { h: T('Owed at start'), w: 1.6, align: 'right' }, { h: T('Borrowed'), w: 1.4, align: 'right' }, { h: T('Payment'), w: 1.4, align: 'right' }, { h: T('Left after'), w: 1.6, align: 'right' }],
      rows: s.debts.map(function (x) { return [x.debt.name, eur(x.before), x.borrowed ? '+' + eur(x.borrowed) : '–', eur(x.payment), eur(x.after)]; }),
      foot: [T('Total'), '', t.borrowed ? '+' + eur(t.borrowed) : '', eur(t.payments), ''] });
    return pdfBase(T('Monthly report {m}', { m: monthLabel(month) }), T('Income, living costs, subscriptions and debt payments'), land, blocks);
  }
  function overviewPdf(land) {
    var cur = C.currentMonth(), ov = C.debtOverview(S.idx, cur), months = overviewRange(), COL = window.MCPdf.COL;
    var blocks = [];
    blocks.push({ title: T('All debts'), note: T('as of end of {m}', { m: monthLabel(cur) }), empty: T('No debts yet.'),
      cols: [{ h: T('Debt'), w: 2.6 }, { h: T('Start'), w: 1.3 }, { h: T('Start amount'), w: 1.5, align: 'right' }, { h: T('Borrowed'), w: 1.4, align: 'right' }, { h: T('Paid'), w: 1.4, align: 'right' }, { h: T('Remaining'), w: 1.6, align: 'right' }].concat(land ? [{ h: T('After all planned'), w: 1.7, align: 'right' }] : []),
      rows: ov.rows.map(function (r) { return [r.debt.name, monthLabel(r.debt.startMonth, true), eur(r.debt.start), eur(r.borrowed), eur(r.paid), r.status === 'paid' ? { t: T('Paid off'), color: COL.good } : eur(r.remaining)].concat(land ? [eur(r.remainingAll)] : []); }),
      foot: [T('Total'), '', '', '', '', eur(ov.total)].concat(land ? [''] : []) });
    var rows = months.map(function (m) { return C.monthSummary(S.idx, m); });
    blocks.push({ title: T('Month by month'), cols: [{ h: T('Month'), w: 1.5 }, { h: T('Income'), w: 1.5, align: 'right' }, { h: T('Living costs'), w: 1.5, align: 'right' }, { h: land ? T('Subscriptions') : T('Subs'), w: 1.3, align: 'right' }, { h: land ? T('Debt payments') : T('Payments'), w: 1.5, align: 'right' }, { h: T('Surplus'), w: 1.5, align: 'right' }, { h: T('Still owed'), w: 1.5, align: 'right' }],
      rows: rows.map(function (s) { return [{ t: monthLabel(s.month, true), bold: s.month === cur }, eur(s.totals.income + s.totals.borrowedCash), eur(s.totals.costs), eur(s.totals.subs), eur(s.totals.payments), { t: eur(s.surplus), color: s.surplus < 0 ? COL.bad : COL.good }, eur(owedAt(s.month))]; }) });
    var maxCols = land ? 6 : 3, ds = S.idx.debts.slice(0, maxCols);
    if (ds.length) blocks.push({ title: T('Payments per debt'), note: S.idx.debts.length > maxCols ? T('first {n} debts; use landscape for more', { n: maxCols }) : '',
      cols: [{ h: T('Month'), w: 1.4 }].concat(ds.map(function (d) { return { h: d.name, w: 1.6, align: 'right' }; })),
      rows: rows.filter(function (s) { return s.debts.some(function (x) { return x.payment || x.borrowed; }); }).map(function (s) {
        return [monthLabel(s.month, true)].concat(ds.map(function (d) { var x = null; s.debts.forEach(function (y) { if (y.debt.id === d.id) x = y; }); return x ? (x.payment ? '-' + eur(x.payment) : '') + (x.borrowed ? ' +' + eur(x.borrowed) : '') : '–'; }));
      }), empty: T('No payments planned') });
    return pdfBase(T('Overview'), T('{a} to {b} · debts and monthly cash flow', { a: monthLabel(months[0]), b: monthLabel(months[months.length - 1]) }), land, blocks);
  }
  window.MCReports = { monthPdf: function (m, l) { return monthPdf(m, l); }, overviewPdf: function (l) { return overviewPdf(l); } };

  // ---------- pairing ----------
  function qrSVG(mx) {
    var n = mx.n, q = 2, h = '<svg class="qr" viewBox="0 0 ' + (n + 2 * q) + ' ' + (n + 2 * q) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="';
    for (var y = 0; y < n; y++) { var row = mx.rows[y]; for (var x = 0; x < n; x++) if (row.charAt(x) === '1') h += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z'; }
    return h + '"/></svg>';
  }
  var pairPoll = null;
  function stopPoll() { clearInterval(pairPoll); pairPoll = null; }
  function pairShow() {
    N.call('pairStart').then(function (p) {
      var base = '<h3>' + esc(T('Pair a device')) + xBtn() + '</h3>';
      openModal(base + '<div id="pairbody"></div>', function () { stopPoll(); N.call('pairStatus').then(function (st) { if (st.state !== 'done') N.call('pairCancel'); }); });
      var body = $('#pairbody');
      var showQR = function () {
        body.innerHTML = '<div class="muted small">' + esc(N.platform === 'android' ? T('On your other device open MYCASH → Sync → Scan code.') : T('On your other device open MYCASH → Sync → Scan code (phone) or Enter pairing text.')) + '</div>' + qrSVG(p.matrix) +
          (p.ips && p.ips.length === 0 ? '<div class="warn-t small">' + ic('alert') + ' ' + esc(T('This device has no network address. Connect to your Wi-Fi first.')) + '</div>' : '') +
          '<label class="f">' + esc(T('Pairing text (for a PC without camera)')) + '</label><div class="pairtext" id="ptext">' + esc(p.qr) + '</div>' +
          '<div class="btns"><button class="btn small" id="pcopy">' + esc(T('Copy text')) + '</button></div><div class="muted small" style="margin-top:10px">' + esc(T('Waiting for the other device… valid for 10 minutes.')) + '</div>';
        $('#pcopy').onclick = function () { copyText(p.qr); };
      };
      showQR();
      var last = '';
      stopPoll();
      pairPoll = setInterval(function () {
        N.call('pairStatus').then(function (st) {
          var key = st.state + (st.code || '') + (st.tries || 0);
          if (key === last) return; last = key;
          if (!$('#pairbody')) { stopPoll(); return; }
          if (st.state === 'code') body.innerHTML = '<div class="muted">' + esc(T('{n} wants to pair. Type this code on it:', { n: st.peerName || T('A device') })) + '</div><div class="code">' + esc(st.code.slice(0, 3) + ' ' + st.code.slice(3)) + '</div>' + (st.tries ? '<div class="warn-t small" style="text-align:center">' + esc(T('Wrong code entered {n}x', { n: st.tries })) + '</div>' : '') + '<div class="muted small" style="text-align:center">' + esc(T('Never type this code anywhere else.')) + '</div>';
          else if (st.state === 'done') { stopPoll(); body.innerHTML = '<div class="code" style="font-size:22px;letter-spacing:0">' + ic('check') + ' ' + esc(T('Paired with {n}', { n: st.peerName })) + '</div><div class="acts"><span class="grow"></span><button class="btn primary" id="pdone">' + esc(T('Done')) + '</button></div>'; $('#pdone').onclick = function () { closeModal(); }; refreshSync(); }
          else if (st.state === 'failed') { stopPoll(); body.innerHTML = '<div class="bad-t" style="margin:12px 0">' + ic('alert') + ' ' + esc(st.error || T('Pairing failed')) + '</div><div class="acts"><span class="grow"></span><button class="btn primary" id="pagain">' + esc(T('Try again')) + '</button></div>'; $('#pagain').onclick = pairShow; }
        });
      }, 800);
    });
  }
  function copyText(t) {
    var done = function () { toast(T('Copied')); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} ta.remove(); }
  }
  function pairScan() {
    N.call('scan').then(function (r) {
      if (r && r.text) pairJoin(r.text);
      else if (r && r.error) toast(T(r.error), true);
    });
  }
  function pairTextDialog() {
    var m = openModal('<h3>' + esc(T('Enter pairing text')) + xBtn() + '</h3><div class="muted small">' + esc(T('On the other device tap “Show pairing code” and copy the text under the QR code.')) + '</div>' +
      '<label class="f" for="pt-in">' + esc(T('Pairing text')) + '</label><input class="txt" id="pt-in" placeholder="MYCASH1;…" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="pt-ok">' + esc(T('Connect')) + '</button></div>');
    $('#pt-ok').onclick = function () { var v = $('#pt-in').value.trim(); if (!v) return; pairJoin(v); };
    enterSubmits(m, '#pt-ok');
  }
  function pairJoin(text) {
    openModal('<h3>' + esc(T('Pairing…')) + '</h3><div class="muted">' + esc(T('Connecting to the other device…')) + '</div>');
    N.call('pairJoin', [text]).then(function (r) {
      if (!r.ok) { openModal('<h3>' + esc(T('Could not connect')) + xBtn() + '</h3><div class="bad-t">' + esc(r.error || T('failed')) + '</div><div class="muted small" style="margin-top:8px">' + esc(T('Both devices must be in the same network and MYCASH must be open on the other one.')) + '</div><div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Close')) + '</button></div>'); return; }
      var m = openModal('<h3>' + esc(T('Confirm pairing')) + xBtn() + '</h3><div class="muted">' + T('Type the 6-digit code shown on {n}.', { n: '<b style="color:var(--ms-text)">' + esc(r.hostName) + '</b>' }) + '</div>' +
        '<input class="txt codein" id="pc-in" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="000000" style="margin-top:16px"><div id="pc-err" class="bad-t small" style="margin-top:8px"></div>' +
        '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="pc-ok">' + esc(T('Pair')) + '</button></div>', function () { N.call('pairCancel'); });
      setTimeout(function () { var i = $('#pc-in'); if (i) i.focus(); }, 50);
      $('#pc-ok').onclick = function () {
        var b = $('#pc-ok'); b.disabled = true;
        N.call('pairConfirm', [$('#pc-in').value]).then(function (c) {
          if (!$('#pc-ok')) return;
          b.disabled = false;
          if (!c.ok) { $('#pc-err').textContent = c.error || T('failed'); if ((c.error || '').indexOf('cancelled') >= 0) b.disabled = true; return; }
          S.modal = null; // keep the pairing, don't cancel on close
          openModal('<h3>' + ic('check') + ' ' + esc(T('Paired with {n}', { n: c.peer.name })) + '</h3><div class="muted">' + esc(T('Syncing now…')) + '</div><div class="acts"><span class="grow"></span><button class="btn primary" data-a="close">' + esc(T('Done')) + '</button></div>');
          refreshSync().then(function () { syncPeer(c.peer.id, true); });
        });
      };
      enterSubmits(m, '#pc-ok');
    });
  }

  // ---------- sync ----------
  function refreshSync() {
    return Promise.all([N.call('info'), N.call('peers')]).then(function (r) { S.info = r[0]; S.peers = r[1] || []; if (!S.modal && !$('#modal')) render(); });
  }
  function syncPeer(id, loud) {
    if (S.syncing[id] || S.resetting) return Promise.resolve();
    S.syncing[id] = true; if (!$('#modal')) render();
    return saveNow().then(function () {
      return window.MCSync.syncWithPeer(N, id, function () { return S.store.doc; }, function (d) {
        useDoc(d); if (!$('#modal')) render(); return saveNow();
      });
    }).then(function (r) {
      delete S.syncing[id];
      var p = S.peers.filter(function (x) { return x.id === id; })[0], nm = p ? p.name : T('device');
      if (r.ok) { S.lastSyncMsg = T('synced {t}', { t: new Date().toTimeString().slice(0, 5) }); if (loud) toast(T('Synced with {n}', { n: nm }) + (r.received ? ' · ' + T('new data received') : '') + (r.sent ? ' · ' + T('sent changes') : '')); }
      else if (loud) toast(nm + ': ' + r.error, true);
      return refreshSync();
    }, function (e) { delete S.syncing[id]; if (loud) toast(String(e), true); if (!$('#modal')) render(); });
  }
  function syncAll(loud) { return S.peers.reduce(function (p, peer) { return p.then(function () { return syncPeer(peer.id, loud); }); }, Promise.resolve()); }

  // ---------- start ----------
  function pickLayout() { S.layout = N.platform === 'windows' ? 'desktop' : N.platform === 'android' ? 'mobile' : (window.innerWidth >= 900 ? 'desktop' : 'mobile'); }
  function splash() {
    if (N.platform === 'android') return Promise.resolve(); // native start screen there
    var s = document.createElement('div'); s.id = 'splash';
    s.innerHTML = appIcon('C$') + '<div class="tag" style="font-size:14px">' + tagHTML() + '</div>';
    document.body.appendChild(s);
    return new Promise(function (res) { setTimeout(function () { s.style.opacity = '0'; setTimeout(function () { s.remove(); res(); }, 200); }, 1000); });
  }
  function start() {
    pickLayout();
    window.addEventListener('resize', function () { var l = S.layout; pickLayout(); if (l !== S.layout) render(); });
    N.on(function (ev) {
      if (S.resetting) return;
      if (ev === 'change') reloadFromNative().then(refreshSync);
      else if (ev === 'pair') { if (!pairPoll) refreshSync(); }
      else if (ev === 'resume') { refreshSync().then(function () { syncAll(false); }); }
      else if (ev === 'back') { if ($('#modal')) closeModal(); else if (S.view !== 'dash') go('dash'); else N.call('exit'); }
    });
    var sp = splash();
    Promise.all([N.call('info'), N.call('load'), N.call('peers'), N.call('prefs')]).then(function (r) {
      S.info = r[0]; S.peers = r[2] || [];
      try { S.prefs = JSON.parse(r[3] || '{}') || {}; } catch (e) { S.prefs = {}; }
      S.lang = S.prefs.lang === 'en' ? 'en' : 'de';
      var d = C.parseDoc(r[1]), bad = !d;
      if (!d) d = C.emptyDoc();
      var mig = useDoc(d);
      render();
      if (bad) toast(T('Stored data could not be read – started empty (old file kept as backup)'), true);
      if (mig) saveNow();
      if (window.MC_PRESET) window.MC_PRESET(S, C, commit, render);
      return sp.then(function () { setTimeout(function () { syncAll(false); }, 600); });
    });
  }
  window.MCApp = { state: S, render: render, commit: commit, syncAll: syncAll, go: go, action: action, entryDialog: function (e, k) { entryDialog(e, k); }, entryDetail: function (e) { entryDetail(e); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
