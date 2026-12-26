/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Pembaca dokumen GOODS RECEIPT (cetakan SAP, PDF) → data penerimaan.
 * Dipakai di Penerimaan Material: upload GR → SP3, Pakta Integritas, LHPB, BASTB.
 * parseItems() murni (tanpa pdf.js) agar bisa diuji; read() memakai pdf.js di browser.
 */
(function (root) {
  'use strict';
  function n(s) { // "2.850.000" / "25,21" → angka
    if (s == null) return null;
    s = String(s).trim();
    if (/^-?[\d.]+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/\./g, '').replace(/,/g, '.');
    var v = parseFloat(s);
    return isFinite(v) ? v : null;
  }
  function iso(d) { var m = /(\d{2})\.(\d{2})\.(\d{4})/.exec(d || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }

  // pages: [[{x, y, s}]] — y naik ke atas (koordinat PDF)
  function parseItems(pages) {
    var out = { gr: '', recvDate: '', postDate: '', po: '', vendor: '', vendorAddr: [], vendorNo: '', receivedAt: '', tkdn: null, currency: 'IDR',
      oa: '', pr: '', notes: [], items: [], total: null, totalWords: '', signer: '' };
    var all = [];
    pages.forEach(function (items, pi) { items.forEach(function (t) { if (String(t.s).trim()) all.push({ p: pi, x: t.x, y: t.y, s: String(t.s).trim() }); }); });
    function below(p, label, dx, maxDy) { // teks tepat di bawah label (kolom sama)
      var l = all.filter(function (t) { return t.p === p && t.s.indexOf(label) === 0; })[0];
      if (!l) return null;
      var c = all.filter(function (t) { return t.p === p && Math.abs(t.x - l.x - (dx || 0)) < 6 && t.y < l.y && l.y - t.y <= (maxDy || 14); })
        .sort(function (a, b) { return b.y - a.y; });
      return c[0] || null;
    }
    // header (halaman 1)
    var gr = below(0, 'GR NUMBER'); if (gr) out.gr = gr.s;
    var rd = below(0, 'RECEIVING DATE'); if (rd) out.recvDate = iso(rd.s);
    var pd = below(0, 'POSTING DATE'); if (pd) out.postDate = iso(pd.s);
    var po = below(0, 'PO NUMBER'); if (po) out.po = po.s;
    var ra = below(0, 'RECEIVED AT'); if (ra) out.receivedAt = ra.s;
    var vn = below(0, 'YOUR VENDOR NUMBER', 0, 14); if (vn) out.vendorNo = vn.s;
    var fr = all.filter(function (t) { return t.p === 0 && t.s === 'FROM:'; })[0];
    if (fr) {
      var v = all.filter(function (t) { return t.p === 0 && Math.abs(t.x - fr.x) < 4 && t.y < fr.y && fr.y - t.y < 60; }).sort(function (a, b) { return b.y - a.y; });
      if (v[0]) out.vendor = v[0].s;
      out.vendorAddr = v.slice(1).map(function (t) { return t.s; }).filter(function (s) { return !/VENDOR NUMBER/i.test(s); });
    }
    all.forEach(function (t) {
      var m;
      if ((m = /TKDN\s*=\s*([\d.,]+)\s*%/i.exec(t.s))) out.tkdn = n(m[1]);
      if ((m = /^Currency\s+(\w+)/i.exec(t.s))) out.currency = m[1];
      if ((m = /\bOA\s*No\.?\s*(\d{8,})/i.exec(t.s)) && !out.oa) out.oa = m[1];
      if ((m = /PR\.?\s*No\.?\s*(\d{8,})/i.exec(t.s)) && !out.pr) out.pr = m[1];
      if ((m = /^Total net value.*?([\d.]+,?\d*)$/i.exec(t.s))) out.total = n(m[1]);
    });
    // nilai total bisa berupa teks terpisah di baris yang sama
    var tl = all.filter(function (t) { return /^Total net value/i.test(t.s); })[0];
    if (tl) {
      if (out.total == null) {
        var tv = all.filter(function (t) { return t.p === tl.p && Math.abs(t.y - tl.y) < 3 && t.x > tl.x && /^[\d.,]+$/.test(t.s); }).sort(function (a, b) { return b.x - a.x; })[0];
        if (tv) out.total = n(tv.s);
      }
      var tw = all.filter(function (t) { return t.p === tl.p && t.y < tl.y && tl.y - t.y < 14 && /RUPIAH|DOLLAR/i.test(t.s); })[0];
      if (tw) out.totalWords = tw.s;
      // catatan bernomor setelah total (1. PR …, 2. PENGADAAN …, 3. OA …)
      var nt = all.filter(function (t) { return (t.p > tl.p || (t.p === tl.p && t.y < tl.y - 10)); });
      var lines = [], cur = null;
      nt.forEach(function (t) {
        if (/^KETENTUAN|^ETIKA BISNIS|^GR NUMBER|^POSTING DATE|^PO NUMBER|^CURRENCY|^Page\s*:|^PT Pertamina EP$|^RDTX|^Jl\. Prof|^Kec\. Setiabudi|^\d{10}$|^\d{2}\.\d{2}\.\d{4}$/i.test(t.s)) { cur = null; return; }
        var m2 = /^(\d{1,2})\.\s+(.*)$/.exec(t.s);
        if (m2 && +m2[1] <= 5 && lines.length < 5 && !/^KETENTUAN/.test(m2[2])) { cur = { no: +m2[1], s: m2[2] }; lines.push(cur); }
        else if (cur && lines.length && cur === lines[lines.length - 1] && lines.length <= 5 && !/^\d+\./.test(t.s)) cur.s += ' ' + t.s;
      });
      out.notes = lines.filter(function (l, i) { return l.no === i + 1; }).map(function (l) { return l.s.replace(/\s+/g, ' ').trim(); });
    }
    // penandatangan GR (mis. "ASST.MAN WAREHOUSE" / "D HANDUNG G")
    var am = all.filter(function (t) { return /^ASST\.?\s*MAN/i.test(t.s); })[0];
    if (am) { var sg = all.filter(function (t) { return t.p === am.p && t.y < am.y && am.y - t.y < 14; })[0]; out.signer = am.s + (sg ? ' — ' + sg.s : ''); }

    // item: baris dengan nomor item + KIMAP 12 digit, kolom dicari dari judul tabel tiap halaman
    pages.forEach(function (items, pi) {
      var P = all.filter(function (t) { return t.p === pi; });
      function hx(lbl) { var h = P.filter(function (t) { return t.s === lbl; })[0]; return h ? h.x : null; }
      var X = { ord: hx('Ordered'), rec: hx('Received'), price: hx('Unit'), val: hx('Value'), del: hx('Delivery'), desc: hx('Description'), uom: hx('UoM') };
      if (X.rec == null || X.val == null) return;
      var hy = P.filter(function (t) { return t.s === 'Received'; })[0].y;
      var rows = P.filter(function (t) { return /^\d{9,18}$/.test(t.s) && t.x < (X.uom || 140) && t.x > 60 && t.y < hy - 12 && P.some(function (q) { return Math.abs(q.y - t.y) < 4 && q.x < t.x && /^\d{1,4}$/.test(q.s); }); }).sort(function (a, b) { return b.y - a.y; });
      rows.forEach(function (r, ri) {
        var nextY = ri + 1 < rows.length ? rows[ri + 1].y : -1;
        var tot = P.filter(function (t) { return /^Total net value/i.test(t.s); })[0];
        if (tot && tot.y > nextY) nextY = Math.max(nextY, tot.y);
        var same = function (t) { return Math.abs(t.y - r.y) < 4; };
        var no = P.filter(function (t) { return same(t) && t.x < r.x && /^\d{1,4}$/.test(t.s); })[0];
        var uom = P.filter(function (t) { return t.y <= r.y + 5 && t.y >= r.y - 2 && t.x > r.x + 30 && t.x < X.desc - 40 && /^[A-Z0-9]{1,6}$/i.test(t.s); })[0];
        function num(lo, hi) { var c = P.filter(function (t) { return same(t) && t.x >= lo && t.x < hi && /^[\d.,]+$/.test(t.s); }).sort(function (a, b) { return a.x - b.x; }); return c.length ? n(c[c.length - 1].s) : null; }
        var descMin = uom ? uom.x + 15 : X.uom + 15;
        var desc = P.filter(function (t) { return t.x >= descMin && t.x < X.ord - 15 && t.y <= r.y + 5 && t.y > nextY + 4 && !/^\d{1,4}$/.test(t.s); })
          .sort(function (a, b) { return b.y - a.y || a.x - b.x; }).map(function (t) { return t.s; }).join(' ').replace(/\s+/g, ' ').trim();
        var dd = P.filter(function (t) { return same(t) && t.x >= X.del - 15 && /\d{2}\.\d{2}\.\d{4}/.test(t.s); })[0];
        out.items.push({ no: no ? +no.s : out.items.length + 1, kimap: r.s, uom: uom ? uom.s : '', desc: desc,
          ordered: num(X.ord - 40, X.rec - 10), qty: num(X.rec - 10, X.price - 25), price: num(X.price - 25, X.val - 25), value: num(X.val - 25, X.del - 15), delivery: dd ? iso(dd.s) : '' });
      });
    });
    out.items.sort(function (a, b) { return a.no - b.no; });
    if (out.total == null) out.total = out.items.reduce(function (a, i) { return a + (i.value || 0); }, 0);
    return out;
  }

  async function read(file) {
    var pdfjs = root.pdfjsLib;
    if (!pdfjs) throw new Error('Pembaca PDF belum termuat, muat ulang halaman');
    var doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, pages = [];
    for (var p = 1; p <= doc.numPages; p++) {
      var tc = await (await doc.getPage(p)).getTextContent();
      pages.push(tc.items.map(function (it) { return { x: it.transform[4], y: it.transform[5], s: it.str }; }));
    }
    var g = parseItems(pages);
    if (!g.gr || !g.items.length) throw new Error('Bukan dokumen GOODS RECEIPT SAP yang dikenali (nomor GR / item tidak terbaca)');
    return g;
  }
  root.GR = { parseItems: parseItems, read: read };
})(this);
