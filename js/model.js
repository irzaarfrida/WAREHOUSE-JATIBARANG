/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Model data: menggabungkan MB52 (stok), ME3N (kontrak/OA) dan MB51 (pemakaian)
 * menjadi satu daftar material yang siap dicari.
 */
(function (root) {
  'use strict';

  // Field & plant sesuai tabel Regional/Zona. main = tampil sebagai kolom utama.
  function F(name, zone, plants, extra) { return Object.assign({ name: name, zone: zone, plants: plants, main: false }, extra || {}); }
  var DEFAULT_SETTINGS = {
    v: 2,
    fields: [
      F('Jatibarang', 'Zona 7', ['W202'], { home: true, main: true }),
      F('Subang', 'Zona 7', ['W201'], { main: true }),
      F('Tambun', 'Zona 7', ['W204'], { main: true }),
      F('Rantau', 'Zona 1', ['W101']),
      F('Lirik', 'Zona 1', ['W803']),
      F('Jambi', 'Zona 1', ['W802']),
      F('Pangsu', 'Zona 1', ['W102'], { full: 'Pangkalan Susu' }),
      F('Ramba', 'Zona 4', ['W811']),
      F('Prabumulih', 'Zona 4', ['W105']),
      F('Pendopo', 'Zona 4', ['W106']),
      F('Limau', 'Zona 4', ['W801']),
      F('Adera', 'Zona 4', ['W809']),
      F('Sanggata', 'Zona 9', ['W302']),
      F('Tanjung', 'Zona 9', ['W804']),
      F('Sanga-sanga', 'Zona 9', ['W807']),
      F('Tarakan', 'Zona 9', ['W808'], { full: 'Tarakan Maratua' }),
      F('Bunyu', 'Zona 10', ['W301']),
      F('Cepu', 'Zona 11', ['W203']),
      F('Sukowati', 'Zona 11', ['W402']),
      F('Poleng', 'Zona 11', ['W812']),
      F('Donggi Matindok', 'Zona 13', ['W401']),
      F('Papua', 'Zona 14', ['W303'])
    ],
    coverMonths: 3,
    historyYear: null
  };

  // Purchasing Group kontrak utama Field Jatibarang (Zona 7), urut prioritas: 8D1 lalu 875.
  // PG lain hanya muncul sebagai pilihan "Other".
  var PG_MAIN = ['8D1', '875'];
  // Purchasing Group kontrak Rantau / Zona 1 (X07 SCM PROC ZONA 1, X02 REG1 PROC ZN 1&4, X03, X10) — tidak dipakai di Jatibarang
  var PG_EXCLUDE = ['X07', 'X02', 'X03', 'X10'];
  function pgExcluded(pg) { return PG_EXCLUDE.indexOf(String(pg || '').toUpperCase()) >= 0; }
  function pgRank(pg) { var i = PG_MAIN.indexOf(String(pg || '').toUpperCase()); return i < 0 ? 99 : i; }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addMonths(ym, n) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + '-' + String(m + 1).padStart(2, '0');
  }

  // ---------- Ingest hasil parser ke dataset tersimpan ----------
  // Plant yang terdaftar sebagai Field; plant lain (proyek selesai, kode lama) diabaikan
  function activePlantsOf(settings) {
    var act = {};
    (settings || DEFAULT_SETTINGS).fields.forEach(function (f) { f.plants.forEach(function (pl) { act[pl] = 1; }); });
    return act;
  }
  function homePlantsOf(settings) {
    var h = (settings || DEFAULT_SETTINGS).fields.filter(function (f) { return f.home; })[0];
    return h ? h.plants : [];
  }
  // Baris stok 0 di plant selain home tidak berguna (hanya "terdaftar" di plant itu)
  // dan bisa membuat jumlah material membengkak (export SAP tanpa "No zero stock lines").
  function keepStockRow(r, homePlants) { return r[5] !== 0 || homePlants.indexOf(r[0]) >= 0; }

  function ingest(ds, parsed, settings) {
    var notes = [], homePlants = homePlantsOf(settings), activePlants = activePlantsOf(settings);
    parsed.parts.forEach(function (p) {
      if (p.type === 'mb52') {
        ds.stock = ds.stock || { plants: {} };
        var byPlant = {}, zero = 0, inactive = {};
        p.rows.forEach(function (r) {
          if (!activePlants[r[0]]) { inactive[r[0]] = (inactive[r[0]] || 0) + 1; return; }
          if (!keepStockRow(r, homePlants)) { zero++; return; }
          (byPlant[r[0]] = byPlant[r[0]] || []).push(r);
        });
        var replaced = [], skipped = [];
        // bersihkan plant yang bukan Field aktif dari data lama
        Object.keys(ds.stock.plants).forEach(function (pl) { if (!activePlants[pl]) delete ds.stock.plants[pl]; });
        p.plants.forEach(function (pl) {
          if (!activePlants[pl]) return;
          var cur = ds.stock.plants[pl];
          if (cur && cur.date > parsed.date) { skipped.push(pl + ' (sudah ada data ' + cur.date + ')'); return; }
          ds.stock.plants[pl] = { date: parsed.date, file: parsed.name, hasValue: p.hasValue, rows: byPlant[pl] || [] };
          replaced.push(pl);
        });
        p.changed = replaced.length > 0;
        var inact = Object.keys(inactive).sort();
        if (p.deleted) notes.push(p.deleted.toLocaleString('id-ID') + ' baris bertanda hapus (DF stor. loc. level = X) diabaikan');
        if (inact.length) notes.push('Plant bukan Field aktif diabaikan: ' + inact.join(', '));
        var nIn = p.rows.length - inact.reduce(function (a, k) { return a + inactive[k]; }, 0);
        notes.push('Stok MB52: ' + (nIn - zero).toLocaleString('id-ID') + ' baris' +
          (zero ? ' (' + zero.toLocaleString('id-ID') + ' baris stok 0 di plant selain ' + homePlants.join('/') + ' diabaikan)' : '') + ', plant ' + (replaced.join(', ') || '-') +
          (skipped.length ? '. Dilewati (data lebih baru sudah ada): ' + skipped.join(', ') : ''));
      } else if (p.type === 'me3n') {
        // File ME2M cukup ditarik Purchasing Group 8D1 & 875. PG lain yang tidak ada di file baru
        // dipertahankan dari data sebelumnya; PG yang ada di file baru diganti seluruhnya.
        // Kontrak dengan seri nomor (4 digit awal, mis. 4650/4600/4740) yang tidak ikut ditarik di file baru untuk PG tsb
        // (filter Document Type berbeda) dan masih berlaku juga dipertahankan agar tidak hilang.
        (p.notes || []).forEach(function (n) { notes.push(n); });
        var nEx = p.rows.length;
        p.rows = p.rows.filter(function (x) { return !pgExcluded(x.pg); });
        nEx -= p.rows.length;
        if (nEx) notes.push(nEx.toLocaleString('id-ID') + ' item kontrak Rantau / Zona 1 (PG ' + PG_EXCLUDE.join(', ') + ') dibuang.');
        var prev = ds.oa && ds.oa.rows ? ds.oa.rows : [];
        var pgNew = {}, oaNew = {}, serNew = {}, today = todayStr(), lostOa = {}, keptSer = {};
        p.rows.forEach(function (x) { pgNew[x.pg || ''] = 1; oaNew[x.po] = 1; serNew[(x.pg || '') + '|' + String(x.po).slice(0, 4)] = 1; });
        var keep = prev.filter(function (x) {
          if (pgExcluded(x.pg)) return false;
          if (/^43/.test(String(x.po))) return false; // nomor PO/Release Order (43xxxxxxxx) bukan kontrak — buang data lama yang salah format
          if (!pgNew[x.pg || '']) return true;
          if (oaNew[x.po] || (x.ve && x.ve < today)) return false;
          if (!serNew[(x.pg || '') + '|' + String(x.po).slice(0, 4)]) { keptSer[x.po] = 1; return true; }
          lostOa[x.po] = 1; return false;
        });
        var nLost = Object.keys(lostOa).length, nSer = Object.keys(keptSer).length;
        if (nLost) notes.push('⚠ ' + nLost + ' kontrak OA (PG ' + Object.keys(pgNew).filter(Boolean).sort().join(', ') + ') yang masih berlaku di versi sebelumnya tidak ada di file ini (mis. ' + Object.keys(lostOa).slice(0, 5).join(', ') + '). Periksa filter Document Type.');
        if (nSer) notes.push(nSer + ' kontrak seri lain yang masih berlaku (mis. ' + Object.keys(keptSer).slice(0, 4).join(', ') + ') tidak ada di file ini — dipertahankan dari data sebelumnya.');
        var keptPg = {};
        keep.forEach(function (x) { keptPg[x.pg || '-'] = 1; });
        var prevPos = ds.oa && ds.oa.pos;
        ds.oa = { pos: p.pos && p.pos.length ? p.pos : (prevPos || []), date: parsed.date, file: parsed.name, rows: p.rows.concat(keep), kept: keep.length ? { pg: Object.keys(keptPg).sort(), rows: keep.length, from: ds.oa.date } : null };
        notes.push('Kontrak ME2M: ' + p.rows.length.toLocaleString('id-ID') + ' item kontrak (PG ' + Object.keys(pgNew).filter(Boolean).sort().join(', ') + ')' +
          (keep.length ? ' + ' + keep.length.toLocaleString('id-ID') + ' item PG ' + Object.keys(keptPg).sort().join(', ') + ' dipertahankan dari data ' + (ds.oa.kept.from || 'sebelumnya') : ''));
      } else if (p.type === 'z7') {
        ds.z7 = { date: parsed.date, file: parsed.name, rows: p.rows, items: p.items || [], sheets: p.sheets || [] };
        var nAkt = p.rows.filter(function (x) { return x.ve && x.ve >= todayStr(); }).length;
        notes.push('Monitoring Kontrak Zona 7: ' + p.rows.length + ' kontrak (' + nAkt + ' masih berlaku), ' + (p.items || []).length + ' item material dari sheet per OA. Sheet rekap: ' + (p.sheets || []).join(', '));
      } else if (p.type === 'rkm') {
        ds.rkm = { date: parsed.date, file: parsed.name, rows: p.rows };
        var yR = {}; p.rows.forEach(function (x) { yR[x.year] = (yR[x.year] || 0) + 1; });
        var nAbi = p.rows.filter(function (x) { return x.jenis === 'ABI'; }).length;
        notes.push('RKM: ' + p.rows.length + ' baris usulan (ABO ' + (p.rows.length - nAbi) + ', ABI/Project ' + nAbi + '; ' + Object.keys(yR).sort().map(function (k) { return 'tahun ' + k + ': ' + yR[k]; }).join(', ') + ', ' + Object.keys(p.rows.reduce(function (a, x) { a[x.m] = 1; return a; }, {})).length + ' material). Dipakai di Re-Order Point: RKM vs realisasi.');
      } else if (p.type === 'mb25') {
        ds.mb25 = { date: parsed.date, file: parsed.name, rows: p.rows };
        var pl25 = {}; p.rows.forEach(function (x) { pl25[x.plant || '-'] = (pl25[x.plant || '-'] || 0) + 1; });
        notes.push('Reservasi MB25: ' + p.rows.length + ' item reservasi open (' + Object.keys(pl25).sort().map(function (k) { return k + ' ' + pl25[k]; }).join(', ') + '). Stok tersedia = stok aktual − reservasi open.');
      } else if (p.type === 'pass') {
        ds.pass = { date: parsed.date, file: parsed.name, period: parsed.period || null, rows: p.rows };
        var npo = p.rows.filter(function (x) { return /in progress/i.test(x.st) && !x.gi; }).length, fl = {};
        p.rows.forEach(function (x) { fl[x.field || '-'] = (fl[x.field || '-'] || 0) + 1; });
        notes.push('Laporan Pass Material: ' + p.rows.length + ' baris (' + Object.keys(fl).sort().map(function (k) { return k + ' ' + fl[k]; }).join(', ') + '). ' + npo + ' baris In Progress tanpa No. GI Slip → kandidat O/S transaksi (dicek silang dengan MB51 291/949/351).');
      } else if (p.type === 'zen') {
        ds.zen = { date: parsed.date, file: parsed.name, rows: p.rows };
        var nAktif = p.rows.filter(function (x) { return /^aktif$/i.test(x.status || ''); }).length;
        notes.push('ZEN Tools: ' + p.rows.length + ' kontrak (' + nAktif + ' berstatus Aktif). Melengkapi judul, nilai setelah amandemen, sisa nilai & masa berlaku kontrak ME2M.');
      } else if (p.type === 'mb51') {
        if (/mb52|me3[nm]/i.test(parsed.name)) notes.push('⚠ Nama file "' + parsed.name + '" tidak sesuai isinya — isi file dikenali sebagai MB51 (pemakaian) dan diproses sebagai MB51. Sebaiknya beri nama mis. ' + parsed.date.slice(5, 7) + '.' + parsed.date.slice(8, 10) + '_ZMB51.XLSX');
        var cur51 = ds.mb51 || { files: [], agg: {}, min: null, max: null };
        var inPlant = {};
        p.plants.forEach(function (pl) { inPlant[pl] = 1; });
        // Periode (tanggal min s/d max) + plant yang ada di file baru menggantikan data lama;
        // data di luar periode itu tetap dipakai -> MB51 cukup ditarik periode terbaru saja.
        function covered(k) {
          if (k.length === 10) return k >= p.min && k <= p.max;
          return k + '-01' >= p.min && k + '-31' <= p.max; // data lama per bulan
        }
        Object.keys(cur51.agg).forEach(function (m) {
          var a = cur51.agg[m];
          Object.keys(a.p).forEach(function (pl) {
            if (!inPlant[pl]) return;
            Object.keys(a.p[pl]).forEach(function (k) { if (covered(k)) delete a.p[pl][k]; });
          });
        });
        Object.keys(p.agg).forEach(function (m) {
          var src = p.agg[m];
          var dst = cur51.agg[m] || (cur51.agg[m] = { d: src.d, u: src.u, p: {} });
          Object.keys(src.p).forEach(function (pl) {
            var dp = dst.p[pl] || (dst.p[pl] = {});
            Object.keys(src.p[pl]).forEach(function (k) { dp[k] = (dp[k] || 0) + src.p[pl][k]; });
          });
        });
        cur51.files = cur51.files.filter(function (f) { return f.name !== parsed.name; });
        cur51.files.push({ name: parsed.name, min: p.min, max: p.max, rows: p.rows });
        // Detail transaksi (Analisa Material): periode & plant file baru menggantikan detail lama
        if (p.det && p.det.rows) {
          var D = ds.mb51det || { m: {}, mt: {}, min: null, max: null, rows: 0 }, dp = {};
          p.det.plants.forEach(function (pl) { dp[pl] = 1; });
          var n = 0;
          Object.keys(D.m).forEach(function (mat) {
            D.m[mat] = D.m[mat].filter(function (x) { return !(dp[x[1]] && x[0] >= p.det.min && x[0] <= p.det.max); });
            if (!D.m[mat].length) delete D.m[mat];
          });
          Object.keys(p.det.m).forEach(function (mat) { D.m[mat] = (D.m[mat] || []).concat(p.det.m[mat]); });
          Object.keys(p.det.mt).forEach(function (k) { D.mt[k] = p.det.mt[k]; });
          Object.keys(D.m).forEach(function (mat) { n += D.m[mat].length; });
          D.rows = n;
          if (!D.min || p.det.min < D.min) D.min = p.det.min;
          if (!D.max || p.det.max > D.max) D.max = p.det.max;
          ds.mb51det = D;
          notes.push('Detail transaksi MB51 (semua movement type): ' + p.det.rows.toLocaleString('id-ID') + ' baris ' + p.det.min + ' s/d ' + p.det.max + ' — total ' + n.toLocaleString('id-ID') + ' baris untuk Analisa Material');
        }
        if (!cur51.min || p.min < cur51.min) cur51.min = p.min;
        if (!cur51.max || p.max > cur51.max) cur51.max = p.max;
        ds.mb51 = cur51;
        notes.push('Pemakaian MB51: ' + p.rows.toLocaleString('id-ID') + ' transaksi GI (' + p.min + ' s/d ' + p.max + ') digabung — total data ' + cur51.min + ' s/d ' + cur51.max);
      }
    });
    return notes;
  }

  // ---------- Bangun index ----------
  function build(ds, settings) {
    var today = todayStr();
    var mats = new Map();
    // Padanan KIMAP lama -> KIMAP baru (master dari Dashboard ROP): material lama & baru digabung jadi satu (kode baru)
    var KIM = (root.ROP_MASTER && root.ROP_MASTER.kimap) || {};
    function canon(code) { return KIM[code] || code; }
    function mat(code0) {
      var code = canon(code0);
      var o = mats.get(code);
      if (!o) {
        o = { m: code, d: '', u: '', st: {}, stv: {}, rows: [], oa: [], use: {}, alias: [] };
        mats.set(code, o);
      }
      if (code0 !== code && o.alias.indexOf(code0) < 0) o.alias.push(code0);
      return o;
    }
    var plantsAll = {}, plantDates = {};
    var home = settings.fields.filter(function (f) { return f.home; })[0] || settings.fields[0];
    var homePlants = home ? home.plants : [];

    if (ds.stock) {
      var activePl = activePlantsOf(settings);
      Object.keys(ds.stock.plants).forEach(function (pl) {
        if (!activePl[pl]) return;
        var P = ds.stock.plants[pl];
        plantsAll[pl] = 1; plantDates[pl] = P.date;
        P.rows.forEach(function (r) {
          if (!keepStockRow(r, homePlants)) return;
          var o = mat(r[1]), isNew = o.m === r[1];
          o.sap = true; // material dari ZMB52
          // deskripsi mengikuti MB52 (utamakan plant home & KIMAP baru)
          if (!o.d || (isNew && homePlants.indexOf(pl) >= 0) || (isNew && o.dOld)) { o.d = r[2] || o.d; o.u = r[6] || o.u; o.dOld = !isNew; }
          // valuation / batch: hanya ZNORMAL & ZSURPLUS (atau tanpa batch) dihitung sebagai stok; ZDAMAGE dll tampil tapi tidak dihitung
          var bt = String(r[4] || '').trim().toUpperCase();
          if (/^Z/.test(bt) && bt !== 'ZNORMAL' && bt !== 'ZSURPLUS') { o.stX = o.stX || {}; var xk = pl + '|' + bt; o.stX[xk] = (o.stX[xk] || 0) + r[5]; }
          else {
            o.st[pl] = (o.st[pl] || 0) + r[5];
            if (r[7] != null) o.stv[pl] = (o.stv[pl] || 0) + r[7];
          }
          o.rows.push({ plant: pl, sloc: r[3], batch: r[4], qty: r[5], uom: r[6], value: r[7], cur: r[8], transit: r[9], code: r[1] !== o.m ? r[1] : undefined });
        });
      });
    }

    var oaMap = new Map();
    function addLine(l) {
        var o = mat(l.m);
        if (!o.d) { o.d = l.d; o.u = l.u; }
        var line = Object.assign({ key: l.po + '/' + l.item, active: !l.ve || l.ve >= today }, l);
        line.pgRank = pgRank(l.pg); line.main = line.pgRank < 99;
        o.oa.push(line);
        var h = oaMap.get(l.po);
        if (!h) {
          h = { po: l.po, vendor: l.vendor, vendorCode: l.vendorCode, pg: l.pg, vs: l.vs, ve: l.ve, cur: l.cur,
            tgtHdr: l.tgtHdr, totalOpen: l.totalOpen, docDate: l.docDate, lines: [], active: line.active, main: line.main };
          oaMap.set(l.po, h);
        }
        if (l.ve && (!h.ve || l.ve > h.ve)) { h.ve = l.ve; h.active = h.ve >= today; }
        // Total open value & Target value adalah nilai header kontrak; di sebagian export item pertama tercatat 0 → pakai yang terbesar
        if ((l.totalOpen || 0) > (h.totalOpen || 0)) h.totalOpen = l.totalOpen;
        if ((l.tgtHdr || 0) > (h.tgtHdr || 0)) h.tgtHdr = l.tgtHdr;
        h.lines.push(line);
        return line;
    }
    if (ds.oa) ds.oa.rows.forEach(function (l) { if (!pgExcluded(l.pg)) addLine(l); });
    // Monitoring Kontrak Zona 7: lengkapi masa berlaku (termasuk amandemen), nilai & sisa nilai, judul pekerjaan;
    // kontrak/item yang tidak ada di ME2M ditambahkan dari sheet per OA.
    if (ds.z7 && ds.z7.rows) {
      var zItems = {};
      (ds.z7.items || []).forEach(function (it) { (zItems[it.po] = zItems[it.po] || []).push(it); });
      ds.z7.rows.forEach(function (z) {
        var h = oaMap.get(z.po);
        var have = {};
        if (h) h.lines.forEach(function (ln) { have[ln.m] = 1; });
        (zItems[z.po] || []).forEach(function (it) {
          if (have[it.m]) return;
          have[it.m] = 1;
          var ln = addLine({ po: z.po, item: it.item, m: it.m, d: it.d, u: it.u, price: it.price, cur: 'IDR', vs: z.vs || null, ve: z.ve || null,
            pg: (h && h.pg) || '', vendor: z.vendor || (h && h.vendor) || '', vendorCode: (h && h.vendorCode) || '', src: 'z7' });
          if (!ln.pg) { ln.pgRank = PG_MAIN.length; ln.main = true; }
          h = oaMap.get(z.po);
        });
        if (!h) return;
        h.z7 = z;
        if (z.title) h.title = z.title;
        if (!h.vendor && z.vendor) h.vendor = z.vendor;
        if (z.vs && !h.vs) h.vs = z.vs;
        if (z.ve) { h.ve = z.ve; h.active = z.ve >= today; }
        if (z.nilai) h.tgtHdr = z.nilai;
        if (z.sisa != null) h.totalOpen = z.sisa;
        else if (z.nilai && z.real != null) h.totalOpen = z.nilai - z.real;
        h.lines.forEach(function (ln) { if (h.ve && (!ln.ve || ln.ve < h.ve)) { ln.ve = h.ve; ln.active = h.ve >= today; } if (!ln.vs && z.vs) ln.vs = z.vs; });
        if (!h.main && h.lines.some(function (ln) { return ln.main; })) h.main = true;
      });
    }
    // ZEN Tools: masa berlaku diambil yang paling akhir (amandemen hanya memperpanjang);
    // nilai & sisa nilai mengikuti sumber yang tanggal datanya paling baru (ZEN Tools vs List Kontrak Zona 7).
    if (ds.zen && ds.zen.rows) {
      var zenNewer = !ds.z7 || (ds.zen.date || '') >= (ds.z7.date || '');
      ds.zen.rows.forEach(function (z) {
        var h = oaMap.get(z.po);
        if (!h) return;
        h.zen = z;
        if (z.title && (!h.title || zenNewer)) h.title = z.title;
        if ((!h.vendor || /^n\/a$/i.test(h.vendor)) && z.vendor) h.vendor = z.vendor;
        if (z.vs && !h.vs) h.vs = z.vs;
        if (z.ve && (!h.ve || z.ve > h.ve)) { h.ve = z.ve; h.active = z.ve >= today; }
        if (zenNewer || !(h.tgtHdr > 0)) {
          if (z.nilai) h.tgtHdr = z.nilai;
          if (z.sisa != null) h.totalOpen = z.sisa;
          if (z.cur && !h.cur) h.cur = z.cur;
        }
        h.lines.forEach(function (ln) { if (h.ve && (!ln.ve || ln.ve < h.ve)) { ln.ve = h.ve; ln.active = h.ve >= today; } });
      });
    }

    var mb51Max = ds.mb51 && ds.mb51.max ? ds.mb51.max.slice(0, 7) : null;
    if (ds.mb51) {
      Object.keys(ds.mb51.agg).forEach(function (m) {
        var a = ds.mb51.agg[m];
        var o = mat(m);
        o.sap = true; // material dari ZMB51
        if (!o.d) { o.d = a.d; o.u = a.u; }
        if (!o._useMerged && o.m === m && !Object.keys(o.use).length) { o.use = a.p; return; }
        // gabung pemakaian KIMAP lama + baru (salin agar data asli tidak berubah)
        if (!o._useMerged) { var cp = {}; Object.keys(o.use).forEach(function (pl) { cp[pl] = Object.assign({}, o.use[pl]); }); o.use = cp; o._useMerged = true; }
        Object.keys(a.p).forEach(function (pl) {
          var dst = o.use[pl] || (o.use[pl] = {});
          Object.keys(a.p[pl]).forEach(function (d) { dst[d] = (dst[d] || 0) + a.p[pl][d]; });
        });
      });
    }

    var dataYear = mb51Max ? +mb51Max.slice(0, 4) : new Date().getFullYear();
    var histYear = settings.historyYear || (dataYear - 1);
    var last12 = [];
    if (mb51Max) for (var i = 11; i >= 0; i--) last12.push(addMonths(mb51Max, -i));

    // Klasifikasi aging — Pedoman Pengelolaan Logistik SHU A7-009/PHE52000/2023-S9:
    // Fast = dipakai >=1x dalam 1 tahun; Moderate = maks. 1x dalam 2 tahun;
    // Slow = maks. 1x dalam 5 tahun; Deadstock = >5 tahun tanpa pemakaian.
    function monthsBetween(a, b) { return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)); }
    var mb51Span = mb51Max && ds.mb51.min ? monthsBetween(ds.mb51.min.slice(0, 7), mb51Max) : 0;
    function agingOf(hu) {
      if (!mb51Max) return null;
      var last = Object.keys(hu).filter(function (ym) { return hu[ym] > 0; }).sort().pop();
      if (!last) return mb51Span >= 60 ? 'DS' : null;
      var age = monthsBetween(last, mb51Max);
      if (age < 12) return 'FM';
      if (age < 24) return 'MM';
      if (age < 60) return 'SM';
      return 'DS';
    }
    var fieldPlantIdx = {};
    settings.fields.forEach(function (f, i) { f.plants.forEach(function (p) { fieldPlantIdx[p] = i; }); });

    var list = [];
    root.Search.beginIndex();
    mats.forEach(function (o) {
      o.ix = root.Search.prepare(o.m, o.d);
      if (o.alias && o.alias.length) o.ix.code = [o.m].concat(o.alias).join(' ').toUpperCase();
      // stok per field
      o.fs = settings.fields.map(function (f) {
        var q = 0, has = false;
        f.plants.forEach(function (p) { if (o.st[p] != null || plantsAll[p]) { q += o.st[p] || 0; has = true; } });
        return has ? q : null;
      });
      // stok di luar kolom utama (field lain + plant tak terdaftar)
      o.other = 0; o.otherPlants = [];
      Object.keys(o.st).forEach(function (p) {
        var fi = fieldPlantIdx[p];
        if ((fi == null || !settings.fields[fi].main) && o.st[p] > 0) { o.other += o.st[p]; o.otherPlants.push(p); }
      });
      // pemakaian di field home
      var hu = {};
      homePlants.forEach(function (p) {
        var u = o.use[p]; if (!u) return;
        Object.keys(u).forEach(function (k) { var ym = k.slice(0, 7); hu[ym] = (hu[ym] || 0) + u[k]; });
      });
      o.homeUse = hu;
      o.useY = {};
      Object.keys(hu).forEach(function (ym) { var y = ym.slice(0, 4); o.useY[y] = (o.useY[y] || 0) + hu[ym]; });
      o.spark = last12.map(function (ym) { return hu[ym] || 0; });
      o.avg12 = o.spark.reduce(function (a, b) { return a + b; }, 0) / 12;
      o.hist = o.useY[histYear] || 0;
      o.aging = agingOf(hu);
      o.lastUse = Object.keys(hu).filter(function (ym) { return hu[ym] > 0; }).sort().pop() || null;
      o.ytd = o.useY[dataYear] || 0;
      // kontrak: aktif dulu, lalu PG prioritas (8D1 > 875 > lainnya), lalu harga termurah
      o.oa.sort(function (a, b) {
        if (a.active !== b.active) return a.active ? -1 : 1;
        if (a.pgRank !== b.pgRank) return a.pgRank - b.pgRank;
        if (a.cur !== b.cur) return a.cur === 'IDR' ? -1 : 1;
        return a.price - b.price;
      });
      o.oaMain = o.oa.filter(function (l) { return l.main; });
      o.oaOther = o.oa.filter(function (l) { return !l.main; });
      // harga & kontrak yang ditampilkan hanya dari PG utama
      o.bestOA = o.oaMain.filter(function (l) { return l.active; })[0] || null;
      o.otherOA = o.oaOther.filter(function (l) { return l.active; })[0] || null;
      // harga rata-rata stok (MAP) dari nilai MB52
      var mq = 0, mv = 0;
      Object.keys(o.stv).forEach(function (p) { if (o.st[p] > 0) { mq += o.st[p]; mv += o.stv[p]; } });
      o.map = mq > 0 ? mv / mq : null;
      o.homeStock = o.fs[settings.fields.indexOf(home)] || 0;
      o.zoneStock = o.fs.reduce(function (a, b, i) { var f = settings.fields[i]; return a + (f === home || !f.main ? 0 : (b || 0)); }, 0);
      // Daftar material (Cari Material, dashboard) hanya dari ZMB52 & ZMB51; ME2M / kontrak hanya melengkapi harga & OA.
      // Material yang hanya ada di kontrak tetap disimpan untuk halaman Kontrak, tapi tidak tampil di daftar.
      o.oaOnly = !o.sap && !!(ds.stock || ds.mb51);
      if (!o.oaOnly) list.push(o);
    });

    // cari dengan KIMAP lama pun ketemu material (kode baru)
    var _get = mats.get.bind(mats), _has = mats.has.bind(mats);
    mats.get = function (k) { return _get(k) || (KIM[k] ? _get(KIM[k]) : undefined); };
    mats.has = function (k) { return _has(k) || (!!KIM[k] && _has(KIM[k])); };
    mats.canon = canon;
    return {
      mats: mats, list: list, oaMap: oaMap, plantsAll: Object.keys(plantsAll).sort(), plantDates: plantDates,
      home: home, homePlants: homePlants, homeDate: homePlants.map(function (p) { return plantDates[p]; }).filter(Boolean).sort().pop() || null,
      dataYear: dataYear, histYear: histYear, last12: last12, mb51Max: mb51Max, today: today,
      fieldOfPlant: function (p) { var i = fieldPlantIdx[p]; return i == null ? null : settings.fields[i]; }
    };
  }

  root.Model = { PG_MAIN: PG_MAIN, DEFAULT_SETTINGS: DEFAULT_SETTINGS, ingest: ingest, build: build, addMonths: addMonths };
})(this);
