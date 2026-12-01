/* MYCASH PDF writer: tiny, offline, no dependencies. Builds real PDF 1.4 files with the standard Helvetica fonts
 * (WinAnsi encoding: German umlauts, ß and € work) plus lines and rectangles; used for the DIN A4 reports.
 * Coordinates are in points from the top-left corner. Output: a binary string (one char per byte) or base64. */
(function (root) {
  'use strict';
  var W_REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 350, 556, 350, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350, 350, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 350, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500];
  var W_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 350, 556, 350, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350, 350, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 350, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556];
  var CP1252 = {"8364": 128, "8218": 130, "402": 131, "8222": 132, "8230": 133, "8224": 134, "8225": 135, "710": 136, "8240": 137, "352": 138, "8249": 139, "338": 140, "381": 142, "8216": 145, "8217": 146, "8220": 147, "8221": 148, "8226": 149, "8211": 150, "8212": 151, "732": 152, "8482": 153, "353": 154, "8250": 155, "339": 156, "382": 158, "376": 159}; // unicode -> WinAnsi byte for 0x80..0x9F
  var A4 = { w: 595.28, h: 841.89 };

  function toAnsi(s) { // unicode string -> WinAnsi byte string (unknown characters become '?')
    s = String(s == null ? '' : s);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c === 0x202f || c === 0x2009) c = 0xa0;
      if (c === 0x2212) c = 0x2d;
      if ((c >= 32 && c < 127) || (c >= 0xa0 && c <= 0xff)) out += String.fromCharCode(c);
      else if (CP1252[c]) out += String.fromCharCode(CP1252[c]);
      else if (c === 9 || c === 10) out += ' ';
      else out += '?';
    }
    return out;
  }
  function width(s, size, bold) { // text width in points
    var a = toAnsi(s), t = bold ? W_BOLD : W_REG, w = 0;
    for (var i = 0; i < a.length; i++) { var c = a.charCodeAt(i); w += c >= 32 ? (t[c - 32] || 0) : 0; }
    return w * size / 1000;
  }
  function fit(s, size, bold, maxW) { // shortens with an ellipsis so the text fits maxW
    s = String(s == null ? '' : s);
    if (width(s, size, bold) <= maxW) return s;
    var ell = '\u2026';
    while (s.length > 0 && width(s + ell, size, bold) > maxW) s = s.slice(0, -1);
    return s + ell;
  }
  function esc(a) { // escape a WinAnsi string for a PDF literal
    var o = '';
    for (var i = 0; i < a.length; i++) { var ch = a[i]; if (ch === '(' || ch === ')' || ch === '\\') o += '\\'; o += ch; }
    return o;
  }
  function n2(v) { return (Math.round(v * 100) / 100).toString(); }
  function rgb(hex) { // "#rrggbb" -> "r g b" (0..1)
    hex = hex || '#000000';
    var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
    return n2(r) + ' ' + n2(g) + ' ' + n2(b);
  }

  function Doc(opts) {
    opts = opts || {};
    this.landscape = !!opts.landscape;
    this.W = this.landscape ? A4.h : A4.w; this.H = this.landscape ? A4.w : A4.h;
    this.title = opts.title || 'MYCASH'; this.producer = opts.producer || 'MYCASH';
    this.pages = []; this.page = null;
  }
  Doc.prototype.addPage = function () { this.page = []; this.pages.push(this.page); return this.pages.length; };
  Doc.prototype.op = function (s) { if (!this.page) this.addPage(); this.page.push(s); };
  Doc.prototype.text = function (x, y, s, o) { // y = baseline from the top
    o = o || {};
    var size = o.size || 10, bold = !!o.bold, a = toAnsi(s);
    if (o.maxW) a = toAnsi(fit(s, size, bold, o.maxW));
    var w = width(a, size, bold), px = x;
    if (o.align === 'right') px = x - w; else if (o.align === 'center') px = x - w / 2;
    this.op('BT ' + rgb(o.color || '#111111') + ' rg /' + (bold ? 'F2' : 'F1') + ' ' + n2(size) + ' Tf ' + n2(px) + ' ' + n2(this.H - y) + ' Td (' + esc(a) + ') Tj ET');
    return w;
  };
  Doc.prototype.line = function (x1, y1, x2, y2, o) {
    o = o || {};
    this.op(rgb(o.color || '#000000') + ' RG ' + n2(o.w || 0.5) + ' w ' + n2(x1) + ' ' + n2(this.H - y1) + ' m ' + n2(x2) + ' ' + n2(this.H - y2) + ' l S');
  };
  Doc.prototype.rect = function (x, y, w, h, o) {
    o = o || {};
    var r = o.r || 0, path;
    if (r > 0) {
      var k = 0.5523 * r, X = x, Y = this.H - y - h; // bottom-left in PDF space
      path = n2(X + r) + ' ' + n2(Y) + ' m ' + n2(X + w - r) + ' ' + n2(Y) + ' l ' +
        n2(X + w - r + k) + ' ' + n2(Y) + ' ' + n2(X + w) + ' ' + n2(Y + r - k) + ' ' + n2(X + w) + ' ' + n2(Y + r) + ' c ' +
        n2(X + w) + ' ' + n2(Y + h - r) + ' l ' +
        n2(X + w) + ' ' + n2(Y + h - r + k) + ' ' + n2(X + w - r + k) + ' ' + n2(Y + h) + ' ' + n2(X + w - r) + ' ' + n2(Y + h) + ' c ' +
        n2(X + r) + ' ' + n2(Y + h) + ' l ' +
        n2(X + r - k) + ' ' + n2(Y + h) + ' ' + n2(X) + ' ' + n2(Y + h - r + k) + ' ' + n2(X) + ' ' + n2(Y + h - r) + ' c ' +
        n2(X) + ' ' + n2(Y + r) + ' l ' +
        n2(X) + ' ' + n2(Y + r - k) + ' ' + n2(X + r - k) + ' ' + n2(Y) + ' ' + n2(X + r) + ' ' + n2(Y) + ' c h';
    } else path = n2(x) + ' ' + n2(this.H - y - h) + ' ' + n2(w) + ' ' + n2(h) + ' re';
    var paint = o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S';
    this.op((o.fill ? rgb(o.fill) + ' rg ' : '') + (o.stroke ? rgb(o.stroke) + ' RG ' + n2(o.w || 0.5) + ' w ' : '') + path + ' ' + paint);
  };
  Doc.prototype.circle = function (cx, cy, r, o) { this.rect(cx - r, cy - r, 2 * r, 2 * r, { r: r, fill: (o && o.fill) || '#000000' }); };
  /** Serialises the document. Returns a binary string (char codes 0..255). */
  Doc.prototype.output = function (now) {
    if (!this.pages.length) this.addPage();
    var objs = [], np = this.pages.length;
    // 1 catalog, 2 pages, 3 F1, 4 F2, 5 info, then (page, content) pairs
    var kids = [];
    for (var i = 0; i < np; i++) kids.push((6 + 2 * i) + ' 0 R');
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + np + ' >>';
    objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    var d = now || new Date(), p2 = function (v) { return (v < 10 ? '0' : '') + v; };
    var stamp = 'D:' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds());
    objs[5] = '<< /Title (' + esc(toAnsi(this.title)) + ') /Producer (' + esc(toAnsi(this.producer)) + ') /Creator (MYCASH) /CreationDate (' + stamp + ') >>';
    for (var j = 0; j < np; j++) {
      var content = this.pages[j].join('\n');
      objs[6 + 2 * j] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + n2(this.W) + ' ' + n2(this.H) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (7 + 2 * j) + ' 0 R >>';
      objs[7 + 2 * j] = '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream';
    }
    var out = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n', offs = [];
    for (var k = 1; k < objs.length; k++) { offs[k] = out.length; out += k + ' 0 obj\n' + objs[k] + '\nendobj\n'; }
    var xref = out.length;
    out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
    for (var q = 1; q < objs.length; q++) { var o = String(offs[q]); while (o.length < 10) o = '0' + o; out += o + ' 00000 n \n'; }
    out += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    return out;
  };
  Doc.prototype.base64 = function (now) {
    var bin = this.output(now);
    if (typeof btoa === 'function') return btoa(bin);
    return Buffer.from(bin, 'latin1').toString('base64');
  };

  // ---------- report layout: header with the MYCASH mark, titled blocks, tables with page breaks, footer ----------
  var COL = { text: '#111111', muted: '#6b6f76', line: '#d9dbe0', head: '#f1f2f5', accent: '#5865F2', good: '#1a7f37', bad: '#c62828', mark: '#121214', dot: '#8be5f3' };

  /** spec: {landscape, title, subtitle, exported ("Exported 28.11.2026, 05:12"), brand ("MYCASH v0.0.3"),
   *        pageLabel(i, n), blocks: [{title, cols: [{h, w (relative), align}], rows: [[cell...]], foot: [cell...], empty}]}
   *  cell: string or {t, bold, color}. Returns the Doc. */
  function report(spec) {
    var d = new Doc({ landscape: spec.landscape, title: spec.title, producer: spec.brand || 'MYCASH' });
    var M = 40, W = d.W, H = d.H, CW = W - 2 * M, bottom = H - 46, y = 0;
    function header(first) {
      d.addPage();
      d.rect(M, 28, 26, 26, { r: 6, fill: COL.mark });
      d.text(M + 13, 45.5, 'C$', { size: 10.5, bold: true, color: '#F2F3F5', align: 'center' });
      d.circle(M + 21, 33, 2.6, { fill: COL.dot });
      d.text(M + 34, 39, 'MYCASH', { size: 12, bold: true });
      d.text(M + 34, 50, 'MYSUITE', { size: 7, color: COL.muted });
      d.text(W - M, 39, spec.exported || '', { size: 8.5, color: COL.muted, align: 'right' });
      d.text(W - M, 50, spec.markLabel || '', { size: 7, color: COL.muted, align: 'right' });
      d.line(M, 62, W - M, 62, { color: COL.accent, w: 1 });
      y = 62;
      if (first) {
        y += 30; d.text(M, y, spec.title || '', { size: 18, bold: true, maxW: CW });
        if (spec.subtitle) { y += 16; d.text(M, y, spec.subtitle, { size: 9.5, color: COL.muted, maxW: CW }); }
        y += 10;
      } else y += 14;
    }
    function cellText(c) { return c && typeof c === 'object' ? c.t : c; }
    function need(h) { if (y + h > bottom) { header(false); return true; } return false; }
    header(true);
    (spec.blocks || []).forEach(function (b) {
      var cols = b.cols, tot = 0; cols.forEach(function (c) { tot += c.w || 1; });
      var xs = [], x = M; cols.forEach(function (c) { var w = CW * (c.w || 1) / tot; xs.push({ x: x, w: w, align: c.align || 'left' }); x += w; });
      var RH = 17, HH = 18;
      function thead() {
        d.rect(M, y, CW, HH, { fill: COL.head });
        cols.forEach(function (c, i) {
          var X = xs[i], tx = X.align === 'right' ? X.x + X.w - 5 : X.x + 5;
          d.text(tx, y + 12, c.h, { size: 8, bold: true, color: '#33363b', align: X.align === 'right' ? 'right' : 'left', maxW: X.w - 10 });
        });
        y += HH;
      }
      function row(cells, o) {
        o = o || {};
        if (need(RH + (o.total ? 2 : 0))) thead();
        if (o.total) d.line(M, y, M + CW, y, { color: '#888c93', w: 0.8 });
        cells.forEach(function (c, i) {
          var X = xs[i]; if (!X) return;
          var t = cellText(c), cb = c && typeof c === 'object', tx = X.align === 'right' ? X.x + X.w - 5 : X.x + 5;
          d.text(tx, y + 11.8, t == null ? '' : t, { size: 9, bold: o.total || (cb && c.bold), color: (cb && c.color) || COL.text, align: X.align === 'right' ? 'right' : 'left', maxW: X.w - 10 });
        });
        y += RH;
        if (!o.total) d.line(M, y, M + CW, y, { color: COL.line, w: 0.4 });
      }
      need(26 + HH + RH);
      y += 16;
      d.text(M, y, b.title || '', { size: 11.5, bold: true });
      if (b.note) d.text(W - M, y, b.note, { size: 8, color: COL.muted, align: 'right' });
      y += 7;
      thead();
      if (!b.rows.length) row([{ t: b.empty || '-', color: COL.muted }]);
      b.rows.forEach(function (r) { row(r); });
      if (b.foot) row(b.foot, { total: true });
      y += 6;
    });
    var n = d.pages.length;
    for (var i = 0; i < n; i++) {
      d.page = d.pages[i];
      d.line(M, H - 34, W - M, H - 34, { color: COL.line, w: 0.5 });
      d.text(M, H - 22, (spec.brand || 'MYCASH') + (spec.exported ? ' \u00b7 ' + spec.exported : ''), { size: 7.5, color: COL.muted });
      d.text(W - M, H - 22, spec.pageLabel ? spec.pageLabel(i + 1, n) : (i + 1) + ' / ' + n, { size: 7.5, color: COL.muted, align: 'right' });
    }
    return d;
  }

  var api = { Doc: Doc, report: report, width: width, fit: fit, toAnsi: toAnsi, A4: A4, COL: COL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MCPdf = api;
})(this);
