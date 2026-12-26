/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * TOR & MP/P — pembaca file dari kotak "Upload / update database":
 *   - MC.9 (Material Analysis: Stock) → nilai persediaan akhir, issued & received per bulan
 *   - Produksi BOE (kolom bulan + BOE / BOEPD)
 * Hasilnya digabung ke data/tor.js (terenkripsi). Bulan yang sama ditimpa, bulan lain tetap.
 */
(function (root) {
  'use strict';
  var RX = {
    month: /^(month|bulan|period|periode|calendar month|cal\.? ?month|posting period|tanggal|date)/i,
    stock: /(valstckval\b|val\.? ?st(oc)?k\.? ?val(ue)?$|valuated stock value|stock value)/i,
    rec: /(valstckrecval|rec(eipt)?s?\.? ?val|receipts? value)/i,
    iss: /(valstckissval|iss(ue)?s?\.? ?val|usage val|issue value)/i,
    boe: /\bboe\b|boe$|^boe|produksi.*boe|boe.*produksi/i,
    boepd: /boepd/i,
    oil: /minyak|\boil\b|^bo\b|\(bo\)|\bbopd\b|\bbbl/i,
    gas: /mmscf|\bgas\b|\bmscf/i
  };
  // 1 BOE = 5,8 MSCF (1 MMSCF ≈ 172,41 BOE) — konversi gas ke barel setara minyak
  var GAS_MSCF_PER_BOE = 5.8;
  var BULAN_ID = { januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6, juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12,
    january: 1, february: 2, march: 3, may: 5, june: 6, july: 7, august: 8, october: 10, december: 12 };
  var MON = { jan: 1, feb: 2, peb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, agt: 8, aug: 8, ags: 8, sep: 9, okt: 10, oct: 10, nov: 11, nop: 11, des: 12, dec: 12 };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var isDate = function (v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v); };
  function days(ym) { var p = ym.split('-'); return new Date(+p[0], +p[1], 0).getDate(); }
  function ymAdd(ym, n) { var p = ym.split('-').map(Number), m = p[1] + n, y = p[0] + Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return y + '-' + pad(m); }
  function num(v) {
    if (typeof v === 'number') return v;
    if (v == null) return NaN;
    var s = String(v).replace(/rp|usd|idr|\s/gi, ''), neg = false;
    if (!s) return NaN;
    if (/-$/.test(s)) { neg = true; s = s.slice(0, -1); }
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    var n = parseFloat(s); return neg ? -n : n;
  }
  function parseYM(v) {
    if (v == null || v === '') return null;
    if (isDate(v)) { var d = new Date(v.getTime() + 432e5); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
    if (typeof v === 'number') {
      if (v > 20000 && v < 80000) { var e = new Date(Date.UTC(1899, 11, 30) + v * 864e5); return e.getUTCFullYear() + '-' + pad(e.getUTCMonth() + 1); }
      if (v >= 190001 && v <= 210012) return String(v).slice(0, 4) + '-' + String(v).slice(4);
      return null;
    }
    var s = String(v).trim().toLowerCase(), m;
    if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})/))) return m[1] + '-' + pad(+m[2]);
    if ((m = s.match(/^(\d{1,2})[-\/.](\d{4})$/))) return m[2] + '-' + pad(+m[1]);
    if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/))) return m[3] + '-' + pad(+m[2]);
    if ((m = s.match(/([a-z]{3})[a-z]*[\s\-\/.']*(\d{2,4})/)) && MON[m[1]]) { var y = m[2].length === 2 ? '20' + m[2] : m[2]; return y + '-' + pad(MON[m[1]]); }
    return null;
  }
  // Bulan dari nama file: MC9_11.2026, MC9 W202 11-2026, PRODUKSI_NOV_2026, ... (bukan tag tanggal upload "12.14_")
  function ymFromName(name) {
    var s = String(name || '').toLowerCase(), m;
    if ((m = s.match(/(?:^|[^\d])(0?[1-9]|1[0-2])[.\-_ ](20\d\d)(?!\d)/))) return m[2] + '-' + pad(+m[1]);
    if ((m = s.match(/(20\d\d)[.\-_ ](0?[1-9]|1[0-2])(?![\d.])/))) return m[1] + '-' + pad(+m[2]);
    var re = /([a-z]{3})[a-z]*[\s\-_.']*(20\d\d)(?!\d)/g, x;
    while ((x = re.exec(s))) if (MON[x[1]]) return x[2] + '-' + pad(MON[x[1]]);
    return null;
  }
  function aoaOf(XLSX, wb, n) { return XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null }); }
  function headerRow(aoa, need) {
    for (var i = 0; i < Math.min(aoa.length, 40); i++) {
      var r = aoa[i] || [], hit = {};
      r.forEach(function (c, ci) { if (typeof c !== 'string') return; var t = c.trim(); Object.keys(RX).forEach(function (k) { if (hit[k] == null && RX[k].test(t) && !(k === 'stock' && /rec|iss|usage/i.test(t))) hit[k] = ci; }); });
      if (need(hit)) return { i: i, col: hit };
    }
    return null;
  }
  var isTotal = function (r) { return r.some(function (c) { return typeof c === 'string' && /^\s*(\*|total|result|overall|jumlah|grand|subtotal)/i.test(c); }); };

  function isMC9(XLSX, wb) {
    return wb.SheetNames.some(function (n) { return !!headerRow(aoaOf(XLSX, wb, n), function (h) { return h.iss != null && (h.stock != null || h.rec != null); }); });
  }
  function isProd(XLSX, wb) {
    return wb.SheetNames.some(function (n) { return !!headerRow(aoaOf(XLSX, wb, n), function (h) { return (h.boe != null || h.boepd != null || (h.oil != null && h.gas != null)) && h.iss == null && h.stock == null; }); });
  }
  // → [{ym, stock, iss, rec, hasStock, hasRec, n, chk, guessed}]
  function parseMC9(XLSX, wb, name, fallbackYM) {
    for (var si = 0; si < wb.SheetNames.length; si++) {
      var aoa = aoaOf(XLSX, wb, wb.SheetNames[si]);
      var H = headerRow(aoa, function (h) { return h.iss != null && (h.stock != null || h.rec != null); });
      if (!H) continue;
      var c = H.col, ymF = ymFromName(name), guessed = false;
      if (!ymF) aoa.slice(0, H.i).some(function (r) { return (r || []).some(function (v) { var m = v != null && String(v).match(/(0?[1-9]|1[0-2])\.(20\d\d)/); if (m) ymF = m[2] + '-' + pad(+m[1]); return !!m; }); });
      if (!ymF && c.month == null) { ymF = fallbackYM; guessed = true; }
      var agg = {}, tot = {};
      for (var i = H.i + 1; i < aoa.length; i++) {
        var r = aoa[i]; if (!r || r.every(function (v) { return v == null || v === ''; })) continue;
        var t = isTotal(r), k = (c.month != null && !t ? parseYM(r[c.month]) : null) || ymF || '?';
        var a = t ? (tot[k] = tot[k] || { s: 0, i: 0, r: 0 }) : (agg[k] = agg[k] || { s: 0, i: 0, r: 0, n: 0 });
        var vs = c.stock != null ? num(r[c.stock]) : NaN, vi = num(r[c.iss]), vr = c.rec != null ? num(r[c.rec]) : NaN;
        if (!isFinite(vs) && !isFinite(vi) && !isFinite(vr)) continue;
        a.s += isFinite(vs) ? vs : 0; a.i += isFinite(vi) ? vi : 0; a.r += isFinite(vr) ? vr : 0; if (!t) a.n++;
      }
      var keys = Object.keys(agg).concat(Object.keys(tot)).filter(function (k, ix, arr) { return arr.indexOf(k) === ix && k !== '?'; });
      return keys.sort().map(function (k) {
        var a = agg[k], tt = tot[k], u = a && a.n ? a : tt;
        var chk = a && a.n && tt ? Math.abs(a.s - tt.s) <= Math.max(1, Math.abs(tt.s) * 1e-6) && Math.abs(a.i - tt.i) <= Math.max(1, Math.abs(tt.i) * 1e-6) : null;
        return { ym: k, stock: u.s, iss: u.i, rec: u.r, hasStock: c.stock != null, hasRec: c.rec != null, n: a ? a.n : 0, chk: chk, guessed: guessed };
      });
    }
    return [];
  }
  // Produksi: kolom BOE / BOEPD, atau minyak (BO / BOPD) + gas (MMSCF / MMSCFD) → dikonversi ke BOE.
  // → {map: {ym: boe}, rows: [{ym, oil, gas, boe, src}], skipped: [label], basis}
  function parseProdEx(XLSX, wb, name, fallbackYM) {
    var yName = (String(name || '').match(/20\d\d/) || [])[0];
    for (var si = 0; si < wb.SheetNames.length; si++) {
      var aoa = aoaOf(XLSX, wb, wb.SheetNames[si]);
      var H = headerRow(aoa, function (h) { return (h.boe != null || h.boepd != null || h.oil != null || h.gas != null) && h.iss == null; });
      if (!H) continue;
      var c = H.col, hd = (aoa[H.i] || []).map(function (x) { return x == null ? '' : String(x); });
      var yHead = null; aoa.slice(0, H.i + 1).forEach(function (r) { (r || []).forEach(function (x) { var m = x != null && String(x).match(/20\d\d/); if (m && !yHead) yHead = m[0]; }); });
      var ymF = ymFromName(name) || fallbackYM, out = {}, rows = [], skipped = [];
      var useBoe = c.boe != null || c.boepd != null, boePerDay = c.boe == null && c.boepd != null;
      var oilPerDay = c.oil != null && /bopd|per ?hari|\/ ?hari|\/d\b/i.test(hd[c.oil]), gasPerDay = c.gas != null && /mmscfd|scfd|per ?hari|\/ ?hari/i.test(hd[c.gas]);
      var gasMMscf = c.gas != null && !/\bmscf/i.test(hd[c.gas].replace(/mmscf/ig, ''));
      for (var i = H.i + 1; i < aoa.length; i++) {
        var r = aoa[i]; if (!r || r.every(function (v) { return v == null || v === ''; })) continue;
        if (isTotal(r)) continue;
        var lab = c.month != null ? r[c.month] : null, ym = null;
        if (c.month != null) {
          ym = parseYM(lab);
          if (!ym && typeof lab === 'string') {
            var t = lab.trim().toLowerCase();
            if (/\d\s*[-–]\s*\d|s\.?d\.?|^\d{1,2}\s/.test(t)) { skipped.push(lab.trim()); continue; }   // mis. "1-10 Desember" = bulan belum lengkap
            var mo = BULAN_ID[t.replace(/[^a-z]/g, '')], y = (t.match(/20\d\d/) || [])[0] || yHead || yName;
            if (mo && y) ym = y + '-' + pad(mo);
          }
        } else ym = ymF;
        if (!ym) continue;
        var dd = days(ym), boe = null, oil = null, gas = null, src;
        if (useBoe) { var v = num(r[boePerDay ? c.boepd : c.boe]); if (!isFinite(v)) continue; boe = boePerDay ? v * dd : v; src = boePerDay ? 'BOEPD × hari' : 'BOE'; }
        else {
          oil = c.oil != null ? num(r[c.oil]) : 0; gas = c.gas != null ? num(r[c.gas]) : 0;
          if (!isFinite(oil)) oil = 0; if (!isFinite(gas)) gas = 0;
          if (oilPerDay) oil *= dd;
          if (gasPerDay) gas *= dd;
          var mscf = gasMMscf ? gas * 1000 : gas;
          boe = oil + mscf / GAS_MSCF_PER_BOE;
          src = 'minyak' + (oilPerDay ? ' (BOPD × hari)' : ' (BO)') + ' + gas' + (gasPerDay ? ' (MMSCFD × hari)' : ' (MMSCF)') + ' ÷ ' + String(GAS_MSCF_PER_BOE).replace('.', ',') + ' MSCF/BOE';
        }
        if (!(boe > 0)) continue;
        out[ym] = (out[ym] || 0) + boe;
        rows.push({ ym: ym, oil: oil, gas: gas, boe: boe, src: src });
      }
      if (Object.keys(out).length) return { map: out, rows: rows, skipped: skipped, basis: rows[0] ? rows[0].src : '' };
    }
    return { map: {}, rows: [], skipped: [], basis: '' };
  }
  function parseProd(XLSX, wb, name, fallbackYM) { return parseProdEx(XLSX, wb, name, fallbackYM).map; }
  // gabungkan ke data TOR: months[ym] = {awal, terima, keluar, akhir, fuel, boe, boeDummy}
  function merge(cur, mc, boe) {
    var D = cur && cur.months ? JSON.parse(JSON.stringify(cur)) : { months: {}, rates: {}, set: { win: 13, fuel: 0, target: 2 } };
    delete D._meta;
    var M = D.months, done = [];
    mc.slice().sort(function (a, b) { return a.ym < b.ym ? -1 : 1; }).forEach(function (a) {
      var prev = M[ymAdd(a.ym, -1)], old = M[a.ym] || {}, rec = a.hasRec ? a.rec : 0, iss = a.iss, akhir, awal;
      if (a.hasStock) { akhir = a.stock; awal = prev ? prev.akhir : akhir - rec + iss; }
      else { awal = prev ? prev.akhir : (old.awal || 0); akhir = awal + rec - iss; }
      var pend = D.boeOnly && D.boeOnly[a.ym];
      M[a.ym] = { awal: awal, terima: rec, keluar: iss, akhir: akhir, fuel: old.fuel || 0, boe: pend || (old.boe != null ? old.boe : null), boeDummy: pend ? false : !!old.boeDummy };
      if (pend) delete D.boeOnly[a.ym];
      var nx = M[ymAdd(a.ym, 1)]; if (nx) nx.awal = akhir;
      done.push(a.ym);
    });
    Object.keys(boe || {}).forEach(function (ym) {
      // bulan yang data MC.9-nya belum ada: produksi disimpan dulu, dipakai saat MC.9 bulan itu diupload
      if (!M[ym]) { D.boeOnly = D.boeOnly || {}; D.boeOnly[ym] = Math.round(boe[ym]); return; }
      M[ym].boe = Math.round(boe[ym]); M[ym].boeDummy = false;
    });
    return D;
  }
  // MC.9 "Unconverted"/teks dari SAP (.txt, kolom dipisah tab, angka bertitik + kolom IDR) → workbook
  function decodeTxt(buf) {
    var u = new Uint8Array(buf);
    if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder('utf-16le').decode(u);
    if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder('utf-16be').decode(u);
    var t = new TextDecoder('utf-8').decode(u);
    return t.indexOf('\uFFFD') >= 0 ? new TextDecoder('windows-1252').decode(u) : t;
  }
  function txtToWB(XLSX, text) {
    var lines = String(text).replace(/^\uFEFF/, '').split(/\r?\n/), aoa = [];
    var sep = lines.some(function (l) { return l.indexOf('\t') >= 0; }) ? '\t' : '|';
    lines.forEach(function (l) {
      if (/^[\s\-|]*$/.test(l)) { aoa.push([]); return; }
      aoa.push(l.split(sep).map(function (c) { return c.trim(); }));
    });
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'MC9');
    return wb;
  }
  // Workbook TOR (sheet "TOR TBN": BULAN · NILAI PERSEDIAAN AWAL · NILAI RECEIVED · ISSUED/PEMAKAIAN · TOTAL MATERIAL / Stock On Hand · FUEL)
  function torBookHeader(aoa) {
    for (var i = 0; i < Math.min(aoa.length, 60); i++) {
      var r = aoa[i] || [];
      if (r.some(function (c) { return typeof c === 'string' && /ISSUED/i.test(c); }) && r.some(function (c) { return typeof c === 'string' && /PERSEDIAAN AWAL/i.test(c); })) return i;
    }
    return -1;
  }
  function isTorBook(XLSX, wb) { return wb.SheetNames.some(function (n) { return torBookHeader(aoaOf(XLSX, wb, n)) >= 0; }); }
  // → {ym: {awal, terima, keluar, akhir, fuel}}
  function parseTorBook(XLSX, wb) {
    var out = {};
    for (var si = 0; si < wb.SheetNames.length; si++) {
      var aoa = aoaOf(XLSX, wb, wb.SheetNames[si]), h = torBookHeader(aoa);
      if (h < 0) continue;
      var hd = aoa[h].map(function (c) { return String(c || ''); }), ix = function (rx) { for (var k = 0; k < hd.length; k++) if (rx.test(hd[k])) return k; return -1; };
      var cM = ix(/^\s*BULAN/i), cA = ix(/PERSEDIAAN AWAL/i), cR = ix(/RECEIVED/i), cI = ix(/^\s*ISSUED/i), cS = ix(/STOCK ON HAND|TOTAL MATERIAL/i), cF = ix(/FUEL CONSUMPTION/i);
      for (var i = h + 1; i < aoa.length; i++) {
        var r = aoa[i]; if (!r) continue;
        var v = r[cM]; if (!(isDate(v) || typeof v === 'number')) continue;
        var ym = parseYM(v); if (!ym) continue;
        var a = num(r[cA]), t = num(r[cR]), k = num(r[cI]), s = num(r[cS]);
        if (!isFinite(k)) continue;
        if (!isFinite(s)) s = (isFinite(a) ? a : 0) + (isFinite(t) ? t : 0) - k;
        out[ym] = { awal: isFinite(a) ? a : 0, terima: isFinite(t) ? t : 0, keluar: k, akhir: s, fuel: cF >= 0 && isFinite(num(r[cF])) ? num(r[cF]) : 0 };
      }
      if (Object.keys(out).length) break;
    }
    return out;
  }
  // gabung bulan TOR (BOE asli yang sudah ada tetap dipakai)
  function mergeTor(cur, months) {
    var D = cur && cur.months ? JSON.parse(JSON.stringify(cur)) : { months: {}, rates: {}, set: { win: 13, fuel: 0, target: 2 } };
    delete D._meta;
    Object.keys(months).forEach(function (ym) {
      var o = D.months[ym], pend = D.boeOnly && D.boeOnly[ym], keep = o && o.boe > 0 && !o.boeDummy;
      D.months[ym] = Object.assign({}, months[ym], { boe: keep ? o.boe : pend || (o && o.boe != null ? o.boe : null), boeDummy: keep || pend ? false : !!(o && o.boeDummy) });
      if (pend) delete D.boeOnly[ym];
    });
    return D;
  }
  root.TorData = { isTorBook: isTorBook, parseTorBook: parseTorBook, mergeTor: mergeTor, GAS_MSCF_PER_BOE: GAS_MSCF_PER_BOE, parseProdEx: parseProdEx, decodeTxt: decodeTxt, txtToWB: txtToWB, isMC9: isMC9, isProd: isProd, parseMC9: parseMC9, parseProd: parseProd, merge: merge, ymFromName: ymFromName, ymAdd: ymAdd };
})(this);
