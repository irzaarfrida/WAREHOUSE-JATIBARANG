/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Re-Order Point W202 — versi web dari "Dashboard_ROP_Material_W202.xlsx".
 * - Material rutin W202 (fast moving tier 1/2): Safety Stock, ROP/Min, Max, status KRITIS / RE-ORDER / MENUNGGU PO / AMAN,
 *   qty to be order (dibatasi sisa nilai kontrak), opsi STO dari W201/W204.
 * - Material stok bersama Zona 7 (OCTG & chemical, master dari file Excel): PERLU PENGADAAN / BISA STO / MENUNGGU PO / CUKUP.
 * Sumber data (semua sudah ada di website): ZMB52 (stok W202/W201/W204), ZMB51 W202 (pemakaian), ME2M (PO outstanding & kontrak),
 * List Kontrak Zona 7 & ZEN Tools (delivery time, sisa nilai, masa berlaku).
 */
(function (root) {
  'use strict';
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  var DEFAULT_P = {
    sf: 1.65,        // safety factor (≈ service level 95%)
    op: 5,           // waktu order point (HK)
    hk: 21,          // hari kerja per bulan
    maxM: 3,         // Max = ROP + n bulan pemakaian
    dtDef: 30,       // delivery time default bila tanpa kontrak (HK)
    dtSB: 45,        // delivery time default pengadaan stok bersama (HK)
    ltSTO: 7,        // lead time STO antar plant (HK) — info
    home: 'W202', p2: 'W201', p3: 'W204',
    histStart: 2021  // tahun awal data histori
  };

  // Basis pemakaian per movement type: pengeluaran − pembatalannya (qty MB51 GI negatif, pembatalan positif)
  var BASIS = {
    all: { label: 'Semua pengeluaran', short: 'Semua (291+949+351)', mv: [291, 292, 949, 950, 351, 352] },
    '291': { label: 'ABO – Operasional', short: '291 ABO', mv: [291, 292] },
    '949': { label: 'ABI – Project / Investasi', short: '949 ABI', mv: [949, 950] },
    '351': { label: 'BAU – Bantuan antar unit', short: '351 BAU', mv: [351, 352] }
  };
  var FMB = {
    '291': { label: 'Pergerakan Material Operasional', short: 'Pergerakan Material Operasional (291)', mv: [291, 292] },
    '949': { label: 'Pergerakan Material Project / Investasi', short: 'Pergerakan Material Project (949)', mv: [949, 950] },
    '351': { label: 'Pergerakan Material BAU – Bantuan antar unit', short: 'Pergerakan Material BAU (351)', mv: [351, 352] },
    both: { label: 'Pergerakan Material gabungan', short: 'Pergerakan Material gabungan (291+949+351)', mv: [291, 292, 949, 950, 351, 352] }
  };
  var DEF_BASIS = { use: 'all', custom: [291, 949], fm: 'both' };
  var B_ORDER = ['all', '291', '949', '351'];  // urutan tampil (kunci angka di objek JS selalu terurut naik)
  function basisMv(cfg) {
    if (cfg.use === 'custom') { var o = []; (cfg.custom || []).forEach(function (g) { o.push(+g, +g + 1); }); return o.length ? o : BASIS.all.mv; }
    return (BASIS[cfg.use] || BASIS.all).mv;
  }
  function basisShort(cfg) { return cfg.use === 'custom' ? (cfg.custom || []).join('+') + ' (pilih sendiri)' : (BASIS[cfg.use] || BASIS.all).short; }

  // ---------- util tanggal (semantik EDATE Excel) ----------
  function ymd(y, m, d) { return y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d; }
  function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function edate(s, n) {
    var y = +s.slice(0, 4), m = +s.slice(5, 7) + n, d = +s.slice(8, 10);
    while (m < 1) { m += 12; y--; }
    while (m > 12) { m -= 12; y++; }
    return ymd(y, m, Math.min(d, dim(y, m)));
  }
  function addDays(s, n) { var t = new Date(s + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5); }
  function stdev(a) {
    var n = a.length; if (n < 2) return 0;
    var m = a.reduce(function (s, x) { return s + x; }, 0) / n;
    return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (n - 1));
  }
  // Klasifikasi material stok bersama Zona 7 (selain master Excel): Drilling & Production, OCTG, Chemical.
  // Selain itu = General Material (gen mat).
  var RX_DP = /^(REDRESS|PCKR|PACKER|RUBBER,PACKER|ELEMENT,PACKER|PLUG\b|PLUG,|NIPPLE,(LANDING|SEAT|NO-GO|NOGO)|DOOR,SLDNG|SLEEVE,(SLDNG|SLIDING)|SLIDING|ROD,(SUCKER|POLISH|PONY)|PONY ROD|POLISHED ROD|COUPLING,SUCKER|PUMP,(SUCKER|ROD|SUB|ESP|INSERT|TUBING|PCP|SRP)|ESP\b|ANCHOR,(TBG|TUBING)|TBG ANCHOR|TUBING ANCHOR|SEAL ASSY|SEAL,BORE|ON-OFF|ON OFF|BLAST JOINT|MANDREL|VALVE,(GAS LIFT|STANDING|TRAVELING|SSSV|SAFETY,SUBSURFACE)|GLV\b|SSSV|PERFORAT|GUN,PERF|BIT,|BIT\b|SCRAPER|LINER HANGER|HANGER,(LINER|TBG|TUBING|CSG|CASING)|RETAINER|BRIDGE PLUG|FLOAT,|COLLAR,FLOAT|SHOE,(FLOAT|GUIDE|CSG|CASING)|CENTRALIZER|STABILIZER|WIPER PLUG|JAR,|SUB,(XOVER|CROSSOVER|BIT|LIFT|SAVER|PUMP)|XOVER|X-OVER|CROSSOVER|WIRELINE|BARREL,PUMP|PLUNGER|SEATING|CAGE,(BALL|VALVE)|BALL AND SEAT|ROD GUIDE|ROD,GUIDE|TUBING HEAD|TBG HEAD|CASING HEAD|CSG HEAD|WELLHEAD|WH,|CHRISTMAS TREE|X-MAS|XMAS|STUFFING BOX|BOP|ROTATING HEAD|DRILL ?(BIT|PIPE|COLLAR|STRING)|DRILLING|SPEAR|OVERSHOT|FISHING|MILL,|JUNK|PCKR,|BHA)/;
  // istilah Drilling & Production di posisi mana pun pada deskripsi (wellhead / X-mas tree / BOP / downhole / artificial lift)
  var RX_DP2 = /(^|[^A-Z0-9])(XTREE|XTRE|X-TREE|X TREE|XMAS|X-MAS|X MAS|CHRISTMAS|WELLHEAD|WELL HEAD|WH|BOP|BPV|CHOKE|SWAB|PACKER|PCKR|SUCKER|SLDNG|DOWNHOLE|DHSV|SSSV|PSL ?[1-4]|API ?6A|ESP|PCP|TBG HANGER|TUBING HANGER|CSG HANGER|CASING HANGER|TBG HEAD|TUBING HEAD|CSG HEAD|CASING HEAD|WIRELINE|SLICKLINE|WORKOVER|DRILLING|GAS LIFT|LANDING NIPPLE|STUFFING BOX|POLISHED ROD|PUMPING UNIT|HORSE ?HEAD|PDC|TBGXO|CSGXO|TBG XO|SSD|SLIDING SIDE DOOR|BLAST JOINT|JOINT,BLAST|ON-OFF TOOL|TUBING ANCHOR|TBG ANCHOR|BRIDGE PLUG|CEMENT RETAINER|FLOAT SHOE|FLOAT COLLAR|LINER HANGER|ROLLER CONE|TRICONE|ROCK BIT|DRILL BIT|BIT,DRILL|MATA BOR|MATABOR|HANGER|HANGER,PIPE|PIPE HANGER)([^A-Z0-9]|$)/;
  var RX_OCTG = /(^|[^A-Z])(PIPE|TUBING|TBG|PUP JOINT|PUP JNT|PJOINT|P\.JOINT|CSG|CASING|OCTG)([^A-Z]|$)/;
  var RX_CHEM = /^(CHEM|CHEMICAL)|(^|[^A-Z])(INHIBITOR|DEMULSIFIER|BIOCIDE|SURFACTANT|SCALE INHIB|PARAFFIN|CORR INHIB|DEFOAMER|FLOCCULANT|COAGULANT|H2S SCAVENGER|SCAVENGER|POUR POINT|SOLVENT|ACID|KCL|POTASSIUM CHLORIDE|CALCIUM CHLORIDE|SODIUM CHLORIDE|BENTONITE|BARITE|POLYMER|ALUMINIUM SULFATE|ALUMINUM SULFATE|CAUSTIC|SODA ASH|LIME|METHANOL|GLYCOL|CEMENT)([^A-Z]|$)/;
  function classify(desc) {
    var d = String(desc || '').toUpperCase().trim();
    if (!d) return null;
    if (RX_CHEM.test(d)) return 'CHEMICAL';
    if (RX_DP.test(d) || RX_DP2.test(d) || /^(SEAL,(WH|TBG|TUBING|CSG|CASING)|CUP,(TBG )?SWAB|SWAB)/.test(d)) {
      return 'D&P';
    }
    var noun = d.split(',')[0].trim();
    if (/(^|[^A-Z])OCTG([^A-Z]|$)/.test(d) || (/^(PIPE|TUBING|TBG|CSG|CASING|PUP JOINT|PUP JNT|PJOINT|P\.JOINT)\b/.test(noun) && !/SS ?316|SS ?304|INSTR|STAINLESS/.test(d))) return 'OCTG';
    return null;
  }
  function roundup(x) { return x > 0 ? Math.ceil(x - 1e-9) : Math.floor(x + 1e-9); }

  /*
   * input = {
   *   gi:    { mat: { 'yyyy-mm-dd': qty } }            — pengeluaran W202 (sudah digabung padanan KIMAP)
   *   stock: { mat: { W202: q, W201: q, W204: q } }     — stok unrestricted
   *   info:  { mat: { d, u, map } }                      — deskripsi, satuan, harga rata-rata MB52
   *   pos:   [ { po, item, m, date, qty, open, price, vendor, oa } ] — PO W202
   *   contract: function (mat) -> { oa, vendor, dt, sisa, ve, price, title } | null
   *   res:   { mat: qty }                                — reservasi open (opsional)
   *   sb:    { mat: [kelompok, plantBerlaku, dt, harga] } — master stok bersama
   *   year:  tahun dashboard (opsional)
   * }
   */
  /*
   * Perhitungan material rutin (General Material) — dipakai compute() dan pratinjau "Adjust perhitungan".
   * b = data dasar material, a = penyesuaian per material (boleh null), P = parameter umum.
   *   G  rata-rata pemakaian / bulan = total 24 bulan basis ÷ 24      (basis STATIS / BERJALAN, otomatis = tertinggi)
   *   H  std dev pemakaian bulanan (basis yang sama)
   *   M  delivery time (HK) = kontrak / default;  N = lead time = M + order point (HK)
   *   SS = SF × H × √(N ÷ HK per bulan)
   *   ROP/Min = ⌈SS + G ÷ HK per bulan × N⌉
   *   Max = ⌈ROP + G × bulan cover⌉
   *   Status: tersedia ≥ ROP → AMAN · tersedia + PO ≥ ROP → MENUNGGU PO · tersedia < SS → KRITIS · selain itu RE-ORDER
   *   Qty to be order = Max − (tersedia + PO), dibatasi sisa nilai kontrak ÷ harga, lalu dibulatkan ke atas ke kelipatan order
   */
  // Perhitungan D&P · Chemical · OCTG (stok bersama) — b: input material, a: penyesuaian (boleh null)
  function calcSB(b, a, P) {
    a = a || {}; var num = function (v) { return v === '' || v == null || !isFinite(+v) ? null : +v; };
    var used = {}, nn = function (k) { var v = num(a[k]); if (v != null) used[k] = v; return v; };
    var bs = a.basis === 'STATIS' || a.basis === 'BERJALAN' ? a.basis : null; if (bs) used.basis = bs;
    var G = nn('avg'); if (G == null) G = bs ? (bs === 'BERJALAN' ? b.avgR : b.avgS) : Math.max(b.avgS, b.avgR);
    var H = nn('sd'); if (H == null) H = (bs || b.basis) === 'BERJALAN' ? b.sdR : b.sdS;
    var sf = nn('sf'), op = nn('op'), maxM = nn('maxM'), dt = nn('dt');
    if (sf == null) sf = P.sf; if (op == null) op = P.op; if (maxM == null) maxM = P.maxM; if (dt == null) dt = b.dt;
    var N = dt + op, X = G / P.hk * N;
    var SS = nn('ss'); if (SS == null) SS = sf * H * Math.sqrt(N / P.hk);
    var RO = nn('rop'); if (RO == null) RO = roundup(SS + X);
    var MX = nn('max'); if (MX == null) MX = roundup(RO + G * maxM);
    var W = b.W, AT = b.AT, oth = Math.max(b.w201, b.w202);
    var st = G === 0 ? 'TIDAK DIPAKAI' : W >= RO ? 'CUKUP' : AT >= RO ? 'MENUNGGU PO' : oth > 0 ? 'BISA STO' : 'PERLU PENGADAAN';
    var sto = st === 'BISA STO' ? Math.min(Math.max(0, MX - AT), oth) : 0;
    var proc = st === 'BISA STO' || st === 'PERLU PENGADAAN' ? Math.max(0, MX - AT - sto) : 0;
    var q = nn('qty'); if (q != null && (st === 'BISA STO' || st === 'PERLU PENGADAAN')) proc = Math.max(0, q);
    var lot = nn('lot'); if (lot > 0 && proc > 0) proc = Math.ceil(proc / lot) * lot;
    if (a.maxNote && String(a.maxNote).trim()) used.maxNote = String(a.maxNote).trim();
    return { rAvg: G, rSd: H, rDt: dt, rLt: N, rLtStock: X, rSs: SS, rRop: RO, rMax: MX, rStatus: st, stoQty: sto, qtyOrder: proc, valOrder: proc * (b.price || 0),
      lvl: G === 0 ? '' : W >= RO ? 'AMAN' : AT >= RO ? 'MENUNGGU PO' : W < SS ? 'KRITIS' : 'RE-ORDER',
      adj: Object.keys(used).length ? Object.assign({ note: a.note || '', by: a.by || '', at: a.at || '' }, used) : null };
  }
  function calcRutin(b, a, P) {
    a = a || {};
    var num = function (v) { return v === '' || v == null || !isFinite(+v) ? null : +v; };
    var basis = a.basis === 'STATIS' || a.basis === 'BERJALAN' ? a.basis : b.basis;
    var G = num(a.avg) != null ? num(a.avg) : (basis === 'BERJALAN' ? b.sumR : b.sumS) / 24;
    var H = num(a.sd) != null ? num(a.sd) : basis === 'BERJALAN' ? b.sdR : b.sdS;
    var sf = num(a.sf) != null ? num(a.sf) : P.sf, op = num(a.op) != null ? num(a.op) : P.op, maxM = num(a.maxM) != null ? num(a.maxM) : P.maxM;
    var M = num(a.dt) != null ? num(a.dt) : b.ctDt || P.dtDef, N = M + op, O = G / P.hk, Pq = O * N, Q = H * Math.sqrt(N / P.hk);
    var R = num(a.ss) != null ? num(a.ss) : sf * Q;
    var S = num(a.rop) != null ? num(a.rop) : roundup(R + Pq);
    var T = num(a.max) != null ? num(a.max) : roundup(S + G * maxM);
    if (T < S) T = S;
    var W = b.W, AT = b.AT, tier = a.fm === 'ya' ? (b.tier || 'MANUAL') : a.fm === 'tidak' ? '' : b.tier;
    var status = b.isSB ? 'STOK BERSAMA' : !tier ? '' : W >= S ? 'AMAN' : AT >= S ? 'MENUNGGU PO' : W < R ? 'KRITIS' : 'RE-ORDER';
    var AI = status === 'KRITIS' || status === 'RE-ORDER' ? Math.max(0, T - AT) : 0;
    var AJ = b.sisa != null && b.price > 0 ? Math.floor(b.sisa / b.price) : null;
    var AK = AJ == null || a.noCap ? AI : Math.min(AI, Math.max(0, AJ));
    var lot = num(a.lot);
    if (lot > 0 && AK > 0) AK = Math.ceil(AK / lot - 1e-9) * lot;
    if (num(a.qty) != null && (status === 'KRITIS' || status === 'RE-ORDER')) AK = Math.max(0, num(a.qty));
    var used = {}; ['basis', 'avg', 'sd', 'sf', 'op', 'maxM', 'dt', 'ss', 'rop', 'max', 'maxNote', 'lot', 'qty', 'fm', 'noCap'].forEach(function (k) { if (a[k] != null && a[k] !== '' && a[k] !== false) used[k] = a[k]; });
    return {
      total: basis === 'BERJALAN' ? b.sumR : b.sumS, rAvg: G, rSd: H, nMonths: (basis === 'BERJALAN' ? b.bR : b.bS).filter(function (x) { return x > 0; }).length,
      rDt: M, rLt: N, rLtStock: Pq, rSs: R, rRop: S, rMax: T, rStatus: status, qtySaran: AI, qtyKontrak: AJ, qtyOrder: AK, valOrder: AK * (b.price || 0),
      basisUsed: basis, sfUsed: sf, opUsed: op, maxMUsed: maxM, tierUsed: tier, adj: Object.keys(used).length ? Object.assign({ note: a.note || '', by: a.by || '', at: a.at || '' }, used) : null
    };
  }

  function compute(input, P0) {
    var P = Object.assign({}, DEFAULT_P, P0 || {});
    var gi = input.gi || {}, stock = input.stock || {}, info = input.info || {}, sb = input.sb || {}, res = input.res || {}, rkmRows = input.rkm || null, osT = input.osT || {}, osM = input.osM || {};
    // cut-off = tanggal pengeluaran terakhir
    var cut = input.cut || null, giFM = input.giFM || gi;
    if (!cut) Object.keys(gi).forEach(function (m) { Object.keys(gi[m]).forEach(function (d) { if (!cut || d > cut) cut = d; }); });
    if (!cut) return null;
    var Y = P.year || (+cut.slice(5, 7) >= 10 ? +cut.slice(0, 4) + 1 : +cut.slice(0, 4));
    // RKM tahun dashboard per material (dijumlahkan) & quartal berjalan dari tanggal cut-off
    var qNow = +cut.slice(0, 4) < Y ? 1 : Math.ceil(+cut.slice(5, 7) / 3);
    var rkm = {};
    (rkmRows || []).forEach(function (x) {
      if (+x.year !== Y) return;
      var a = rkm[x.m] || (rkm[x.m] = { total: 0, q: [0, 0, 0, 0], uk: [], ukQ: {}, abo: { total: 0, q: [0, 0, 0, 0] }, abi: { total: 0, q: [0, 0, 0, 0] }, sub: 0, sur: 0, alloc: [] });
      var q = x.q && x.q.some(function (v) { return v > 0; }) ? x.q : [x.total / 4, x.total / 4, x.total / 4, x.total / 4];
      var jb = x.jenis === 'ABI' ? a.abi : a.abo;
      for (var i = 0; i < 4; i++) { a.q[i] += q[i] || 0; jb.q[i] += q[i] || 0; }
      a.total += x.total || 0; jb.total += x.total || 0;
      if (x.uk && a.uk.indexOf(x.uk) < 0) a.uk.push(x.uk);
      var ukK = x.uk || '(tanpa unit kerja)'; a.ukQ[ukK] = (a.ukQ[ukK] || 0) + (x.total || 0);
      // RKM ABI / Project: alokasi ke pekerjaan sumur tertentu
      if (x.jenis === 'ABI') { var tp = x.abi === 'SUR' ? 'SUR' : 'SUB'; a[tp === 'SUR' ? 'sur' : 'sub'] += x.total || 0; a.alloc.push({ sumur: x.sumur || '', qty: x.total || 0, q: q.slice(), uk: x.uk || '', tipe: tp }); }
    });
    // 24 periode bergulir s.d. cut-off & 24 bulan statis (Jan Y-2 .. Des Y-1)
    var roll = [];
    for (var k = 1; k <= 24; k++) roll.push([addDays(edate(cut, -(25 - k)), 1), edate(cut, -(24 - k))]);
    var stat = [];
    for (var j = 0; j < 24; j++) { var yy = Y - 2 + Math.floor(j / 12), mm = j % 12 + 1; stat.push([ymd(yy, mm, 1), ymd(yy, mm, dim(yy, mm))]); }
    function buckets(series, per) {
      var out = per.map(function () { return 0; });
      Object.keys(series || {}).forEach(function (d) {
        var q = series[d];
        for (var i = 0; i < per.length; i++) if (d >= per[i][0] && d <= per[i][1]) { out[i] += q; break; }
      });
      // pengeluaran bersih (GI − pembatalan); pembatalan di bulan berikutnya tidak membuat bulan negatif
      return out.map(function (x) { return x > 0 ? x : 0; });
    }
    // PO outstanding per material
    var poOut = {}, poList = {};
    (input.pos || []).forEach(function (x) {
      (poList[x.m] = poList[x.m] || []).push(x);
      if (x.open > 0) poOut[x.m] = (poOut[x.m] || 0) + x.open;
    });
    Object.keys(poList).forEach(function (m) { poList[m].sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.po + b.item).localeCompare(a.po + a.item); }); });

    var mats = {};
    function addM(m) { mats[m] = 1; }
    Object.keys(stock).forEach(function (m) { if ((stock[m][P.home] || 0) > 0) addM(m); });
    Object.keys(gi).forEach(function (m) { if (Object.keys(gi[m]).some(function (d) { return d >= P.histStart + '-01-01'; })) addM(m); });
    if (giFM !== gi) Object.keys(giFM).forEach(function (m) { if (Object.keys(giFM[m]).some(function (d) { return d >= P.histStart + '-01-01'; })) addM(m); });
    Object.keys(poList).forEach(function (m) { if (poList[m].some(function (x) { return (x.date || '') >= P.histStart + '-01-01'; })) addM(m); });
    Object.keys(sb).forEach(addM);
    Object.keys(rkm).forEach(addM);
    var sbAll = {};
    Object.keys(sb).forEach(function (m) { sbAll[m] = sb[m]; });
    Object.keys(mats).forEach(function (m) {
      if (sbAll[m]) return;
      var dsc = (info[m] && info[m].d) || ((poList[m] || [])[0] || {}).d || '';
      var g = input.classify === false ? null : classify(dsc);
      if (g) sbAll[m] = [g, '', null, null, true];
    });

    var rutin = [], sbl = [], byM = {};
    Object.keys(mats).forEach(function (m) {
      var inf = info[m] || {}, st = stock[m] || {}, series = gi[m] || {};
      var bR = buckets(series, roll), bS = buckets(series, stat);
      var sumR = bR.reduce(function (a, b) { return a + b; }, 0), sumS = bS.reduce(function (a, b) { return a + b; }, 0);
      var avgR = sumR / 24, avgS = sumS / 24, sdR = stdev(bR), sdS = stdev(bS);
      var basis = avgR > avgS ? 'BERJALAN' : 'STATIS';
      var dates = Object.keys(series).filter(function (d) { return series[d] > 0; }).sort();
      var last = dates.length ? dates[dates.length - 1] : null;
      var fmS = giFM[m] || {};
      var yrQ = function (y) { var t = 0; Object.keys(fmS).forEach(function (d) { if (+d.slice(0, 4) === y) t += fmS[d]; }); return t > 1e-9 ? t : 0; };
      var qA = yrQ(Y - 2), qB = yrQ(Y - 1);
      var tier = qA > 0 && qB > 0 ? 'TIER 1' : (qA > 0 || qB > 0) ? 'TIER 2' : '';
      var ct = input.contract ? input.contract(m) : null;
      var lastPO = (poList[m] || [])[0] || null;
      // stok tersedia = stok SAP (ZNORMAL + ZSURPLUS) − O/S transaksi (Pass Material In Progress tanpa GI Slip) ± O/S manual. Reservasi MB25 hanya info (tidak dikurangkan).
      var oT = osT[m] || {}, OT = oT[P.home] || 0, OM = osM[m] ? osM[m].q : 0;
      var U = st[P.home] || 0, V = res[m] || 0, W = Math.max(0, U - OT + OM);
      var AO = poOut[m] || 0, AT = W + AO;
      var w201 = Math.max(0, (st[P.p2] || 0) - (oT[P.p2] || 0)), w202 = Math.max(0, (st[P.p3] || 0) - (oT[P.p3] || 0));
      var price = ct && ct.price > 0 ? ct.price : (inf.map > 0 ? inf.map : (lastPO && lastPO.price) || 0);
      var r = {
        m: m, d: inf.d || (lastPO && lastPO.d) || '', u: inf.u || (lastPO && lastPO.u) || '',
        bR: bR, bS: bS, avgR: avgR, avgS: avgS, sdR: sdR, sdS: sdS, basis: basis, last: last, daysSince: last ? daysBetween(last, cut) : null,
        qA: qA, qB: qB, tier: tier, stock: U, res: V, avail: W, poOut: AO, availPO: AT, w201: w201, w202: w202, osT: OT, osM: OM, osN: osM[m] ? osM[m].n : 0, osT2: oT[P.p2] || 0, osT3: oT[P.p3] || 0,
        oa: ct ? ct.oa : (lastPO ? lastPO.oa || '' : ''), vendor: ct ? ct.vendor : (lastPO ? lastPO.vendor : ''), contract: ct,
        sisa: ct && ct.sisa != null ? ct.sisa : null, sisaHari: ct && ct.ve ? daysBetween(cut, ct.ve) : null, price: price,
        pos: poList[m] || [], nPoOpen: (poList[m] || []).filter(function (x) { return x.open > 0; }).length
      };
      // RKM vs realisasi tahun dashboard (Excel: kolom X–AB)
      var rk = rkm[m] || null, qReal = [0, 0, 0, 0];
      Object.keys(series).forEach(function (d) { if (+d.slice(0, 4) === Y) qReal[Math.ceil(+d.slice(5, 7) / 3) - 1] += series[d]; });
      qReal = qReal.map(function (x) { return x > 0 ? x : 0; });
      var ytd = qReal.reduce(function (a, b) { return a + b; }, 0);
      r.rkm = rk ? rk.total : 0; r.rkmQ = rk ? rk.q : [0, 0, 0, 0]; r.rkmUk = rk ? rk.uk : [];
      r.rkmAbo = rk ? rk.abo.total : 0; r.rkmAbi = rk ? rk.abi.total : 0; r.rkmQAbo = rk ? rk.abo.q : [0, 0, 0, 0]; r.rkmQAbi = rk ? rk.abi.q : [0, 0, 0, 0];
      r.rkmAlloc = rk ? rk.alloc : []; r.rkmUkQ = rk ? rk.ukQ : {}; r.rkmAbiSub = rk ? rk.sub : 0; r.rkmAbiSur = rk ? rk.sur : 0;
      r.rkmToQ = r.rkmQ.slice(0, qNow).reduce(function (a, b) { return a + b; }, 0);
      r.ytd = ytd; r.qReal = qReal; r.rkmSisa = r.rkm - ytd; r.rkmPct = r.rkm > 0 ? ytd / r.rkm : null;
      var isSB = !!sbAll[m];
      if (isSB) {
        var ms = sbAll[m];
        r.group = ms[0]; r.plantK = ms[1];
        if (!(r.price > 0) && ms[3] > 0) r.price = ms[3];
        r._sb = { avgS: avgS, avgR: avgR, sdS: sdS, sdR: sdR, basis: r.basis, dt: ms[2] > 0 ? ms[2] : (ms[4] && ct && ct.dt > 0 ? ct.dt : P.dtSB), W: W, AT: AT, w201: w201, w202: w202, price: r.price };
        var cs = calcSB(r._sb, input.adj && input.adj[m], P), stS = cs.rStatus, proc = cs.qtyOrder, sto = cs.stoQty;
        // level setara General Material (untuk kartu ringkasan): Kritis = di bawah safety stock, Re-order = di bawah ROP
        r.lvl = cs.lvl; r.sbAdj = cs.adj;
        Object.assign(r, { sb: true, avg: cs.rAvg, sd: cs.rSd, dt: cs.rDt, lt: cs.rLt, ltStock: cs.rLtStock, ss: cs.rSs, rop: cs.rRop, max: cs.rMax, status: stS, stoQty: sto,
          stoFrom: stS === 'BISA STO' ? (w201 >= w202 ? P.p2 : P.p3) : '', procQty: proc, procVal: proc * (r.price || 0) });
        var n2 = [];
        if (proc > 0) n2.push(sto > 0 ? 'Stok ' + P.p2 + '/' + P.p3 + ' hanya cukup sebagian – sisa via pengadaan' : 'Stok ' + P.p2 + '/' + P.p3 + ' kosong – perlu pengadaan via kontrak');
        if (proc > 0 && !r.oa) n2.push('Belum ada kontrak');
        if (proc > 0 && r.sisaHari != null && r.sisaHari < 0) n2.push('Kontrak sudah berakhir');
        if (proc > 0 && r.sisa != null && r.sisa < r.procVal) n2.push('Sisa nilai kontrak tidak cukup');
        r.notes = n2;
        sbl.push(r);
      }
      // perhitungan rutin (juga untuk material stok bersama — ditampilkan sebagai info di Cek Material)
      var bIn = { sumR: sumR, sumS: sumS, sdR: sdR, sdS: sdS, bR: bR, bS: bS, basis: basis, ctDt: ct && ct.dt > 0 ? ct.dt : null, W: W, AT: AT, tier: tier, isSB: isSB, sisa: r.sisa, price: r.price };
      var cr = calcRutin(bIn, (input.adj || {})[m] || null, P);
      var G = cr.rAvg, M = cr.rDt, R = cr.rSs, AI = cr.qtySaran, AJ = cr.qtyKontrak, status = cr.rStatus;
      var r2 = cr; r._b = bIn; r.adj = isSB ? r.sbAdj : cr.adj; tier = cr.tierUsed; r.tier = tier;
      Object.assign(r, r2);
      if (isSB) r.adj = r.sbAdj;
      if (!isSB) { r.ss = cr.rSs; r.rop = cr.rRop; r.max = cr.rMax; r.avg = cr.rAvg; r.sd = cr.rSd; r.dt = cr.rDt; r.lt = cr.rLt; r.ltStock = cr.rLtStock; r.status = status; r.basis = cr.basisUsed; }
      r.sto = (status === 'KRITIS' || status === 'RE-ORDER') && Math.max(w201, w202) > 0;
      r.stoFromR = r.sto ? (w201 >= w202 ? P.p2 : P.p3) : '';
      // material dinonaktifkan Owner: status asli tetap di rStatus (ditampilkan abu-abu), tidak dihitung & tidak dikirim ke Telegram
      if (!isSB && input.off && input.off[m]) { r.off = true; if (/^(KRITIS|RE-ORDER|MENUNGGU PO)$/.test(r.status)) r.status = 'NONAKTIF'; r.sto = false; }
      if (isSB && input.off && input.off[m]) { r.off = true; r.offStatus = r.status; if (/^(PERLU PENGADAAN|BISA STO|MENUNGGU PO)$/.test(r.status)) r.status = 'NONAKTIF'; r.lvlOff = r.lvl; r.lvl = ''; }
      var nt = r.notes && isSB ? r.notes : [];
      if (!isSB) {
        if (!ct) nt.push('Belum ada kontrak yang berlaku untuk ' + P.home + ' (supplier/OA dari PO terakhir, DT default)');
        if (r.sisaHari != null && r.sisaHari < 0) nt.push('Kontrak sudah berakhir');
        else if (r.sisaHari != null && r.sisaHari < M * 7 / 5) nt.push('Sisa waktu kontrak < delivery time');
        if (AI > 0 && AJ != null && AJ < AI) nt.push('Sisa nilai kontrak tidak cukup untuk qty saran');
        if (r.rkm > 0 && ytd > r.rkm) nt.push('Realisasi melebihi RKM');
        if (rkmRows && !(r.rkm > 0) && status) nt.push('RKM tahun ' + Y + ' belum ada');
        if (!tier) nt.push('Bukan fast moving – tidak masuk notifikasi');
        if ((status === 'KRITIS' || status === 'RE-ORDER') && AO > 0) nt.push('Ada PO outstanding tapi belum cukup mencapai ROP');
      }
      r.notes = nt;
      if (!isSB) rutin.push(r);
      byM[m] = r;
    });
    var ORD = { 'KRITIS': 1, 'RE-ORDER': 2, 'MENUNGGU PO': 3, 'AMAN': 4, 'NONAKTIF': 5, '': 9 };
    rutin.sort(function (a, b) { return (ORD[a.status] || 9) - (ORD[b.status] || 9) || a.m.localeCompare(b.m); });
    var ORD2 = { 'PERLU PENGADAAN': 1, 'BISA STO': 2, 'MENUNGGU PO': 3, 'CUKUP': 4, 'TIDAK DIPAKAI': 5 };
    sbl.sort(function (a, b) { return (ORD2[a.status] || 9) - (ORD2[b.status] || 9) || a.m.localeCompare(b.m); });
    var cnt = function (arr, s) { return arr.filter(function (x) { return x.status === s; }).length; };
    var out = {
      P: P, cut: cut, year: Y, qNow: qNow, hasRkm: !!rkmRows, roll: roll, stat: stat, rutin: rutin, sb: sbl, byM: byM,
      sum: {
        kritis: cnt(rutin, 'KRITIS'), reorder: cnt(rutin, 'RE-ORDER'), menunggu: cnt(rutin, 'MENUNGGU PO'), aman: cnt(rutin, 'AMAN'),
        nonFM: cnt(rutin, ''), sbLvl: { 'KRITIS': 0, 'RE-ORDER': 0, 'MENUNGGU PO': 0, 'AMAN': 0 }, nonaktif: rutin.filter(function (x) { return x.off; }).length, offAlert: cnt(rutin, 'NONAKTIF'), sbPerlu: cnt(sbl, 'PERLU PENGADAAN'), sbSto: cnt(sbl, 'BISA STO'), sbMenunggu: cnt(sbl, 'MENUNGGU PO'), sbCukup: cnt(sbl, 'CUKUP'),
        sto: rutin.filter(function (x) { return x.sto; }).length + cnt(sbl, 'BISA STO'),
        valOrder: rutin.reduce(function (a, x) { return a + (x.status === 'KRITIS' || x.status === 'RE-ORDER' ? x.valOrder : 0); }, 0),
        valSB: sbl.reduce(function (a, x) { return a + (x.off ? 0 : (x.procVal || 0)); }, 0)
      }
    };
    sbl.forEach(function (x) { if (out.sum.sbLvl[x.lvl] != null) out.sum.sbLvl[x.lvl]++; });
    return out;
  }

  // Aging per tahun (6 tahun terakhir s.d. tahun dashboard − 1): jumlah baris GI, qty, kategori
  function aging(series, year, histStart) {
    var out = [], years = [];
    for (var y = year - 6; y <= year - 1; y++) years.push(y);
    var lastBy = function (y) { var l = null; Object.keys(series || {}).forEach(function (d) { if (series[d] > 0 && +d.slice(0, 4) <= y) { if (!l || d > l) l = d; } }); return l; };
    years.forEach(function (y) {
      var n = 0, q = 0;
      Object.keys(series || {}).forEach(function (d) { if (+d.slice(0, 4) === y && series[d] > 0) { n++; q += series[d]; } });
      var cat;
      if (n > 0) cat = 'FAST MOVING';
      else {
        var l = lastBy(y - 1), gap = l ? y - +l.slice(0, 4) : null;
        if (gap != null && gap <= 1) cat = 'MODERATE';
        else if (gap != null && gap <= 4) cat = 'SLOW MOVING';
        else if (y - 5 < histStart) cat = 'TIDAK DAPAT DIKLASIFIKASIKAN';
        else cat = 'DEADSTOCK';
      }
      out.push({ y: y, n: n, q: q, cat: cat });
    });
    return out;
  }

  root.ROP = { calcRutin: calcRutin, calcSB: calcSB, BASIS: BASIS, FMB: FMB, DEF_BASIS: DEF_BASIS, compute: compute, aging: aging, classify: classify, DEFAULT_P: DEFAULT_P, edate: edate };

  // ======================= UI =======================
  root.RopModule = function (ctx) {
    var S = ctx.S, esc = ctx.esc;
    var nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
    var nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
    var nf2 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
    function q0(n) { return n == null || n === '' ? '—' : nf0.format(n); }
    function q1(n) { return n == null ? '—' : nf1.format(n); }
    function rp(n) { return n == null ? '—' : 'Rp ' + nf0.format(Math.round(n)); }
    function fd(s) { if (!s) return '—'; var p = s.split('-'); return +p[2] + ' ' + BLN[+p[1] - 1] + ' ' + p[0]; }
    var cache = { key: null, R: null };
    var ui = { tab: 'rutin', q: '', st: 'aktif', tier: '', limit: 200, sel: null, pq: '', pf: '', act: 'aktif', vw: 'show', pick: {} }; // pf (filter status) tidak ditampilkan lagi di Analisis Pergerakan Material

    function dataKey() { return S.idx ? [S.idx, S.ds && S.ds.oa && S.ds.oa.date].join('|') + (S.idx.builtAt || '') : ''; }

    function cfgB() { var c = S.ropBasis || {}; return { use: c.use || DEF_BASIS.use, custom: c.custom && c.custom.length ? c.custom : DEF_BASIS.custom, fm: c.fm || DEF_BASIS.fm }; }
    function cfgKey() { var c = cfgB(); return c.use + '|' + c.custom.join(',') + '|' + c.fm + '|' + (S.ropAdjVer || 0) + '|' + (S.ropOffVer || 0) + '|' + (S.osVer || 0) + '|' + (ctx.det && ctx.det() ? 1 : 0); }
    // seri pengeluaran bersih per material dari detail ZMB51 untuk daftar movement type tertentu
    var detPending = false;
    function detData() {
      var d = ctx.det ? ctx.det() : null;
      if (d && d.m && d.rows) return d;
      if (!detPending && ctx.loadDet) {
        detPending = true;
        ctx.loadDet().then(function (x) { detPending = false; if (x && x.m) { cache = { key: null, R: null }; if (ctx.rerender) ctx.rerender(); } else noDet = true; })
          .catch(function () { detPending = false; noDet = true; });
      }
      return null;
    }
    var noDet = false;
    function seriesBy(det, mv, nk) {
      var set = {}, out = {}; mv.forEach(function (x) { set[x] = 1; });
      Object.keys(det.m).forEach(function (m0) {
        var rows = det.m[m0], m = nk(m0), t = null;
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          if (r[1] !== DEFAULT_P.home || !set[r[3]]) continue;
          t = t || out[m] || (out[m] = {});
          t[r[0]] = (t[r[0]] || 0) - (+r[4] || 0);
        }
      });
      return out;
    }

    function build() {
      if (!S.idx || !S.ds) return null;
      if (cache.R && cache.idx === S.idx && cache.cfg === cfgKey()) return cache.R;
      var P = Object.assign({}, DEFAULT_P);
      var master = root.ROP_MASTER || { sb: {}, kimap: {} }, K = master.kimap || {};
      var nk = function (m) { return K[m] || m; };
      var gi = {}, stock = {}, info = {};
      var ds = S.ds;
      if (ds.mb51 && ds.mb51.agg) Object.keys(ds.mb51.agg).forEach(function (m0) {
        var a = ds.mb51.agg[m0], p = a.p && a.p[P.home];
        if (!p) return;
        var m = nk(m0), t = gi[m] || (gi[m] = {});
        Object.keys(p).forEach(function (d) { t[d] = (t[d] || 0) + p[d]; });
        if (!info[m]) info[m] = { d: a.d, u: a.u };
      });
      S.idx.mats.forEach(function (o, m0) {
        if (o.oaOnly) return; // material yang hanya ada di ME2M tidak ikut dihitung
        var m = nk(m0);
        var s = stock[m] || (stock[m] = {});
        [P.home, P.p2, P.p3].forEach(function (pl) { if (o.st && o.st[pl]) s[pl] = (s[pl] || 0) + o.st[pl]; });
        var inf = info[m] || (info[m] = {});
        if (m === m0 || !inf.d) { if (o.d) inf.d = o.d; if (o.u) inf.u = o.u; }
        if (o.st && o.st[P.home] > 0 && o.stv && o.stv[P.home]) inf.map = o.stv[P.home] / o.st[P.home];
      });
      var pos = ((ds.oa && ds.oa.pos) || []).filter(function (x) { return !x.plant || x.plant === P.home; }).map(function (x) { return Object.assign({}, x, { m: nk(x.m) }); });
      var oaMap = S.idx.oaMap;
      function contract(m) {
        var cands = [];
        [m].concat(Object.keys(K).filter(function (o) { return K[o] === m; })).forEach(function (code) {
          var o = S.idx.mats.get(code);
          if (o && o.oa) o.oa.forEach(function (l) { cands.push(l); });
        });
        if (!cands.length) return null;
        cands.sort(function (a, b) { return (b.active ? 1 : 0) - (a.active ? 1 : 0) || (b.ve || '').localeCompare(a.ve || '') || (a.pgRank || 99) - (b.pgRank || 99); });
        var l = cands[0], h = oaMap.get(l.po) || {};
        var dt = (h.z7 && h.z7.dt) || (h.zen && h.zen.dt) || null;
        return { oa: l.po, key: l.key, vendor: h.vendor || l.vendor || '', dt: dt, sisa: h.totalOpen != null && (h.tgtHdr > 0 || h.totalOpen > 0) ? h.totalOpen : null,
          ve: h.ve || l.ve || null, price: l.price || 0, title: h.title || '', active: l.active };
      }
      // reservasi open MB25 (plant W202) → stok tersedia = aktual − reservasi
      var resQ = {}, resList = {};
      ((ds.mb25 && ds.mb25.rows) || []).forEach(function (x) {
        if (x.plant && x.plant !== P.home) return;
        var m = nk(x.m);
        resQ[m] = (resQ[m] || 0) + (x.open || 0);
        (resList[m] = resList[m] || []).push(x);
      });
      // O/S transaksi dari Laporan Pass Material: Status In Progress + No. GI Slip kosong, dicek silang dengan MB51 (GI 291/949/351, No. Reservasi + material + plant)
      var detX = detData(), giDone = null, PL_OF = { Jatibarang: 'W202', Tambun: 'W204', Subang: 'W201' }, osT = {}, osTL = {};
      if (detX) { giDone = {}; Object.keys(detX.m).forEach(function (m0) { var mm = nk(m0); detX.m[m0].forEach(function (r) { if (/^(291|949|351)$/.test(String(r[3])) && r[7]) giDone[mm + '|' + String(r[7]).replace(/^0+/, '') + '|' + r[1]] = 1; }); }); }
      ((ds.pass && ds.pass.rows) || []).forEach(function (x) {
        if (!/^in progress$/i.test(String(x.st || '').trim()) || x.gi) return;
        var pl = PL_OF[x.field]; if (!pl) return;
        var m = nk(x.m), done = !!(giDone && x.res && giDone[m + '|' + x.res + '|' + pl]);
        (osTL[m] = osTL[m] || []).push(Object.assign({ pl: pl, done: done }, x));
        if (done || !(x.q > 0)) return;
        (osT[m] = osT[m] || {})[pl] = (osT[m][pl] || 0) + x.q;
      });
      var osM = {}, osML = (S.osMan && S.osMan.m) || {};
      Object.keys(osML).forEach(function (m0) { var L = osML[m0] || [], m = nk(m0); if (!L.length) return; osM[m] = { q: L.reduce(function (a, x) { return a + (+x.qty || 0); }, 0), n: L.length }; });
      var rkmIn = ds.rkm && ds.rkm.rows ? ds.rkm.rows.map(function (x) { return Object.assign({}, x, { m: nk(x.m) }); }) : null;
      // basis movement type (pengaturan Owner) — butuh detail transaksi ZMB51
      var cut0 = null;
      Object.keys(gi).forEach(function (m) { Object.keys(gi[m]).forEach(function (d) { if (!cut0 || d > cut0) cut0 = d; }); });
      var cfg = cfgB(), det = detData(), giUse = gi, giFM = gi, bState = 'det';
      if (det) { giUse = seriesBy(det, basisMv(cfg), nk); giFM = seriesBy(det, FMB[cfg.fm].mv, nk); }
      else bState = detPending && !noDet ? 'loading' : 'none';
      var inp = { gi: giUse, giFM: giFM, cut: cut0, stock: stock, info: info, pos: pos, contract: contract, sb: master.sb || {}, res: resQ, osT: osT, osM: osM, rkm: rkmIn, off: (S.ropOff && S.ropOff.m) || {}, adj: (S.ropAdj && S.ropAdj.m) || {} };
      var R = compute(inp, P);
      if (!R) return null;
      R.resList = resList; R.osTL = osTL; R.osCheck = !!giDone; R.hasPass = !!(ds.pass && ds.pass.rows); R.basis = { cfg: cfg, state: bState };
      cache = { idx: S.idx, R: R, cfg: cfgKey(), inp: inp, det: det, nk: nk, P: P, cmp: {}, alt: {}, ser: {} };
      return R;
    }
    // seluruh material dengan basis lain (tampilan saja, tidak disimpan): FM mengikuti movement type basis itu (Semua → FM gabungan)
    function serOf(mv) { var k = mv.join(','); return cache.ser[k] || (cache.ser[k] = seriesBy(cache.det, mv, cache.nk)); }
    function buildView(b) {
      var R0 = build();
      if (!R0 || !cache.det || !BASIS[b]) return null;
      if (cache.alt[b]) return cache.alt[b];
      var inp = Object.assign({}, cache.inp, { gi: serOf(BASIS[b].mv), giFM: serOf(b === 'all' ? FMB.both.mv : BASIS[b].mv) });
      var R = compute(inp, cache.P);
      if (!R) return null;
      R.resList = R0.resList; R.osTL = R0.osTL; R.osCheck = R0.osCheck; R.hasPass = R0.hasPass; R.basis = { cfg: { use: b, custom: [], fm: b === 'all' ? 'both' : b }, state: 'det', view: true };
      cache.alt[b] = R;
      return R;
    }
    // perbandingan satu material untuk tiap basis (Semua / 291 / 949 / 351)
    function compareFor(m) {
      if (!cache.det || !cache.inp) return null;
      if (cache.cmp[m]) return cache.cmp[m];
      var I = cache.inp, pick = function (o) { var x = {}; if (o && o[m] != null) x[m] = o[m]; return x; };
      var out = {};
      B_ORDER.forEach(function (b) {
        var sr = seriesBy({ m: subDet(m) }, BASIS[b].mv, cache.nk), fmS = b === 'all' ? seriesBy({ m: subDet(m) }, FMB.both.mv, cache.nk) : sr;
        var gi1 = {}; gi1[m] = sr[m] || {}; var fm1 = {}; fm1[m] = fmS[m] || {};
        var Rb = compute({ gi: gi1, giFM: fm1, cut: I.cut, stock: pick(I.stock), info: pick(I.info), pos: (I.pos || []).filter(function (x) { return x.m === m; }), contract: I.contract, sb: pick(I.sb), res: pick(I.res), osT: pick(I.osT), osM: pick(I.osM), rkm: I.rkm ? I.rkm.filter(function (x) { return x.m === m; }) : null }, cache.P);
        out[b] = Rb && Rb.byM[m] ? Rb.byM[m] : null;
      });
      cache.cmp[m] = out;
      return out;
    }
    function subDet(m) {
      var K = (root.ROP_MASTER || {}).kimap || {}, o = {};
      [m].concat(Object.keys(K).filter(function (c) { return K[c] === m; })).forEach(function (c) { if (cache.det.m[c]) o[c] = cache.det.m[c]; });
      return o;
    }

    var STC = { 'KRITIS': 'bad', 'RE-ORDER': 'warn', 'MENUNGGU PO': 'info', 'AMAN': 'ok', 'STOK BERSAMA': 'sb', 'D&P · CHEMICAL · OCTG': 'sb', 'PERLU PENGADAAN': 'bad', 'BISA STO': 'warn', 'CUKUP': 'ok', 'TIDAK DIPAKAI': '' };
    function badge(s, off) { return s ? '<span class="rop-st ' + (off ? 'off' : (STC[s] || '')) + '"' + (off ? ' title="Nonaktif — tidak dihitung &amp; tidak dikirim ke Telegram"' : '') + '>' + esc(s) + '</span>' : '<span class="small muted">non-FM</span>'; }
    // ---- tampil / sembunyi per akun (localStorage) ----
    function hidGet() { try { return JSON.parse(localStorage.getItem(ctx.viewKey ? ctx.viewKey() : 'mwj:rop-hidden') || '{}') || {}; } catch (e) { return {}; } }
    function hidSet(o) { try { localStorage.setItem(ctx.viewKey ? ctx.viewKey() : 'mwj:rop-hidden', JSON.stringify(o)); } catch (e) {} }
    function canOff() { return !!(ctx.canSetOff && ctx.canSetOff()); }
    function swHtml(r) {
      var on = !r.off, can = canOff();
      return '<span class="rop-sw' + (on ? ' on' : '') + (can ? '' : ' ro') + '" data-rop-off="' + esc(r.m) + '" role="switch" aria-checked="' + on + '" title="' + (can ? (on ? 'Aktif — klik untuk menonaktifkan' : 'Nonaktif — klik untuk mengaktifkan') : (on ? 'Aktif' : 'Nonaktif') + ' (hanya Owner yang bisa mengubah)') + '"><i></i></span>';
    }
    function dateLine(R) {
      var sd = (S.idx && S.idx.homeDate) || (S.ds.stock && S.ds.stock.plants && S.ds.stock.plants[DEFAULT_P.home] && S.ds.stock.plants[DEFAULT_P.home].date) || (S.ds.stock && S.ds.stock.date), od = S.ds.oa && S.ds.oa.date, rd = S.ds.mb25 && S.ds.mb25.date;
      return 'Cut-off transaksi (MB51 terakhir): <b>' + fd(R.cut) + '</b> · Stok W202 per: <b>' + fd(sd) + '</b> · PO/ME2M per: <b>' + fd(od) + '</b> · Reservasi MB25 per: <b>' + (rd ? fd(rd) : 'belum ada (dianggap 0)') + '</b> · Tahun dashboard <b>' + R.year + '</b>';
    }
    function emptyMsg() {
      return '<div class="card empty"><h3>Data belum lengkap</h3><p>Re-Order Point membutuhkan data <b>ZMB52</b> (stok) dan <b>ZMB51 W202</b> (pemakaian). Upload di menu <a href="#/data">Upload Database</a>.</p></div>';
    }

    // ---------------- Notifikasi ----------------
    function renderNotif(view) {
      var R0 = build();
      if (!R0) { view.innerHTML = emptyMsg(); return; }
      var nv = ui.nvb && R0.basis.state === 'det' && R0.basis.cfg.use !== ui.nvb ? ui.nvb : null;
      var R = nv ? (buildView(nv) || R0) : R0;
      if (R === R0) nv = null;
      var s = R.sum;
      var GEN = { 'KRITIS': s.kritis, 'RE-ORDER': s.reorder, 'MENUNGGU PO': s.menunggu, 'AMAN': s.aman };
      var tile2 = function (cls, lbl, st) {
        var g = GEN[st] || 0, b = (s.sbLvl || {})[st] || 0, onG = ui.tab === 'rutin' && ui.st === st, onB = ui.tab === 'sb' && ui.st === 'L:' + st;
        return '<div class="rop-tile2 ' + cls + '"><div class="rt-h">' + lbl + '<b>' + nf0.format(g + b) + '</b></div><div class="rt-s">' +
          '<button class="' + (onG ? 'on' : '') + '" data-rop-tab="rutin" data-rop-st="' + st + '"><span>General</span><b>' + nf0.format(g) + '</b></button>' +
          '<button class="' + (onB ? 'on' : '') + '" data-rop-tab="sb" data-rop-st="L:' + st + '"><span>D&amp;P · Chem · OCTG</span><b>' + nf0.format(b) + '</b></button></div></div>';
      };
      var tile = function (cls, lbl, n, tab, st) { return '<button class="rop-tile ' + cls + (ui.tab === tab && ui.st === st ? ' on' : '') + '" data-rop-tab="' + tab + '" data-rop-st="' + st + '"><span>' + lbl + '</span><b>' + nf0.format(n) + '</b></button>'; };
      var html = basisPanel(R0, 'use') +
        '<div class="card card-pad rop-head"><div class="small muted">' + dateLine(R) + '</div>' + basisLine(R0, nv) +
        (S.ds.oa && !(S.ds.oa.pos && S.ds.oa.pos.length) ? '<div class="small" style="color:var(--warn);margin-top:6px">⚠ Data PO outstanding belum ada — upload ulang file ME2M (kolom <i>Still to be delivered (qty)</i>) agar status MENUNGGU PO terhitung.</div>' : '') +
        '<div class="rop-tiles">' +
        tile2('bad', 'Kritis', 'KRITIS') + tile2('warn', 'Re-order', 'RE-ORDER') + tile2('info', 'Menunggu PO', 'MENUNGGU PO') + tile2('ok', 'Aman', 'AMAN') +
        '</div>' + (s.offAlert ? '<div class="small muted" style="margin-bottom:4px"><span class="rop-st off">NONAKTIF</span> ' + s.offAlert + ' material Kritis / Re-order / Menunggu PO dinonaktifkan — tidak dihitung &amp; tidak dikirim ke Telegram</div>' : '') + '<div class="small muted">Estimasi nilai order General Material (Kritis + Re-order): <b>' + rp(s.valOrder) + '</b> · Estimasi pengadaan D&amp;P · Chemical · OCTG: <b>' + rp(s.valSB) + '</b></div></div>';
      html += '<div class="card card-pad"><div class="toolbar rop-tools">' +
        '<div class="rop-seg"><button class="' + (ui.tab === 'rutin' ? 'on' : '') + '" data-rop-tab="rutin" data-rop-st="aktif">General Material</button><button class="' + (ui.tab === 'sb' ? 'on' : '') + '" data-rop-tab="sb" data-rop-st="aktif" title="Drilling &amp; Production, Chemical, OCTG — stok bersama Zona 7">D&amp;P · Chemical · OCTG</button></div>' +
        '<input class="input sm" id="ropQ" placeholder="Cari kode / deskripsi…" value="' + esc(ui.q) + '" style="flex:1;min-width:180px">' +
        (ui.tab === 'rutin' ? '<select class="input sm" id="ropSt"><option value="aktif"' + (ui.st === 'aktif' ? ' selected' : '') + '>Kritis + Re-order + Menunggu PO</option>' +
          ['KRITIS', 'RE-ORDER', 'MENUNGGU PO', 'AMAN', 'semua'].map(function (v) { return '<option value="' + v + '"' + (ui.st === v ? ' selected' : '') + '>' + (v === 'semua' ? 'Semua material' : v) + '</option>'; }).join('') + '</select>' +
          '<select class="input sm" id="ropTier"><option value="">Semua tier</option><option value="TIER 1"' + (ui.tier === 'TIER 1' ? ' selected' : '') + '>Tier 1</option><option value="TIER 2"' + (ui.tier === 'TIER 2' ? ' selected' : '') + '>Tier 2</option></select>' : '') +
        (ui.tab === 'sb' ? '<select class="input sm" id="ropSt"><option value="aktif"' + (ui.st === 'aktif' ? ' selected' : '') + '>Perlu pengadaan + Bisa STO + Menunggu PO</option>' +
          ['PERLU PENGADAAN', 'BISA STO', 'MENUNGGU PO', 'CUKUP', 'TIDAK DIPAKAI', 'semua'].map(function (v) { return '<option value="' + v + '"' + (ui.st === v ? ' selected' : '') + '>' + (v === 'semua' ? 'Semua material' : v) + '</option>'; }).join('') +
          [['L:KRITIS', 'Level: Kritis (di bawah SS)'], ['L:RE-ORDER', 'Level: Re-order (di bawah ROP)'], ['L:MENUNGGU PO', 'Level: Menunggu PO'], ['L:AMAN', 'Level: Aman']].map(function (v) { return '<option value="' + v[0] + '"' + (ui.st === v[0] ? ' selected' : '') + '>' + v[1] + '</option>'; }).join('') + '</select>' : '') +
        '<select class="input sm" id="ropOsf" title="Filter tambahan"><option value="">Semua material</option><option value="os"' + (ui.osf === 'os' ? ' selected' : '') + '>Ada O/S material</option><option value="abi"' + (ui.osf === 'abi' ? ' selected' : '') + '>Teralokasi RKM ABI</option></select>' +
        '</div>';
      var q = ui.q.trim().toLowerCase();
      var match = function (r) { if (ui.osf === 'os' && !(r.osT || r.osN)) return false; if (ui.osf === 'abi' && !(r.rkmAbi > 0)) return false; return !q || r.m.toLowerCase().indexOf(q) >= 0 || (r.d || '').toLowerCase().indexOf(q) >= 0; };
      var rows;
      if (ui.tab === 'sb') {
        var HIDb = hidGet(), nHidb = 0, nOffb = 0;
        var baseB = R.sb.filter(function (r) {
          var raw = r.off ? r.offStatus : r.status, lv = r.off ? r.lvlOff : r.lvl;
          return match(r) && (ui.st === 'semua' || (ui.st.indexOf('L:') === 0 ? lv === ui.st.slice(2) : ui.st === 'aktif' ? /PERLU|BISA|MENUNGGU/.test(raw) : raw === ui.st));
        });
        baseB.forEach(function (r) { if (HIDb[r.m]) nHidb++; if (r.off) nOffb++; });
        rows = baseB.filter(function (r) {
          if (ui.act === 'aktif' && r.off || ui.act === 'non' && !r.off) return false;
          return ui.vw === 'hid' ? !!HIDb[r.m] : !HIDb[r.m];
        });
        var nPickb = Object.keys(ui.pick).filter(function (k) { return ui.pick[k]; }).length;
        html += vfHtml(nOffb, nHidb, nPickb, R.rutin.concat(R.sb).filter(function (r) { return r.off; }).length) +
          '<div class="small muted" style="margin:6px 0">' + rows.length + ' material · basis pemakaian W202 · DT default ' + R.P.dtSB + ' HK bila kosong</div>' +
          '<div class="table-wrap"><table class="grid rop-table"><thead><tr><th class="rop-cb"><input type="checkbox" data-rop-chkall="1" title="Pilih semua yang tampil"></th><th class="rop-cb">Aktif</th><th>Status W202</th><th>Kode</th><th>Deskripsi</th><th>Kel.</th><th class="num">Tersedia W202</th><th class="num">PO Outst.</th><th class="num">Tersedia W201</th><th class="num">Tersedia W204</th><th class="num">SS</th><th class="num">ROP</th><th class="num">Max</th><th class="num">Saran STO</th><th>Sumber</th><th class="num">Qty Pengadaan</th><th class="num">Est. Nilai</th><th>No OA</th><th>Supplier</th><th>Catatan</th></tr></thead><tbody>' +
          rows.slice(0, ui.limit).map(function (r) {
            return '<tr data-rop-m="' + esc(r.m) + '" class="click' + (r.off ? ' rop-off' : '') + (ui.pick[r.m] ? ' rop-picked' : '') + '"><td class="rop-cb"><input type="checkbox" data-rop-chk="' + esc(r.m) + '"' + (ui.pick[r.m] ? ' checked' : '') + '></td><td class="rop-cb">' + swHtml(r) + '</td><td>' + badge(r.off ? r.offStatus : r.status, r.off) + '</td><td class="mono">' + esc(r.m) + '</td><td>' + esc(r.d) + tagsOf(r) + '</td><td>' + esc(r.group || '') + '</td><td class="num"><span class="os-hov" style="display:inline-block">' + (r.osT || r.osM ? '<u style="text-decoration-style:dotted">' + q0(r.avail) + '</u>' : q0(r.avail)) + '<span class="os-tip" style="left:auto;right:0;text-align:left">' + osBreak(r, R, true) + '</span></span></td><td class="num">' + q0(r.poOut) + '</td><td class="num">' + q0(r.w201) + '</td><td class="num">' + q0(r.w202) + '</td><td class="num">' + q1(r.ss) + '</td><td class="num">' + q0(r.rop) + '</td><td class="num">' + q0(r.max) + '</td><td class="num">' + (r.stoQty ? q0(r.stoQty) : '—') + '</td><td>' + esc(r.stoFrom || '') + '</td><td class="num">' + (r.procQty ? q0(r.procQty) : '—') + '</td><td class="num">' + (r.procVal ? nf0.format(Math.round(r.procVal)) : '—') + '</td><td class="mono">' + esc(r.oa || '—') + '</td><td>' + esc(r.vendor || '—') + '</td><td class="small">' + esc((r.notes || []).join('; ')) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      } else {
        var HID = hidGet(), nHid = 0, nOff = 0;
        var base = R.rutin.filter(function (r) {
            if (!match(r)) return false;
            if (ui.tier && r.tier !== ui.tier) return false;
            var raw = r.rStatus || r.status;
            if (ui.st === 'semua') return true;
            if (ui.st === 'aktif') return /KRITIS|RE-ORDER|MENUNGGU/.test(raw);
            return raw === ui.st;
          });
        base.forEach(function (r) { if (HID[r.m]) nHid++; if (r.off) nOff++; });
        rows = base.filter(function (r) {
            if (ui.act === 'aktif' && r.off || ui.act === 'non' && !r.off) return false;
            return ui.vw === 'hid' ? !!HID[r.m] : !HID[r.m];
          });
        var nPick = Object.keys(ui.pick).filter(function (k) { return ui.pick[k]; }).length;
        var allOff = R.rutin.concat(R.sb).filter(function (r) { return r.off; }).length;
        html += vfHtml(nOff, nHid, nPick, allOff) +
          '<div class="small muted" style="margin:6px 0">' + rows.length + ' material · urutan: Kritis, Re-order, Menunggu PO, Aman · klik baris untuk Analisis Pergerakan Material' + (nHid && ui.vw === 'show' ? ' · ' + nHid + ' disembunyikan' : '') + '</div>' +
          '<div class="table-wrap"><table class="grid rop-table"><thead><tr><th class="rop-cb"><input type="checkbox" data-rop-chkall="1" title="Pilih semua yang tampil"></th><th class="rop-cb">Aktif</th><th>Status</th><th>Kode Material</th><th>Deskripsi</th><th>Sat</th><th>Tier FM</th><th class="num">Stok Aktual</th><th class="num">Reservasi Open</th><th class="num">Stok Tersedia</th><th class="num">PO Outst.</th><th class="num">Tersedia + PO</th><th class="num">Safety Stock</th><th class="num">ROP / Min</th><th class="num">Max</th><th>Basis</th><th class="num">Qty To Be Order</th><th class="num">Est. Nilai (Rp)</th><th>Opsi STO</th><th class="num">W201</th><th class="num">W204</th><th class="num">Sisa RKM ' + R.year + '</th><th>No OA</th><th>Supplier</th><th class="num">DT (HK)</th><th class="num">Sisa Nilai Kontrak</th><th></th></tr></thead><tbody>' +
          rows.slice(0, ui.limit).map(function (r) {
            var inCart = ctx.inCart && ctx.inCart(r.m);
            var canOrder = (r.status === 'KRITIS' || r.status === 'RE-ORDER') && r.qtyOrder > 0;
            return '<tr data-rop-m="' + esc(r.m) + '" class="click' + (r.off ? ' rop-off' : '') + (ui.pick[r.m] ? ' rop-picked' : '') + '"><td class="rop-cb"><input type="checkbox" data-rop-chk="' + esc(r.m) + '"' + (ui.pick[r.m] ? ' checked' : '') + '></td><td class="rop-cb">' + swHtml(r) + '</td><td>' + badge(r.rStatus || r.status, r.off) + (r.adj ? ' <span title="Perhitungan disesuaikan manual" style="color:var(--warn)">✎</span>' : '') + '</td><td class="mono">' + esc(r.m) + '</td><td>' + esc(r.d) + tagsOf(r) + '</td><td>' + esc(r.u) + '</td><td>' + esc(r.tier || '—') + '</td><td class="num">' + q0(r.stock) + '</td><td class="num">' + (r.res ? q0(r.res) : '—') + '</td><td class="num"><span class="os-hov" style="display:inline-block">' + (r.osT || r.osM ? '<u style="text-decoration-style:dotted">' + q0(r.avail) + '</u>' : q0(r.avail)) + '<span class="os-tip" style="left:auto;right:0;text-align:left">' + osBreak(r, R, true) + '</span></span></td><td class="num">' + q0(r.poOut) + '</td><td class="num">' + q0(r.availPO) + '</td><td class="num">' + nf2.format(r.rSs) + '</td><td class="num"><b>' + q0(r.rRop) + '</b></td><td class="num">' + q0(r.rMax) + '</td><td class="small">' + r.basis + '</td><td class="num"><b>' + (r.qtyOrder ? q0(r.qtyOrder) : '—') + '</b></td><td class="num">' + (r.valOrder ? nf0.format(Math.round(r.valOrder)) : '—') + '</td><td>' + (r.sto ? '<span class="rop-st warn">BISA STO ' + esc(r.stoFromR) + '</span>' : '') + '</td><td class="num">' + (r.w201 ? q0(r.w201) : '—') + '</td><td class="num">' + (r.w202 ? q0(r.w202) : '—') + '</td><td class="num">' + (r.rkm > 0 ? q0(r.rkmSisa) : '—') + '</td><td class="mono">' + esc(r.oa || '—') + '</td><td class="small">' + esc(r.vendor || '—') + '</td><td class="num">' + r.rDt + '</td><td class="num">' + (r.sisa != null ? nf0.format(Math.round(r.sisa)) : '—') + '</td><td>' +
              (canOrder && ctx.addOrder ? '<button class="btn sm' + (inCart ? '' : ' primary') + '" data-rop-order="' + esc(r.m) + '" data-qty="' + r.qtyOrder + '" title="Masukkan ke Call Order (RO) dengan qty to be order">' + (inCart ? '✓ Call Order' : '+ Call Order') + '</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
      if (rows.length > ui.limit) html += '<div style="text-align:center;margin-top:10px"><button class="btn sm" data-rop-more="1">Tampilkan lebih banyak (' + (rows.length - ui.limit) + ' lagi)</button></div>';
      html += '</div>' + paramCard(R);
      view.innerHTML = html;
      bind(view, renderNotif);
      bindBasis(view, renderNotif);
    }
    // ringkasan seluruh material per basis movement type
    function overviewCard(R0, nv, onCek) {
      var cur = R0.basis.cfg, rows = [{ k: '', label: 'Pengaturan aktif — ' + esc(basisShort(cur)) + ' · ' + esc(FMB[cur.fm].short), R: R0 }];
      B_ORDER.forEach(function (b) { var Rb = buildView(b); if (Rb) rows.push({ k: b, label: b === 'all' ? 'Semua (291+949+351) · Pergerakan Material gabungan' : '<span class="rb-mvt">' + b + '</span> ' + esc(BASIS[b].label) + ' · Pergerakan Material ' + b, R: Rb }); });
      var on = nv || '';
      return '<div class="card card-pad"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h4 class="section-title" style="margin:0">Ringkasan seluruh material per movement type</h4>' +
        (onCek ? '<span class="small muted">Basis aktif: <b>' + esc(basisShort(cur)) + ' · ' + esc(FMB[cur.fm].short) + '</b> — diatur di <a href="#/rop">Notifikasi Re-Order Point</a></span></div>' :
        '<div class="chips"><span class="small muted">Tampilkan daftar dengan basis:</span><button class="chip-toggle' + (!on ? ' on' : '') + '" data-rb-nv="">Pengaturan aktif</button>' + B_ORDER.map(function (b) { return '<button class="chip-toggle' + (on === b ? ' on' : '') + '" data-rb-nv="' + b + '">' + (b === 'all' ? 'Semua' : esc(BASIS[b].short)) + '</button>'; }).join('') + '</div></div>') +
        '<div class="table-wrap" style="margin-top:8px"><table class="grid"><thead><tr><th>Basis</th><th class="num">Kritis</th><th class="num">Re-order</th><th class="num">Menunggu PO</th><th class="num">Aman</th><th class="num">Non-FM</th><th class="num">Material FM</th><th class="num">Est. nilai order (Kritis + Re-order)</th></tr></thead><tbody>' +
        rows.map(function (x) {
          var t = x.R.sum, fm = t.kritis + t.reorder + t.menunggu + t.aman;
          return '<tr data-rb-nv="' + x.k + '"' + (x.k === on ? ' class="rb-act"' : '') + '><td>' + x.label + '</td><td class="num" style="color:var(--bad)"><b>' + q0(t.kritis) + '</b></td><td class="num" style="color:var(--warn)"><b>' + q0(t.reorder) + '</b></td><td class="num">' + q0(t.menunggu) + '</td><td class="num">' + q0(t.aman) + '</td><td class="num">' + q0(t.nonFM) + '</td><td class="num">' + q0(fm) + '</td><td class="num">' + rp(t.valOrder) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="small muted" style="margin-top:6px">General Material saja (D&amp;P · Chemical · OCTG tidak bergantung tier). Semua angka bersih setelah pembatalan 292 / 950 / 352. ' + (onCek ? 'Klik baris untuk membuka daftar materialnya di Notifikasi Re-Order Point dengan basis itu (tampilan saja).' : 'Klik baris atau tombol untuk menampilkan kartu &amp; daftar di bawah dengan basis itu — hanya tampilan; notifikasi resmi &amp; angka di menu tetap mengikuti pengaturan aktif.') + '</div></div>';
    }

    function paramCard(R) {
      var P = R.P;
      return '<details class="card card-pad"><summary class="section-title" style="cursor:pointer">Cara hitung &amp; parameter</summary><ol class="steps small">' +
        '<li>Pemakaian W202 dari <b>ZMB51</b> (padanan KIMAP lama → baru digabung). Rata-rata bulanan dihitung dari 2 basis 24 bulan: <b>STATIS</b> (Jan ' + (R.year - 2) + ' – Des ' + (R.year - 1) + ') dan <b>BERJALAN</b> (24 bulan s.d. cut-off ' + fd(R.cut) + '); dipakai basis dengan rata-rata tertinggi.</li>' +
        '<li>Lead time = delivery time kontrak (List Kontrak Zona 7 / ZEN Tools, default ' + P.dtDef + ' HK) + order point ' + P.op + ' HK. ' + P.hk + ' HK = 1 bulan.</li>' +
        '<li>Safety Stock = ' + P.sf + ' × std dev bulanan × √(lead time ÷ ' + P.hk + ') · ROP/Min = ⌈SS + pemakaian selama lead time⌉ · Max = ⌈ROP + ' + P.maxM + ' bulan pemakaian⌉.</li>' +
        '<li>Hanya material <b>fast moving</b> (keluar di ' + (R.year - 2) + ' dan/atau ' + (R.year - 1) + ' → Tier 1 / Tier 2) yang masuk notifikasi. <b>Stok tersedia = stok SAP W202 (ZMB52, batch ZNORMAL + ZSURPLUS) − O/S transaksi (Laporan Pass Material: In Progress tanpa GI Slip, dicek silang MB51) ± O/S manual</b>; reservasi MB25 hanya info; PO outstanding dari ME2M (<i>Still to be delivered</i>).</li>' +
        '<li>Status: AMAN bila stok tersedia ≥ ROP · MENUNGGU PO bila tersedia + PO ≥ ROP · KRITIS bila tersedia &lt; SS · selain itu RE-ORDER. Qty to be order = Max − (tersedia + PO), dibatasi sisa nilai kontrak ÷ harga.</li>' +
        '<li><b>D&amp;P · Chemical · OCTG</b> (stok bersama Zona 7 — Drilling &amp; Production: wellhead/X-mas tree, packer, plug, landing nipple, sliding door, bit, sucker rod, dll; Chemical; OCTG: tubing, casing, pup joint, pipa; + ' + Object.keys((root.ROP_MASTER || {}).sb || {}).length + ' material master Excel). <b>General Material</b> = selain itu. Bila di bawah ROP → BISA STO dari ' + P.p2 + '/' + P.p3 + ' bila ada stok, selain itu PERLU PENGADAAN.</li></ol></details>';
    }

    // ---------------- Cek Material ----------------
    function renderCek(view, m) {
      var R = build();
      if (!R) { view.innerHTML = emptyMsg(); return; }
      if (m) ui.sel = m;
      if (!ui.sel) ui.sel = (R.rutin[0] && R.rutin[0].m) || null;
      var r = ui.sel ? R.byM[ui.sel] : null;
      var cmp = r && R.basis.state === 'det' ? compareFor(r.m) : null, vb = ui.vb && cmp && cmp[ui.vb] ? ui.vb : null;
      if (vb && !(R.basis.cfg.use === vb)) r = cmp[vb]; else vb = null;
      var html = pickerHtml(R) + basisPanel(R, 'fm') + '<div id="ropRes"></div>';
      if (!r) { view.innerHTML = html + '<div class="card empty"><h3>Material tidak ditemukan</h3><p>Material belum pernah keluar / di-PO di W202 sejak ' + R.P.histStart + ' dan tidak ada stoknya.</p></div>'; bindCek(view); return; }
      var isSB = !!r.sb;
      var stName = isSB ? r.status : r.rStatus;
      var ordQ = isSB ? (r.procQty || 0) : r.qtyOrder;
      var ordOk = !!ctx.addOrder && ordQ > 0 && (isSB ? (stName === 'PERLU PENGADAAN' || stName === 'BISA STO') : (stName === 'KRITIS' || stName === 'RE-ORDER'));
      html += '<div class="card card-pad"><div class="rop-title"><div><div class="mono small muted">' + esc(r.m) + '</div><h2 style="margin:2px 0">' + esc(r.d) + '</h2><div class="small muted">Satuan: ' + esc(r.u) + ' · Lead time ' + (isSB ? r.lt : r.rLt) + ' HK · Basis ' + r.basis + (R.basis.state === 'det' ? ' · <b>pemakaian dari ' + esc(vb ? BASIS[vb].short : basisShort(R.basis.cfg)) + '</b>' + (vb ? ' <span class="rop-st warn">tampilan saja</span>' : '') : '') + '</div></div><div class="rop-badges">' +
        (isSB ? '<span class="rop-st sb">' + esc(r.group || 'D&P · CHEMICAL · OCTG') + '</span>' : '') + badge(stName, r.off) + (true ? '<span class="rop-sw-lbl" title="Material nonaktif tidak dihitung Kritis / Re-order dan tidak dikirim ke Telegram">' + swHtml(r) + ' ' + (r.off ? 'Nonaktif' : 'Aktif') + '</span>' : '') + (r.adj && !isSB ? '<span class="rop-st warn" title="Perhitungan material ini disesuaikan manual">✎ DISESUAIKAN</span>' : '') + (r.tier ? '<span class="rop-st info">' + r.tier + '</span>' : '<span class="rop-st">NON-FM</span>') + '</div></div>' +
        '<div class="rop-decision ' + (STC[stName] || '') + '">' + decision(r, R) + '</div>' +
        '<div class="rop-kpis">' +
        '<div class="os-hov">' + kpi('Stok tersedia', q0(r.avail), 'SAP ' + q0(r.stock) + (r.osT ? ' − O/S trx ' + q0(r.osT) : '') + (r.osM ? ' <span class="os-badge">O/S ' + (r.osM > 0 ? '+' : '') + q0(r.osM) + '</span>' : '')) + '<div class="os-tip">' + osBreak(r, R, true) + '</div></div>' +
        kpi('Tersedia + PO', q0(r.availPO), 'PO outstanding ' + q0(r.poOut)) +
        kpi('Safety stock', q1(isSB ? r.ss : r.rSs), 'SF ' + (!isSB && r.sfUsed != null ? r.sfUsed : R.P.sf) + ' × SDL') +
        kpi('ROP / Min', q0(isSB ? r.rop : r.rRop), 'SS + lead time stock ' + q1(isSB ? r.ltStock : r.rLtStock)) +
        kpi('Max', q0(isSB ? r.max : r.rMax), r.adj && r.adj.maxNote ? esc(r.adj.maxNote) : 'ROP + ' + (!isSB && r.maxMUsed != null ? r.maxMUsed : R.P.maxM) + ' bln pemakaian') +
        (isSB ? kpi('Saran STO', r.stoQty ? q0(r.stoQty) : '—', r.stoFrom ? 'dari ' + r.stoFrom : 'W201 ' + q0(r.w201) + ' · W204 ' + q0(r.w202)) + kpi('Qty pengadaan', r.procQty ? q0(r.procQty) : '—', '± ' + rp(r.procVal))
          : kpi('Qty to be order', r.qtyOrder ? q0(r.qtyOrder) : '—', 'Max − (tersedia + PO)') + kpi('Est. nilai order', r.valOrder ? fmtShort(r.valOrder) : '—', rp(r.valOrder) + ' · harga ' + rp(r.price))) +
        kpi('Pemakaian / bulan', q1(isSB ? r.avg : r.rAvg), 'basis ' + r.basis) +
        '</div>' +
        (!isSB && r.sto ? '<div class="rop-note warn">⇄ BISA STO – tersedia W201: ' + q0(r.w201) + ' · W204: ' + q0(r.w202) + ' ' + esc(r.u) + '. Pertimbangkan STO dari ' + esc(r.stoFromR) + ' sebelum PR/PO.</div>' : '') +
        (r.notes && r.notes.length ? '<div class="rop-note">Catatan: ' + esc(r.notes.join(' · ')) + '</div>' : '') +
        (ordOk ? '<div style="margin-top:10px"><button class="btn primary" data-rop-order="' + esc(r.m) + '" data-qty="' + ordQ + '">+ Masukkan ke Call Order (' + q0(ordQ) + ' ' + esc(r.u) + ')</button> <button class="btn" data-act="analisa" data-m="' + esc(r.m) + '">Analisa Material (MB51)</button> ' + adjBtn(r, isSB) + '</div>' : '<div style="margin-top:10px"><button class="btn sm" data-act="analisa" data-m="' + esc(r.m) + '">Analisa Material (MB51)</button> ' + adjBtn(r, isSB) + '</div>') +
        (!vb ? adjPanel(r, R) : '') +
        '</div>';
      if (!vb) html += osPanel(r, R);
      if (cmp) html += compareCard(cmp, vb || R.basis.cfg.use, R);
      // panel info
      var ct = r.contract;
      html += rkmCard(r, R);
      html += '<div class="rop-panels">' +
        panel('Kontrak &amp; PO', [
          ['Supplier', esc(r.vendor || '—')], ['No OA', r.oa ? '<a href="#/kontrak/' + esc(r.oa) + '" class="mono">' + esc(r.oa) + '</a>' : '—'],
          ['Judul kontrak', esc((ct && ct.title) || '—')], ['Delivery / lead time', (isSB ? r.dt : r.rDt) + ' / ' + (isSB ? r.lt : r.rLt) + ' HK' + (ct && ct.dt ? '' : ' (default)')],
          ['Sisa nilai kontrak', r.sisa != null ? rp(r.sisa) : '—'], ['Sisa waktu kontrak', r.sisaHari != null ? nf0.format(r.sisaHari) + ' hari' + (ct && ct.ve ? ' (s/d ' + fd(ct.ve) + ')' : '') : '—'],
          ['Harga satuan', rp(r.price)], ['PO outstanding (akan datang)', q0(r.poOut) + (r.nPoOpen ? ' · ' + r.nPoOpen + ' item PO open' : '')], ['Status PO', r.nPoOpen ? 'ADA PO OUTSTANDING' : 'TIDAK ADA PO']
        ]) +
        panel('Pemakaian &amp; aging', [
          ['Tier fast moving (' + (R.year - 2) + '–' + (R.year - 1) + ')', r.tier || '–'], ['Keluar ' + (R.year - 2) + ' / ' + (R.year - 1), q0(r.qA) + ' / ' + q0(r.qB) + ' ' + esc(r.u)],
          ['Rata2/bln basis statis', q1(r.avgS)], ['Rata2/bln basis berjalan', q1(r.avgR)], ['Basis dipakai (tertinggi)', r.basis],
          ['Std dev bulanan', q1(isSB ? r.sd : r.rSd)], ['Keluar terakhir', r.last ? fd(r.last) + ' · ' + nf0.format(r.daysSince) + ' hari' : '—'],
          ['Bulan ada keluar (24 bln)', q0(r.nMonths)], ['Stok W202 Jatibarang', q0(r.stock) + ' ' + esc(r.u || '')], ['Stok W201 Subang', q0(r.w201) + ' ' + esc(r.u || '')],
          ['Stok W204 Tambun', q0(r.w202) + ' ' + esc(r.u || '')], ['Opsi BAU', bauCell(r)]
        ]) + '</div>';
      // grafik
      var ag = root.ROP.aging(seriesOf(r.m), R.year, R.P.histStart);
      html += '<div class="rop-charts">' +
        chartCard('Stok vs SS / ROP / Max', chartStock(r, isSB)) +
        chartCard('Jumlah issue per tahun (aging)', chartYears(ag)) +
        chartCard('Pemakaian 24 bulan s.d. cut-off', chartMonths(r, R)) + '</div>';
      // tabel aging + GI terakhir + riwayat PO
      var gis = Object.keys(seriesOf(r.m)).filter(function (d) { return seriesOf(r.m)[d] > 0; }).sort().reverse().slice(0, 5);
      html += '<div class="rop-panels">' +
        '<div class="card card-pad rop-aging"><h4 class="section-title">Pergerakan per tahun (aging)</h4><div class="table-wrap"><table class="grid rop-aging-t"><thead><tr><th>Tahun</th>' + ag.map(function (a) { return '<th>' + a.y + '</th>'; }).join('') + '</tr></thead><tbody>' +
        '<tr><td>Jumlah issue (baris GI)</td>' + ag.map(function (a) { return '<td>' + (a.n || '—') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Qty issued</td>' + ag.map(function (a) { return '<td>' + (a.q ? q0(a.q) : '—') + '</td>'; }).join('') + '</tr>' +
        '<tr><td>Kategori</td>' + ag.map(function (a) { return '<td><span class="rop-age ' + a.cat.split(' ')[0].toLowerCase() + '">' + a.cat + '</span></td>'; }).join('') + '</tr></tbody></table></div></div>' +
        '<div class="card card-pad"><h4 class="section-title">5 tanggal pengeluaran terakhir</h4>' + (gis.length ? '<table class="grid"><thead><tr><th>#</th><th>Tanggal posting</th><th class="num">Qty</th></tr></thead><tbody>' + gis.map(function (d, i) { return '<tr><td>' + (i + 1) + '</td><td>' + fd(d) + '</td><td class="num">' + q0(seriesOf(r.m)[d]) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="muted small">Belum ada pengeluaran di W202.</div>') + '</div></div>';
      var rl = (R.resList && R.resList[r.m]) || [];
      html += '<div class="card card-pad"><h4 class="section-title">Reservasi open W202 (MB25)</h4>' + (rl.length ? '<div class="table-wrap"><table class="grid"><thead><tr><th>No Reservasi / Item</th><th>Tgl Kebutuhan</th><th class="num">Qty Reservasi</th><th class="num">Sudah Diambil</th><th class="num">Qty Open</th><th>Pemohon / Penerima</th><th>Cost Center / Order</th></tr></thead><tbody>' +
        rl.slice().sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); }).map(function (x) { return '<tr><td class="mono">' + esc(x.res) + (x.item ? ' / ' + esc(x.item) : '') + '</td><td>' + fd(x.date) + '</td><td class="num">' + q0(x.req) + '</td><td class="num">' + q0(x.wd) + '</td><td class="num"><b>' + q0(x.open) + '</b></td><td class="small">' + esc(x.rcp || '—') + '</td><td class="small">' + esc([x.cc, x.order].filter(Boolean).join(' · ') || '—') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '<div class="muted small">' + (S.ds.mb25 ? 'Tidak ada reservasi open untuk material ini.' : 'Data MB25 belum diupload.') + '</div>') + '</div>';
      html += '<div class="card card-pad"><h4 class="section-title">Riwayat PO W202 (terbaru di atas)</h4>' + (r.pos.length ? '<div class="table-wrap"><table class="grid"><thead><tr><th>No PO / Item</th><th>Tgl PO</th><th>Supplier</th><th>No OA</th><th class="num">Qty PO</th><th class="num">Still to deliver</th><th>Status</th><th class="num">Harga (Rp)</th></tr></thead><tbody>' +
        r.pos.slice(0, 15).map(function (p) { return '<tr><td class="mono">' + esc(p.po) + ' / ' + esc(p.item) + '</td><td>' + fd(p.date) + '</td><td class="small">' + esc(p.vendor || '') + '</td><td class="mono">' + esc(p.oa || '—') + '</td><td class="num">' + q0(p.qty) + '</td><td class="num">' + q0(p.open) + '</td><td>' + (p.open > 0 ? '<span class="rop-st info">OUTSTANDING</span>' : '<span class="small muted">SELESAI</span>') + '</td><td class="num">' + nf0.format(p.price || 0) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' + (r.pos.length > 15 ? '<div class="small muted">Menampilkan 15 dari ' + r.pos.length + ' item PO.</div>' : '') : '<div class="muted small">' + (S.ds.oa && S.ds.oa.pos && S.ds.oa.pos.length ? 'Tidak ada PO W202 untuk material ini.' : 'Data PO belum ada — upload ulang file ME2M.') + '</div>') + '</div>';
      view.innerHTML = html;
      bindCek(view);
      if (!vb) bindOs(view, r);
    }
    function seriesOf(m) {
      if (cache.det && cache.inp && cache.inp.gi) { var sr = cache.inp.gi[m] || {}, o2 = {}; Object.keys(sr).forEach(function (d) { if (sr[d] > 0) o2[d] = sr[d]; }); return o2; }
      var K = (root.ROP_MASTER || {}).kimap || {}, out = {};
      [m].concat(Object.keys(K).filter(function (o) { return K[o] === m; })).forEach(function (code) {
        var a = S.ds.mb51 && S.ds.mb51.agg[code], p = a && a.p && a.p[DEFAULT_P.home];
        if (p) Object.keys(p).forEach(function (d) { out[d] = (out[d] || 0) + p[d]; });
      });
      return out;
    }
    function decision(r, R) {
      var u = esc(r.u);
      if (r.sb) {
        if (r.status === 'BISA STO') return '⇄ BISA STO – stok W202 ' + q0(r.avail) + ' ' + u + ' di bawah ROP ' + q0(r.rop) + '. Ajukan STO ' + q0(r.stoQty) + ' ' + u + ' dari ' + esc(r.stoFrom) + (r.procQty ? '; sisa ' + q0(r.procQty) + ' via pengadaan' : '') + '.';
        if (r.status === 'PERLU PENGADAAN') return '⚠ PERLU PENGADAAN – stok W202 ' + q0(r.avail) + ' ' + u + ' di bawah ROP ' + q0(r.rop) + ' dan W201/W204 tidak ada stok. Pengadaan ' + q0(r.procQty) + ' ' + u + ' (± ' + rp(r.procVal) + ')' + (r.oa ? ' · OA ' + esc(r.oa) + ' – ' + esc(r.vendor) : '') + '.';
        if (r.status === 'MENUNGGU PO') return '⏳ MENUNGGU PO – stok W202 di bawah ROP, tertutup PO outstanding ' + q0(r.poOut) + ' ' + u + '. Pantau kedatangan.';
        if (r.status === 'CUKUP') return '✓ CUKUP – stok W202 ' + q0(r.avail) + ' ' + u + ' ≥ ROP ' + q0(r.rop) + '.';
        return 'Material D&P · Chemical · OCTG ini tidak dipakai W202 dalam 24 bulan terakhir.';
      }
      var s = r.rStatus;
      if (s === 'KRITIS') return '⚠ KRITIS – stok tersedia ' + q0(r.avail) + ' ' + u + ' di bawah safety stock ' + q1(r.rSs) + '. Kebutuhan order ' + q0(r.qtySaran) + ' ' + u +
        (r.qtyKontrak != null && r.qtyKontrak < r.qtySaran ? (r.qtyKontrak > 0 ? ' – sisa nilai kontrak hanya cukup ' + q0(r.qtyKontrak) + ' (± ' + rp(r.valOrder) + '), perlu kontrak/PR tambahan' : ' – sisa nilai kontrak tidak cukup, perlu kontrak/PR baru') : ' (± ' + rp(r.valOrder) + ')') +
        (r.oa ? ' · OA ' + esc(r.oa) + ' – ' + esc(r.vendor) : '') + '.';
      if (s === 'RE-ORDER') return '↻ RE-ORDER – stok tersedia ' + q0(r.avail) + ' ' + u + ' di bawah ROP ' + q0(r.rRop) + '. Order ' + q0(r.qtyOrder) + ' ' + u + ' (± ' + rp(r.valOrder) + ')' + (r.oa ? ' · OA ' + esc(r.oa) + ' – ' + esc(r.vendor) : '') + '.';
      if (s === 'MENUNGGU PO') return '⏳ MENUNGGU PO – stok tersedia ' + q0(r.avail) + ' ' + u + ' di bawah ROP ' + q0(r.rRop) + ', tertutup PO outstanding ' + q0(r.poOut) + ' ' + u + '. Pantau kedatangan.';
      if (s === 'AMAN') return '✓ AMAN – stok tersedia ' + q0(r.avail) + ' ' + u + ' ≥ ROP ' + q0(r.rRop) + '.';
      return 'BUKAN FAST MOVING – tidak keluar di ' + (R.year - 2) + ' maupun ' + (R.year - 1) + ', tidak masuk notifikasi ROP.';
    }
    function fmtShort(n) { return n >= 1e9 ? 'Rp ' + nf2.format(n / 1e9) + ' M' : n >= 1e6 ? 'Rp ' + nf1.format(n / 1e6) + ' jt' : rp(n); }
    // ---------- O/S material (transaksi dari Laporan Pass Material + manual per KIMAP) ----------
    // lencana O/S + ABI di daftar material (popup ABI dari Monitoring RKM: alokasi sumur/proyek & stok Zona 7)
    function tagsOf(r) {
      var t = '';
      if (r.osT || r.osN) t += ' <span class="os-badge" title="Ada O/S material (transaksi / manual)">O/S ' + (r.osM - r.osT > 0 ? '+' : '') + q0(r.osM - r.osT) + '</span>';
      if (r.rkmAbi > 0 && ctx.abiPop) { var ap = ctx.abiPop(r.m); if (ap) t += ' <span class="abi-hov">' + ap.badge + '<span class="abi-pop">' + ap.pop + '</span></span>'; }
      return t;
    }
    var OS_KAT = ['Selisih fisik historis', 'Proses UPP', 'Tidak layak pakai', 'Lainnya'];
    function osBreak(r, R, tip) {
      var o = S.idx && S.idx.mats.get(r.m), x = (o && o.stX) || {}, u = esc(r.u || ''), home = R.P.home;
      var xs = Object.keys(x).filter(function (k) { return k.split('|')[0] === home && x[k]; }).map(function (k) { return esc(k.split('|')[1]) + ' ' + q0(x[k]); });
      var row = function (l, v, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + l + '</td><td class="num">' + v + '</td></tr>'; };
      return (tip ? '<b>Rincian stok tersedia</b>' : '') + '<table class="grid os-bt"><tbody>' +
        row('Stok on hand SAP (ZNORMAL + ZSURPLUS)', q0(r.stock) + ' ' + u) +
        row('− O/S transaksi <span class="muted small">(Pass Material In Progress, belum GI)</span>', r.osT ? '<span class="rkm-neg">−' + q0(r.osT) + '</span>' : (R.hasPass ? '0' : '<span class="muted">belum ada data</span>')) +
        row('± O/S material manual', r.osM ? '<span class="' + (r.osM < 0 ? 'rkm-neg' : '') + '">' + (r.osM > 0 ? '+' : '') + q0(r.osM) + '</span>' : '0') +
        row('<b>= Stok tersedia</b>', '<b>' + q0(r.avail) + ' ' + u + '</b>', 'os-tot') + '</tbody></table>' +
        '<div class="small muted" style="margin-top:4px">Reservasi open MB25 ' + q0(r.res) + ' ' + u + ' hanya info (tidak dikurangkan)' + (xs.length ? ' · batch tidak dihitung: ' + xs.join(', ') : '') + '</div>';
    }
    function osPanel(r, R) {
      var L = ((S.osMan && S.osMan.m) || {})[r.m] || [], T = (R.osTL && R.osTL[r.m]) || [], home = R.P.home, u = esc(r.u || ''), can = !!(ctx.canOs && ctx.canOs());
      var tq = L.reduce(function (a, x) { return a + (+x.qty || 0); }, 0), open = ui.osOpen === r.m;
      var tag = L.length ? L.length + ' catatan · ' + (tq > 0 ? '+' : '') + q0(tq) + ' ' + u : 'belum ada catatan';
      var trx = T.filter(function (x) { return x.pl === home; });
      var html = '<details class="card card-pad os-card" id="osPanel"' + (open ? ' open' : '') + ' data-os-m="' + esc(r.m) + '"><summary><span class="os-tag' + (L.length || r.osT ? '' : ' none') + '">' + tag + (r.osT ? ' · trx −' + q0(r.osT) : '') + '</span>' +
        '<b class="os-ttl">✎ O/S MATERIAL</b> <span class="small muted">— transaksi (Laporan Pass Material) &amp; koreksi manual per KIMAP (selisih stok, FUPP, kondisi material, dll)</span></summary>';
      if (!open) return html + '</details>';
      html += '<div class="os-grid"><div><div class="os-h">RINCIAN STOK TERSEDIA</div>' + osBreak(r, R, false) + '</div><div><div class="os-h">CATATAN O/S MANUAL</div>' +
        (L.length ? '<div class="table-wrap"><table class="grid"><thead><tr><th>Tanggal</th><th>Kategori</th><th class="num">Qty</th><th>Keterangan</th><th>Oleh</th><th></th></tr></thead><tbody>' +
          L.slice().sort(function (a, b) { return (b.tgl || '').localeCompare(a.tgl || ''); }).map(function (x) {
            return '<tr><td>' + fd(x.tgl) + '</td><td>' + esc(x.kat || '') + '</td><td class="num' + (x.qty < 0 ? ' rkm-neg' : '') + '">' + (x.qty > 0 ? '+' : '') + q0(x.qty) + '</td><td>' + esc(x.ket || '') + '</td><td class="small muted">' + esc(x.by || '') + '</td><td>' +
              (can ? '<button class="btn sm danger" data-os-del="' + esc(x.id) + '">Hapus</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="muted small">Belum ada catatan O/S manual untuk material ini.</div>') + '</div></div>' +
        '<div class="os-h" style="margin-top:14px">O/S TRANSAKSI — LAPORAN PASS MATERIAL (' + esc(home) + ')</div>' +
        (trx.length ? '<div class="table-wrap"><table class="grid"><thead><tr><th>Tanggal</th><th>No. Dokumen</th><th>No. Reservasi</th><th>Tujuan</th><th class="num">Qty</th><th>Cek MB51</th></tr></thead><tbody>' +
          trx.map(function (x) { return '<tr><td>' + fd(x.date) + '</td><td class="mono small">' + esc(x.doc) + '</td><td class="mono small">' + esc(x.res || '—') + '</td><td class="small">' + esc(x.tujuan || '') + '</td><td class="num">' + q0(x.q) + '</td><td>' +
            (x.done ? '<span class="rkm-st ok">sudah GI di MB51 — tidak dikurangi</span>' : '<span class="rkm-st bad">material issued (outstanding)</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          (R.osCheck ? '' : '<div class="small muted" style="margin-top:4px">Detail transaksi ZMB51 belum termuat — cek silang GI menunggu data.</div>')
          : '<div class="muted small">' + (R.hasPass ? 'Tidak ada pass In Progress tanpa No. GI Slip untuk material ini.' : 'Laporan Pass Material belum diupload (menu Upload Database).') + '</div>');
      if (can) html += '<div class="os-form"><label>Kategori<select class="select sm" id="osKat">' + OS_KAT.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></label>' +
        '<label>Qty (+ / −)<input class="input sm" id="osQty" type="number" step="any" placeholder="mis. -2"></label><label>Keterangan<input class="input sm" id="osKet" maxlength="120" placeholder="mis. selisih stock opname, FUPP dalam proses"></label>' +
        '<label>Tanggal<input class="input sm" id="osTgl" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></label><button class="btn primary sm" id="osSave">Simpan</button></div><div class="small" id="osErr" style="color:var(--bad);margin-top:6px"></div>';
      return html + '<div class="small muted" style="margin-top:6px">Qty tidak boleh 0 dan stok tersedia hasil akhir tidak boleh negatif. Setelah simpan / hapus, status (Kritis / Re-order / Aman) &amp; qty order dihitung ulang. Tersimpan terenkripsi untuk semua pengguna.</div></details>';
    }
    function bindOs(view, r) {
      var p = view.querySelector('#osPanel'); if (!p) return;
      p.addEventListener('toggle', function () { var o = p.open; if ((ui.osOpen === r.m) !== o) { ui.osOpen = o ? r.m : null; renderCek(view); } });
      var sv = p.querySelector('#osSave');
      if (sv) sv.addEventListener('click', function () {
        var q = +p.querySelector('#osQty').value, ket = p.querySelector('#osKet').value.trim(), kat = p.querySelector('#osKat').value, tgl = p.querySelector('#osTgl').value, err = p.querySelector('#osErr');
        if (!q || !isFinite(q)) { err.textContent = 'Qty tidak boleh 0 / kosong.'; return; }
        if (r.avail + q < 0) { err.textContent = 'Stok tersedia akan menjadi negatif (' + q0(r.avail + q) + '). Maksimal pengurangan ' + q0(r.avail) + ' ' + (r.u || '') + '.'; return; }
        if (!ket) { err.textContent = 'Isi keterangan (alasan O/S).'; return; }
        ctx.saveOs(r.m, function (L, who) { L.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), qty: q, kat: kat, ket: ket, tgl: tgl, by: who, at: new Date().toISOString() }); return L; }, (q > 0 ? '+' : '') + q + ' ' + kat)
          .then(function () { if (ctx.rerender) ctx.rerender(); }, function (e) { err.textContent = 'Gagal menyimpan: ' + e.message; });
      });
      p.querySelectorAll('[data-os-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-os-del'), L = ((S.osMan && S.osMan.m) || {})[r.m] || [], x = L.filter(function (y) { return y.id === id; })[0];
          if (!x) return;
          if (r.avail - x.qty < 0) { ctx.toast && ctx.toast('Tidak bisa dihapus: stok tersedia akan negatif', true); return; }
          if (!confirm('Hapus catatan O/S ' + (x.qty > 0 ? '+' : '') + x.qty + ' (' + x.kat + ')?')) return;
          ctx.saveOs(r.m, function (L2) { return L2.filter(function (y) { return y.id !== id; }); }, 'hapus ' + x.kat).then(function () { if (ctx.rerender) ctx.rerender(); }, function () {});
        });
      });
    }
    function kpi(l, v, s) { return '<div class="rop-kpi"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>'; }
    // Opsi BAU di panel Pemakaian & aging: dropdown field yang punya stok + qty + tombol ke Call Order
    function bauCell(r) {
      if (!ctx.bauSources) return '—';
      var src = ctx.bauSources(r.m), u = esc(r.u || '');
      if (!src.length) return '<span class="small muted">Tidak ada stok di field lain</span>';
      var need = r.sb ? (r.stoQty || r.procQty || 0) : (r.qtySaran || r.qtyOrder || 0);
      var cur = ctx.inBAU ? ctx.inBAU(r.m) : null;
      var curTxt = cur ? Object.keys(cur).map(function (k) { var s0 = src.filter(function (x) { return x.key === k; })[0]; return (s0 ? s0.label : k.replace(/^[FP]:/, '')) + ' ' + q0(cur[k]); }).join(', ') : '';
      return '<div class="rop-bau-cell"><select class="input sm" id="ropBauSrc">' +
        src.map(function (x) { return '<option value="' + esc(x.key) + '" data-stock="' + x.stock + '" data-label="' + esc(x.label) + '">' + esc(x.label) + ' — stok ' + q0(x.stock) + ' ' + u + '</option>'; }).join('') +
        '</select><div class="rop-bau-act"><input class="input sm" id="ropBauQty" type="number" min="1" step="any" value="' + Math.max(1, Math.min(need || 1, src[0].stock)) + '" title="Qty BAU">' +
        '<button class="btn sm primary" id="ropBauAdd" data-m="' + esc(r.m) + '" title="Masukkan ke Call Order sebagai BAU">+ BAU</button></div>' +
        (curTxt ? '<div class="small" style="color:var(--warn)">Sudah di Call Order: ' + esc(curTxt) + '</div>' : '') + '</div>';
    }
    function rkmCard(r, R) {
      var Y = R.year, u = esc(r.u || '');
      var head = '<div class="card card-pad rop-rkm"><h4 class="section-title">Kebutuhan RKM ' + Y + ' vs realisasi</h4>';
      if (!R.hasRkm) return head + '<div class="muted small">Data RKM belum diupload — upload file RKM ' + Y + ' di menu <a href="#/data">Upload Database</a> (1x setahun).</div></div>';
      if (!(r.rkm > 0)) return head + '<div class="muted small">Material ini tidak ada di RKM ' + Y + '.' + (r.ytd > 0 ? ' Sudah keluar ' + q0(r.ytd) + ' ' + u + ' di ' + Y + ' tanpa RKM.' : '') + '</div></div>';
      var pct = r.rkmPct != null ? Math.round(r.rkmPct * 100) : 0;
      var kv = [['RKM tahun ' + Y, q0(r.rkm) + ' ' + u], ['— RKM ABO (operasi)', q0(r.rkmAbo || 0) + ' ' + u], ['— RKM ABI Subsurface (drilling / WO)', q0(r.rkmAbiSub || 0) + ' ' + u], ['— RKM ABI Surface', q0(r.rkmAbiSur || 0) + ' ' + u + (r.rkmAlloc && r.rkmAlloc.length ? ' · ' + r.rkmAlloc.length + ' alokasi' : '')], ['RKM s.d. Q' + R.qNow + ' (quartal berjalan)', q0(r.rkmToQ) + ' ' + u], ['Sudah keluar ' + Y + ' (YTD)', q0(r.ytd) + ' ' + u],
        ['Sisa RKM belum diambil', q0(r.rkmSisa) + ' ' + u], ['Realisasi vs RKM', pct + '%'], ['Reservasi open', q0(r.res) + ' ' + u], ['Stok aktual W202', q0(r.stock) + ' ' + u],
        ['Unit kerja pengusul', esc(r.rkmUk.join(', ') || '—')]];
      var rows = [0, 1, 2, 3].map(function (i) {
        var rk = r.rkmQ[i], re = r.qReal[i];
        return '<tr' + (i + 1 === R.qNow ? ' class="rop-qnow"' : '') + '><td>Q' + (i + 1) + ' ' + Y + (i + 1 === R.qNow ? ' <span class="small muted">(berjalan)</span>' : '') + '</td><td class="num">' + q0((r.rkmQAbo || [])[i] || 0) + '</td><td class="num">' + q0((r.rkmQAbi || [])[i] || 0) + '</td><td class="num">' + q0(rk) + '</td><td class="num">' + q0(re) + '</td><td class="num">' + q0(rk - re) + '</td><td class="num">' + (rk > 0 ? Math.round(re / rk * 100) + '%' : '—') + '</td></tr>';
      }).join('');
      return head + '<div class="rop-rkm-grid"><table class="rop-kv">' + kv.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('') + '</table>' +
        '<div><div class="rop-bar"><span style="width:' + Math.min(100, pct) + '%" class="' + (pct > 100 ? 'over' : '') + '"></span></div><div class="small muted" style="margin:4px 0 10px">Realisasi ' + q0(r.ytd) + ' dari RKM ' + q0(r.rkm) + ' ' + u + ' (' + pct + '%)</div>' +
        '<table class="grid"><thead><tr><th>Quartal</th><th class="num">ABO</th><th class="num">ABI</th><th class="num">RKM</th><th class="num">Realisasi</th><th class="num">Sisa</th><th class="num">% Realisasi</th></tr></thead><tbody>' + rows +
        '<tr><td><b>Total</b></td><td class="num"><b>' + q0(r.rkmAbo || 0) + '</b></td><td class="num"><b>' + q0(r.rkmAbi || 0) + '</b></td><td class="num"><b>' + q0(r.rkm) + '</b></td><td class="num"><b>' + q0(r.ytd) + '</b></td><td class="num"><b>' + q0(r.rkmSisa) + '</b></td><td class="num"><b>' + pct + '%</b></td></tr></tbody></table></div></div>' + abiHtml(r, Y) +
        '<div class="small muted" style="margin-top:8px">Realisasi = pengeluaran gabungan (ZMB51), tidak dipisah ABO/ABI. <a href="#/rkm">Buka Monitoring RKM →</a></div></div>';
    }
    // alokasi RKM ABI / Project ke pekerjaan sumur
    function abiHtml(r, Y) {
      if (!r.rkmAlloc || !r.rkmAlloc.length) return '';
      var u = esc(r.u || '');
      return '<h4 class="section-title" style="margin-top:14px">Alokasi RKM ABI ' + Y + '</h4><table class="grid"><thead><tr><th>Sumur / proyek</th><th class="num">Qty</th><th>Per quartal (Q1–Q4)</th><th>Unit kerja</th></tr></thead><tbody>' +
        r.rkmAlloc.map(function (a) { return '<tr><td><b>' + esc(a.sumur || '(sumur belum diisi)') + '</b> <span class="small muted">' + (a.tipe === 'SUR' ? 'Surface' : 'Subsurface') + '</span></td><td class="num">' + q0(a.qty) + ' ' + u + '</td><td class="small">' + a.q.map(q0).join(' · ') + '</td><td class="small">' + esc(a.uk || '—') + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    function panel(t, rows) { return '<div class="card card-pad"><h4 class="section-title">' + t + '</h4><table class="rop-kv">' + rows.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('') + '</table></div>'; }
    function chartCard(t, svg) { return '<div class="card card-pad"><h4 class="section-title">' + t + '</h4>' + svg + '</div>'; }

    // ---- grafik SVG sederhana ----
    function chartStock(r, isSB) {
      var ss = isSB ? r.ss : r.rSs, rop = isSB ? r.rop : r.rRop, mx = isSB ? r.max : r.rMax;
      var bars = [['Stok aktual', r.stock], ['Stok tersedia', r.avail], ['Tersedia + PO', r.availPO]];
      var top = Math.max(1, mx, ss, rop, r.stock, r.availPO) * 1.15, W = 320, H = 180, pl = 34, pb = 26, ch = H - pb - 8;
      var y = function (v) { return 8 + ch - v / top * ch; };
      var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="rop-svg">';
      [0, .5, 1].forEach(function (f) { var v = top * f; s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" class="gl"/><text x="' + (pl - 4) + '" y="' + (y(v) + 3) + '" class="ax" text-anchor="end">' + nf0.format(v) + '</text>'; });
      var bw = (W - pl) / 3;
      bars.forEach(function (b, i) { var x = pl + i * bw + bw * 0.25, h = Math.max(0, b[1]) / top * ch; s += '<rect x="' + x + '" y="' + (8 + ch - h) + '" width="' + bw * 0.5 + '" height="' + h + '" class="bar"/><text x="' + (x + bw * .25) + '" y="' + (8 + ch - h - 3) + '" class="val" text-anchor="middle">' + nf0.format(b[1]) + '</text><text x="' + (x + bw * .25) + '" y="' + (H - 8) + '" class="ax" text-anchor="middle">' + b[0] + '</text>'; });
      [[ss, 'ss', 'SS'], [rop, 'rop', 'ROP'], [mx, 'mx', 'Max']].forEach(function (L) { s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(L[0]) + '" y2="' + y(L[0]) + '" class="ln ' + L[1] + '"/><text x="' + (W - 2) + '" y="' + (y(L[0]) - 3) + '" class="ax ' + L[1] + '" text-anchor="end">' + L[2] + ' ' + nf1.format(L[0]) + '</text>'; });
      return s + '</svg>';
    }
    function chartYears(ag) {
      var W = 320, H = 180, pl = 26, pb = 22, ch = H - pb - 14, top = Math.max(1, Math.max.apply(null, ag.map(function (a) { return a.n; }))) * 1.15;
      var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="rop-svg">', bw = (W - pl) / ag.length;
      ag.forEach(function (a, i) { var h = a.n / top * ch, x = pl + i * bw + bw * .2; s += '<rect x="' + x + '" y="' + (14 + ch - h) + '" width="' + bw * .6 + '" height="' + h + '" class="bar"/>' + (a.n ? '<text x="' + (x + bw * .3) + '" y="' + (14 + ch - h - 3) + '" class="val" text-anchor="middle">' + a.n + '</text>' : '') + '<text x="' + (x + bw * .3) + '" y="' + (H - 6) + '" class="ax" text-anchor="middle">' + a.y + '</text>'; });
      return s + '</svg>';
    }
    function chartMonths(r, R) {
      var vals = r.basis === 'BERJALAN' || true ? r.bR : r.bS, avg = r.sb ? r.avg : r.rAvg;
      var W = 320, H = 180, pl = 26, pb = 30, ch = H - pb - 10, top = Math.max(1, avg, Math.max.apply(null, vals)) * 1.15;
      var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="rop-svg">', bw = (W - pl) / 24;
      vals.forEach(function (v, i) {
        var h = v / top * ch, x = pl + i * bw + bw * .15, end = R.roll[i][1];
        s += '<rect x="' + x + '" y="' + (10 + ch - h) + '" width="' + bw * .7 + '" height="' + h + '" class="bar"><title>' + fd(R.roll[i][0]) + ' – ' + fd(end) + ': ' + nf0.format(v) + '</title></rect>';
        if (i % 3 === 0) s += '<text x="' + (x + bw * .35) + '" y="' + (H - 14) + '" class="ax" text-anchor="middle">' + BLN[+end.slice(5, 7) - 1] + '-' + end.slice(2, 4) + '</text>';
      });
      var ya = 10 + ch - avg / top * ch;
      s += '<line x1="' + pl + '" x2="' + W + '" y1="' + ya + '" y2="' + ya + '" class="ln rop"/><text x="' + (W - 2) + '" y="' + (ya - 3) + '" class="ax rop" text-anchor="end">rata-rata ' + nf1.format(avg) + '/bln</text>';
      [0, 1].forEach(function (f) { var v = top / 1.15 * f; s += '<text x="' + (pl - 4) + '" y="' + (10 + ch - v / top * ch + 3) + '" class="ax" text-anchor="end">' + nf0.format(v) + '</text>'; });
      return s + '<text x="' + pl + '" y="' + (H - 2) + '" class="ax">Batang = qty keluar per bulan (basis berjalan)</text></svg>';
    }

    // ---------------- event ----------------
    function bind(view, again) {
      view.querySelectorAll('[data-rop-tab]').forEach(function (b) { b.addEventListener('click', function () { ui.tab = b.getAttribute('data-rop-tab'); ui.pick = {}; ui.st = b.getAttribute('data-rop-st') || 'aktif'; ui.limit = 200; again(view); }); });
      var q = view.querySelector('#ropQ');
      if (q) q.addEventListener('input', debounce(function () { ui.q = q.value; ui.limit = 200; again(view); var n = view.querySelector('#ropQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250));
      var st = view.querySelector('#ropSt'); if (st) st.addEventListener('change', function () { ui.st = st.value; ui.limit = 200; again(view); });
      var ti = view.querySelector('#ropTier'); if (ti) ti.addEventListener('change', function () { ui.tier = ti.value; again(view); });
      var osf = view.querySelector('#ropOsf'); if (osf) osf.addEventListener('change', function () { ui.osf = osf.value; ui.limit = 200; again(view); });
      var mo = view.querySelector('[data-rop-more]'); if (mo) mo.addEventListener('click', function () { ui.limit += 300; again(view); });
      view.querySelectorAll('[data-rop-order]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); ctx.addOrder(b.getAttribute('data-rop-order'), +b.getAttribute('data-qty')); again(view); }); });
      view.querySelectorAll('tr[data-rop-m]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('.rop-cb')) return; location.hash = '#/rop-cek/' + encodeURIComponent(tr.getAttribute('data-rop-m')); }); });
      bindVF(view, again);
    }
    // bar filter Status/Tampilan + bar aksi "pilih beberapa" (dipakai General & D&P · Chemical · OCTG)
    function vfHtml(nOff, nHid, nPick, allOff) {
      return '<div class="rop-vf"><span class="muted">Status</span>' +
          [['aktif', 'Aktif'], ['non', 'Nonaktif (' + nOff + ')'], ['all', 'Semua']].map(function (x) { return '<button class="chip-toggle' + (ui.act === x[0] ? ' on' : '') + '" data-rop-act="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
          '<span class="muted" style="margin-left:8px">Tampilan</span>' +
          [['show', 'Ditampilkan'], ['hid', 'Disembunyikan (' + nHid + ')']].map(function (x) { return '<button class="chip-toggle' + (ui.vw === x[0] ? ' on' : '') + '" data-rop-vw="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
          '<span class="spacer"></span><button class="btn sm" data-rop-def="1" title="Status Aktif, tampilkan semua material (hapus semua yang disembunyikan), filter Kritis + Re-order + Menunggu PO">↺ Tampilan default</button>' +
          (allOff && canOff() ? '<button class="btn sm" data-rop-allon="1" title="Aktifkan kembali semua material yang dinonaktifkan (berlaku untuk semua pengguna)">Aktifkan semua (' + allOff + ')</button>' : '') + '</div>' +
          (nPick ? '<div class="rop-bulk"><b>' + nPick + ' dipilih</b><span class="spacer"></span>' +
            '<button class="btn sm" data-rop-bulk="only" title="Sembunyikan semua material lain di tampilan ini">Tampilkan hanya ini</button>' +
            (ui.vw === 'hid' ? '<button class="btn sm" data-rop-bulk="unhide">Tampilkan lagi</button>' : '<button class="btn sm" data-rop-bulk="hide">Sembunyikan</button>') +
            (canOff() ? '<button class="btn sm" data-rop-bulk="on">Aktifkan</button><button class="btn sm" data-rop-bulk="off">Nonaktifkan</button>' : '') +
            '<button class="btn sm" data-rop-bulk="clr" title="Batal pilih">✕</button></div>' : '');
    }
    // filter aktif/nonaktif, tampil/sembunyi, pilih beberapa
    function bindVF(view, again) {
      var visible = function () { return Array.prototype.map.call(view.querySelectorAll('[data-rop-chk]'), function (c) { return c.getAttribute('data-rop-chk'); }); };
      var picked = function () { return Object.keys(ui.pick).filter(function (k) { return ui.pick[k]; }); };
      view.querySelectorAll('[data-rop-act]').forEach(function (b) { b.addEventListener('click', function () { ui.act = b.getAttribute('data-rop-act'); ui.pick = {}; again(view); }); });
      view.querySelectorAll('[data-rop-vw]').forEach(function (b) { b.addEventListener('click', function () { ui.vw = b.getAttribute('data-rop-vw'); ui.pick = {}; again(view); }); });
      view.querySelectorAll('[data-rop-chk]').forEach(function (c) { c.addEventListener('change', function () { ui.pick[c.getAttribute('data-rop-chk')] = c.checked; again(view); }); });
      var pa = view.querySelector('[data-rop-chkall]');
      if (pa) { var vs = visible(); pa.checked = vs.length > 0 && vs.every(function (m) { return ui.pick[m]; }); pa.addEventListener('change', function () { visible().forEach(function (m) { ui.pick[m] = pa.checked; }); again(view); }); }
      var df = view.querySelector('[data-rop-def]');
      if (df) df.addEventListener('click', function () { hidSet({}); ui.act = 'aktif'; ui.vw = 'show'; ui.pick = {}; ui.st = 'aktif'; ui.tier = ''; ui.q = ''; ui.limit = 200; again(view); });
      var ao = view.querySelector('[data-rop-allon]');
      if (ao) ao.addEventListener('click', function () { if (!confirm('Aktifkan kembali semua material yang dinonaktifkan? Berlaku untuk semua pengguna; material Kritis / Re-order akan dihitung & dikirim ke Telegram lagi.')) return; ctx.saveOff([], false, true).then(function () { again(view); }, function () {}); });
      view.querySelectorAll('[data-rop-off]').forEach(function (sw) {
        sw.addEventListener('click', function (e) {
          e.stopPropagation();
          if (!canOff()) return;
          var m = sw.getAttribute('data-rop-off'), turnOff = sw.classList.contains('on');
          ctx.saveOff([m], turnOff).then(function () { again(view); }, function () {});
        });
      });
      view.querySelectorAll('[data-rop-bulk]').forEach(function (b) {
        b.addEventListener('click', function () {
          var a = b.getAttribute('data-rop-bulk'), ms = picked(), H = hidGet();
          if (a === 'clr') { ui.pick = {}; again(view); return; }
          if (!ms.length) return;
          if (a === 'only') { visible().forEach(function (m) { if (ms.indexOf(m) < 0) H[m] = 1; }); ms.forEach(function (m) { delete H[m]; }); hidSet(H); ui.vw = 'show'; ui.pick = {}; again(view); return; }
          if (a === 'hide') { ms.forEach(function (m) { H[m] = 1; }); hidSet(H); ui.pick = {}; again(view); return; }
          if (a === 'unhide') { ms.forEach(function (m) { delete H[m]; }); hidSet(H); ui.pick = {}; again(view); return; }
          if (a === 'on' || a === 'off') ctx.saveOff(ms, a === 'off').then(function () { ui.pick = {}; again(view); }, function () {});
        });
      });
    }
    // ---- pencarian material (gaya Cari Material) ----
    var SEARCH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>';
    var PF = [['KRITIS', 'Kritis'], ['RE-ORDER', 'Re-order'], ['MENUNGGU PO', 'Menunggu PO'], ['AMAN', 'Aman'], ['SB', 'D&P · Chemical · OCTG']];
    // ---- basis movement type ----
    // ---- Adjust perhitungan per material ----
    var ADJ_F = [
      ['basis', 'Basis pemakaian', 'sel'], ['avg', 'Rata-rata pemakaian / bulan (G)', 'n'], ['sd', 'Std dev bulanan (H)', 'n'],
      ['sf', 'Safety factor (SF)', 'n'], ['dt', 'Delivery time (HK)', 'n'], ['op', 'Waktu order point (HK)', 'n'], ['maxM', 'Max = ROP + … bulan pemakaian', 'n'],
      ['ss', 'Safety stock (langsung)', 'n'], ['rop', 'ROP / Min (langsung)', 'n'], ['max', 'Max (langsung)', 'n'], ['maxNote', 'Catatan Max (tampil di bawah angka Max)', 't'],
      ['lot', 'MOQ / kelipatan order (opsional)', 'n'], ['qty', 'Qty to be order (langsung, opsional)', 'n']
    ];
    function adjBtn(r, isSB) {
      var can = !!(ctx.canAdjust && ctx.canAdjust());
      return '<button class="btn' + (r.adj ? ' warn' : '') + '" data-adj-open="' + esc(r.m) + '">' + (can ? '✎ Adjust perhitungan' : 'Lihat rumus perhitungan') + (r.adj ? ' (aktif)' : '') + '</button>';
    }
    function adjAuto(r) {
      // nilai otomatis tanpa penyesuaian (untuk placeholder & pembanding)
      return r.sb && r._sb ? root.ROP.calcSB(r._sb, null, cache.P || DEFAULT_P) : root.ROP.calcRutin(r._b, null, cache.P || DEFAULT_P);
    }
    function adjPanel(r, R) {
      if (ui.adjOpen !== r.m || !r._b) return '';
      var can = !!(ctx.canAdjust && ctx.canAdjust()), dis = can ? '' : ' disabled', a = r.adj || {}, A = adjAuto(r), P = cache.P || DEFAULT_P;
      var auto = { basis: 'Otomatis (tertinggi: ' + (r.sb && r._sb ? r._sb.basis : r._b.basis) + ')', avg: nf2.format(A.rAvg), sd: nf2.format(A.rSd), sf: String(P.sf), dt: String(A.rDt), op: String(P.op), maxM: String(P.maxM), ss: nf2.format(A.rSs), rop: nf0.format(A.rRop), max: nf0.format(A.rMax), lot: 'tidak ada', qty: 'hasil rumus' };
      var field = function (f) {
        var k = f[0], v = a[k] != null ? a[k] : '';
        if (f[2] === 't') return '<label class="adj-f' + (v !== '' ? ' on' : '') + '"><span>' + f[1] + '</span><input class="input sm" type="text" maxlength="80" data-adj="' + k + '" value="' + esc(v) + '" placeholder="mis. maksimal penyimpanan Gudang 20"' + dis + '></label>';
        if (f[2] === 'sel') return '<label class="adj-f"><span>' + f[1] + '</span><select class="input sm" data-adj="basis"' + dis + '><option value="">' + esc(auto.basis) + '</option><option value="STATIS"' + (v === 'STATIS' ? ' selected' : '') + '>STATIS (Jan ' + (R.year - 2) + ' – Des ' + (R.year - 1) + ')</option><option value="BERJALAN"' + (v === 'BERJALAN' ? ' selected' : '') + '>BERJALAN (24 bln s.d. cut-off)</option></select></label>';
        return '<label class="adj-f' + (v !== '' ? ' on' : '') + '"><span>' + f[1] + '</span><input class="input sm" type="number" step="any" min="0" data-adj="' + k + '" value="' + esc(v) + '" placeholder="otomatis: ' + esc(auto[k]) + '"' + dis + '></label>';
      };
      var grp = function (t, ks) { return '<div class="adj-g"><h5>' + t + '</h5><div class="adj-grid">' + ADJ_F.filter(function (f) { return ks.indexOf(f[0]) >= 0; }).map(field).join('') + '</div></div>'; };
      return '<div class="adj-panel" id="adjPanel" data-m="' + esc(r.m) + '">' +
        '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h4 class="section-title" style="margin:0">✎ Adjust perhitungan — ' + esc(r.m) + '</h4>' +
        (r.adj ? '<span class="small muted">Disesuaikan' + (a.by ? ' oleh <b>' + esc(a.by) + '</b>' : '') + (a.at ? ' · ' + fd(String(a.at).slice(0, 10)) : '') + '</span>' : '<span class="small muted">Belum ada penyesuaian — semua memakai rumus otomatis</span>') + '</div>' +
        '<p class="small muted" style="margin:6px 0 10px">Kosongkan kolom untuk memakai nilai otomatis (tertulis di dalam kolom). Isi <b>parameter</b> agar Safety Stock, ROP, Max dan Qty dihitung ulang dengan rumus, atau isi kolom <b>(langsung)</b> untuk menimpa hasilnya. Penyesuaian berlaku untuk semua pengguna dan ikut ke Notifikasi Re-Order Point.</p>' +
        grp('1. Parameter pemakaian', ['basis', 'avg', 'sd']) + grp('2. Parameter lead time &amp; stok', ['sf', 'dt', 'op', 'maxM']) + grp('3. Timpa hasil langsung (opsional)', ['ss', 'rop', 'max', 'maxNote']) + grp('4. Quantity to be order (opsional)', ['lot', 'qty']) +
        '<p class="small muted" style="margin:6px 0 12px"><b>MOQ (Minimum Order Quantity)</b> = jumlah pesanan minimum / kelipatan yang <b>diwajibkan vendor atau kontrak</b> (mis. per pallet, drum, karton). Isi <b>hanya bila material memang mengharuskan minimal order</b> — qty to be order hasil rumus akan dibulatkan ke atas ke kelipatan MOQ. Kosongkan bila tidak ada ketentuan tsb. <b>Qty to be order (langsung)</b> juga opsional: isi untuk menimpa qty hasil rumus, kosongkan untuk memakai rumus.</p>' +
        '<div class="adj-g"><div class="adj-grid">' + (r.sb ? '' :
        '<label class="adj-f"><span>Masuk notifikasi (fast moving)</span><select class="input sm" data-adj="fm"' + dis + '><option value="">Otomatis (' + esc(r._b.tier || 'NON-FM') + ')</option><option value="ya"' + (a.fm === 'ya' ? ' selected' : '') + '>Paksa masuk notifikasi</option><option value="tidak"' + (a.fm === 'tidak' ? ' selected' : '') + '>Keluarkan dari notifikasi</option></select></label>' +
        '<label class="adj-f" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-adj="noCap"' + (a.noCap ? ' checked' : '') + dis + '> <span>Abaikan batas sisa nilai kontrak</span></label>') +
        '<label class="adj-f" style="grid-column:1/-1"><span>Alasan / catatan penyesuaian</span><input class="input sm" data-adj="note" value="' + esc(a.note || '') + '" placeholder="mis. pemakaian proyek X sudah selesai, kontrak mewajibkan MOQ 10 pcs"' + dis + '></label></div></div>' +
        '<div id="adjPrev"></div>' +
        (can ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn primary sm" id="adjSave">Simpan penyesuaian</button>' + (r.adj ? '<button class="btn sm danger" id="adjDel">Hapus penyesuaian (kembali otomatis)</button>' : '') + '<button class="btn sm" id="adjClose">Tutup</button></div>' : '<div style="margin-top:10px"><button class="btn sm" id="adjClose">Tutup</button></div>') +
        '<details style="margin-top:12px" open><summary class="small" style="font-weight:700;cursor:pointer">Rumus perhitungan</summary><ol class="steps small" style="margin-top:6px">' +
        '<li><b>G – Rata-rata pemakaian / bulan</b> = total pemakaian 24 bulan ÷ 24. Basis <b>STATIS</b> = Jan ' + (R.year - 2) + ' – Des ' + (R.year - 1) + ', <b>BERJALAN</b> = 24 bulan s.d. cut-off; otomatis dipakai yang tertinggi. Pemakaian = movement type sesuai basis di Notifikasi (bersih setelah pembatalan).</li>' +
        '<li><b>H – Std dev bulanan</b> = simpangan baku pemakaian 24 bulan (basis yang sama).</li>' +
        '<li><b>Lead time (N)</b> = Delivery time kontrak (List Kontrak Zona 7 / ZEN Tools; default ' + P.dtDef + ' HK) + waktu order point (' + P.op + ' HK). 1 bulan = ' + P.hk + ' HK.</li>' +
        '<li><b>Safety stock (SS)</b> = SF × H × √(N ÷ ' + P.hk + '). SF ' + P.sf + ' ≈ service level 95%.</li>' +
        '<li><b>Lead time stock</b> = G ÷ ' + P.hk + ' × N &nbsp;·&nbsp; <b>ROP / Min</b> = ⌈SS + lead time stock⌉.</li>' +
        '<li><b>Max</b> = ⌈ROP + G × ' + P.maxM + ' bulan⌉ (bulan cover bisa diubah).</li>' +
        '<li><b>Status</b>: stok tersedia (SAP − O/S transaksi ± O/S manual) ≥ ROP → AMAN · tersedia + PO outstanding ≥ ROP → MENUNGGU PO · tersedia &lt; SS → KRITIS · selain itu RE-ORDER. Hanya material fast moving (Tier 1/2) yang masuk notifikasi.</li>' +
        (r.sb ? '<li><b>D&amp;P · Chemical · OCTG</b>: G memakai rata-rata tertinggi (statis/berjalan); delivery time dari master ROP / kontrak (default ' + P.dtSB + ' HK). Status: tersedia ≥ ROP → CUKUP · tersedia + PO ≥ ROP → MENUNGGU PO · stok ' + P.p2 + '/' + P.p3 + ' ada → BISA STO · selain itu PERLU PENGADAAN. Saran STO = min(Max − (tersedia + PO), stok field lain); Qty pengadaan = sisanya.</li>' : '') +
        '<li><b>Qty to be order</b> = Max − (tersedia + PO outstanding), dibatasi sisa nilai kontrak ÷ harga satuan, lalu dibulatkan ke atas ke kelipatan order (bila diisi). Est. nilai = qty × harga satuan.</li></ol></details>' +
        '</div>';
    }
    function adjRead(view) {
      var o = {};
      view.querySelectorAll('[data-adj]').forEach(function (el) {
        var k = el.getAttribute('data-adj');
        if (el.type === 'checkbox') { if (el.checked) o[k] = true; return; }
        var v = String(el.value || '').trim(); if (v === '') return;
        o[k] = el.tagName === 'INPUT' && el.type === 'number' ? +v : v;
      });
      return o;
    }
    function adjPreview(view, r) {
      var box = view.querySelector('#adjPrev'); if (!box) return;
      var A = adjAuto(r), B = r.sb && r._sb ? root.ROP.calcSB(r._sb, adjRead(view), cache.P || DEFAULT_P) : root.ROP.calcRutin(r._b, adjRead(view), cache.P || DEFAULT_P);
      var row = function (l, x, y, f) { var ch = Math.abs((+x || 0) - (+y || 0)) > 1e-9 || (typeof x === 'string' && x !== y); return '<tr' + (ch ? ' class="rb-act"' : '') + '><td>' + l + '</td><td class="num">' + f(x) + '</td><td class="num">' + f(y) + '</td></tr>'; };
      var st = function (s) { return s ? badge(s) : '<span class="small muted">non-FM</span>'; };
      box.innerHTML = '<div class="table-wrap" style="margin-top:10px"><table class="grid"><thead><tr><th>Hasil</th><th class="num">Otomatis</th><th class="num">Setelah penyesuaian</th></tr></thead><tbody>' +
        row('Rata-rata / bulan (G)', A.rAvg, B.rAvg, q1) + row('Std dev (H)', A.rSd, B.rSd, q1) + row('Lead time (HK)', A.rLt, B.rLt, q0) +
        row('Safety stock', A.rSs, B.rSs, q1) + row('ROP / Min', A.rRop, B.rRop, q0) + row('Max', A.rMax, B.rMax, q0) +
        '<tr' + (A.rStatus !== B.rStatus ? ' class="rb-act"' : '') + '><td>Status</td><td class="num">' + st(A.rStatus) + '</td><td class="num">' + st(B.rStatus) + '</td></tr>' +
        (r.sb ? row('Saran STO', A.stoQty, B.stoQty, q0) : '') + row(r.sb ? 'Qty pengadaan' : 'Qty to be order', A.qtyOrder, B.qtyOrder, q0) + row('Est. nilai order', A.valOrder, B.valOrder, function (v) { return rp(v); }) +
        '</tbody></table></div>';
    }
    function bindAdj(view, r) {
      view.querySelectorAll('[data-adj-open]').forEach(function (b) { b.addEventListener('click', function () { ui.adjOpen = ui.adjOpen === b.getAttribute('data-adj-open') ? null : b.getAttribute('data-adj-open'); renderCek(view); var p = view.querySelector('#adjPanel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });
      var pnl = view.querySelector('#adjPanel'); if (!pnl || !r) return;
      adjPreview(view, r);
      pnl.addEventListener('input', function (e) { var l = e.target.closest('.adj-f'); if (l && e.target.type !== 'checkbox') l.classList.toggle('on', String(e.target.value || '') !== ''); adjPreview(view, r); });
      pnl.addEventListener('change', function () { adjPreview(view, r); });
      var c = view.querySelector('#adjClose'); if (c) c.addEventListener('click', function () { ui.adjOpen = null; renderCek(view); });
      function done() { cache = { key: null, R: null }; renderCek(view); if (ctx.refreshNav) ctx.refreshNav(); }
      var sv = view.querySelector('#adjSave');
      if (sv) sv.addEventListener('click', function () {
        var o = adjRead(view), keys = Object.keys(o).filter(function (k) { return k !== 'note'; });
        if (!keys.length) { if (!r.adj) { ui.adjOpen = null; renderCek(view); return; } }
        sv.disabled = true;
        ctx.saveAdj(r.m, keys.length ? o : null).then(done, function () { sv.disabled = false; });
      });
      var dl = view.querySelector('#adjDel');
      if (dl) dl.addEventListener('click', function () { dl.disabled = true; ctx.saveAdj(r.m, null).then(done, function () { dl.disabled = false; }); });
    }
    function basisLine(R, nv) {
      var b = R.basis, c = b.cfg;
      return '<div class="small" style="margin-top:6px">Basis aktif: <span class="rop-st info">Pemakaian ' + esc(basisShort(c)) + '</span> <span class="rop-st info">' + esc(FMB[c.fm].short) + '</span> ' +
        (nv ? '<span class="rop-st warn">Ditampilkan: ' + esc(nv === 'all' ? 'Semua · Pergerakan Material gabungan' : BASIS[nv].short + ' · Pergerakan Material ' + nv) + ' (tampilan saja)</span> ' : '') +
        (b.state === 'loading' ? '<span class="small muted">· memuat detail transaksi ZMB51…</span> ' : b.state === 'none' ? '<span class="small" style="color:var(--warn)">· detail transaksi ZMB51 belum ada — sementara memakai semua pengeluaran lama; upload ulang ZMB51</span> ' : '') +
        '<a href="#ropBasis" class="small" data-rb-open="1">ubah</a></div>';
    }
    // part 'use' (Notifikasi: pemakaian SS/ROP/Kritis) atau 'fm' (Analisis Pergerakan Material: Tier Fast Moving)
    function basisPanel(R, part) {
      var c = R.basis.cfg, ed = !!(ctx.canSetBasis && ctx.canSetBasis()), dis = ed ? '' : ' disabled';
      var mvs = function (a) { return a.map(function (x) { return '<span class="rb-mvt">' + x + '</span>'; }).join(' '); };
      var opt = function (name, val, on, title, sub) { return '<label class="rb-opt' + (on ? ' on' : '') + '"><input type="radio" name="' + name + '" value="' + val + '"' + (on ? ' checked' : '') + dis + '><span><b>' + title + '</b>' + (sub ? '<span class="small muted">' + sub + '</span>' : '') + '</span></label>'; };
      var cu = c.custom.map(Number), isUse = part === 'use';
      var title = isUse ? '⚙ Basis perhitungan Kritis — pemakaian untuk Safety Stock / ROP' : '⚙ Basis perhitungan Pergerakan Material';
      var now = isUse ? 'pemakaian ' + basisShort(c) : FMB[c.fm].short;
      var body = isUse ?
        '<div class="rb-one">' +
        opt('rbUse', 'all', c.use === 'all', 'Semua pengeluaran', mvs([291, 949, 351])) +
        opt('rbUse', '291', c.use === '291', mvs([291]) + ' ABO – Operasional', '') +
        opt('rbUse', '949', c.use === '949', mvs([949]) + ' ABI – Project / Investasi', '') +
        opt('rbUse', '351', c.use === '351', mvs([351]) + ' BAU – Bantuan antar unit', '') +
        '<label class="rb-opt' + (c.use === 'custom' ? ' on' : '') + '"><input type="radio" name="rbUse" value="custom"' + (c.use === 'custom' ? ' checked' : '') + dis + '><span><b>Pilih sendiri</b><span class="small muted">' +
        [291, 949, 351].map(function (g) { return '<label style="margin-right:10px"><input type="checkbox" data-rb-cu="' + g + '"' + (cu.indexOf(g) >= 0 ? ' checked' : '') + dis + '> ' + g + '</label>'; }).join('') + '</span></span></label>' +
        '<div class="small muted" style="margin-top:6px">Dipakai untuk rata-rata pemakaian, Safety Stock, ROP/Min, Max, status Kritis / Re-order dan Qty To Be Order. Basis pergerakan material diatur di <a href="#/rop-cek">Analisis Pergerakan Material</a> (sekarang: ' + esc(FMB[c.fm].short) + ').</div></div>'
        :
        '<div class="rb-one">' +
        opt('rbFm', '291', c.fm === '291', 'Pergerakan Material Operasional — ' + mvs([291]), 'Tier 1 = keluar ' + (R.year - 2) + ' &amp; ' + (R.year - 1) + ', Tier 2 = salah satu') +
        opt('rbFm', '949', c.fm === '949', 'Pergerakan Material Project / Investasi — ' + mvs([949]), 'aturan tier sama') +
        opt('rbFm', '351', c.fm === '351', 'Pergerakan Material BAU – Bantuan antar unit — ' + mvs([351]), 'aturan tier sama') +
        opt('rbFm', 'both', c.fm === 'both', 'Pergerakan Material gabungan — ' + mvs([291, 949, 351]), 'aturan tier sama, dari 291, 949 dan 351') +
        '<div class="small muted" style="margin-top:6px">Pengeluaran yang dibatalkan (mis. 291 −1 lalu 292 +1) dianggap impas. Hanya material FM (Tier 1/2) yang masuk notifikasi Kritis / Re-order. Pemakaian untuk Safety Stock / ROP diatur di <a href="#/rop">Notifikasi Re-Order Point</a> (sekarang: ' + esc(basisShort(c)) + ').</div></div>';
      return '<details class="card card-pad rb-card"' + (ui.bOpen ? ' open' : '') + ' id="ropBasis" data-rb-part="' + (isUse ? 'use' : 'fm') + '"><summary><span class="section-title" style="margin:0">' + title + '</span>' + (isUse ? (ed ? '' : ' <span class="small muted">— diatur Owner</span>') : ' <span class="small muted">— ' + esc(now) + (ed ? '' : ' · diatur Owner') + '</span>') + '</summary>' +
        body +
        (ed ? '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary sm" id="rbApply">Terapkan untuk semua pengguna</button><button class="btn sm" id="rbReset">Kembalikan ke default</button></div><div class="small muted" style="margin-top:6px">Menyimpan pilihan ini sebagai basis resmi: status Kritis / Re-order, daftar notifikasi dan angka merah di menu ikut berubah untuk semua akun. Pengguna yang sedang membuka website melihatnya setelah memuat ulang halaman. Data SAP tidak berubah — bisa dikembalikan kapan saja.</div>' : '') +
        '</details>';
    }
    function compareCard(cmp, act, R) {
      var rows = B_ORDER.map(function (b) {
        var x = cmp[b]; if (!x) return '';
        return '<tr' + (b === act ? ' class="rb-act"' : '') + ' data-rb-vb="' + b + '"><td>' + (b === 'all' ? 'Semua (291+949+351)' : '<span class="rb-mvt">' + b + '</span> ' + esc(BASIS[b].label)) + '</td><td class="num">' + q0(x.qA) + '</td><td class="num">' + q0(x.qB) + '</td><td class="num">' + q0(x.ytd) + '</td><td class="num">' + q1(x.rAvg) + '</td><td>' + (x.tier ? '<span class="rop-st info">' + x.tier + '</span>' : '<span class="small muted">NON-FM</span>') + '</td><td class="num">' + q1(x.rSs) + '</td><td class="num">' + q0(x.rRop) + '</td><td class="num">' + q0(x.rMax) + '</td><td class="num">' + q0(x.avail) + '</td><td>' + badge(x.sb ? 'STOK BERSAMA' : x.rStatus) + '</td></tr>';
      }).join('');
      return '<div class="card card-pad"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h4 class="section-title" style="margin:0">Perbandingan per movement type</h4>' +
        '<div class="chips"><span class="small muted">Lihat dengan basis:</span>' + B_ORDER.map(function (b) { return '<button class="chip-toggle' + (b === act ? ' on' : '') + '" data-rb-vb="' + b + '">' + (b === 'all' ? 'Semua' : esc(BASIS[b].short)) + '</button>'; }).join('') + '</div></div>' +
        '<div class="table-wrap" style="margin-top:8px"><table class="grid"><thead><tr><th>Basis</th><th class="num">Keluar ' + (R.year - 2) + '</th><th class="num">Keluar ' + (R.year - 1) + '</th><th class="num">Keluar ' + R.year + ' (YTD)</th><th class="num">Rata2 / bln</th><th>Tier FM</th><th class="num">Safety stock</th><th class="num">ROP / Min</th><th class="num">Max</th><th class="num">Stok tersedia</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="small muted" style="margin-top:6px">Semua angka bersih setelah pembatalan (292 / 950 / 352). Tier di tiap baris memakai movement type baris itu sendiri (baris Semua: Pergerakan Material gabungan 291+949+351). Baris tebal = basis yang sedang ditampilkan; status resmi & notifikasi mengikuti basis pemakaian di Notifikasi Re-Order Point.</div></div>';
    }
    function bindBasis(view, again) {
      again = again || renderCek;
      var d = view.querySelector('#ropBasis');
      if (d) d.addEventListener('toggle', function () { ui.bOpen = d.open; });
      view.querySelectorAll('[data-rb-vb]').forEach(function (b) { b.addEventListener('click', function () { var v = b.getAttribute('data-rb-vb'); ui.vb = v === cfgB().use ? null : v; again(view); }); });
      view.querySelectorAll('[data-rb-nv]').forEach(function (b) { b.addEventListener('click', function () {
        ui.nvb = b.getAttribute('data-rb-nv') || null; ui.limit = 200; ui.tab = 'rutin';
        if (again === renderCek) { location.hash = '#/rop'; return; }
        again(view);
      }); });
      view.querySelectorAll('[data-rb-open]').forEach(function (a) { a.addEventListener('click', function (e) { var d = view.querySelector('#ropBasis'); if (d) { e.preventDefault(); d.open = true; ui.bOpen = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }); });
      view.querySelectorAll('.rb-opt input[type=radio]').forEach(function (x) { x.addEventListener('change', function () { view.querySelectorAll('input[name="' + x.name + '"]').forEach(function (y) { y.closest('.rb-opt').classList.toggle('on', y.checked); }); }); });
      var ap = view.querySelector('#rbApply'), rs = view.querySelector('#rbReset');
      function save(cfg) {
        if (!ctx.saveBasis) return;
        ap.disabled = true;
        ctx.saveBasis(cfg).then(function () { S.ropBasis = cfg; cache = { key: null, R: null }; ui.vb = null; ui.nvb = null; again(view); if (ctx.refreshNav) ctx.refreshNav(); })
          .catch(function () { ap.disabled = false; });
      }
      if (ap) ap.addEventListener('click', function () {
        var cur = cfgB(), u = (view.querySelector('input[name=rbUse]:checked') || {}).value || cur.use, f = (view.querySelector('input[name=rbFm]:checked') || {}).value || cur.fm;
        var cu = []; view.querySelectorAll('[data-rb-cu]').forEach(function (c) { if (c.checked) cu.push(+c.getAttribute('data-rb-cu')); });
        if (!view.querySelector('[data-rb-cu]')) cu = cur.custom.slice();
        if (u === 'custom' && !cu.length) { alertBox(view, 'Centang minimal satu movement type untuk "Pilih sendiri".'); return; }
        save({ use: u, custom: cu.length ? cu : DEF_BASIS.custom, fm: f });
      });
      if (rs) rs.addEventListener('click', function () { var cur = cfgB(), part = (view.querySelector('#ropBasis') || { getAttribute: function () { return 'use'; } }).getAttribute('data-rb-part');
        save(part === 'fm' ? { use: cur.use, custom: cur.custom, fm: DEF_BASIS.fm } : { use: DEF_BASIS.use, custom: DEF_BASIS.custom, fm: cur.fm }); });
    }
    function alertBox(view, t) { var d = view.querySelector('#ropBasis'); if (d) { var n = d.querySelector('.rb-err') || d.appendChild(Object.assign(document.createElement('div'), { className: 'rb-err small' })); n.textContent = t; n.style.color = 'var(--bad)'; } }
    function pickerHtml(R) {
      return '<div class="search-hero">' +
        '<div class="searchbox">' + SEARCH_SVG + '<input id="ropPick" autocomplete="off" spellcheck="false" placeholder="Cari KIMAP atau deskripsi — contoh: gauge 4-1/2" value="' + esc(ui.pq || '') + '"><span class="kbd">/</span></div>' +
        '<div class="chips">' +
        '<span class="spacer"></span><span class="result-meta" id="ropMeta"></span></div>' +
        '<div class="small muted" style="margin-top:8px">' + dateLine(R) + '</div></div>';
    }
    function pickList(R) {
      var toks = String(ui.pq || '').toLowerCase().split(/\s+/).filter(Boolean);
      var all = R.rutin.concat(R.sb);
      return all.filter(function (x) {
        var st = x.sb ? x.status : x.rStatus;
        if (ui.pf === 'SB' && !x.sb) return false;
        if (ui.pf === 'STO' && !(x.sb ? x.status === 'BISA STO' : x.sto)) return false;
        if (ui.pf && ui.pf !== 'SB' && ui.pf !== 'STO' && (x.sb || st !== ui.pf)) return false;
        if (!toks.length) return true;
        var hay = (x.m + ' ' + (x.d || '')).toLowerCase();
        return toks.every(function (t) { return hay.indexOf(t) >= 0; });
      });
    }
    function renderPick(view) {
      var R = build(), box = view.querySelector('#ropRes'), meta = view.querySelector('#ropMeta');
      if (!box) return;
      var active = !!(String(ui.pq || '').trim() || ui.pf);
      var list = active ? pickList(R) : [];
      if (meta) meta.innerHTML = active ? '<b>' + nf0.format(list.length) + '</b> material' : '<b>' + nf0.format(R.rutin.length + R.sb.length) + '</b> material ROP · ketik untuk mencari';
      if (!active) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="card rop-results">' + (list.length ? list.slice(0, 60).map(function (x) {
        var st = x.sb ? x.status : x.rStatus;
        return '<div class="rop-res' + (x.m === ui.sel ? ' sel' : '') + '" data-rop-pick="' + esc(x.m) + '"><div class="rr-main"><span class="mono small muted">' + esc(x.m) + '</span><div class="rr-d">' + esc(x.d) + '</div></div>' +
          '<div class="rr-meta">' + (x.sb ? '<span class="rop-st sb">' + esc(x.group || '') + '</span>' : '') + badge(st, x.off) + (x.off ? '<span class="small muted">nonaktif</span>' : '') +
          '<span class="small muted">Tersedia <b>' + q0(x.avail) + '</b> · ROP <b>' + q0(x.sb ? x.rop : x.rRop) + '</b> ' + esc(x.u || '') + '</span></div></div>';
      }).join('') + (list.length > 60 ? '<div class="small muted" style="padding:10px 14px">Menampilkan 60 dari ' + nf0.format(list.length) + ' — perjelas kata kunci.</div>' : '')
        : '<div class="muted" style="padding:16px">Tidak ada material yang cocok.</div>') + '</div>';
      box.querySelectorAll('[data-rop-pick]').forEach(function (el) {
        el.addEventListener('click', function () { ui.pq = ''; ui.pf = ''; location.hash = '#/rop-cek/' + encodeURIComponent(el.getAttribute('data-rop-pick')); });
      });
    }
    function bindCek(view) {
      view.querySelectorAll('[data-rop-off]').forEach(function (sw) {
        sw.addEventListener('click', function (e) {
          e.stopPropagation(); if (!canOff()) return;
          ctx.saveOff([sw.getAttribute('data-rop-off')], sw.classList.contains('on')).then(function () { if (ctx.rerender) ctx.rerender(); }, function () {});
        });
      });
      var inp = view.querySelector('#ropPick');
      var rerender = debounce(function () { renderPick(view); }, 120);
      if (inp) {
        inp.addEventListener('input', function () { ui.pq = inp.value; rerender(); });
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { var first = pickList(build())[0]; if (first) { ui.pq = ''; ui.pf = ''; location.hash = '#/rop-cek/' + encodeURIComponent(first.m); } }
          if (e.key === 'Escape') { ui.pq = ''; inp.value = ''; renderPick(view); }
        });
        if (!('ontouchstart' in window) && (ui.pq || !ui.sel)) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      }
      view.querySelectorAll('[data-rop-pf]').forEach(function (c) {
        c.addEventListener('click', function () {
          var k = c.getAttribute('data-rop-pf'); ui.pf = ui.pf === k ? '' : k;
          view.querySelectorAll('[data-rop-pf]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-rop-pf') === ui.pf); });
          renderPick(view);
        });
      });
      renderPick(view);
      bindBasis(view);
      bindAdj(view, ui.sel && cache.R ? cache.R.byM[ui.sel] : null);
      var bs = view.querySelector('#ropBauSrc'), bq = view.querySelector('#ropBauQty'), bb = view.querySelector('#ropBauAdd');
      if (bs && bq) bs.addEventListener('change', function () { var op = bs.options[bs.selectedIndex]; var mx = +op.getAttribute('data-stock'); if (+bq.value > mx) bq.value = mx; });
      if (bb) bb.addEventListener('click', function () {
        var op = bs.options[bs.selectedIndex], q = +bq.value, mx = +op.getAttribute('data-stock');
        if (!(q > 0)) { bq.focus(); return; }
        if (q > mx) q = mx;
        ctx.addBAU(bb.getAttribute('data-m'), bs.value, q, op.getAttribute('data-label'));
        renderCek(view);
      });
      view.querySelectorAll('[data-rop-order]').forEach(function (b) { b.addEventListener('click', function () { ctx.addOrder(b.getAttribute('data-rop-order'), +b.getAttribute('data-qty')); }); });
    }
    function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }

    // hasil perhitungan untuk tahun RKM tertentu (Monitoring RKM)
    function buildYear(y) {
      var R0 = build();
      if (!R0 || !y || +y === R0.year) return R0;
      cache.yr = cache.yr || {};
      if (cache.yr[y]) return cache.yr[y];
      var R = compute(cache.inp, Object.assign({}, cache.P, { year: +y }));
      if (R) { R.resList = R0.resList; R.basis = R0.basis; }
      cache.yr[y] = R;
      return R;
    }
    return { renderNotif: renderNotif, renderCek: renderCek, build: build, buildYear: buildYear, series: function (m) { return seriesOf(m); }, summary: function () { var R = build(); return R ? R.sum : null; }, reset: function () { cache = { key: null, R: null }; } };
  };
})(this);
