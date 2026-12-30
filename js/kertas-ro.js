/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Kertas Kerja Pengajuan Release Order / Purchase Order (Word .docx) dari Call Order.
 * Template: assets/docs/kertas-kerja-ro.docx (zip tanpa kompresi, isi {{kode}} sebagai tempat data).
 * Satu kontrak (OA) = satu kertas kerja; bila Call Order berisi beberapa kontrak, semuanya digabung
 * dalam satu file dengan pemisah halaman.
 */
(function (root) {
  'use strict';
  var TPL_URL = 'assets/docs/kertas-kerja-ro.docx';

  // ---------- zip (tanpa kompresi) ----------
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function readZip(buf) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), out = [], dec = new TextDecoder();
    // cari End Of Central Directory
    var e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Template rusak');
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true);
    for (var i = 0; i < n; i++) {
      var method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      var name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
      if (method !== 0) throw new Error('Template harus tanpa kompresi');
      var lnl = dv.getUint16(off + 26, true), lxl = dv.getUint16(off + 28, true), st = off + 30 + lnl + lxl;
      out.push({ name: name, data: u8.slice(st, st + size) });
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  function writeZip(files) {
    var enc = new TextEncoder(), parts = [], cen = [], off = 0;
    files.forEach(function (f) {
      var nm = enc.encode(f.name), d = f.data, crc = crc32(d);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), nm, d);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      cen.push(new Uint8Array(c.buffer), nm);
      off += 30 + nm.length + d.length;
    });
    var cs = cen.reduce(function (a, b) { return a + b.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  // ---------- isi template ----------
  function x(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function val(s) { return x(s).split('\n').join('</w:t><w:br/><w:t xml:space="preserve">'); }
  function put(xml, v) { return xml.replace(/\{\{([a-z0-9_]+)\}\}/g, function (m, k) { return k in v ? val(v[k]) : m; }); }
  function encl(xml, tok, open, close) {
    var i = xml.indexOf(tok); if (i < 0) return null;
    var s = xml.lastIndexOf(open, i), e = xml.indexOf(close, i) + close.length;
    return { s: s, e: e, t: xml.slice(s, e) };
  }
  function caption(t) { return '<w:p><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="60"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r></w:p>'; }
  var PAGE = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';

  function fillGroup(body, g) {
    // C. baris material (+ baris total bila lebih dari satu material)
    var row = encl(body, '{{c_no}}', '<w:tr ', '</w:tr>');
    if (row) {
      var rows = g.items.map(function (it) { return put(row.t, it.c); });
      if (g.items.length > 1) rows.push(put(row.t, g.cTotal));
      body = body.slice(0, row.s) + rows.join('') + body.slice(row.e);
    }
    // D. satu tabel analisis per material
    var tb = encl(body, '{{st_w202}}', '<w:tbl>', '</w:tbl>');
    if (tb) {
      var tabs = g.items.map(function (it, i) {
        return (g.items.length > 1 ? caption((i + 1) + '. ' + it.c.c_kimap + ' – ' + it.c.c_desc) : '') + put(tb.t, it.d);
      });
      body = body.slice(0, tb.s) + tabs.join('<w:p/>') + body.slice(tb.e);
    }
    return put(body, g.v);
  }

  // ---------- format angka ----------
  var nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }), nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }), nf2 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
  function q(n) { return n == null || n === '' || !isFinite(n) ? '-' : (Math.abs(n % 1) > 0 ? nf2 : nf0).format(n); }
  function money(n, cur) { if (n == null || n === '' || !isFinite(n)) return '-'; return (!cur || cur === 'IDR' ? 'Rp ' + nf0.format(Math.round(n)) : cur + ' ' + nf2.format(n)); }
  function avg(n, u) { return nf1.format(n || 0) + (u ? ' ' + u : '') + '/bln'; }
  function num(s) { if (typeof s === 'number') return s; s = String(s == null ? '' : s).trim(); if (!s) return null; var v = +s.replace(/\./g, '').replace(',', '.'); return isFinite(v) ? v : null; }
  var PL = ['W201', 'W202', 'W204'];
  function calc(it) {
    var o = {};
    o.nilai = it.qty > 0 && it.price != null ? it.qty * it.price : null;
    o.totS = PL.reduce(function (a, p) { return a + (it.aS[p] || 0); }, 0);
    o.totD = PL.reduce(function (a, p) { return a + (it.aD[p] || 0); }, 0);
    var a = Math.max(it.aS.W202 || 0, it.aD.W202 || 0);
    o.cov = a > 0 ? nf1.format(((it.avail || 0) + (it.poOut || 0) + (it.qty > 0 ? it.qty : 0)) / a) + ' bulan' : '-';
    return o;
  }
  function gTotal(g) { return g.items.reduce(function (a, it) { var n = calc(it).nilai; return a + (n || 0); }, 0); }
  function toTpl(g) {
    var f = g.f, u0 = g.items[0] ? g.items[0].cur : 'IDR', v = {
      tgl: f.tgl, unit: f.unit, lokasi: f.lokasi, vendor: f.vendor, oa: f.oa, jenis: f.jenis, latar: f.latar, note_basis: f.note, lainnya: f.lainnya || '__________',
      f_oa: f.f_oa, f_vendor: f.f_vendor, f_vs: f.f_vs, f_ve: f.f_ve, f_nilai: f.f_nilai, f_sisa: f.f_sisa, g_po: f.g_po, g_item: f.g_item, g_qty: f.g_qty, g_val: f.g_val };
    f.e.forEach(function (on, i) { v['e' + (i + 1)] = on ? '☒' : '☐'; v['e' + (i + 1) + 'v'] = on ? '1' : '0'; });
    return {
      v: v, cTotal: { c_no: '', c_kimap: '', c_desc: 'TOTAL', c_uom: '', c_qty: '', c_harga: '', c_nilai: money(gTotal(g), u0) },
      items: g.items.map(function (it, i) {
        var c = calc(it), u = it.uom;
        return {
          c: { c_no: String(i + 1), c_kimap: it.m, c_desc: it.desc, c_uom: u, c_qty: it.qty > 0 ? q(it.qty) : '-', c_harga: money(it.price, it.cur), c_nilai: money(c.nilai, it.cur) },
          d: { tgl_stok: it.tglStok, st_w201: q(it.st.W201) + ' ' + u, st_w202: q(it.st.W202) + ' ' + u, st_w204: q(it.st.W204) + ' ' + u,
            as_w201: avg(it.aS.W201, u), as_w202: avg(it.aS.W202, u), as_w204: avg(it.aS.W204, u), ad_w201: avg(it.aD.W201, u), ad_w202: avg(it.aD.W202, u), ad_w204: avg(it.aD.W204, u),
            tot_s: avg(c.totS, u), tot_d: avg(c.totD, u), lt: it.lt == null ? '-' : q(it.lt), lt_unit: it.ltUnit, dt: it.dt == null ? '-' : q(it.dt), dt_unit: it.dtUnit,
            cov: it.covTxt || c.cov, cov_ket: it.covKet }
        };
      })
    };
  }

  // opt.noSave: hanya kembalikan blob (tanpa download) · opt.draft: tiap halaman diberi tanda DRAFT
  async function build(groups, fileName, opt) {
    opt = opt || {};
    var buf = await (await fetch(TPL_URL, { cache: 'no-cache' })).arrayBuffer();
    var files = readZip(buf), dec = new TextDecoder(), enc = new TextEncoder();
    var doc = files.filter(function (f) { return f.name === 'word/document.xml'; })[0];
    var xml = dec.decode(doc.data);
    var b0 = xml.indexOf('<w:body>') + 8, b1 = xml.lastIndexOf('<w:sectPr');
    var body = xml.slice(b0, b1), sid = 900000000;
    var DR = opt.draft ? '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val="C00000"/><w:sz w:val="32"/></w:rPr><w:t>DRAFT — BELUM DISETUJUI</w:t></w:r></w:p>' : '';
    var out = groups.map(function (g) { return DR + fillGroup(body, toTpl(g)); }).join(PAGE)
      .replace(/<w:sdtPr>([\s\S]*?)<w:id w:val="\d+"\/>/g, function (m, pre) { return '<w:sdtPr>' + pre + '<w:id w:val="' + (sid++) + '"/>'; });
    doc.data = enc.encode(xml.slice(0, b0) + out + xml.slice(b1));
    // properti dokumen (File → Properties): pembuat & kode tanda
    var core = files.filter(function (f) { return f.name === 'docProps/core.xml'; })[0], SG = root.MWSign;
    if (core && SG) {
      var cx = dec.decode(core.data).replace(/<dc:creator>[^<]*<\/dc:creator>/, '<dc:creator>' + SG.author + '</dc:creator>')
        .replace(/<cp:lastModifiedBy>[^<]*<\/cp:lastModifiedBy>/, '<cp:lastModifiedBy>' + SG.author + '</cp:lastModifiedBy>');
      if (cx.indexOf('<cp:keywords>') < 0) cx = cx.replace('</cp:coreProperties>', '<cp:keywords>' + SG.code + '</cp:keywords></cp:coreProperties>');
      core.data = enc.encode(cx);
    }
    var blob = writeZip(files);
    if (opt.noSave) return blob;
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fileName; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return blob;
  }

  // ---------- tampilan pratinjau + edit (sebelum download) ----------
  var CSS = '.kk-wrap{display:flex;justify-content:center;padding:6px 0 30px}.kk-page{background:#fff;width:794px;max-width:100%;padding:48px 64px;box-shadow:0 4px 24px rgba(15,30,60,.12);border-radius:4px;font-family:Calibri,Carlito,"Segoe UI",Arial,sans-serif;font-size:13.5px;color:#111;line-height:1.35}' +
    '.kk-page h1{font-weight:400;color:#1f4e79;text-align:center;font-size:20px;margin:0 0 4px;letter-spacing:.2px}.kk-page h2{font-weight:400;color:#1f4e79;font-size:18px;margin:22px 0 8px}' +
    '.kk-t{width:100%;border-collapse:collapse;margin:4px 0}.kk-t th{background:#4472c4;color:#fff;font-weight:400;padding:4px 6px;border:1px solid #4472c4;text-align:center}.kk-t td{border:1px solid #8eaadb;padding:2px 6px;vertical-align:middle}.kk-t tr:nth-child(even) td{background:#dae3f3}' +
    '.kk-t.simple td{border:1px solid #333;background:transparent!important}.kk-t td.c{text-align:center}.kk-t td.r{text-align:right}.kk-t td.b{font-weight:700}' +
    '.kk-in{font:inherit;color:inherit;background:#fff8d6;border:0;border-bottom:1px dashed #c9a400;padding:1px 3px;width:100%;box-sizing:border-box;border-radius:2px}.kk-in:focus{outline:2px solid #4472c4;background:#fff}.kk-in.n{text-align:center}' +
    'textarea.kk-in{resize:vertical;min-height:22px;display:block;line-height:1.35}.kk-calc{color:#1d5bd8}.kk-cap{font-weight:700;margin:12px 0 4px}.kk-note{font-style:italic;font-size:11.5px}.kk-ck label{display:block;margin:5px 0;cursor:pointer}.kk-ck input{margin-right:6px}' +
    '.kk-legend{display:flex;gap:16px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--muted,#667)}.kk-legend i{display:inline-block;width:14px;height:10px;background:#fff8d6;border-bottom:1px dashed #c9a400;margin-right:4px;vertical-align:-1px}.kk-legend b.k{color:#1d5bd8;font-weight:600}';
  function css() { if (!document.getElementById('kkCss')) { var st = document.createElement('style'); st.id = 'kkCss'; st.textContent = CSS; document.head.appendChild(st); } }
  function inp(k, v, cls, ph) { return '<input class="kk-in' + (cls ? ' ' + cls : '') + '" data-k="' + k + '" value="' + x(v) + '"' + (ph ? ' placeholder="' + x(ph) + '"' : '') + '>'; }
  function ta(k, v, rows) { return '<textarea class="kk-in" rows="' + (rows || 2) + '" data-k="' + k + '">' + x(v) + '</textarea>'; }
  function ninp(k, v) { return inp(k, v == null ? '' : q(v), 'n'); }
  var E_LBL = ['Forecast kebutuhan operasi', 'Material Replenishment', 'Stock mencapai Reorder Point', 'Shutdown / Turn Around', 'Emergency Requirement', 'Permintaan User Department'];
  function pageHtml(g) {
    var f = g.f, n = g.items.length;
    var A = [['Tanggal Create KK Pengajuan', inp('f.tgl', f.tgl)], ['Unit Kerja', inp('f.unit', f.unit)], ['Lokasi Operasi', inp('f.lokasi', f.lokasi)], ['Vendor / Kontraktor', inp('f.vendor', f.vendor)], ['Nomor Kontrak Induk', inp('f.oa', f.oa)], ['Jenis Pengajuan', inp('f.jenis', f.jenis)]];
    var C = g.items.map(function (it, i) {
      return '<tr><td class="c b">' + (i + 1) + '</td><td>' + x(it.m) + '</td><td>' + ta('i.' + i + '.desc', it.desc, 2) + '</td><td style="width:54px">' + inp('i.' + i + '.uom', it.uom, 'n') + '</td><td style="width:70px">' + ninp('i.' + i + '.qty', it.qty) + '</td><td style="width:110px">' + ninp('i.' + i + '.price', it.price) + '</td><td class="r kk-calc" data-calc="nilai.' + i + '" style="width:120px"></td></tr>';
    }).join('') + (n > 1 ? '<tr><td></td><td></td><td class="b">TOTAL</td><td></td><td></td><td></td><td class="r b kk-calc" data-calc="total"></td></tr>' : '');
    var D = g.items.map(function (it, i) {
      var k = 'i.' + i + '.', rs = function (lbl, kk, p, first, span, no) {
        return '<tr>' + (first ? '<td class="c b" rowspan="' + span + '">' + no + '</td><td rowspan="' + span + '">' + lbl + '</td>' : '') + '<td style="width:120px">' + ninp(k + kk + '.' + p, it[kk][p]) + '</td><td class="c" style="width:90px">' + p + '</td></tr>';
      };
      return (n > 1 ? '<div class="kk-cap">' + (i + 1) + '. ' + x(it.m) + ' – ' + x(it.desc) + '</div>' : '') +
        '<table class="kk-t"><thead><tr><th style="width:30px">No</th><th>Parameter</th><th>Nilai</th><th>Keterangan</th></tr></thead><tbody>' +
        ['W202', 'W201', 'W204'].map(function (p, j) { return rs('Current Stock ' + inp(k + 'tglStok', it.tglStok, '', 'tanggal').replace('class="kk-in"', 'class="kk-in" style="width:120px;display:inline-block"') + ' <span class="small">(' + x(it.uom) + ')</span>', 'st', p, j === 0, 3, 1); }).join('') +
        PL.map(function (p, j) { return rs('Average Monthly Consumption – Basis Statis <span class="small">(' + x(it.uom) + '/bln)</span>', 'aS', p, j === 0, 3, 2); }).join('') +
        PL.map(function (p, j) { return rs('Average Monthly Consumption – Basis Dinamis <span class="small">(' + x(it.uom) + '/bln)</span>', 'aD', p, j === 0, 3, ''); }).join('') +
        '<tr><td class="c b">3</td><td>Total Average Monthly Consumption – Basis Statis</td><td class="c kk-calc" data-calc="totS.' + i + '"></td><td class="c">Zona 7</td></tr>' +
        '<tr><td class="c b">4</td><td>Total Average Monthly Consumption – Basis Dinamis</td><td class="c kk-calc" data-calc="totD.' + i + '"></td><td class="c">Zona 7</td></tr>' +
        '<tr><td class="c b">5</td><td>Lead Time Pengadaan <div class="small muted">penerbitan RO oleh MIM</div></td><td>' + ninp(k + 'lt', it.lt) + '</td><td>' + inp(k + 'ltUnit', it.ltUnit, 'n') + '</td></tr>' +
        '<tr><td class="c b">6</td><td>Delivery Time <div class="small muted">HK = hari kerja</div></td><td>' + ninp(k + 'dt', it.dt) + '</td><td>' + inp(k + 'dtUnit', it.dtUnit, 'n') + '</td></tr>' +
        '<tr><td class="c b">7</td><td>Coverage Setelah Pembelian <div class="small muted">otomatis: (stok tersedia W202 ' + q(it.avail) + (it.poOut ? ' + PO ' + q(it.poOut) : '') + ' + qty) ÷ rata-rata W202 tertinggi — isi untuk mengganti</div></td><td>' + inp(k + 'covTxt', it.covTxt || '', 'n kk-cov', '') .replace('data-k="' + k + 'covTxt"', 'data-k="' + k + 'covTxt" data-cov="' + i + '"') + '</td><td>' + inp(k + 'covKet', it.covKet, 'n') + '</td></tr>' +
        '</tbody></table>';
    }).join('');
    var row2 = function (l, k) { return '<tr><td class="b" style="width:170px">' + l + '</td><td>' + (/^g_/.test(k) ? ta('f.' + k, f[k], Math.max(1, String(f[k] || '').split('\n').length)) : inp('f.' + k, f[k])) + '</td></tr>'; };
    return '<div class="kk-page">' +
      '<h1>KERTAS KERJA PENGAJUAN</h1><h1>RELEASE ORDER / PURCHASE ORDER</h1>' +
      '<h2>A. INFORMASI UMUM</h2><table class="kk-t"><thead><tr><th style="width:36px">No</th><th style="width:40%">Uraian</th><th>Keterangan</th></tr></thead><tbody>' + A.map(function (r, i) { return '<tr><td class="c">' + (i + 1) + '</td><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<h2>B. LATAR BELAKANG</h2>' + ta('f.latar', f.latar, 3) +
      '<h2>C. DATA MATERIAL YANG DIUSULKAN</h2><table class="kk-t"><thead><tr><th style="width:30px">No</th><th style="width:110px">Material Code</th><th>Deskripsi Material</th><th>UOM</th><th>Qty</th><th>Harga Satuan</th><th>Nilai</th></tr></thead><tbody>' + C + '</tbody></table>' +
      '<h2>D. ANALISIS PERSEDIAAN</h2>' + D + '<div class="kk-note" style="margin-top:4px">' + ta('f.note', f.note, 2) + '</div>' +
      '<h2>E. DASAR PENGAJUAN</h2><div class="kk-ck">' + E_LBL.map(function (l, i) { return '<label><input type="checkbox" data-k="f.e.' + i + '"' + (f.e[i] ? ' checked' : '') + '>' + l + '</label>'; }).join('') +
      '<label style="display:flex;align-items:center;gap:6px"><input type="checkbox" data-k="f.e.6"' + (f.e[6] ? ' checked' : '') + '>Lainnya : <span style="flex:1;max-width:340px">' + inp('f.lainnya', f.lainnya) + '</span></label></div>' +
      '<h2>F. INFORMASI KONTRAK (OA)</h2><table class="kk-t simple"><tbody>' + row2('Nomor Kontrak', 'f_oa') + row2('Vendor / Kontraktor', 'f_vendor') + row2('Validity Start', 'f_vs') + row2('Validity End', 'f_ve') + row2('Nilai Kontrak', 'f_nilai') + row2('Sisa Nilai Kontrak', 'f_sisa') + '</tbody></table>' +
      '<h2>G. PO OUTSTANDING</h2><table class="kk-t simple"><tbody>' + row2('Nomor PO', 'g_po') + row2('Item', 'g_item') + row2('Order Qty/UoM', 'g_qty') + row2('Order Value (in Rp)', 'g_val') + '</tbody></table>' +
      '<div style="text-align:center;margin-top:18px">END</div></div>';
  }
  function setPath(o, path, v) { var p = path.split('.'); for (var i = 0; i < p.length - 1; i++) o = o[p[i]]; o[p[p.length - 1]] = v; }
  var NUMK = /^(qty|price|lt|dt|st\.|aS\.|aD\.)/;
  function refresh(el, g) {
    var u0 = g.items[0] ? g.items[0].cur : 'IDR';
    el.querySelectorAll('[data-calc]').forEach(function (c) {
      var k = c.getAttribute('data-calc').split('.'), it = g.items[+k[1]], r = it ? calc(it) : null;
      c.textContent = k[0] === 'total' ? money(gTotal(g), u0) : k[0] === 'nilai' ? money(r.nilai, it.cur) : k[0] === 'totS' ? avg(r.totS, it.uom) : k[0] === 'totD' ? avg(r.totD, it.uom) : '';
    });
    el.querySelectorAll('[data-cov]').forEach(function (c) { var it = g.items[+c.getAttribute('data-cov')]; c.placeholder = calc(it).cov; });
  }
  // container: elemen tempat editor; groups: model (diubah langsung); opts.active: indeks kontrak aktif
  function editor(el, groups, opts) {
    css(); opts = opts || {};
    var g = groups[opts.active || 0];
    el.innerHTML = '<div class="kk-wrap">' + pageHtml(g) + '</div>';
    refresh(el, g);
    var on = function (e) {
      var t = e.target, k = t.getAttribute && t.getAttribute('data-k'); if (!k) return;
      var v = t.type === 'checkbox' ? t.checked : t.value;
      if (k.indexOf('i.') === 0) { var rest = k.split('.').slice(2).join('.'); if (NUMK.test(rest)) v = num(v); setPath(g.items, k.slice(2), v); }
      else setPath(g, k, v);
      if (k === 'f.lainnya') { g.f.e[6] = !!String(v).trim(); var cb = el.querySelector('[data-k="f.e.6"]'); if (cb) cb.checked = g.f.e[6]; }
      refresh(el, g); if (opts.onChange) opts.onChange();
    };
    el.oninput = on; el.onchange = on;
    el.onfocusout = (function (e) { var t = e.target, k = t.getAttribute && t.getAttribute('data-k'); if (k && k.indexOf('i.') === 0 && NUMK.test(k.split('.').slice(2).join('.')) && t.value.trim()) { var v = num(t.value); if (v != null) t.value = q(v); } });
  }
  // ---------- tampilan baca-saja (riwayat) & PDF ----------
  function staticHtml(g) {
    var d = document.createElement('div'); d.innerHTML = pageHtml(g); refresh(d, g);
    d.querySelectorAll('input,textarea').forEach(function (e) {
      if (e.type === 'checkbox') { e.replaceWith(document.createTextNode(e.checked ? '☒ ' : '☐ ')); return; }
      var sp = document.createElement('span'); sp.className = 'kk-v' + (e.classList.contains('n') ? ' n' : '');
      sp.textContent = e.value || (e.hasAttribute('data-cov') ? e.placeholder : '') || '';
      if (e.tagName === 'TEXTAREA') sp.style.whiteSpace = 'pre-wrap';
      e.replaceWith(sp);
    });
    return d.innerHTML;
  }
  var CSS_RO = '.kk-v{display:inline-block;min-width:1em}.kk-v.n{display:block;text-align:center}.kk-page .small{font-size:11px}.kk-page .muted{color:#667}';
  function viewer(el, groups) {
    css(); if (!document.getElementById('kkCssRo')) { var st = document.createElement('style'); st.id = 'kkCssRo'; st.textContent = CSS_RO; document.head.appendChild(st); }
    el.innerHTML = groups.map(function (g) { return '<div class="kk-wrap">' + staticHtml(g) + '</div>'; }).join('');
  }
  // PDF: halaman dicetak lewat dialog Print browser (pilih "Save as PDF"), tanpa pop-up
  function pdf(groups, title) {
    var html = groups.map(function (g) { return staticHtml(g); }).join('<div style="page-break-after:always"></div>');
    var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    var d = f.contentWindow.document;
    d.open(); d.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + x(title || 'Kertas Kerja RO') + '</title><style>' + CSS + CSS_RO +
      '@page{size:A4;margin:14mm}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.kk-page{box-shadow:none;padding:0;width:auto}.kk-t tr{break-inside:avoid}</style></head><body>' + html + '</body></html>'); d.close();
    return new Promise(function (res) {
      setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(function () { f.remove(); res(); }, 1500); }, 300);
    });
  }
  // PDF file sungguhan (A4): halaman kertas kerja digambar ke kanvas lalu dipotong per halaman di batas baris tabel
  function loadJsPDF() {
    if (root.jspdf) return Promise.resolve(root.MWSign ? root.MWSign.pdf(root.jspdf.jsPDF) : root.jspdf.jsPDF);
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = 'vendor/jspdf.umd.min.js';
      s.onload = function () { resolve(root.MWSign ? root.MWSign.pdf(root.jspdf.jsPDF) : root.jspdf.jsPDF); }; s.onerror = function () { reject(new Error('Library PDF gagal dimuat')); };
      document.head.appendChild(s);
    });
  }
  function svgImg(node, w, h, cssText) {
    var xml = new XMLSerializer().serializeToString(node);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><foreignObject x="0" y="0" width="100%" height="100%">' +
      '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + w + 'px;background:#fff"><style>' + cssText.replace(/</g, '\\3c ') + '</style>' + xml + '</div></foreignObject></svg>';
    return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error('Gagal menggambar kertas kerja')); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  }
  async function pdfBlob(groups) {
    css();
    var JsPDF = await loadJsPDF(), W = 794, PH = Math.round(W * 297 / 210), M = 34, USE = PH - 2 * M, SC = 2;
    var CSSX = CSS + CSS_RO + '.kk-page{box-shadow:none;border-radius:0;width:' + W + 'px;max-width:none;box-sizing:border-box;padding:24px 56px 30px}';
    // diukur di shadow DOM (terpisah dari CSS website) supaya tata letak sama persis dengan yang digambar
    var outer = document.createElement('div'); outer.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + W + 'px;all:initial';
    outer.style.position = 'fixed'; outer.style.left = '-20000px'; outer.style.top = '0'; document.body.appendChild(outer);
    var sh = outer.attachShadow ? outer.attachShadow({ mode: 'open' }) : outer;
    var host = document.createElement('div'); host.style.cssText = 'width:' + W + 'px;background:#fff';
    var st = document.createElement('style'); st.textContent = CSSX; sh.appendChild(st); sh.appendChild(host);
    var doc = new JsPDF({ unit: 'pt', format: 'a4' }), pw = doc.internal.pageSize.getWidth(), k = pw / W, first = true;
    try {
      for (var gi = 0; gi < groups.length; gi++) {
        var wrap = document.createElement('div'); wrap.innerHTML = staticHtml(groups[gi]); host.appendChild(wrap);
        var page = wrap.firstElementChild, top0 = page.getBoundingClientRect().top, H = Math.ceil(page.getBoundingClientRect().height);
        var cuts = [];
        page.querySelectorAll('tr').forEach(function (e) { cuts.push(e.getBoundingClientRect().bottom - top0); });
        page.querySelectorAll('h2,.kk-cap,.kk-note,.kk-ck label').forEach(function (e) { cuts.push(e.getBoundingClientRect().top - top0); });
        cuts = cuts.map(Math.floor).sort(function (a, b) { return a - b; });
        var im = await svgImg(page, W, H, CSSX);
        var cv = document.createElement('canvas'); cv.width = W * SC; cv.height = H * SC;
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        var y = 0;
        while (y < H - 2) {
          var lim = y + USE, end = H;
          if (lim < H) { end = lim; for (var i = cuts.length - 1; i >= 0; i--) if (cuts[i] <= lim && cuts[i] > y + 150) { end = cuts[i]; break; } }
          var sl = document.createElement('canvas'); sl.width = W * SC; sl.height = Math.ceil((end - y) * SC);
          var sx = sl.getContext('2d'); sx.fillStyle = '#fff'; sx.fillRect(0, 0, sl.width, sl.height); sx.drawImage(cv, 0, y * SC, sl.width, sl.height, 0, 0, sl.width, sl.height);
          if (!first) doc.addPage(); first = false;
          doc.addImage(sl.toDataURL('image/jpeg', 0.92), 'JPEG', 0, M * k, pw, (end - y) * k);
          y = end;
        }
        wrap.remove();
      }
    } finally { outer.remove(); }
    return doc.output('blob');
  }
  function save(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  // unduh PDF; bila gagal dibuat (browser lama), jatuh ke dialog Print
  async function pdfFile(groups, name) {
    try { var b = await pdfBlob(groups); save(b, name + '.pdf'); return b; }
    catch (e) { console.warn('pdf', e); await pdf(groups, name); return null; }
  }
  root.KertasRO = { build: build, editor: editor, viewer: viewer, pdf: pdf, pdfBlob: pdfBlob, pdfFile: pdfFile, total: gTotal, money: money, _toTpl: toTpl };
})(this);
