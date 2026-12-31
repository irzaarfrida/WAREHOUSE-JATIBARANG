/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/* Monitoring RKM (Rencana Kebutuhan Material) — RKM ABO & ABI/Project vs realisasi pengeluaran (ZMB51),
 * kecukupan stok (ZMB52 − reservasi MB25 + PO outstanding), rekap unit kerja & alokasi sumur (ABI).
 * Data diambil dari perhitungan Re-Order Point (RopModule.buildYear). */
(function (root) {
  'use strict';
  root.RkmModule = function (ctx) {
    var S = ctx.S, esc = ctx.esc;
    var nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }), nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
    function q0(v) { v = +v || 0; return Math.abs(v) < 10 && v % 1 ? nf1.format(v) : nf0.format(v); }
    function rp(v) { v = +v || 0; var a = Math.abs(v); return 'Rp ' + (a >= 1e9 ? nf1.format(v / 1e9) + ' M' : a >= 1e6 ? nf1.format(v / 1e6) + ' jt' : nf0.format(v)); }
    var TKEY = 'rkm-thr';
    var ui = { y: null, jenis: '', uk: '', sumur: '', st: '', cat: '', q: '', limit: 100, open: {}, wOpen: {}, thr: 50 };
    // ---------- jadwal spud / target pekerjaan ABI (disimpan terenkripsi: data/rkm-jadwal.js) ----------
    var J = { w: {}, sent: {}, base: {} }, jLoaded = false, jLoading = null;
    var ST_W = { rencana: 'Rencana', spud: 'Sedang berjalan', selesai: 'Selesai', batal: 'Batal' };
    function loadJ(force) {
      if (jLoaded && !force) return Promise.resolve(J);
      if (jLoading && !force) return jLoading;
      jLoading = Promise.resolve(ctx.loadJadwal()).then(function (d) { J = Object.assign({ w: {}, sent: {}, base: {} }, d || {}); jLoaded = true; jLoading = null; return J; }).catch(function () { jLoading = null; jLoaded = true; return J; });
      return jLoading;
    }
    function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function daysTo(ds) { if (!ds) return null; return Math.round((Date.parse(ds + 'T00:00:00') - Date.parse(today() + 'T00:00:00')) / 864e5); }
    function fmtD(ds) { if (!ds) return '—'; var p = ds.split('-'); return +p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][+p[1] - 1] + ' ' + p[0]; }
    function hLabel(ds) { var n = daysTo(ds); if (n == null) return ''; return n > 0 ? 'H-' + n : n === 0 ? 'hari ini' : 'lewat ' + (-n) + ' hari'; }
    function jadwalTxt(name) { var w = J.w[name || ''] || {}; return w.spud ? fmtD(w.spud) + ' (' + hLabel(w.spud) + ')' + (w.status && w.status !== 'rencana' ? ' · ' + ST_W[w.status] : '') : '<span class="muted">jadwal belum diisi</span>'; }
    function saveWell(name, field, value, tipe, view) {
      if (!ctx.canEditSpud()) { ctx.toast('Hanya Owner / Co-Owner / akun dengan akses Edit jadwal spud', true); return; }
      ctx.saveJadwal(function (c) {
        c = Object.assign({ w: {}, sent: {}, base: {} }, c || {});
        var w = Object.assign({}, c.w[name] || {}); w[field] = value; w.tipe = tipe || w.tipe; w.by = ctx.user(); w.at = new Date().toISOString();
        c.w[name] = w; return c;
      }, 'Jadwal ABI ' + name + ': ' + field + ' = ' + (value || '-')).then(function (d) { J = Object.assign({ w: {}, sent: {}, base: {} }, d || {}); ctx.toast('Jadwal ' + name + ' disimpan'); render(view); })
        .catch(function (e) { ctx.toast('Gagal menyimpan jadwal: ' + e.message, true); });
    }
    // ---------- RKM ABI: alokasi sumur / proyek dengan stok bersama Zona 7 ----------
    // stok Zona 7 per material = tersedia home + W201/W204 (Jatibarang) atau W201/W202 (Tambun), sudah dikurangi O/S transaksi.
    // Alokasi dipenuhi berurutan dari tanggal eksekusi terdekat (sumur/proyek selesai / batal tidak dihitung). Qty RKM bisa disesuaikan (J.adj).
    function akey(t, w, m) { return t + '|' + w + '|' + m; }
    function zonaOf(r) { return Math.max(0, r.avail || 0) + Math.max(0, r.w201 || 0) + Math.max(0, r.w202 || 0); }
    function zonaTxt(r, P) { return esc(P.home) + ' ' + q0(r.avail) + ' · ' + esc(P.p2) + ' ' + q0(r.w201) + ' · ' + esc(P.p3) + ' ' + q0(r.w202); }
    function wellsAll(R) {
      var W = {}, adj = J.adj || {};
      Object.keys(R.byM).forEach(function (m) {
        var r = R.byM[m];
        (r.rkmAlloc || []).forEach(function (a) {
          var k = a.sumur || '(sumur belum diisi)', w = W[k] || (W[k] = { name: k, tipe: a.tipe, items: {}, uk: {} });
          var it = w.items[m] || (w.items[m] = { m: m, r: r, qty0: 0 }); it.qty0 += a.qty || 0;
          if (a.uk) w.uk[a.uk] = 1;
        });
      });
      Object.keys(adj).forEach(function (key) {
        var p = key.split('|'), t = p[0], wn = p[1], m = p.slice(2).join('|'), r = R.byM[m];
        if (!r || !wn) return;
        var w = W[wn] || (W[wn] = { name: wn, tipe: t, items: {}, uk: {} });
        var it = w.items[m] || (w.items[m] = { m: m, r: r, qty0: 0 }); it.adj = adj[key];
      });
      var list = Object.keys(W).map(function (k) {
        var w = W[k]; w.j = J.w[k] || {};
        w.items = Object.keys(w.items).map(function (m) { var it = w.items[m]; it.qty = it.adj ? +it.adj.qty || 0 : it.qty0; it.key = akey(w.tipe, w.name, m); return it; }).filter(function (it) { return it.qty > 0; });
        return w;
      }).filter(function (w) { return w.items.length; });
      var act = function (w) { return w.j.status !== 'selesai' && w.j.status !== 'batal'; };
      list.sort(function (a, b) { return (act(b) ? 1 : 0) - (act(a) ? 1 : 0) || (a.j.spud || '9999').localeCompare(b.j.spud || '9999') || a.name.localeCompare(b.name); });
      var pool = {}, tot = {};
      list.forEach(function (w) {
        var siap = 0, kur = 0, val = 0; w.active = act(w);
        w.items.forEach(function (it) {
          var m = it.m, r = it.r;
          if (pool[m] == null) pool[m] = zonaOf(r);
          val += it.qty * (r.price || 0);
          if (!w.active) { it.st = 'tutup'; it.st2 = 'tutup'; return; }
          tot[m] = (tot[m] || 0) + it.qty;
          var a1 = Math.min(it.qty, pool[m]); pool[m] -= a1;
          it.fromS = a1; it.fromP = 0; it.short = Math.max(0, Math.ceil(it.qty - a1));
          it.st = it.short > 0 ? 'kurang' : 'siap'; it.st2 = it.short <= 0 ? 'cukup' : a1 > 0 ? 'sebagian' : 'tidak';
          if (it.st === 'siap') siap++; else kur++;
        });
        w.siap = siap; w.po = 0; w.kurang = kur; w.val = val;
      });
      list.tot = tot;
      list.forEach(function (w) { w.items.forEach(function (it) { it.zona = zonaOf(it.r); it.alloc = tot[it.m] || 0; it.bebas = it.zona - it.alloc; }); });
      return list;
    }
    function wellsOf(R, tipe) { var all = wellsAll(R), out = all.filter(function (w) { return !tipe || w.tipe === tipe; }); out.tot = all.tot; return out; }
    var ST2 = { cukup: ['Stok cukup', 'ok'], sebagian: ['Stok sebagian', 'warn'], tidak: ['Stok tidak ada', 'bad'], tutup: ['—', 'muted'] };
    function lagiTxt(ds) { var n = daysTo(ds); if (n == null) return ''; if (n < 0) return 'lewat ' + (-n) + ' hari'; var b = Math.round(n / 30); return 'H-' + n + (b >= 1 ? ' · ' + b + ' bln lagi' : ''); }
    function selGet() { try { return JSON.parse(localStorage.getItem('rkm-psel') || '{}'); } catch (e) { return {}; } }
    function selSet(o) { try { localStorage.setItem('rkm-psel', JSON.stringify(o)); } catch (e) {} }
    function isSel(tipe, name) { var o = selGet(); return !(o[tipe] && o[tipe][name] === false); }
    function abiKpis(ws, tipe) {
      var mats = {}, short = {}, nOpen = 0, nHot = 0, nAdj = 0, nk = {};
      ws.forEach(function (w) {
        var n = daysTo(w.j.spud), hot = w.active && n != null && n >= 0 && n <= 62;
        nk[w.j.kerja || (tipe === 'SUR' ? 'project' : 'sumur')] = (nk[w.j.kerja || (tipe === 'SUR' ? 'project' : 'sumur')] || 0) + 1;
        w.items.forEach(function (it) { mats[it.m] = 1; if (it.bebas < 0) short[it.m] = 1; if (w.active && it.short > 0) nOpen++; if (hot) nHot++; if (it.adj) nAdj++; });
      });
      var k = function (l, v, s, c) { return '<div class="kpi rkm-kpi"><div class="k"' + (c ? ' style="color:' + c + '"' : '') + '>' + l + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>'; };
      return '<div class="kpis rkm-kpis">' + k('Material di RKM ' + (tipe === 'SUR' ? 'ABI Surface' : 'ABI Subsurface'), Object.keys(mats).length, ws.length + (tipe === 'SUR' ? ' project' : ' sumur')) +
        k('Sumur / project ABI', ws.length, Object.keys(nk).map(function (x) { return esc(x.toLowerCase()) + ' ' + nk[x]; }).join(' · ') || '—') +
        k('Stok zona kurang', Object.keys(short).length, 'material, alokasi &gt; stok zona', 'var(--bad)') +
        k('Alokasi belum tertutup stok', nOpen, 'baris RKM (sebagian / tidak ada)', 'var(--warn)') +
        k('Eksekusi ≤ 2 bulan', nHot, 'baris RKM, siapkan material') + k('RKM disesuaikan', nAdj, 'baris diubah dari file awal') + '</div>';
    }
    function wellsHtml(R, tipe) {
      var ws = wellsOf(R, tipe), can = ctx.canEditSpud(), isSub = tipe === 'SUB', P = R.P, canOrd = !!ctx.addOrder && ctx.canOrder();
      var nm = isSub ? 'sumur' : 'project';
      if (!ws.length) return '<div class="card card-pad muted" style="margin-bottom:14px">Belum ada alokasi ' + JN[tipe] + ' di RKM ' + ui.y + '. Isi kolom <b>Jenis RKM</b> = ' + (isSub ? 'ABI Subsurface' : 'ABI Surface') + ' dan <b>Sumur / Proyek</b> di file RKM, atau tambahkan lewat form di bawah.</div>' + formHtml(tipe, null);
      var sel = ws.filter(function (w) { return isSel(tipe, w.name); });
      var pick = '<div class="abi-pick"><h4>Pilih ' + nm + ' untuk ditampilkan <span class="small muted" style="font-weight:400">' + sel.length + ' dari ' + ws.length + ' dipilih</span><button class="lnk" data-abi-all="' + tipe + '">Pilih semua</button><button class="lnk" data-abi-none="' + tipe + '">Kosongkan</button></h4>' +
        '<input class="input" style="margin-top:10px;max-width:420px" data-abi-pq placeholder="Cari nama ' + nm + '">' +
        '<div class="abi-chips">' + ws.map(function (w) {
          var on = isSel(tipe, w.name);
          return '<label class="abi-chip' + (on ? ' on' : '') + '" data-abi-chip="' + esc(w.name.toUpperCase()) + '"><input type="checkbox" data-abi-pick="' + esc(w.name) + '" data-abi-t="' + tipe + '"' + (on ? ' checked' : '') + '> ' + esc(w.name) +
            ' <small>' + esc(w.j.kerja || (isSub ? 'Subsurface' : 'Surface')) + (w.j.spud ? ' · ' + (isSub ? 'spud ' + fmtD(w.j.spud) : fmtM(w.j.spud)) : '') + '</small></label>';
        }).join('') + '</div></div>';
      var cards = sel.map(function (w) {
        var n = daysTo(w.j.spud), hot = w.active && n != null && n >= 0 && n <= 62, wn = esc(w.name);
        var kerjaOpts = isSub ? ['', 'Drilling', 'Workover'] : ['', 'Flowline', 'Fasilitas', 'Lainnya'];
        var kerja = can ? '<select class="select sm" data-rkmw="kerja" data-rkmw-name="' + wn + '" data-rkmw-tipe="' + tipe + '">' + kerjaOpts.concat(w.j.kerja && kerjaOpts.indexOf(w.j.kerja) < 0 ? [w.j.kerja] : []).map(function (o) { return opt(o, o || 'Pekerjaan —', w.j.kerja || ''); }).join('') + '</select>' : '';
        var st = can ? '<select class="select sm" data-rkmw="status" data-rkmw-name="' + wn + '" data-rkmw-tipe="' + tipe + '">' + Object.keys(ST_W).map(function (k) { return opt(k, ST_W[k], w.j.status || 'rencana'); }).join('') + '</select>' : '<span class="rkm-st muted">' + ST_W[w.j.status || 'rencana'] + '</span>';
        var badge = !w.active ? '<span class="rkm-st muted">' + ST_W[w.j.status] + '</span>' : w.kurang ? '<span class="rkm-st bad">' + w.kurang + ' kurang stok</span>' : '<span class="rkm-st ok">Stok cukup</span>';
        var dateIn = function () {
          if (!can) return w.j.spud ? (isSub ? fmtD(w.j.spud) : fmtM(w.j.spud)) : '<span class="muted">—</span>';
          return isSub ? '<input class="input sm" type="date" data-rkmw="spud" data-rkmw-name="' + wn + '" data-rkmw-tipe="' + tipe + '" value="' + esc(w.j.spud || '') + '">'
            : '<input class="input sm" type="month" data-rkmw="spud" data-rkmw-mon="1" data-rkmw-name="' + wn + '" data-rkmw-tipe="' + tipe + '" value="' + esc((w.j.spud || '').slice(0, 7)) + '">';
        };
        var rows = w.items.map(function (it) {
          var r = it.r, u = esc(r.u || ''), s2 = ST2[it.st2] || ST2.tutup;
          return '<tr data-abi-row="' + esc((it.m + ' ' + (r.d || '')).toUpperCase()) + '"><td><div class="rkm-mat">' + esc(r.d || it.m) + '</div><div class="small muted mono">' + esc(it.m) + '</div>' +
            (it.bebas < 0 ? '<div class="abi-neg">stok zona kurang ' + q0(-it.bebas) + ' untuk semua alokasi</div>' : '') + '</td>' +
            '<td class="num" style="white-space:nowrap">' + (can ? '<input class="input sm abi-q" type="number" min="0" step="any" data-abi-q="' + esc(it.key) + '" data-abi-q0="' + it.qty0 + '" value="' + it.qty + '">' : q0(it.qty)) + ' ' + u +
            (it.adj ? '<div class="abi-adj">' + (it.qty0 ? 'disesuaikan dari ' + q0(it.qty0) + ' ' + u : 'ditambahkan di website') + '</div>' : '') + '</td>' +
            '<td>' + dateIn() + '<div class="small muted" style="margin-top:3px">' + (w.j.spud ? lagiTxt(w.j.spud) : 'jadwal belum diisi') + '</div></td>' +
            '<td class="abi-z">' + zonaTxt(r, P) + '<br><span class="muted">zona ' + q0(it.zona) + ' · bebas ' + q0(it.bebas) + '</span></td>' +
            '<td class="num">' + (it.st === 'tutup' ? '—' : q0(it.fromS) + ' / ' + q0(it.qty)) + '</td><td><span class="rkm-st ' + s2[1] + '">' + s2[0] + '</span></td>' +
            '<td class="right">' + (it.short > 0 && canOrd ? '<button class="btn sm primary" style="margin-bottom:4px" data-rkm-ord="' + esc(it.m) + '" data-qty="' + it.short + '">+ Call Order</button><br>' : '') +
            (can ? '<button class="abi-del" data-abi-del="' + esc(it.key) + '" data-abi-q0="' + it.qty0 + '">Hapus</button>' : '<a class="btn sm" href="#/rop-cek/' + encodeURIComponent(it.m) + '">Analisis</a>') + '</td></tr>';
        }).join('');
        return '<div class="abi-well"><div class="abi-well-h"><b>' + wn + '</b><span class="small muted">' + esc(w.j.kerja || (isSub ? 'Subsurface' : 'Surface')) + ' · ' + (w.j.spud ? (isSub ? 'spud ' + fmtD(w.j.spud) : 'eksekusi ' + fmtM(w.j.spud)) + ' (' + lagiTxt(w.j.spud) + ')' : 'jadwal belum diisi') +
          ' · ' + w.items.length + ' material' + (Object.keys(w.uk).length ? ' · ' + esc(Object.keys(w.uk).join(', ')) : '') + '</span>' + badge + (hot ? '<span class="abi-hot">eksekusi ≤ 2 bln</span>' : '') + '<span class="ctl">' + kerja + st + '</span></div>' +
          '<div class="card-pad" style="padding-top:10px"><input class="input sm" style="width:100%;margin-bottom:8px" data-abi-wq placeholder="Cari material / KIMAP di ' + wn + '">' +
          '<div class="table-wrap"><table class="grid"><thead><tr><th>Material</th><th class="num">Qty RKM</th><th>' + (isSub ? 'Perkiraan tanggal spud' : 'Perkiraan bulan eksekusi') + '</th><th>Stok zona 7 (tersedia)</th><th class="num">Tertutup stok</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div></div>';
      }).join('');
      return abiKpis(ws, tipe) + '<h3 style="margin:14px 0 10px">RKM ' + JN[tipe] + ' per ' + nm + '</h3>' +
        '<div class="small muted" style="margin:-4px 0 10px">Stok <b>Zona 7</b> = tersedia ' + esc(P.home) + ' + ' + esc(P.p2) + ' + ' + esc(P.p3) + ' (milik bersama, sudah dikurangi O/S transaksi). Alokasi dipenuhi berurutan dari ' + (isSub ? 'tanggal spud' : 'bulan eksekusi') + ' terdekat. ' +
        'RKM hanya informasi — tidak mengubah stok tersedia / ROP. ' + (can ? 'Qty, jadwal, pekerjaan &amp; status bisa diubah langsung (tersimpan untuk semua pengguna). ' : '') + 'Notifikasi Telegram topik <b>RKM / Spud</b> mulai H-30 bila ada material yang belum tertutup stok.</div>' +
        pick + (cards || '<div class="card card-pad muted" style="margin-bottom:14px">Belum ada ' + nm + ' yang dipilih — centang di atas untuk menampilkan.</div>') + formHtml(tipe, ws);
    }
    function fmtM(ds) { if (!ds) return '—'; var p = ds.split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][+p[1] - 1] + ' ' + p[0]; }
    function formHtml(tipe, ws) {
      if (!ctx.canEditSpud()) return '';
      var isSub = tipe === 'SUB';
      return '<div class="card card-pad" style="margin-bottom:14px"><h4 class="section-title" style="margin:0 0 4px">Tambah / kurangi RKM ' + (isSub ? 'ABI Subsurface' : 'ABI Surface') + '</h4>' +
        '<div class="small muted" style="margin-bottom:10px">Qty <b>positif</b> = tambah, <b>negatif</b> = kurangi dari qty sekarang. Hasil tidak boleh di bawah 0; baris yang menjadi 0 dihapus. Qty awal dari file tetap tercatat (“disesuaikan dari …”). Upload ulang file RKM tidak menghapus penyesuaian ini.</div>' +
        '<div class="abi-form" data-abi-form="' + tipe + '"><label>Kode material<input class="input sm" data-f="m" placeholder="KIMAP"></label>' +
        '<label>' + (isSub ? 'Sumur' : 'Project') + '<input class="input sm" data-f="w" list="abiWl' + tipe + '" placeholder="nama ' + (isSub ? 'sumur' : 'project') + '"><datalist id="abiWl' + tipe + '">' + (ws || []).map(function (w) { return '<option value="' + esc(w.name) + '">'; }).join('') + '</datalist></label>' +
        '<label>Qty (+ / −)<input class="input sm" type="number" step="any" data-f="q" placeholder="mis. 2 atau -1"></label>' +
        '<label>' + (isSub ? 'Tanggal spud (opsional)' : 'Bulan eksekusi (opsional)') + '<input class="input sm" type="' + (isSub ? 'date' : 'month') + '" data-f="d"></label>' +
        '<label>Pekerjaan (opsional)<input class="input sm" data-f="k" placeholder="' + (isSub ? 'Drilling / Workover' : 'Flowline / Fasilitas') + '"></label>' +
        '<button class="btn primary sm" data-abi-save="' + tipe + '">Simpan</button></div><div class="small" data-abi-err style="color:var(--bad);margin-top:6px"></div></div>';
    }
    function saveAdj(list, msg, view, extraW) {
      if (!ctx.canEditSpud()) { ctx.toast('Hanya Owner / Co-Owner / akun dengan akses Edit jadwal spud', true); return Promise.resolve(); }
      return ctx.saveJadwal(function (c) {
        c = Object.assign({ w: {}, sent: {}, base: {} }, c || {}); c.adj = c.adj || {};
        list.forEach(function (x) {
          if (x.qty === x.qty0 && x.qty > 0) delete c.adj[x.key];
          else c.adj[x.key] = { qty: x.qty, qty0: x.qty0, by: ctx.user(), at: new Date().toISOString() };
        });
        if (extraW) Object.keys(extraW).forEach(function (n) { c.w[n] = Object.assign({}, c.w[n] || {}, extraW[n], { by: ctx.user(), at: new Date().toISOString() }); });
        return c;
      }, msg).then(function (d) { J = Object.assign({ w: {}, sent: {}, base: {} }, d || {}); aCache = null; ctx.toast('RKM ABI disimpan'); render(view); })
        .catch(function (e) { ctx.toast('Gagal menyimpan RKM: ' + e.message, true); });
    }
    // lencana + popup ABI untuk daftar material (Notifikasi Re-Order Point)
    var aCache = null;
    function abiPop(m) {
      if (!jLoaded) loadJ();
      var R = ctx.rop().build(); if (!R || !R.byM[m]) return null;
      if (!aCache || aCache.R !== R || aCache.J !== J) aCache = { R: R, J: J, ws: wellsAll(R) };
      var r = R.byM[m], u = esc(r.u || ''), rows = [], n = 0, tot = 0, warn = false;
      aCache.ws.forEach(function (w) {
        w.items.forEach(function (it) {
          if (it.m !== m) return; n++; if (w.active) tot += it.qty;
          var s2 = ST2[it.st2] || ST2.tutup, isSub = w.tipe !== 'SUR';
          if (w.active && it.short > 0) warn = true;
          rows.push('<div class="row" style="margin-top:6px"><span>' + (isSub ? 'Subsurface' : 'Surface') + ' · ' + esc(w.j.kerja || '—') + ' · ' + esc(w.name) + '</span><b>' + q0(it.qty) + ' ' + u + '</b></div>' +
            '<div class="row"><span class="muted">' + (w.j.spud ? (isSub ? 'spud ' + fmtD(w.j.spud) : 'eksekusi ' + fmtM(w.j.spud)) + ' · ' + lagiTxt(w.j.spud) : 'jadwal belum diisi') + '</span><span class="muted">' + (it.adj && it.qty0 ? 'awal ' + q0(it.qty0) : '') + '</span></div>' +
            '<div style="font-weight:600;color:var(--' + (s2[1] === 'muted' ? 'muted' : s2[1]) + ')">' + s2[0] + '</div>');
        });
      });
      if (!n) return null;
      var z = zonaOf(r), bebas = z - tot;
      return { badge: '<span class="abi-badge">ABI ' + q0(tot) + ' · ' + n + (n > 1 ? ' alokasi' : ' alokasi') + (warn ? ' ⚠' : '') + '</span>',
        pop: '<b>Alokasi RKM ABI · ' + esc(r.d || m) + '</b>' + rows.join('') + '<hr><div class="row"><b>Total teralokasi</b><b>' + q0(tot) + ' ' + u + '</b></div>' +
          '<div class="row"><span>Stok zona 7 (' + zonaTxt(r, R.P) + ')</span><span>' + q0(z) + '</span></div><hr><div class="row"><b>Stok bebas zona</b><b style="color:' + (bebas < 0 ? 'var(--bad)' : 'var(--ok)') + '">' + q0(bebas) + ' ' + u + '</b></div>' +
          (bebas < 0 ? '<div style="color:var(--bad);font-weight:600;margin-top:4px">Stok zona kurang ' + q0(-bebas) + ' ' + u + ' untuk semua alokasi.</div>' : '') +
          '<div style="color:#6d28d9;font-weight:600;margin-top:6px">Material ini sudah dialokasikan. Koordinasikan dengan MIM sebelum dipakai untuk kebutuhan lain.</div>' };
    }

    // ---------- notifikasi Telegram (dijalankan saat website dibuka, oleh akun yang bisa menyimpan) ----------
    var lastNotify = 0, notifying = false;
    async function notify() {
      if (notifying || !ctx.canWrite() || !S.ds || !S.ds.rkm || Date.now() - lastNotify < 10 * 60e3) return null;
      notifying = true; lastNotify = Date.now();
      try {
        if (!(await ctx.tg().ready('rkm'))) return null;
        var R0 = ctx.rop().build(); if (!R0) return null;
        var cutY = +R0.cut.slice(0, 4), ys = years().filter(function (y) { return y >= cutY && y <= cutY + 1; });
        if (!ys.length) return null;
        await loadJ(true);
        // gabungkan sumur/proyek dari RKM tahun berjalan & tahun depan
        var W = {};
        ys.forEach(function (y) { var R = ctx.rop().buildYear(y); if (!R) return; wellsOf(R, '').forEach(function (w) { if (!W[w.name] || (W[w.name].items.length < w.items.length)) W[w.name] = w; }); });
        var spudDue = [], used = [], newBase = {}, home = R0.P.home, site = location.origin + location.pathname;
        Object.keys(W).forEach(function (k) {
          var w = W[k], n = daysTo(w.j.spud);
          // hanya bila ada material teralokasi yang belum tersedia di stok (kurang / masih menunggu PO)
          if (w.active && n != null && n >= 0 && n <= 30 && (w.kurang + w.po) > 0 && !J.sent['spud|' + k + '|' + w.j.spud]) spudDue.push(w);
        });
        // material teralokasi yang keluar (ZMB51) sejak pengecekan sebelumnya
        var byM = {};
        Object.keys(W).forEach(function (k) { var w = W[k]; if (!w.active) return; w.items.forEach(function (it) { (byM[it.m] = byM[it.m] || { r: it.r, wells: [] }).wells.push({ w: w, qty: it.qty }); }); });
        Object.keys(byM).forEach(function (m) {
          var ser = ctx.rop().series(m) || {}, ds = Object.keys(ser).filter(function (d) { return ser[d] > 0; }).sort(), last = ds[ds.length - 1] || '0';
          var base = J.base[m];
          if (base == null) { newBase[m] = last; return; }
          if (last > base) {
            var q = 0, first = null; ds.forEach(function (d) { if (d > base) { q += ser[d]; if (!first) first = d; } });
            if (q > 0) used.push({ m: m, r: byM[m].r, wells: byM[m].wells, q: q, from: first, to: last });
            newBase[m] = last;
          }
        });
        if (!spudDue.length && !used.length && !Object.keys(newBase).length) return { sent: 0 };
        // kunci di repo dulu (supaya 2 orang yang membuka web bersamaan tidak mengirim dobel)
        var sendSpud = [], sendUsed = [];
        var saved = await ctx.saveJadwal(function (c) {
          c = Object.assign({ w: {}, sent: {}, base: {} }, c || {});
          sendSpud = spudDue.filter(function (w) { return !c.sent['spud|' + w.name + '|' + w.j.spud]; });
          sendSpud.forEach(function (w) { c.sent['spud|' + w.name + '|' + w.j.spud] = new Date().toISOString(); });
          sendUsed = used.filter(function (x) { return c.base[x.m] == null || c.base[x.m] < x.to; });
          Object.keys(newBase).forEach(function (m) { if (c.base[m] == null || c.base[m] < newBase[m]) c.base[m] = newBase[m]; });
          return c;
        }, 'Notifikasi RKM: ' + spudDue.length + ' jadwal, ' + used.length + ' material keluar (' + ctx.user() + ')');
        J = Object.assign({ w: {}, sent: {}, base: {} }, saved || {});
        // format pesan mengikuti template di Pengaturan → Notifikasi Telegram → Template pesan
        var texts = await ctx.tg().rkmTexts({
          spud: sendSpud.map(function (w) {
            return { tipe: w.tipe, name: w.name, kerja: w.j.kerja, tanggal: fmtD(w.j.spud), hari: daysTo(w.j.spud), siap: w.siap, po: w.po, kurang: w.kurang,
              items: w.items.filter(function (it) { return it.st === 'kurang' || it.st === 'po'; }).map(function (it) { return { m: it.m, d: it.r.d, u: it.r.u, qty: it.qty, fromS: it.fromS, fromP: it.fromP, short: it.short }; }), total: w.items.length };
          }),
          used: sendUsed.map(function (x) {
            return { m: x.m, d: x.r.d, u: x.r.u, q: x.q, periode: fmtD(x.from) + (x.to !== x.from ? ' – ' + fmtD(x.to) : ''),
              wells: x.wells.map(function (o) { return o.w.name + ' ' + q0(o.qty) + (o.w.j.spud ? ' (' + fmtD(o.w.j.spud) + ')' : ''); }).join(', ') };
          })
        });
        if (!texts.length) return { sent: 0 };
        var res = await ctx.tg().sendTopic(texts, 'rkm');
        if (res && res.ok) ctx.toast('Telegram RKM: ' + (sendSpud.length ? sendSpud.length + ' jadwal' : '') + (sendSpud.length && sendUsed.length ? ', ' : '') + (sendUsed.length ? sendUsed.length + ' material keluar' : '') + ' dikirim ke ' + res.ok + ' penerima');
        return { sent: texts.length };
      } catch (e) { console.warn('rkm notify', e); return null; }
      finally { notifying = false; }
    }
    try { var t0 = +localStorage.getItem(TKEY); if (t0 > 0 && t0 <= 100) ui.thr = t0; } catch (e) {}
    var ST = {
      over: ['Melebihi RKM', 'bad', 1], lambat: ['Serapan lambat', 'warn', 2], nol: ['Belum diambil', 'muted', 3],
      ok: ['Sesuai rencana', 'ok', 4], jadwal: ['Belum jadwal', 'muted', 5], tanpa: ['Keluar tanpa RKM', 'ro', 6]
    };
    var CAT = { GENERAL: 'General', 'D&P': 'D&P', CHEMICAL: 'Chemical', OCTG: 'OCTG' };

    function years() {
      var ys = {};
      ((S.ds && S.ds.rkm && S.ds.rkm.rows) || []).forEach(function (x) { if (x.year) ys[x.year] = 1; });
      return Object.keys(ys).map(Number).sort();
    }
    // baris monitoring dari hasil perhitungan ROP untuk tahun y
    function prep(R, y) {
      var cutY = +R.cut.slice(0, 4), qN = y < cutY ? 4 : y > cutY ? 0 : Math.ceil(+R.cut.slice(5, 7) / 3);
      var thr = ui.thr / 100, out = [];
      Object.keys(R.byM).forEach(function (m) {
        var r = R.byM[m];
        if (!(r.rkm > 0) && !(r.ytd > 0)) return;
        var target = 0; for (var i = 0; i < qN; i++) target += r.rkmQ[i] || 0;
        var st;
        if (r.rkm > 0) {
          if (r.ytd > r.rkm * 1.0001) st = 'over';
          else if (!(r.ytd > 0)) st = target > 0 ? 'nol' : 'jadwal';
          else if (target > 0 && r.ytd < thr * target) st = 'lambat';
          else st = 'ok';
        } else st = 'tanpa';
        var sisa = Math.max(0, r.rkm - r.ytd), cover = (r.avail || 0) + (r.poOut || 0);
        var kurang = st === 'tanpa' ? 0 : Math.max(0, Math.ceil(sisa - Math.max(0, cover)));
        var sumur = {}; (r.rkmAlloc || []).forEach(function (a) { sumur[a.sumur || '(sumur belum diisi)'] = 1; });
        out.push({ r: r, m: m, st: st, target: target, sisa: sisa, cover: cover, kurang: kurang, cat: r.sb ? (r.group || 'GENERAL') : 'GENERAL',
          price: r.price || 0, sumur: Object.keys(sumur), ix: (m + ' ' + (r.d || '')).toUpperCase() });
      });
      return { rows: out, qN: qN, cutY: cutY };
    }
    var JN = { '': 'Semua', ABO: 'ABO (operasi)', SUB: 'ABI Subsurface (drilling / WO)', SUR: 'ABI Surface' };
    function rkmOf(x) { return ui.jenis === 'ABO' ? x.r.rkmAbo || 0 : ui.jenis === 'SUB' ? x.r.rkmAbiSub || 0 : ui.jenis === 'SUR' ? x.r.rkmAbiSur || 0 : x.r.rkm || 0; }
    function qOf(x) {
      if (ui.jenis === 'ABO') return x.r.rkmQAbo;
      if (ui.jenis === 'SUB' || ui.jenis === 'SUR') { var q = [0, 0, 0, 0]; (x.r.rkmAlloc || []).forEach(function (a) { if (a.tipe === ui.jenis) for (var i = 0; i < 4; i++) q[i] += a.q[i] || 0; }); return q; }
      return x.r.rkmQ;
    }
    function filtered(rows) {
      var q = ui.q.trim().toUpperCase().split(/\s+/).filter(Boolean);
      return rows.filter(function (x) {
        if (ui.jenis && !(rkmOf(x) > 0)) return false;
        if (ui.uk && (x.r.rkmUk || []).indexOf(ui.uk) < 0) return false;
        if (ui.sumur && !(x.r.rkmAlloc || []).some(function (a) { return (a.sumur || '(sumur belum diisi)') === ui.sumur && (!ui.jenis || ui.jenis === 'ABO' || a.tipe === ui.jenis); })) return false;
        if (ui.st && x.st !== ui.st) return false;
        if (ui.cat && x.cat !== ui.cat) return false;
        if (q.length && !q.every(function (w) { return x.ix.indexOf(w) >= 0; })) return false;
        return true;
      }).sort(function (a, b) { return ST[a.st][2] - ST[b.st][2] || (rkmOf(b) - b.r.ytd) * b.price - (rkmOf(a) - a.r.ytd) * a.price || a.m.localeCompare(b.m); });
    }
    function chip(st) { var s = ST[st]; return '<span class="rkm-st ' + s[1] + '">' + s[0] + '</span>'; }
    function bar(pct, cls) { return '<div class="rkm-bar"><span class="' + (cls || '') + '" style="width:' + Math.max(0, Math.min(100, pct)) + '%"></span></div>'; }
    function opt(v, label, cur) { return '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>'; }

    function render(view) {
      if (!jLoaded) { view.innerHTML = '<div class="card card-pad muted">Memuat jadwal…</div>'; loadJ().then(function () { if (ctx.route() === 'rkm') render(view); }); return; }
      var ys = years();
      if (!S.idx || !S.ds) { view.innerHTML = '<div class="card empty"><h3>Data belum ada</h3><p>Upload ZMB52, ZMB51 & RKM di menu <a href="#/data">Upload Database</a>.</div>'; return; }
      if (!ys.length) {
        view.innerHTML = '<div class="card empty"><h3>Data RKM belum diupload</h3><p>Upload file RKM (kolom Kode Material, Tahun, RKM Q1–Q4, Unit Kerja Pengusul, <b>Jenis RKM</b> (ABO / ABI Subsurface / ABI Surface) dan <b>Sumur / Proyek</b> untuk ABI) di menu <a href="#/data">Upload Database</a>. Template ada di kartu RKM.</p></div>';
        return;
      }
      var nowY = new Date().getFullYear();
      if (!ui.y || ys.indexOf(ui.y) < 0) ui.y = ys.indexOf(nowY) >= 0 ? nowY : ys[ys.length - 1];
      var R = ctx.rop().buildYear(ui.y);
      if (!R) { view.innerHTML = '<div class="card empty"><h3>Data pemakaian ZMB51 belum ada</h3><p>Realisasi RKM dihitung dari pengeluaran ZMB51. Upload ZMB51 dulu.</p></div>'; return; }
      var P = prep(R, ui.y), all = P.rows, list = filtered(all), home = R.P.home;
      var hasAbi = all.some(function (x) { return x.r.rkmAbi > 0; });
      // opsi filter
      var uks = {}, sms = {};
      all.forEach(function (x) { (x.r.rkmUk || []).forEach(function (u) { uks[u] = 1; }); x.sumur.forEach(function (s) { sms[s] = 1; }); });
      // KPI (mengikuti filter, nilai = qty × harga kontrak/MAP)
      var inR = list.filter(function (x) { return rkmOf(x) > 0; });
      var vR = 0, vReal = 0, vT = 0, cnt = {};
      inR.forEach(function (x) { var k = rkmOf(x), sh = x.r.rkm > 0 ? k / x.r.rkm : 0; vR += k * x.price; vReal += Math.min(x.r.ytd * sh, k) * x.price; vT += x.target * sh * x.price; });
      list.forEach(function (x) { cnt[x.st] = (cnt[x.st] || 0) + 1; });
      var pct = vR > 0 ? Math.round(vReal / vR * 100) : 0, pctT = vR > 0 ? Math.round(vT / vR * 100) : 0;
      var nK = list.filter(function (x) { return x.kurang > 0; }).length;
      function kpi(l, v, s, st) { return '<button class="kpi rkm-kpi' + (st && ui.st === st ? ' on' : '') + '"' + (st ? ' data-rkm-st="' + st + '"' : '') + '><div class="k">' + l + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></button>'; }
      var nJ = { ABO: 0, SUB: 0, SUR: 0 }; all.forEach(function (x) { if (x.r.rkmAbo > 0) nJ.ABO++; if (x.r.rkmAbiSub > 0) nJ.SUB++; if (x.r.rkmAbiSur > 0) nJ.SUR++; });
      var abiT = ui.jenis === 'SUB' || ui.jenis === 'SUR';
      var html = '<div class="rkm-tabs">' + Object.keys(JN).map(function (k) { return '<button class="rkm-tab' + (ui.jenis === k ? ' on' : '') + '" data-rkm-tab="' + k + '">' + JN[k] + (k ? ' <span class="n">' + nJ[k] + '</span>' : '') + '</button>'; }).join('') + '</div>' +
        '<div class="toolbar rkm-filter">' +
        '<select class="select" data-rkm="y">' + ys.map(function (y) { return opt(y, 'RKM ' + y, ui.y); }).join('') + '</select>' +

        '<select class="select" data-rkm="uk">' + opt('', 'Semua unit kerja', ui.uk) + Object.keys(uks).sort().map(function (u) { return opt(u, u, ui.uk); }).join('') + '</select>' +
        (hasAbi && ui.jenis !== 'ABO' ? '<select class="select" data-rkm="sumur">' + opt('', ui.jenis === 'SUR' ? 'Semua proyek' : 'Semua sumur / proyek', ui.sumur) + Object.keys(sms).sort().map(function (u) { return opt(u, u, ui.sumur); }).join('') + '</select>' : '') +
        '<select class="select" data-rkm="cat">' + opt('', 'Semua kategori', ui.cat) + Object.keys(CAT).map(function (k) { return opt(k, CAT[k], ui.cat); }).join('') + '</select>' +
        '<select class="select" data-rkm="st">' + opt('', 'Semua status', ui.st) + Object.keys(ST).map(function (k) { return opt(k, ST[k][0], ui.st); }).join('') + '</select>' +
        '<input class="input" data-rkm="q" placeholder="Cari material / KIMAP" value="' + esc(ui.q) + '" style="flex:1;min-width:160px">' +
        '<label class="small muted" title="Status Serapan lambat bila realisasi di bawah persentase ini dari target RKM s.d. quartal berjalan">Lambat &lt; <input class="input sm" type="number" min="5" max="100" step="5" data-rkm="thr" value="' + ui.thr + '" style="width:62px">%</label>' +
        '<button class="btn" data-act="rkm-xlsx">⬇ Excel</button></div>' +
        '<div class="small muted" style="margin:-4px 0 12px">Realisasi = pengeluaran ' + home + ' (ZMB51) tahun ' + ui.y + ' s.d. ' + esc(R.cut) + (P.qN ? ' · target RKM s.d. Q' + P.qN : '') + ' · nilai = qty × harga kontrak / MAP. Realisasi tidak dipisah ABO/ABI (gabungan). Klik kotak status untuk memfilter.</div>' +
        (abiT ? '' : '<div class="kpis rkm-kpis">' +
        kpi('Material di RKM', nf0.format(inR.length), rp(vR) + ' nilai RKM', '') +
        kpi('Serapan ' + ui.y, pct + '%', (P.qN ? 'target s.d. Q' + P.qN + ': ' + pctT + '%' : 'belum berjalan') + ' · kelebihan per item tidak dihitung', '') +
        kpi('<span style="color:var(--bad)">Melebihi RKM</span>', cnt.over || 0, 'kandidat revisi RKM', 'over') +
        kpi('<span style="color:var(--warn)">Serapan lambat</span>', cnt.lambat || 0, '&lt; ' + ui.thr + '% target berjalan', 'lambat') +
        kpi('Belum diambil', cnt.nol || 0, '0 keluar s.d. kini', 'nol') +
        kpi('<span style="color:var(--ro)">Keluar tanpa RKM</span>', cnt.tanpa || 0, 'di luar usulan', 'tanpa') +
        kpi('Stok + PO kurang', nK, 'untuk sisa RKM', '') + '</div>');
      if (abiT) html += wellsHtml(R, ui.jenis);
      else html += chartHtml(inR, P.qN);
      if (abiT) html += '<h3 style="margin:18px 0 10px">RKM vs realisasi — material ' + JN[ui.jenis] + '</h3>';
      html += tableHtml(list, P, R);
      html += ukHtml(inR);
      if (hasAbi && !ui.jenis) html += sumurHtml(list.filter(function (x) { return x.r.rkmAbi > 0; }));
      view.innerHTML = html;
      bind(view);
    }

    function chartHtml(rows, qN) {
      var rk = [0, 0, 0, 0], re = [0, 0, 0, 0];
      rows.forEach(function (x) {
        var qs = qOf(x), sh = x.r.rkm > 0 ? rkmOf(x) / x.r.rkm : 0;
        for (var i = 0; i < 4; i++) { rk[i] += (qs[i] || 0) * x.price; re[i] += (x.r.qReal[i] || 0) * sh * x.price; }
      });
      var mx = Math.max.apply(null, rk.concat(re).concat([1]));
      var cR = [], cE = [], a = 0, b = 0; for (var i = 0; i < 4; i++) { a += rk[i]; b += re[i]; cR.push(a); cE.push(b); }
      var cmx = Math.max(cR[3], cE[3], 1), W = 640, H = 170, base = 135, hh = 105;
      var bars = '', lab = '', lineR = [], lineE = [];
      for (var j = 0; j < 4; j++) {
        var x0 = 50 + j * 148, h1 = rk[j] / mx * hh, h2 = re[j] / mx * hh;
        bars += '<rect x="' + x0 + '" y="' + (base - h1) + '" width="40" height="' + h1 + '" rx="3" class="rkm-c-rkm"><title>RKM Q' + (j + 1) + ': ' + rp(rk[j]) + '</title></rect>' +
          '<rect x="' + (x0 + 44) + '" y="' + (base - h2) + '" width="40" height="' + h2 + '" rx="3" class="rkm-c-real' + (j + 1 > qN ? ' fut' : '') + '"><title>Realisasi Q' + (j + 1) + ': ' + rp(re[j]) + '</title></rect>';
        lab += '<text x="' + (x0 + 42) + '" y="' + (base + 16) + '" text-anchor="middle" class="rkm-c-t">Q' + (j + 1) + (j + 1 === qN ? ' (berjalan)' : '') + ' · ' + (rk[j] > 0 ? Math.round(re[j] / rk[j] * 100) + '%' : '—') + '</text>';
        lineR.push((x0 + 42) + ',' + (base - cR[j] / cmx * hh)); if (j < Math.max(qN, 0)) lineE.push((x0 + 42) + ',' + (base - cE[j] / cmx * hh));
      }
      return '<div class="card card-pad" style="margin:14px 0"><div class="rkm-c-head"><h4 class="section-title" style="margin:0">RKM vs realisasi per quartal (nilai)</h4>' +
        '<span class="small muted"><i class="rkm-dot rkm-c-rkm"></i> RKM <i class="rkm-dot rkm-c-real"></i> Realisasi <i class="rkm-dash"></i> kumulatif RKM <i class="rkm-dash real"></i> kumulatif realisasi</span></div>' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" class="rkm-chart" role="img" aria-label="RKM vs realisasi per quartal"><line x1="40" y1="' + base + '" x2="630" y2="' + base + '" class="rkm-c-axis"/>' + bars + lab +
        '<polyline points="' + lineR.join(' ') + '" class="rkm-c-lr"/>' + (lineE.length ? '<polyline points="' + lineE.join(' ') + '" class="rkm-c-le"/>' : '') + '</svg>' +
        '<div class="small muted">Total RKM ' + rp(cR[3]) + ' · realisasi ' + rp(cE[3]) + (cR[3] > 0 ? ' (' + Math.round(cE[3] / cR[3] * 100) + '%)' : '') + '</div></div>';
    }

    function abiBadge(x) {
      if (!(x.r.rkmAbi > 0)) return '';
      var al = x.r.rkmAlloc || [], ns = al.filter(function (a) { return a.tipe !== 'SUR'; }).length, nf = al.length - ns;
      return (ns ? '<button class="rkm-abi" data-rkm-abi="' + esc(x.m) + '" title="Lihat alokasi sumur">ABI Sub · ' + ns + ' sumur</button>' : '') +
        (nf ? '<button class="rkm-abi sur" data-rkm-abi="' + esc(x.m) + '" title="Lihat alokasi proyek">ABI Surface · ' + nf + '</button>' : '');
    }
    function tableHtml(list, P, R) {
      var u = function (x) { return esc(x.r.u || ''); }, canOrd = !!ctx.addOrder && ctx.canOrder();
      var rows = list.slice(0, ui.limit).map(function (x) {
        var r = x.r, k = rkmOf(x), pc = r.rkm > 0 ? Math.round(r.ytd / r.rkm * 100) : null, open = !!ui.open[x.m];
        return '<tr class="click' + (open ? ' rkm-open' : '') + '" data-rkm-m="' + esc(x.m) + '">' +
          '<td><div class="rkm-mat">' + esc(r.d || x.m) + '</div><div class="small muted"><span class="mono">' + esc(x.m) + '</span> · ' + CAT[x.cat] + ((r.rkmUk || []).length ? ' · ' + esc(r.rkmUk.join(', ')) : '') + '</div>' +
          '<div class="rkm-tags">' + (r.rkmAbo > 0 ? '<span class="rkm-abo">ABO</span>' : '') + abiBadge(x) + '</div></td>' +
          '<td class="num">' + (r.rkm > 0 ? q0(k) + ' ' + u(x) + (ui.jenis ? '' : (r.rkmAbo > 0 && r.rkmAbi > 0 ? '<div class="small muted">ABO ' + q0(r.rkmAbo) + ' · ABI ' + q0(r.rkmAbi) + '</div>' : '')) : '—') + '</td>' +
          '<td style="min-width:130px"><div class="small">' + q0(r.ytd) + (r.rkm > 0 ? ' / ' + q0(r.rkm) + ' · ' + pc + '%' : ' keluar') + '</div>' + bar(r.rkm > 0 ? pc : 100, x.st) + '</td>' +
          '<td class="num">' + (r.rkm > 0 ? q0(x.target) : '—') + '</td>' +
          '<td class="num' + (x.st === 'over' ? ' rkm-neg' : '') + '">' + (r.rkm > 0 ? q0(r.rkm - r.ytd) : '—') + '</td>' +
          '<td class="num' + (x.kurang > 0 ? ' rkm-neg' : '') + '" title="Stok tersedia (SAP − O/S) + PO outstanding">' + q0(x.cover) + '</td>' +
          '<td>' + chip(x.st) + (x.kurang > 0 ? '<div class="small" style="color:var(--bad);margin-top:3px">kurang ' + q0(x.kurang) + ' ' + u(x) + '</div>' : '') + '</td>' +
          '<td class="right" style="white-space:nowrap">' + (canOrd && x.kurang > 0 ? '<button class="btn sm primary" data-rkm-ord="' + esc(x.m) + '" data-qty="' + x.kurang + '">+ Call Order</button> ' : '') +
          '<a class="btn sm" href="#/rop-cek/' + encodeURIComponent(x.m) + '" title="Analisis Pergerakan Material">Analisis</a></td></tr>' +
          (open ? '<tr class="rkm-detail"><td colspan="8">' + detailHtml(x, P, R) + '</td></tr>' : '');
      }).join('');
      return '<div class="card" style="margin-bottom:14px"><div class="table-wrap"><table class="grid rkm-table"><thead><tr><th>Material</th><th class="num">RKM ' + ui.y + (ui.jenis ? ' ' + ui.jenis : '') + '</th><th>Realisasi vs RKM</th>' +
        '<th class="num">Target s.d. Q' + (P.qN || 0) + '</th><th class="num">Sisa RKM</th><th class="num">Stok + PO</th><th>Status</th><th class="right">Aksi</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="8" class="muted" style="text-align:center;padding:20px">Tidak ada material untuk filter ini.</td></tr>') + '</tbody></table></div>' +
        (list.length > ui.limit ? '<div class="toolbar" style="justify-content:center;padding:10px"><button class="btn" data-act="rkm-more">Tampilkan lebih banyak (' + (list.length - ui.limit) + ' lagi)</button></div>' : '') +
        '<div class="small muted" style="padding:8px 12px">' + list.length + ' material · klik baris untuk rincian per quartal, alokasi ABI & realisasi bulanan.</div></div>';
    }
    function detailHtml(x, P, R) {
      var r = x.r, u = esc(r.u || ''), y = ui.y;
      var qrows = [0, 1, 2, 3].map(function (i) {
        var rk = r.rkmQ[i] || 0, re = r.qReal[i] || 0;
        return '<tr' + (i + 1 === P.qN && y === P.cutY ? ' class="rop-qnow"' : '') + '><td>Q' + (i + 1) + '</td><td class="num">' + q0(r.rkmQAbo[i] || 0) + '</td><td class="num">' + q0(r.rkmQAbi[i] || 0) + '</td><td class="num"><b>' + q0(rk) + '</b></td><td class="num">' + q0(re) + '</td><td class="num">' + q0(rk - re) + '</td><td class="num">' + (rk > 0 ? Math.round(re / rk * 100) + '%' : '—') + '</td></tr>';
      }).join('');
      var ser = ctx.rop().series ? ctx.rop().series(x.m) : {}, mon = [];
      for (var mth = 1; mth <= 12; mth++) { var key = y + '-' + String(mth).padStart(2, '0'), t = 0; Object.keys(ser).forEach(function (d) { if (d.slice(0, 7) === key) t += ser[d]; }); mon.push(t); }
      var mx = Math.max.apply(null, mon.concat([1])), BL = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      var monHtml = '<div class="rkm-mon">' + mon.map(function (v, i) { return '<div title="' + BL[i] + ' ' + y + ': ' + q0(v) + ' ' + u + '"><span style="height:' + Math.round(v / mx * 48) + 'px"></span><small>' + BL[i] + '</small></div>'; }).join('') + '</div>';
      var res = (R.resList && R.resList[x.m]) || [];
      return '<div class="rkm-det-grid"><div><h5>RKM vs realisasi per quartal (' + u + ')</h5><table class="grid"><thead><tr><th>Q</th><th class="num">ABO</th><th class="num">ABI</th><th class="num">RKM</th><th class="num">Realisasi</th><th class="num">Sisa</th><th class="num">%</th></tr></thead><tbody>' + qrows +
        '<tr><td><b>Total</b></td><td class="num">' + q0(r.rkmAbo) + '</td><td class="num">' + q0(r.rkmAbi) + '</td><td class="num"><b>' + q0(r.rkm) + '</b></td><td class="num"><b>' + q0(r.ytd) + '</b></td><td class="num">' + q0(r.rkm - r.ytd) + '</td><td class="num">' + (r.rkm > 0 ? Math.round(r.ytd / r.rkm * 100) + '%' : '—') + '</td></tr></tbody></table></div>' +
        '<div><h5>Realisasi bulanan ' + y + '</h5>' + monHtml +
        '<table class="rop-kv" style="margin-top:8px"><tr><td>Stok aktual ' + R.P.home + '</td><td>' + q0(r.stock) + ' ' + u + '</td></tr><tr><td>Reservasi open (MB25)</td><td>' + q0(r.res) + ' ' + u + (res.length ? ' · ' + res.length + ' reservasi' : '') + '</td></tr>' +
        '<tr><td>PO outstanding</td><td>' + q0(r.poOut) + ' ' + u + '</td></tr><tr><td>Kontrak / OA</td><td>' + (r.oa ? esc(r.oa) + (r.vendor ? ' – ' + esc(r.vendor) : '') : '—') + '</td></tr>' +
        '<tr><td>Harga</td><td>' + (x.price ? rp(x.price) + ' / ' + u : '—') + '</td></tr></table></div></div>' + allocHtml(x);
    }
    function allocHtml(x) {
      var al = x.r.rkmAlloc || [], u = esc(x.r.u || '');
      if (!al.length) return '';
      return '<h5 style="margin-top:12px">Alokasi RKM ABI</h5><table class="grid"><thead><tr><th>Sumur / proyek</th><th>Jadwal</th><th class="num">Qty</th><th>Q1 · Q2 · Q3 · Q4</th><th>Unit kerja</th></tr></thead><tbody>' +
        al.map(function (a) { return '<tr><td><b>' + esc(a.sumur || '(sumur belum diisi)') + '</b> <span class="small muted">' + (a.tipe === 'SUR' ? 'Surface' : 'Subsurface') + '</span></td><td class="small">' + jadwalTxt(a.sumur) + '</td><td class="num">' + q0(a.qty) + ' ' + u + '</td><td class="small">' + a.q.map(q0).join(' · ') + '</td><td class="small">' + esc(a.uk || '—') + '</td></tr>'; }).join('') + '</tbody></table>';
    }

    function ukHtml(rows) {
      var g = {};
      rows.forEach(function (x) {
        var tot = x.r.rkm || 0, ukQ = x.r.rkmUkQ || {};
        Object.keys(ukQ).forEach(function (k) {
          var sh = tot > 0 ? ukQ[k] / tot : 0, a = g[k] || (g[k] = { n: 0, v: 0, re: 0, over: 0, lambat: 0, nol: 0 });
          a.n++; a.v += ukQ[k] * x.price; a.re += Math.min(x.r.ytd, tot) * sh * x.price;
          if (a[x.st] != null) a[x.st]++;
        });
      });
      var ks = Object.keys(g).sort(function (a, b) { return g[b].v - g[a].v; });
      if (!ks.length) return '';
      return '<div class="card card-pad" style="margin-bottom:14px"><h4 class="section-title">Rekap per unit kerja pengusul</h4><div class="table-wrap"><table class="grid"><thead><tr><th>Unit kerja</th><th class="num">Material</th><th class="num">Nilai RKM</th><th class="num">Nilai realisasi*</th><th style="min-width:160px">Serapan</th><th class="num">Melebihi</th><th class="num">Lambat</th><th class="num">Belum diambil</th></tr></thead><tbody>' +
        ks.map(function (k) { var a = g[k], p = a.v > 0 ? Math.round(a.re / a.v * 100) : 0; return '<tr class="click" data-rkm-uk="' + esc(k) + '"><td><b>' + esc(k) + '</b></td><td class="num">' + a.n + '</td><td class="num">' + rp(a.v) + '</td><td class="num">' + rp(a.re) + '</td><td>' + bar(p, p >= ui.thr ? 'ok' : 'lambat') + '<span class="small muted">' + p + '%</span></td><td class="num">' + (a.over || '') + '</td><td class="num">' + (a.lambat || '') + '</td><td class="num">' + (a.nol || '') + '</td></tr>'; }).join('') +
        '</tbody></table></div><div class="small muted" style="margin-top:6px">* Realisasi dibagi ke unit kerja sebanding porsi RKM-nya (ZMB51 tidak mencatat unit pengusul). Klik baris untuk memfilter.</div></div>';
    }
    function sumurHtml(rows) {
      var g = {};
      rows.forEach(function (x) {
        (x.r.rkmAlloc || []).forEach(function (a) {
          var k = a.sumur || '(sumur belum diisi)', s = g[k] || (g[k] = { items: [], v: 0 });
          s.items.push({ x: x, qty: a.qty }); s.v += a.qty * x.price;
        });
      });
      var ks = Object.keys(g).sort(function (a, b) { return g[b].v - g[a].v; });
      if (!ks.length) return '';
      return '<div class="card card-pad" style="margin-bottom:14px"><h4 class="section-title">Alokasi RKM ABI / Project per sumur</h4><div class="table-wrap"><table class="grid"><thead><tr><th>Sumur / pekerjaan</th><th class="num">Material</th><th class="num">Nilai alokasi</th><th>Material teralokasi</th></tr></thead><tbody>' +
        ks.map(function (k) {
          var s = g[k];
          return '<tr class="click" data-rkm-sumur="' + esc(k) + '"><td><b>' + esc(k) + '</b></td><td class="num">' + s.items.length + '</td><td class="num">' + rp(s.v) + '</td><td class="small">' +
            s.items.slice(0, 6).map(function (it) { return esc(it.x.r.d || it.x.m) + ' <b>' + q0(it.qty) + ' ' + esc(it.x.r.u || '') + '</b>'; }).join(' · ') + (s.items.length > 6 ? ' · +' + (s.items.length - 6) + ' lainnya' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }

    // popup alokasi sumur untuk material ABI
    function showPop(btn, m) {
      hidePop();
      var R = ctx.rop().buildYear(ui.y), r = R && R.byM[m]; if (!r) return;
      var u = esc(r.u || ''), al = r.rkmAlloc || [];
      var d = document.createElement('div'); d.id = 'rkmPop'; d.className = 'rkm-pop';
      d.innerHTML = '<div class="rkm-pop-h"><b>Alokasi RKM ABI ' + ui.y + '</b><button class="btn sm" data-act="rkm-pop-x" aria-label="Tutup">✕</button></div><div class="small muted" style="margin-bottom:6px">' + esc(r.d || m) + ' · total ABI ' + q0(r.rkmAbi) + ' ' + u + '</div>' +
        (al.length ? '<table class="grid"><thead><tr><th>Sumur / proyek</th><th class="num">Qty</th><th>Unit kerja</th></tr></thead><tbody>' + al.map(function (a) { return '<tr><td><b>' + esc(a.sumur || '(belum diisi)') + '</b> <span class="small muted">' + (a.tipe === 'SUR' ? 'Surface' : 'Subsurface') + '</span><div class="small muted">' + jadwalTxt(a.sumur) + ' · Q: ' + a.q.map(q0).join(' · ') + '</div></td><td class="num">' + q0(a.qty) + ' ' + u + '</td><td class="small">' + esc(a.uk || '—') + '</td></tr>'; }).join('') + '</tbody></table>'
          : '<div class="small muted">Belum ada sumur yang diisi di file RKM untuk material ini.</div>');
      document.body.appendChild(d);
      var b = btn.getBoundingClientRect(), w = Math.min(380, window.innerWidth - 16);
      d.style.width = w + 'px';
      d.style.left = Math.max(8, Math.min(window.scrollX + b.left, window.scrollX + window.innerWidth - w - 8)) + 'px';
      d.style.top = (window.scrollY + b.bottom + 6) + 'px';
    }
    function hidePop() { var p = document.getElementById('rkmPop'); if (p) p.remove(); }

    function exportXlsx() {
      var R = ctx.rop().buildYear(ui.y); if (!R) return;
      var P = prep(R, ui.y), list = filtered(P.rows);
      ctx.loadExcel().then(function (ExcelJS) {
        var wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Monitoring RKM ' + ui.y);
        ws.columns = [{ header: 'KIMAP', width: 15 }, { header: 'Deskripsi', width: 42 }, { header: 'UoM', width: 7 }, { header: 'Kategori', width: 10 }, { header: 'Unit kerja', width: 22 },
          { header: 'RKM ABO', width: 10 }, { header: 'RKM ABI', width: 10 }, { header: 'RKM total', width: 10 }, { header: 'RKM Q1', width: 9 }, { header: 'RKM Q2', width: 9 }, { header: 'RKM Q3', width: 9 }, { header: 'RKM Q4', width: 9 },
          { header: 'Real Q1', width: 9 }, { header: 'Real Q2', width: 9 }, { header: 'Real Q3', width: 9 }, { header: 'Real Q4', width: 9 }, { header: 'Realisasi', width: 10 }, { header: '% serapan', width: 10 },
          { header: 'Target s.d. Q' + P.qN, width: 12 }, { header: 'Sisa RKM', width: 10 }, { header: 'Stok tersedia', width: 12 }, { header: 'PO outstanding', width: 13 }, { header: 'Kurang', width: 9 },
          { header: 'Harga', width: 13 }, { header: 'Nilai RKM', width: 15 }, { header: 'Status', width: 18 }, { header: 'Alokasi sumur (ABI)', width: 40 }];
        list.forEach(function (x) {
          var r = x.r;
          ws.addRow([x.m, r.d, r.u, CAT[x.cat], (r.rkmUk || []).join(', '), r.rkmAbo, r.rkmAbi, r.rkm].concat(r.rkmQ, r.qReal, [r.ytd, r.rkm > 0 ? r.ytd / r.rkm : null, x.target, r.rkm - r.ytd, r.avail, r.poOut, x.kurang, x.price, r.rkm * x.price, ST[x.st][0],
            (r.rkmAlloc || []).map(function (a) { return (a.sumur || '-') + (a.tipe === 'SUR' ? ' [Surface]' : ' [Subsurface]') + ': ' + a.qty + (J.w[a.sumur] && J.w[a.sumur].spud ? ' (jadwal ' + J.w[a.sumur].spud + ')' : ''); }).join('; ')]));
        });
        ws.getRow(1).font = { bold: true }; ws.views = [{ state: 'frozen', ySplit: 1 }]; ws.autoFilter = { from: 'A1', to: 'AA1' };
        ws.getColumn(18).numFmt = '0%'; [24, 25].forEach(function (c) { ws.getColumn(c).numFmt = '#,##0'; });
        var w2 = wb.addWorksheet('Alokasi ABI');
        w2.columns = [{ header: 'Sumur / proyek', width: 30 }, { header: 'Jenis ABI', width: 12 }, { header: 'Pekerjaan', width: 11 }, { header: 'Est. spud / target', width: 16 }, { header: 'Status', width: 10 }, { header: 'KIMAP', width: 15 }, { header: 'Deskripsi', width: 42 }, { header: 'Qty', width: 10 }, { header: 'UoM', width: 7 }, { header: 'Q1', width: 8 }, { header: 'Q2', width: 8 }, { header: 'Q3', width: 8 }, { header: 'Q4', width: 8 }, { header: 'Unit kerja', width: 22 }];
        list.forEach(function (x) { (x.r.rkmAlloc || []).forEach(function (a) { var jw = J.w[a.sumur] || {}; w2.addRow([a.sumur, a.tipe === 'SUR' ? 'Surface' : 'Subsurface', jw.kerja || '', jw.spud || '', ST_W[jw.status || 'rencana'], x.m, x.r.d, a.qty, x.r.u].concat(a.q, [a.uk])); }); });
        w2.getRow(1).font = { bold: true };
        return wb.xlsx.writeBuffer();
      }).then(function (buf) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
        a.download = 'Monitoring RKM ' + ui.y + (ui.jenis ? ' ' + ui.jenis : '') + '.xlsx'; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      }).catch(function (e) { ctx.toast('Gagal export: ' + e.message, true); });
    }

    function bindAbi(view) {
      var R = null, getR = function () { return R || (R = ctx.rop().buildYear(ui.y)); };
      view.querySelectorAll('[data-abi-pick]').forEach(function (cb) {
        cb.addEventListener('change', function () { var o = selGet(), t = cb.getAttribute('data-abi-t'); o[t] = o[t] || {}; if (cb.checked) delete o[t][cb.getAttribute('data-abi-pick')]; else o[t][cb.getAttribute('data-abi-pick')] = false; selSet(o); render(view); });
      });
      view.querySelectorAll('[data-abi-all],[data-abi-none]').forEach(function (b) {
        b.addEventListener('click', function () {
          var all = b.hasAttribute('data-abi-all'), t = b.getAttribute(all ? 'data-abi-all' : 'data-abi-none'), o = selGet(); o[t] = {};
          if (!all) wellsOf(getR(), t).forEach(function (w) { o[t][w.name] = false; });
          selSet(o); render(view);
        });
      });
      var pq = view.querySelector('[data-abi-pq]');
      if (pq) pq.addEventListener('input', function () { var q = pq.value.trim().toUpperCase(); view.querySelectorAll('[data-abi-chip]').forEach(function (c) { c.style.display = !q || c.getAttribute('data-abi-chip').indexOf(q) >= 0 ? '' : 'none'; }); });
      view.querySelectorAll('[data-abi-wq]').forEach(function (inp) {
        inp.addEventListener('input', function () { var q = inp.value.trim().toUpperCase().split(/\s+/).filter(Boolean), box = inp.closest('.abi-well'); box.querySelectorAll('[data-abi-row]').forEach(function (tr) { var t = tr.getAttribute('data-abi-row'); tr.style.display = q.every(function (w) { return t.indexOf(w) >= 0; }) ? '' : 'none'; }); });
      });
      view.querySelectorAll('[data-abi-q]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          var v = +inp.value, q0v = +inp.getAttribute('data-abi-q0') || 0, key = inp.getAttribute('data-abi-q');
          if (!isFinite(v) || v < 0) { ctx.toast('Qty tidak boleh di bawah 0', true); render(view); return; }
          saveAdj([{ key: key, qty: v, qty0: q0v }], 'RKM ABI ' + key.split('|')[1] + ' ' + key.split('|').slice(2).join('|') + ': qty ' + v, view);
        });
      });
      view.querySelectorAll('[data-abi-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var key = b.getAttribute('data-abi-del'), p = key.split('|');
          if (!confirm('Hapus material ' + p.slice(2).join('|') + ' dari RKM ' + p[1] + '?\n(Qty dijadikan 0 — data file RKM tetap tercatat.)')) return;
          saveAdj([{ key: key, qty: 0, qty0: +b.getAttribute('data-abi-q0') || 0 }], 'RKM ABI ' + p[1] + ': hapus ' + p.slice(2).join('|'), view);
        });
      });
      view.querySelectorAll('[data-abi-save]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = b.getAttribute('data-abi-save'), f = b.closest('[data-abi-form]'), g = function (k) { return f.querySelector('[data-f="' + k + '"]').value.trim(); }, err = f.parentNode.querySelector('[data-abi-err]');
          var m = g('m').toUpperCase(), wn = g('w'), dq = +g('q'), dv = g('d'), kj = g('k'), Rr = getR();
          if (!m || !Rr.byM[m]) { err.textContent = 'Kode material ' + (m || '') + ' tidak ditemukan di data website (ZMB52 / ZMB51 / RKM).'; return; }
          if (!wn) { err.textContent = 'Isi nama ' + (t === 'SUB' ? 'sumur' : 'project') + '.'; return; }
          if (!dq || !isFinite(dq)) { err.textContent = 'Qty tidak boleh 0 / kosong.'; return; }
          var ws = wellsAll(Rr), w = ws.filter(function (x) { return x.name === wn; })[0];
          if (w && w.tipe !== t) { err.textContent = wn + ' sudah terdaftar sebagai ' + (w.tipe === 'SUR' ? 'ABI Surface' : 'ABI Subsurface') + '.'; return; }
          var it = w && w.items.filter(function (x) { return x.m === m; })[0], key = akey(t, wn, m);
          var a0 = (J.adj || {})[key], cur = it ? it.qty : a0 ? +a0.qty || 0 : 0, qty0 = it ? it.qty0 : a0 ? +a0.qty0 || 0 : 0;
          if (!it && !a0) { (Rr.byM[m].rkmAlloc || []).forEach(function (a) { if ((a.sumur || '') === wn) { cur += a.qty || 0; qty0 += a.qty || 0; } }); }
          var nq = cur + dq;
          if (nq < 0) { err.textContent = 'Hasil qty menjadi ' + q0(nq) + ' — tidak boleh di bawah 0 (qty sekarang ' + q0(cur) + ').'; return; }
          var xw = null; if (dv || kj) { xw = {}; xw[wn] = { tipe: t }; if (dv) xw[wn].spud = t === 'SUR' ? dv.slice(0, 7) + '-01' : dv; if (kj) xw[wn].kerja = kj; }
          var o = selGet(); if (o[t]) delete o[t][wn]; selSet(o);
          saveAdj([{ key: key, qty: nq, qty0: qty0 }], 'RKM ABI ' + wn + ' ' + m + ': ' + (dq > 0 ? '+' : '') + dq + ' → ' + nq, view, xw);
        });
      });
    }
    var bound = false;
    function bind(view) {
      view.querySelectorAll('[data-rkmw]').forEach(function (el) {
        el.addEventListener('change', function () { var v = el.value; if (el.getAttribute('data-rkmw-mon') && v) v = v.slice(0, 7) + '-01'; saveWell(el.getAttribute('data-rkmw-name'), el.getAttribute('data-rkmw'), v, el.getAttribute('data-rkmw-tipe'), view); });
      });
      view.querySelectorAll('[data-rkm]').forEach(function (el) {
        var k = el.getAttribute('data-rkm');
        el.addEventListener(k === 'q' ? 'input' : 'change', function () {
          var v = el.value;
          if (k === 'y') ui.y = +v; else if (k === 'thr') { ui.thr = Math.max(5, Math.min(100, +v || 50)); try { localStorage.setItem(TKEY, ui.thr); } catch (e) {} } else ui[k] = v;
          ui.limit = 100;
          if (k === 'q') { clearTimeout(ui._t); ui._t = setTimeout(function () { var pos = el.selectionStart; render(view); var n = view.querySelector('[data-rkm="q"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }, 250); }
          else render(view);
        });
      });
      bindAbi(view);
      if (bound) return; bound = true;
      document.addEventListener('click', function (e) {
        var t = e.target;
        if (!t.closest) return;
        if (t.closest('[data-act="rkm-pop-x"]')) { hidePop(); return; }
        var ab = t.closest('[data-rkm-abi]');
        if (ab) { e.preventDefault(); e.stopPropagation(); var cur = document.getElementById('rkmPop'); if (cur && cur.getAttribute('data-m') === ab.getAttribute('data-rkm-abi')) { hidePop(); return; } showPop(ab, ab.getAttribute('data-rkm-abi')); var pp = document.getElementById('rkmPop'); if (pp) pp.setAttribute('data-m', ab.getAttribute('data-rkm-abi')); return; }
        if (!t.closest('#rkmPop')) hidePop();
        if (ctx.route() !== 'rkm') return;
        var v = document.getElementById('view'); if (!v) return;
        var tb = t.closest('[data-rkm-tab]');
        if (tb) { ui.jenis = tb.getAttribute('data-rkm-tab'); ui.sumur = ''; ui.limit = 100; render(v); return; }
        var wo = t.closest('[data-rkmw-open]');
        if (wo && !t.closest('input,select,button,a')) { var wn = wo.getAttribute('data-rkmw-open'); ui.wOpen[wn] = !ui.wOpen[wn]; render(v); return; }
        var ks = t.closest('[data-rkm-st]');
        if (ks) { var s = ks.getAttribute('data-rkm-st'); ui.st = ui.st === s ? '' : s; ui.limit = 100; render(v); return; }
        if (t.closest('[data-act="rkm-xlsx"]')) { exportXlsx(); return; }
        if (t.closest('[data-act="rkm-more"]')) { ui.limit += 200; render(v); return; }
        var od = t.closest('[data-rkm-ord]');
        if (od) { ctx.addOrder(od.getAttribute('data-rkm-ord'), +od.getAttribute('data-qty')); return; }
        if (t.closest('a,button,input,select')) return;
        var uk = t.closest('[data-rkm-uk]'); if (uk) { ui.uk = ui.uk === uk.getAttribute('data-rkm-uk') ? '' : uk.getAttribute('data-rkm-uk'); render(v); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
        var sm = t.closest('[data-rkm-sumur]'); if (sm) { ui.sumur = ui.sumur === sm.getAttribute('data-rkm-sumur') ? '' : sm.getAttribute('data-rkm-sumur'); ui.jenis = 'ABI'; render(v); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
        var tr = t.closest('tr[data-rkm-m]'); if (tr) { var m = tr.getAttribute('data-rkm-m'); ui.open[m] = !ui.open[m]; render(v); }
      });
    }
    return { render: render, notify: notify, abiPop: abiPop };
  };
})(typeof window !== 'undefined' ? window : this);
