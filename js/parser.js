/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Parser file Excel SAP (MB52 / ZMB52, ME3N, MB51).
 * Dipakai di Web Worker (worker.js) maupun di halaman utama (fallback).
 * Jenis file dideteksi otomatis dari nama kolom, jadi urutan/nama sheet bebas.
 */
(function (root) {
  'use strict';

  // Movement type yang dihitung sebagai pemakaian (Goods Issue + reversal-nya)
  var GI_MVT = { 201: 1, 202: 1, 221: 1, 222: 1, 261: 1, 262: 1, 291: 1, 292: 1, 949: 1, 950: 1, 963: 1, 964: 1 };

  var SPECS = {
    mb51: {
      req: ['movement type', 'posting date', 'quantity', 'material', 'plant'],
      cols: {
        plant: ['plant'], material: ['material'], desc: ['material description'],
        mvt: ['movement type'], qty: ['quantity'], uom: ['base unit of measure', 'unit of entry'],
        date: ['posting date'],
        // kolom detail untuk Analisa Material (opsional)
        sloc: ['storage location'], mvtText: ['movement type text'], amount: ['amount in lc', 'amount in local currency'],
        doc: ['material document'], res: ['reservation'], txt: ['document header text'], user: ['user name'],
        po: ['purchase order'], ref: ['reference']
      }
    },
    me3n: {
      req: ['purchasing document', 'material', 'net price'],
      cols: {
        po: ['purchasing document'], item: ['item'], vs: ['validity per. start', 'validity period start'],
        ve: ['validity period end', 'validity per. end'], material: ['material'], desc: ['short text'],
        uom: ['order unit'], price: ['net price'], tgtHdr: ['target val. (header)', 'target value (header)'],
        cur: ['currency'], rel: ['released value'], open: ['open value'], openQty: ['open target quantity'],
        tgtQty: ['target quantity'], pg: ['purchasing group'], docDate: ['document date'],
        vendor: ['vendor/supplying plant', 'vendor', 'supplier'], totalOpen: ['total open value'], plant: ['plant'],
        oqty: ['order quantity'], std: ['still to be delivered (qty)'], del: ['deletion indicator'], dtype: ['purchasing doc. type', 'purchasing document type']
      }
    },
    mb52: {
      req: ['plant', 'material', 'unrestricted'],
      cols: {
        plant: ['plant'], material: ['material'], desc: ['material description'], qty: ['unrestricted'],
        uom: ['base unit of measure'], sloc: ['storage location'], batch: ['batch'],
        value: ['value unrestricted'], cur: ['currency'], transit: ['stock in transit', 'transit and transfer'], blocked: ['blocked'],
        df: ['df stor. loc. level', 'df at storage location level', 'deletion flag', 'df stor.loc.level']
      }
    }
  };
  var ORDER = ['mb51', 'me3n', 'mb52'];

  function normHead(h) {
    return String(h == null ? '' : h).toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function classifyRow(row) {
    if (!row || !row.length) return null;
    var heads = row.map(normHead);
    for (var i = 0; i < ORDER.length; i++) {
      var spec = SPECS[ORDER[i]];
      var ok = spec.req.every(function (r) { return heads.indexOf(r) >= 0; });
      if (!ok) continue;
      var map = {};
      Object.keys(spec.cols).forEach(function (k) {
        var names = spec.cols[k];
        for (var j = 0; j < names.length; j++) {
          var idx = heads.indexOf(names[j]);
          if (idx >= 0) { map[k] = idx; break; }
        }
      });
      return { type: ORDER[i], map: map };
    }
    return null;
  }

  function str(v) {
    if (v == null) return '';
    return String(v).trim();
  }

  function num(v) {
    if (v == null || v === '') return 0;
    if (typeof v === 'number') return v;
    var s = String(v).trim().replace(/\s/g, '');
    var neg = false;
    if (/-$/.test(s)) { neg = true; s = s.slice(0, -1); } // format SAP "15-"
    if (/^-?[\d.]+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
    var n = parseFloat(s);
    if (isNaN(n)) return 0;
    return neg ? -n : n;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Hasil: 'YYYY-MM-DD' atau null
  function xlDate(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') {
      var d = new Date(Math.round((v - 25569) * 86400000));
      return d.toISOString().slice(0, 10);
    }
    if (v instanceof Date) return v.getFullYear() + '-' + pad(v.getMonth() + 1) + '-' + pad(v.getDate());
    var s = String(v).trim(), m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
    if ((m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/))) return m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]);
    if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return m[3] + '-' + pad(+m[1]) + '-' + pad(+m[2]);
    return null;
  }

  // Tebak tanggal data dari nama file, contoh "10.14_ZMB52" -> 14 Okt, "ME3N_100_10122026" -> 12 Okt 2026
  function guessDate(name, fallback) {
    var today = new Date();
    var y = today.getFullYear();
    var todayStr = today.toISOString().slice(0, 10);
    function valid(yy, mm, dd) {
      if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
      var s = yy + '-' + pad(mm) + '-' + pad(dd);
      return s <= todayStr ? s : null;
    }
    var base = String(name || '').replace(/\.[a-z]+$/i, '');
    var m = base.match(/(?:^|[^\d])(\d{2})(\d{2})(\d{4})(?!\d)/);
    if (m) {
      var a = [valid(+m[3], +m[1], +m[2]), valid(+m[3], +m[2], +m[1])].filter(Boolean).sort().pop();
      if (a) return a;
    }
    // 6 digit MMDDYY / DDMMYY, mis. "Aggregated_ME3N_100_110826" -> 8 Nov 2026
    m = base.match(/(?:^|[^\d])(\d{2})(\d{2})(\d{2})(?!\d)/);
    if (m) {
      var c6 = [valid(2000 + +m[3], +m[1], +m[2]), valid(2000 + +m[3], +m[2], +m[1])].filter(Boolean).sort().pop();
      if (c6) return c6;
    }
    // "1.12" / "30.11" / "11,02": bisa tanggal.bulan atau bulan.tanggal -> ambil tanggal valid yang paling baru (<= hari ini)
    m = base.match(/(?:^|[^\d])(\d{1,2})[.,\-](\d{1,2})(?![\d.])/);
    if (m) {
      var cands = [valid(y, +m[2], +m[1]), valid(y, +m[1], +m[2]), valid(y - 1, +m[2], +m[1]), valid(y - 1, +m[1], +m[2])]
        .filter(Boolean).sort();
      if (cands.length) return cands[cands.length - 1];
    }
    return fallback || todayStr;
  }

  function vendorSplit(v) {
    var s = str(v);
    var m = s.match(/^(\S+)\s{2,}(.*)$/) || s.match(/^(\d+)\s+(.*)$/);
    return m ? { code: m[1], name: m[2].trim() } : { code: '', name: s };
  }

  function sheetRows(XLSX, ws) {
    return XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null, blankrows: false });
  }

  function extractMB52(rows, hr, c) {
    var out = [], plants = {}, deleted = 0;
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r) continue;
      var plant = str(r[c.plant]), mat = str(r[c.material]);
      if (!plant || !mat) continue;
      // DF stor. loc. level = X -> material sudah ditandai hapus di SAP, tidak dipakai
      if (c.df != null && str(r[c.df])) { deleted++; continue; }
      plants[plant] = 1;
      out.push([
        plant, mat, str(r[c.desc]), str(r[c.sloc]), str(r[c.batch]),
        num(r[c.qty]), str(r[c.uom]),
        c.value != null ? num(r[c.value]) : null,
        c.cur != null ? str(r[c.cur]) : '',
        c.transit != null ? num(r[c.transit]) : 0
      ]);
    }
    return { type: 'mb52', plants: Object.keys(plants).sort(), rows: out, hasValue: c.value != null, deleted: deleted };
  }

  function extractME3N(rows, hr, c) {
    var notes = [];
    var hdr = (rows[hr] || []).map(function (h) { return String(h == null ? '' : h).toLowerCase().replace(/\s+/g, ' ').trim(); });
    var oaCol = hdr.indexOf('outline agreement');
    // File daftar PO / Release Order (43xxxxxxxx) dengan kolom "Outline Agreement": nomor kontrak diambil dari kolom itu
    var fromPO = oaCol >= 0 && c.ve == null;
    if (c.vs == null || c.ve == null) {
      notes.push('⚠ Kolom masa berlaku (Validity Per. Start / Validity Period End) tidak ada — semua kontrak dianggap masih berlaku. Masa berlaku dilengkapi dari List Kontrak Zona 7 / ZEN Tools bila sudah diupload.');
    }
    if (fromPO) notes.push('File berisi daftar PO/Release Order — kontrak dibaca dari kolom "Outline Agreement", harga dari PO terbaru per material.');
    var out = [], byKey = {};
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r) continue;
      var po = str(fromPO ? r[oaCol] : r[c.po]), mat = str(r[c.material]);
      if (!po || !mat) continue;
      var v = vendorSplit(r[c.vendor]);
      var row = {
        po: po, item: fromPO ? '' : str(r[c.item]), vs: xlDate(r[c.vs]), ve: xlDate(r[c.ve]),
        m: mat, d: str(r[c.desc]), u: str(r[c.uom]), price: num(r[c.price]),
        cur: str(r[c.cur]) || 'IDR', tgtHdr: num(r[c.tgtHdr]), rel: num(r[c.rel]), open: num(r[c.open]),
        openQty: num(r[c.openQty]), tgtQty: num(r[c.tgtQty]), pg: str(r[c.pg]), docDate: xlDate(r[c.docDate]),
        vendor: v.name, vendorCode: v.code, totalOpen: num(r[c.totalOpen])
      };
      if (fromPO) {
        row.refPO = str(r[c.po]);
        var k = po + '|' + mat, prev = byKey[k];
        if (prev) { if ((row.docDate || '') >= (prev.docDate || '')) out[out.indexOf(prev)] = byKey[k] = row; continue; }
        byKey[k] = row;
      }
      out.push(row);
    }
    // Daftar PO (untuk PO outstanding & riwayat PO di Re-Order Point): baris PO 43/45xxxxxxxx, tanpa deletion indicator & PO STO
    var pos = [];
    if (c.std != null) {
      for (var k = hr + 1; k < rows.length; k++) {
        var q = rows[k];
        if (!q) continue;
        var pn = str(q[c.po]), mm = str(q[c.material]);
        if (!pn || !mm || !/^4[35]/.test(pn)) continue;
        if (c.del != null && str(q[c.del])) continue;
        var dt = c.dtype != null ? str(q[c.dtype]).toUpperCase() : '';
        if (/UB|STO/.test(dt)) continue;
        var vv = vendorSplit(q[c.vendor]);
        pos.push({ po: pn, item: str(q[c.item]), m: mm, d: str(q[c.desc]), u: str(q[c.uom]), date: xlDate(q[c.docDate]),
          qty: c.oqty != null ? num(q[c.oqty]) : null, open: num(q[c.std]), price: num(q[c.price]), vendor: vv.name,
          oa: oaCol >= 0 ? str(q[oaCol]) : '', plant: c.plant != null ? str(q[c.plant]) : '', pg: str(q[c.pg]) });
      }
    }
    return { type: 'me3n', rows: out, notes: notes, pos: pos };
  }

  function extractMB51(rows, hr, c) {
    var agg = {}, plants = {}, min = null, max = null, used = 0;
    // Detail semua transaksi (semua movement type) per material: [tgl, plant, sloc, mvt, qty, nilai, mat.doc, reservasi, header text, user, PO, reference]
    var det = {}, mt = {}, dPlants = {}, dmin = null, dmax = null, nDet = 0;
    var s2 = function (v) { return v == null ? '' : str(v); };
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i];
      if (!r) continue;
      var mvt = parseInt(r[c.mvt], 10);
      var plant = str(r[c.plant]), mat = str(r[c.material]);
      var date = xlDate(r[c.date]);
      if (!plant || !mat || !date || !mvt) continue;
      (det[mat] || (det[mat] = [])).push([date, plant, c.sloc != null ? s2(r[c.sloc]) : '', mvt, num(r[c.qty]), c.amount != null ? num(r[c.amount]) : 0,
        c.doc != null ? s2(r[c.doc]) : '', c.res != null ? s2(r[c.res]) : '', c.txt != null ? s2(r[c.txt]) : '', c.user != null ? s2(r[c.user]) : '',
        c.po != null ? s2(r[c.po]) : '', c.ref != null ? s2(r[c.ref]) : '']);
      if (c.mvtText != null && !mt[mvt] && r[c.mvtText]) mt[mvt] = s2(r[c.mvtText]);
      dPlants[plant] = 1; nDet++;
      if (!dmin || date < dmin) dmin = date;
      if (!dmax || date > dmax) dmax = date;
      if (!GI_MVT[mvt]) continue;
      if (!min || date < min) min = date;
      if (!max || date > max) max = date;
      plants[plant] = 1;
      var a = agg[mat] || (agg[mat] = { d: str(r[c.desc]), u: str(r[c.uom]), p: {} });
      var p = a.p[plant] || (a.p[plant] = {});
      // Quantity GI bernilai negatif; pemakaian = -Quantity (disimpan per tanggal)
      p[date] = (p[date] || 0) - num(r[c.qty]);
      used++;
    }
    return { type: 'mb51', agg: agg, plants: Object.keys(plants).sort(), min: min, max: max, rows: used,
      det: { m: det, mt: mt, plants: Object.keys(dPlants).sort(), min: dmin, max: dmax, rows: nDet } };
  }

  // ---------- Monitoring Kontrak Zona 7 (file Excel dari PIC Zona 7) ----------
  // Sheet rekap: kolom NO OA, JUDUL PEKERJAAN, VENDOR, NILAI KONTRAK, REALISASI, SISA NILAI, JANGKA WAKTU MULAI/AKHIR, AMANDEMEN ...
  // Sheet per nomor OA (nama sheet = nomor OA): daftar Kimap, Short Text, UOM, Nett Price + blok "DATA REALISASI KONTRAK".
  function isZ7Row(row) {
    var h = (row || []).map(normHead);
    return h.indexOf('no oa') >= 0 && h.some(function (x) { return /nilai kontrak/.test(x); });
  }
  function isOA(v) { return /^\d{10}$/.test(str(v)); }
  function dmy(s) { var m = String(s).match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/); return m ? m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]) : null; }
  function anyDate(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v > 20000 && v < 80000 ? xlDate(v) : null;
    if (v instanceof Date) return xlDate(v);
    return dmy(v) || (/^\d{4}-\d{2}-\d{2}/.test(String(v)) ? String(v).slice(0, 10) : null);
  }
  function z7Labels(rows, hr) {
    var isData = function (r) { return !r || r.some(function (v) { return isOA(v); }); };
    var hdrRows = [];
    if (hr > 0 && !isData(rows[hr - 1])) hdrRows.push(rows[hr - 1]);
    hdrRows.push(rows[hr]);
    var sub = rows[hr + 1] && !isData(rows[hr + 1]) ? rows[hr + 1] : null;
    if (sub) hdrRows.push(sub);
    var n = 0; hdrRows.forEach(function (r) { n = Math.max(n, r.length); });
    var labels = [];
    for (var j = 0; j < n; j++) labels.push([]);
    hdrRows.forEach(function (r, ri) {
      var below = hdrRows[ri + 1], carry = '';
      for (var j = 0; j < n; j++) {
        var v = normHead(r[j]);
        if (v) carry = v;
        else if (below && normHead(below[j])) v = carry; // sel gabungan (merge) di atas sub-judul
        else carry = '';
        if (v && /^[a-z]/.test(v)) labels[j].push(v);
      }
    });
    return { labels: labels.map(function (l) { return l.join(' '); }), last: hr + (sub ? 1 : 0) };
  }
  function extractZ7(XLSX, wb) {
    var byPo = {}, items = [], upd = null, sheets = [];
    function pick(labels, test) { for (var j = 0; j < labels.length; j++) if (test(labels[j])) return j; return -1; }
    wb.SheetNames.forEach(function (sn) {
      var rows = sheetRows(XLSX, wb.Sheets[sn]);
      if (isOA(sn)) { // sheet per OA: item kontrak + info kontrak
        var po = str(sn), hi = -1, c = {};
        for (var r = 0; r < Math.min(rows.length, 15); r++) {
          var h = (rows[r] || []).map(normHead);
          if (h.indexOf('kimap') >= 0) { hi = r; c = { no: h.indexOf('no'), m: h.indexOf('kimap'), d: h.indexOf('short text'), u: h.indexOf('uom'), p: h.indexOf('nett price') }; break; }
        }
        if (hi < 0) return;
        var info = { po: po };
        for (var i = hi + 1; i < rows.length; i++) {
          var row = rows[i] || [], m = str(row[c.m]);
          if (/^[A-Z]\d{5,}/i.test(m)) items.push({ po: po, item: str(row[c.no]), m: m.toUpperCase(), d: c.d >= 0 ? str(row[c.d]) : '', u: c.u >= 0 ? str(row[c.u]) : '', price: c.p >= 0 ? num(row[c.p]) : 0 });
          var line = row.map(function (v) { return v == null ? '' : String(v); }).join(' ');
          var li = -1; row.forEach(function (v, j) { if (li < 0 && /nilai kontrak/i.test(String(v == null ? '' : v))) li = j; });
          if (li >= 0) { var nv = row.slice(li + 1).filter(function (v) { return typeof v === 'number' && v > 1000; })[0]; if (nv) info.nilai = nv; }
          var ai = -1; row.forEach(function (v, j) { if (ai < 0 && /^amandemen/i.test(String(v == null ? '' : v).trim())) ai = j; });
          if (ai >= 0) { var at = row.slice(ai + 1).filter(function (v) { return v != null && String(v).trim(); }).map(String).join(' ').replace(/^[:\s]+/, '').replace(/\s+/g, ' ').trim(); if (at && at !== '-') info.amd = at; }
          else if (info.amd && row.slice(c.p + 1).some(function (v) { return /^\s*:\s*I/.test(String(v == null ? '' : v)); })) info.amd += '; ' + row.slice(c.p + 1).filter(function (v) { return v != null && String(v).trim(); }).map(String).join(' ').replace(/^[:\s]+/, '').replace(/\s+/g, ' ').trim();
          var mm = line.match(/(\d{1,2}\.\d{1,2}\.\d{4})\s*s\/d\s*(\d{1,2}\.\d{1,2}\.\d{4})/i);
          if (mm && /pelaksanaan|perjanjian/i.test(line)) { info.vs = info.vs || dmy(mm[1]); var e = dmy(mm[2]); if (!info.ve || e > info.ve) info.ve = e; }
        }
        if (!byPo[po]) byPo[po] = { po: po, fromSheet: true };
        ['nilai', 'vs', 've', 'amd'].forEach(function (k) { if (info[k] != null && byPo[po][k] == null) byPo[po][k] = info[k]; });
        return;
      }
      var hr = -1;
      for (var r2 = 0; r2 < Math.min(rows.length, 12); r2++) if (isZ7Row(rows[r2])) { hr = r2; break; }
      if (hr < 0) return;
      sheets.push(sn);
      for (var r3 = 0; r3 <= hr + 1 && r3 < rows.length; r3++) (rows[r3] || []).forEach(function (v) { var d = v instanceof Date || typeof v === 'number' ? anyDate(v) : null; if (d && d > '2020' && (!upd || d > upd)) upd = d; });
      var L = z7Labels(rows, hr), lb = L.labels;
      var col = {
        po: pick(lb, function (x) { return /(^| )no oa$/.test(x); }),
        title: pick(lb, function (x) { return /judul/.test(x); }),
        vendor: pick(lb, function (x) { return /(^| )vendor$/.test(x); }),
        dt: pick(lb, function (x) { return /delivery/.test(x); }),
        tkdn: pick(lb, function (x) { return /tkdn/.test(x); }),
        nilai: pick(lb, function (x) { return /nilai kontrak/.test(x) && !/realisasi|sisa|amandemen/.test(x); }),
        real: pick(lb, function (x) { return /realisasi/.test(x); }),
        sisa: pick(lb, function (x) { return /sisa nilai/.test(x) && !/%/.test(x); }),
        vs: pick(lb, function (x) { return /mulai/.test(x) && !/amandemen/.test(x); }),
        ve: pick(lb, function (x) { return /akhir/.test(x) && !/amandemen/.test(x); }),
        status: pick(lb, function (x) { return /(^| )status$/.test(x); }),
        asal: pick(lb, function (x) { return /asal/.test(x); }),
        ket: pick(lb, function (x) { return /keterangan/.test(x); })
      };
      var amW = [], amN = [];
      lb.forEach(function (x, j) { if (/amandemen/.test(x)) { if (/nilai/.test(x)) amN.push(j); else amW.push(j); } });
      if (col.po < 0) return;
      for (var i2 = L.last + 1; i2 < rows.length; i2++) {
        var w = rows[i2] || [], po2 = str(w[col.po]);
        if (!isOA(po2)) continue;
        var get = function (k) { return col[k] >= 0 ? w[col[k]] : null; };
        var veAwal = anyDate(get('ve')), ve = veAwal;
        amW.forEach(function (j) { var d = anyDate(w[j]); if (d && (!ve || d > ve)) ve = d; });
        var amNilai = 0; amN.forEach(function (j) { if (typeof w[j] === 'number') amNilai += w[j]; });
        var rec = {
          po: po2, title: str(get('title')).replace(/\s+/g, ' '), vendor: str(get('vendor')), dt: num(get('dt')) || null,
          tkdn: get('tkdn') == null || get('tkdn') === '' ? null : num(get('tkdn')),
          nilai: num(get('nilai')) + amNilai, real: num(get('real')), sisa: get('sisa') == null || get('sisa') === '' ? null : num(get('sisa')),
          vs: anyDate(get('vs')), ve: ve, veAwal: veAwal, status: str(get('status')).toUpperCase(), asal: str(get('asal')), ket: str(get('ket')), sheet: sn
        };
        if (rec.tkdn != null && rec.tkdn > 1) rec.tkdn = rec.tkdn / 100; // TKDN ditulis 19.25 atau 0.1925
        // sheet yang lebih belakang (mis. "... (Update)") menimpa data OA yang sama
        var old = byPo[po2] || {};
        Object.keys(rec).forEach(function (k) { if (rec[k] === '' || rec[k] == null) delete rec[k]; });
        byPo[po2] = Object.assign({}, old, rec, { fromSheet: false });
      }
    });
    var rowsOut = Object.keys(byPo).map(function (k) { return byPo[k]; });
    if (!sheets.length) throw new Error('File Monitoring Kontrak Zona 7 tidak memuat sheet rekap (kolom NO OA & NILAI KONTRAK).');
    return { type: 'z7', rows: rowsOut, items: items, date: upd, sheets: sheets };
  }


  // ---------- MB25 — daftar reservasi (material yang sudah dipesan / dialokasikan) ----------
  function mb25Cols(row) {
    var h = (row || []).map(normHead);
    var f = function (re) { for (var j = 0; j < h.length; j++) if (re.test(h[j])) return j; return -1; };
    var c = {
      res: f(/^(reservation|reservasi|no\.? reservasi|reservation number|reserv\. no\.?)$/), item: f(/^(item|item no\.?|reservation item)$/),
      m: f(/^(material|kode material)$/), d: f(/^(material description|material short text|short text|deskripsi)$/),
      plant: f(/^plant$/), sloc: f(/^(storage location|sloc)$/), date: f(/^(requirement date|reqmt date|requirements date|tgl kebutuhan)$/),
      req: f(/^(requirement quantity|reqmt qty|reqmt quantity|requirement qty|qty reservasi)$/),
      wd: f(/^(quantity withdrawn|qty withdrawn|withdrawn quantity|withdrawal quantity|qty diambil)$/),
      open: f(/^(open quantity|qty open|open qty)$/), u: f(/^(base unit of measure|base unit|unit of entry|uom|satuan)$/),
      mvt: f(/^(movement type|mvt type)$/), del: f(/^(deletion indicator|item deleted|item is deleted|deleted)$/),
      fin: f(/^(final issue|final issue for this reservation)$/), rcp: f(/^(goods recipient|recipient|unit kerja \/ pemohon|pemohon)$/),
      cc: f(/^cost center$/), order: f(/^order$/), wbs: f(/^wbs element$/)
    };
    return c.res >= 0 && c.m >= 0 && (c.req >= 0 || c.open >= 0) ? c : null;
  }
  function extractMB25(rows, hr, c) {
    var out = [];
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i] || [], m = str(r[c.m]);
      if (!m || !str(r[c.res])) continue;
      if (c.del >= 0 && str(r[c.del])) continue;
      if (c.fin >= 0 && str(r[c.fin])) continue;
      var req = c.req >= 0 ? Math.abs(num(r[c.req])) : null, wd = c.wd >= 0 ? Math.abs(num(r[c.wd])) : 0;
      var open = c.open >= 0 ? Math.abs(num(r[c.open])) : Math.max(0, (req || 0) - wd);
      if (!(open > 0)) continue;
      var g = function (k) { return c[k] >= 0 ? str(r[c[k]]) : ''; };
      out.push({ res: g('res'), item: g('item'), m: m, d: g('d'), plant: g('plant'), sloc: g('sloc'), date: c.date >= 0 ? xlDate(r[c.date]) : null,
        req: req, wd: wd, open: open, u: g('u'), mvt: g('mvt'), rcp: g('rcp'), cc: g('cc'), order: g('order') || g('wbs') });
    }
    return { type: 'mb25', rows: out };
  }

  // ---------- Laporan Pass Material (rekap website Pass Keluar Barang — semua field Zona 7) ----------
  function passCols(row) {
    var h = (row || []).map(normHead);
    var f = function (re) { for (var j = 0; j < h.length; j++) if (re.test(h[j])) return j; return -1; };
    var c = { doc: f(/^no\.? dokumen$/), tipe: f(/^tipe reservasi$/), res: f(/^no\.? reservasi$/), date: f(/^tanggal$/), wh: f(/^warehouse$/), dept: f(/^department$/),
      tujuan: f(/^tujuan/), user: f(/^user$/), kirim: f(/^pengirim$/), by: f(/^dibuat oleh$/), st: f(/^status$/), m: f(/^no\.? material$/), d: f(/^nama material$/),
      q: f(/^qty$/), gi: f(/^no\.? gi slip$/) };
    return c.st >= 0 && c.m >= 0 && c.q >= 0 && c.gi >= 0 && (c.doc >= 0 || c.res >= 0) ? c : null;
  }
  function passField(by, doc, wh) {
    var t = (by || '') + ' ' + (wh || '');
    // nama field ditulis terpisah supaya tidak tertukar saat kode disalin ke website field lain
    var TB = 'Tam' + 'bun', JT = 'Jati' + 'barang';
    if (new RegExp(TB + '|babelan', 'i').test(t) || /\/INVT(BN|MB|BUN)\//i.test(doc)) return TB;
    if (new RegExp(JT, 'i').test(t) || /\/INVJTB\//i.test(doc)) return JT;
    if (/subang|pagaden/i.test(t) || /\/INVSB(G|NG)\//i.test(doc)) return 'Subang';
    return '';
  }
  function extractPass(rows, hr, c) {
    var out = [], g = function (r, k) { return c[k] >= 0 ? str(r[c[k]]) : ''; };
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i] || [], m = g(r, 'm');
      if (!m) continue;
      var dv = c.date >= 0 ? r[c.date] : null, ds = null, mm;
      if (typeof dv === 'string' && (mm = dv.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) ds = mm[3] + '-' + pad(+mm[2]) + '-' + pad(+mm[1]);
      else ds = xlDate(dv);
      var doc = g(r, 'doc'), by = g(r, 'by'), wh = g(r, 'wh');
      out.push({ doc: doc, tipe: g(r, 'tipe'), res: g(r, 'res').replace(/^0+/, ''), date: ds, wh: wh, dept: g(r, 'dept'), tujuan: g(r, 'tujuan'), user: g(r, 'user'), by: by,
        field: passField(by, doc, wh), st: g(r, 'st'), m: m.toUpperCase(), d: g(r, 'd'), q: Math.abs(num(r[c.q])) || 0, gi: g(r, 'gi').replace(/\s+/g, '') });
    }
    return { type: 'pass', rows: out };
  }

  // ---------- Data Monitoring Contract — ZEN Tools (export Excel) ----------
  function isZenRow(row) {
    var h = (row || []).map(normHead);
    return h.some(function (x) { return /^nomor kontra[ck]t? \(oa\/po\)$/.test(x) || /^nomor kontra[ck]t?$/.test(x); }) && h.indexOf('sisa nilai kontrak') >= 0;
  }
  function money(v) {
    if (v == null || v === '') return { v: null, cur: null };
    if (typeof v === 'number') return { v: v, cur: null };
    var s = String(v), cur = /usd|\$/i.test(s) ? 'USD' : /rp|idr/i.test(s) ? 'IDR' : null;
    var n = s.replace(/[^\d.,\-]/g, '');
    if (/,\d{3}/.test(n) && /\.\d{1,2}$/.test(n)) n = n.replace(/,/g, '');      // 1,234,567.00
    else if (/\.\d{3}/.test(n) && /,\d{1,2}$/.test(n)) n = n.replace(/\./g, '').replace(',', '.'); // 1.234.567,00
    else n = n.replace(/,/g, '');
    var x = parseFloat(n);
    return { v: isNaN(x) ? null : x, cur: cur };
  }
  function zDate(v) {
    var d = anyDate(v);
    return d && d >= '2000' ? d : null; // "N/A", "Invalid Date", 01/01/1970 => kosong
  }
  function extractZen(rows, hr) {
    var h = rows[hr].map(normHead);
    function col(re) { for (var j = 0; j < h.length; j++) if (re.test(h[j])) return j; return -1; }
    var c = {
      po: col(/^nomor kontra/), title: col(/^judul/), vendor: col(/^pelaksana/), wil: col(/^wilayah/), field: col(/^field$/),
      jenis: col(/^jenis kontrak/), risk: col(/^tingkat risiko/), nilai: col(/^nilai kontrak$/), tkdn: col(/tkdn/),
      nilaiAm: col(/^nilai kontrak setelah amandemen/), real: col(/^realisasi/), sisa: col(/^sisa nilai kontrak$/),
      dt: col(/^delivery time/), vs: col(/^tanggal mulai/), ve: col(/^tanggal selesai pelaksanaan$/),
      veAm: col(/^tanggal selesai pelaksanaan setelah amandemen/), status: col(/^status/), by: col(/^dibuat oleh/)
    };
    var out = [];
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i] || [], po = str(r[c.po]);
      if (!/^\d{10}$/.test(po)) continue;
      var g = function (k) { return c[k] >= 0 ? r[c[k]] : null; };
      var t = function (k) { var x = str(g(k)); return x === '-' || /^n\/a$/i.test(x) ? '' : x; };
      var nl = money(g('nilai')), na = money(g('nilaiAm')), rl = money(g('real')), ss = money(g('sisa'));
      var tk = g('tkdn'); tk = typeof tk === 'number' ? (tk > 1 ? tk / 100 : tk) : null;
      var rec = {
        po: po, title: t('title').replace(/\s+/g, ' '), vendor: t('vendor'), wil: t('wil'), field: t('field'), jenis: t('jenis'), risk: t('risk'),
        nilai: na.v != null ? na.v : nl.v, nilaiAwal: nl.v, real: rl.v, sisa: ss.v, cur: nl.cur || na.cur || 'IDR', tkdn: tk,
        dt: num(g('dt')) || null, vs: zDate(g('vs')), veAwal: zDate(g('ve')), ve: zDate(g('veAm')) || zDate(g('ve')),
        status: t('status'), by: t('by')
      };
      Object.keys(rec).forEach(function (k) { if (rec[k] === '' || rec[k] == null) delete rec[k]; });
      out.push(rec);
    }
    if (!out.length) throw new Error('File ZEN Tools tidak berisi nomor kontrak.');
    return { type: 'zen', rows: out };
  }



  // ---------- RKM (Rencana Kebutuhan Material) per quartal — upload 1x setahun ----------
  // Kolom: Kode Material, Tahun, RKM Q1..Q4 (atau Total RKM), Unit Kerja Pengusul. 1 baris = 1 usulan; boleh >1 baris per material.
  // judul kolom boleh 2 baris (mis. baris 1 "Rencana Pemakaian (Qty)" digabung, baris 2 "Q1 Q2 Q3 Q4")
  function rkmCols(row, next) {
    var h = (row || []).map(normHead), h2 = (next || []).map(normHead);
    var f = function (re) { for (var j = 0; j < h.length; j++) if (re.test(h[j])) return j; return -1; };
    var f2 = function (re) { var j = f(re); if (j >= 0) return j; for (var k = 0; k < h2.length; k++) if (re.test(h2[k])) return k; return -1; };
    var q = [1, 2, 3, 4].map(function (n) {
      var rom = ['i', 'ii', 'iii', 'iv'][n - 1];
      return f2(new RegExp('^(rkm\\s*)?(q|quartal|kuartal|tw|triwulan)\\s*(' + n + '|' + rom + ')(\\s*\\(.*\\))?$'));
    });
    var c = {
      m: f(/^(kode material|material|kimap|kode kimap|material number)$/), d: f(/^(deskripsi|material description|short text|deskripsi material|nama material)$/),
      year: f(/^(tahun|year|tahun rkm)$/), total: f(/^(total rkm|total|rkm|qty rkm|jumlah rkm|kebutuhan|total kebutuhan)$/),
      u: f(/^(satuan|uom|unit|base unit of measure)$/), uk: f(/^(unit kerja pengusul|unit kerja|pengusul|fungsi|user)$/), q: q,
      // jenis anggaran: ABO (operasi) atau ABI / Project (investasi); sumur/pekerjaan tempat material ABI dialokasikan
      jenis: f(/^(jenis rkm|jenis rkm \(abo ?\/ ?abi\)|jenis anggaran|anggaran|kategori rkm|tipe rkm|jenis|abo ?\/ ?abi|abi ?\/ ?abo|kategori anggaran)$/),
      sumur: f(/^(sumur ?\/ ?proyek|sumur ?\/ ?pekerjaan ?\/ ?proyek|sumur ?\/ ?pekerjaan|sumur \/ pekerjaan \(abi\)|sumur|nama sumur|well|lokasi sumur|pekerjaan|nama pekerjaan|pekerjaan sumur|alokasi|alokasi sumur|proyek|project|nama proyek|nama project)$/)
    };
    var hasQ = q.some(function (x) { return x >= 0; });
    var looksRkm = hasQ || h.some(function (x) { return /rkm|rencana kebutuhan|rencana pemakaian/.test(x); });
    return c.m >= 0 && (hasQ || c.total >= 0) && looksRkm ? c : null;
  }
  function rkmJenis(v, def) {
    var t = String(v || '').toLowerCase();
    if (/abi|project|proyek|investasi|capex|surface|drill|work ?-?over/.test(t)) return 'ABI';
    if (/abo|operasi|opex|rutin/.test(t)) return 'ABO';
    return def || 'ABO';
  }
  // ABI dibagi: SUB = subsurface (drilling / workover sumur), SUR = surface (fasilitas / proyek permukaan)
  function rkmAbiTipe(v, def) {
    var t = String(v || '').toLowerCase();
    if (/sub ?-?surface|bawah permukaan|drill|work ?-?over|\bwo\b|sumur|well/.test(t)) return 'SUB';
    if (/surface|permukaan|fasilitas|facility|proyek|project/.test(t)) return 'SUR';
    return def || 'SUB';
  }
  function extractRKM(rows, hr, c, defYear, defJenis, defTipe) {
    var out = [];
    for (var i = hr + 1; i < rows.length; i++) {
      var r = rows[i] || [], m = str(r[c.m]);
      if (!m || !/[A-Za-z0-9]{6,}/.test(m)) continue;
      var q = c.q.map(function (j) { return j >= 0 ? num(r[j]) : 0; });
      var tot = q.reduce(function (a, b) { return a + b; }, 0);
      if (!tot && c.total >= 0) { tot = num(r[c.total]); }
      if (!(tot > 0)) continue;
      var y = c.year >= 0 ? parseInt(str(r[c.year]), 10) : NaN;
      var sm = c.sumur >= 0 ? str(r[c.sumur]) : '';
      var jv = c.jenis >= 0 ? r[c.jenis] : '', jn = rkmJenis(jv, sm && !defJenis ? 'ABI' : defJenis);
      out.push({ m: m.toUpperCase(), d: c.d >= 0 ? str(r[c.d]) : '', year: y > 2000 ? y : defYear, q: q, total: tot, u: c.u >= 0 ? str(r[c.u]) : '', uk: c.uk >= 0 ? str(r[c.uk]) : '',
        jenis: jn, abi: jn === 'ABI' ? rkmAbiTipe(jv, defTipe) : '', sumur: sm });
    }
    return { type: 'rkm', rows: out };
  }

  function parseFile(XLSX, buf, name, lastModified) {
    var data = new Uint8Array(buf);
    var wb0 = XLSX.read(data, { type: 'array', sheetRows: 12 });
    var fb = lastModified ? new Date(lastModified).toISOString().slice(0, 10) : null;
    // RKM: semua sheet yang berformat RKM digabung (mis. sheet "RKM ABO" + "RKM ABI"); jenis default dari nama sheet
    var rkAll = [], rkFound = false;
    for (var ki = 0; ki < wb0.SheetNames.length; ki++) {
      var kr0 = sheetRows(XLSX, wb0.Sheets[wb0.SheetNames[ki]]);
      for (var kh = 0; kh < kr0.length; kh++) {
        var kc = rkmCols(kr0[kh], kr0[kh + 1]);
        if (!kc) continue;
        rkFound = true;
        var shn = wb0.SheetNames[ki], wbk = XLSX.read(data, { type: 'array', sheets: [shn], dense: true });
        var ym = String(name || '').match(/(20\d{2})/), nowY = new Date().getFullYear();
        var defY = ym ? +ym[1] : (new Date().getMonth() >= 9 ? nowY + 1 : nowY);
        var defJ = /abi|project|proyek|investasi|surface/i.test(shn) ? 'ABI' : /abo|operasi/i.test(shn) ? 'ABO' : '';
        var defT = /sub ?-?surface|drill|work ?-?over|\bwo\b|sumur/i.test(shn) ? 'SUB' : /surface|fasilitas|proyek|project/i.test(shn) ? 'SUR' : '';
        rkAll = rkAll.concat(extractRKM(sheetRows(XLSX, wbk.Sheets[shn]), kh, kc, defY, defJ, defT).rows);
        break;
      }
    }
    if (rkFound) {
      if (!rkAll.length) throw new Error('File RKM tidak berisi baris dengan qty RKM > 0.');
      return { name: name, date: guessDate(name, fb), parts: [{ type: 'rkm', rows: rkAll }] };
    }
    for (var pi = 0; pi < wb0.SheetNames.length; pi++) {
      var pr0 = sheetRows(XLSX, wb0.Sheets[wb0.SheetNames[pi]]);
      for (var ph = 0; ph < pr0.length; ph++) {
        var pc = passCols(pr0[ph]);
        if (!pc) continue;
        var wbp = XLSX.read(data, { type: 'array', sheets: [wb0.SheetNames[pi]], dense: true });
        var pp = extractPass(sheetRows(XLSX, wbp.Sheets[wb0.SheetNames[pi]]), ph, pc);
        if (!pp.rows.length) throw new Error('Laporan Pass Material tidak berisi baris material.');
        var pd = pp.rows.reduce(function (a, x) { return x.date && x.date > a ? x.date : a; }, '');
        return { name: name, date: fb || new Date().toISOString().slice(0, 10), parts: [pp], period: pd };
      }
    }
    for (var bi = 0; bi < wb0.SheetNames.length; bi++) {
      var br0 = sheetRows(XLSX, wb0.Sheets[wb0.SheetNames[bi]]);
      for (var bh = 0; bh < br0.length; bh++) {
        var bc = mb25Cols(br0[bh]);
        if (!bc) continue;
        var wbb = XLSX.read(data, { type: 'array', sheets: [wb0.SheetNames[bi]], dense: true });
        return { name: name, date: guessDate(name, fb), parts: [extractMB25(sheetRows(XLSX, wbb.Sheets[wb0.SheetNames[bi]]), bh, bc)] };
      }
    }
    for (var zi = 0; zi < wb0.SheetNames.length; zi++) {
      var zr0 = sheetRows(XLSX, wb0.Sheets[wb0.SheetNames[zi]]);
      for (var zh = 0; zh < zr0.length; zh++) if (isZenRow(zr0[zh])) {
        var wbz = XLSX.read(data, { type: 'array', sheets: [wb0.SheetNames[zi]], dense: true });
        var zp = extractZen(sheetRows(XLSX, wbz.Sheets[wb0.SheetNames[zi]]), zh);
        zp.sheet = wb0.SheetNames[zi];
        return { name: name, date: guessDate(name, fb), parts: [zp] };
      }
    }
    var isZ7 = wb0.SheetNames.some(function (sn) { return sheetRows(XLSX, wb0.Sheets[sn]).some(isZ7Row); });
    if (isZ7) {
      var z = extractZ7(XLSX, XLSX.read(data, { type: 'array', dense: true, cellDates: false }));
      var base = String(name || '').replace(/\.[^.]+$/, '');
      var hasNameDate = /(^|[^\d])\d{1,2}[.,\-]\d{1,2}(?![\d.])|\d{6,8}/.test(base);
      return { name: name, date: hasNameDate ? guessDate(name, fb) : (z.date || guessDate(name, fb)), parts: [z] };
    }
    var found = [];
    wb0.SheetNames.forEach(function (sn) {
      var rows = sheetRows(XLSX, wb0.Sheets[sn]);
      for (var r = 0; r < rows.length; r++) {
        var cls = classifyRow(rows[r]);
        if (cls) { found.push({ sheet: sn, type: cls.type, hr: r, map: cls.map }); break; }
      }
    });
    if (!found.length) {
      throw new Error('Format tidak dikenali. Pastikan file berisi export SAP MB52/ZMB52, ME2M, atau MB51 dengan baris judul kolom asli.');
    }
    var wb = XLSX.read(data, { type: 'array', sheets: found.map(function (f) { return f.sheet; }), dense: true });
    var parts = found.map(function (f) {
      var rows = sheetRows(XLSX, wb.Sheets[f.sheet]);
      var res = f.type === 'mb52' ? extractMB52(rows, f.hr, f.map)
        : f.type === 'me3n' ? extractME3N(rows, f.hr, f.map)
          : extractMB51(rows, f.hr, f.map);
      res.sheet = f.sheet;
      return res;
    });
    return { name: name, date: guessDate(name, fb), parts: parts };
  }

  root.Parser = { parseFile: parseFile, guessDate: guessDate, xlDate: xlDate, num: num };
})(typeof self !== 'undefined' ? self : this);
