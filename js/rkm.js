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
    var ui = { y: null, jenis: '', uk: '', sumur: '', st: '', cat: '', q: '', limit: 100, open: {}, thr: 50 };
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
        var sumur = {}; (r.rkmAlloc || []).forEach(function (a) { if (a.sumur) sumur[a.sumur] = 1; });
        out.push({ r: r, m: m, st: st, target: target, sisa: sisa, cover: cover, kurang: kurang, cat: r.sb ? (r.group || 'GENERAL') : 'GENERAL',
          price: r.price || 0, sumur: Object.keys(sumur), ix: (m + ' ' + (r.d || '')).toUpperCase() });
      });
      return { rows: out, qN: qN, cutY: cutY };
    }
    function rkmOf(x) { return ui.jenis === 'ABO' ? x.r.rkmAbo || 0 : ui.jenis === 'ABI' ? x.r.rkmAbi || 0 : x.r.rkm || 0; }
    function filtered(rows) {
      var q = ui.q.trim().toUpperCase().split(/\s+/).filter(Boolean);
      return rows.filter(function (x) {
        if (ui.jenis === 'ABO' && !(x.r.rkmAbo > 0)) return false;
        if (ui.jenis === 'ABI' && !(x.r.rkmAbi > 0)) return false;
        if (ui.uk && (x.r.rkmUk || []).indexOf(ui.uk) < 0) return false;
        if (ui.sumur && x.sumur.indexOf(ui.sumur) < 0) return false;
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
      var ys = years();
      if (!S.idx || !S.ds) { view.innerHTML = '<div class="card empty"><h3>Data belum ada</h3><p>Upload ZMB52, ZMB51 & RKM di menu <a href="#/data">Upload Database</a>.</div>'; return; }
      if (!ys.length) {
        view.innerHTML = '<div class="card empty"><h3>Data RKM belum diupload</h3><p>Upload file RKM (kolom Kode Material, Tahun, RKM Q1–Q4, Unit Kerja Pengusul, <b>Jenis RKM (ABO / ABI)</b> dan <b>Sumur / Pekerjaan</b> untuk ABI) di menu <a href="#/data">Upload Database</a>. Template ada di kartu RKM.</p></div>';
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
      var html = '<div class="toolbar rkm-filter">' +
        '<select class="select" data-rkm="y">' + ys.map(function (y) { return opt(y, 'RKM ' + y, ui.y); }).join('') + '</select>' +
        '<select class="select" data-rkm="jenis">' + opt('', 'ABO + ABI', ui.jenis) + opt('ABO', 'RKM ABO (operasi)', ui.jenis) + opt('ABI', 'RKM ABI / Project', ui.jenis) + '</select>' +
        '<select class="select" data-rkm="uk">' + opt('', 'Semua unit kerja', ui.uk) + Object.keys(uks).sort().map(function (u) { return opt(u, u, ui.uk); }).join('') + '</select>' +
        (hasAbi ? '<select class="select" data-rkm="sumur">' + opt('', 'Semua sumur (ABI)', ui.sumur) + Object.keys(sms).sort().map(function (u) { return opt(u, u, ui.sumur); }).join('') + '</select>' : '') +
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
      html += chartHtml(inR, P.qN);
      html += tableHtml(list, P, R);
      html += ukHtml(inR);
      if (hasAbi) html += sumurHtml(list.filter(function (x) { return x.r.rkmAbi > 0; }));
      view.innerHTML = html;
      bind(view);
    }

    function chartHtml(rows, qN) {
      var rk = [0, 0, 0, 0], re = [0, 0, 0, 0];
      rows.forEach(function (x) {
        var qs = ui.jenis === 'ABO' ? x.r.rkmQAbo : ui.jenis === 'ABI' ? x.r.rkmQAbi : x.r.rkmQ, sh = x.r.rkm > 0 ? rkmOf(x) / x.r.rkm : 0;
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
      var n = (x.r.rkmAlloc || []).length;
      return '<button class="rkm-abi" data-rkm-abi="' + esc(x.m) + '" title="Lihat alokasi sumur">ABI' + (n ? ' · ' + n + ' sumur' : '') + '</button>';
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
      return '<h5 style="margin-top:12px">Alokasi RKM ABI / Project</h5><table class="grid"><thead><tr><th>Sumur / pekerjaan</th><th class="num">Qty</th><th>Q1 · Q2 · Q3 · Q4</th><th>Unit kerja</th></tr></thead><tbody>' +
        al.map(function (a) { return '<tr><td><b>' + esc(a.sumur || '(sumur belum diisi)') + '</b></td><td class="num">' + q0(a.qty) + ' ' + u + '</td><td class="small">' + a.q.map(q0).join(' · ') + '</td><td class="small">' + esc(a.uk || '—') + '</td></tr>'; }).join('') + '</tbody></table>';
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
      d.innerHTML = '<div class="rkm-pop-h"><b>RKM ABI / Project ' + ui.y + '</b><button class="btn sm" data-act="rkm-pop-x" aria-label="Tutup">✕</button></div><div class="small muted" style="margin-bottom:6px">' + esc(r.d || m) + ' · total ABI ' + q0(r.rkmAbi) + ' ' + u + '</div>' +
        (al.length ? '<table class="grid"><thead><tr><th>Sumur / pekerjaan</th><th class="num">Qty</th><th>Unit kerja</th></tr></thead><tbody>' + al.map(function (a) { return '<tr><td><b>' + esc(a.sumur || '(belum diisi)') + '</b><div class="small muted">Q: ' + a.q.map(q0).join(' · ') + '</div></td><td class="num">' + q0(a.qty) + ' ' + u + '</td><td class="small">' + esc(a.uk || '—') + '</td></tr>'; }).join('') + '</tbody></table>'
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
            (r.rkmAlloc || []).map(function (a) { return (a.sumur || '-') + ': ' + a.qty; }).join('; ')]));
        });
        ws.getRow(1).font = { bold: true }; ws.views = [{ state: 'frozen', ySplit: 1 }]; ws.autoFilter = { from: 'A1', to: 'AA1' };
        ws.getColumn(18).numFmt = '0%'; [24, 25].forEach(function (c) { ws.getColumn(c).numFmt = '#,##0'; });
        var w2 = wb.addWorksheet('Alokasi ABI');
        w2.columns = [{ header: 'Sumur / pekerjaan', width: 30 }, { header: 'KIMAP', width: 15 }, { header: 'Deskripsi', width: 42 }, { header: 'Qty', width: 10 }, { header: 'UoM', width: 7 }, { header: 'Q1', width: 8 }, { header: 'Q2', width: 8 }, { header: 'Q3', width: 8 }, { header: 'Q4', width: 8 }, { header: 'Unit kerja', width: 22 }];
        list.forEach(function (x) { (x.r.rkmAlloc || []).forEach(function (a) { w2.addRow([a.sumur, x.m, x.r.d, a.qty, x.r.u].concat(a.q, [a.uk])); }); });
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
    return { render: render };
  };
})(typeof window !== 'undefined' ? window : this);
