/* MYCASH core logic (shared by Android, Windows and tests). Plain ES2017, no regex parsing, no dependencies.
 * Money is always an integer number of euro cents. Months are "YYYY-MM" strings (they sort as text).
 */
(function (root) {
  'use strict';

  // ---------- money ----------
  var NBSP = '\u00a0';

  function isDigits(s) {
    if (s.length === 0) return false;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c < 48 || c > 57) return false; }
    return true;
  }

  // "1.234.567" -> "1234567" when the dots are valid German thousands groups, else null
  function joinGroups(s) {
    var parts = s.split('.');
    if (parts.length === 1) return isDigits(s) ? s : null;
    if (!isDigits(parts[0]) || parts[0].length > 3) return null;
    for (var i = 1; i < parts.length; i++) if (parts[i].length !== 3 || !isDigits(parts[i])) return null;
    return parts.join('');
  }

  var MAX_CENTS = 99999999999; // 999.999.999,99 €

  /** Parses a German-style euro amount. Accepts "1.234,56", "1234,56", "1234", "12,5", "12.50", "1.234", "€ 12",
   *  "12,-". Returns {ok:true, cents, empty} or {ok:false, error}. Negative values only with allowNegative. */
  function parseMoney(input, allowNegative) {
    var s = String(input == null ? '' : input), t = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === ' ' || ch === NBSP || ch === '\u202f' || ch === '€' || ch === "'" || ch === '\t') continue;
      t += ch;
    }
    if (t === '') return { ok: true, cents: 0, empty: true };
    var neg = false;
    if (t[0] === '-' || t[0] === '\u2212') { neg = true; t = t.slice(1); } else if (t[0] === '+') t = t.slice(1);
    if (neg && !allowNegative) return { ok: false, error: 'Negative amounts are not allowed' };
    if (t.length > 2 && t.slice(-2) === ',-') t = t.slice(0, -2) + ',00';
    var commas = t.split(',').length - 1, dots = t.split('.').length - 1;
    var intPart, frac = '';
    if (commas > 1) return { ok: false, error: 'Invalid amount' };
    if (commas === 1) {
      var ci = t.indexOf(',');
      intPart = t.slice(0, ci); frac = t.slice(ci + 1);
      if (intPart === '') intPart = '0';
      intPart = joinGroups(intPart);
      if (intPart === null) return { ok: false, error: 'Invalid amount' };
    } else if (dots === 0) {
      intPart = t;
    } else if (dots === 1) {
      var di = t.indexOf('.'), a = t.slice(0, di), b = t.slice(di + 1);
      if (b.length === 3 && a.length >= 1 && a.length <= 3 && a[0] !== '0') { intPart = a + b; }
      else if (b.length >= 1 && b.length <= 2) { intPart = a === '' ? '0' : a; frac = b; }
      else return { ok: false, error: 'Invalid amount' };
    } else {
      intPart = joinGroups(t);
      if (intPart === null) return { ok: false, error: 'Invalid amount' };
    }
    if (!isDigits(intPart)) return { ok: false, error: 'Invalid amount' };
    if (frac !== '' && (!isDigits(frac) || frac.length > 2)) return { ok: false, error: 'Use at most 2 decimals' };
    while (frac.length < 2) frac += '0';
    while (intPart.length > 1 && intPart[0] === '0') intPart = intPart.slice(1);
    if (intPart.length > 9) return { ok: false, error: 'Amount too large' };
    var cents = parseInt(intPart, 10) * 100 + parseInt(frac, 10);
    if (cents > MAX_CENTS) return { ok: false, error: 'Amount too large' };
    return { ok: true, cents: neg ? -cents : cents, empty: false };
  }

  function groupThousands(n) {
    var s = String(n), out = '';
    while (s.length > 3) { out = '.' + s.slice(-3) + out; s = s.slice(0, -3); }
    return s + out;
  }

  /** 123456 -> "1.234,56 €" (non-breaking space before €). */
  function formatMoney(cents, opts) {
    cents = Math.round(cents || 0);
    var neg = cents < 0, a = Math.abs(cents);
    var c = a % 100, e = (a - c) / 100;
    var txt = groupThousands(e) + ',' + (c < 10 ? '0' : '') + c;
    if (!(opts && opts.noSymbol)) txt += NBSP + '€';
    if (neg) txt = '-' + txt;
    else if (opts && opts.plus && cents > 0) txt = '+' + txt;
    return txt;
  }

  /** Value for an edit field: "1.234,56" (empty for 0 when blankZero). */
  function formatInput(cents, blankZero) {
    if (!cents && blankZero) return '';
    return formatMoney(cents, { noSymbol: true });
  }

  // ---------- months ----------
  function monthKey(y, m) { return y + '-' + (m < 10 ? '0' : '') + m; }
  function parseMonth(k) { return { y: parseInt(k.slice(0, 4), 10), m: parseInt(k.slice(5, 7), 10) }; }
  function isMonth(k) {
    if (typeof k !== 'string' || k.length !== 7 || k[4] !== '-') return false;
    if (!isDigits(k.slice(0, 4)) || !isDigits(k.slice(5))) return false;
    var m = parseInt(k.slice(5), 10); return m >= 1 && m <= 12;
  }
  function addMonths(k, n) {
    var p = parseMonth(k), t = p.y * 12 + (p.m - 1) + n;
    return monthKey(Math.floor(t / 12), (t % 12 + 12) % 12 + 1);
  }
  function monthDiff(a, b) { var x = parseMonth(a), y = parseMonth(b); return (y.y * 12 + y.m) - (x.y * 12 + x.m); }
  function currentMonth(d) { d = d || new Date(); return monthKey(d.getFullYear(), d.getMonth() + 1); }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function monthLabel(k, short) { var p = parseMonth(k), n = MONTHS[p.m - 1]; return (short ? n.slice(0, 3) : n) + ' ' + p.y; }

  // ---------- document / records ----------
  // doc = {format:"mycash", schema:1, records:{id: record}}
  // every record: {id, type, ts (ms, last change), dev (device id of last change), del (tombstone)}
  //   debt   {name, start (cents), startMonth, note}
  //   borrow {debtId, month, amount, note, cash (adds to the month's money)}
  //   pay    id "pay|<debtId>|<month>"  {debtId, month, amount}
  //   item   {kind: income|cost|sub, name, cat, recurring, cycle (months: 1/3/6/12), startMonth}
  //   val    id "val|<itemId>|<month>"  {itemId, month, amount, stop}          (item/val: v0.0.1, read only since 0.0.2)
  //   entry  {kind, name, amount, cat, method, note, sched, end, src?}         (0.0.2: recurring income/costs/subscriptions)
  //   migmark id "migmark|<itemId>" {itemId, srcTs}                            (0.0.2: item already migrated up to srcTs)
  // 0.0.3 (schema 3):
  //   pm     {name, ptype: bank|card|cash|paypal|other, note}                     payment method ("Paid with")
  //   cred   {name, ctype: person|institution, note}                             creditor (debts are grouped under it)
  //   bill   {month, provider, name, amount, cat, due, pmId, note}               manual bill of one month (e.g. ISP invoice)
  //   bst    id "bst|<entryId or billId>|<month>" {srcId, month, paid, paidDate, pmId, note}   bill status (red/green)
  //   entry  + pmId, provider;  debt + credId, label (purpose);  pay/borrow + pmId
  //   migrated 0.0.2 data: "pmmig|<method text>" and "credmig|<debtId>" records (see migrate())
  var COST_CATEGORIES = ['Rent', 'Utilities', 'Food', 'Transport', 'Insurance', 'Phone & internet', 'Health', 'Household', 'Leisure', 'Other'];

  var SCHEMA = 3;
  function emptyDoc() { return { format: 'mycash', schema: SCHEMA, records: {} }; }

  function parseDoc(text) {
    if (!text) return emptyDoc();
    var d;
    try { d = JSON.parse(text); } catch (e) { return null; }
    if (!d || d.format !== 'mycash' || typeof d.records !== 'object' || d.records === null) return null;
    return d;
  }

  function randomId() {
    var s = '';
    for (var i = 0; i < 12; i++) s += 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)];
    return Date.now().toString(36) + s;
  }

  /** Mutations go through a Store so every changed record gets a fresh timestamp and this device's id. */
  function Store(doc, deviceId, now) {
    this.doc = doc || emptyDoc();
    this.dev = deviceId || 'local';
    this.now = now || function () { return Date.now(); };
    var mx = 0, r = this.doc.records;
    for (var k in r) if (r[k].ts > mx) mx = r[k].ts;
    this.lastTs = mx;
  }
  Store.prototype.tick = function () {
    var t = this.now();
    if (t <= this.lastTs) t = this.lastTs + 1; // monotonic even if the clock jumps back or a peer is ahead
    this.lastTs = t; return t;
  };
  Store.prototype.get = function (id) { var r = this.doc.records[id]; return r && !r.del ? r : null; };
  Store.prototype.put = function (rec) {
    var r = {}; for (var k in rec) r[k] = rec[k];
    if (!r.id) r.id = randomId();
    r.ts = this.tick(); r.dev = this.dev; r.del = false;
    this.doc.records[r.id] = r; return r;
  };
  Store.prototype.patch = function (id, fields) {
    var cur = this.get(id); if (!cur) return null;
    var r = {}; for (var k in cur) r[k] = cur[k];
    for (var f in fields) r[f] = fields[f];
    return this.put(r);
  };
  Store.prototype.remove = function (id) {
    var cur = this.doc.records[id]; if (!cur || cur.del) return;
    this.doc.records[id] = { id: id, type: cur.type, ts: this.tick(), dev: this.dev, del: true };
  };

  // ----- debts -----
  /** extra (0.0.3): {credId, label}. `name` stays the full display name for 0.0.2 devices ("Laura · Vacation"). */
  Store.prototype.addDebt = function (name, startCents, startMonth, note, extra) {
    var r = { type: 'debt', name: name, start: startCents, startMonth: startMonth, note: note || '' };
    if (extra) { r.credId = extra.credId || ''; if (extra.label) r.label = String(extra.label).slice(0, 80); }
    return this.put(r);
  };
  /** pmId: payment method; undefined keeps the one stored for this payment. */
  Store.prototype.setPayment = function (debtId, month, cents, pmId) {
    var id = 'pay|' + debtId + '|' + month, cur = this.get(id);
    if (!cents) { this.remove(id); return null; }
    var r = { id: id, type: 'pay', debtId: debtId, month: month, amount: cents };
    var pm = pmId === undefined ? (cur && cur.pmId) : pmId;
    if (pm) r.pmId = pm;
    return this.put(r);
  };
  Store.prototype.addBorrow = function (debtId, month, cents, note, cash, pmId) {
    var r = { type: 'borrow', debtId: debtId, month: month, amount: cents, note: note || '', cash: !!cash };
    if (pmId) r.pmId = pmId;
    return this.put(r);
  };
  // ----- payment methods, creditors, bills (0.0.3) -----
  var PM_TYPES = ['bank', 'card', 'cash', 'paypal', 'other'], CRED_TYPES = ['person', 'institution'];
  Store.prototype.addPm = function (f) { return this.put(makePm(f)); };
  Store.prototype.updatePm = function (id, f) { var cur = this.get(id); if (!cur) return null; var r = makePm(merge2(cur, f)); r.id = id; return this.put(r); };
  Store.prototype.addCred = function (f) { return this.put(makeCred(f)); };
  Store.prototype.updateCred = function (id, f) { var cur = this.get(id); if (!cur) return null; var r = makeCred(merge2(cur, f)); r.id = id; return this.put(r); };
  /** Moves a debt to another creditor (credId '' = unassigned). */
  Store.prototype.moveDebt = function (debtId, credId) { return this.patch(debtId, { credId: credId || '' }); };
  Store.prototype.addBill = function (f) { return this.put(makeBill(f)); };
  Store.prototype.updateBill = function (id, f) { var cur = this.get(id); if (!cur) return null; var r = makeBill(merge2(cur, f)); r.id = id; return this.put(r); };
  Store.prototype.removeBill = function (id) {
    var r = this.doc.records;
    for (var k in r) if (!r[k].del && r[k].type === 'bst' && r[k].srcId === id) this.remove(k);
    this.remove(id);
  };
  /** Paid/open status of a bill in a month. fields: {paid, paidDate, pmId, note}. */
  Store.prototype.setBillStatus = function (srcId, month, fields) {
    var id = 'bst|' + srcId + '|' + month, cur = this.get(id) || {};
    var paid = fields.paid === undefined ? !!cur.paid : !!fields.paid;
    var r = { id: id, type: 'bst', srcId: srcId, month: month, paid: paid,
      paidDate: fields.paidDate !== undefined ? (isDate(fields.paidDate) ? fields.paidDate : '') : (cur.paidDate || ''),
      pmId: fields.pmId !== undefined ? (fields.pmId || '') : (cur.pmId || ''), note: fields.note !== undefined ? String(fields.note || '').slice(0, 200) : (cur.note || '') };
    if (!paid) r.paidDate = '';
    return this.put(r);
  };
  Store.prototype.removeDebt = function (debtId) {
    var r = this.doc.records;
    for (var k in r) if (!r[k].del && (r[k].type === 'pay' || r[k].type === 'borrow') && r[k].debtId === debtId) this.remove(k);
    this.remove(debtId);
  };

  // ----- income / costs / subscriptions -----
  Store.prototype.addItem = function (kind, name, cat, recurring, month, cents, cycle) {
    var it = this.put({ type: 'item', kind: kind, name: name, cat: cat || '', recurring: kind === 'sub' ? true : !!recurring,
      cycle: kind === 'sub' ? (cycle || 1) : 1, startMonth: month });
    this.setItemAmount(it.id, month, cents);
    return it;
  };
  /** Sets the amount from this month on (recurring items carry it to later months until the next change). */
  Store.prototype.setItemAmount = function (itemId, month, cents) {
    return this.put({ id: 'val|' + itemId + '|' + month, type: 'val', itemId: itemId, month: month, amount: cents, stop: false });
  };
  /** Ends a recurring item from this month on (earlier months keep it). */
  Store.prototype.stopItem = function (itemId, month) {
    var it = this.get(itemId); if (!it) return;
    if (!it.recurring || month <= it.startMonth) { this.removeItem(itemId); return; }
    this.put({ id: 'val|' + itemId + '|' + month, type: 'val', itemId: itemId, month: month, amount: 0, stop: true });
    // later explicit values would revive it: drop them
    var r = this.doc.records;
    for (var k in r) if (!r[k].del && r[k].type === 'val' && r[k].itemId === itemId && r[k].month > month) this.remove(k);
  };
  // ----- recurring entries (0.0.2) -----
  Store.prototype.addEntry = function (fields) { return this.put(makeEntry(fields)); };
  Store.prototype.updateEntry = function (id, fields) {
    var cur = this.get(id); if (!cur) return null;
    var f = {}, k; for (k in cur) f[k] = cur[k]; for (k in fields) f[k] = fields[k];
    var rec = makeEntry(f); rec.id = id; if (cur.src) rec.src = cur.src;
    return this.put(rec);
  };
  /** Changes an entry from a month on: the old entry ends before that month, a new one carries the new values.
   *  Returns the new entry (or the updated one when the entry starts in/after that month). */
  Store.prototype.splitEntry = function (id, month, fields) {
    var cur = this.get(id); if (!cur) return null;
    var from = firstDay(month), old = plan(cur);
    if (old.sc.start >= from || firstOccurrence(cur) === null || firstOccurrence(cur) >= from) return this.updateEntry(id, fields);
    var before = occurrences(cur, old.sc.start, addDays(from, -1)).length;
    var f = {}, k; for (k in cur) f[k] = cur[k]; for (k in fields) f[k] = fields[k];
    var ns = normSched(f.sched);
    if (ns.start < from) { // keep the rhythm: first charge of the new part = first charge on/after the month
      var nx = nextOccurrence({ sched: ns, end: { type: 'none' } }, from);
      ns.start = nx || from;
      if (ns.unit === 'm' && !ns.last) ns.day = normSched(f.sched).day;
    }
    f.sched = ns;
    var en = normEnd(f.end);
    if (en.type === 'count') { en.count = en.count - before; if (en.count < 1) return null; }
    if (en.type === 'months') { var lim = old.limit; en = lim && lim >= from ? { type: 'date', date: lim } : { type: 'none' }; }
    f.end = en;
    delete f.id; delete f.src;
    var oldEnd = { type: 'date', date: addDays(from, -1) };
    if (old.limit && old.limit < oldEnd.date) oldEnd.date = old.limit;
    if (old.en.type === 'count' && before <= old.en.count) oldEnd = { type: 'count', count: before };
    this.updateEntry(id, { end: oldEnd });
    return this.addEntry(f);
  };
  Store.prototype.removeItem = function (itemId) {
    var r = this.doc.records;
    for (var k in r) if (!r[k].del && r[k].type === 'val' && r[k].itemId === itemId) this.remove(k);
    this.remove(itemId);
  };

  // ---------- dates (plain "YYYY-MM-DD" strings, calendar dates without time zone) ----------
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function isDate(s) {
    if (typeof s !== 'string' || s.length !== 10 || s[4] !== '-' || s[7] !== '-') return false;
    if (!isDigits(s.slice(0, 4)) || !isDigits(s.slice(5, 7)) || !isDigits(s.slice(8))) return false;
    var y = parseInt(s.slice(0, 4), 10), m = parseInt(s.slice(5, 7), 10), d = parseInt(s.slice(8), 10);
    return y >= 1900 && y <= 2999 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
  }
  function parseDate(s) { return { y: parseInt(s.slice(0, 4), 10), m: parseInt(s.slice(5, 7), 10), d: parseInt(s.slice(8, 10), 10) }; }
  function dayNum(s) { var p = parseDate(s); return Math.round(Date.UTC(p.y, p.m - 1, p.d) / 86400000); }
  function fromDayNum(n) { var t = new Date(n * 86400000); return dateKey(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  function addDays(s, n) { return fromDayNum(dayNum(s) + n); }
  function today(d) { d = d || new Date(); return dateKey(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
  function monthOf(s) { return s.slice(0, 7); }
  function firstDay(month) { return month + '-01'; }
  function lastDay(month) { var p = parseMonth(month); return dateKey(p.y, p.m, daysInMonth(p.y, p.m)); }
  /** Same day n months later (clamped to the month's length): 2026-01-31 + 1 -> 2026-02-28. */
  function addMonthsDate(s, n, day) {
    var p = parseDate(s), k = addMonths(monthKey(p.y, p.m), n), q = parseMonth(k);
    var d = day || p.d, dim = daysInMonth(q.y, q.m);
    return dateKey(q.y, q.m, d > dim ? dim : d);
  }
  /** "2026-11-05" -> "05.11.2026" */
  function formatDate(s, short) { if (!isDate(s)) return ''; return s.slice(8) + '.' + s.slice(5, 7) + '.' + (short ? '' : s.slice(0, 4)); }
  /** "05.11.2026" / "5.11.2026" / "2026-11-05" -> "2026-11-05" or null */
  function parseDateInput(v) {
    v = String(v == null ? '' : v).trim();
    if (isDate(v)) return v;
    var p = v.split('.');
    if (p.length !== 3 || !isDigits(p[0]) || !isDigits(p[1]) || !isDigits(p[2])) return null;
    var y = parseInt(p[2], 10); if (p[2].length === 2) y += 2000;
    var s = dateKey(y, parseInt(p[1], 10), parseInt(p[0], 10));
    return isDate(s) ? s : null;
  }

  // ---------- schedules (recurring entries) ----------
  // entry {kind: income|cost|sub, name, amount (cents per charge), cat, method, note,
  //        sched: {cyc: monthly|months|yearly|custom|once, unit: m|w|d, every: N, start: "YYYY-MM-DD", day: 1..31, last: bool},
  //        end:   {type: none|count|months|date, count: N, months: N, date: "YYYY-MM-DD"}}
  // unit m: charged on `day` (or the month's last day) every N months, first charge on/after `start`.
  // unit w/d: charged every N weeks/days starting exactly on `start`.
  var KINDS = ['income', 'cost', 'sub'];
  function clampInt(v, lo, hi, dflt) { v = parseInt(v, 10); if (!(v >= lo)) return dflt; return v > hi ? hi : v; }

  /** Returns a cleaned copy of sched/end (never throws; bad values get safe defaults). */
  function normSched(sc, fallbackStart) {
    sc = sc || {};
    var start = isDate(sc.start) ? sc.start : (fallbackStart || today());
    var unit = sc.unit === 'w' || sc.unit === 'd' ? sc.unit : 'm';
    var out = { cyc: sc.cyc || '', unit: unit, every: clampInt(sc.every, 1, 999, 1), start: start,
      day: clampInt(sc.day, 1, 31, parseDate(start).d), last: !!sc.last };
    if (['monthly', 'months', 'yearly', 'custom', 'once'].indexOf(out.cyc) < 0) {
      out.cyc = unit !== 'm' ? 'custom' : out.every === 1 ? 'monthly' : out.every === 12 ? 'yearly' : 'months';
    }
    return out;
  }
  function normEnd(en) {
    en = en || {};
    var type = ['none', 'count', 'months', 'date'].indexOf(en.type) >= 0 ? en.type : 'none';
    var out = { type: type };
    if (type === 'count') out.count = clampInt(en.count, 1, 9999, 1);
    if (type === 'months') out.months = clampInt(en.months, 1, 1200, 12);
    if (type === 'date') { if (isDate(en.date)) out.date = en.date; else out.type = 'none'; }
    return out;
  }

  /** Precomputed schedule of an entry: {sc, en, step (days, unit w/d), base (month index), off, limit (last allowed date)}. */
  function plan(e) {
    var sc = normSched(e.sched), en = normEnd(e.end);
    if (sc.cyc === 'once') en = { type: 'count', count: 1 };
    var p = { sc: sc, en: en, unit: sc.unit };
    if (sc.unit === 'm') {
      var sp = parseDate(sc.start);
      p.base = sp.y * 12 + sp.m - 1;
      var c0 = chargeDate(p, p.base);
      p.off = c0 < sc.start ? 1 : 0; // the charge day in the start month lies before the start date
    } else p.step = sc.every * (sc.unit === 'w' ? 7 : 1);
    p.limit = null;
    if (en.type === 'date') p.limit = en.date;
    else if (en.type === 'months') p.limit = addDays(addMonthsDate(sc.start, en.months), -1);
    return p;
  }
  function chargeDate(p, mi) { // charge date in month index mi (unit m)
    var y = Math.floor(mi / 12), m = mi % 12 + 1, dim = daysInMonth(y, m), d = p.sc.last ? dim : p.sc.day;
    return dateKey(y, m, d > dim ? dim : d);
  }
  function nth(p, k) { // date of the k-th charge (0-based), ignoring the end condition
    if (p.unit === 'm') return chargeDate(p, p.base + (k + p.off) * p.sc.every);
    return fromDayNum(dayNum(p.sc.start) + k * p.step);
  }
  function allowed(p, k, date) {
    if (p.en.type === 'count' && k >= p.en.count) return false;
    if (p.limit !== null && date > p.limit) return false;
    return true;
  }

  /** All charge dates of entry e between from and to (inclusive, "YYYY-MM-DD"). */
  function occurrences(e, from, to, maxN) {
    var p = e && e._plan ? e._plan : plan(e), out = [], k;
    maxN = maxN || 5000;
    if (to < p.sc.start) return out;
    if (p.unit === 'm') {
      var fp = parseDate(from < p.sc.start ? p.sc.start : from), fi = fp.y * 12 + fp.m - 1;
      k = Math.ceil((fi - p.base) / p.sc.every) - p.off - 1; if (k < 0) k = 0;
    } else {
      k = Math.ceil((dayNum(from) - dayNum(p.sc.start)) / p.step); if (k < 0) k = 0;
    }
    for (var guard = 0; guard < maxN + 3; guard++, k++) {
      var d = nth(p, k);
      if (d > to) break;
      if (!allowed(p, k, d)) break;
      if (d >= from) { out.push(d); if (out.length >= maxN) break; }
    }
    return out;
  }
  function occurrencesInMonth(e, month) { return occurrences(e, firstDay(month), lastDay(month)); }
  /** First charge on or after `from`, or null when the entry has ended. */
  function nextOccurrence(e, from) {
    var p = e && e._plan ? e._plan : plan(e);
    var lim = p.limit || addMonthsDate(from < p.sc.start ? p.sc.start : from, Math.max(13, (p.unit === 'm' ? p.sc.every : Math.ceil(p.step / 28)) + 1));
    var l = occurrences(e, from, lim, 1);
    return l.length ? l[0] : null;
  }
  /** Date of the last charge when the entry ends (null = runs indefinitely). */
  function lastOccurrence(e) {
    var p = e && e._plan ? e._plan : plan(e), k;
    if (p.en.type === 'none') return null;
    if (p.en.type === 'count') return nth(p, p.en.count - 1);
    if (p.limit < p.sc.start) return null;
    if (p.unit === 'm') { var lp = parseDate(p.limit); k = Math.floor((lp.y * 12 + lp.m - 1 - p.base) / p.sc.every) - p.off + 1; }
    else k = Math.floor((dayNum(p.limit) - dayNum(p.sc.start)) / p.step) + 1;
    for (; k >= 0; k--) { var d = nth(p, k); if (d <= p.limit) return d; }
    return null;
  }
  function firstOccurrence(e) { var p = e && e._plan ? e._plan : plan(e); var d = nth(p, 0); return allowed(p, 0, d) ? d : null; }
  /** active | upcoming | ended (relative to the date `on`). */
  function entryStatus(e, on) {
    var f = firstOccurrence(e);
    if (!f) return 'ended';
    if (f > on) return 'upcoming';
    var l = lastOccurrence(e);
    if (l !== null && l < on) return 'ended';
    return 'active';
  }
  /** Average amount per month (for comparisons): amount * charges per month. */
  function monthlyEquivalent(e) {
    var sc = normSched(e.sched), a = e.amount || 0;
    if (sc.cyc === 'once') return 0;
    if (sc.unit === 'm') return Math.round(a / sc.every);
    var days = sc.every * (sc.unit === 'w' ? 7 : 1);
    return Math.round(a * 365.25 / 12 / days);
  }

  /** Clean entry record fields from user input (used by the UI and tests). */
  function makeEntry(f) {
    var sched = normSched(f.sched), end = normEnd(f.end);
    if (sched.cyc === 'once') end = { type: 'count', count: 1 };
    return { type: 'entry', kind: KINDS.indexOf(f.kind) >= 0 ? f.kind : 'cost', name: String(f.name || '').slice(0, 80),
      amount: Math.max(0, Math.round(f.amount || 0)), cat: String(f.cat || '').slice(0, 40), method: String(f.method || '').slice(0, 60),
      note: String(f.note || '').slice(0, 300), sched: sched, end: end, pmId: String(f.pmId || ''), provider: String(f.provider || '').slice(0, 60) };
  }
  function merge2(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  function makePm(f) {
    return { type: 'pm', name: String(f.name || '').trim().slice(0, 60), ptype: PM_TYPES.indexOf(f.ptype) >= 0 ? f.ptype : 'other', note: String(f.note || '').slice(0, 200) };
  }
  function makeCred(f) {
    return { type: 'cred', name: String(f.name || '').trim().slice(0, 80), ctype: CRED_TYPES.indexOf(f.ctype) >= 0 ? f.ctype : 'person', note: String(f.note || '').slice(0, 300) };
  }
  function makeBill(f) {
    var month = isMonth(f.month) ? f.month : monthOf(today());
    return { type: 'bill', month: month, provider: String(f.provider || '').trim().slice(0, 60), name: String(f.name || '').trim().slice(0, 80),
      amount: Math.max(0, Math.round(f.amount || 0)), cat: String(f.cat || '').slice(0, 40), due: isDate(f.due) && monthOf(f.due) === month ? f.due : '',
      pmId: String(f.pmId || ''), note: String(f.note || '').slice(0, 300) };
  }
  /** Comparison key for names typed by hand: trimmed, lower case, single spaces. */
  function normKey(s) {
    var t = String(s == null ? '' : s).toLowerCase(), out = '', sp = false;
    for (var i = 0; i < t.length; i++) { var c = t[i]; if (c === ' ' || c === '\t' || c === NBSP) { sp = out.length > 0; continue; } if (sp) { out += ' '; sp = false; } out += c; }
    return out;
  }
  function hasAny(t, words) { for (var i = 0; i < words.length; i++) if (t.indexOf(words[i]) >= 0) return true; return false; }
  function guessPmType(name) {
    var t = normKey(name);
    if (hasAny(t, ['paypal'])) return 'paypal';
    if (hasAny(t, ['karte', 'card', 'visa', 'master', 'amex', 'kredit', 'credit'])) return 'card';
    if (t === 'bar' || hasAny(t, ['bargeld', 'cash'])) return 'cash';
    if (hasAny(t, ['konto', 'bank', 'giro', 'iban', 'account', 'lastschrift', 'überweisung', 'sepa', 'sparkasse', 'volksbank'])) return 'bank';
    return 'other';
  }
  function guessCredType(name) {
    var t = normKey(name);
    return hasAny(t, ['bank', 'kredit', 'credit', 'card', 'karte', 'sparkasse', 'volksbank', 'versicherung', 'finanz', 'leasing', 'gmbh', ' ag', 'amt', 'klarna', 'paypal', 'loan', 'darlehen', 'santander', 'dkb', 'comdirect', 'n26']) ? 'institution' : 'person';
  }

  // ---------- migration of v0.0.1 data (items + monthly values) to entries ----------
  // v0.0.1 records stay untouched (a v0.0.1 device keeps working with them). Every derived record is deterministic:
  // id "mig|<itemId>|<YYYY-MM>", dev "mig" and ts = newest change of the legacy item, so two devices migrating the
  // same data produce identical records, and any later user edit (newer ts) wins over the migration.
  // If a v0.0.1 device changes the legacy item later, its ts grows and the entries are derived again.
  function legacySegments(item, vals) {
    var out = [], start = item.startMonth;
    if (!isMonth(start)) return out;
    if (!item.recurring) {
      for (var i = 0; i < vals.length; i++) if (vals[i].month === start && !vals[i].stop) out.push({ from: start, to: start, amount: vals[i].amount, once: true });
      return out.slice(-1);
    }
    var pts = [];
    vals.forEach(function (v) { pts.push({ m: v.month < start ? start : v.month, v: v }); });
    pts.sort(function (a, b) { return a.m < b.m ? -1 : a.m > b.m ? 1 : 0; });
    var dedup = []; // several values before the start month collapse to the last one
    pts.forEach(function (p) { if (dedup.length && dedup[dedup.length - 1].m === p.m) dedup[dedup.length - 1] = p; else dedup.push(p); });
    for (var j = 0; j < dedup.length; j++) {
      var nx = j + 1 < dedup.length ? dedup[j + 1].m : null;
      if (dedup[j].v.stop) continue;
      out.push({ from: dedup[j].m, to: nx ? addMonths(nx, -1) : null, amount: dedup[j].v.amount });
    }
    return out;
  }
  function legacyEntries(item, vals) {
    var cyc = item.kind === 'sub' ? (item.cycle || 1) : 1, res = [];
    legacySegments(item, vals).forEach(function (sg) {
      if (sg.once) {
        res.push({ id: 'mig|' + item.id + '|' + sg.from, f: { kind: item.kind, name: item.name, amount: sg.amount, cat: item.cat,
          sched: { cyc: 'once', unit: 'm', every: 1, start: firstDay(sg.from), day: 1 }, end: { type: 'count', count: 1 } } });
        return;
      }
      var first = sg.from, d = monthDiff(item.startMonth, first) % cyc;
      if (d) first = addMonths(first, cyc - d);
      if (sg.to && first > sg.to) return;
      res.push({ id: 'mig|' + item.id + '|' + sg.from, f: { kind: item.kind, name: item.name, amount: sg.amount, cat: item.cat,
        sched: { unit: 'm', every: cyc, start: firstDay(first), day: 1 }, end: sg.to ? { type: 'date', date: lastDay(sg.to) } : { type: 'none' } } });
    });
    return res;
  }
  /** Brings legacy items into entries. Mutates doc; returns the number of changed records. */
  function migrate(doc) {
    var r = doc.records, k, x, items = {}, vals = {}, lts = {}, marks = {}, derived = {}, n = 0;
    var bump = function (id, ts) { if (!(lts[id] >= ts)) lts[id] = ts; };
    for (k in r) {
      x = r[k];
      if (x.type === 'item') { items[k] = x; bump(k, x.ts); }
      else if (x.type === 'val') {
        var parts = k.split('|'); if (parts.length !== 3) continue;
        bump(parts[1], x.ts);
        if (!x.del) (vals[parts[1]] = vals[parts[1]] || []).push(x);
      } else if (x.type === 'migmark') marks[k.slice(8)] = x;
      else if (x.type === 'entry' && k.slice(0, 4) === 'mig|') {
        var p2 = k.split('|'); (derived[p2[1]] = derived[p2[1]] || []).push(k);
      }
    }
    for (var id in lts) {
      var ts = lts[id], mk = marks[id];
      if (mk && !mk.del && mk.srcTs >= ts) continue;
      var it = items[id], want = {}, list = it && !it.del ? legacyEntries(it, (vals[id] || []).sort(byMonth)) : [];
      if (!it && !mk && !derived[id]) continue;
      list.forEach(function (e) {
        var rec = makeEntry(e.f); rec.id = e.id; rec.src = id; rec.ts = ts; rec.dev = 'mig'; rec.del = false;
        want[e.id] = true;
        var cur = r[e.id];
        if (!cur || cur.ts < ts) { r[e.id] = rec; n++; }
      });
      (derived[id] || []).forEach(function (eid) {
        var cur = r[eid];
        if (!want[eid] && cur && !cur.del && cur.ts < ts) { r[eid] = { id: eid, type: 'entry', ts: ts, dev: 'mig', del: true }; n++; }
      });
      r['migmark|' + id] = { id: 'migmark|' + id, type: 'migmark', itemId: id, srcTs: ts, ts: ts, dev: 'mig', del: false };
      n++;
    }
    n += migrate3(doc);
    if (doc.schema !== SCHEMA) { doc.schema = SCHEMA; n++; }
    return n;
  }
  /** 0.0.2 -> 0.0.3: payment-method texts become payment methods, every debt without creditor gets its own creditor.
   *  Only new records are created (never changed: existing ones), all deterministic (fixed id, ts 1, dev "mig"), so
   *  devices migrating separately create identical records and every real edit wins. A record that exists
   *  (also deleted) is never created again. Links are resolved when reading (see pmOf/credOf). */
  function migrate3(doc) {
    var r = doc.records, k, x, n = 0, pmNames = {};
    for (k in r) {
      x = r[k]; if (x.del) continue;
      if (x.type === 'entry' && !x.pmId && x.method && normKey(x.method)) {
        var key = normKey(x.method), nm = String(x.method).trim();
        if (!pmNames[key] || nm < pmNames[key]) pmNames[key] = nm;
      } else if (x.type === 'debt' && !('credId' in x)) {
        var cid = 'credmig|' + k;
        if (!r[cid]) { r[cid] = { id: cid, type: 'cred', name: String(x.name || '').slice(0, 80), ctype: guessCredType(x.name), note: '', ts: 1, dev: 'mig', del: false }; n++; }
      }
    }
    for (var key2 in pmNames) {
      var pid = 'pmmig|' + key2;
      if (!r[pid]) { r[pid] = { id: pid, type: 'pm', name: pmNames[key2].slice(0, 60), ptype: guessPmType(pmNames[key2]), note: '', ts: 1, dev: 'mig', del: false }; n++; }
    }
    return n;
  }
  /** True when the document still has v0.0.1 income/cost records (shown as a hint, nothing to do for the user). */
  function hasLegacy(doc) { var r = doc.records; for (var k in r) if (r[k].type === 'item' && !r[k].del) return true; return false; }

  // ---------- calculations ----------
  function byMonth(a, b) { return a.month < b.month ? -1 : a.month > b.month ? 1 : 0; }

  /** Builds lookup tables once per render. */
  function buildIndex(doc) {
    var idx = { debts: [], items: [], entries: [], debtById: {}, itemById: {}, entryById: {}, vals: {}, pays: {}, borrows: {},
      pms: [], pmById: {}, pmByName: {}, creds: [], credById: {}, bills: [], billById: {}, bst: {} };
    var r = doc.records, k, x;
    for (k in r) {
      x = r[k]; if (x.del) continue;
      if (x.type === 'debt') { idx.debts.push(x); idx.debtById[x.id] = x; }
      else if (x.type === 'item') { idx.items.push(x); idx.itemById[x.id] = x; }
      else if (x.type === 'entry' && typeof x.kind === 'string') {
        var e = {}; for (var f in x) e[f] = x[f];
        Object.defineProperty(e, '_plan', { value: plan(x), enumerable: false });
        idx.entries.push(e); idx.entryById[x.id] = e;
      }
      else if (x.type === 'pm') { idx.pms.push(x); idx.pmById[x.id] = x; }
      else if (x.type === 'cred') { idx.creds.push(x); idx.credById[x.id] = x; }
      else if (x.type === 'bill') { idx.bills.push(x); idx.billById[x.id] = x; }
      else if (x.type === 'bst') idx.bst[x.id] = x;
    }
    for (k in r) {
      x = r[k]; if (x.del) continue;
      if (x.type === 'val' && idx.itemById[x.itemId]) (idx.vals[x.itemId] = idx.vals[x.itemId] || []).push(x);
      else if (x.type === 'pay' && idx.debtById[x.debtId]) (idx.pays[x.debtId] = idx.pays[x.debtId] || []).push(x);
      else if (x.type === 'borrow' && idx.debtById[x.debtId]) (idx.borrows[x.debtId] = idx.borrows[x.debtId] || []).push(x);
    }
    for (k in idx.vals) idx.vals[k].sort(byMonth);
    for (k in idx.pays) idx.pays[k].sort(byMonth);
    for (k in idx.borrows) idx.borrows[k].sort(byMonth);
    var byName = function (a, b) { var x = (a.name || '').toLowerCase(), y = (b.name || '').toLowerCase(); return x < y ? -1 : x > y ? 1 : (a.id < b.id ? -1 : 1); };
    idx.debts.sort(function (a, b) { return a.startMonth < b.startMonth ? -1 : a.startMonth > b.startMonth ? 1 : byName(a, b); });
    idx.items.sort(byName);
    idx.entries.sort(byName);
    idx.pms.sort(byName); idx.creds.sort(byName);
    idx.bills.sort(function (a, b) { return a.month < b.month ? -1 : a.month > b.month ? 1 : byName(a, b); });
    // name lookup for 0.0.2 method texts: migrated record first, then the others in id order
    idx.pms.slice().sort(function (a, b) { var am = a.id.slice(0, 6) === 'pmmig|', bm = b.id.slice(0, 6) === 'pmmig|'; return am !== bm ? (am ? -1 : 1) : (a.id < b.id ? -1 : 1); })
      .forEach(function (p) { var k2 = normKey(p.name); if (k2 && !idx.pmByName[k2]) idx.pmByName[k2] = p; });
    // creditor of every debt and debts per creditor ('' = unassigned)
    idx.debtCred = {}; idx.credDebts = { '': [] };
    idx.creds.forEach(function (c) { idx.credDebts[c.id] = []; });
    idx.debts.forEach(function (d) {
      var c = d.credId && idx.credById[d.credId] ? d.credId : (!('credId' in d) && idx.credById['credmig|' + d.id] ? 'credmig|' + d.id : '');
      idx.debtCred[d.id] = c; idx.credDebts[c].push(d);
    });
    return idx;
  }

  /** Amount of an income/cost/subscription item in a month, or null when it does not apply. */
  function itemAmount(idx, item, month) {
    if (month < item.startMonth) return null;
    var vals = idx.vals[item.id] || [];
    if (!item.recurring) {
      if (month !== item.startMonth) return null;
      for (var i = 0; i < vals.length; i++) if (vals[i].month === month) return vals[i].amount;
      return null;
    }
    var cur = null;
    for (var j = 0; j < vals.length && vals[j].month <= month; j++) cur = vals[j];
    if (!cur || cur.stop) return null;
    var cyc = item.cycle || 1;
    if (cyc > 1 && monthDiff(item.startMonth, month) % cyc !== 0) return null;
    return cur.amount;
  }

  /** True when the item has its own value in exactly this month (not carried over). */
  function itemSetThisMonth(idx, item, month) {
    var vals = idx.vals[item.id] || [];
    for (var i = 0; i < vals.length; i++) if (vals[i].month === month) return true;
    return false;
  }

  function sumRange(list, from, to) { // months from..to inclusive
    var s = 0; if (!list) return 0;
    for (var i = 0; i < list.length; i++) { var m = list[i].month; if (m >= from && m <= to) s += list[i].amount; }
    return s;
  }
  function inMonth(list, month) { return sumRange(list, month, month); }

  /** Remaining balance of a debt at the end of a month: start + borrowed - paid from its start month up to month.
   *  Entries dated before the debt's start month are ignored. */
  function debtBalance(idx, debt, month) {
    if (month < debt.startMonth) return 0;
    return debt.start + sumRange(idx.borrows[debt.id], debt.startMonth, month) - sumRange(idx.pays[debt.id], debt.startMonth, month);
  }
  /** Balance carried into a month (end of the month before; the start amount in the start month). */
  function debtBalanceBefore(idx, debt, month) {
    if (month < debt.startMonth) return 0;
    if (month === debt.startMonth) return debt.start;
    return debtBalance(idx, debt, addMonths(month, -1));
  }
  function debtTotals(idx, debt) {
    return { borrowed: sumRange(idx.borrows[debt.id], debt.startMonth, '9999-12'), paid: sumRange(idx.pays[debt.id], debt.startMonth, '9999-12') };
  }
  function paymentIn(idx, debtId, month) { return inMonth(idx.pays[debtId], month); }
  function borrowsIn(idx, debtId, month) {
    var out = [], L = idx.borrows[debtId] || [];
    for (var i = 0; i < L.length; i++) if (L[i].month === month) out.push(L[i]);
    return out;
  }

  // ---------- payment methods, creditors (0.0.3) ----------
  /** Payment method of an entry/payment/bill status: its pmId, else (0.0.2 data) the method text by name. */
  function pmOf(idx, rec) {
    if (!rec) return null;
    if (rec.pmId) return idx.pmById[rec.pmId] || null;
    if (rec.method) return idx.pmByName[normKey(rec.method)] || null;
    return null;
  }
  function pmName(idx, rec) { var p = pmOf(idx, rec); return p ? p.name : (rec && !rec.pmId && rec.method) || ''; }
  function pmUsage(idx, pmId) {
    var n = 0, k, p = idx.pmById[pmId];
    idx.entries.forEach(function (e) { var q = pmOf(idx, e); if (q && q.id === pmId) n++; });
    for (k in idx.pays) idx.pays[k].forEach(function (x) { if (x.pmId === pmId) n++; });
    for (k in idx.borrows) idx.borrows[k].forEach(function (x) { if (x.pmId === pmId) n++; });
    idx.bills.forEach(function (b) { if (b.pmId === pmId) n++; });
    for (k in idx.bst) if (idx.bst[k].pmId === pmId) n++;
    return p ? n : 0;
  }
  function credOf(idx, debt) { var c = idx.debtCred[debt.id]; return c ? idx.credById[c] : null; }
  /** Purpose of a debt inside its creditor ("Vacation"); migrated debts show their old name. */
  function debtLabel(idx, debt) { return debt.label || debt.name || ''; }
  /** "Laura › Vacation" (or just the creditor when the debt has no own purpose). */
  function debtFullName(idx, debt) {
    var c = credOf(idx, debt), l = debtLabel(idx, debt);
    if (!c) return l;
    if (normKey(l) === normKey(c.name)) return c.name;
    return c.name + ' \u203a ' + l;
  }
  /** Compat name stored in debt.name for 0.0.2 devices. */
  function debtCompatName(credName, label) { return label ? (credName ? credName + ' · ' + label : label) : credName; }
  /** Debts grouped by creditor as of the end of `month`. Migrated creditors whose debts all moved away are hidden.
   *  [{cred (null = unassigned), id, rows: debtOverview rows, total, start, borrowed, paid, remainingAll, open}] */
  function creditorOverview(idx, month) {
    var ov = debtOverview(idx, month), byDebt = {}, out = [];
    ov.rows.forEach(function (r) { byDebt[r.debt.id] = r; });
    var ids = idx.creds.map(function (c) { return c.id; }).concat(['']);
    ids.forEach(function (id) {
      var ds = idx.credDebts[id] || [];
      if (!ds.length && (id === '' || id.slice(0, 8) === 'credmig|')) return;
      var g = { cred: id ? idx.credById[id] : null, id: id, rows: [], total: 0, start: 0, borrowed: 0, paid: 0, remainingAll: 0, open: 0 };
      ds.forEach(function (d) {
        var r = byDebt[d.id]; g.rows.push(r);
        g.total += Math.max(0, r.remaining); g.start += d.start; g.borrowed += r.borrowed; g.paid += r.paid; g.remainingAll += r.remainingAll;
        if (r.status === 'open') g.open++;
      });
      out.push(g);
    });
    return { groups: out, total: ov.total, rows: ov.rows };
  }

  // ---------- bills (0.0.3): living costs + subscriptions + manual bills, paid/open per month ----------
  /** All bills of a month: [{key, srcId, kind: entry|manual, entry|bill, month, name, provider, cat, amount, dates, due, paid, paidDate, pm, status}] */
  function billsInMonth(idx, month) {
    var out = [];
    idx.entries.forEach(function (e) {
      if (e.kind !== 'cost' && e.kind !== 'sub') return;
      var dates = occurrencesInMonth(e, month); if (!dates.length) return;
      out.push(billRow(idx, { kind: 'entry', srcId: e.id, entry: e, month: month, name: e.name, provider: e.provider || '', cat: e.cat || '',
        amount: dates.length * (e.amount || 0), dates: dates, due: dates[0], pm: pmOf(idx, e) }));
    });
    idx.bills.forEach(function (b) {
      if (b.month !== month) return;
      out.push(billRow(idx, { kind: 'manual', srcId: b.id, bill: b, month: month, name: b.name || b.provider, provider: b.provider || '', cat: b.cat || '',
        amount: b.amount || 0, dates: b.due ? [b.due] : [], due: b.due || '', pm: pmOf(idx, b) }));
    });
    out.sort(function (a, b) { var x = a.due || '9', y = b.due || '9'; return x < y ? -1 : x > y ? 1 : (normKey(a.name) < normKey(b.name) ? -1 : normKey(a.name) > normKey(b.name) ? 1 : (a.srcId < b.srcId ? -1 : 1)); });
    return out;
  }
  function billRow(idx, r) {
    var st = idx.bst['bst|' + r.srcId + '|' + r.month] || null;
    r.key = r.srcId + '|' + r.month; r.status = st; r.paid = !!(st && st.paid); r.paidDate = st && st.paid ? st.paidDate || '' : '';
    if (st && st.pmId && idx.pmById[st.pmId]) r.pm = idx.pmById[st.pmId];
    return r;
  }
  function billTotals(list) {
    var t = { total: 0, paid: 0, open: 0, count: list.length, paidCount: 0 };
    list.forEach(function (b) { t.total += b.amount; if (b.paid) { t.paid += b.amount; t.paidCount++; } else t.open += b.amount; });
    return t;
  }
  /** Bills of several months, optionally only one provider (compared with normKey; '' = all). */
  function billsBetween(idx, from, to, provider) {
    var pk = normKey(provider || ''), out = [];
    monthsBetween(from, to).forEach(function (m) {
      billsInMonth(idx, m).forEach(function (b) { if (!pk || normKey(b.provider) === pk) out.push(b); });
    });
    return out;
  }
  /** All provider names in use (entries of kind cost/sub and manual bills), sorted, one per normKey. */
  function providers(idx) {
    var seen = {}, out = [];
    var add = function (p) { var k = normKey(p); if (k && !seen[k]) { seen[k] = 1; out.push(String(p).trim()); } };
    idx.entries.forEach(function (e) { if (e.kind !== 'income') add(e.provider); });
    idx.bills.forEach(function (b) { add(b.provider); });
    return out.sort(function (a, b) { return normKey(a) < normKey(b) ? -1 : 1; });
  }
  /** Last manual amount entered for a provider before `month` (helps entering a monthly invoice). */
  function lastBillAmount(idx, provider, month) {
    var pk = normKey(provider), best = null;
    idx.bills.forEach(function (b) { if (normKey(b.provider) === pk && b.month < month && (!best || b.month > best.month)) best = b; });
    return best;
  }

  /** Everything the month screen shows. */
  function monthSummary(idx, month) {
    var s = { month: month, incomes: [], costs: [], subs: [], debts: [],
      bills: [], totals: { income: 0, costs: 0, subs: 0, bills: 0, payments: 0, borrowedCash: 0, borrowed: 0 }, surplus: 0 };
    for (var bi = 0; bi < idx.bills.length; bi++) {
      var b = idx.bills[bi]; if (b.month !== month) continue;
      s.bills.push({ bill: b, amount: b.amount || 0 }); s.totals.bills += b.amount || 0;
    }
    for (var i = 0; i < idx.entries.length; i++) {
      var en = idx.entries[i], dates = occurrencesInMonth(en, month);
      if (!dates.length) continue;
      var a = dates.length * (en.amount || 0), row = { entry: en, amount: a, per: en.amount || 0, dates: dates };
      if (en.kind === 'income') { s.incomes.push(row); s.totals.income += a; }
      else if (en.kind === 'sub') { s.subs.push(row); s.totals.subs += a; }
      else { s.costs.push(row); s.totals.costs += a; }
    }
    for (var j = 0; j < idx.debts.length; j++) {
      var d = idx.debts[j];
      if (month < d.startMonth) continue;
      var before = debtBalanceBefore(idx, d, month), pay = paymentIn(idx, d.id, month), br = borrowsIn(idx, d.id, month);
      var bsum = 0, bcash = 0;
      for (var q = 0; q < br.length; q++) { bsum += br[q].amount; if (br[q].cash) bcash += br[q].amount; }
      var after = before + bsum - pay;
      if (before <= 0 && pay === 0 && bsum === 0) continue; // paid off earlier and nothing happens this month
      s.debts.push({ debt: d, before: before, payment: pay, borrowed: bsum, borrowedCash: bcash, after: after, borrows: br });
      s.totals.payments += pay; s.totals.borrowed += bsum; s.totals.borrowedCash += bcash;
    }
    s.surplus = s.totals.income + s.totals.borrowedCash - s.totals.costs - s.totals.subs - s.totals.bills - s.totals.payments;
    return s;
  }

  /** Next charges/incomes from `from` (inclusive) for `days` days, sorted by date. kinds: optional filter list. */
  function upcoming(idx, from, days, kinds) {
    var to = addDays(from, days - 1), out = [];
    idx.entries.forEach(function (e) {
      if (kinds && kinds.indexOf(e.kind) < 0) return;
      occurrences(e, from, to, 40).forEach(function (d) { out.push({ date: d, entry: e, amount: e.amount || 0 }); });
    });
    out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.entry.name < b.entry.name ? -1 : 1); });
    return out;
  }

  /** Global debt list as of the end of a month. */
  function debtOverview(idx, month) {
    var out = [], total = 0;
    for (var i = 0; i < idx.debts.length; i++) {
      var d = idx.debts[i], t = debtTotals(idx, d), rem = debtBalance(idx, d, month), all = d.start + t.borrowed - t.paid;
      out.push({ debt: d, remaining: month < d.startMonth ? all : rem, remainingAll: all, borrowed: t.borrowed, paid: t.paid,
        status: all <= 0 ? 'paid' : 'open' });
      total += Math.max(0, month < d.startMonth ? all : rem);
    }
    return { rows: out, total: total };
  }

  /** First and last month that have any data (or the current month). */
  function dataRange(idx, fallback) {
    var lo = null, hi = null, r, k, upd = function (m) { if (!m) return; if (lo === null || m < lo) lo = m; if (hi === null || m > hi) hi = m; };
    for (k = 0; k < idx.debts.length; k++) upd(idx.debts[k].startMonth);
    for (k = 0; k < idx.entries.length; k++) {
      var f0 = firstOccurrence(idx.entries[k]); if (f0) upd(monthOf(f0));
      var l0 = lastOccurrence(idx.entries[k]); if (l0) upd(monthOf(l0));
    }
    for (r in idx.pays) idx.pays[r].forEach(function (p) { upd(p.month); });
    for (r in idx.borrows) idx.borrows[r].forEach(function (p) { upd(p.month); });
    (idx.bills || []).forEach(function (b) { upd(b.month); });
    return { from: lo || fallback, to: hi || fallback };
  }

  function monthsBetween(from, to) { var out = []; for (var m = from; m <= to && out.length < 600; m = addMonths(m, 1)) out.push(m); return out; }

  // ---------- sync merge (last writer wins per record) ----------
  function newer(a, b) { // true when record a wins over b
    if (!b) return true; if (!a) return false;
    if (a.ts !== b.ts) return a.ts > b.ts;
    var ad = a.dev || '', bd = b.dev || '';
    if (ad !== bd) return ad > bd;
    return JSON.stringify(a) > JSON.stringify(b); // fully deterministic tie-break
  }
  function sameRec(a, b) { return a.ts === b.ts && (a.dev || '') === (b.dev || '') && JSON.stringify(a) === JSON.stringify(b); }

  function validRecord(x) {
    return x && typeof x === 'object' && typeof x.id === 'string' && typeof x.type === 'string' && typeof x.ts === 'number';
  }

  /** Merges two documents. Returns {doc, localChanged, remoteChanged}: whether the merged result differs from
   *  local (UI must reload) and from remote (must be sent back). Inputs are not modified. */
  function mergeDocs(local, remote) {
    var out = emptyDoc(), lr = (local && local.records) || {}, rr = (remote && remote.records) || {};
    var localChanged = false, remoteChanged = false, k;
    for (k in lr) if (validRecord(lr[k])) out.records[k] = lr[k];
    for (k in rr) {
      var x = rr[k]; if (!validRecord(x) || x.id !== k) continue;
      var cur = out.records[k];
      if (!cur) { out.records[k] = x; localChanged = true; }
      else if (sameRec(cur, x)) continue;
      else if (newer(x, cur)) { out.records[k] = x; localChanged = true; }
      else remoteChanged = true;
    }
    for (k in out.records) if (!rr[k] || !validRecord(rr[k])) remoteChanged = true;
    return { doc: out, localChanged: localChanged, remoteChanged: remoteChanged };
  }

  /** Removes tombstones older than maxAgeMs (keeps files small; peers that were offline longer may revive them). */
  function compact(doc, nowMs, maxAgeMs) {
    var r = doc.records, n = 0;
    for (var k in r) if (r[k].del && nowMs - r[k].ts > maxAgeMs) { delete r[k]; n++; }
    return n;
  }

  var api = {
    parseMoney: parseMoney, formatMoney: formatMoney, formatInput: formatInput, groupThousands: groupThousands,
    monthKey: monthKey, isMonth: isMonth, addMonths: addMonths, monthDiff: monthDiff, currentMonth: currentMonth, monthLabel: monthLabel,
    MONTHS: MONTHS, COST_CATEGORIES: COST_CATEGORIES,
    emptyDoc: emptyDoc, parseDoc: parseDoc, randomId: randomId, Store: Store,
    buildIndex: buildIndex, itemAmount: itemAmount, itemSetThisMonth: itemSetThisMonth, debtBalance: debtBalance,
    debtBalanceBefore: debtBalanceBefore, debtTotals: debtTotals, paymentIn: paymentIn, borrowsIn: borrowsIn,
    monthSummary: monthSummary, debtOverview: debtOverview, dataRange: dataRange, monthsBetween: monthsBetween,
    mergeDocs: mergeDocs, compact: compact,
    pad2: pad2, dateKey: dateKey, daysInMonth: daysInMonth, isDate: isDate, dayNum: dayNum, addDays: addDays, today: today,
    monthOf: monthOf, firstDay: firstDay, lastDay: lastDay, addMonthsDate: addMonthsDate, formatDate: formatDate, parseDateInput: parseDateInput,
    KINDS: KINDS, normSched: normSched, normEnd: normEnd, occurrences: occurrences, occurrencesInMonth: occurrencesInMonth,
    nextOccurrence: nextOccurrence, lastOccurrence: lastOccurrence, firstOccurrence: firstOccurrence, entryStatus: entryStatus,
    monthlyEquivalent: monthlyEquivalent, makeEntry: makeEntry, migrate: migrate, hasLegacy: hasLegacy, legacyEntries: legacyEntries,
    upcoming: upcoming, SCHEMA: SCHEMA, PM_TYPES: PM_TYPES, CRED_TYPES: CRED_TYPES, normKey: normKey, guessPmType: guessPmType, guessCredType: guessCredType,
    pmOf: pmOf, pmName: pmName, pmUsage: pmUsage, credOf: credOf, debtLabel: debtLabel, debtFullName: debtFullName, debtCompatName: debtCompatName,
    creditorOverview: creditorOverview, billsInMonth: billsInMonth, billTotals: billTotals, billsBetween: billsBetween, providers: providers,
    lastBillAmount: lastBillAmount, makeBill: makeBill, makePm: makePm, makeCred: makeCred
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MCCore = api;
})(this);
