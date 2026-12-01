/* MYCASH UI (shared by Android and Windows). Plain DOM, re-rendered on every change.
 * 0.0.2: Dashboard, Months (view + debt payments), Recurring entries, Debts, Overview, Sync, Settings (EN/DE, reset),
 * PDF export, pop-ups that only close via Escape/back or their buttons.
 * 0.0.3: Payment methods ("Paid with" everywhere), creditors above debts, Bills (paid/open per month), bills and creditor PDFs. */
(function () {
  'use strict';
  var C = window.MCCore, N = window.MCN, I = window.MCI18n, VERSION = '0.0.4';
  var S = {
    store: null, idx: null, info: null, peers: [], view: 'dash', month: C.currentMonth(),
    layout: 'mobile', syncing: {}, lastSyncMsg: '', modal: null, lang: 'de', prefs: {}, showEnded: false,
    billMonth: C.currentMonth(), billProv: '', collapsed: {}, billRows: {}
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
    menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    cog: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    bank: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
    cash: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    bills: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
    xcircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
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
    return [['dash', T('Dashboard'), 'home'], ['rec', T('Recurring'), 'repeat'], ['month', T('Months'), 'calendar'], ['bills', T('Bills'), 'bills'],
      ['debts', T('Debts'), 'wallet'], ['pm', T('Payment methods'), 'card'], ['overview', T('Overview'), 'chart'], ['sync', T('Sync'), 'sync']];
  }
  function render() {
    var app = $('#app'); if (!app || !S.store) return;
    S.billRows = {};
    var sc = $('#main') ? $('#main').scrollTop : 0, focusId = document.activeElement && document.activeElement.id;
    document.body.className = S.layout;
    document.documentElement.lang = S.lang;
    var V = { dash: viewDash, month: viewMonth, rec: viewRec, bills: viewBills, debts: viewDebts, pm: viewPm, overview: viewOverview, sync: viewSync }[S.view] || viewDash;
    var body = V(), html = '', TB = tabs();
    // 0.0.4: no tab bar. Navigation is a floating menu button (bottom right) with a vertical menu panel above it.
    var menu = '<div id="navback" class="navback"></div><nav id="navmenu" class="navmenu" aria-label="' + esc(T('Menu')) + '" aria-hidden="true">';
    TB.forEach(function (t) { menu += '<button class="navitem' + (S.view === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '"' + (S.view === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[2]) + '<span>' + esc(t[1]) + '</span></button>'; });
    menu += '<div class="navsep"></div><button class="navitem" data-a="settings" id="cogbtn">' + ic('cog') + '<span>' + esc(T('Settings')) + '</span></button></nav>' +
      '<button id="fab" class="fab" aria-expanded="false" aria-controls="navmenu" title="' + esc(T('Menu')) + '" aria-label="' + esc(T('Menu')) + '">' +
      '<span class="fi fi-menu">' + ic('menu') + '</span><span class="fi fi-x">' + ic('x') + '</span></button>';
    if (S.layout === 'desktop') {
      html += '<div class="topbar" id="tb"><div class="brand">' + appIcon('C$', 'logo') + 'MYCASH</div>';
      html += '<div class="drag" id="drag"></div>';
      if (N.platform === 'windows') html += '<div class="winbtns"><button data-win="min" title="' + esc(T('Minimize')) + '">' + ic('min') + '</button><button data-win="max" title="' + esc(T('Maximize')) + '">' + ic('max') + '</button><button class="close" data-win="close" title="' + esc(T('Close')) + '">' + ic('x') + '</button></div>';
      html += '</div><div id="main"><div class="page">' + body + '</div></div>';
      html += '<div class="footer"><span class="side">' + esc(syncFooter()) + '</span><button class="tag" data-a="suite">' + tagHTML() + '</button><span class="side"></span></div>';
      if (N.platform === 'windows') ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'].forEach(function (e) { html += '<div class="edge ' + e + '" data-edge="' + e + '"></div>'; });
    } else {
      html += '<div id="main"><div class="page">' + body + '</div></div>';
      html += '<div class="tagrow"><button class="tag" data-a="suite">' + tagHTML() + '</button></div>';
    }
    html += menu;
    app.innerHTML = html;
    $('#main').scrollTop = sc;
    if (focusId && document.getElementById(focusId) && !$('#modal')) { var el = document.getElementById(focusId); el.focus(); }
    $('#fab').onclick = function () { setMenu(!menuOpen()); };
    $('#navback').onclick = function () { setMenu(false); };
    bindPage();
  }
  function menuOpen() { var f = $('#fab'); return !!(f && f.classList.contains('open')); }
  function setMenu(open) {
    var f = $('#fab'), m = $('#navmenu'), b = $('#navback'); if (!f) return;
    [f, m, b].forEach(function (x) { x.classList.toggle('open', open); });
    f.setAttribute('aria-expanded', open ? 'true' : 'false'); m.setAttribute('aria-hidden', open ? 'false' : 'true');
    var lb = open ? T('Close menu') : T('Menu'); f.title = lb; f.setAttribute('aria-label', lb);
    if (open) { var on = $('.navitem.on', m); if (on) on.scrollIntoView({ block: 'nearest' }); }
  }
  function syncFooter() {
    if (!S.info) return '';
    var n = S.peers.length;
    if (!S.info.listening) return T('Sync off') + ': ' + (S.info.listenError || T('port in use'));
    return n ? (n === 1 ? T('1 paired device') : T('{n} paired devices', { n: n })) + (S.lastSyncMsg ? ' · ' + S.lastSyncMsg : '') : T('No paired devices');
  }
  function monthSwitcher(val, pre) {
    var cur = C.currentMonth(); val = val || S.month; pre = pre || 'm';
    return '<div class="monthsw"><button class="btn ghost icon" data-a="' + pre + 'prev" title="' + esc(T('Previous month')) + '">' + ic('left') + '</button>' +
      '<span class="lbl">' + esc(monthLabel(val)) + '</span>' +
      '<button class="btn ghost icon" data-a="' + pre + 'next" title="' + esc(T('Next month')) + '">' + ic('right') + '</button>' +
      (val !== cur ? '<button class="btn small" data-a="' + pre + 'today">' + esc(T('Today')) + '</button>' : '') + '</div>';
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
      sumRow(T('Living costs'), t.costs, '-') + sumRow(T('Subscriptions'), t.subs, '-') + (t.bills ? sumRow(T('Other bills'), t.bills, '-') : '') + sumRow(T('Debt payments'), t.payments, '-') +
      '<div class="row total"><span class="name">' + esc(neg ? T('Shortfall') : T('Surplus')) + '</span><span class="num ' + (neg ? 'bad-t' : 'good-t') + '">' + eur(s.surplus) + '</span></div></div></div>';
  }

  // ---------- payment methods, creditors: shared helpers (0.0.3) ----------
  var PM_ICON = { bank: 'bank', card: 'card', cash: 'cash', paypal: 'wallet', other: 'wallet' };
  function pmTypeLabel(t) { return { bank: T('Bank account'), card: T('Card'), cash: T('Cash'), paypal: T('PayPal'), other: T('Other') }[t] || T('Other'); }
  function credTypeLabel(t) { return t === 'institution' ? T('Institution') : T('Person'); }
  function credIcon(c) { return c ? (c.ctype === 'institution' ? 'bank' : 'user') : 'alert'; }
  function credName(c) { return c ? c.name : T('Unassigned'); }
  function debtName(d) { return C.debtFullName(S.idx, d); }
  function pmNameOf(rec) { return C.pmName(S.idx, rec); }
  function pmNameById(id) { var p = id && S.idx.pmById[id]; return p ? p.name : ''; }
  /** <select> of payment methods ('' = none). withNew adds "+ New payment method…" (an input appears). */
  function pmSelect(id, value, withNew, label) {
    var h = (label === false ? '' : '<label class="f" for="' + id + '">' + esc(label || T('Paid with')) + '</label>') +
      '<select class="txt pmsel" id="' + id + '"><option value="">' + esc(T('– none –')) + '</option>';
    S.idx.pms.forEach(function (p) { h += '<option value="' + esc(p.id) + '"' + (p.id === value ? ' selected' : '') + '>' + esc(p.name) + ' (' + esc(pmTypeLabel(p.ptype)) + ')</option>'; });
    if (withNew !== false) h += '<option value="__new">' + esc(T('+ New payment method…')) + '</option>';
    h += '</select>';
    if (withNew !== false) h += '<input class="txt" id="' + id + '-new" maxlength="60" style="display:none;margin-top:6px" placeholder="' + esc(T('Name, e.g. Girokonto, Visa, PayPal')) + '">';
    return h;
  }
  function bindPmSelects(m) {
    $$('select.pmsel', m).forEach(function (sel) {
      var nw = $('#' + sel.id + '-new', m); if (!nw) return;
      sel.addEventListener('change', function () { nw.style.display = sel.value === '__new' ? '' : 'none'; if (sel.value === '__new') nw.focus(); });
    });
  }
  /** Selected payment method id ('' = none); creates a new one when "+ New" was chosen. false = input missing. */
  function readPm(id) {
    var sel = $('#' + id); if (!sel) return '';
    if (sel.value !== '__new') return sel.value;
    var nw = $('#' + id + '-new'), n = nw ? nw.value.trim() : '';
    if (!n) { if (nw) { nw.classList.add('err'); nw.focus(); } toast(T('Enter a name for the new payment method'), true); return false; }
    var ex = S.idx.pmByName[C.normKey(n)]; if (ex) return ex.id;
    var p = S.store.addPm({ name: n, ptype: C.guessPmType(n) }); reindex(); return p.id;
  }
  function credSelect(id, value) {
    var h = '<select class="txt" id="' + id + '">';
    var groups = C.creditorOverview(S.idx, C.currentMonth()).groups, shown = {};
    groups.forEach(function (g) { if (g.cred) shown[g.cred.id] = 1; });
    S.idx.creds.forEach(function (c) { if (shown[c.id] || c.id === value) h += '<option value="' + esc(c.id) + '"' + (c.id === value ? ' selected' : '') + '>' + esc(c.name) + ' (' + esc(credTypeLabel(c.ctype)) + ')</option>'; });
    h += '<option value=""' + (!value ? ' selected' : '') + '>' + esc(T('Unassigned')) + '</option><option value="__new">' + esc(T('+ New creditor…')) + '</option></select>' +
      '<div id="' + id + '-newbox" style="display:none"><label class="f" for="' + id + '-name">' + esc(T('Name of the person or institution')) + '</label><input class="txt" id="' + id + '-name" maxlength="80" placeholder="' + esc(T('Laura, Sparkasse…')) + '">' +
      '<div style="margin-top:8px">' + seg(id + '-type', [['person', T('Person')], ['institution', T('Institution')]], 'person') + '</div></div>';
    return h;
  }
  function bindCredSelect(m, id) {
    var sel = $('#' + id, m), box = $('#' + id + '-newbox', m);
    sel.addEventListener('change', function () { box.style.display = sel.value === '__new' ? '' : 'none'; if (sel.value === '__new') $('#' + id + '-name').focus(); });
  }
  /** Selected creditor id ('' = unassigned), creates one for "+ New"; false = name missing. */
  function readCred(id) {
    var sel = $('#' + id); if (sel.value !== '__new') return sel.value;
    var n = $('#' + id + '-name').value.trim();
    if (!n) { $('#' + id + '-name').classList.add('err'); $('#' + id + '-name').focus(); toast(T('Enter a name'), true); return false; }
    var c = S.store.addCred({ name: n, ctype: segVal(id + '-type') || 'person' }); reindex(); return c.id;
  }
  function pct(part, whole) { return whole > 0 ? Math.max(0, Math.min(100, Math.round(100 * part / whole))) : 100; }

  // ---------- dashboard ----------
  function viewDash() {
    var cur = C.currentMonth(), td = C.today(), s = C.monthSummary(S.idx, cur), ov = C.debtOverview(S.idx, cur);
    var h = '<div class="pagehead"><h1>' + esc(T('Dashboard')) + '</h1><span class="muted">' + esc(monthLabel(cur)) + '</span></div>';
    var month = surplusCard(s, monthLabel(cur));
    var open = ov.rows.filter(function (r) { return r.status === 'open'; }), co = C.creditorOverview(S.idx, cur);
    var debts = '<div class="card"><h2>' + ic('wallet') + esc(T('Remaining debt')) + '<span class="sum num">' + eur(ov.total) + '</span></h2>';
    if (!ov.rows.length) debts += '<div class="muted small">' + esc(T('No debts yet.')) + '</div>';
    else debts += '<div class="muted small" style="margin-bottom:4px">' + esc(T('{a} open of {b} · end of {m}', { a: open.length, b: ov.rows.length, m: monthLabel(cur) })) + '</div>';
    co.groups.forEach(function (g) {
      var base = g.start + g.borrowed;
      debts += '<div class="row click" data-credgo="' + esc(g.id) + '"><span class="cico">' + ic(credIcon(g.cred)) + '</span><span class="name">' + esc(credName(g.cred)) +
        '<span class="sub">' + esc(g.rows.length === 1 ? (C.debtLabel(S.idx, g.rows[0].debt) !== credName(g.cred) ? C.debtLabel(S.idx, g.rows[0].debt) : T('1 debt')) : T('{n} debts', { n: g.rows.length })) + '</span>' +
        '<div class="progress"><div style="width:' + pct(base - g.total, base) + '%"></div></div></span><span class="num' + (!g.open ? ' good-t' : '') + '">' + (!g.open ? esc(T('Paid off')) : eur(g.total)) + '</span></div>';
    });
    debts += '</div>';
    var bl = C.billsInMonth(S.idx, cur), bt = C.billTotals(bl), bopen = bl.filter(function (b) { return !b.paid; });
    var bills = '<div class="card"><h2>' + ic('bills') + esc(T('Bills this month')) + '<span class="sum"><button class="btn small" data-tab="bills">' + esc(T('Open Bills')) + '</button></span></h2>';
    if (!bl.length) bills += '<div class="muted small">' + esc(T('No bills this month.')) + '</div>';
    else {
      bills += '<div class="billstats"><div><span class="muted small">' + esc(T('Paid')) + '</span><b class="num good-t">' + eur(bt.paid) + '</b></div><div><span class="muted small">' + esc(T('Unpaid')) + '</span><b class="num bad-t" id="dash-open">' + eur(bt.open) + '</b></div><div><span class="muted small">' + esc(T('Total')) + '</span><b class="num">' + eur(bt.total) + '</b></div></div>' +
        '<div class="progress red"><div style="width:' + pct(bt.paid, bt.total) + '%"></div></div><div class="muted small" style="margin-top:6px">' + esc(T('{a} of {b} bills paid', { a: bt.paidCount, b: bt.count })) + '</div>';
      bopen.slice(0, 4).forEach(function (b) {
        bills += '<div class="row"><button class="billtog small open" data-btog="' + esc(b.key) + '" title="' + esc(T('Mark as paid')) + '">' + ic('xcircle') + '</button><span class="name">' + esc(b.name) + '<span class="sub">' + esc((b.provider ? b.provider + ' · ' : '') + (b.due ? T('due {d}', { d: fdate(b.due, true) }) : monthLabel(cur))) + '</span></span><span class="num">' + eur(b.amount) + '</span></div>';
        S.billRows[b.key] = b;
      });
    }
    bills += '</div>';
    var up = C.upcoming(S.idx, td, 30, ['cost', 'sub', 'income']).slice(0, 8);
    var next = '<div class="card"><h2>' + ic('clock') + esc(T('Next 30 days')) + '</h2>';
    if (!up.length) next += '<div class="muted small">' + esc(T('No charges in the next 30 days.')) + ' <button class="btn small" data-tab="rec">' + esc(T('Add recurring entries')) + '</button></div>';
    up.forEach(function (u) {
      var inc = u.entry.kind === 'income';
      next += '<div class="row click" data-entry="' + esc(u.entry.id) + '"><span class="datebadge">' + esc(fdate(u.date, true)) + '</span><span class="name">' + esc(u.entry.name) + '<span class="sub">' + esc(kindLabel(u.entry.kind)) + (u.date === td ? ' · ' + esc(T('today')) : '') + '</span></span><span class="num ' + (inc ? 'good-t' : '') + '">' + (inc ? '+' : '-') + ' ' + eur(u.amount) + '</span></div>';
    });
    next += '</div>';
    var qa = [['rec', 'repeat', T('Recurring')], ['bills', 'bills', T('Bills')], ['debts', 'wallet', T('Debts')], ['pm', 'card', T('Payment methods')],
      ['month', 'calendar', T('Months')], ['overview', 'chart', T('Overview')], ['a:pdf', 'file', T('PDF export')], ['a:addentry', 'plus', T('New entry')]];
    var quick = '<div class="card"><h2>' + ic('home') + esc(T('Quick access')) + '</h2><div class="quick">';
    qa.forEach(function (q) {
      var attr = q[0].slice(0, 2) === 'a:' ? 'data-a="' + q[0].slice(2) + '"' : 'data-tab="' + q[0] + '"';
      quick += '<button class="qbtn" ' + attr + '>' + ic(q[1]) + '<span>' + esc(q[2]) + '</span></button>';
    });
    quick += '</div></div>';
    if (S.layout === 'desktop') return h + '<div class="grid two"><div class="col">' + month + bills + quick + '</div><div class="col">' + debts + next + '</div></div>';
    return h + '<div class="grid">' + month + bills + debts + next + quick + '</div>';
  }

  // ---------- months (view; the only input is the month's debt payments) ----------
  function viewMonth() {
    var s = C.monthSummary(S.idx, S.month), t = s.totals;
    var sum = surplusCard(s);
    var d = '<div class="card"><h2>' + ic('wallet') + esc(T('Debt payments')) + '<span class="sum num">' + eur(t.payments) + '</span></h2>';
    if (!s.debts.length) d += '<div class="empty">' + ic('wallet') + esc(S.idx.debts.length ? T('No open debts in {m}.', { m: monthLabel(S.month) }) : T('No debts yet.')) + '<div class="btns" style="justify-content:center"><button class="btn" data-a="adddebt">' + ic('plus') + esc(T('Add debt')) + '</button></div></div>';
    else d += '<div class="muted small" style="margin:-4px 0 6px">' + esc(T('Enter what you want to pay on each debt this month.')) + '</div>';
    var groups = {}, gorder = [];
    s.debts.forEach(function (x) { var c = S.idx.debtCred[x.debt.id] || ''; if (!groups[c]) { groups[c] = []; gorder.push(c); } groups[c].push(x); });
    gorder.sort(function (a, b) { var x = C.normKey(credName(S.idx.credById[a])), y = C.normKey(credName(S.idx.credById[b])); return !a ? 1 : !b ? -1 : x < y ? -1 : x > y ? 1 : 0; });
    gorder.forEach(function (cid) {
      var cr = S.idx.credById[cid], list = groups[cid], st = 0; list.forEach(function (x) { st += x.payment; });
      var single = list.length === 1 && C.debtFullName(S.idx, list[0].debt) === credName(cr);
      d += '<div class="catlabel credlabel">' + ic(credIcon(cr), 'tiny') + '<span>' + esc(credName(cr)) + '</span><span class="num">' + eur(st) + '</span></div>';
      list.forEach(function (x) {
        var over = x.payment > x.before + x.borrowed, pr = (S.idx.pays[x.debt.id] || []).filter(function (p) { return p.month === S.month; })[0];
        var lbl = single ? credName(cr) : C.debtLabel(S.idx, x.debt);
        d += '<div class="drow"><div class="top"><span class="name">' + esc(lbl) + '</span>' +
          '<input class="amt" id="pay-' + esc(x.debt.id) + '" data-pay="' + esc(x.debt.id) + '" inputmode="decimal" placeholder="0,00" value="' + esc(C.formatInput(x.payment, true)) + '" aria-label="' + esc(T('Payment to {n}', { n: debtName(x.debt) })) + '"></div>' +
          '<div class="meta"><span>' + esc(T('Owed at start')) + ' <b class="num">' + eur(x.before) + '</b></span>' +
          (x.borrowed ? '<span class="warn-t">' + esc(T('Borrowed')) + ' <b class="num warn-t">+' + eur(x.borrowed) + '</b></span>' : '') +
          '<span>' + esc(T('Left after')) + ' <b class="num ' + (x.after <= 0 ? 'good-t' : '') + '">' + eur(x.after) + '</b></span>' +
          (over ? '<span class="warn-t">' + ic('alert') + ' ' + esc(T('more than owed')) + '</span>' : '') + '</div>' +
          (x.payment ? '<div class="paypm">' + ic('card', 'tiny') + '<span class="muted small">' + esc(T('Paid with')) + '</span>' + pmSelect('ppm-' + x.debt.id, pr && pr.pmId || '', false, false).replace('class="txt pmsel"', 'class="txt pmsel small" data-paypm="' + esc(x.debt.id) + '"') + '</div>' : '') + '</div>';
      });
    });
    d += '</div>';
    var inc = entryCard('income', 'up', s.incomes, t.income);
    var cost = entryCard('cost', 'receipt', s.costs, t.costs);
    var subs = entryCard('sub', 'repeat', s.subs, t.subs);
    if (s.bills.length) {
      subs += '<div class="card"><h2>' + ic('bills') + esc(T('Other bills')) + '<span class="sum num">' + eur(t.bills) + '</span></h2>';
      s.bills.forEach(function (r) { subs += '<div class="row click" data-tab="bills"><span class="name">' + esc(r.bill.name || r.bill.provider) + '<span class="sub">' + esc(r.bill.provider || '') + (r.bill.due ? ' · ' + esc(T('due {d}', { d: fdate(r.bill.due, true) })) : '') + '</span></span><span class="num">' + eur(r.amount) + '</span></div>'; });
      subs += '</div>';
    }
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

  // ---------- debts (grouped by creditor) ----------
  function viewDebts() {
    var cur = C.currentMonth(), co = C.creditorOverview(S.idx, cur);
    var h = '<div class="pagehead"><h1>' + esc(T('Debts')) + '</h1><button class="btn" data-a="addcred">' + ic('users') + esc(T('Add creditor')) + '</button><button class="btn primary" data-a="adddebt">' + ic('plus') + esc(T('Add debt')) + '</button></div>';
    var open = co.rows.filter(function (r) { return r.status === 'open'; }).length;
    h += '<div class="card bar"><h2>' + ic('wallet') + esc(T('Total owed')) + '</h2><div class="big num" id="debt-total">' + eur(co.total) + '</div><div class="muted small">' + esc(T('{a} open of {b} · end of {m} (includes payments planned up to then)', { a: open, b: co.rows.length, m: monthLabel(cur) })) + '</div>' +
      '<div class="muted small" style="margin-top:4px">' + esc(T('{n} creditors', { n: co.groups.filter(function (g) { return g.cred; }).length })) + '</div></div>';
    if (!co.groups.length) return h + '<div class="card" style="margin-top:12px"><div class="empty">' + ic('users') + esc(T('Add the person or institution you owe money to, then add each debt below it with its purpose, e.g. Laura › Vacation 300 €. Payments you plan in a month lower a debt, borrowing more raises it.')) + '</div></div>';
    h += '<div class="grid' + (S.layout === 'desktop' ? ' two' : '') + '" style="margin-top:12px">';
    var cols = S.layout === 'desktop' ? ['', ''] : [''], ci = 0;
    co.groups.forEach(function (g) {
      var closed = !!S.collapsed[g.id || '_'], base = g.start + g.borrowed;
      var c = '<div class="card cred" data-credcard="' + esc(g.id) + '"><div class="credhead click" data-credtog="' + esc(g.id) + '"><span class="cico big">' + ic(credIcon(g.cred)) + '</span>' +
        '<span class="name"><b>' + esc(credName(g.cred)) + '</b><span class="sub">' + esc((g.cred ? credTypeLabel(g.cred.ctype) + ' · ' : '') + (g.rows.length === 1 ? T('1 debt') : T('{n} debts', { n: g.rows.length })) + (g.cred && g.cred.note ? ' · ' + g.cred.note : '')) + '</span></span>' +
        '<span class="amtcol"><span class="num credtotal">' + (g.open ? eur(g.total) : '<span class="good-t">' + esc(T('Paid off')) + '</span>') + '</span><span class="sub num">' + esc(T('of {a}', { a: eur(base) })) + '</span></span>' +
        '<span class="chev' + (closed ? '' : ' open') + '">' + ic('chev') + '</span></div>' +
        '<div class="progress"><div style="width:' + pct(base - g.total, base) + '%"></div></div>';
      if (!closed) {
        c += '<div class="subdebts">';
        g.rows.forEach(function (r) {
          var b2 = r.debt.start + r.borrowed;
          c += '<div class="subdebt"><div class="drow click" data-debt="' + esc(r.debt.id) + '"><div class="top"><span class="name">' + esc(C.debtLabel(S.idx, r.debt)) + '</span>' +
            (r.status === 'paid' ? '<span class="chip good-t">' + ic('check') + ' ' + esc(T('Paid off')) + '</span>' : '') + '<b class="num">' + eur(r.remaining) + '</b>' + ic('pencil') + '</div>' +
            '<div class="progress thin"><div style="width:' + pct(b2 - r.remainingAll, b2) + '%"></div></div>' +
            '<div class="meta"><span>' + esc(T('Start')) + ' ' + esc(monthLabel(r.debt.startMonth, true)) + ' <b class="num">' + eur(r.debt.start) + '</b></span>' +
            (r.borrowed ? '<span>' + esc(T('Borrowed')) + ' <b class="num">+' + eur(r.borrowed) + '</b></span>' : '') +
            '<span>' + esc(T('Paid')) + ' <b class="num">' + eur(r.paid) + '</b></span>' +
            (r.remainingAll !== r.remaining ? '<span>' + esc(T('After all planned')) + ' <b class="num">' + eur(r.remainingAll) + '</b></span>' : '') + '</div></div>' +
            '<div class="btns sm"><button class="btn ghost small" data-borrow="' + esc(r.debt.id) + '">' + ic('up') + esc(T('Borrowed more')) + '</button></div></div>';
        });
        c += '</div>';
      }
      c += '<div class="btns credbtns">' + (g.cred ? '<button class="btn small" data-adddebtc="' + esc(g.id) + '">' + ic('plus') + esc(T('Add debt')) + '</button><button class="btn small" data-credit="' + esc(g.id) + '">' + ic('pencil') + esc(T('Edit')) + '</button>' : '') +
        '<button class="btn small" data-credpdf="' + esc(g.id) + '">' + ic('file') + esc(T('PDF')) + '</button></div></div>';
      cols[ci] += c; ci = (ci + 1) % cols.length;
    });
    return h + cols.map(function (x) { return '<div class="col">' + x + '</div>'; }).join('') + '</div>';
  }

  // ---------- bills: all living costs, subscriptions and manual bills of a month, paid (green) / open (red) ----------
  function billToggle(b, small) {
    return '<button class="billtog' + (small ? ' small' : '') + (b.paid ? ' paid' : ' open') + '" data-btog="' + esc(b.key) + '" aria-pressed="' + (b.paid ? 'true' : 'false') + '" title="' + esc(b.paid ? T('Paid – tap to mark as open') : T('Open – tap to mark as paid')) + '">' +
      ic(b.paid ? 'check' : 'xcircle') + (small ? '' : '<span>' + esc(b.paid ? T('PAID') : T('OPEN')) + '</span>') + '</button>';
  }
  function billLine(b) {
    S.billRows[b.key] = b;
    var sub = [];
    if (b.provider) sub.push(b.provider);
    if (b.due) sub.push(b.dates.length > 1 ? datesText(b.dates) : T('due {d}', { d: fdate(b.due, true) }));
    if (b.paid && b.paidDate) sub.push(T('paid {d}', { d: fdate(b.paidDate, true) }));
    if (b.pm) sub.push(b.pm.name);
    var kind = b.kind === 'manual' ? T('Bill') : b.entry.kind === 'sub' ? T('Subscription') : catLabel(b.cat) || T('Living cost');
    return '<div class="billrow ' + (b.paid ? 'is-paid' : 'is-open') + '">' + billToggle(b) +
      '<div class="bmain click" data-bill="' + esc(b.key) + '"><span class="name"><b>' + esc(b.name) + '</b> <span class="chip">' + esc(kind) + '</span><span class="sub">' + esc(sub.join(' · ')) + '</span></span>' +
      '<span class="num bamt">' + eur(b.amount) + '</span></div></div>';
  }
  function viewBills() {
    var mo = S.billMonth || C.currentMonth(), provs = C.providers(S.idx), pf = S.billProv || '';
    if (pf && !provs.some(function (p) { return C.normKey(p) === C.normKey(pf); })) pf = S.billProv = '';
    var all = C.billsInMonth(S.idx, mo), list = pf ? all.filter(function (b) { return C.normKey(b.provider) === C.normKey(pf); }) : all, t = C.billTotals(list);
    S.billRows = {};
    var btns = '<button class="btn" data-a="pdfbills">' + ic('file') + esc(T('Export PDF')) + '</button><button class="btn primary" data-a="addbill">' + ic('plus') + esc(T('Add bill')) + '</button>';
    var h = S.layout === 'desktop' ? '<div class="pagehead"><h1>' + esc(T('Bills')) + '</h1>' + monthSwitcher(mo, 'b') + btns + '</div>'
      : '<div class="pagehead"><h1>' + esc(T('Bills')) + '</h1></div><div class="pagehead" style="margin-top:-8px">' + monthSwitcher(mo, 'b') + '</div><div class="btns" style="margin:-8px 0 12px">' + btns + '</div>';
    h += '<div class="filterrow">' + ic('filter') + '<select class="txt" id="b-prov" aria-label="' + esc(T('Provider')) + '"><option value="">' + esc(T('All providers')) + '</option>';
    provs.forEach(function (p) { h += '<option value="' + esc(p) + '"' + (C.normKey(p) === C.normKey(pf) ? ' selected' : '') + '>' + esc(p) + '</option>'; });
    h += '</select></div>';
    var stats = '<div class="card bar ' + (t.open ? 'bad' : 'good') + '"><h2>' + ic('bills') + esc(T('Bills in {m}', { m: monthLabel(mo) })) + (pf ? '<span class="sum muted small">' + esc(pf) + '</span>' : '') + '</h2>' +
      '<div class="billstats big3"><div><span class="muted small">' + esc(T('Unpaid')) + '</span><b class="num bad-t" id="bills-open">' + eur(t.open) + '</b></div><div><span class="muted small">' + esc(T('Paid')) + '</span><b class="num good-t" id="bills-paid">' + eur(t.paid) + '</b></div><div><span class="muted small">' + esc(T('Total')) + '</span><b class="num">' + eur(t.total) + '</b></div></div>' +
      '<div class="progress red"><div style="width:' + pct(t.paid, t.total) + '%"></div></div><div class="muted small" style="margin-top:6px">' + esc(T('{a} of {b} bills paid', { a: t.paidCount, b: t.count })) + '</div></div>';
    var open = list.filter(function (b) { return !b.paid; }), paid = list.filter(function (b) { return b.paid; });
    var co = '<div class="card"><h2>' + ic('xcircle') + esc(T('Unpaid')) + '<span class="sum num bad-t">' + eur(t.open) + '</span></h2>';
    if (!open.length) co += '<div class="muted small">' + esc(list.length ? T('Everything is paid.') : T('No bills in {m}.', { m: monthLabel(mo) })) + '</div>';
    open.forEach(function (b) { co += billLine(b); });
    co += '</div>';
    var cp = '<div class="card"><h2>' + ic('check') + esc(T('Paid')) + '<span class="sum num good-t">' + eur(t.paid) + '</span></h2>';
    if (!paid.length) cp += '<div class="muted small">' + esc(T('Nothing paid yet. Tap the red button of a bill when you have paid it.')) + '</div>';
    paid.forEach(function (b) { cp += billLine(b); });
    cp += '</div>';
    var hint = '<div class="hint">' + ic('info') + '<span>' + esc(T('Living costs and subscriptions from Recurring appear here every month. Add bills that change each month (e.g. your internet or phone invoice) with “Add bill”. Tap the red button when you have paid.')) + '</span></div>';
    if (S.layout === 'desktop') return h + hint + '<div class="grid two"><div class="col">' + stats + co + '</div><div class="col">' + cp + '</div></div>';
    return h + hint + '<div class="grid">' + stats + co + cp + '</div>';
  }

  // ---------- payment methods ----------
  function viewPm() {
    var h = '<div class="pagehead"><h1>' + esc(T('Payment methods')) + '</h1><button class="btn primary" data-a="addpm">' + ic('plus') + esc(T('Add payment method')) + '</button></div>';
    h += '<div class="hint">' + ic('info') + '<span>' + esc(T('Set up how you pay: bank accounts, cards, cash, PayPal… Then choose it under “Paid with” in recurring entries, debt payments, borrowing and bills.')) + '</span></div>';
    var c = '<div class="card"><h2>' + ic('card') + esc(T('Your payment methods')) + '<span class="sum muted small">' + S.idx.pms.length + '</span></h2>';
    if (!S.idx.pms.length) c += '<div class="empty">' + ic('card') + esc(T('No payment methods yet.')) + '<div class="btns" style="justify-content:center"><button class="btn" data-a="addpm">' + ic('plus') + esc(T('Add payment method')) + '</button></div></div>';
    S.idx.pms.forEach(function (p) {
      var n = C.pmUsage(S.idx, p.id);
      c += '<div class="row click" data-pm="' + esc(p.id) + '"><span class="cico">' + ic(PM_ICON[p.ptype] || 'wallet') + '</span><span class="name"><b>' + esc(p.name) + '</b><span class="sub">' + esc(pmTypeLabel(p.ptype) + (p.note ? ' · ' + p.note : '')) + '</span></span>' +
        '<span class="chip">' + esc(n === 0 ? T('not used yet') : n === 1 ? T('used once') : T('used {n}×', { n: n })) + '</span>' + ic('pencil') + '</div>';
    });
    c += '</div>';
    // what was paid with which method this month
    var cur = C.currentMonth(), s = C.monthSummary(S.idx, cur), sums = {}, add = function (id, a) { sums[id || ''] = (sums[id || ''] || 0) + a; };
    s.costs.concat(s.subs).forEach(function (r) { var p = C.pmOf(S.idx, r.entry); add(p && p.id, r.amount); });
    s.bills.forEach(function (r) { add(r.bill.pmId, r.amount); });
    s.debts.forEach(function (x) { var pr = (S.idx.pays[x.debt.id] || []).filter(function (q) { return q.month === cur; })[0]; if (x.payment) add(pr && pr.pmId, x.payment); });
    var u = '<div class="card"><h2>' + ic('chart') + esc(T('Outgoing in {m} by payment method', { m: monthLabel(cur) })) + '</h2>';
    var keys = Object.keys(sums).sort(function (a, b) { return sums[b] - sums[a]; });
    if (!keys.length) u += '<div class="muted small">' + esc(T('Nothing in {m}.', { m: monthLabel(cur) })) + '</div>';
    keys.forEach(function (k) { u += '<div class="row"><span class="name">' + esc(k ? pmNameById(k) || T('deleted') : T('No payment method')) + '</span><span class="num">' + eur(sums[k]) + '</span></div>'; });
    u += '</div>';
    if (S.layout === 'desktop') return h + '<div class="grid two"><div class="col">' + c + '</div><div class="col">' + u + '</div></div>';
    return h + '<div class="grid">' + c + u + '</div>';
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
  /** Payment/borrowing/left of a creditor group in a month summary. */
  function credMonth(s, g) {
    var o = { payment: 0, borrowed: 0, after: 0, any: false };
    s.debts.forEach(function (x) { if ((S.idx.debtCred[x.debt.id] || '') === g.id) { o.payment += x.payment; o.borrowed += x.borrowed; o.after += x.after; o.any = true; } });
    return o;
  }
  function viewOverview() {
    var cur = C.currentMonth(), months = overviewRange(), ov = C.debtOverview(S.idx, cur);
    var h = '<div class="pagehead"><h1>' + esc(T('Overview')) + '</h1><button class="btn" data-a="pdfoverview">' + ic('file') + esc(T('Export PDF')) + '</button></div>';
    var co = C.creditorOverview(S.idx, cur);
    var g = '<div class="card"><h2>' + ic('wallet') + esc(T('All debts')) + '<span class="sum num">' + eur(ov.total) + '</span></h2>';
    if (!ov.rows.length) g += '<div class="muted small">' + esc(T('No debts yet.')) + '</div>';
    var maxv = 1; co.groups.forEach(function (x) { maxv = Math.max(maxv, x.start + x.borrowed); });
    co.groups.forEach(function (x) {
      g += '<div class="row click credrow" data-credgo="' + esc(x.id) + '"><span class="cico">' + ic(credIcon(x.cred)) + '</span><span class="name"><b>' + esc(credName(x.cred)) + '</b><span class="sub">' + esc(T('after all planned: {a}', { a: eur(x.remainingAll) })) + '</span>' +
        '<div class="progress"><div style="width:' + Math.round(100 * Math.max(0, x.total) / maxv) + '%;background:var(--ms-accent)"></div></div></span><span class="num"><b>' + eur(x.total) + '</b></span></div>';
      if (x.rows.length > 1 || C.debtLabel(S.idx, x.rows[0].debt) !== credName(x.cred)) x.rows.forEach(function (r) {
        g += '<div class="row click subrow" data-debt="' + esc(r.debt.id) + '"><span class="name">' + esc(C.debtLabel(S.idx, r.debt)) + '<span class="sub">' + esc(r.status === 'paid' ? T('paid off') : T('after all planned: {a}', { a: eur(r.remainingAll) })) + '</span></span><span class="num">' + eur(r.remaining) + '</span></div>';
      });
    });
    g += '</div>';
    var rows = months.map(function (m) { return C.monthSummary(S.idx, m); });
    var debtsSeen = co.groups;
    var t = '<div class="card"><h2>' + ic('chart') + esc(T('Month by month')) + '</h2>';
    if (S.layout === 'desktop') {
      t += '<div class="scrollx"><table class="t"><tr><th>' + esc(T('Month')) + '</th><th>' + esc(T('Income')) + '</th><th>' + esc(T('Living costs')) + '</th><th>' + esc(T('Subscriptions')) + '</th><th>' + esc(T('Debt payments')) + '</th><th>' + esc(T('Surplus')) + '</th><th>' + esc(T('Still owed')) + '</th></tr>';
      rows.forEach(function (s) {
        t += '<tr class="click' + (s.month === cur ? ' cur' : '') + '" data-month="' + s.month + '"><td>' + esc(monthLabel(s.month, true)) + '</td><td>' + eur(s.totals.income + s.totals.borrowedCash) + '</td><td>' + eur(s.totals.costs) + '</td><td>' + eur(s.totals.subs) + '</td><td>' + eur(s.totals.payments) + '</td>' +
          '<td class="' + (s.surplus < 0 ? 'bad-t' : 'good-t') + '">' + eur(s.surplus) + '</td><td>' + eur(owedAt(s.month)) + '</td></tr>';
      });
      t += '</table></div>';
      if (debtsSeen.length) {
        t += '<h2 style="margin-top:20px">' + ic('down') + esc(T('Payments per creditor')) + '</h2><div class="scrollx"><table class="t"><tr><th>' + esc(T('Month')) + '</th>';
        debtsSeen.forEach(function (d) { t += '<th>' + esc(credName(d.cred)) + '</th>'; });
        t += '</tr>';
        rows.forEach(function (s) {
          t += '<tr class="click' + (s.month === cur ? ' cur' : '') + '" data-month="' + s.month + '"><td>' + esc(monthLabel(s.month, true)) + '</td>';
 debtsSeen.forEach(function (d) {
            var x = credMonth(s, d); if (!x.any) x = null;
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
          t += '<div class="small" style="display:flex;gap:8px;margin-top:3px"><span style="flex:1" class="muted">' + esc(debtName(x.debt)) + '</span>' + (x.payment ? '<span class="num">-' + eur(x.payment) + '</span>' : '') + (x.borrowed ? '<span class="num warn-t">+' + eur(x.borrowed) + '</span>' : '') + '<span class="num muted">' + esc(T('left')) + ' ' + eur(x.after) + '</span></div>';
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
      '<div class="muted small" style="margin-top:8px">' + esc(T('Use MYCASH 0.0.3 or newer on all paired devices: older versions still sync, but they do not show payment methods, creditors and bills.')) + '</div></div>';
    if (S.layout === 'desktop') return h + '<div class="grid two"><div class="col">' + dev + pair + '</div><div class="col">' + list + how + '</div></div>';
    return h + '<div class="grid">' + dev + pair + list + how + '</div>';
  }
  function ago(ms) {
    var d = Math.round((Date.now() - ms) / 1000);
    if (d < 60) return T('just now'); if (d < 3600) return T('{n} min ago', { n: Math.floor(d / 60) }); if (d < 86400) return T('{n} h ago', { n: Math.floor(d / 3600) });
    var t = new Date(ms); return t.getDate() + '.' + (t.getMonth() + 1) + '.' + t.getFullYear();
  }

  // ---------- events ----------
  function go(view) { if (view === 'bills' && S.view === 'month') S.billMonth = S.month; S.view = view; if (view === 'sync') refreshSync(); closeModal(true); render(); $('#main').scrollTop = 0; }
  function bindPage() {
    $$('[data-tab]').forEach(function (b) { b.onclick = function () { setMenu(false); go(b.getAttribute('data-tab')); }; });
    $$('[data-a]').forEach(function (b) { if (!b.closest('#modal')) b.onclick = function (e) { if (b.closest('#navmenu')) setMenu(false); action(b.getAttribute('data-a'), e); }; });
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
    $$('[data-paypm]').forEach(function (sel) {
      sel.onchange = function () { var id = sel.getAttribute('data-paypm'), c = C.paymentIn(S.idx, id, S.month); if (c) { S.store.setPayment(id, S.month, c, sel.value); commit(); } };
    });
    $$('[data-btog]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); toggleBill(S.billRows[b.getAttribute('data-btog')]); }; });
    $$('[data-bill]').forEach(function (b) { b.onclick = function () { billDialog(S.billRows[b.getAttribute('data-bill')]); }; });
    if ($('#b-prov')) $('#b-prov').onchange = function () { S.billProv = $('#b-prov').value; render(); };
    $$('[data-credtog]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-credtog') || '_'; S.collapsed[k] = !S.collapsed[k]; render(); }; });
    $$('[data-credgo]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-credgo'); S.collapsed[k || '_'] = false; go('debts'); var el = $('[data-credcard="' + k + '"]'); if (el) el.scrollIntoView({ block: 'start' }); }; });
    $$('[data-credit]').forEach(function (b) { b.onclick = function () { credDialog(S.idx.credById[b.getAttribute('data-credit')]); }; });
    $$('[data-credpdf]').forEach(function (b) { b.onclick = function () { exportDialog('creditor', { cred: b.getAttribute('data-credpdf') }); }; });
    $$('[data-adddebtc]').forEach(function (b) { b.onclick = function () { debtDialog(null, b.getAttribute('data-adddebtc')); }; });
    $$('[data-pm]').forEach(function (b) { b.onclick = function () { pmDialog(S.idx.pmById[b.getAttribute('data-pm')]); }; });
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
    else if (a === 'bprev') { S.billMonth = C.addMonths(S.billMonth, -1); render(); }
    else if (a === 'bnext') { S.billMonth = C.addMonths(S.billMonth, 1); render(); }
    else if (a === 'btoday') { S.billMonth = C.currentMonth(); render(); }
    else if (a === 'addbill') billDialog(null);
    else if (a === 'addpm') pmDialog(null);
    else if (a === 'addcred') credDialog(null);
    else if (a === 'pdfbills') exportDialog('bills', { provider: S.billProv, month: S.billMonth });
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
    else if ((e.key === 'Escape' || e.key === 'Esc') && menuOpen()) { e.preventDefault(); setMenu(false); $('#fab').focus(); }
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
      '<div id="f-provbox"><label class="f" for="f-prov">' + esc(T('Provider / company (optional)')) + '</label><input class="txt" id="f-prov" maxlength="60" list="f-provs" value="' + esc(e ? e.provider || '' : '') + '" placeholder="' + esc(T('e.g. Telekom, Vodafone, landlord')) + '"><datalist id="f-provs">' + C.providers(S.idx).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>' +
      '<div id="f-pmbox">' + pmSelect('f-pm', e ? ((C.pmOf(S.idx, e) || {}).id || '') : '', true, ' ') + '</div>' +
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
      $('label[for="f-pm"]').textContent = k === 'income' ? T('Received on (account)') : T('Paid with');
      $('#f-provbox').style.display = k === 'income' ? 'none' : '';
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
    catBox(); refresh(); bindPmSelects(m);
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
      var pmId = readPm('f-pm'); if (pmId === false) return;
      var f = { kind: k, name: name, amount: cents, cat: cat, pmId: pmId, method: pmNameById(pmId), provider: k === 'income' ? '' : $('#f-prov').value.trim(), note: $('#f-note').value.trim(), sched: s, end: en2 };
      if (isNew) { S.store.addEntry(f); S.modal = null; closeModal(true); commit(); toast(T('{n} added', { n: name })); return; }
      var schedChanged = JSON.stringify(C.normSched(s)) !== JSON.stringify(C.normSched(e.sched)) || JSON.stringify(C.normEnd(en2)) !== JSON.stringify(C.normEnd(e.end));
      if (hasPast && segVal('f-scope') === 'from' && (cents !== e.amount || schedChanged || k !== e.kind)) {
        var r = S.store.splitEntry(e.id, $('#f-from').value, f);
        if (!r) { toast(T('No charges left after that month'), true); return; }
        S.store.updateEntry(e.id, { name: name, cat: cat, method: f.method, pmId: f.pmId, provider: f.provider, note: f.note });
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
      (pmNameOf(e) ? '<div class="row"><span class="name muted">' + esc(e.kind === 'income' ? T('Received on (account)') : T('Paid with')) + '</span><span>' + esc(pmNameOf(e)) + '</span></div>' : '') +
      (e.provider ? '<div class="row"><span class="name muted">' + esc(T('Provider')) + '</span><span>' + esc(e.provider) + '</span></div>' : '') +
      (e.note ? '<div class="row"><span class="name muted">' + esc(T('Note')) + '</span><span style="white-space:normal">' + esc(e.note) + '</span></div>' : '') +
      '</div><div class="acts"><button class="btn" id="ed-edit">' + ic('pencil') + esc(T('Edit in Recurring')) + '</button><span class="grow"></span><button class="btn primary" data-a="close">' + esc(T('OK')) + '</button></div>';
    openModal(h);
    $('#ed-edit').onclick = function () { S.view = 'rec'; render(); entryDialog(e); };
  }

  function debtDialog(d, presetCred) {
    var isNew = !d, h;
    if (isNew) {
      var pc = presetCred !== undefined ? presetCred : (S.idx.creds.length ? '' : '__new');
      h = '<h3>' + esc(T('Add debt')) + xBtn() + '</h3>' +
        '<label class="f" for="d-cred">' + esc(T('Creditor (person or institution)')) + '</label>' + credSelect('d-cred', pc) +
        '<label class="f" for="d-label">' + esc(T('Purpose')) + '</label><input class="txt" id="d-label" maxlength="80" placeholder="' + esc(T('Vacation, rent, car…')) + '">' +
        amountField('d-amt', 0, T('Amount owed now')) +
        '<label class="f" for="d-month">' + esc(T('From month')) + '</label>' + monthSelect('d-month', S.view === 'month' ? S.month : C.currentMonth()) +
        '<label class="f" for="d-note">' + esc(T('Note (optional)')) + '</label><input class="txt" id="d-note" maxlength="300">' +
        '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="d-ok">' + esc(T('Add')) + '</button></div>';
      var m = openModal(h);
      bindSegs(m); bindCredSelect(m, 'd-cred');
      if (pc === '__new') { $('#d-cred').value = '__new'; $('#d-cred-newbox').style.display = ''; }
      $('#d-ok').onclick = function () {
        var label = $('#d-label').value.trim();
        if ($('#d-cred').value === '' && !label) { $('#d-label').classList.add('err'); toast(T('Enter a purpose or choose a creditor'), true); $('#d-label').focus(); return; }
        var c = readAmount('d-amt'); if (c === null) return;
        var cid = readCred('d-cred'); if (cid === false) return;
        var cn = cid ? S.idx.credById[cid].name : '';
        S.store.addDebt(C.debtCompatName(cn, label), c, $('#d-month').value, $('#d-note').value.trim(), { credId: cid, label: label });
        S.collapsed[cid || '_'] = false;
        closeModal(true); commit(); toast(T('{n} added', { n: C.debtCompatName(cn, label) }));
      };
      enterSubmits(m, '#d-ok');
      return;
    }
    var t = C.debtTotals(S.idx, d), hist = [], curCred = S.idx.debtCred[d.id] || '';
    (S.idx.pays[d.id] || []).forEach(function (p) { if (p.month >= d.startMonth) hist.push({ m: p.month, kind: 'pay', amount: p.amount, rec: p }); });
    (S.idx.borrows[d.id] || []).forEach(function (b) { if (b.month >= d.startMonth) hist.push({ m: b.month, kind: 'borrow', amount: b.amount, rec: b }); });
    hist.sort(function (a, b) { return a.m < b.m ? -1 : a.m > b.m ? 1 : 0; });
    var cm = C.currentMonth();
    h = '<h3>' + esc(debtName(d)) + xBtn() + '</h3>' +
      '<div class="muted small">' + esc(T('Owed now (end of {m})', { m: monthLabel(cm) })) + ': <b class="num" style="color:var(--ms-text)">' + eur(C.debtBalance(S.idx, d, cm < d.startMonth ? d.startMonth : cm)) + '</b></div>' +
      '<label class="f" for="d-cred">' + esc(T('Creditor (move to another)')) + '</label>' + credSelect('d-cred', curCred) +
      '<label class="f" for="d-label">' + esc(T('Purpose')) + '</label><input class="txt" id="d-label" maxlength="80" value="' + esc(C.debtLabel(S.idx, d)) + '">' +
      amountField('d-amt', d.start, T('Start amount')) +
      '<label class="f" for="d-month">' + esc(T('Start month')) + '</label>' + monthSelect('d-month', d.startMonth) +
      '<label class="f" for="d-note">' + esc(T('Note (optional)')) + '</label><input class="txt" id="d-note" maxlength="300" value="' + esc(d.note || '') + '">' +
      '<label class="f">' + esc(T('History')) + '</label><div class="sumrows">' +
      '<div class="row"><span class="name muted">' + esc(monthLabel(d.startMonth, true)) + ' · ' + esc(T('start')) + '</span><span class="num">' + eur(d.start) + '</span></div>';
    hist.forEach(function (x) {
      var pmn = pmNameById(x.rec.pmId);
      h += '<div class="row"><span class="name muted">' + esc(monthLabel(x.m, true)) + ' · ' + (x.kind === 'pay' ? esc(T('paid')) : esc(T('borrowed')) + (x.rec.note ? ' (' + esc(x.rec.note) + ')' : '')) + (pmn ? '<span class="sub">' + esc(pmn) + '</span>' : '') + '</span>' +
        '<span class="num ' + (x.kind === 'pay' ? 'good-t' : 'warn-t') + '">' + (x.kind === 'pay' ? '-' : '+') + eur(x.amount) + '</span>' +
        (x.kind === 'borrow' ? '<button class="btn ghost small icon" data-delb="' + esc(x.rec.id) + '" title="' + esc(T('Delete')) + '">' + ic('trash') + '</button>' : '') + '</div>';
    });
    h += '<div class="row total"><span class="name">' + esc(T('After all planned')) + '</span><span class="num">' + eur(d.start + t.borrowed - t.paid) + '</span></div></div>' +
      '<div class="acts"><button class="btn danger" id="d-del">' + ic('trash') + esc(T('Delete')) + '</button><button class="btn" id="d-borrow">' + ic('up') + esc(T('Borrowed more')) + '</button><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="d-ok">' + esc(T('Save')) + '</button></div>';
    var m2 = openModal(h);
    bindSegs(m2); bindCredSelect(m2, 'd-cred');
    $('#d-ok').onclick = function () {
      var label = $('#d-label').value.trim(); if (!label) { $('#d-label').classList.add('err'); toast(T('Enter a purpose'), true); return; }
      var c = readAmount('d-amt'); if (c === null) return;
      var cid = readCred('d-cred'); if (cid === false) return;
      var p = {}, mo = $('#d-month').value, note = $('#d-note').value.trim();
      if (cid !== curCred) p.credId = cid;
      var cn = cid ? S.idx.credById[cid].name : '';
      if (label !== C.debtLabel(S.idx, d) || cid !== curCred) { p.label = label; p.name = C.normKey(label) === C.normKey(cn) ? cn : C.debtCompatName(cn, label); }
      if (c !== d.start) p.start = c; if (mo !== d.startMonth) p.startMonth = mo; if (note !== (d.note || '')) p.note = note;
      if (Object.keys(p).length) S.store.patch(d.id, p);
      if (p.credId !== undefined) S.collapsed[cid || '_'] = false;
      closeModal(true); commit();
    };
    $('#d-del').onclick = function () { confirmBox(T('Delete {n} with all its payments?', { n: debtName(d) }), T('Delete'), function () { S.store.removeDebt(d.id); commit(); }, function () { debtDialog(S.idx.debtById[d.id]); }); };
    $('#d-borrow').onclick = function () { borrowDialog(d); };
    $$('[data-delb]', m2).forEach(function (b) { b.onclick = function () { S.store.remove(b.getAttribute('data-delb')); commit(); debtDialog(S.idx.debtById[d.id]); }; });
    enterSubmits(m2, '#d-ok');
  }

  function borrowDialog(d) {
    var cm = S.view === 'month' ? S.month : C.currentMonth(), mo = cm < d.startMonth ? d.startMonth : cm;
    var h = '<h3>' + esc(T('Borrowed more')) + ' · ' + esc(debtName(d)) + xBtn() + '</h3>' +
      '<div class="muted small">' + esc(T('Raises what you owe {n}.', { n: debtName(d) })) + '</div>' +
      amountField('b-amt', 0, T('Amount borrowed')) +
      '<label class="f" for="b-month">' + esc(T('Month')) + '</label>' + monthSelect('b-month', mo) +
      '<label class="f" for="b-note">' + esc(T('Note (optional)')) + '</label><input class="txt" id="b-note" maxlength="120">' +
      pmSelect('b-pm', '', true, T('Paid with / received on')) +
      '<label class="chk"><input type="checkbox" id="b-cash">' + esc(T('I got this as money – add it to that month’s money in')) + '</label>' +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="b-ok">' + esc(T('Add')) + '</button></div>';
    var m = openModal(h);
    bindPmSelects(m);
    $('#b-ok').onclick = function () {
      var c = readAmount('b-amt'); if (c === null) return;
      if (!c) { toast(T('Enter an amount'), true); return; }
      var month = $('#b-month').value;
      if (month < d.startMonth) { toast(T('Month is before the debt starts'), true); return; }
      var pm = readPm('b-pm'); if (pm === false) return;
      S.store.addBorrow(d.id, month, c, $('#b-note').value.trim(), $('#b-cash').checked, pm); closeModal(true); commit();
      toast(debtName(d) + ': +' + eur(c));
    };
    enterSubmits(m, '#b-ok');
  }

  // ----- creditors -----
  function credDialog(c) {
    var isNew = !c, debts = c ? S.idx.credDebts[c.id] || [] : [];
    var h = '<h3>' + ic(c ? credIcon(c) : 'users') + esc(isNew ? T('Add creditor') : c.name) + xBtn() + '</h3>' +
      '<div class="muted small">' + esc(T('A person or institution you owe money to. Its debts are listed below it, each with its own purpose, payments and borrowing.')) + '</div>' +
      '<label class="f" for="c-name">' + esc(T('Name')) + '</label><input class="txt" id="c-name" maxlength="80" value="' + esc(c ? c.name : '') + '" placeholder="' + esc(T('Laura, Sparkasse…')) + '">' +
      '<label class="f">' + esc(T('Type')) + '</label>' + seg('c-type', [['person', T('Person')], ['institution', T('Institution')]], c ? c.ctype : 'person') +
      '<label class="f" for="c-note">' + esc(T('Note (optional)')) + '</label><input class="txt" id="c-note" maxlength="300" value="' + esc(c ? c.note || '' : '') + '">';
    if (c) h += '<div class="muted small" style="margin-top:10px">' + esc(debts.length ? T('{n} debts: {l}', { n: debts.length, l: debts.map(function (x) { return C.debtLabel(S.idx, x); }).join(', ') }) : T('No debts yet.')) + '</div>';
    h += '<div class="acts">' + (c ? '<button class="btn danger" id="c-del">' + ic('trash') + esc(T('Delete')) + '</button>' : '') + '<span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="c-ok">' + esc(isNew ? T('Add') : T('Save')) + '</button></div>';
    var m = openModal(h);
    bindSegs(m);
    $('#c-ok').onclick = function () {
      var n = readName('c-name'); if (n === null) return;
      var f = { name: n, ctype: segVal('c-type'), note: $('#c-note').value.trim() };
      if (isNew) { var nc = S.store.addCred(f); closeModal(true); commit(); toast(T('{n} added', { n: n })); debtDialog(null, nc.id); return; }
      S.store.updateCred(c.id, f);
      if (n !== c.name) debts.forEach(function (x) { var l = C.debtLabel(S.idx, x); S.store.patch(x.id, { name: C.normKey(l) === C.normKey(c.name) ? n : C.debtCompatName(n, l) }); });
      closeModal(true); commit();
    };
    if ($('#c-del')) $('#c-del').onclick = function () {
      if (debts.length) { toast(T('Move or delete its debts first'), true); return; }
      confirmBox(T('Delete {n}?', { n: c.name }), T('Delete'), function () { S.store.remove(c.id); commit(); }, function () { credDialog(S.idx.credById[c.id]); });
    };
    enterSubmits(m, '#c-ok');
  }

  // ----- payment methods -----
  function pmDialog(p) {
    var isNew = !p, n = p ? C.pmUsage(S.idx, p.id) : 0;
    var h = '<h3>' + ic('card') + esc(isNew ? T('Add payment method') : p.name) + xBtn() + '</h3>' +
      '<label class="f" for="p-name">' + esc(T('Name')) + '</label><input class="txt" id="p-name" maxlength="60" value="' + esc(p ? p.name : '') + '" placeholder="' + esc(T('Name, e.g. Girokonto, Visa, PayPal')) + '">' +
      '<label class="f">' + esc(T('Type')) + '</label>' + seg('p-type', C.PM_TYPES.map(function (t) { return [t, pmTypeLabel(t)]; }), p ? p.ptype : 'bank') +
      '<label class="f" for="p-note">' + esc(T('Note (optional)')) + '</label><input class="txt" id="p-note" maxlength="200" value="' + esc(p ? p.note || '' : '') + '" placeholder="' + esc(T('e.g. last 4 digits, bank')) + '">' +
      (p ? '<div class="muted small" style="margin-top:10px">' + esc(n === 0 ? T('not used yet') : n === 1 ? T('used once') : T('used {n}×', { n: n })) + '</div>' : '') +
      '<div class="acts">' + (p ? '<button class="btn danger" id="p-del">' + ic('trash') + esc(T('Delete')) + '</button>' : '') + '<span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="p-ok">' + esc(isNew ? T('Add') : T('Save')) + '</button></div>';
    var m = openModal(h);
    bindSegs(m);
    $('#p-ok').onclick = function () {
      var nm = readName('p-name'); if (nm === null) return;
      var ex = S.idx.pmByName[C.normKey(nm)];
      if (ex && (!p || ex.id !== p.id)) { toast(T('{n} already exists', { n: ex.name }), true); return; }
      var f = { name: nm, ptype: segVal('p-type'), note: $('#p-note').value.trim() };
      if (isNew) S.store.addPm(f); else S.store.updatePm(p.id, f);
      closeModal(true); commit(); toast(isNew ? T('{n} added', { n: nm }) : T('Saved'));
    };
    if ($('#p-del')) $('#p-del').onclick = function () {
      confirmBox(n ? T('Delete {n}? It is used {c}×; those entries then show no payment method.', { n: p.name, c: n }) : T('Delete {n}?', { n: p.name }), T('Delete'), function () { S.store.remove(p.id); commit(); }, function () { pmDialog(S.idx.pmById[p.id]); });
    };
    enterSubmits(m, '#p-ok');
  }

  // ----- bills -----
  function toggleBill(b) {
    if (!b) return;
    if (b.paid) S.store.setBillStatus(b.srcId, b.month, { paid: false });
    else {
      var td = C.today(), pd = C.monthOf(td) === b.month ? td : (b.due || C.lastDay(b.month));
      S.store.setBillStatus(b.srcId, b.month, { paid: true, paidDate: pd, pmId: (b.status && b.status.pmId) || (b.pm ? b.pm.id : '') });
    }
    commit();
    toast(b.paid ? T('{n}: open', { n: b.name }) : T('{n}: paid', { n: b.name }));
  }
  /** b: bill row of a month (from Recurring or manual), or null = new manual bill. */
  function billDialog(b) {
    var isNew = !b, man = isNew || b.kind === 'manual', bill = b && b.bill, mo = b ? b.month : S.billMonth || C.currentMonth();
    var provs = C.providers(S.idx), cats = C.COST_CATEGORIES;
    var h = '<h3>' + ic('bills') + esc(isNew ? T('Add bill') : b.name) + xBtn() + '</h3>';
    if (b && !man) h += '<div class="muted small">' + esc(kindLabel(b.entry.kind) + ' · ' + schedText(b.entry) + ' · ' + monthLabel(mo)) + '</div>';
    if (man) {
      h += '<label class="f" for="bl-prov">' + esc(T('Provider / company')) + '</label><input class="txt" id="bl-prov" maxlength="60" list="bl-provs" value="' + esc(bill ? bill.provider : (S.billProv || '')) + '" placeholder="' + esc(T('e.g. Telekom, Vodafone, landlord')) + '"><datalist id="bl-provs">' + provs.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
        '<label class="f" for="bl-name">' + esc(T('Bill (optional)')) + '</label><input class="txt" id="bl-name" maxlength="80" value="' + esc(bill ? bill.name : '') + '" placeholder="' + esc(T('e.g. Internet invoice')) + '">' +
        amountField('bl-amt', bill ? bill.amount : 0, T('Amount')) +
        '<div class="frow"><div><label class="f" for="bl-month">' + esc(T('Month')) + '</label>' + monthSelect('bl-month', mo) + '</div><div><label class="f" for="bl-due">' + esc(T('Due date (optional)')) + '</label><input class="txt" id="bl-due" type="date" value="' + esc(bill ? bill.due || '' : '') + '"></div></div>' +
        '<label class="f" for="bl-cat">' + esc(T('Category')) + '</label><select class="txt" id="bl-cat">' + cats.map(function (c) { return '<option value="' + esc(c) + '"' + ((bill ? bill.cat : 'Phone & internet') === c ? ' selected' : '') + '>' + esc(catLabel(c)) + '</option>'; }).join('') + '</select>';
    } else {
      h += '<div class="sumrows" style="margin-top:10px"><div class="row"><span class="name muted">' + esc(T('Amount')) + '</span><span class="num">' + eur(b.amount) + '</span></div>' +
        '<div class="row"><span class="name muted">' + esc(T('Charged on')) + '</span><span>' + esc(datesText(b.dates)) + '</span></div></div>' +
        '<label class="f" for="bl-prov">' + esc(T('Provider / company')) + '</label><input class="txt" id="bl-prov" maxlength="60" list="bl-provs" value="' + esc(b.provider) + '"><datalist id="bl-provs">' + provs.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>';
    }
    var st = b && b.status, paid = b ? b.paid : false;
    h += '<div class="fs"><div class="fsh">' + ic('check') + esc(T('Status')) + '</div>' + seg('bl-st', [['open', T('Unpaid')], ['paid', T('Paid')]], paid ? 'paid' : 'open') +
      '<div id="bl-paidbox"><div class="frow"><div><label class="f" for="bl-pdate">' + esc(T('Paid on')) + '</label><input class="txt" id="bl-pdate" type="date" value="' + esc((st && st.paidDate) || (C.monthOf(C.today()) === mo ? C.today() : (b && b.due) || C.lastDay(mo))) + '"></div></div></div>' +
      pmSelect('bl-pm', (st && st.pmId) || (bill ? bill.pmId : (b && b.pm ? b.pm.id : '')), true) +
      '<label class="f" for="bl-note">' + esc(T('Note (optional)')) + '</label><input class="txt" id="bl-note" maxlength="200" value="' + esc(man && bill ? bill.note || '' : (st && st.note) || '') + '"></div>';
    h += '<div class="acts">' + (bill ? '<button class="btn danger" id="bl-del">' + ic('trash') + esc(T('Delete')) + '</button>' : '') + (b && !man ? '<button class="btn" id="bl-rec">' + ic('pencil') + esc(T('Edit in Recurring')) + '</button>' : '') +
      '<span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="bl-ok">' + esc(isNew ? T('Add') : T('Save')) + '</button></div>';
    var m = openModal(h);
    m.querySelector('.dlg').classList.add('wide');
    var upd = function () { $('#bl-paidbox').style.display = segVal('bl-st') === 'paid' ? '' : 'none'; };
    bindSegs(m, upd); upd(); bindPmSelects(m);
    if (man && $('#bl-prov')) $('#bl-prov').onchange = function () {
      var last = C.lastBillAmount(S.idx, $('#bl-prov').value, $('#bl-month').value);
      if (last && !$('#bl-amt').value) { $('#bl-amt').value = C.formatInput(last.amount); if (!$('#bl-name').value) $('#bl-name').value = last.name; if (last.pmId) $('#bl-pm').value = last.pmId; toast(T('Amount of last time filled in – change it if this month differs')); }
    };
    $('#bl-ok').onclick = function () {
      var pm = readPm('bl-pm'); if (pm === false) return;
      var isPaid = segVal('bl-st') === 'paid', pdate = $('#bl-pdate').value, note = $('#bl-note').value.trim(), src, month;
      if (isPaid && pdate && !C.isDate(pdate)) { toast(T('Enter a valid date'), true); return; }
      if (man) {
        var prov = $('#bl-prov').value.trim(), nm = $('#bl-name').value.trim();
        if (!prov && !nm) { $('#bl-prov').classList.add('err'); $('#bl-prov').focus(); toast(T('Enter the provider or a name'), true); return; }
        var cents = readAmount('bl-amt'); if (cents === null) return;
        month = $('#bl-month').value;
        var due = $('#bl-due').value; if (due && (!C.isDate(due) || C.monthOf(due) !== month)) { toast(T('The due date must be in the chosen month'), true); $('#bl-due').focus(); return; }
        var f = { month: month, provider: prov, name: nm || prov, amount: cents, due: due, cat: $('#bl-cat').value, pmId: pm, note: note };
        if (isNew) src = S.store.addBill(f).id;
        else {
          src = bill.id; S.store.updateBill(bill.id, f);
          if (month !== bill.month && st) { S.store.remove(st.id); st = null; }
        }
        if (isPaid || st) S.store.setBillStatus(src, month, { paid: isPaid, paidDate: pdate, pmId: pm, note: '' });
      } else {
        src = b.srcId; month = b.month;
        var pv = $('#bl-prov').value.trim(); if (pv !== (b.entry.provider || '')) S.store.updateEntry(b.entry.id, { provider: pv });
        if (isPaid || st || note || (pm && pm !== (b.pm ? b.pm.id : ''))) S.store.setBillStatus(src, month, { paid: isPaid, paidDate: pdate, pmId: pm, note: note });
      }
      closeModal(true); commit(); toast(isNew ? T('{n} added', { n: f.name }) : T('Saved'));
    };
    if ($('#bl-del')) $('#bl-del').onclick = function () { confirmBox(T('Delete the bill {n}?', { n: b.name }), T('Delete'), function () { S.store.removeBill(bill.id); commit(); }, function () { billDialog(b); }); };
    if ($('#bl-rec')) $('#bl-rec').onclick = function () { S.view = 'rec'; render(); entryDialog(S.idx.entryById[b.entry.id]); };
    enterSubmits(m, '#bl-ok');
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
    else if (tab === 'data') body = '<div class="fs danger-zone" style="margin-top:0"><div class="fsh">' + ic('alert') + esc(T('Reset all data')) + '</div><div class="muted small">' + esc(T('Deletes everything MYCASH stored on this device: debts, creditors, payments, recurring entries, bills, payment methods, pairings with other devices, the device name, settings and the app cache.')) + '</div>' +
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
      '<li>' + esc(T('all debts, creditors, payments and borrowings')) + '</li><li>' + esc(T('all recurring income, living costs and subscriptions')) + '</li>' +
      '<li>' + esc(T('all bills with their paid/open status and all payment methods')) + '</li>' +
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
  function exportDialog(kind, pre) {
    pre = pre || {};
    var kinds = [['month', T('Month')], ['overview', T('Overview')], ['bills', T('Bills')], ['creditor', T('Creditor')]];
    var h = '<h3>' + ic('file') + esc(T('Export PDF')) + xBtn() + '</h3><div class="muted small">' + esc(T('DIN A4 report with white background and simple tables.')) + '</div>';
    if (!kind) h += '<label class="f">' + esc(T('Report')) + '</label>' + seg('x-kind', kinds, 'month');
    var provs = C.providers(S.idx), groups = C.creditorOverview(S.idx, C.currentMonth()).groups;
    h += '<div id="x-billsbox"><label class="f" for="x-prov">' + esc(T('Provider / company')) + '</label><select class="txt" id="x-prov"><option value="">' + esc(T('All providers')) + '</option>' +
      provs.map(function (p) { return '<option value="' + esc(p) + '"' + (C.normKey(p) === C.normKey(pre.provider || '') ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>' +
      '<label class="f">' + esc(T('Period')) + '</label>' + seg('x-per', [['month', T('One month')], ['range', T('From – to')], ['all', T('All')]], 'month') + '</div>';
    h += '<div id="x-monthbox"><label class="f" for="x-month">' + esc(T('Month')) + '</label>' + monthSelect('x-month', pre.month || (S.view === 'month' ? S.month : C.currentMonth())) + '</div>' +
      '<div id="x-rangebox" class="frow"><div><label class="f" for="x-from">' + esc(T('From')) + '</label>' + monthSelect('x-from', C.addMonths(C.currentMonth(), -2)) + '</div><div><label class="f" for="x-to">' + esc(T('To')) + '</label>' + monthSelect('x-to', C.currentMonth()) + '</div></div>';
    h += '<div id="x-credbox"><label class="f" for="x-cred">' + esc(T('Person or institution')) + '</label><select class="txt" id="x-cred">' +
      groups.map(function (g) { return '<option value="' + esc(g.id) + '"' + (g.id === pre.cred ? ' selected' : '') + '>' + esc(credName(g.cred)) + '</option>'; }).join('') + '</select></div>';
    h += '<label class="f">' + esc(T('Orientation')) + '</label>' + seg('x-or', [['portrait', T('Portrait')], ['landscape', T('Landscape')]], S.prefs.pdfOrientation || 'portrait') +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">' + esc(T('Cancel')) + '</button><button class="btn primary" id="x-ok">' + ic('file') + esc(T('Create PDF')) + '</button></div>';
    var m = openModal(h);
    var k = function () { return kind || segVal('x-kind'); };
    var upd = function () {
      var w = k(), per = segVal('x-per');
      $('#x-billsbox').style.display = w === 'bills' ? '' : 'none';
      $('#x-monthbox').style.display = w === 'month' || (w === 'bills' && per === 'month') ? '' : 'none';
      $('#x-rangebox').style.display = w === 'bills' && per === 'range' ? '' : 'none';
      $('#x-credbox').style.display = w === 'creditor' ? '' : 'none';
    };
    bindSegs(m, upd); upd();
    $('#x-ok').onclick = function () {
      var land = segVal('x-or') === 'landscape', which = k(), mo = $('#x-month').value, b = $('#x-ok');
      S.prefs.pdfOrientation = land ? 'landscape' : 'portrait'; savePrefs();
      var doc, name;
      try {
        if (which === 'month') { doc = monthPdf(mo, land); name = 'MYCASH-' + mo + '.pdf'; }
        else if (which === 'bills') {
          var per = segVal('x-per'), from = mo, to = mo, prov = $('#x-prov').value;
          if (per === 'range') { from = $('#x-from').value; to = $('#x-to').value; if (from > to) { var x = from; from = to; to = x; } }
          if (per === 'all') { var r = billsAllRange(); from = r.from; to = r.to; }
          doc = billsPdf(from, to, prov, land);
          name = 'MYCASH-' + T('Bills') + '-' + fileSafe(prov || T('All')) + '-' + (from === to ? from : from + '_' + to) + '.pdf';
        } else if (which === 'creditor') {
          if (!groups.length) { toast(T('No debts yet.'), true); return; }
          var cid = $('#x-cred').value; doc = creditorPdf(cid, land);
          name = 'MYCASH-' + T('Debts') + '-' + fileSafe(credName(S.idx.credById[cid])) + '-' + C.today() + '.pdf';
        } else { doc = overviewPdf(land); name = 'MYCASH-' + T('Overview') + '-' + C.today() + '.pdf'; }
      } catch (err) { toast(T('PDF could not be created') + ': ' + err, true); return; }
      b.disabled = true;
      N.call('savePdf', [name, doc.base64()]).then(function (r) {
        b.disabled = false;
        if (!r || r.cancel) return;
        if (!r.ok) { toast(T('PDF could not be saved') + ': ' + (r.error || '?'), true); return; }
        S.modal = null; closeModal(true);
        pdfSaved(r, name);
      });
    };
  }
  function fileSafe(t) {
    var out = ''; t = String(t || '');
    for (var i = 0; i < t.length && out.length < 40; i++) { var c = t[i]; out += '/\\:*?"<>| '.indexOf(c) >= 0 ? '_' : c; }
    return out || 'x';
  }
  /** "All" for the bills PDF: first month with data up to the current month (or the last manual bill). */
  function billsAllRange() {
    var cur = C.currentMonth(), rg = C.dataRange(S.idx, cur), to = cur;
    S.idx.bills.forEach(function (b) { if (b.month > to) to = b.month; });
    for (var k in S.idx.bst) if (S.idx.bst[k].month > to) to = S.idx.bst[k].month;
    var from = rg.from < to ? rg.from : to;
    if (C.monthDiff(from, to) > 59) from = C.addMonths(to, -59);
    return { from: from, to: to };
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
    sum.push([T('Living costs'), '- ' + eur(t.costs)], [T('Subscriptions'), '- ' + eur(t.subs)]);
    if (t.bills) sum.push([T('Other bills'), '- ' + eur(t.bills)]);
    sum.push([T('Debt payments'), '- ' + eur(t.payments)]);
    blocks.push({ title: T('Summary'), cols: [{ h: T('Item'), w: 3 }, { h: T('Amount'), w: 1.2, align: 'right' }], rows: sum,
      foot: [neg ? T('Shortfall') : T('Surplus'), { t: eur(s.surplus), color: neg ? COL.bad : COL.good }] });
    blocks.push({ title: T('Income'), empty: T('No entries'), cols: land ? [{ h: T('Name'), w: 3 }, { h: T('Schedule'), w: 3 }, { h: T('Charged on'), w: 2.2 }, { h: T('Account'), w: 2 }, { h: T('Amount'), w: 1.6, align: 'right' }] : [{ h: T('Name'), w: 3 }, { h: T('Charged on'), w: 2 }, { h: T('Amount'), w: 1.5, align: 'right' }],
      rows: s.incomes.map(function (r) { return land ? [r.entry.name, schedText(r.entry), dates(r), pmNameOf(r.entry), eur(r.amount)] : [r.entry.name, dates(r), eur(r.amount)]; }),
      foot: land ? [T('Total'), '', '', '', eur(t.income)] : [T('Total'), '', eur(t.income)] });
    blocks.push({ title: T('Living costs'), empty: T('No entries'), cols: land ? [{ h: T('Category'), w: 2 }, { h: T('Name'), w: 3 }, { h: T('Schedule'), w: 3 }, { h: T('Charged on'), w: 2 }, { h: T('Payment method'), w: 2 }, { h: T('Amount'), w: 1.6, align: 'right' }] : [{ h: T('Category'), w: 1.6 }, { h: T('Name'), w: 2.6 }, { h: T('Charged on'), w: 1.6 }, { h: T('Amount'), w: 1.4, align: 'right' }],
      rows: s.costs.slice().sort(function (a, b) { var x = C.COST_CATEGORIES.indexOf(a.entry.cat), y = C.COST_CATEGORIES.indexOf(b.entry.cat); return x - y; }).map(function (r) { return land ? [catLabel(r.entry.cat), r.entry.name, schedText(r.entry), dates(r), pmNameOf(r.entry), eur(r.amount)] : [catLabel(r.entry.cat), r.entry.name, dates(r), eur(r.amount)]; }),
      foot: land ? [T('Total'), '', '', '', '', eur(t.costs)] : [T('Total'), '', '', eur(t.costs)] });
    blocks.push({ title: T('Subscriptions'), empty: T('No entries'), cols: land ? [{ h: T('Name'), w: 3 }, { h: T('Category'), w: 2 }, { h: T('Schedule'), w: 3 }, { h: T('Charged on'), w: 2 }, { h: T('Payment method'), w: 2 }, { h: T('Amount'), w: 1.6, align: 'right' }] : [{ h: T('Name'), w: 2.6 }, { h: T('Schedule'), w: 2.6 }, { h: T('Charged on'), w: 1.4 }, { h: T('Amount'), w: 1.4, align: 'right' }],
      rows: s.subs.map(function (r) { return land ? [r.entry.name, catLabel(r.entry.cat), schedText(r.entry), dates(r), pmNameOf(r.entry), eur(r.amount)] : [r.entry.name, schedText(r.entry), dates(r), eur(r.amount)]; }),
      foot: land ? [T('Total'), '', '', '', '', eur(t.subs)] : [T('Total'), '', '', eur(t.subs)] });
    if (s.bills.length) blocks.push({ title: T('Other bills'), cols: [{ h: T('Provider'), w: 2.2 }, { h: T('Bill'), w: 2.6 }, { h: T('Due'), w: 1.4 }, { h: T('Amount'), w: 1.4, align: 'right' }],
      rows: s.bills.map(function (r) { return [r.bill.provider, r.bill.name, r.bill.due ? fdate(r.bill.due) : '', eur(r.amount)]; }), foot: [T('Total'), '', '', eur(t.bills)] });
    var debtRows = s.debts.slice().sort(function (a, b) { var x = C.normKey(debtName(a.debt)), y = C.normKey(debtName(b.debt)); return x < y ? -1 : x > y ? 1 : 0; });
    blocks.push({ title: T('Debt payments'), empty: T('No open debts'), cols: [{ h: T('Debt'), w: 2.6 }, { h: T('Owed at start'), w: 1.6, align: 'right' }, { h: T('Borrowed'), w: 1.4, align: 'right' }, { h: T('Payment'), w: 1.4, align: 'right' }, { h: T('Left after'), w: 1.6, align: 'right' }].concat(land ? [{ h: T('Paid with'), w: 1.8 }] : []),
      rows: debtRows.map(function (x) { var pr = (S.idx.pays[x.debt.id] || []).filter(function (q) { return q.month === month; })[0]; return [debtName(x.debt), eur(x.before), x.borrowed ? '+' + eur(x.borrowed) : '–', eur(x.payment), eur(x.after)].concat(land ? [pmNameById(pr && pr.pmId)] : []); }),
      foot: [T('Total'), '', t.borrowed ? '+' + eur(t.borrowed) : '', eur(t.payments), ''].concat(land ? [''] : []) });
    return pdfBase(T('Monthly report {m}', { m: monthLabel(month) }), T('Income, living costs, subscriptions and debt payments'), land, blocks);
  }
  function overviewPdf(land) {
    var cur = C.currentMonth(), ov = C.debtOverview(S.idx, cur), months = overviewRange(), COL = window.MCPdf.COL;
    var blocks = [];
    var co = C.creditorOverview(S.idx, cur), drows = [];
    co.groups.forEach(function (g) {
      var single = g.rows.length === 1 && C.debtLabel(S.idx, g.rows[0].debt) === credName(g.cred);
      drows.push([{ t: credName(g.cred), bold: true }, '', { t: eur(g.start), bold: true }, { t: eur(g.borrowed), bold: true }, { t: eur(g.paid), bold: true }, !g.open ? { t: T('Paid off'), color: COL.good, bold: true } : { t: eur(g.total), bold: true }].concat(land ? [{ t: eur(g.remainingAll), bold: true }] : []));
      if (!single) g.rows.forEach(function (r) { drows.push(['   › ' + C.debtLabel(S.idx, r.debt), monthLabel(r.debt.startMonth, true), eur(r.debt.start), eur(r.borrowed), eur(r.paid), r.status === 'paid' ? { t: T('Paid off'), color: COL.good } : eur(r.remaining)].concat(land ? [eur(r.remainingAll)] : [])); });
    });
    blocks.push({ title: T('All debts'), note: T('as of end of {m}', { m: monthLabel(cur) }), empty: T('No debts yet.'),
      cols: [{ h: T('Creditor / debt'), w: 2.8 }, { h: T('Start'), w: 1.2 }, { h: T('Start amount'), w: 1.5, align: 'right' }, { h: T('Borrowed'), w: 1.4, align: 'right' }, { h: T('Paid'), w: 1.4, align: 'right' }, { h: T('Remaining'), w: 1.6, align: 'right' }].concat(land ? [{ h: T('After all planned'), w: 1.7, align: 'right' }] : []),
      rows: drows, foot: [T('Total'), '', '', '', '', eur(ov.total)].concat(land ? [''] : []) });
    var rows = months.map(function (m) { return C.monthSummary(S.idx, m); });
    blocks.push({ title: T('Month by month'), cols: [{ h: T('Month'), w: 1.5 }, { h: T('Income'), w: 1.5, align: 'right' }, { h: T('Living costs'), w: 1.5, align: 'right' }, { h: land ? T('Subscriptions') : T('Subs'), w: 1.3, align: 'right' }, { h: land ? T('Debt payments') : T('Payments'), w: 1.5, align: 'right' }, { h: T('Surplus'), w: 1.5, align: 'right' }, { h: T('Still owed'), w: 1.5, align: 'right' }],
      rows: rows.map(function (s) { return [{ t: monthLabel(s.month, true), bold: s.month === cur }, eur(s.totals.income + s.totals.borrowedCash), eur(s.totals.costs), eur(s.totals.subs), eur(s.totals.payments), { t: eur(s.surplus), color: s.surplus < 0 ? COL.bad : COL.good }, eur(owedAt(s.month))]; }) });
    var maxCols = land ? 6 : 3, ds = co.groups.slice(0, maxCols);
    if (ds.length) blocks.push({ title: T('Payments per creditor'), note: co.groups.length > maxCols ? T('first {n} creditors; use landscape for more', { n: maxCols }) : '',
      cols: [{ h: T('Month'), w: 1.4 }].concat(ds.map(function (g) { return { h: credName(g.cred), w: 1.6, align: 'right' }; })),
      rows: rows.filter(function (s) { return s.debts.some(function (x) { return x.payment || x.borrowed; }); }).map(function (s) {
        return [monthLabel(s.month, true)].concat(ds.map(function (g) { var x = credMonth(s, g); return x.any ? (x.payment ? '-' + eur(x.payment) : '') + (x.borrowed ? ' +' + eur(x.borrowed) : '') : '–'; }));
      }), empty: T('No payments planned') });
    return pdfBase(T('Overview'), T('{a} to {b} · debts and monthly cash flow', { a: monthLabel(months[0]), b: monthLabel(months[months.length - 1]) }), land, blocks);
  }
  /** Bills of one provider (or all) from `from` to `to`: status paid/open, amounts, dates, payment method. */
  function billsPdf(from, to, provider, land) {
    var COL = window.MCPdf.COL, list = C.billsBetween(S.idx, from, to, provider), tt = C.billTotals(list), blocks = [];
    var period = from === to ? monthLabel(from) : T('{a} to {b}', { a: monthLabel(from), b: monthLabel(to) });
    blocks.push({ title: T('Summary'), cols: [{ h: T('Status'), w: 3 }, { h: T('Bills'), w: 1, align: 'right' }, { h: T('Amount'), w: 1.4, align: 'right' }],
      rows: [[{ t: T('Paid'), color: COL.good, bold: true }, String(tt.paidCount), { t: eur(tt.paid), color: COL.good }], [{ t: T('Unpaid'), color: COL.bad, bold: true }, String(tt.count - tt.paidCount), { t: eur(tt.open), color: COL.bad }]],
      foot: [T('Total'), String(tt.count), eur(tt.total)] });
    C.monthsBetween(from, to).forEach(function (m) {
      var ml = list.filter(function (b) { return b.month === m; }); if (!ml.length) return;
      var mt = C.billTotals(ml);
      var cols = [{ h: T('Due'), w: 1.15 }, { h: T('Provider'), w: 1.9 }, { h: T('Bill'), w: 2.3 }].concat(land ? [{ h: T('Category'), w: 1.6 }] : [])
        .concat([{ h: T('Amount'), w: 1.3, align: 'right' }, { h: T('Status'), w: 1.05 }, { h: T('Paid on'), w: 1.15 }]).concat(land ? [{ h: T('Paid with'), w: 1.7 }, { h: T('Note'), w: 1.9 }] : []);
      blocks.push({ title: monthLabel(m), note: T('paid {a} · open {b}', { a: eur(mt.paid), b: eur(mt.open) }), cols: cols,
        rows: ml.map(function (b) {
          var note = b.kind === 'manual' ? b.bill.note || '' : (b.status && b.status.note) || '';
          return [b.due ? fdate(b.due, true) : '', b.provider || '–', b.name].concat(land ? [b.kind === 'manual' ? catLabel(b.cat) : b.entry.kind === 'sub' ? T('Subscription') : catLabel(b.cat)] : [])
            .concat([eur(b.amount), b.paid ? { t: T('Paid'), color: COL.good, bold: true } : { t: T('Unpaid'), color: COL.bad, bold: true }, b.paidDate ? fdate(b.paidDate) : '']).concat(land ? [b.pm ? b.pm.name : '', note] : []);
        }),
        foot: [T('Total'), '', ''].concat(land ? [''] : []).concat([eur(mt.total), '', '']).concat(land ? ['', ''] : []) });
    });
    if (!list.length) blocks.push({ title: T('Bills'), cols: [{ h: T('Bill'), w: 1 }], rows: [], empty: T('No bills in this period.') });
    return pdfBase(T('Bills – {p}', { p: provider || T('All providers') }), period + ' · ' + T('{a} of {b} bills paid', { a: tt.paidCount, b: tt.count }) + ' · ' + T('open {a}', { a: eur(tt.open) }), land, blocks);
  }
  /** Debt statement for one creditor: every debt with start amount, borrowing, payments, running balance. */
  function creditorPdf(credId, land) {
    var COL = window.MCPdf.COL, cur = C.currentMonth(), co = C.creditorOverview(S.idx, cur), g = co.groups.filter(function (x) { return x.id === credId; })[0];
    if (!g) throw new Error(T('Creditor not found'));
    var cr = g.cred, blocks = [];
    blocks.push({ title: T('Debts'), note: T('as of end of {m}', { m: monthLabel(cur) }),
      cols: [{ h: T('Purpose'), w: 2.6 }, { h: T('Since'), w: 1.2 }, { h: T('Start amount'), w: 1.5, align: 'right' }, { h: T('Borrowed'), w: 1.4, align: 'right' }, { h: T('Paid'), w: 1.4, align: 'right' }, { h: T('Remaining'), w: 1.5, align: 'right' }].concat(land ? [{ h: T('After all planned'), w: 1.7, align: 'right' }] : []),
      rows: g.rows.map(function (r) { return [C.debtLabel(S.idx, r.debt), monthLabel(r.debt.startMonth, true), eur(r.debt.start), eur(r.borrowed), eur(r.paid), r.status === 'paid' ? { t: T('Paid off'), color: COL.good } : eur(r.remaining)].concat(land ? [eur(r.remainingAll)] : []); }),
      foot: [T('Total'), '', eur(g.start), eur(g.borrowed), eur(g.paid), eur(g.total)].concat(land ? [eur(g.remainingAll)] : []) });
    g.rows.forEach(function (r) {
      var d = r.debt, ev = [{ m: d.startMonth, k: 'start', a: d.start, note: d.note || '' }];
      (S.idx.borrows[d.id] || []).forEach(function (b) { if (b.month >= d.startMonth) ev.push({ m: b.month, k: 'borrow', a: b.amount, note: b.note || '', pm: b.pmId }); });
      (S.idx.pays[d.id] || []).forEach(function (p) { if (p.month >= d.startMonth) ev.push({ m: p.month, k: 'pay', a: p.amount, note: '', pm: p.pmId }); });
      var ord = { start: 0, borrow: 1, pay: 2 };
      ev.sort(function (a, b) { return a.m < b.m ? -1 : a.m > b.m ? 1 : ord[a.k] - ord[b.k]; });
      var bal = 0;
      blocks.push({ title: C.debtLabel(S.idx, d), note: T('remaining {a}', { a: eur(r.remaining) }) + (r.remainingAll !== r.remaining ? ' · ' + T('after all planned: {a}', { a: eur(r.remainingAll) }) : ''),
        cols: [{ h: T('Month'), w: 1.3 }, { h: T('Entry'), w: 1.8 }].concat(land ? [{ h: T('Note'), w: 2.4 }, { h: T('Paid with'), w: 1.8 }] : []).concat([{ h: T('Amount'), w: 1.4, align: 'right' }, { h: T('Balance'), w: 1.5, align: 'right' }]),
        rows: ev.map(function (e) {
          bal += e.k === 'pay' ? -e.a : e.a;
          var kind = e.k === 'start' ? T('Start amount') : e.k === 'borrow' ? T('Borrowed') : T('Payment');
          if (e.m > cur) kind += ' (' + T('planned') + ')';
          return [monthLabel(e.m, true), kind].concat(land ? [e.note, pmNameById(e.pm)] : []).concat([e.k === 'pay' ? { t: '-' + eur(e.a), color: COL.good } : (e.k === 'borrow' ? '+' : '') + eur(e.a), eur(bal)]);
        }),
        foot: [T('After all planned'), ''].concat(land ? ['', ''] : []).concat(['', eur(r.remainingAll)]) });
    });
    var sub = (cr ? credTypeLabel(cr.ctype) : T('Unassigned')) + (cr && cr.note ? ' · ' + cr.note : '') + ' · ' + (g.rows.length === 1 ? T('1 debt') : T('{n} debts', { n: g.rows.length })) + ' · ' + T('owed now {a}', { a: eur(g.total) });
    return pdfBase(T('Debt statement – {n}', { n: credName(cr) }), sub, land, blocks);
  }
  window.MCReports = { monthPdf: function (m, l) { return monthPdf(m, l); }, overviewPdf: function (l) { return overviewPdf(l); },
    billsPdf: function (a, b, p, l) { return billsPdf(a, b, p, l); }, creditorPdf: function (c, l) { return creditorPdf(c, l); } };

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
      else if (ev === 'back') { if ($('#modal')) closeModal(); else if (menuOpen()) setMenu(false); else if (S.view !== 'dash') go('dash'); else N.call('exit'); }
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
  window.MCApp = { state: S, render: render, commit: commit, syncAll: syncAll, go: go, action: action, entryDialog: function (e, k) { entryDialog(e, k); }, entryDetail: function (e) { entryDetail(e); },
    billDialog: function (b) { billDialog(b); }, debtDialog: function (d, c) { debtDialog(d, c); }, credDialog: function (c) { credDialog(c); }, pmDialog: function (p) { pmDialog(p); }, exportDialog: function (k, p) { exportDialog(k, p); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
