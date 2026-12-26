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
    // sumur / proyek ABI + ketersediaan material berurutan menurut tanggal (stok dialokasikan dulu ke yang paling awal)
    function wellsOf(R, tipe) {
      var W = {};
      Object.keys(R.byM).forEach(function (m) {
        var r = R.byM[m];
        (r.rkmAlloc || []).forEach(function (a) {
          if (tipe && a.tipe !== tipe) return;
          var k = a.sumur || '(sumur belum diisi)', w = W[k] || (W[k] = { name: k, tipe: a.tipe, items: {}, uk: {} });
          var it = w.items[m] || (w.items[m] = { m: m, r: r, qty: 0 }); it.qty += a.qty || 0;
          if (a.uk) w.uk[a.uk] = 1;
        });
      });
      var list = Object.keys(W).map(function (k) { var w = W[k]; w.j = J.w[k] || {}; w.items = Object.keys(w.items).map(function (m) { return w.items[m]; }); return w; });
      var act = function (w) { return w.j.status !== 'selesai' && w.j.status !== 'batal'; };
      list.sort(function (a, b) { return (act(b) ? 1 : 0) - (act(a) ? 1 : 0) || (a.j.spud || '9999').localeCompare(b.j.spud || '9999') || a.name.localeCompare(b.name); });
      var poolS = {}, poolP = {};
      list.forEach(function (w) {
        var siap = 0, po = 0, kur = 0, val = 0;
        w.items.forEach(function (it) {
          var m = it.m, r = it.r;
          if (poolS[m] == null) { poolS[m] = Math.max(0, r.avail || 0); poolP[m] = Math.max(0, r.poOut || 0); }
          val += it.qty * (r.price || 0);
          if (!act(w)) { it.st = 'tutup'; return; }
          var a1 = Math.min(it.qty, poolS[m]); poolS[m] -= a1;
          var a2 = Math.min(it.qty - a1, poolP[m]); poolP[m] -= a2;
          it.fromS = a1; it.fromP = a2; it.short = Math.max(0, Math.ceil(it.qty - a1 - a2));
          it.st = it.short > 0 ? 'kurang' : a2 > 0 ? 'po' : 'siap';
          if (it.st === 'siap') siap++; else if (it.st === 'po') po++; else kur++;
        });
        w.siap = siap; w.po = po; w.kurang = kur; w.val = val; w.active = act(w);
      });
      return list;
    }
    function wellsHtml(R, tipe) {
      var ws = wellsOf(R, tipe), can = ctx.canEditSpud(), isSub = tipe === 'SUB', u = function (it) { return esc(it.r.u || ''); };
      if (!ws.length) return '<div class="card card-pad muted" style="margin-bottom:14px">Belum ada alokasi ' + JN[tipe] + ' di RKM ' + ui.y + '. Isi kolom <b>Jenis RKM</b> = ' + (isSub ? 'ABI Subsurface' : 'ABI Surface') + ' dan <b>Sumur / Proyek</b> di file RKM.</div>';
      var IT = { siap: ['siap', 'ok'], po: ['tunggu PO', 'warn'], kurang: ['kurang', 'bad'], tutup: ['—', 'muted'] };
      var rows = ws.map(function (w) {
        var n = daysTo(w.j.spud), hot = w.active && n != null && n <= 30 && n >= 0, open = !!ui.wOpen[w.name], nm = esc(w.name);
        var kerjaOpts = isSub ? ['', 'Drilling', 'Workover'] : ['', 'Proyek'];
        var kerja = can ? '<select class="select sm" data-rkmw="kerja" data-rkmw-name="' + nm + '" data-rkmw-tipe="' + tipe + '">' + kerjaOpts.map(function (o) { return opt(o, o || '—', w.j.kerja || ''); }).join('') + '</select>' : esc(w.j.kerja || '—');
        var tgl = can ? '<input class="input sm" type="date" data-rkmw="spud" data-rkmw-name="' + nm + '" data-rkmw-tipe="' + tipe + '" value="' + esc(w.j.spud || '') + '">' : fmtD(w.j.spud);
        var st = can ? '<select class="select sm" data-rkmw="status" data-rkmw-name="' + nm + '" data-rkmw-tipe="' + tipe + '">' + Object.keys(ST_W).map(function (k) { return opt(k, ST_W[k], w.j.status || 'rencana'); }).join('') + '</select>' : ST_W[w.j.status || 'rencana'];
        var sum = w.active ? '<span class="rkm-st ok">✔ ' + w.siap + ' siap</span> ' + (w.po ? '<span class="rkm-st warn">' + w.po + ' tunggu PO</span> ' : '') + (w.kurang ? '<span class="rkm-st bad">' + w.kurang + ' kurang</span>' : '') : '<span class="rkm-st muted">' + ST_W[w.j.status] + '</span>';
        var det = '';
        if (open) {
          det = '<tr class="rkm-detail"><td colspan="7"><table class="grid"><thead><tr><th>Material</th><th class="num">Alokasi</th><th class="num">Dari stok</th><th class="num">Dari PO</th><th class="num">Kurang</th><th>Status</th><th class="right">Aksi</th></tr></thead><tbody>' +
            w.items.map(function (it) {
              var s2 = IT[it.st] || IT.tutup;
              return '<tr><td><div class="rkm-mat">' + esc(it.r.d || it.m) + '</div><div class="small muted mono">' + esc(it.m) + '</div></td><td class="num">' + q0(it.qty) + ' ' + u(it) + '</td><td class="num">' + (it.fromS != null ? q0(it.fromS) : '—') + '</td><td class="num">' + (it.fromP != null ? q0(it.fromP) : '—') + '</td>' +
                '<td class="num' + (it.short > 0 ? ' rkm-neg' : '') + '">' + (it.short ? q0(it.short) : '—') + '</td><td><span class="rkm-st ' + s2[1] + '">' + s2[0] + '</span></td>' +
                '<td class="right" style="white-space:nowrap">' + (it.short > 0 && ctx.canOrder() ? '<button class="btn sm primary" data-rkm-ord="' + esc(it.m) + '" data-qty="' + it.short + '">+ Call Order</button> ' : '') + '<a class="btn sm" href="#/rop-cek/' + encodeURIComponent(it.m) + '">Analisis</a></td></tr>';
            }).join('') + '</tbody></table><div class="small muted" style="margin-top:6px">Stok tersedia (aktual − reservasi MB25) dan PO outstanding dialokasikan berurutan ke ' + (isSub ? 'sumur' : 'proyek') + ' dengan tanggal paling awal. ' + (w.j.by ? 'Jadwal terakhir diubah ' + esc(w.j.by) + '.' : '') + '</div></td></tr>';
        }
        return '<tr class="click' + (open ? ' rkm-open' : '') + (hot ? ' rkm-hot' : '') + '" data-rkmw-open="' + nm + '"><td><b>' + nm + '</b><div class="small muted">' + esc(Object.keys(w.uk).join(', ') || '—') + ' · ' + w.items.length + ' material</div></td><td>' + kerja + '</td><td>' + tgl + '</td>' +
          '<td>' + (w.j.spud ? '<span class="' + (hot ? 'rkm-h hot' : 'rkm-h') + '">' + hLabel(w.j.spud) + '</span>' : '<span class="muted small">—</span>') + '</td><td>' + st + '</td><td>' + sum + '</td><td class="num">' + rp(w.val) + '</td></tr>' + det;
      }).join('');
      return '<div class="card" style="margin-bottom:14px"><div class="card-pad" style="padding-bottom:0"><h4 class="section-title" style="margin:0">' + (isSub ? 'Jadwal sumur — drilling &amp; workover' : 'Jadwal proyek surface') + '</h4>' +
        '<div class="small muted" style="margin:4px 0 8px">' + (can ? 'Tanggal ' + (isSub ? 'estimasi spud' : 'target pekerjaan') + ', jenis pekerjaan &amp; status bisa diubah langsung (tersimpan untuk semua pengguna). ' : '') + 'Notifikasi Telegram ke penerima topik <b>RKM / Spud</b>: H-30 sebelum ' + (isSub ? 'spud' : 'target') + ' dan saat material teralokasi keluar di ZMB51. Klik baris untuk rincian material.</div></div>' +
        '<div class="table-wrap"><table class="grid rkm-wells"><thead><tr><th>' + (isSub ? 'Sumur' : 'Proyek') + '</th><th>Pekerjaan</th><th>' + (isSub ? 'Est. spud' : 'Target') + '</th><th>Hitung mundur</th><th>Status</th><th>Ketersediaan material</th><th class="num">Nilai</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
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
          if (w.active && n != null && n >= 0 && n <= 30 && !J.sent['spud|' + k + '|' + w.j.spud]) spudDue.push(w);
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
        var texts = [];
        sendSpud.forEach(function (w) {
          var isSub = w.tipe !== 'SUR', n = daysTo(w.j.spud);
          var head = (isSub ? '🛢 <b>H-' + n + ' SPUD ' + esc((w.j.kerja || 'sumur').toUpperCase()) + '</b> — ' : '🏗 <b>H-' + n + ' TARGET PROYEK</b> — ') + '<b>' + esc(w.name) + '</b>\n' +
            (isSub ? 'Est. spud: ' : 'Target: ') + fmtD(w.j.spud) + ' · Warehouse ' + home + '\nMaterial teralokasi: ' + w.items.length + ' item — ✅ siap ' + w.siap + (w.po ? ' · 🟡 tunggu PO ' + w.po : '') + (w.kurang ? ' · 🔴 kurang ' + w.kurang : '') + '\n';
          var lines = w.items.map(function (it, i) {
            return (i + 1) + '. <b>' + esc(it.m) + '</b> ' + esc(String(it.r.d || '').slice(0, 44)) + '\n    alokasi ' + q0(it.qty) + ' ' + esc(it.r.u || '') + ' · stok ' + q0(it.fromS || 0) + (it.fromP ? ' · PO ' + q0(it.fromP) : '') + (it.short ? ' · <b>kurang ' + q0(it.short) + '</b>' : ' ✅');
          });
          var msg = head; lines.forEach(function (l) { if ((msg + '\n' + l).length > 3800) { texts.push(msg); msg = '<i>(lanjutan ' + esc(w.name) + ')</i>'; } msg += '\n' + l; });
          texts.push(msg + '\n\n🔗 <a href="' + site + '#/rkm">Buka Monitoring RKM</a>');
        });
        if (sendUsed.length) {
          var msg2 = '📦 <b>Material teralokasi ABI keluar</b> — Warehouse ' + home + '\n<i>ZMB51 tidak mencatat tujuan sumur — mohon dicek apakah dipakai untuk sumur/proyek berikut.</i>\n';
          sendUsed.forEach(function (x, i) {
            var l = '\n' + (i + 1) + '. <b>' + esc(x.m) + '</b> ' + esc(String(x.r.d || '').slice(0, 44)) + '\n    keluar ' + q0(x.q) + ' ' + esc(x.r.u || '') + ' (' + fmtD(x.from) + (x.to !== x.from ? ' – ' + fmtD(x.to) : '') + ')\n    teralokasi: ' +
              x.wells.map(function (o) { return esc(o.w.name) + ' ' + q0(o.qty) + (o.w.j.spud ? ' (' + fmtD(o.w.j.spud) + ')' : ''); }).join(', ');
            if ((msg2 + l).length > 3800) { texts.push(msg2); msg2 = '<i>(lanjutan)</i>'; }
            msg2 += l;
          });
          texts.push(msg2 + '\n\n🔗 <a href="' + site + '#/rkm">Buka Monitoring RKM</a>');
        }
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
        '<div class="kpis rkm-kpis">' +
        kpi('Material di RKM', nf0.format(inR.length), rp(vR) + ' nilai RKM', '') +
        kpi('Serapan ' + ui.y, pct + '%', (P.qN ? 'target s.d. Q' + P.qN + ': ' + pctT + '%' : 'belum berjalan') + ' · kelebihan per item tidak dihitung', '') +
        kpi('<span style="color:var(--bad)">Melebihi RKM</span>', cnt.over || 0, 'kandidat revisi RKM', 'over') +
        kpi('<span style="color:var(--warn)">Serapan lambat</span>', cnt.lambat || 0, '&lt; ' + ui.thr + '% target berjalan', 'lambat') +
        kpi('Belum diambil', cnt.nol || 0, '0 keluar s.d. kini', 'nol') +
        kpi('<span style="color:var(--ro)">Keluar tanpa RKM</span>', cnt.tanpa || 0, 'di luar usulan', 'tanpa') +
        kpi('Stok + PO kurang', nK, 'untuk sisa RKM', '') + '</div>';
      if (ui.jenis === 'SUB' || ui.jenis === 'SUR') html += wellsHtml(R, ui.jenis);
      html += chartHtml(inR, P.qN);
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
          '<td class="num' + (x.kurang > 0 ? ' rkm-neg' : '') + '" title="Stok tersedia (aktual − reservasi) + PO outstanding">' + q0(x.cover) + '</td>' +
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

    var bound = false;
    function bind(view) {
      view.querySelectorAll('[data-rkmw]').forEach(function (el) {
        el.addEventListener('change', function () { saveWell(el.getAttribute('data-rkmw-name'), el.getAttribute('data-rkmw'), el.value, el.getAttribute('data-rkmw-tipe'), view); });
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
    return { render: render, notify: notify };
  };
})(typeof window !== 'undefined' ? window : this);
