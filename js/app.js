/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Call Order Jatibarang — aplikasi utama (tampilan & interaksi)
 */
(function () {
  'use strict';

  // ================= Utilitas =================
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  var nf2 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
  function fmtQ(n) { if (n == null) return '—'; return Math.abs(n % 1) > 0 ? nf2.format(n) : nf0.format(n); }
  function fmtMoney(n, cur) {
    if (n == null || isNaN(n)) return '—';
    if (cur && cur !== 'IDR') return cur + ' ' + nf2.format(n);
    return 'Rp ' + nf0.format(n);
  }
  function fmtBig(n, cur) {
    if (n == null) return '—';
    var p = cur && cur !== 'IDR' ? cur + ' ' : 'Rp ';
    var a = Math.abs(n);
    if (a >= 1e12) return p + nf2.format(n / 1e12) + ' T';
    if (a >= 1e9) return p + nf2.format(n / 1e9) + ' M';
    if (a >= 1e6) return p + nf2.format(n / 1e6) + ' jt';
    return p + nf2.format(n);
  }
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function fmtDate(s) { if (!s) return '—'; var p = s.split('-'); return p[2] + ' ' + BLN[+p[1] - 1] + ' ' + p[0]; }
  function ddmm(s) { return s ? s.slice(8, 10) + '.' + s.slice(5, 7) : '-'; }
  function daysLeft(s) { if (!s) return null; return Math.round((new Date(s + 'T00:00:00') - new Date(S.idx.today + 'T00:00:00')) / 86400000); }
  function numVal(v) { var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; }

  var ICON = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
    excel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 13l4 5M13 13l-4 5"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h10M9 12h10M9 19h10"/><path d="m3 5 1.5 1.5L7 4M3 12l1.5 1.5L7 11M3 19l1.5 1.5L7 18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };

  // Repo GitHub tempat data website disimpan (bisa diganti di Pengaturan)
  var APP_VERSION = '20261231b'; // samakan dengan ?v= di index.html setiap rilis
  window.APP_VERSION = APP_VERSION;
  var DEFAULT_REPO = 'irzaarfrida/WAREHOUSE-JATIBARANG';
  var GH_BRANCH = 'main';
  var RECENT_MS = 15 * 60 * 1000;

  // ================= State =================
  var S = {
    ds: { stock: null, oa: null, mb51: null },
    idx: null,
    settings: (function () {
      var st = Store.load('settings', null);
      return st && st.v === Model.DEFAULT_SETTINGS.v ? st : clone(Model.DEFAULT_SETTINGS);
    })(),
    cart: Store.load('cart', { items: {}, meta: {}, groupTitles: {} }),
    q: '', filters: { home: false, zone: false, oa: false, used: false }, limit: 60,
    oaF: { q: '', active: true, pg: '', sort: 'rel' }, roOther: {},
    oaD: { q: '', used: false, zero: false },
    drawerAll: false,
    lastLog: '',
    user: null, key: null, users: [], man: null, pending: null
  };
  S.cart.items = S.cart.items || {};
  S.cart.meta = S.cart.meta || {};
  S.cart.groupTitles = S.cart.groupTitles || {};

  var view = $('#view');

  function homeName() { return S.idx && S.idx.home ? S.idx.home.name : 'Home'; }
  function fields() { return S.settings.fields; }
  // Kolom utama (Jatibarang + field Zona 7); simpan index asli untuk o.fs
  function mainFields() {
    return fields().map(function (f, i) { return { f: f, i: i }; }).filter(function (x) { return x.f.main || x.f.home; });
  }
  function fieldLabel(f) { return (f.full || f.name); }
  function hasData() { return !!(S.idx && S.idx.list.length); }

  // ================= Toast & loading =================
  function toast(msg, bad) {
    var t = document.createElement('div');
    t.className = 'toast' + (bad ? ' bad' : '');
    t.textContent = msg;
    var box = $('#toasts');
    while (box.children.length >= 2) box.firstChild.remove();
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, bad ? 6000 : 2600);
  }
  function loading(msg) {
    if (msg === false) { $('#loading').classList.add('hidden'); return; }
    $('#loadingText').textContent = msg;
    $('#loading').classList.remove('hidden');
  }

  // ================= Keranjang (Call Order) =================
  function item(m, create) {
    var it = S.cart.items[m];
    if (!it && create) {
      it = S.cart.items[m] = { m: m, t: Date.now(), ro: { on: false, oa: null, qty: null, actual: null, note: '' }, bau: { on: false, alloc: {}, note: '' }, out: { on: false, qty: null, note: '' } };
    }
    if (it && !it.out) it.out = { on: false, qty: null, note: '' };
    return it;
  }
  function isOut(it) { return !!(it && it.out && it.out.on); }
  function active(it) { return it && (it.ro.on || it.bau.on || isOut(it)); }
  // Material keluar manual (Non Stock): tidak ada di data SAP, diketik dari halaman Pass Keluar
  function manualOut() { return S.cart.manualOut || (S.cart.manualOut = []); }
  function addManualOut(x) {
    manualOut().push({ id: 'N' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), m: x.m || '', d: x.d, u: x.u, qty: x.qty, note: '', t: Date.now() });
    saveCart();
  }
  function setOUT(m, on) {
    var it = item(m, true);
    it.out.on = on;
    saveCart();
  }
  function saveCart() { Store.save('cart', S.cart); updateCartUI(); }
  function lineOf(o, key) {
    if (!o || !key) return null;
    for (var i = 0; i < o.oa.length; i++) if (o.oa[i].key === key) return o.oa[i];
    return null;
  }
  // OA bawaan: kontrak aktif PG utama (8D1 lalu 875), baru PG lain
  function defaultOA(o) { return o ? (o.bestOA || o.otherOA || o.oa[0] || null) : null; }
  function pgMain(pg) { return Model.PG_MAIN.indexOf(pg) >= 0; }
  function otherPGs() {
    var pgs = {};
    if (S.idx) S.idx.oaMap.forEach(function (h) { if (!h.main && h.pg) pgs[h.pg] = 1; });
    return Object.keys(pgs).sort();
  }
  function setRO(m, on, key) {
    var it = item(m, true), o = S.idx.mats.get(m);
    it.ro.on = on;
    if (on) {
      if (key) it.ro.oa = key;
      if (!lineOf(o, it.ro.oa)) { var dl0 = defaultOA(o); it.ro.oa = dl0 ? dl0.key : null; }
    }
    saveCart();
  }
  function setBAU(m, on) {
    var it = item(m, true);
    it.bau.on = on;
    saveCart();
  }
  function cartStats() {
    var ro = 0, bau = 0, out = 0;
    Object.keys(S.cart.items).forEach(function (k) {
      var it = S.cart.items[k];
      if (!S.idx || !S.idx.mats.has(k)) return;
      if (it.ro.on) ro++;
      if (it.bau.on) bau++;
      if (isOut(it)) out++;
    });
    var n = Object.keys(S.cart.items).filter(function (k) { return active(S.cart.items[k]) && S.idx && S.idx.mats.has(k); }).length;
    var nm = (S.cart.manualOut || []).length;
    return { n: n + nm, ro: ro, bau: bau, out: out + nm };
  }
  function updateCartUI() {
    var st = cartStats();
    var nc = $('#navCount');
    nc.textContent = st.n;
    nc.classList.toggle('hidden', !st.n);
    var bar = $('#cartbar');
    var route = currentRoute().name;
    if (!st.n || isLihat() || route === 'call-order' || route === 'kertas-ro' || route === 'data' || route === 'pengaturan') { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    bar.innerHTML = '<span><b>' + st.n + '</b> material dipilih</span>' +
      '<span class="badge ro">RO ' + st.ro + '</span><span class="badge bau">BAU ' + st.bau + '</span>' + (st.out ? '<a class="badge out" href="#/pass" title="Material keluar diajukan di halaman Pass Keluar">OUT ' + st.out + '</a>' : '') +
      '<a class="btn primary sm" href="#/call-order">Buka Call Order ' + ICON.arrow + '</a>';
  }

  // Catatan otomatis seperti template: "Stok alternatif Zona 7: Jambi (W802) 83"
  function autoNote(o) {
    var parts = [], others = [];
    fields().forEach(function (f) {
      if (f.home) return;
      f.plants.forEach(function (p) {
        if (o.st[p] > 0) (f.main ? parts : others).push(fieldLabel(f) + ' (' + p + ') ' + fmtQ(o.st[p]));
      });
    });
    var txt = parts.length ? 'Stok alternatif Zona 7: ' + parts.join(', ') : '';
    if (!parts.length && others.length) txt = 'Stok di field lain: ' + others.slice(0, 4).join(', ') + (others.length > 4 ? ', …' : '');
    return txt;
  }
  // Saran qty RO: pemakaian rata-rata tertimbang (3 bln terakhir 60% + 12 bln 40%) × (cover + lead time) − stok
  function lastOrderOf(m) {
    var list = allOrders();
    for (var i = 0; i < list.length; i++) {
      var rec = list[i], hit = null;
      (rec.roGroups || []).forEach(function (g) { (g.items || []).forEach(function (x) { if (x.m === m && x.qty > 0 && !hit) hit = x; }); });
      if (hit && rec.status !== 'Dibatalkan') return { qty: hit.qty, at: rec.createdAt, id: rec.id };
    }
    return null;
  }
  function suggestDetail(o, actual) {
    var cover = +S.settings.coverMonths || 3, lead = S.settings.leadMonths != null ? +S.settings.leadMonths : 1;
    var sp = o.spark || [], m12 = o.avg12 || 0;
    var m3 = sp.length >= 3 ? (sp[sp.length - 1] + sp[sp.length - 2] + sp[sp.length - 3]) / 3 : m12;
    var rate = m12 > 0 || m3 > 0 ? 0.6 * m3 + 0.4 * m12 : 0;
    var stock = actual != null ? actual : (o.homeStock || 0);
    var target = rate * (cover + lead);
    return {
      sug: Math.max(0, Math.ceil(target - stock)), rate: rate, m12: m12, m3: m3, stock: stock, actual: actual != null,
      months: rate > 0 ? stock / rate : null, target: target, cover: cover, lead: lead, peak: Math.max.apply(null, sp.concat([0])), last: lastOrderOf(o.m)
    };
  }
  function suggestion(o) { return suggestDetail(o).sug; }
  function sugHtml(o, actual) {
    var d = suggestDetail(o, actual), f1 = function (n) { return fmtQ(Math.round(n * 10) / 10); };
    var last = d.last ? 'order terakhir ' + fmtQ(d.last.qty) + ' (' + fmtDate(String(d.last.at).slice(0, 10)) + ')' : '';
    var tip = d.rate > 0
      ? 'Pemakaian ' + homeName() + ': rata-rata 12 bln ' + f1(d.m12) + '/bln, 3 bln terakhir ' + f1(d.m3) + '/bln, tertinggi ' + fmtQ(d.peak) + '/bln.\n' +
        'Dipakai ' + f1(d.rate) + '/bln (60% 3 bln + 40% 12 bln).\n' +
        'Target stok = ' + f1(d.rate) + ' × (cover ' + d.cover + ' + lead time ' + d.lead + ' bln) = ' + fmtQ(Math.ceil(d.target)) + '.\n' +
        'Stok ' + (d.actual ? 'aktual' : 'SAP') + ' ' + fmtQ(d.stock) + ' → saran ' + fmtQ(d.sug) + '.' + (last ? '\n' + last.charAt(0).toUpperCase() + last.slice(1) + '.' : '') + '\nKlik untuk mengisi Call RO.'
      : 'Tidak ada pemakaian ' + homeName() + ' 12 bulan terakhir (MB51).' + (last ? '\n' + last : '');
    var btn = d.rate > 0
      ? (d.sug > 0 ? '<button class="hint-btn" data-act="sug" data-v="' + d.sug + '" title="' + esc(tip) + '">saran ' + fmtQ(d.sug) + '</button>'
        : '<span class="hint-btn ok" title="' + esc(tip) + '">saran 0 · stok cukup</span>')
      : '<span class="hint-btn none" title="' + esc(tip) + '">tanpa pemakaian</span>';
    var info = [d.rate > 0 ? (d.months > 99 ? 'stok > 99 bln' : 'cukup ±' + f1(d.months) + ' bln') + ' · ' + f1(d.rate) + '/bln' : '', last].filter(Boolean).join(' · ');
    return '<div class="sug-box" data-sugbox title="' + esc(tip) + '">' + btn + (info ? '<div class="sug-info">' + esc(info) + '</div>' : '') + '</div>';
  }

  // ================= Komponen kecil =================
  function qtyPill(v, home, title) {
    if (v == null) return '<span class="qty na" title="' + esc(title || 'Data plant belum diupload') + '">—</span>';
    return '<span class="qty ' + (v > 0 ? 'pos' : 'zero') + (home ? ' home' : '') + '" title="' + esc(title || '') + '">' + fmtQ(v) + '</span>';
  }
  function fieldTitle(o, f) {
    return f.plants.map(function (p) {
      if (o.st[p] != null) return p + ': ' + fmtQ(o.st[p]);
      return p + ': ' + (S.idx.plantDates[p] ? '0' : 'data plant belum diupload');
    }).join(' · ');
  }
  function spark(arr) {
    if (!arr || !arr.length) return '';
    var max = Math.max.apply(null, arr.concat([0]));
    if (max <= 0) return '<svg class="spark" width="84" height="16"><line x1="0" y1="15.5" x2="84" y2="15.5" stroke="#e2e8f0"/></svg>';
    var w = 84 / arr.length;
    var bars = arr.map(function (v, i) {
      var h = v > 0 ? Math.max(2, (v / max) * 15) : 0;
      return '<rect x="' + (i * w + 0.5).toFixed(1) + '" y="' + (16 - h).toFixed(1) + '" width="' + (w - 1.5).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1" fill="' + (i === arr.length - 1 ? '#0a5cc2' : '#93b9ec') + '"/>';
    }).join('');
    return '<svg class="spark" width="84" height="16" aria-hidden="true">' + bars + '</svg>';
  }
  function pick(kind, m, checked, disabled, title, extra) {
    if (isLihat()) return ''; // Viewer: tanpa pilihan RO / BAU / OUT
    return '<label class="pick ' + kind + '" title="' + esc(title || '') + '"><input type="checkbox" data-pick="' + kind + '" data-m="' + esc(m) + '"' +
      (extra || '') + (checked ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span>' + kind.toUpperCase() + '</span></label>';
  }
  // Pedoman Pengelolaan Logistik SHU A7-009/PHE52000/2023-S9
  var AGING = {
    FM: ['Fast Moving', 'ok', 'Dipakai minimal 1 kali dalam 1 tahun terakhir'],
    MM: ['Moderate Moving', 'ro', 'Tidak dipakai 1 tahun terakhir; maks. 1 kali dalam 2 tahun'],
    SM: ['Slow Moving', 'warn', 'Tidak dipakai 2 tahun terakhir; maks. 1 kali dalam 5 tahun'],
    DS: ['Dead Stock', 'bad', 'Lebih dari 5 tahun tidak ada pemakaian']
  };
  function agingBadge(o) {
    if (!o.aging || !(o.homeStock > 0 || o.hist > 0 || o.ytd > 0)) return '';
    var a = AGING[o.aging];
    var last = o.lastUse ? 'Terakhir dipakai ' + BLN[+o.lastUse.slice(5, 7) - 1] + ' ' + o.lastUse.slice(0, 4) : 'Tidak ada pemakaian sejak ' + fmtDate(S.ds.mb51 && S.ds.mb51.min);
    return '<span class="badge ' + a[1] + ' aging" title="' + esc(a[0] + ': ' + a[2] + '. ' + last + ' (' + homeName() + '). Acuan: Pedoman Pengelolaan Logistik SHU A7-009/PHE52000/2023-S9') + '">' + a[0] + '</span>';
  }
  function priceCell(o) {
    var chips = o.oaMain.length ? '<div style="margin-top:4px">' + oaChips(o) + '</div>' : '';
    var other = !o.bestOA && o.otherOA ? '<div class="price-sub" title="' + esc('Kontrak PG lain: ' + o.otherOA.po + ' (' + o.otherOA.pg + ') · ' + fmtMoney(o.otherOA.price, o.otherOA.cur) + '. Bisa dipilih lewat "Other" di Call Order.') + '">Ada OA PG lain (' + esc(o.otherOA.pg) + ')</div>' : '';
    if (o.bestOA) return '<div class="price">' + fmtMoney(o.bestOA.price, o.bestOA.cur) + ' <span class="pg-tag">' + esc(o.bestOA.pg) + '</span></div>' + chips;
    if (o.oaMain.length) return '<div class="price muted">' + fmtMoney(o.oaMain[0].price, o.oaMain[0].cur) + '</div><div class="price-sub">OA sudah berakhir</div>' + chips + other;
    if (o.map) return '<div class="price">' + fmtMoney(o.map) + '</div><div class="price-sub">Harga rata-rata stok · tanpa OA ' + Model.PG_MAIN.join('/') + '</div>' + other;
    return '<span class="muted">—</span><div class="price-sub">Tanpa OA ' + Model.PG_MAIN.join('/') + '</div>' + other;
  }
  function oaChips(o, max) {
    max = max || 1;
    if (!o.oaMain.length) return '<span class="muted small">Tidak ada</span>';
    var seen = {}, out = [];
    o.oaMain.forEach(function (l) {
      if (seen[l.po]) return; seen[l.po] = 1;
      out.push('<a class="oa-chip' + (l.active ? '' : ' exp') + '" href="#/kontrak/' + esc(l.po) + '" title="' +
        esc(l.vendor + ' · ' + fmtMoney(l.price, l.cur) + ' · berlaku s/d ' + fmtDate(l.ve) + (l.active ? '' : ' (berakhir)')) + '">' + esc(l.po) + '</a>');
    });
    var more = out.length > max ? '<span class="muted small">+' + (out.length - max) + '</span>' : '';
    return '<div class="oa-chips">' + out.slice(0, max).join('') + more + '</div>';
  }
  // Rincian OA terpilih di Call Order: nomor (bisa diklik → halaman kontrak), vendor, item, sisa qty, masa berlaku
  function oaDetail(l, o) {
    if (!l) return '';
    var dl = daysLeft(l.ve), n = (o && o.oa ? o.oa.filter(function (x) { return x.active; }).length : 0);
    return '<a class="oa-detail" href="#/kontrak/' + esc(l.po) + '" title="Buka rincian kontrak ' + esc(l.po) + '">' +
      '<span class="oa-no">OA ' + esc(l.po) + ' <span class="muted">· item ' + esc(l.item) + '</span> ' + ICON.arrow + '</span>' +
      '<span class="oa-v">' + esc(l.vendor || '—') + '</span>' +
      '<span class="oa-m">' + fmtMoney(l.price, l.cur) + (l.tgtQty > 0 ? ' · sisa qty ' + fmtQ(l.openQty) + ' / ' + fmtQ(l.tgtQty) : '') + ' · s.d. ' + fmtDate(l.ve) + ' ' +
      (l.active ? '<span class="badge ok">Aktif · ' + dl + ' hr</span>' : '<span class="badge bad">Berakhir</span>') + '</span></a>' +
      (n > 1 ? '<div class="small muted" style="margin-top:2px">' + n + ' OA aktif untuk material ini — ganti lewat pilihan di atas</div>' : '');
  }
  function useCell(o) {
    return '<div class="use-cell"><b>' + fmtQ(o.hist) + '</b> <span class="muted small">' + S.idx.histYear + '</span> · <b>' +
      fmtQ(o.ytd) + '</b> <span class="muted small">' + S.idx.dataYear + '</span></div>' + spark(o.spark);
  }
  function emptyData() {
    if (!canUploadAny()) return '<div class="card empty"><div class="ico">' + ICON.upload + '</div><h3>Belum ada data SAP</h3><p>Owner belum meng-upload data SAP. Silakan hubungi Owner.</p></div>';
    return '<div class="card empty"><div class="ico">' + ICON.upload + '</div><h3>Belum ada data SAP</h3>' +
      '<p>Upload file export SAP (MB52/ZMB52 untuk stok, ME2M untuk kontrak, MB51 untuk pemakaian) di halaman Data. ' +
      'Data disimpan terenkripsi dan hanya bisa dibuka setelah login.</p><a class="btn primary" href="#/data">' + ICON.upload + ' Upload Database</a></div>';
  }

  // ================= Routing =================
  function currentRoute() {
    var h = location.hash.replace(/^#\/?/, '') || 'cari';
    var parts = h.split('/');
    return { name: parts[0], arg: decodeURIComponent(parts[1] || '') };
  }
  var TITLES = {
    cari: ['Cari Material', 'Cari dengan KIMAP atau deskripsi, cek stok Zona 7, harga & kontrak sekaligus'],
    kontrak: ['Kontrak (OA / RO)', 'Daftar Outline Agreement dari ME2M — klik untuk melihat semua material yang bisa ditarik'],
    'call-order': ['Call Order ke MIM', 'RO per kontrak (Word / PDF kertas kerja) & BAU (Excel) — download = disetujui & masuk Riwayat'],
    data: ['Upload Database', 'Data SAP, kontrak, RKM & WPNB yang dipakai website · Owner dapat upload/update langsung di sini'],
    pengaturan: ['Pengaturan', 'Akun, pengguna, koneksi GitHub, Field & kode plant'],
    riwayat: ['Riwayat Order ke MIM', 'Kertas kerja RO yang sudah disetujui (di-download), lengkap dengan tanggal, status & kertas kerjanya'],
    rop: ['Notifikasi Re-Order Point W202', 'General Material · D&P (Drilling & Production) · Chemical · OCTG — Kritis, Re-order, Menunggu PO'],
    rkm: ['Monitoring RKM', 'RKM ABO & ABI / Project vs realisasi pengeluaran, kecukupan stok, rekap unit kerja & alokasi sumur'],
    'rop-cek': ['Analisis Pergerakan Material', 'Pilih material → safety stock, ROP/Min, Max, RKM, kontrak, PO, pergerakan & aging'],
    wpnb: ['Monitoring WPNB Logistik', 'Rencana kerja & anggaran (WP&B) Logistik Field Jatibarang — realisasi, item yang sudah dibeli & laporan'],
    tko: ['TKO & Referensi Warehouse', 'Tata Kerja, Pedoman & SOP — preview langsung atau download PDF'],
    pass: ['Pass Keluar Barang', 'Material keluar dari gudang — approval Owner / Co-Owner, lalu PDF Pass Keluar'],
    terima: ['Penerimaan Material', 'Material masuk — BASTB, SPB, LHPB & Form Denda Keterlambatan (TKO B7-084 Lampiran 3–7) dalam satu form'],
    'terima-gr': ['Penerimaan Material', 'Material Stok / Direct Charge — upload GR → SP3, Pakta Integritas, LHPB & BASTB otomatis'],
    'kertas-ro': ['Kertas Kerja Pengajuan RO / PO', 'Pratinjau & sesuaikan isi dokumen sebelum diunduh sebagai Word — satu kertas kerja per kontrak'],
    'terima-posto': ['Riwayat POSTO Masuk & Keluar', 'PO Stock Transport Order Jatibarang (W202) — ⬇ masuk dari plant lain (mvt 101, PO 425…) · ⬆ keluar ke plant lain (mvt 351)'],
    'terima-riwayat': ['Riwayat Penerimaan', 'Penerimaan dari upload GR — buka, ubah & cetak ulang SP3, Pakta Integritas, LHPB, BASTB'],
    kembali: ['Pengembalian Material & Penitipan DC', 'BA Pengembalian Material (TKO B7-044) & BA Penitipan Material Direct Charge (Memo VP SCM 2230)'],
    'kembali-riwayat': ['Riwayat Pengembalian Material & Penitipan DC', 'Approval Owner / SCM Receiving, tanda tangan otomatis, masa penitipan Direct Charge & export PDF'],
    tor: ['TOR & MP/P Persediaan', 'Inventory Turn Over Ratio & Material Persediaan per Produksi (US$/BOE) — jendela bergulir, notifikasi & simulasi baseline'],
    spbi: ['Monitoring BBM & Pelumas SPBI', 'Live stock tangki timbun (VHS), batas pengajuan SIKA, tren & forecast pemakaian BBM dan pelumas'],
    'angber-jadwal': ['Jadwal Angkutan Berat & Armada', 'Papan jadwal lifting operation & armada pengiriman — rencana, berjalan, terlambat, selesai'],
    'angber-kontrak': ['Monitoring Kontrak Angber', 'Pemakaian kontrak sewa alat & angkutan berat — serapan nilai kontrak, tagihan per bulan, per jenis armada & fungsi'],
    angber: ['Reservasi Armada', 'Angkutan Berat — Crane, Picker, Tronton, Trailer, Vacuum Truck & Forklift'],
    'angber-riwayat': ['Riwayat Armada', 'Riwayat pemakaian angkutan berat per bulan — filter, edit & export Excel']
  };
  // Status menu sidebar: aktif, hak akses, susunan & menu tersembunyi (Pengaturan → Atur menu sidebar)
  function navState(cur) {
    if (!S.menuApplied) { S.menuApplied = 1; if (!S.menu) { try { S.menu = Store.load('menu') || null; } catch (e) { S.menu = null; } } menuMod().apply(); }
    if (cur == null) cur = currentRoute().name;
    $$('#nav a').forEach(function (a) {
      var rn = a.getAttribute('data-route');
      a.classList.toggle('active', rn === cur);
      a.classList.toggle('hidden', !routeAllowed(rn));
    });
    $$('#nav .nav-group').forEach(function (g) { g.classList.toggle('hidden', g.getAttribute('data-group') === 'fleet' ? !(routeAllowed('angber-jadwal') || routeAllowed('angber-kontrak')) : !canWarehouse()); });
    menuMod().groupVisibility();
  }
  var Menu = null;
  function menuMod() {
    if (!Menu) Menu = window.MenuModule({ S: S, esc: esc, isOwner: isOwner, pass: passMod, loading: loading, toast: toast, Store: Store, fmtDateTime: fmtDateTime,
      refreshNav: function () { navState(); } });
    return Menu;
  }
  // ---------- Setup awal: akun Owner pertama (website baru, data/users.js belum ada) ----------
  // Password diketik & diproses di browser ini saja; hasilnya file users.js (berisi hash & kunci terenkripsi, tanpa password)
  function showSetup() {
    var f = $('#loginForm'); if (!f) return;
    f.id = 'setupForm';
    f.innerHTML = '<div class="lc-logo">' + Brand.mark() + '</div><h2>Akun Owner pertama</h2>' +
      '<p class="muted small">Membuat kunci enkripsi baru untuk website ini. Hasilnya file <b class="mono">users.js</b> yang diupload ke folder <b class="mono">data/</b> di repo.</p>' +
      '<label class="lbl">Username</label><div class="field"><input class="input" id="suUser" autocomplete="username" placeholder="nama.pengguna" required></div>' +
      '<label class="lbl">Nama tampilan</label><div class="field"><input class="input" id="suName" placeholder="mis. Irza.arfrida" required></div>' +
      '<label class="lbl">Password</label><div class="field"><input class="input" id="suPw" type="password" autocomplete="new-password" minlength="8" required></div>' +
      '<label class="lbl">Ulangi password</label><div class="field"><input class="input" id="suPw2" type="password" autocomplete="new-password" minlength="8" required></div>' +
      '<div class="lock-err" id="suErr"></div>' +
      '<button class="btn primary lg-btn" type="submit"><span>Buat &amp; unduh users.js</span>' + ICON.arrow + '</button>' +
      '<div class="small muted" style="margin-top:10px">Langkah berikutnya: upload <b>users.js</b> ke folder <b>data/</b> di GitHub, tunggu ±1 menit, lalu muat ulang halaman ini dan login.</div>';
    setTimeout(function () { var i = $('#suUser'); if (i) i.focus(); }, 30);
  }
  async function setupOwner() {
    var u = $('#suUser').value.trim(), n = $('#suName').value.trim() || u, pw = $('#suPw').value, pw2 = $('#suPw2').value, err = $('#suErr');
    if (S.users.length) { err.textContent = 'Website ini sudah punya akun.'; return; }
    if (pw.length < 8) { err.textContent = 'Password minimal 8 karakter.'; return; }
    if (pw !== pw2) { err.textContent = 'Password tidak sama.'; return; }
    try {
      loading('Membuat kunci enkripsi…');
      var key = Vault.newDataKey(), ak = Vault.newDataKey();
      var entry = await Vault.makeUser(u, pw, 'owner', key, n, ak);
      var blob = new Blob([Vault.usersFile([entry])], { type: 'text/javascript' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'users.js'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      err.style.color = 'var(--ok)';
      err.innerHTML = 'users.js terunduh. Upload ke folder <b>data/</b> di repo, tunggu ±1 menit, lalu muat ulang halaman dan login dengan akun ini.';
    } catch (e) { err.textContent = 'Gagal: ' + e.message; }
    finally { loading(false); }
  }
  function render() {
    if (!S.user) return;
    var r = currentRoute();
    if (r.name === 'angber' || r.name === 'angber-riwayat') { location.replace('#/angber-jadwal'); return; }
    if (r.name === 'co-draft') { try { sessionStorage.setItem('co-draft', r.arg || ''); } catch (e) {} location.replace('#/call-order'); return; }
    if (!TITLES[r.name]) r.name = canWarehouse() ? 'cari' : 'angber-jadwal';
    if (!routeAllowed(r.name)) { location.replace('#/' + (canWarehouse() ? 'cari' : 'angber-jadwal')); return; }
    navState(r.name === 'kertas-ro' ? 'call-order' : r.name);
    document.body.classList.toggle('ro-view', isLihat());
    var act = $('#nav a.active'); if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest' });
    var t = TITLES[r.name];
    $('#pageTitle').textContent = t[0];
    $('#pageSub').textContent = t[1];
    $('#pageActions').innerHTML = '';
    closeDrawer();
    if (r.name === 'cari') renderSearch();
    else if (r.name === 'kontrak') { if (r.arg) renderOADetail(r.arg); else renderOAList(); }
    else if (r.name === 'call-order') renderCO();
    else if (r.name === 'data') renderData();
    else if (r.name === 'pengaturan') renderSettings();
    else if (r.name === 'riwayat') renderOrders();
    else if (r.name === 'tko') renderDocs();
    else if (r.name === 'rop') ropMod().renderNotif(view);
    else if (r.name === 'rop-cek') ropMod().renderCek(view, r.arg || null);
    else if (r.name === 'rkm') rkmMod().render(view);
    else if (r.name === 'wpnb') wpnbMod().render(view, r.arg || '');
    else if (r.name === 'pass') passMod().render();
    else if (r.name === 'terima') { location.replace('#/terima-gr'); return; }
    else if (r.name === 'terima-gr') tgrMod().render(view);
    else if (r.name === 'angber-kontrak') angberMod().render(view);
    else if (r.name === 'angber-jadwal') jadwalMod().render(view);
    else if (r.name === 'spbi') spbiMod().render(view);
    else if (r.name === 'tor') torMod().render(view);
    else if (r.name === 'terima-riwayat') tgrMod().render(view, 'list');
    else if (r.name === 'terima-posto') postoMod().render(view);
    else if (r.name === 'kertas-ro') renderKK();
    else if (r.name === 'kembali') retMod().renderForm();
    else if (r.name === 'kembali-riwayat') retMod().renderHistory();
    updateCartUI();
    renderSide();
    refreshRopNav();
  }

  // Sidebar dibuat ringkas: hanya peringatan publikasi & akun. Status data ada di halaman Data SAP.
  function renderSide() {
    var out = [];
    if (S.pending && isOwner()) out.push('<a class="side-warn" href="#/data">● ' + pendingCount() + ' perubahan belum dipublikasikan</a>');
    sideUser(out);
  }
  function statusCard() {
    var ds = S.ds, items = [];
    var hp = S.idx ? S.idx.homePlants : [], homeDate = S.idx && S.idx.homeDate;
    var nPlants = ds.stock ? Object.keys(ds.stock.plants).length : 0;
    function k(on, label, val, sub) { items.push('<div class="kpi"><div class="k"><i class="dot ' + (on ? 'on' : '') + '"></i> ' + esc(label) + '</div><div class="v" style="font-size:18px">' + esc(val) + '</div><div class="s">' + esc(sub || '') + '</div></div>'); }
    k(nPlants, 'Stok MB52', nPlants ? (homeDate ? fmtDate(homeDate) : '—') : '—', nPlants ? nPlants + ' plant' : 'belum ada data');
    k(ds.oa, 'Kontrak ME2M', ds.oa ? fmtDate(ds.oa.date) : '—', ds.oa ? 'tanggal data' : 'belum ada data');
    k(ds.z7, 'Kontrak Zona 7', ds.z7 ? fmtDate(ds.z7.date) : '—', ds.z7 ? ds.z7.rows.length + ' kontrak · nilai & masa berlaku' : 'belum ada data');
    k(ds.rkm, 'RKM', ds.rkm ? fmtDate(ds.rkm.date) : '—', ds.rkm ? ds.rkm.rows.length + ' usulan RKM' : 'belum ada data');
    k(ds.mb25, 'Reservasi MB25', ds.mb25 ? fmtDate(ds.mb25.date) : '—', ds.mb25 ? ds.mb25.rows.length + ' item reservasi open' : 'belum ada data');
    k(ds.pass, 'Pass Material', ds.pass ? fmtDate(ds.pass.date) : '—', ds.pass ? ds.pass.rows.length + ' baris · O/S transaksi' : 'belum ada data');
    k(ds.zen, 'ZEN Tools', ds.zen ? fmtDate(ds.zen.date) : '—', ds.zen ? ds.zen.rows.length + ' kontrak · monitoring kontrak' : 'belum ada data');
    k(ds.mb51, 'Pemakaian MB51', ds.mb51 ? 's/d ' + fmtDate(ds.mb51.max) : '—', hp.length ? 'Home: Field ' + homeName() + ' (' + hp.join('/') + ')' : '');
    var fs = canFleet() || isLihat() ? fleet().stats() : null;
    if (fs) k(true, 'Angkutan Berat', fs.total + ' reservasi', fs.month + ' · ' + fs.today + ' terjadwal hari ini');
    return '<div class="kpis status-kpis" style="margin-bottom:14px">' + items.join('') + '</div>';
  }
  function sideUser(out) {
    if (S.user) out.push('<div class="side-user"><div class="avatar">' + esc(S.user.name.charAt(0).toUpperCase()) + '</div><div style="min-width:0"><b>' + esc(S.user.name) + '</b><div class="small">' + roleLabel(S.user.role) + '</div></div>' +
      '<button class="icon-btn" data-act="toggle-theme" title="Ganti tema terang / gelap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button>' +
      '<button class="icon-btn" data-act="logout" title="Keluar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4"/></svg></button></div>');
    $('#sideData').innerHTML = out.join('');
  }

  // ================= Halaman: Cari Material =================
  // KIMAP lama yang sudah digabung ke KIMAP baru (padanan migrasi KIMAP)
  function aliasTag(o) { return o && o.alias && o.alias.length ? ' <span class="badge" title="Stok/pemakaian/kontrak KIMAP lama ikut digabung ke KIMAP baru ini">KIMAP lama ' + esc(o.alias.join(', ')) + '</span>' : ''; }
  function renderSearch() {
    if (!hasData()) { view.innerHTML = emptyData(); return; }
    var f = S.filters;
    function chip(k, label) { return '<span class="chip-toggle' + (f[k] ? ' on' : '') + '" data-filter="' + k + '">' + esc(label) + '</span>'; }
    view.innerHTML =
      '<div class="search-hero">' +
      '<div class="searchbox">' + ICON.search + '<input id="q" autocomplete="off" spellcheck="false" placeholder="Cari KIMAP atau deskripsi — contoh: flange 3&quot; 150" value="' + esc(S.q) + '"><span class="kbd">/</span></div>' +
      '<div class="chips">' + chip('home', 'Ada stok ' + homeName()) + chip('zone', 'Ada stok Field lain (BAU)') + chip('oa', 'Ada kontrak aktif') + chip('used', 'Pernah dipakai ' + homeName()) +
      '<select class="select sm" id="agingSel" title="Klasifikasi aging — Pedoman Pengelolaan Logistik SHU A7-009"><option value="">Semua aging</option>' +
      Object.keys(AGING).map(function (k) { return '<option value="' + k + '"' + (S.aging === k ? ' selected' : '') + '>' + AGING[k][0] + '</option>'; }).join('') + '</select>' +
      '<span class="examples">Contoh: <a href="#" data-ex="flange 3&quot; 150">flange 3" 150</a><a href="#" data-ex="gate valve 2&quot; 600">gate valve 2" 600</a><a href="#" data-ex="stud bolt 5/8">stud bolt 5/8</a></span>' +
      '<span class="spacer"></span><span class="result-meta" id="resMeta"></span></div></div>' +
      '<div id="results"></div>';
    renderResults();
    var q = $('#q');
    if (!('ontouchstart' in window)) q.focus();
    q.setSelectionRange(q.value.length, q.value.length);
  }

  var searchTimer;
  function computeResults() {
    var pq = { raw: String(S.q || '').trim() }, f = S.filters, res = [], fuzzy = false;
    var hasQ = !!pq.raw;
    function pass(o) {
      if (f.home && !(o.homeStock > 0)) return false;
      if (f.zone && !(o.zoneStock > 0)) return false;
      if (f.oa && !o.bestOA) return false;
      if (f.used && !(o.hist > 0 || o.ytd > 0)) return false;
      if (S.aging && (o.aging !== S.aging || !(o.homeStock > 0 || o.hist > 0 || o.ytd > 0))) return false;
      return true;
    }
    var R = hasQ ? Search.run(S.q, S.idx.list, pass) : null;
    if (R) { res = R.res; fuzzy = R.fuzzy; pq = R.pq; }
    else {
      S.idx.list.forEach(function (o) { if (pass(o)) res.push({ o: o, s: 0 }); });
      res.sort(function (a, b) { return (b.o.hist + b.o.ytd) - (a.o.hist + a.o.ytd) || b.o.homeStock - a.o.homeStock; });
    }
    return { res: res, fuzzy: fuzzy, pq: pq, hasQ: hasQ, syn: R ? R.syn : [], viaSyn: R ? R.viaSyn : 0 };
  }

  function renderResults() {
    var box = $('#results');
    if (!box) return;
    var R = computeResults(), idx = S.idx;
    var meta = $('#resMeta');
    var banner = '';
    if (R.pq.codeLike && idx.oaMap.has(R.pq.raw)) {
      var h = idx.oaMap.get(R.pq.raw);
      banner = '<div class="card card-pad" style="margin-bottom:12px;display:flex;align-items:center;gap:12px">' + ICON.doc.replace('<svg', '<svg width="22" height="22"') +
        '<div><b>' + esc(h.po) + '</b> adalah nomor kontrak (OA) — ' + esc(h.vendor) + '</div><span class="spacer"></span><a class="btn primary sm" href="#/kontrak/' + esc(h.po) + '">Buka kontrak ' + ICON.arrow + '</a></div>';
    }
    if (meta) {
      meta.innerHTML = R.hasQ ? '<b>' + nf0.format(R.res.length) + '</b> material' + (R.fuzzy ? ' (hasil mirip — 1 kata kunci tidak cocok)' : '') +
        (R.pq.fixes && R.pq.fixes.length ? '<div class="syn-line">Dibaca sebagai: ' + R.pq.fixes.map(function (x) { return '<span class="syn-chip">' + esc(x.from) + ' → ' + esc(x.to.join(' / ')) + '</span>'; }).join('') + ' <span class="muted">(' + (R.pq.fixes.some(function (x) { return x.kind === 'typo'; }) ? 'kemungkinan salah ketik' : 'singkatan') + ')</span></div>' : '') +
        (R.syn.length ? '<div class="syn-line">Termasuk sinonim: ' + R.syn.slice(0, 6).map(function (x) { return '<span class="syn-chip">' + esc(x) + '</span>'; }).join('') + (R.viaSyn ? ' <span class="muted">(' + R.viaSyn + ' hasil dari sinonim)</span>' : '') + '</div>' : '')
        : '<b>' + nf0.format(R.res.length) + '</b> material · tanpa kata kunci: urut berdasarkan pemakaian ' + esc(homeName()) + ' terbanyak';
    }
    if (!R.res.length) {
      box.innerHTML = banner + '<div class="card empty"><div class="ico">' + ICON.search + '</div><h3>Material tidak ditemukan</h3><p>Coba kata kunci lain, misalnya hanya jenis material + ukuran (contoh: <b>valve 2</b>), atau cari dengan KIMAP.</p></div>';
      return;
    }
    var shown = R.res.slice(0, S.limit);
    var F = mainFields();
    var head = '<tr><th>Material</th><th>Harga &amp; Kontrak OA</th>' +
      F.map(function (x) { var f = x.f; return '<th class="num th-field">' + esc(f.name) + '<small>' + esc(f.plants.join('/')) + (f.home ? ' · ' + ddmm(idx.homeDate) : '') + '</small></th>'; }).join('') +
      '<th class="c th-field">Field lain<small>di luar kolom</small></th><th>Pemakaian ' + esc(homeName()) + '</th><th class="c pick-col">Pilih</th></tr>';
    var rows = shown.map(function (x) { return resultRow(x.o, x.syn); }).join('');
    var more = R.res.length > shown.length ? '<tr class="more-row"><td colspan="' + (F.length + 5) + '"><button class="btn" data-act="more">Tampilkan ' + Math.min(60, R.res.length - shown.length) + ' lagi (' + nf0.format(R.res.length - shown.length) + ' tersisa)</button></td></tr>' : '';
    box.innerHTML = banner + '<div class="table-wrap tall"><table class="grid" id="resTable"><thead>' + head + '</thead><tbody>' + rows + more + '</tbody></table></div>';
  }

  function resultRow(o, viaSyn) {
    var it = item(o.m), F = mainFields();
    var canBau = o.zoneStock > 0 || o.other > 0;
    return '<tr class="clickable' + (active(it) ? ' in-cart' : '') + '" data-m="' + esc(o.m) + '">' +
      '<td class="mat-cell"><div class="mat-desc">' + esc(o.d) + (o.u ? '<span class="uom">' + esc(o.u) + '</span>' : '') + '</div><div class="mat-code">' + esc(o.m) + aliasTag(o) + ' ' + agingBadge(o) + (viaSyn ? ' <span class="badge syn" title="Ditemukan lewat sinonim">sinonim</span>' : '') + '</div></td>' +
      '<td>' + priceCell(o) + '</td>' +
      F.map(function (x) { return '<td class="num">' + qtyPill(o.fs[x.i], x.f.home, fieldTitle(o, x.f)) + '</td>'; }).join('') +
      '<td class="c">' + otherBtn(o) + '</td>' +
      '<td>' + useCell(o) + '</td>' +
      '<td class="c pick-col"><div class="picks">' +
      pick('ro', o.m, it && it.ro.on, !o.oa.length, o.bestOA ? 'Tarik lewat RO (kontrak ' + o.bestOA.pg + ')' : o.oa.length ? 'Tidak ada OA aktif ' + Model.PG_MAIN.join('/') + ' — pilih kontrak PG lain lewat "Other"' : 'Tidak ada kontrak OA untuk material ini') +
      pick('bau', o.m, it && it.bau.on, !canBau && !(it && it.bau.on), canBau ? 'Bantuan Antar Unit dari Field lain' : 'Tidak ada stok di Field lain') +
      pick('out', o.m, isOut(it), false, 'Material keluar dari gudang ' + homeName() + ' (Pass Keluar Barang)') +
      '</div></td></tr>';
  }

  // Tombol "Cek field lain": menonjol jika stok Zona 7 (selain home) kosong semua
  function otherBtn(o) {
    if (!(o.other > 0)) return '<span class="qty na">—</span>';
    var nF = {};
    o.otherPlants.forEach(function (p) { var f = S.idx.fieldOfPlant(p); nF[f ? f.name : p] = 1; });
    var n = Object.keys(nF).length;
    var strong = !(o.zoneStock > 0);
    return '<button class="other-btn' + (strong ? ' strong' : '') + '" data-act="other" data-m="' + esc(o.m) + '" title="Lihat stok di field lain">Cek ' + n + ' field</button>';
  }
  function otherRows(o) {
    return o.otherPlants.map(function (p) {
      var f = S.idx.fieldOfPlant(p);
      return { zone: f ? f.zone : '—', name: f ? fieldLabel(f) : 'Plant lain', plant: p, qty: o.st[p] };
    }).sort(function (a, b) { return a.zone.localeCompare(b.zone, 'id', { numeric: true }) || b.qty - a.qty; });
  }
  function showOther(btn, m) {
    var o = S.idx.mats.get(m), pop = $('#popover');
    var rows = otherRows(o).map(function (r) {
      return '<tr><td class="small muted">' + esc(r.zone) + '</td><td><b>' + esc(r.name) + '</b></td><td class="mono small">' + esc(r.plant) + '</td><td class="num">' + qtyPill(r.qty) + '</td></tr>';
    }).join('');
    pop.innerHTML = '<div class="toolbar" style="margin-bottom:8px"><b>Stok di field lain</b><span class="spacer"></span><button class="icon-btn" data-act="close-pop">' + ICON.close + '</button></div>' +
      '<div class="small muted" style="margin-bottom:8px">' + esc(o.d) + '</div>' +
      '<table class="grid"><thead><tr><th>Zona</th><th>Field</th><th>Plant</th><th class="num">Stok</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="toolbar" style="margin-top:10px"><button class="btn sm" data-act="detail" data-m="' + esc(m) + '">Detail lengkap</button></div>';
    pop.classList.remove('hidden');
    var r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.min(window.innerWidth - w - 12, Math.max(12, r.right - w));
    var top = r.bottom + 6 + h > window.innerHeight ? Math.max(12, r.top - h - 6) : r.bottom + 6;
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
  }
  function closePop() { var p = $('#popover'); if (p) p.classList.add('hidden'); }

  // ================= Drawer detail material =================
  function openDrawer(m) {
    var o = S.idx.mats.get(m);
    if (!o) return;
    var d = $('#drawer'), idx = S.idx, it = item(m);
    var F = fields();
    // stok per plant
    var rows = sortedStockRows(o, S.drawerAll);
    var stockRows = rows.map(function (r) {
      var f = idx.fieldOfPlant(r.plant);
      return '<tr><td>' + (f ? '<b>' + esc(fieldLabel(f)) + '</b> <span class="small muted">' + esc(f.zone || '') + '</span>' : '<span class="muted">Plant lain</span>') + '</td><td class="mono">' + esc(r.plant) + '</td><td class="mono">' + esc(r.sloc) + (r.code ? '<div class="small muted">KIMAP lama ' + esc(r.code) + '</div>' : '') + '</td><td class="small">' + esc(r.batch || '-') + '</td><td class="num">' + qtyPill(r.qty, f && f.home) + '</td><td class="small muted">' + ddmm(idx.plantDates[r.plant]) + '</td></tr>';
    }).join('') || '<tr><td colspan="6" class="muted center">Tidak ada stok tercatat' + (S.drawerAll ? '' : ' (selain 0)') + '</td></tr>';

    // grafik pemakaian 24 bulan
    var months = [];
    if (idx.mb51Max) for (var i = 23; i >= 0; i--) months.push(Model.addMonths(idx.mb51Max, -i));
    var vals = months.map(function (ym) { return o.homeUse[ym] || 0; });
    var max = Math.max.apply(null, vals.concat([1]));
    var bars = months.map(function (ym, i) {
      var v = vals[i];
      return '<div class="b' + (i === months.length - 1 ? ' cur' : '') + '" style="height:' + (v > 0 ? Math.max(3, v / max * 100) : 0) + '%" title="' + BLN[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4) + ': ' + fmtQ(v) + ' ' + esc(o.u) + '">' + (v > 0 && v === max ? '<span class="t">' + fmtQ(v) + '</span>' : '') + '</div>';
    }).join('');
    var labels = months.map(function (ym, i) { return '<span>' + (i % 3 === 0 ? BLN[+ym.slice(5, 7) - 1] + '<br>' + ym.slice(2, 4) : '') + '</span>'; }).join('');

    var oaRows = o.oa.map(function (l) {
      var dl = daysLeft(l.ve);
      var sel = it && it.ro.on && it.ro.oa === l.key;
      return '<tr' + (l.main ? '' : ' class="oa-other"') + '><td><a class="mono" href="#/kontrak/' + esc(l.po) + '">' + esc(l.po) + '</a><div class="small muted">item ' + esc(l.item) + ' · <span class="pg-tag' + (l.main ? '' : ' other') + '">' + esc(l.pg) + '</span>' + (l.main ? '' : ' Other') + '</div></td>' +
        '<td class="small">' + esc(l.vendor) + '</td><td class="num price">' + fmtMoney(l.price, l.cur) + '</td>' +
        '<td class="num small">' + (l.tgtQty > 0 ? fmtQ(l.openQty) + ' / ' + fmtQ(l.tgtQty) : '<span class="muted">nilai</span>') + '</td>' +
        '<td class="small nowrap">' + fmtDate(l.ve) + '<br>' + (l.active ? '<span class="badge ok">Aktif · ' + dl + ' hr</span>' : '<span class="badge bad">Berakhir</span>') + '</td>' +
        '<td><button class="btn sm' + (sel ? ' primary' : '') + '" data-act="use-oa" data-m="' + esc(o.m) + '" data-key="' + esc(l.key) + '">' + (sel ? 'Dipakai' : 'Pakai RO') + '</button></td></tr>';
    }).join('');

    var fieldKpis = F.filter(function (f) { return !f.home && f.main; }).map(function (f) {
      var i = F.indexOf(f);
      return '<div class="kpi"><div class="k">Stok ' + esc(fieldLabel(f)) + '</div><div class="v">' + fmtQ(o.fs[i]) + '</div><div class="s">' + esc(fieldTitle(o, f)) + '</div></div>';
    }).join('');

    d.innerHTML =
      '<div class="drawer-head"><div style="flex:1;min-width:0"><div class="mat-code">' + esc(o.m) + (o.u ? ' · ' + esc(o.u) : '') + aliasTag(o) + ' ' + agingBadge(o) + '</div><h2>' + esc(o.d) + '</h2>' +
      '<div class="picks" style="margin-top:12px">' + pick('ro', o.m, it && it.ro.on, !o.oa.length) + pick('bau', o.m, it && it.bau.on, false) + pick('out', o.m, isOut(it), false) +
      '<button class="btn sm ghost" data-act="copy" data-m="' + esc(o.m) + '" title="Salin KIMAP, deskripsi & stok">Salin KIMAP</button>' +
      '<button class="btn sm primary ana-btn" data-act="analisa" data-m="' + esc(o.m) + '" title="Tabel transaksi MB51 material ini — filter movement type">Analisa Material (MB51)</button></div></div>' +
      '<button class="icon-btn" data-act="close-drawer" aria-label="Tutup">' + ICON.close + '</button></div>' +
      '<div class="drawer-body">' +
      '<div class="kpis">' +
      '<div class="kpi"><div class="k">Stok ' + esc(homeName()) + '</div><div class="v" style="color:var(--ok)">' + fmtQ(o.homeStock) + '</div><div class="s">SAP ' + fmtDate(idx.homeDate) + '</div></div>' +
      fieldKpis +
      '<div class="kpi"><div class="k">Pemakaian ' + idx.histYear + '</div><div class="v">' + fmtQ(o.hist) + '</div><div class="s">' + idx.dataYear + ' YTD: ' + fmtQ(o.ytd) + '</div></div>' +
      '<div class="kpi"><div class="k">Rata-rata / bulan</div><div class="v">' + fmtQ(Math.round(o.avg12 * 10) / 10) + '</div><div class="s">12 bulan terakhir</div></div>' +
      '<div class="kpi"><div class="k">Harga</div><div class="v" style="font-size:17px">' + (o.bestOA ? fmtMoney(o.bestOA.price, o.bestOA.cur) : fmtMoney(o.map)) + '</div><div class="s">' + (o.bestOA ? 'OA ' + esc(o.bestOA.po) : (o.map ? 'Harga rata-rata stok' : 'Tidak ada')) + '</div></div>' +
      '</div>' +
      '<div><div class="toolbar"><h4 class="section-title" style="margin:0">Stok per plant</h4><span class="spacer"></span><label class="small"><input type="checkbox" data-act="drawer-all"' + (S.drawerAll ? ' checked' : '') + '> tampilkan stok 0</label></div>' +
      '<div class="table-wrap" style="margin-top:8px"><table class="grid"><thead><tr><th>Field</th><th>Plant</th><th>SLoc</th><th>Batch</th><th class="num">Qty</th><th>Data</th></tr></thead><tbody>' + stockRows + '</tbody></table></div></div>' +
      '<div><h4 class="section-title">Pemakaian ' + esc(homeName()) + ' (24 bulan, MB51)</h4>' +
      (idx.mb51Max ? '<div class="bars">' + bars + '</div><div class="bar-labels">' + labels + '</div>' : '<p class="muted">Data MB51 belum diupload.</p>') + '</div>' +
      orderHistHtml(o) +
      '<div><h4 class="section-title">Kontrak tersedia (ME2M)</h4>' +
      (o.oa.length ? '<div class="table-wrap"><table class="grid"><thead><tr><th>OA</th><th>Vendor</th><th class="num">Harga</th><th class="num">Sisa Qty</th><th>Berlaku s/d</th><th></th></tr></thead><tbody>' + oaRows + '</tbody></table></div>'
        : '<p class="muted">Tidak ada kontrak untuk material ini — pertimbangkan BAU dari Field lain.</p>') +
      '</div></div>';
    d.setAttribute('data-m', m);
    d.classList.add('open');
    d.setAttribute('aria-hidden', 'false');
    $('#scrim').classList.add('open');
  }
  // Baris stok per plant, urut: home → field utama → plant lain
  function sortedStockRows(o, withZero) {
    var idx = S.idx, F = fields();
    function rank(p) { var f = idx.fieldOfPlant(p); if (!f) return 999; return f.home ? 0 : (f.main ? 0 : 100) + F.indexOf(f) + 1; }
    return o.rows.filter(function (r) { return withZero || r.qty !== 0; })
      .sort(function (a, b) { return rank(a.plant) - rank(b.plant) || a.plant.localeCompare(b.plant) || b.qty - a.qty; });
  }
  // Teks "Salin KIMAP": KIMAP, deskripsi, satuan & stok home (siap tempel ke WA / email / Excel)
  function materialCopyText(m) {
    var o = S.idx && S.idx.mats.get(m);
    if (!o) return m;
    var idx = S.idx, u = o.u ? ' ' + o.u : '';
    var lines = ['KIMAP     : ' + o.m, 'Deskripsi : ' + o.d];
    if (o.u) lines.push('Satuan    : ' + o.u);
    lines.push('Stok ' + homeName() + ' : ' + fmtQ(o.homeStock) + u + (idx.homeDate ? ' (SAP ' + fmtDate(idx.homeDate) + ')' : ''));
    return lines.join('\n');
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return copyFallback(text); });
    return copyFallback(text);
  }
  function copyFallback(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove(); ok ? resolve() : reject(new Error('Gagal menyalin'));
    });
  }
  function orderHistHtml(o) {
    var h = materialHistory(o.m);
    if (!h.length) return '';
    return '<div><h4 class="section-title">Riwayat order material ini</h4><div class="table-wrap"><table class="grid"><thead><tr><th>Tanggal</th><th>Order</th><th>Jenis</th><th class="num">Qty</th><th>Keterangan</th></tr></thead><tbody>' +
      h.slice(0, 10).map(function (x) {
        return '<tr><td class="small">' + fmtDateTime(x.r.createdAt) + '</td><td class="mono small"><a href="#/riwayat">' + esc(x.r.id) + '</a>' + (x.r.status && x.r.status !== ORDER_STATUS[0] ? ' <span class="badge ' + (x.r.status === 'Selesai' ? 'ok' : x.r.status === 'Dibatalkan' ? 'bad' : 'ro') + '">' + esc(x.r.status) + '</span>' : '') + '</td><td><span class="badge ' + (x.kind === 'RO' ? 'ro' : 'bau') + '">' + x.kind + '</span></td><td class="num">' + fmtQ(x.qty) + '</td><td class="small">' + esc(x.info) + ' · ' + esc(x.r.status) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function closeDrawer() {
    var d = $('#drawer');
    if (!d.classList.contains('open')) return;
    d.classList.remove('open', 'wide');
    d.setAttribute('aria-hidden', 'true');
    $('#scrim').classList.remove('open');
  }

  // ================= Halaman: Daftar Kontrak =================
  function oaCategory(h) {
    var cnt = {};
    h.lines.forEach(function (l) {
      var w = (l.d || '').toUpperCase().split(/[\s,:;]+/)[0];
      if (w && w.length > 2) cnt[w] = (cnt[w] || 0) + 1;
    });
    var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; });
    return top.slice(0, 2).join(' & ');
  }
  function oaStats(h) {
    if (h._st) return h._st;
    var used = 0, zero = 0;
    h.lines.forEach(function (l) {
      var o = S.idx.mats.get(l.m);
      if (o && (o.hist > 0 || o.ytd > 0)) { used++; if (!(o.homeStock > 0)) zero++; }
    });
    h._st = { used: used, zero: zero, cat: oaCategory(h) };
    return h._st;
  }

  function renderOAList() {
    if (!S.idx || !S.idx.oaMap.size) { view.innerHTML = S.idx && hasData() ? '<div class="card empty"><div class="ico">' + ICON.doc + '</div><h3>Data ME2M belum ada</h3><p>Upload export ME2M untuk melihat kontrak.</p><a class="btn primary" href="#/data">Upload</a></div>' : emptyData(); return; }
    var cnt = {};
    S.idx.oaMap.forEach(function (h) { cnt[h.pg] = (cnt[h.pg] || 0) + 1; });
    var F = S.oaF, oth = otherPGs();
    function opt(v, label) { return '<option value="' + esc(v) + '"' + (F.pg === v ? ' selected' : '') + '>' + esc(label) + '</option>'; }
    var pgSel = '<select class="select" id="oapg">' +
      opt('', 'PG utama: ' + Model.PG_MAIN.join(' & ')) +
      Model.PG_MAIN.map(function (p) { return opt(p, p + ' saja (' + (cnt[p] || 0) + ')'); }).join('') +
      (oth.length ? '<optgroup label="Other (PG lain)">' + opt('*other', 'Other: ' + oth.join(' & ')) +
        oth.map(function (p) { return opt(p, p + ' (' + cnt[p] + ')'); }).join('') + '</optgroup>' : '') +
      opt('*all', 'Semua Purch. Group') + '</select>';
    view.innerHTML =
      '<div class="card card-pad toolbar" style="margin-bottom:14px">' +
      '<div class="searchbox" style="flex:1;min-width:240px">' + ICON.search.replace('<svg', '<svg style="left:12px;width:18px;height:18px"') + '<input id="oaq" class="input" style="height:40px;padding-left:38px;font-size:14px;border-radius:10px;box-shadow:none" placeholder="Cari nomor OA, vendor, atau jenis material…" value="' + esc(F.q) + '"></div>' +
      pgSel +
      '<select class="select" id="oasort"><option value="rel"' + (F.sort === 'rel' ? ' selected' : '') + '>Urut: relevan untuk ' + esc(homeName()) + '</option><option value="end"' + (F.sort === 'end' ? ' selected' : '') + '>Urut: berakhir paling cepat</option><option value="val"' + (F.sort === 'val' ? ' selected' : '') + '>Urut: sisa nilai terbesar</option><option value="po"' + (F.sort === 'po' ? ' selected' : '') + '>Urut: nomor OA</option></select>' +
      '<span class="chip-toggle' + (F.active ? ' on' : '') + '" data-oafilter="active">Hanya kontrak aktif</span></div>' +
      '<div id="oaList"></div>';
    renderOACards();
  }
  function renderOACards() {
    var F = S.oaF, list = [];
    var q = F.q.trim().toUpperCase();
    S.idx.oaMap.forEach(function (h) {
      if (F.active && !h.active) return;
      if (!F.pg ? !h.main : F.pg === '*other' ? h.main : F.pg !== '*all' && h.pg !== F.pg) return;
      var st = oaStats(h);
      if (q) {
        var hay = (h.po + ' ' + h.vendor + ' ' + st.cat).toUpperCase();
        if (hay.indexOf(q) < 0 && !h.lines.some(function (l) { return (l.d || '').toUpperCase().indexOf(q) >= 0 || l.m.toUpperCase() === q; })) return;
      }
      list.push(h);
    });
    list.sort(function (a, b) {
      if (F.sort === 'end') return (a.ve || '').localeCompare(b.ve || '');
      if (F.sort === 'val') return (b.cur === 'IDR' ? b.totalOpen : b.totalOpen * 16000) - (a.cur === 'IDR' ? a.totalOpen : a.totalOpen * 16000);
      if (F.sort === 'po') return a.po.localeCompare(b.po);
      return oaStats(b).used - oaStats(a).used || (b.active - a.active) || a.po.localeCompare(b.po);
    });
    var html = list.map(function (h) {
      var st = oaStats(h), dl = daysLeft(h.ve);
      var usedPct = h.tgtHdr > 0 ? Math.min(100, Math.max(0, (1 - h.totalOpen / h.tgtHdr) * 100)) : null;
      return '<a class="card oa-card" href="#/kontrak/' + esc(h.po) + '">' +
        '<div class="toolbar"><span class="po">' + esc(h.po) + '</span><span class="spacer"></span>' +
        (!h.ve ? '<span class="badge" title="Masa berlaku tidak ada di ME2M, List Kontrak Zona 7 maupun ZEN Tools">Masa berlaku ?</span>' : h.active ? '<span class="badge ' + (dl < 60 ? 'warn' : 'ok') + '">Aktif · ' + dl + ' hari</span>' : '<span class="badge bad">Berakhir</span>') + '</div>' +
        '<div class="vendor">' + esc(h.vendor) + '</div>' +
        (h.title ? '<div class="small muted" style="margin:2px 0 6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden" title="' + esc(h.title) + '">' + esc(h.title) + '</div>' : '') +
        (st.cat ? '<div class="cat">' + esc(st.cat) + '</div>' : '') +
        '<div class="meta"><span><b>' + h.lines.length + '</b> item</span><span><b>' + st.used + '</b> pernah dipakai ' + esc(homeName()) + '</span>' + '' + '</div>' +
        '<div class="meta"><span>s/d <b>' + fmtDate(h.ve) + '</b></span><span>PG <b>' + esc(h.pg) + '</b></span><span>Sisa nilai <b>' + (h.tgtHdr > 0 || h.totalOpen > 0 ? fmtBig(h.totalOpen, h.cur) : '—') + '</b></span></div>' +
        (usedPct != null ? '<div class="progress" title="Terpakai ' + nf0.format(usedPct) + '% dari nilai kontrak"><i style="width:' + usedPct.toFixed(1) + '%"></i></div>' : '') +
        '</a>';
    }).join('');
    $('#oaList').innerHTML = list.length ? '<div class="result-meta" style="margin-bottom:10px"><b>' + list.length + '</b> kontrak</div><div class="oa-grid">' + html + '</div>'
      : '<div class="card empty"><h3>Tidak ada kontrak yang cocok</h3><p>Ubah kata kunci, matikan filter "Hanya kontrak aktif", atau pilih Purch. Group "Other".</p></div>';
    var hint = $('#oaPgHint');
    if (hint) hint.remove();
    if (!F.pg && q) {
      // kata kunci tidak ketemu di PG utama tapi ada di PG lain
      var nOther = 0;
      S.idx.oaMap.forEach(function (h) {
        if (h.main || (F.active && !h.active)) return;
        var hay = (h.po + ' ' + h.vendor + ' ' + oaStats(h).cat).toUpperCase();
        if (hay.indexOf(q) >= 0 || h.lines.some(function (l) { return (l.d || '').toUpperCase().indexOf(q) >= 0 || l.m.toUpperCase() === q; })) nOther++;
      });
      if (nOther) $('#oaList').insertAdjacentHTML('beforeend', '<div id="oaPgHint" class="card card-pad small" style="margin-top:12px">Ada <b>' + nOther + '</b> kontrak PG lain (' + esc(otherPGs().join(' & ')) + ') yang cocok. <a href="#" data-act="oa-show-other">Tampilkan Other</a></div>');
    }
  }

  // ================= Halaman: Detail Kontrak =================
  function renderOADetail(po) {
    if (!S.idx) { view.innerHTML = emptyData(); return; }
    var h = S.idx.oaMap.get(po);
    if (!h) { view.innerHTML = '<div class="card empty"><h3>Kontrak ' + esc(po) + ' tidak ditemukan</h3><p>Pastikan data ME2M terbaru sudah diupload.</p><a class="btn" href="#/kontrak">' + ICON.back + ' Kembali</a></div>'; return; }
    $('#pageTitle').textContent = 'Kontrak ' + po;
    $('#pageSub').textContent = h.vendor;
    var st = oaStats(h), dl = daysLeft(h.ve);
    view.innerHTML =
      '<div style="margin-bottom:12px"><a class="btn sm" href="#/kontrak">' + ICON.back + ' Semua kontrak</a></div>' +
      '<div class="card head-card"><div><div class="mono muted">Outline Agreement · PG ' + esc(h.pg) + ' · Vendor ' + esc(h.vendorCode) + '</div><h2>' + esc(h.vendor) + '</h2>' + (h.title ? '<div style="margin:4px 0 6px">' + esc(h.title) + '</div>' : '') +
      (h.z7 ? '<div class="small muted">' + [h.z7.status ? 'Status Zona 7: <b>' + esc(h.z7.status) + '</b>' : '', h.z7.dt ? 'Delivery time <b>' + h.z7.dt + ' hari</b>' : '', h.z7.tkdn != null ? 'TKDN <b>' + nf0.format(h.z7.tkdn * 100) + '%</b>' : '', h.z7.asal ? 'Asal kontrak <b>' + esc(h.z7.asal) + '</b>' : '', h.z7.real ? 'Realisasi <b>' + fmtBig(h.z7.real, 'IDR') + '</b>' : '', h.z7.veAwal && h.z7.veAwal !== h.z7.ve ? 'Akhir awal ' + fmtDate(h.z7.veAwal) + ' → amandemen ' + fmtDate(h.z7.ve) : '', h.z7.amd ? 'Amandemen: ' + esc(h.z7.amd) : '', h.z7.ket ? esc(h.z7.ket) : ''].filter(Boolean).join(' · ') + '</div>' : '') +
      (h.zen ? '<div class="small muted" style="margin-top:4px">ZEN Tools: ' + [h.zen.status ? 'Status <b>' + esc(h.zen.status) + '</b>' : '', h.zen.jenis ? esc(h.zen.jenis) : '', h.zen.risk ? 'Risiko ' + esc(h.zen.risk) : '', h.zen.real != null ? 'Realisasi <b>' + fmtBig(h.zen.real, h.zen.cur || 'IDR') + '</b>' : '', h.zen.veAwal && h.zen.ve && h.zen.veAwal !== h.zen.ve ? 'Selesai awal ' + fmtDate(h.zen.veAwal) + ' → amandemen ' + fmtDate(h.zen.ve) : '', h.zen.by ? 'Dibuat oleh <b>' + esc(h.zen.by) + '</b>' : ''].filter(Boolean).join(' · ') + '</div>' : '') +
      '<div class="meta muted">' + esc(st.cat) + '</div></div>' +
      '<div>' + (!h.ve ? '<span class="badge">Masa berlaku tidak ada di ME2M / Kontrak Zona 7 / ZEN Tools</span>' : h.active ? '<span class="badge ' + (dl < 60 ? 'warn' : 'ok') + '">Aktif · sisa ' + dl + ' hari</span>' : '<span class="badge bad">Kontrak berakhir</span>') + '</div></div>' +
      '<div class="kpis" style="margin:14px 0">' +
      '<div class="kpi"><div class="k">Masa berlaku</div><div class="v" style="font-size:16px">' + fmtDate(h.vs) + ' – ' + fmtDate(h.ve) + '</div></div>' +
      '<div class="kpi"><div class="k">Nilai kontrak</div><div class="v">' + fmtBig(h.tgtHdr, h.cur) + '</div></div>' +
      '<div class="kpi"><div class="k">Sisa nilai</div><div class="v" style="color:var(--brand)">' + (h.tgtHdr > 0 || h.totalOpen > 0 ? fmtBig(h.totalOpen, h.cur) : '—') + '</div><div class="s">' + (h.tgtHdr > 0 ? nf0.format(h.totalOpen / h.tgtHdr * 100) + '% tersisa' : '') + '</div></div>' +
      '<div class="kpi"><div class="k">Item kontrak</div><div class="v">' + h.lines.length + '</div><div class="s">' + st.used + ' pernah dipakai ' + esc(homeName()) + '</div></div>' +
      '</div>' +
      '<div class="card card-pad toolbar" style="margin-bottom:12px">' +
      '<input id="oadq" class="input" style="flex:1;min-width:220px" placeholder="Filter item dalam kontrak ini…" value="' + esc(S.oaD.q) + '">' +
      '<span class="chip-toggle' + (S.oaD.used ? ' on' : '') + '" data-oad="used">Pernah dipakai ' + esc(homeName()) + '</span>' +
      '<span class="chip-toggle' + (S.oaD.zero ? ' on' : '') + '" data-oad="zero">Stok ' + esc(homeName()) + ' habis</span>' +
      '<button class="btn" data-act="check-all" data-po="' + esc(po) + '">Centang semua yang tampil</button>' +
      '<button class="btn" data-act="uncheck-all" data-po="' + esc(po) + '">Hapus centang</button></div>' +
      '<div id="oaItems" data-po="' + esc(po) + '"></div>';
    renderOAItems(po);
  }
  function oaVisibleLines(h) {
    var q = S.oaD.q.trim(), pq = Search.parseQuery(q);
    return h.lines.filter(function (l) {
      var o = S.idx.mats.get(l.m);
      if (S.oaD.used && !(o.hist > 0 || o.ytd > 0)) return false;
      if (S.oaD.zero && o.homeStock > 0) return false;
      if (q) { var r = Search.score(pq, o.ix); if (!(r.missed === 0 && r.s > 0)) return false; }
      return true;
    });
  }
  function renderOAItems(po) {
    var h = S.idx.oaMap.get(po), lines = oaVisibleLines(h);
    var F = fields().filter(function (f) { return !f.home && f.main; });
    var rows = lines.map(function (l) {
      var o = S.idx.mats.get(l.m), it = item(l.m);
      var sel = it && it.ro.on && it.ro.oa === l.key;
      var other = it && it.ro.on && it.ro.oa && it.ro.oa !== l.key;
      var sug = suggestion(o);
      return '<tr class="' + (sel ? 'in-cart' : '') + '" data-m="' + esc(l.m) + '">' +
        '<td class="c">' + pick('ro', l.m, sel, false, other ? 'Saat ini memakai OA ' + it.ro.oa : '', ' data-key="' + esc(l.key) + '"') + '</td>' +
        '<td class="mat-cell"><div class="mat-desc"><a href="#" data-act="detail" data-m="' + esc(l.m) + '" style="color:inherit">' + esc(o.d || l.d) + '</a><span class="uom">' + esc(l.u) + '</span></div><div class="mat-code">' + esc(l.m) + ' · item ' + esc(l.item) + (other ? ' · <span style="color:var(--warn)">RO via ' + esc(it.ro.oa.split('/')[0]) + '</span>' : '') + '</div></td>' +
        '<td class="num price">' + fmtMoney(l.price, l.cur) + '</td>' +
        '<td class="num small">' + (l.tgtQty > 0 ? fmtQ(l.openQty) + ' / ' + fmtQ(l.tgtQty) : '<span class="muted">—</span>') + '</td>' +
        '<td class="num">' + qtyPill(o.homeStock, true) + '</td>' +
        F.map(function (f) { return '<td class="num">' + qtyPill(o.fs[fields().indexOf(f)], false, fieldTitle(o, f)) + '</td>'; }).join('') +
        '<td class="num">' + fmtQ(o.hist) + '</td><td class="num">' + fmtQ(Math.round(o.avg12 * 10) / 10) + '</td>' +
        '<td class="num"><input class="input num sm" type="number" min="0" step="any" data-oaqty="' + esc(l.m) + '" data-key="' + esc(l.key) + '" value="' + (sel && it.ro.qty != null ? it.ro.qty : '') + '" placeholder="' + (sug || '') + '"></td></tr>';
    }).join('');
    $('#oaItems').innerHTML = '<div class="result-meta" style="margin-bottom:8px"><b>' + lines.length + '</b> dari ' + h.lines.length + ' item ditampilkan · centang <b>RO</b> untuk menarik material ke Call Order</div>' +
      '<div class="table-wrap tall"><table class="grid"><thead><tr><th class="c">Tarik</th><th>Material</th><th class="num">Net Price</th><th class="num">Sisa Qty</th><th class="num th-field">' + esc(homeName()) + '<small>' + ddmm(S.idx.homeDate) + '</small></th>' +
      F.map(function (f) { return '<th class="num th-field">' + esc(f.name) + '<small>' + esc(f.plants.join('/')) + '</small></th>'; }).join('') +
      '<th class="num">Pakai ' + S.idx.histYear + '</th><th class="num">Rata²/bln</th><th class="num">Qty Call</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="12" class="center muted" style="padding:30px">Tidak ada item sesuai filter</td></tr>') + '</tbody></table></div>';
  }

  // ================= Halaman: Call Order =================
  function coMeta() {
    var m = S.cart.meta, now = new Date();
    if (m.month == null) m.month = now.getMonth();
    if (!m.year) m.year = now.getFullYear();
    return m;
  }
  function coTitle() {
    var m = coMeta();
    return m.title || ('PLAN CALL ORDER MATERIAL STOCK ZONA 7 - ' + BULAN[m.month].toUpperCase());
  }
  function groupTitle(po) {
    if (S.cart.groupTitles[po]) return S.cart.groupTitles[po];
    var h = S.idx.oaMap.get(po);
    if (!h) return 'Kontrak ' + po;
    var cat = oaStats(h).cat;
    return (cat ? cat + ' - ' : '') + 'Kontrak ' + po + ' (' + h.vendor + ')';
  }
  function bauSources(o) {
    var out = [];
    fields().forEach(function (f) {
      if (f.home) return;
      var q = 0, withStock = [];
      f.plants.forEach(function (p) { if (o.st[p] > 0) { q += o.st[p]; withStock.push(p); } });
      if (!f.main && !(q > 0)) return;
      out.push({ key: 'F:' + f.name, label: fieldLabel(f), zone: f.zone, plants: withStock.length ? withStock : f.plants, stock: q, field: true, main: !!f.main });
    });
    o.otherPlants.forEach(function (p) {
      if (S.idx.fieldOfPlant(p)) return;
      out.push({ key: 'P:' + p, label: p, plants: [p], stock: o.st[p], field: false, main: false });
    });
    return out;
  }
  function srcPrice(o, src) {
    var q = 0, v = 0;
    src.plants.forEach(function (p) { if (o.st[p] > 0 && o.stv[p] != null) { q += o.st[p]; v += o.stv[p]; } });
    return q > 0 ? v / q : (o.map || null);
  }

  // Susun data Call Order (dipakai halaman & export)
  function buildCO() {
    var idx = S.idx, ro = {}, roOrder = [], bau = {}, bauOrder = [];
    var items = Object.keys(S.cart.items).map(function (k) { return S.cart.items[k]; })
      .filter(function (it) { return idx.mats.has(it.m); })
      .sort(function (a, b) { return a.t - b.t; });
    items.forEach(function (it) {
      var o = idx.mats.get(it.m);
      if (it.ro.on) {
        var l = lineOf(o, it.ro.oa);
        var po = l ? l.po : '-';
        if (!ro[po]) { ro[po] = { po: po, items: [] }; roOrder.push(po); }
        ro[po].items.push({
          it: it, o: o, l: l, m: o.m, d: o.d, u: o.u || (l && l.u), stock: o.homeStock, actual: it.ro.actual, hist: o.hist,
          qty: it.ro.qty, price: l ? l.price : null, cur: l ? l.cur : 'IDR', oa: l ? l.po : '', oaMat: l ? l.m : '',
          note: it.ro.note || autoNote(o), sug: suggestion(o)
        });
      }
      if (it.bau.on) {
        bauSources(o).forEach(function (src) {
          var q = it.bau.alloc[src.key];
          if (!(q > 0)) return;
          if (!bau[src.key]) { bau[src.key] = { key: src.key, label: src.label, field: src.field, plants: {}, items: [] }; bauOrder.push(src.key); }
          src.plants.forEach(function (p) { bau[src.key].plants[p] = 1; });
          bau[src.key].items.push({ m: o.m, d: o.d, u: o.u, homeStock: o.homeStock, plants: src.plants.join('/'), srcStock: src.stock, qty: q, price: srcPrice(o, src), note: it.bau.note });
        });
      }
    });
    var letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var roGroups = roOrder.map(function (po, i) { var g = ro[po]; g.letter = letters[i % 26]; g.title = po === '-' ? 'Tanpa kontrak (pilih OA)' : groupTitle(po); return g; });
    var bauGroups = bauOrder.map(function (k, i) {
      var g = bau[k]; g.letter = letters[i % 26];
      g.title = (g.field ? 'BAU dari Field ' + g.label : 'BAU dari Plant ' + g.label) + ' (' + Object.keys(g.plants).join('/') + ')';
      return g;
    });
    return {
      title: coTitle(), meta: coMeta(), homeName: homeName(), homeDate: idx.homeDate, histYear: idx.histYear,
      roGroups: roGroups, bauGroups: bauGroups, items: items
    };
  }

  // ================= Kertas Kerja Pengajuan RO/PO (Word) =================
  // Model mentah per kontrak → ditampilkan & bisa diedit di halaman #/kertas-ro, lalu diunduh sebagai Word
  function kertasGroups(co) {
    var R = null; try { R = ropMod().build(); } catch (e) { R = null; }
    var cut = (R && R.cut) || (S.ds.mb51 && S.ds.mb51.max) || S.idx.homeDate || '';
    var Y = R && R.year ? R.year : +String(cut).slice(0, 4);
    var cutYM = String(cut).slice(0, 7), ymAdd = function (ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + String(m + 1).padStart(2, '0'); };
    var dynFrom = cutYM ? ymAdd(cutYM, -23) : '', stFrom = (Y - 2) + '-01', stTo = (Y - 1) + '-12';
    var now = new Date(), tgl = String(now.getDate()).padStart(2, '0') + '/' + String(now.getMonth() + 1).padStart(2, '0') + '/' + now.getFullYear();
    function useAvg(o, pl, from, to) {
      var u = o.use && o.use[pl], t = 0; if (!u) return 0;
      Object.keys(u).forEach(function (k) { var ym = k.slice(0, 7); if (ym >= from && ym <= to) t += u[k]; });
      return Math.max(0, t) / 24;
    }
    var note = 'Note: Basis Statis berdasar pada pengeluaran Jan ' + (Y - 2) + ' s.d. Des ' + (Y - 1) + ' (24 bulan) dan Basis Dinamis adalah pengeluaran 24 bulan ke belakang dihitung dari tanggal cut-off data (' + fmtDate(cut) + '). Rata-rata = total 24 bulan ÷ 24. W202 mengikuti basis movement type Re-Order Point; W201/W204 dari data MB51. Lead Time Pengadaan adalah waktu penerbitan RO oleh MIM. Coverage setelah pembelian = (stok tersedia W202 + PO outstanding + qty usulan) ÷ rata-rata pemakaian W202 tertinggi (statis/dinamis).';
    var fmtNum = function (n) { return n == null ? '' : fmtQ(n); };
    return co.roGroups.map(function (g) {
      var h = g.po !== '-' ? S.idx.oaMap.get(g.po) : null, cur = (h && h.cur) || 'IDR';
      var src = g.items.filter(function (it) { return it.qty > 0; });
      if (!src.length) src = g.items;
      var anyRop = false, gp = [];
      var items = src.map(function (it) {
        var o = it.o, r = R && R.byM ? R.byM[it.m] : null, u = it.u || o.u || '';
        if (r && (r.status === 'KRITIS' || r.status === 'RE-ORDER')) anyRop = true;
        (r && r.pos ? r.pos : []).filter(function (p) { return p.open > 0; }).forEach(function (p) { gp.push({ m: it.m, u: u, p: p }); });
        var dt = (h && h.z7 && h.z7.dt) || (r && r.dt) || null;
        return { m: it.m, desc: it.d || '', uom: u, qty: it.qty > 0 ? it.qty : null, price: it.price, cur: it.cur || 'IDR', tglStok: fmtDate(S.idx.homeDate),
          st: { W201: (o.st && o.st.W201) || 0, W204: (o.st && o.st.W204) || 0, W202: (o.st && o.st.W202) || 0 },
          aS: { W201: useAvg(o, 'W201', stFrom, stTo), W204: useAvg(o, 'W204', stFrom, stTo), W202: r ? r.avgS : useAvg(o, 'W202', stFrom, stTo) },
          aD: { W201: useAvg(o, 'W201', dynFrom, cutYM), W204: useAvg(o, 'W204', dynFrom, cutYM), W202: r ? r.avgR : useAvg(o, 'W202', dynFrom, cutYM) },
          lt: 7, ltUnit: 'HK', dt: dt, dtUnit: 'HK', avail: r ? r.avail : ((o.st && o.st.W202) || 0), poOut: r ? r.poOut : 0, covTxt: '', covKet: 'Estimasi' };
      });
      var many = items.length > 1;
      return { po: g.po, letter: g.letter, vendor: h ? h.vendor : '', items: items, f: {
        tgl: tgl, unit: 'Material Inventory Management (Regional 2/Zona 7)', lokasi: 'PT Pertamina EP Zona 7', vendor: h ? h.vendor : '-', oa: h ? h.po : '-',
        jenis: h ? 'Release Order' : 'Purchase Order',
        latar: 'Material terkait sudah mencapai titik kritis dan/atau re-order point, untuk mendukung kelancaran kegiatan operasional, oleh karena itu diperlukan replenishment stock guna menjaga tingkat service level dan ketersediaan material.',
        note: note, e: [false, false, true, false, false, false, false], lainnya: '',
        f_oa: h ? h.po : '-', f_vendor: h ? h.vendor : '-', f_vs: h ? fmtDate(h.vs) : '-', f_ve: h ? fmtDate(h.ve) + (h.active ? '' : ' (berakhir)') : '-',
        f_nilai: h && h.tgtHdr > 0 ? fmtMoney(h.tgtHdr, cur) : '-', f_sisa: h && (h.tgtHdr > 0 || h.totalOpen > 0) ? fmtMoney(h.totalOpen, cur) : '-',
        g_po: gp.length ? gp.map(function (x) { return x.p.po + (many ? ' (' + x.m + ')' : ''); }).join('\n') : 'Tidak ada PO outstanding',
        g_item: gp.length ? gp.map(function (x) { return String(x.p.item || '-'); }).join('\n') : '-',
        g_qty: gp.length ? gp.map(function (x) { return 'sisa ' + fmtQ(x.p.open) + (x.p.qty ? ' dari ' + fmtQ(x.p.qty) : '') + ' ' + x.u; }).join('\n') : '-',
        g_val: gp.length ? gp.map(function (x) { return x.p.price > 0 ? fmtMoney(x.p.open * x.p.price, 'IDR') : '-'; }).join('\n') : '-'
      } };
    });
  }
  function kkFile(gs) {
    return (gs.length === 1 ? 'Kertas Kerja RO ' + (gs[0].po !== '-' ? gs[0].po + ' ' : '') + (gs[0].vendor || '').replace(/[\\/:*?"<>|]/g, '').slice(0, 40) : 'Kertas Kerja RO ' + gs.length + ' kontrak').trim() + '.docx';
  }
  async function kkDownload(gs) {
    try { loading('Membuat kertas kerja…'); await window.KertasRO.build(gs, kkFile(gs)); toast('Kertas kerja Word diunduh (' + gs.length + ' kontrak)'); }
    catch (e) { console.error(e); toast('Gagal membuat kertas kerja: ' + e.message, true); }
    finally { loading(false); }
  }
  function kkBuild(po) {
    var co = buildCO();
    if (!co.roGroups.length) { S.kk = null; return false; }
    S.kk = { groups: kertasGroups(co), at: Date.now() };
    var i = po ? S.kk.groups.findIndex(function (g) { return g.po === po; }) : 0;
    S.kk.active = i >= 0 ? i : 0;
    return true;
  }
  // Kertas kerja per kontrak di bawah tabel kontraknya (Call Order). Model disimpan di memori sampai di-download (= disetujui).
  function kkSig(g) { return g.items.map(function (x) { return [x.m, x.qty, x.price, x.l ? x.l.key : ''].join('|'); }).join(';'); }
  var KK_KEEP = ['tgl', 'unit', 'lokasi', 'jenis', 'latar', 'note', 'e', 'lainnya'];
  function kkModel(g) {
    S.kkEd = S.kkEd || {};
    var c = S.kkEd[g.po], sig = kkSig(g);
    if (c && c.sig === sig) return c.g;
    var m = kertasGroups({ roGroups: [g] })[0];
    if (c) KK_KEEP.forEach(function (k) { if (c.g.f[k] != null) m.f[k] = c.g.f[k]; });
    S.kkEd[g.po] = { sig: sig, g: m };
    return m;
  }
  function kkCardHtml(g) {
    var open = !!(S.kkShow && S.kkShow[g.po]), nq = g.items.filter(function (x) { return x.qty > 0; }).length, dis = nq ? '' : ' disabled title="Isi Call RO dulu"';
    return '<div class="kk-card' + (open ? ' open' : '') + '" data-kkpo="' + esc(g.po) + '"><div class="kk-card-head"><span class="letter">' + esc(g.letter) + '</span>' +
      '<div style="flex:1;min-width:200px"><b>📄 Kertas Kerja ' + esc(g.letter) + '</b> <span class="muted small">· ' + (g.po !== '-' ? 'OA ' + esc(g.po) + ' · ' : '') + nq + ' material</span>' +
      '<div class="small muted">Download Word / PDF = kertas kerja <b>disetujui</b> → kontrak ini pindah ke <a href="#/riwayat">Riwayat Order</a> dan keluar dari Call Order.</div></div>' +
      '<button class="btn sm" data-act="kk-show" data-po="' + esc(g.po) + '">' + (open ? 'Sembunyikan' : '✎ Lihat &amp; edit') + '</button>' +
      '<button class="btn sm primary" data-act="kk-approve" data-fmt="word" data-po="' + esc(g.po) + '"' + dis + '>⬇ Word</button>' +
      '<button class="btn sm primary" data-act="kk-approve" data-fmt="pdf" data-po="' + esc(g.po) + '"' + dis + '>⬇ PDF</button></div>' +
      (open ? '<div class="kk-inline" data-kkedit="' + esc(g.po) + '"></div>' : '') + '</div>';
  }
  function kkMount() {
    var co = null;
    view.querySelectorAll('[data-kkedit]').forEach(function (el) {
      co = co || buildCO();
      var po = el.getAttribute('data-kkedit'), g = co.roGroups.filter(function (x) { return x.po === po; })[0];
      if (!g) { el.remove(); return; }
      try { window.KertasRO.editor(el, [kkModel(g)], { active: 0 }); } catch (e) { console.error(e); el.innerHTML = '<div class="card card-pad muted">Kertas kerja gagal ditampilkan: ' + esc(e.message) + '</div>'; }
    });
  }
  async function kkApprove(po, fmt) {
    var co = buildCO(), g = co.roGroups.filter(function (x) { return x.po === po; })[0];
    if (!g) return;
    var items = g.items.filter(function (x) { return x.qty > 0; });
    if (!items.length) { toast('Isi Call RO untuk kontrak ' + g.letter + ' dulu', true); return; }
    if (!confirm('Download ' + (fmt === 'pdf' ? 'PDF' : 'Word') + ' = Kertas Kerja ' + g.letter + ' DISETUJUI.\n\n' + items.length + ' material kontrak ' + (g.po !== '-' ? g.po : g.title) + ' akan dicatat di Riwayat Order dan dikeluarkan dari Call Order.\n\nLanjutkan?')) return;
    var m = kkModel(g);
    try {
      var fname = kkFile([m]), kblob = null;
      loading('Membuat kertas kerja…');
      if (fmt === 'pdf') { fname = fname.replace(/\.docx$/, '.pdf'); kblob = await window.KertasRO.pdfFile([m], fname.replace(/\.pdf$/, '')); }
      else kblob = await window.KertasRO.build([m], fname);
      loading('Mencatat ke Riwayat Order…');
      var rec = await recordOrder(Object.assign({}, co, { roGroups: [Object.assign({}, g, { items: items })], bauGroups: [] }), { kk: [JSON.parse(JSON.stringify(m))] });
      items.forEach(function (x) {
        var it = S.cart.items[x.m]; if (!it) return;
        it.ro = Object.assign({}, it.ro, { on: false, qty: null, note: '' });
        if (!it.bau.on && !isOut(it)) delete S.cart.items[x.m];
      });
      saveCart();
      delete S.kkEd[po]; if (S.kkShow) delete S.kkShow[po];
      toast('Kertas Kerja ' + g.letter + ' disetujui — tercatat di Riwayat Order (' + rec.id + ')');
      renderCO();
      tgOrder({ kind: 'RO', id: rec.id, by: S.user.name, title: g.letter + '. ' + g.title, kontrak: g.po !== '-' ? 'OA ' + g.po + (m.vendor ? ' – ' + m.vendor : '') : 'Tanpa kontrak (PO)',
        items: items.map(function (x) { return { m: x.m, d: x.d, u: x.u, qty: x.qty, price: x.price }; }) }, kblob ? { blob: kblob, name: fname } : null);
    } catch (e) { console.error(e); toast('Gagal: ' + e.message, true); }
    finally { loading(false); }
  }
  // BAU: tetap Excel (Template MIM). Download Excel = disetujui → masuk Riwayat Order & keluar dari Call Order
  function bauCardHtml(co) {
    var n = co.bauGroups.reduce(function (a, g) { return a + g.items.length; }, 0), dis = n ? '' : ' disabled title="Isi qty BAU dari Field sumber dulu"';
    return '<div class="kk-card"><div class="kk-card-head"><span class="badge bau">BAU</span>' +
      '<div style="flex:1;min-width:200px"><b>📊 Excel BAU (Template MIM)</b> <span class="muted small">· ' + co.bauGroups.length + ' sumber field/plant · ' + n + ' baris</span>' +
      '<div class="small muted">Download Excel = BAU <b>disetujui</b> → pindah ke <a href="#/riwayat">Riwayat Order</a> dan keluar dari Call Order.</div></div>' +
      '<button class="btn sm success" data-act="bau-approve"' + dis + '>' + ICON.excel + ' Download Excel</button></div></div>';
  }
  async function bauApprove() {
    var co = buildCO();
    if (!co.bauGroups.length) { toast('Isi qty BAU dari Field sumber dulu', true); return; }
    var mats = {}; co.bauGroups.forEach(function (g) { g.items.forEach(function (x) { mats[x.m] = 1; }); });
    if (!confirm('Download Excel = BAU DISETUJUI.\n\n' + Object.keys(mats).length + ' material BAU akan dicatat di Riwayat Order dan dikeluarkan dari Call Order.\n\nLanjutkan?')) return;
    var bco = Object.assign({}, co, { roGroups: [] });
    try {
      loading('Menyiapkan file Excel…');
      var fn = await Exporter.exportCallOrder(bco);
      loading('Mencatat ke Riwayat Order…');
      var rec = await recordOrder(bco);
      Object.keys(mats).forEach(function (m) {
        var it = S.cart.items[m]; if (!it) return;
        it.bau = { on: false, alloc: {}, note: '' };
        if (!it.ro.on && !isOut(it)) delete S.cart.items[m];
      });
      saveCart();
      toast('File dibuat: ' + fn + ' — BAU tercatat di Riwayat Order (' + rec.id + ')');
      renderCO();
      var bi = []; co.bauGroups.forEach(function (g) { g.items.forEach(function (x) { bi.push({ m: x.m, d: x.d, u: x.u, qty: x.qty, price: x.price != null ? Math.round(x.price) : null, src: g.label || g.title }); }); });
      tgOrder({ kind: 'BAU', id: rec.id, by: S.user.name, title: co.title, kontrak: co.bauGroups.map(function (g) { return g.label || g.title; }).join(', '), items: bi }, Exporter.last || null);
    } catch (e) { console.error(e); toast('Gagal: ' + e.message, true); }
    finally { loading(false); }
  }
  // KK untuk order di Riwayat: snapshot saat disetujui; order lama (sebelum fitur ini) dibuat ulang dari data saat ini
  function kkOfRec(rec) {
    if (rec.kk && rec.kk.length) return { gs: rec.kk, rebuilt: false };
    if (!S.idx) return { gs: [], rebuilt: true };
    var gs = kertasGroups({ roGroups: rec.roGroups.map(function (g) {
      return { po: g.po, letter: g.letter, title: g.title, items: g.items.map(function (x) { return Object.assign({}, x, { o: S.idx.mats.get(x.m) || { m: x.m, st: {}, use: {}, oa: [] } }); }) };
    }) });
    var d = new Date(rec.createdAt), tgl = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
    gs.forEach(function (g) { g.f.tgl = tgl; });
    return { gs: gs, rebuilt: true };
  }
  function kkOpen(po) {
    if (!kkBuild(po)) { toast('Belum ada material RO di Call Order', true); return; }
    if (currentRoute().name === 'kertas-ro') renderKK(); else location.hash = '#/kertas-ro';
  }
  function renderKK() {
    if (true) { location.replace('#/call-order'); return; }
    if (!hasData()) { view.innerHTML = emptyData(); return; }
    if ((!S.kk || !S.kk.groups.length) && !kkBuild(null)) { view.innerHTML = '<div class="card empty"><h3>Belum ada material RO</h3><p>Centang RO di material lalu buka lagi dari <a href="#/call-order">Call Order</a>.</p></div>'; return; }
    var K = S.kk, g = K.groups[K.active] || K.groups[0];
    $('#pageActions').innerHTML = '<a class="btn" href="#/call-order">' + ICON.back + ' Call Order</a>' +
      '<button class="btn" data-act="kk-reload" title="Buang perubahan & ambil ulang data dari Call Order">↻ Ambil ulang data</button>' +
      (K.groups.length > 1 ? '<button class="btn" data-act="kk-dl-all">⬇ Word semua (' + K.groups.length + ' kontrak)</button>' : '') +
      '<button class="btn primary" data-act="kk-dl">⬇ Download Word' + (K.groups.length > 1 ? ' (kontrak ini)' : '') + '</button>';
    var tabs = K.groups.length > 1 ? '<div class="rop-seg" style="margin-bottom:10px;flex-wrap:wrap">' + K.groups.map(function (x, i) { return '<button data-act="kk-tab" data-i="' + i + '" class="' + (i === K.active ? 'on' : '') + '">' + esc(x.letter || String.fromCharCode(65 + i)) + ' · ' + esc(x.po) + (x.vendor ? ' – ' + esc(x.vendor.slice(0, 26)) : '') + '</button>'; }).join('') + '</div>' : '';
    view.innerHTML = tabs + '<div class="card card-pad" style="margin-bottom:10px"><div class="kk-legend"><span><i></i>kotak kuning = bisa diubah langsung</span><span><b class="k">angka biru</b> = dihitung otomatis (nilai, total, total Zona 7, coverage)</span><span>Perubahan hanya untuk dokumen ini; qty di Call Order tidak ikut berubah.</span></div></div><div id="kkDoc"></div>';
    window.KertasRO.editor($('#kkDoc'), K.groups, { active: K.active });
  }

  function renderCO() {
    if (!hasData()) { view.innerHTML = emptyData(); return; }
    applyDraft();
    var co = buildCO(), meta = co.meta;
    var activeItems = co.items.filter(function (it) { return it.ro.on || it.bau.on; });
    $('#pageActions').innerHTML = '<button class="btn danger" data-act="clear-co">' + ICON.trash + ' Kosongkan</button>' +
      '<a class="btn" href="#/riwayat">Riwayat Order</a>';
    var head = '<div class="card card-pad" style="display:grid;grid-template-columns:1fr auto auto;gap:12px;align-items:end">' +
      '<label><div class="small muted" style="margin-bottom:4px;font-weight:700">Judul (baris 1 template)</div><input class="input" style="width:100%;font-weight:700" id="coTitle" value="' + esc(co.title) + '"></label>' +
      '<label><div class="small muted" style="margin-bottom:4px;font-weight:700">Bulan</div><select class="select" id="coMonth">' + BULAN.map(function (b, i) { return '<option value="' + i + '"' + (meta.month === i ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select></label>' +
      '<label><div class="small muted" style="margin-bottom:4px;font-weight:700">Tahun</div><input class="input" style="width:90px" type="number" id="coYear" value="' + meta.year + '"></label></div>';
    if (!activeItems.length) {
      view.innerHTML = head + '<div class="card empty" style="margin-top:16px"><div class="ico">' + ICON.list + '</div><h3>Call Order masih kosong</h3><p>Cari material lalu centang <b>RO</b> (tarik via kontrak) atau <b>BAU</b> (Bantuan Antar Unit dari Field lain). Material keluar (<b>OUT</b>) diajukan di menu <a href="#/pass">Pass Keluar</a>. Anda juga bisa membuka satu kontrak dan mencentang banyak item sekaligus.</p>' +
        '<div class="toolbar" style="justify-content:center"><a class="btn primary" href="#/cari">' + ICON.search + ' Cari Material</a><a class="btn" href="#/kontrak">Lihat Kontrak</a></div></div>';
      return;
    }
    var roCount = co.roGroups.reduce(function (a, g) { return a + g.items.length; }, 0);
    var totals = {};
    co.roGroups.forEach(function (g) { g.items.forEach(function (x) { if (x.qty > 0 && x.price != null) totals[x.cur] = (totals[x.cur] || 0) + x.qty * x.price; }); });
    var bauItems = activeItems.filter(function (it) { return it.bau.on; });
    var kpis = '<div class="kpis" style="margin:14px 0">' +
      '<div class="kpi"><div class="k">Item RO</div><div class="v" style="color:var(--ro)">' + roCount + '</div><div class="s">' + co.roGroups.length + ' kontrak</div></div>' +
      '<div class="kpi"><div class="k">Nilai RO</div><div class="v" id="kpiTotal">' + (Object.keys(totals).map(function (c) { return fmtBig(totals[c], c); }).join(' + ') || 'Rp 0') + '</div><div class="s">qty × net price</div></div>' +
      '<div class="kpi"><div class="k">Item BAU</div><div class="v" style="color:var(--bau)">' + bauItems.length + '</div><div class="s" id="kpiBauSrc">' + co.bauGroups.length + ' sumber field/plant</div></div>' +
      '<div class="kpi"><div class="k">Data SAP ' + esc(homeName()) + '</div><div class="v" style="font-size:18px">' + fmtDate(co.homeDate) + '</div><div class="s">History = pemakaian ' + co.histYear + '</div></div></div>';

    // ---- Tabel RO ----
    var no = 0;
    var roHead = '<thead><tr><th class="c">No</th><th>Material &amp; Note</th><th class="num th-field">Data SAP<small>' + ddmm(co.homeDate) + '</small></th><th class="num">Stok Aktual</th><th class="num th-field">History<small>' + co.histYear + '</small></th><th class="num">Call RO</th><th class="num">Net Price</th><th class="num">Total Harga</th><th>OA</th><th class="pick-col">Mode</th></tr></thead>';
    var roHtml = co.roGroups.map(function (g) {
      var rows = g.items.map(function (x) {
        no++;
        // OA: 8D1 dulu, lalu 875; PG lain disembunyikan di "Other"
        var optOf = function (l) {
          return '<option value="' + esc(l.key) + '"' + (x.l && x.l.key === l.key ? ' selected' : '') + '>' + esc(l.po) + ' · ' + esc(l.pg) + ' · ' + fmtMoney(l.price, l.cur) + (l.active ? '' : ' · BERAKHIR') + '</option>';
        };
        var showOth = S.roOther[x.m] || (x.l && !x.l.main) || !x.o.oaMain.length;
        var opts = Model.PG_MAIN.map(function (pg) {
          var ls = x.o.oaMain.filter(function (l) { return l.pg === pg; });
          return ls.length ? '<optgroup label="' + esc(pg) + '">' + ls.map(optOf).join('') + '</optgroup>' : '';
        }).join('');
        if (!x.o.oaMain.length) opts += '<option value="" disabled>Tidak ada OA ' + esc(Model.PG_MAIN.join('/')) + '</option>';
        if (x.o.oaOther.length) {
          opts += showOth ? '<optgroup label="Other (PG lain)">' + x.o.oaOther.map(optOf).join('') + '</optgroup>'
            : '<option value="__other">Other… (' + esc(x.o.oaOther.map(function (l) { return l.pg; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ')) + ' · ' + x.o.oaOther.length + ' kontrak)</option>';
        }
        var total = x.qty > 0 && x.price != null ? fmtMoney(x.qty * x.price, x.cur) : '—';
        return '<tr data-m="' + esc(x.m) + '">' +
          '<td class="c muted">' + no + '</td>' +
          '<td class="mat-cell"><div class="mat-desc"><a href="#" data-act="detail" data-m="' + esc(x.m) + '" style="color:inherit">' + esc(x.d) + '</a><span class="uom">' + esc(x.u) + '</span></div><div class="mat-code">' + esc(x.m) + (x.oaMat && x.oaMat !== x.m ? ' · KIMAP OA ' + esc(x.oaMat) : '') + '</div>' +
          '<input class="input sm note-input" style="margin-top:6px" data-f="note" value="' + esc(x.it.ro.note) + '" placeholder="' + esc('Note: ' + (autoNote(x.o) || 'catatan')) + '" title="Kolom Note di Excel. Kosong = catatan otomatis"></td>' +
          '<td class="num">' + qtyPill(x.stock, true) + '</td>' +
          '<td class="num"><input class="input num sm" type="number" min="0" step="any" data-f="actual" value="' + (x.actual != null ? x.actual : '') + '" placeholder="—"></td>' +
          '<td class="num">' + fmtQ(x.hist) + '</td>' +
          '<td class="num"><input class="input num sm" type="number" min="0" step="any" data-f="qty" value="' + (x.qty != null ? x.qty : '') + '" placeholder="0">' +
          sugHtml(x.o, x.actual) + '</td>' +
          '<td class="num price">' + fmtMoney(x.price, x.cur) + '</td>' +
          '<td class="num price" data-total>' + total + '</td>' +
          '<td><div class="oa-pick"><select class="select sm" data-f="oa">' + opts + '</select>' +
          (x.l ? '<span class="pg-tag' + (x.l.main ? '' : ' other') + '" title="Purchasing Group kontrak">' + esc(x.l.pg) + '</span>' : '') + '</div>' + oaDetail(x.l, x.o) + '</td>' +
          '<td class="pick-col"><div class="picks mode">' + pick('ro', x.m, true, false) + pick('bau', x.m, x.it.bau.on, false) +
          '<button class="icon-btn" data-act="remove" data-m="' + esc(x.m) + '" title="Hapus dari Call Order">' + ICON.trash + '</button></div></td></tr>';
      }).join('');
      var head = '<tr class="group"><td class="c"><span class="letter">' + g.letter + '</span></td><td colspan="9">' +
        (g.po === '-' ? '<span style="color:var(--bad)">' + esc(g.title) + '</span>' : '<input class="group-title" style="width:100%" data-po="' + esc(g.po) + '" value="' + esc(g.title) + '">') + '</td></tr>';
      return '<div class="ro-group"><div class="table-wrap"><table class="grid ro-table">' + roHead + '<tbody>' + head + rows + '</tbody></table></div>' + kkCardHtml(g) + '</div>';
    }).join('');
    var roTable = co.roGroups.length ? roHtml : '<div class="card card-pad muted">Belum ada material RO.</div>';

    // ---- Tabel BAU ----
    var bauHtml = bauItems.map(function (it, i) {
      var o = S.idx.mats.get(it.m);
      var srcs = bauSources(o);
      var total = 0;
      function allocBox(s) {
        var v = it.bau.alloc[s.key];
        if (v > 0) total += v;
        var dis = !(s.stock > 0) && !(v > 0);
        return '<div class="alloc-item' + (v > 0 ? ' has' : '') + '"><div class="n">' + esc(s.label) + '<small>' + esc(s.plants.join('/')) + ' · stok ' + fmtQ(s.stock) + '</small></div>' +
          '<input class="input num sm" type="number" min="0" step="any" data-alloc="' + esc(s.key) + '" value="' + (v > 0 ? v : '') + '" placeholder="0"' + (dis ? ' disabled title="Tidak ada stok"' : '') + '></div>';
      }
      var main = srcs.filter(function (s) { return s.main; });
      var extra = srcs.filter(function (s) { return !s.main; });
      var extraUsed = extra.some(function (s) { return it.bau.alloc[s.key] > 0; });
      var alloc = main.map(allocBox).join('') +
        (extra.length ? '<details class="alloc-more"' + (extraUsed ? ' open' : '') + '><summary>+ Field lain (' + extra.length + ')</summary><div class="alloc">' + extra.map(allocBox).join('') + '</div></details>' : '');
      return '<tr data-m="' + esc(it.m) + '"><td class="c muted">' + (i + 1) + '</td>' +
        '<td class="mat-cell"><div class="mat-desc"><a href="#" data-act="detail" data-m="' + esc(it.m) + '" style="color:inherit">' + esc(o.d) + '</a><span class="uom">' + esc(o.u) + '</span></div><div class="mat-code">' + esc(o.m) + '</div></td>' +
        '<td class="num">' + qtyPill(o.homeStock, true) + '</td>' +
        '<td><div class="alloc">' + alloc + '</div></td>' +
        '<td class="num"><b data-bautotal>' + fmtQ(total) + '</b></td>' +
        '<td><input class="input sm note-input" data-f="baunote" value="' + esc(it.bau.note) + '" placeholder="Catatan BAU"></td>' +
        '<td class="pick-col"><div class="picks mode">' + pick('ro', it.m, it.ro.on, !o.oa.length) + pick('bau', it.m, true, false) +
        '<button class="icon-btn" data-act="remove" data-m="' + esc(it.m) + '" title="Hapus dari Call Order">' + ICON.trash + '</button></div></td></tr>';
    }).join('');
    var bauTable = bauItems.length ? '<div class="table-wrap"><table class="grid" id="bauTable"><thead><tr><th class="c">No</th><th>Material</th><th class="num th-field">Stok ' + esc(homeName()) + '<small>' + ddmm(co.homeDate) + '</small></th><th>Sumber BAU &amp; Qty diminta</th><th class="num">Total</th><th>Note</th><th class="pick-col">Mode</th></tr></thead><tbody>' + bauHtml + '</tbody></table></div>'
      : '<div class="card card-pad muted">Belum ada material BAU.</div>';

    view.innerHTML = head + kpis +
      '<div class="co-section"><div class="co-section-head"><span class="badge ro">RO</span><h3>Release Order via Kontrak</h3><span class="muted small">— dikelompokkan per kontrak (OA); kertas kerja tiap kontrak ada di bawah tabelnya</span></div>' + roTable + '</div>' +
      '<div class="co-section"><div class="co-section-head"><span class="badge bau">BAU</span><h3>Bantuan Antar Unit</h3><span class="muted small">— isi qty yang diminta dari tiap Field</span></div>' + (bauItems.length ? '<div class="ro-group">' + bauTable + bauCardHtml(co) + '</div>' : bauTable) + '</div>';
    kkMount();
  }

  // Material keluar (Pass Keluar Barang): kepala pass + daftar material
  function passHead() {
    var h = S.cart.pass || (S.cart.pass = {});
    if (!h.from) h.from = 'WAREHOUSE FIELD ' + homeName().toUpperCase();
    if (!h.date) h.date = isoLocal(new Date());
    return h;
  }
  function outSection(outItems) {
    if (isLihat()) return '<div class="card card-pad muted">Akun <b>Viewer</b> hanya bisa melihat — pengajuan Pass Keluar dilakukan akun Warehouse. Riwayatnya bisa dilihat di <a href="#/pass">Pass Keluar</a>.</div>';
    var manual = manualOut();
    if (!outItems.length && !manual.length) return '<div class="card card-pad muted">Belum ada material keluar. Centang <b>OUT</b> di Cari Material, atau tambah material <b>Non Stock</b> di bawah.</div>';
    var h = passHead();
    function inp(k, label, ph, req, type) {
      return '<label class="fleet-fld"><span>' + esc(label) + (req ? ' *' : '') + '</span><input class="input" data-pass="' + k + '"' + (type ? ' type="' + type + '"' : '') + ' value="' + esc(h[k] || '') + '" placeholder="' + esc(ph || '') + '"></label>';
    }
    var rows = outItems.map(function (it, i) {
      var o = S.idx.mats.get(it.m);
      var over = it.out.qty > 0 && it.out.qty > (o.homeStock || 0);
      return '<tr data-m="' + esc(it.m) + '"><td class="c muted">' + (i + 1) + '</td>' +
        '<td class="mat-cell"><div class="mat-desc"><a href="#" data-act="detail" data-m="' + esc(it.m) + '" style="color:inherit">' + esc(o.d) + '</a></div><div class="mat-code">' + esc(o.m) + '</div></td>' +
        '<td class="num">' + qtyPill(o.homeStock, true) + '</td>' +
        '<td class="num"><input class="input num sm" type="number" min="0" step="any" data-outqty value="' + (it.out.qty != null ? it.out.qty : '') + '" placeholder="0">' + (over ? '<div class="small" style="color:var(--bad)">melebihi stok</div>' : '') + '</td>' +
        '<td>' + esc(o.u || '') + '</td>' +
        '<td><input class="input sm note-input" data-outnote value="' + esc(it.out.note || '') + '" placeholder="Keterangan tambahan (opsional)"></td>' +
        '<td class="pick-col"><div class="picks mode">' +
        '<button class="icon-btn" data-act="remove" data-m="' + esc(it.m) + '" title="Hapus dari Call Order">' + ICON.trash + '</button></div></td></tr>';
    }).join('') + manual.map(function (x, i) {
      return '<tr data-mid="' + esc(x.id) + '" class="manual-row"><td class="c muted">' + (outItems.length + i + 1) + '</td>' +
        '<td class="mat-cell"><input class="input sm" data-mf="d" value="' + esc(x.d) + '" placeholder="Deskripsi material">' +
        '<div class="toolbar" style="margin-top:4px;gap:6px"><input class="input sm mono" data-mf="m" style="width:150px" value="' + esc(x.m) + '" placeholder="KIMAP"><span class="badge out">Non Stock</span></div></td>' +
        '<td class="num"><span class="qty na" title="Material non-stock (tidak ada di data SAP)">—</span></td>' +
        '<td class="num"><input class="input num sm" type="number" min="0" step="any" data-outqty value="' + (x.qty != null ? x.qty : '') + '" placeholder="0"></td>' +
        '<td><input class="input sm" data-mf="u" style="width:70px" value="' + esc(x.u) + '"></td>' +
        '<td><input class="input sm note-input" data-outnote value="' + esc(x.note || '') + '" placeholder="Keterangan tambahan (opsional)"></td>' +
        '<td class="pick-col"><div class="picks mode"><button class="icon-btn" data-act="remove-manual" data-mid="' + esc(x.id) + '" title="Hapus">' + ICON.trash + '</button></div></td></tr>';
    }).join('');
    return '<div class="card card-pad pass-form">' +
      '<div class="pass-grid">' + inp('from', 'Dari', 'WAREHOUSE FIELD JATIBARANG', true) + inp('to', 'Dikirim ke', 'mis. MEKANIK ROTARY/RAM', true) + inp('ref', 'Referensi', 'mis. no. reservasi 12912328') + inp('date', 'Tanggal', '', true, 'date') +
      inp('vehicle', 'Kendaraan (No. Polisi)', 'mis. BL 8257 UC', true) + inp('driver', 'Driver', 'Nama driver', true) + inp('requester', 'Pemohon', 'Nama pemohon', true) + inp('receiver', 'Penerima', 'Nama penerima', true) + '</div>' +
      '<div class="small muted" style="margin-top:8px"><b>Pengirim</b> otomatis = nama &amp; tanda tangan Owner / Co-Owner yang meng-approve.</div></div>' +
      '<div class="table-wrap" style="margin-top:12px"><table class="grid" id="outTable"><thead><tr><th class="c">No</th><th>Material</th><th class="num th-field">Stok ' + esc(homeName()) + '</th><th class="num">Jumlah</th><th>UOM</th><th>Keterangan</th><th class="pick-col">Mode</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="toolbar" style="margin-top:12px;justify-content:flex-end"><span style="margin-right:auto"></span><button class="btn" data-act="pass-preview">Preview PDF</button><button class="btn primary" data-act="pass-submit">Ajukan Pass Keluar (Approval)</button></div>';
  }
  function outFormHtml() {
    var items = Object.keys(S.cart.items).map(function (k) { return S.cart.items[k]; }).filter(function (it) { return isOut(it) && S.idx && S.idx.mats.has(it.m); });
    return '<div class="co-section" id="outForm" style="margin-bottom:14px"><div class="co-section-head"><span class="badge out">OUT</span><h3>Ajukan Material Keluar</h3><span class="muted small">— Pass Keluar Barang, perlu approval Owner / Co-Owner. Centang <b>OUT</b> di Cari Material atau tambah material Non Stock di bawah.</span></div>' + outSection(items) + '</div>';
  }
  function rerenderOut() { if (currentRoute().name === 'pass') passMod().render(); else renderCO(); }
  function outPayload() {
    var h = passHead(), items = [];
    Object.keys(S.cart.items).map(function (k) { return S.cart.items[k]; }).filter(function (it) { return isOut(it) && S.idx.mats.has(it.m); })
      .sort(function (a, b) { return a.t - b.t; })
      .forEach(function (it) { var o = S.idx.mats.get(it.m); items.push({ m: o.m, d: o.d, u: o.u || '', qty: it.out.qty, note: it.out.note || '' }); });
    manualOut().forEach(function (x) { items.push({ m: x.m || '', d: x.d, u: x.u || '', qty: x.qty, note: x.note || '', manual: true }); });
    var head = { from: (h.from || '').trim(), to: (h.to || '').trim(), ref: (h.ref || '').trim(), date: h.date, vehicle: (h.vehicle || '').trim(), driver: (h.driver || '').trim(), requester: (h.requester || '').trim(), receiver: (h.receiver || '').trim() };
    return { head: head, items: items };
  }
  async function submitPass() {
    var pl = outPayload(), h = pl.head;
    var miss = [['to', 'Dikirim ke'], ['date', 'Tanggal'], ['vehicle', 'Kendaraan'], ['driver', 'Driver'], ['requester', 'Pemohon'], ['receiver', 'Penerima']].filter(function (x) { return !h[x[0]]; }).map(function (x) { return x[1]; });
    if (miss.length) { toast('Lengkapi: ' + miss.join(', '), true); return; }
    if (pl.items.some(function (x) { return !x.d || !x.u; })) { toast('Material non-stock wajib punya deskripsi & UOM', true); return; }
    var noQty = pl.items.filter(function (x) { return !(x.qty > 0); });
    if (noQty.length) { toast('Isi jumlah untuk ' + noQty.length + ' material', true); return; }
    if (!confirm('Ajukan Pass Keluar ' + pl.items.length + ' material ke ' + h.to + ' untuk approval?')) return;
    loading('Mengajukan pass keluar…');
    try {
      await passMod().submit(h, pl.items);
      pl.items.forEach(function (x) { var it = item(x.m); if (it) { it.out = { on: false, qty: null, note: '' }; } });
      S.cart.pass = { from: h.from, date: isoLocal(new Date()) };
      S.cart.manualOut = [];
      saveCart();
      toast('Pass keluar diajukan — menunggu approval Owner / Co-Owner');
      if (currentRoute().name === 'pass') passMod().render(true); else location.hash = '#/pass';
    } catch (e) { toast('Gagal mengajukan: ' + e.message, true); }
    finally { loading(false); }
  }

  function refreshCOTotals() {
    var co = buildCO(), totals = {};
    co.roGroups.forEach(function (g) { g.items.forEach(function (x) { if (x.qty > 0 && x.price != null) totals[x.cur] = (totals[x.cur] || 0) + x.qty * x.price; }); });
    var kb = $('#kpiBauSrc');
    if (kb) kb.textContent = co.bauGroups.length + ' sumber field/plant';
    var k = $('#kpiTotal');
    if (k) k.textContent = Object.keys(totals).map(function (c) { return fmtBig(totals[c], c); }).join(' + ') || 'Rp 0';
  }

  // ================= Halaman: Riwayat Order =================
  var ORDER_STATUS = ['Dikirim ke MIM', 'Diproses MIM', 'Selesai', 'Dibatalkan'];
  function allOrders() {
    var local = (Store.load('localOrders', []) || []).map(function (o) { return Object.assign({ local: true }, o); });
    return (S.orders || []).concat(local).sort(function (a, b) { return b.createdAt < a.createdAt ? -1 : 1; });
  }
  function orderTotals(rec) {
    var t = {};
    rec.roGroups.forEach(function (g) { g.items.forEach(function (x) { if (x.qty > 0 && x.price != null) t[x.cur || 'IDR'] = (t[x.cur || 'IDR'] || 0) + x.qty * x.price; }); });
    return t;
  }
  function orderCounts(rec) {
    var ro = 0, bau = {};
    rec.roGroups.forEach(function (g) { ro += g.items.length; });
    rec.bauGroups.forEach(function (g) { g.items.forEach(function (x) { bau[x.m] = 1; }); });
    return { ro: ro, bau: Object.keys(bau).length };
  }
  function recToCo(rec) {
    return { title: rec.title, meta: { month: rec.month, year: rec.year }, homeName: rec.homeName, homeDate: rec.homeDate, histYear: rec.histYear, roGroups: rec.roGroups, bauGroups: rec.bauGroups };
  }
  async function recordOrder(co, extra) {
    var rec = {
      id: 'CO-' + Date.now().toString(36).toUpperCase(), createdAt: new Date().toISOString(), by: S.user.name,
      title: co.title, month: co.meta.month, year: co.meta.year, homeName: co.homeName, homeDate: co.homeDate, histYear: co.histYear,
      status: ORDER_STATUS[0],
      roGroups: co.roGroups.map(function (g) {
        return { po: g.po, letter: g.letter, title: g.title, items: g.items.map(function (x) {
          return { m: x.m, d: x.d, u: x.u, stock: x.stock, actual: x.actual, hist: x.hist, qty: x.qty, price: x.price, cur: x.cur, oa: x.oa, oaMat: x.oaMat, note: x.note };
        }) };
      }),
      bauGroups: co.bauGroups.map(function (g) {
        return { key: g.key, letter: g.letter, title: g.title, label: g.label, items: g.items.map(function (x) { return Object.assign({}, x); }) };
      })
    };
    if (extra && extra.kk) rec.kk = extra.kk;
    if (isOwner()) await saveOrders([rec].concat(S.orders || []), 'riwayat order ' + rec.id);
    else { var lo = Store.load('localOrders', []) || []; lo.unshift(rec); Store.save('localOrders', lo); }
    return rec;
  }
  async function saveOrders(orders, msg) {
    S.orders = orders;
    var payload = await Vault.encrypt(S.key, orders);
    await queuePending({ files: { 'data/orders.js': Vault.listFile('MW_ORDERS', payload, 'Riwayat Call Order') }, deletes: [] }, [msg], null, null, { orders: orders });
    if (await canPublish()) await publish();
  }
  function renderOrders() {
    var list = allOrders(), q = (S.ordQ || '').trim().toUpperCase(), stF = S.ordStatus || '';
    var shown = list.filter(function (r) {
      if (stF && r.status !== stF) return false;
      if (!q) return true;
      var hay = [r.id, r.title, r.by, BULAN[r.month], r.year].join(' ');
      r.roGroups.forEach(function (g) { g.items.forEach(function (x) { hay += ' ' + x.m + ' ' + x.d + ' ' + x.oa; }); });
      r.bauGroups.forEach(function (g) { g.items.forEach(function (x) { hay += ' ' + x.m + ' ' + x.d; }); });
      return hay.toUpperCase().indexOf(q) >= 0;
    });
    var yr = new Date().getFullYear(), sumYear = 0, nMonth = 0, now = new Date();
    list.forEach(function (r) {
      var d = new Date(r.createdAt);
      if (r.status === 'Dibatalkan') return; // order batal tidak dihitung di KPI
      if (d.getFullYear() === yr) sumYear += orderTotals(r).IDR || 0;
      if (d.getFullYear() === yr && d.getMonth() === now.getMonth()) nMonth++;
    });
    var cards = shown.map(function (r) {
      var c = orderCounts(r), t = orderTotals(r), open = S.ordOpen === r.id;
      var statusCtl = isOwner() && !r.local
        ? '<select class="select sm" data-ordstatus="' + esc(r.id) + '">' + ORDER_STATUS.map(function (s) { return '<option' + (s === r.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>'
        : '<span class="badge ' + (r.status === 'Selesai' ? 'ok' : r.status === 'Dibatalkan' ? 'bad' : 'ro') + '">' + esc(r.status) + '</span>';
      var detail = '';
      if (open) {
        var rows = [];
        r.roGroups.forEach(function (g) {
          rows.push('<tr class="group"><td colspan="7">' + esc(g.letter + '. ' + g.title) + '</td></tr>');
          g.items.forEach(function (x) {
            rows.push('<tr><td><span class="badge ro">RO</span></td><td class="mono small">' + esc(x.m) + '</td><td>' + esc(x.d) + '</td><td class="num">' + fmtQ(x.qty) + ' ' + esc(x.u || '') + '</td><td class="num">' + fmtMoney(x.price, x.cur) + '</td><td class="num">' + (x.qty > 0 && x.price != null ? fmtMoney(x.qty * x.price, x.cur) : '—') + '</td><td class="mono small">' + esc(x.oa) + '</td></tr>');
          });
        });
        r.bauGroups.forEach(function (g) {
          rows.push('<tr class="group"><td colspan="7">' + esc(g.letter + '. ' + g.title) + '</td></tr>');
          g.items.forEach(function (x) {
            rows.push('<tr><td><span class="badge bau">BAU</span></td><td class="mono small">' + esc(x.m) + '</td><td>' + esc(x.d) + '</td><td class="num">' + fmtQ(x.qty) + ' ' + esc(x.u || '') + '</td><td class="num">' + fmtMoney(x.price) + '</td><td class="num">' + (x.price != null ? fmtMoney(x.qty * x.price) : '—') + '</td><td class="small">' + esc(g.label + ' ' + x.plants) + '</td></tr>');
          });
        });
        detail = '<div class="table-wrap" style="margin-top:12px"><table class="grid"><thead><tr><th>Jenis</th><th>Material</th><th>Deskripsi</th><th class="num">Qty</th><th class="num">Harga</th><th class="num">Total</th><th>OA / Sumber</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' +
          (r.roGroups.length ? '<h4 class="section-title" style="margin-top:16px">Kertas Kerja' + (r.kk ? '' : ' <span class="badge warn" title="Order dibuat sebelum fitur kertas kerja — dibuat ulang dari data saat ini">dibuat ulang</span>') + '</h4><div class="kk-hist" data-kkview="' + esc(r.id) + '"></div>' : '');
      }
      return '<div class="card card-pad order-card">' +
        '<div class="toolbar"><span class="mono" style="font-weight:700;color:var(--brand)">' + esc(r.id) + '</span>' + statusCtl +
        (r.local ? '<span class="badge warn" title="Dibuat oleh Viewer — hanya tersimpan di perangkat ini">Lokal</span>' : '') +
        '<span class="spacer"></span><span class="muted small">' + fmtDateTime(r.createdAt) + ' · ' + esc(r.by) + '</span></div>' +
        '<div style="font-weight:700;font-size:15px;margin:8px 0 6px">' + esc(r.title) + '</div>' +
        '<div class="meta muted small" style="display:flex;gap:16px;flex-wrap:wrap"><span>Periode <b>' + BULAN[r.month] + ' ' + r.year + '</b></span><span>Data SAP <b>' + fmtDate(r.homeDate) + '</b></span>' +
        '<span><b>' + c.ro + '</b> item RO</span><span><b>' + c.bau + '</b> item BAU</span><span>Nilai RO <b>' + (Object.keys(t).map(function (k) { return fmtMoney(t[k], k); }).join(' + ') || 'Rp 0') + '</b></span></div>' +
        '<div class="toolbar" style="margin-top:10px"><button class="btn sm" data-act="ord-toggle" data-id="' + esc(r.id) + '">' + (open ? 'Tutup detail' : 'Lihat detail') + '</button>' +
        (r.roGroups.length ? '<button class="btn sm primary" data-act="ord-kk" data-fmt="word" data-id="' + esc(r.id) + '">⬇ Word KK</button><button class="btn sm primary" data-act="ord-kk" data-fmt="pdf" data-id="' + esc(r.id) + '">⬇ PDF KK</button>' : '') +
        (r.bauGroups.length ? '<button class="btn sm success" data-act="ord-excel" data-id="' + esc(r.id) + '">' + ICON.excel + ' Excel BAU</button>' : '') +
        '<button class="btn sm" data-act="ord-copy" data-id="' + esc(r.id) + '">Salin ke Call Order</button>' +
        ((isOwner() && !r.local) || r.local ? '<button class="btn sm danger" data-act="ord-del" data-id="' + esc(r.id) + '">' + ICON.trash + '</button>' : '') + '</div>' +
        detail + '</div>';
    }).join('');
    view.innerHTML = pendingBanner() +
      '<div class="kpis" style="margin-bottom:14px"><div class="kpi"><div class="k">Total order</div><div class="v">' + list.filter(function (r) { return r.status !== 'Dibatalkan'; }).length + '</div><div class="s">tidak termasuk Dibatalkan</div></div>' +
      '<div class="kpi"><div class="k">Order bulan ini</div><div class="v">' + nMonth + '</div></div>' +
      '<div class="kpi"><div class="k">Nilai RO ' + yr + '</div><div class="v">' + fmtBig(sumYear) + '</div></div></div>' +
      '<div class="card card-pad toolbar" style="margin-bottom:14px"><input class="input" id="ordQ" style="flex:1;min-width:220px" placeholder="Cari nomor order, KIMAP, material, OA…" value="' + esc(S.ordQ || '') + '">' +
      '<select class="select" id="ordStatus"><option value="">Semua status</option>' + ORDER_STATUS.map(function (s) { return '<option' + (s === stF ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      (cards || '<div class="card empty"><div class="ico">' + ICON.list + '</div><h3>Belum ada riwayat</h3><p>Setiap kali Anda download <b>Word / PDF Kertas Kerja</b> sebuah kontrak atau <b>Excel BAU</b> di halaman Call Order (= disetujui), order otomatis tercatat di sini lengkap dengan tanggal &amp; dokumennya.</p><a class="btn primary" href="#/call-order">Buka Call Order</a></div>');
    view.querySelectorAll('[data-kkview]').forEach(function (el) {
      var rr = list.filter(function (x) { return x.id === el.getAttribute('data-kkview'); })[0];
      try { window.KertasRO.viewer(el, kkOfRec(rr).gs); } catch (e) { el.innerHTML = '<div class="muted small">Kertas kerja gagal ditampilkan: ' + esc(e.message) + '</div>'; }
    });
  }
  function materialHistory(m) {
    var out = [];
    allOrders().forEach(function (r) {
      r.roGroups.forEach(function (g) { g.items.forEach(function (x) { if (x.m === m) out.push({ r: r, kind: 'RO', qty: x.qty, info: 'OA ' + x.oa }); }); });
      r.bauGroups.forEach(function (g) { g.items.forEach(function (x) { if (x.m === m) out.push({ r: r, kind: 'BAU', qty: x.qty, info: g.label }); }); });
    });
    return out;
  }
  function copyOrderToCart(rec) {
    var n = 0;
    rec.roGroups.forEach(function (g) {
      g.items.forEach(function (x) {
        var o = S.idx.mats.get(x.m); if (!o) return;
        var l = o.oa.filter(function (y) { return y.po === x.oa; })[0];
        var it = item(x.m, true);
        it.ro.on = true; it.ro.oa = l ? l.key : (defaultOA(o) ? defaultOA(o).key : null); it.ro.qty = x.qty; it.ro.note = x.note || ''; n++;
      });
    });
    rec.bauGroups.forEach(function (g) {
      g.items.forEach(function (x) {
        if (!S.idx.mats.get(x.m)) return;
        var it = item(x.m, true);
        it.bau.on = true; it.bau.alloc[g.key] = x.qty; n++;
      });
    });
    saveCart();
    return n;
  }

  // ================= Halaman: TKO & Referensi =================
  var DOC_CATS = ['TKO', 'TKI', 'TKPA', 'Pedoman', 'SOP', 'Memo', 'Form', 'Lainnya'];
  function fmtSize(b) { return b > 1048576 ? nf2.format(b / 1048576) + ' MB' : nf0.format(b / 1024) + ' KB'; }
  function renderDocs() {
    var q = (S.docQ || '').trim().toUpperCase(), cat = S.docCat || '';
    var docs = (S.docs || []).filter(function (d) {
      if (cat && d.cat !== cat) return false;
      return !q || [d.title, d.no, d.cat, d.desc, d.fileName, (d.points || []).join(' ')].join(' ').toUpperCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    var counts = {};
    (S.docs || []).forEach(function (d) { counts[d.cat] = (counts[d.cat] || 0) + 1; });
    var form = !isOwner() ? '' :
      '<details class="card card-pad" style="margin-bottom:14px"' + ((S.docs || []).length ? '' : ' open') + '><summary style="cursor:pointer;font-weight:700">+ Tambah dokumen (PDF)</summary>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:14px">' +
      '<label><div class="small muted" style="font-weight:700;margin-bottom:4px">File PDF</div><input type="file" id="docFile" accept="application/pdf,.pdf" class="input" style="width:100%"></label>' +
      '<label><div class="small muted" style="font-weight:700;margin-bottom:4px">Judul</div><input class="input" id="docTitle" style="width:100%" placeholder="mis. TKO Penerimaan Material"></label>' +
      '<label><div class="small muted" style="font-weight:700;margin-bottom:4px">Nomor dokumen</div><input class="input" id="docNo" style="width:100%" placeholder="mis. B-001/PEP…"></label>' +
      '<label><div class="small muted" style="font-weight:700;margin-bottom:4px">Kategori</div><select class="select" id="docCat" style="width:100%">' + DOC_CATS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></label>' +
      '<label><div class="small muted" style="font-weight:700;margin-bottom:4px">Tanggal berlaku</div><input class="input" type="date" id="docDate" style="width:100%"></label>' +
      '<label><div class="small muted" style="font-weight:700;margin-bottom:4px">Keterangan</div><input class="input" id="docDesc" style="width:100%" placeholder="Ringkasan isi / lingkup"></label></div>' +
      '<div class="toolbar" style="margin-top:12px"><button class="btn primary" data-act="doc-upload">' + ICON.upload + ' Upload dokumen</button><span class="small muted">Dokumen disimpan terenkripsi — hanya bisa dibuka setelah login.</span></div>' +
      '<div class="toolbar" style="margin-top:14px;padding-top:12px;border-top:1px dashed rgba(127,127,127,.35)"><b class="small">Import paket TKO (.json)</b><input type="file" id="docPkg" accept=".json,application/json" class="input sm"><button class="btn sm" data-act="doc-import">' + ICON.upload + ' Import paket</button><span class="small muted">Memasukkan banyak dokumen sekaligus beserta nomor, kategori, tanggal &amp; poin penting. Dokumen dengan nomor yang sudah ada dilewati.</span></div></details>';
    var cards = docs.map(function (d) {
      return '<div class="card doc-card"><div class="doc-ico">PDF</div><div style="min-width:0;flex:1">' +
        '<div class="toolbar" style="gap:6px"><span class="badge ro">' + esc(d.cat) + '</span>' + (d.no ? '<span class="mono small muted">' + esc(d.no) + '</span>' : '') + '</div>' +
        '<div class="doc-title">' + esc(d.title) + '</div>' +
        (d.desc ? '<div class="small muted" style="margin-bottom:4px">' + esc(d.desc) + '</div>' : '') +
        (d.points && d.points.length ? '<details class="doc-points"><summary>Poin penting (' + d.points.length + ')</summary><ul>' + d.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' : '') +
        '<div class="small muted">' + (d.date ? 'Berlaku ' + fmtDate(d.date) + ' · ' : '') + fmtSize(d.size) + ' · upload ' + fmtDateTime(d.uploadedAt) + '</div>' +
        '<div class="toolbar" style="margin-top:10px"><button class="btn sm primary" data-act="doc-view" data-id="' + esc(d.id) + '">Preview</button>' +
        '<button class="btn sm" data-act="doc-dl" data-id="' + esc(d.id) + '">Download</button>' +
        (isOwner() ? '<button class="btn sm danger" data-act="doc-del" data-id="' + esc(d.id) + '">' + ICON.trash + '</button>' : '') + '</div></div></div>';
    }).join('');
    view.innerHTML = pendingBanner() + form +
      '<div class="card card-pad toolbar" style="margin-bottom:14px"><input class="input" id="docQ" style="flex:1;min-width:220px" placeholder="Cari judul, nomor, isi…" value="' + esc(S.docQ || '') + '">' +
      '<div class="chips"><span class="chip-toggle' + (!cat ? ' on' : '') + '" data-doccat="">Semua (' + (S.docs || []).length + ')</span>' +
      DOC_CATS.filter(function (c) { return counts[c]; }).map(function (c) { return '<span class="chip-toggle' + (cat === c ? ' on' : '') + '" data-doccat="' + c + '">' + c + ' (' + counts[c] + ')</span>'; }).join('') + '</div></div>' +
      (cards ? '<div class="doc-grid">' + cards + '</div>' : '<div class="card empty"><div class="ico">' + ICON.doc + '</div><h3>' + ((S.docs || []).length ? 'Tidak ada dokumen yang cocok' : 'Belum ada dokumen') + '</h3><p>' + (isOwner() ? 'Upload TKO, TKI, Pedoman, atau SOP Warehouse lewat form di atas.' : 'Owner belum meng-upload dokumen referensi.') + '</p></div>');
  }
  async function docBlob(id) {
    S.docCache = S.docCache || {};
    if (S.docCache[id]) return S.docCache[id];
    var path = Vault.docPath(id);
    var payload = localPayload(path);
    if (!payload) {
      await loadScript(path + '?v=' + encodeURIComponent(id));
      payload = window.MW_FILE && window.MW_FILE[id];
      if (window.MW_FILE) delete window.MW_FILE[id];
    }
    if (!payload) throw new Error('File dokumen tidak ditemukan (mungkin belum terpublikasi)');
    var bytes = await Vault.decryptBytes(S.key, payload);
    var url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    S.docCache[id] = url;
    return url;
  }
  async function saveDocs(docs, changes, msg) {
    S.docs = docs;
    var idxPayload = await Vault.encrypt(S.key, docs);
    changes.files['data/docs.js'] = Vault.listFile('MW_DOCS', idxPayload, 'Daftar dokumen TKO & referensi');
    await queuePending(changes, [msg], null, null, { docs: docs });
    if (await canPublish()) await publish();
    else render();
  }
  async function uploadDoc() {
    var f = $('#docFile').files[0];
    if (!f) { toast('Pilih file PDF dulu', true); return; }
    if (!/pdf$/i.test(f.name) && f.type !== 'application/pdf') { toast('File harus PDF', true); return; }
    if (f.size > 40 * 1048576) { toast('Ukuran maksimal 40 MB', true); return; }
    var title = $('#docTitle').value.trim() || f.name.replace(/\.pdf$/i, '');
    loading('Mengenkripsi & menyimpan dokumen…');
    try {
      var id = 'doc-' + Date.now().toString(36);
      var payload = await Vault.encryptBytes(S.key, new Uint8Array(await f.arrayBuffer()));
      var meta = { id: id, title: title, no: $('#docNo').value.trim(), cat: $('#docCat').value, date: $('#docDate').value || null,
        desc: $('#docDesc').value.trim(), fileName: f.name, size: f.size, uploadedAt: new Date().toISOString(), by: S.user.name };
      S.docCache = S.docCache || {};
      S.docCache[id] = URL.createObjectURL(new Blob([f], { type: 'application/pdf' }));
      var changes = { files: {}, deletes: [], payloads: {} };
      changes.files[Vault.docPath(id)] = Vault.docFile(id, payload);
      changes.payloads[Vault.docPath(id)] = payload;
      await saveDocs([meta].concat(S.docs || []), changes, 'dokumen ' + title);
      toast('Dokumen ditambahkan: ' + title);
    } catch (e) {
      toast('Gagal upload dokumen: ' + e.message, true);
    } finally { loading(false); render(); }
  }
  // Import paket dokumen (format mw-docs-v1: { docs: [{ title, no, cat, date, desc, points, fileName, pdf: base64 }] })
  async function importDocs() {
    var f = $('#docPkg') && $('#docPkg').files[0];
    if (!f) { toast('Pilih file paket (.json) dulu', true); return; }
    loading('Membaca paket dokumen…');
    try {
      var pkg = JSON.parse(await f.text());
      if (!pkg || pkg.format !== 'mw-docs-v1' || !Array.isArray(pkg.docs)) throw new Error('Format paket tidak dikenal');
      var have = {}; (S.docs || []).forEach(function (d) { if (d.no) have[String(d.no).trim()] = 1; });
      var changes = { files: {}, deletes: [], payloads: {} }, metas = [], skipped = 0, t0 = Date.now();
      S.docCache = S.docCache || {};
      for (var i = 0; i < pkg.docs.length; i++) {
        var d = pkg.docs[i];
        if (d.no && have[String(d.no).trim()]) { skipped++; continue; }
        var bin = atob(d.pdf || ''), u8 = new Uint8Array(bin.length);
        for (var j = 0; j < bin.length; j++) u8[j] = bin.charCodeAt(j);
        if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== '%PDF') throw new Error('File "' + (d.title || d.fileName) + '" bukan PDF');
        loading('Mengenkripsi ' + (i + 1) + '/' + pkg.docs.length + ': ' + (d.title || d.fileName));
        var id = 'doc-' + (t0 + i).toString(36);
        var payload = await Vault.encryptBytes(S.key, u8);
        changes.files[Vault.docPath(id)] = Vault.docFile(id, payload);
        changes.payloads[Vault.docPath(id)] = payload;
        S.docCache[id] = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' }));
        metas.push({ id: id, title: d.title || (d.fileName || 'Dokumen').replace(/\.pdf$/i, ''), no: d.no || '', cat: d.cat || DOC_CATS[0], date: d.date || null,
          desc: d.desc || '', points: Array.isArray(d.points) ? d.points : undefined, fileName: d.fileName || (id + '.pdf'), size: u8.length,
          uploadedAt: new Date().toISOString(), by: S.user.name });
      }
      if (!metas.length) { toast('Tidak ada dokumen baru' + (skipped ? ' (' + skipped + ' sudah ada)' : ''), true); return; }
      await saveDocs(metas.concat(S.docs || []), changes, 'impor ' + metas.length + ' dokumen TKO & referensi');
      toast(metas.length + ' dokumen diimpor' + (skipped ? ', ' + skipped + ' dilewati (sudah ada)' : ''));
    } catch (e) {
      toast('Gagal import: ' + e.message, true);
    } finally { loading(false); render(); }
  }
  function openViewer(d, url) {
    var v = $('#viewer');
    v.innerHTML = '<div class="viewer-bar"><div style="min-width:0"><b>' + esc(d.title) + '</b><div class="small" style="opacity:.75">' + esc([d.cat, d.no].filter(Boolean).join(' · ')) + '</div></div><span class="spacer"></span>' +
      '<a class="btn sm" href="' + url + '" download="' + esc(d.fileName || (d.title + '.pdf')) + '">Download</a>' +
      '<a class="btn sm" href="' + url + '" target="_blank" rel="noopener">Buka di tab baru</a>' +
      '<button class="btn sm" data-act="viewer-close">' + ICON.close + ' Tutup</button></div>' +
      '<div class="pdf-pages" id="pdfPages"><div class="pdf-msg">Memuat dokumen…</div></div>';
    v.classList.remove('hidden');
    renderPdf($('#pdfPages'), url).catch(function (e) {
      console.error(e);
      var box = $('#pdfPages');
      if (box) box.innerHTML = '<iframe src="' + url + '" title="' + esc(d.title) + '"></iframe>';
    });
  }
  // Render PDF dengan PDF.js agar preview jalan di semua browser (termasuk HP)
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve();
    return loadScript('vendor/pdf.min.js').then(function () {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    });
  }
  async function renderPdf(box, url) {
    await loadPdfJs();
    var pdf = await window.pdfjsLib.getDocument({ url: url }).promise;
    if (!box.isConnected) return;
    box.innerHTML = '';
    var width = Math.min(box.clientWidth - 24, 1000), dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (var i = 1; i <= pdf.numPages; i++) {
      if (!box.isConnected) return;
      var page = await pdf.getPage(i);
      var vp = page.getViewport({ scale: 1 });
      var scale = width / vp.width;
      var view2 = page.getViewport({ scale: scale * dpr });
      var c = document.createElement('canvas');
      c.width = view2.width; c.height = view2.height;
      c.style.width = width + 'px'; c.style.height = (vp.height * scale) + 'px';
      box.appendChild(c);
      await page.render({ canvasContext: c.getContext('2d'), viewport: view2 }).promise;
    }
    var end = document.createElement('div');
    end.className = 'pdf-msg';
    end.textContent = pdf.numPages + ' halaman';
    box.appendChild(end);
  }

  // ================= Halaman: Data =================
  var TYPE_LABEL = { stock: 'Stok — MB52 / ZMB52', oa: 'Kontrak — ME2M', mb51: 'Pemakaian — MB51', mb25: 'Reservasi — MB25', rkm: 'RKM — Rencana Kebutuhan Material', z7: 'Monitoring Kontrak — Zona 7', zen: 'Monitoring Kontrak — ZEN Tools', pass: 'Laporan Pass Material (O/S transaksi)' };
  var TYPE_SHORT = { stock: 'stok', oa: 'kontrak ME2M', mb51: 'pemakaian MB51', mb25: 'reservasi MB25', rkm: 'RKM', z7: 'kontrak Zona 7', zen: 'kontrak ZEN Tools', pass: 'Pass Material' };
  // Owner Utama & Co-Owner boleh mengubah data; hanya Owner Utama yang mengatur token & pengguna
  function isOwner() { return !!(S.user && Vault.isEditor(S.user.role)); }
  function isMainOwner() { return !!(S.user && S.user.role === 'owner'); }
  var ROLE_LABEL = { owner: 'Owner Utama', coowner: 'Co-Owner', viewer: 'Warehouse', receiving: 'Receiving', angkutan: 'Angkutan', admin_angkutan: 'Angkutan', lihat: 'Viewer', custom: 'Custom' };
  // Peran Custom: Owner Utama mencentang akses yang diberikan (dasar = Viewer, lihat semua menu)
  var PERMS = [['co', 'Call Order, Riwayat Order &amp; ajukan Pass Keluar'], ['rcv', 'Receiving (register, BASTB/LHPB — edit &amp; hapus)'],
    ['up_stock', 'Upload ZMB52 / MB52 (stok)'], ['up_oa', 'Upload ME2M (kontrak) + List Kontrak Zona 7 / ZEN Tools'], ['up_mb51', 'Upload ZMB51 / MB51 (pemakaian)'],
    ['up_lain', 'Upload lainnya (MB25, Pass Material, RKM, MC.9, Produksi BOE, KK WPNB)'], ['spud', 'Edit jadwal spud / target pekerjaan ABI (Monitoring RKM)']];
  var UP_PERM = { stock: 'up_stock', oa: 'up_oa', z7: 'up_oa', zen: 'up_oa', mb51: 'up_mb51', mb25: 'up_lain', pass: 'up_lain', rkm: 'up_lain', tor: 'up_lain', wpnb: 'up_lain' };
  function hasP(k) { return !!(S.user && S.user.role === 'custom' && (S.user.perms || []).indexOf(k) >= 0); }
  function canUp(type) { return isOwner() || hasP(UP_PERM[type] || 'up_lain'); }
  function canUploadAny() { return isOwner() || ['up_stock', 'up_oa', 'up_mb51', 'up_lain'].some(hasP); }
  function permsHtml(attr, cur, dis) {
    return '<div class="perm-grid"><label class="perm-on"><input type="checkbox" checked disabled> Lihat semua menu (Viewer)</label>' + PERMS.map(function (p) {
      return '<label><input type="checkbox" ' + attr + '="' + p[0] + '"' + ((cur || []).indexOf(p[0]) >= 0 ? ' checked' : '') + (dis ? ' disabled' : '') + '> ' + p[1] + '</label>';
    }).join('') + '</div>';
  }
  function readPerms(root, attr) { return Array.prototype.map.call(root.querySelectorAll('[' + attr + ']:checked'), function (c) { return c.getAttribute(attr); }); }
  function roleText(u) { return u.role === 'custom' ? 'Custom: ' + (['Viewer'].concat(PERMS.filter(function (p) { return (u.perms || []).indexOf(p[0]) >= 0; }).map(function (p) { return { co: 'Call Order', rcv: 'Receiving', up_stock: 'ZMB52', up_oa: 'ME2M', up_mb51: 'ZMB51', up_lain: 'upload lain', spud: 'Jadwal spud' }[p[0]]; }))).join(' · ') : roleLabel(u.role); }
  function roleLabel(r) { return ROLE_LABEL[r] || 'Warehouse'; }
  function roleBadge(r, u) { return '<span class="badge ' + ({ owner: 'ok', coowner: 'ro', receiving: 'warn', admin_angkutan: 'bau', angkutan: 'bau', lihat: 'syn', custom: 'syn' }[r] || '') + '">' + (u ? roleText(u) : roleLabel(r)) + '</span>'; }
  // Akses menu: Warehouse = material & order; Angkutan = angkutan berat; Owner/Co-Owner = semua
  function role() { return S.user ? S.user.role : ''; }
  function canWarehouse() { return ['owner', 'coowner', 'viewer', 'receiving', 'lihat', 'custom'].indexOf(role()) >= 0 || !ROLE_LABEL[role()]; }
  // Receiving: boleh edit & hapus data Register / Penerimaan Barang (Warehouse hanya mengisi & mengajukan)
  function canReceiving() { return isOwner() || role() === 'receiving' || hasP('rcv'); }
  function canFleet() { return ['owner', 'coowner', 'angkutan', 'admin_angkutan'].indexOf(role()) >= 0; }
  function canAdminFleet() { return canFleet(); } // satu peran Angkutan: isi, edit & master armada
  var FLEET_ROUTES = { 'angber-jadwal': 1, 'angber-kontrak': 1 }; // Reservasi & Riwayat Armada sudah dihapus dari menu
  // Akun Warehouse juga boleh membuat Reservasi Armada (tanpa Riwayat/edit)
  // Viewer: hanya melihat — semua menu & riwayat terbuka, tapi tidak bisa membuat Pass Keluar, Penerimaan,
  // Pengembalian, Reservasi Armada, upload SAP, dan tidak bisa membuka Pengaturan (akun tanpa kunci simpan)
  function isLihat() { return role() === 'lihat' || (role() === 'custom' && !hasP('co') && !hasP('rcv')); }
  var LIHAT_BLOCK = { pengaturan: 1, terima: 1, 'terima-gr': 1, kembali: 1, angber: 1, 'call-order': 1 };
  function routeAllowed(name) {
    if (isLihat()) return !LIHAT_BLOCK[name];
    if (name === 'pengaturan') return true;
    return FLEET_ROUTES[name] ? (canFleet() || canWarehouse()) : canWarehouse();
  }
  // ---------- History hapus: setiap data yang dihapus dicatat (siapa, kapan, apa) di data/audit.js (terenkripsi) ----------
  var AUDIT_MAX = 1500;
  function logDelete(modul, label, data) {
    var e = { at: new Date().toISOString(), by: S.user ? S.user.name : '', role: S.user ? S.user.role : '', modul: modul, label: label, data: data || null };
    return passMod().atomic('data/audit.js', 'MW_AUDIT', 'History hapus data', function (cur) {
      cur = cur || { list: [] };
      cur.list.unshift(e);
      if (cur.list.length > AUDIT_MAX) cur.list.length = AUDIT_MAX;
      return cur;
    }, 'History hapus: ' + modul + ' (' + e.by + ')').catch(function (err) { console.warn('history hapus gagal dicatat', err); });
  }
  async function openAudit() {
    var d = $('#drawer');
    d.innerHTML = '<div class="drawer-head"><div style="flex:1"><div class="mono muted">Pengaturan</div><h2>History hapus data</h2></div><button class="icon-btn" data-act="close-drawer">✕</button></div><div class="drawer-body"><div class="muted">Memuat…</div></div>';
    d.classList.add('open', 'wide'); d.setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('open');
    var A;
    try { A = (await passMod().readJSON('data/audit.js')) || { list: [] }; } catch (e) { d.querySelector('.drawer-body').innerHTML = '<b>Gagal memuat</b> ' + esc(e.message); return; }
    S.audit = A.list;
    drawAudit('', '');
  }
  function drawAudit(mod, q) {
    var list = S.audit || [], mods = {};
    list.forEach(function (x) { mods[x.modul] = 1; });
    var ql = q.trim().toLowerCase();
    var rows = list.filter(function (x) { return (!mod || x.modul === mod) && (!ql || [x.by, x.modul, x.label].join(' ').toLowerCase().indexOf(ql) >= 0); });
    var body = $('#drawer .drawer-body');
    if (!body) return;
    body.innerHTML = '<div class="toolbar"><select class="select sm" id="audMod"><option value="">Semua modul</option>' + Object.keys(mods).sort().map(function (m) { return '<option' + (m === mod ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select>' +
      '<input class="input sm" id="audQ" style="flex:1" placeholder="Cari pengguna / data…" value="' + esc(q) + '"><span class="small muted">' + rows.length + ' catatan</span></div>' +
      (rows.length ? '<div class="table-wrap"><table class="grid audit-table"><thead><tr><th>Waktu</th><th>Dihapus oleh</th><th>Modul</th><th>Data yang dihapus</th></tr></thead><tbody>' +
        rows.slice(0, 400).map(function (x) {
          return '<tr><td class="nowrap">' + esc(fmtDateTime(x.at)) + '</td><td><b>' + esc(x.by) + '</b><div class="small">' + roleBadge(x.role) + '</div></td><td>' + esc(x.modul) + '</td><td>' + esc(x.label) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="muted">Belum ada data yang dihapus.</div>') +
      '<div class="small muted">Dicatat otomatis setiap ada data yang dihapus (Register, Penerimaan Material, Pengembalian Material &amp; Penitipan DC, Pass Keluar, Reservasi Armada, Riwayat Order, Dokumen TKO, Foto login, Pengguna). Menyimpan ' + AUDIT_MAX + ' catatan terakhir.</div>';
  }
  var Ana = null;
  function anaMod() {
    if (!Ana) Ana = window.AnalisaModule({
      S: S, esc: esc, toast: toast, loading: loading, loadDet: loadDet, loadExcelJS: Exporter.loadExcelJS,
      plantLabel: function (pl) { var f = S.idx && S.idx.fieldOfPlant(pl); return f ? fieldLabel(f) : ''; }
    });
    return Ana;
  }
  var Rop = null;
  function ropMod() {
    if (!Rop) Rop = window.RopModule({
      S: S, esc: esc, toast: toast,
      inCart: function (m) { var it = S.cart.items[m]; return !!(it && it.ro && it.ro.on); },
      addOrder: function (m, qty) {
        if (!S.idx || !S.idx.mats.has(m)) { toast('Material ' + m + ' belum ada di data SAP website', true); return; }
        setRO(m, true); var it = item(m, true); it.ro.qty = qty; saveCart();
        toast('Masuk Call Order (RO): ' + m + ' · qty ' + qty);
      },
      bauSources: function (m) {
        var o = S.idx && S.idx.mats.get(m);
        if (!o) return [];
        return bauSources(o).filter(function (s) { return s.stock > 0; }).map(function (s) {
          return { key: s.key, label: s.plants.join('/') + ' ' + s.label, stock: s.stock, plants: s.plants };
        });
      },
      addBAU: function (m, key, qty, label) {
        var o = S.idx && S.idx.mats.get(m);
        if (!o) { toast('Material ' + m + ' belum ada di data SAP website', true); return; }
        var it = item(o.m, true); it.bau.on = true; it.bau.alloc[key] = qty; saveCart();
        toast('Masuk Call Order (BAU): ' + o.m + ' · ' + qty + ' dari ' + label);
      },
      inBAU: function (m) { var it = S.cart.items[m]; return it && it.bau && it.bau.on ? it.bau.alloc : null; },
      // basis movement type (291/949/351 + pembatalan) dari detail transaksi ZMB51
      det: function () { return S.det && S.det.data; },
      loadDet: loadDet,
      rerender: function () { refreshRopNav(); var n = currentRoute().name; if (n === 'rop' || n === 'rop-cek' || n === 'rkm') render(); },
      refreshNav: function () { refreshRopNav(); },
      canSetBasis: function () { return isOwner() && !isLihat(); },
      canAdjust: function () { return isOwner() && !isLihat(); },
      abiPop: function (m) { try { return S.ds && S.ds.rkm ? rkmMod().abiPop(m) : null; } catch (e) { console.warn('abiPop', e); return null; } },
      canOs: function () { return !isLihat() && (isOwner() || hasP('co')); },
      // O/S material manual per KIMAP (terenkripsi: data/os-manual.js) — fn(list lama) → list baru
      saveOs: function (m, fn, msg) {
        var who = S.user.name;
        loading('Menyimpan O/S material ' + m + '…');
        return passMod().atomic('data/os-manual.js', 'MW_OSM', 'O/S material manual per KIMAP (koreksi stok tersedia)', function (cur) {
          cur = cur && cur.m ? cur : { m: {} };
          var L = fn((cur.m[m] || []).slice(), who);
          if (L && L.length) cur.m[m] = L; else delete cur.m[m];
          return cur;
        }, 'O/S material ' + m + ': ' + msg + ' (' + who + ')')
          .then(function (cur) { S.osMan = cur; S.osVer = (S.osVer || 0) + 1; try { Store.save('osMan', cur); } catch (e) {} tgCheck(true); toast('O/S material ' + m + ' disimpan untuk semua pengguna'); return cur; })
          .finally(function () { loading(false); });
      },
      saveAdj: function (m, o) {
        var who = S.user.name, at = new Date().toISOString();
        loading(o ? 'Menyimpan penyesuaian ' + m + '…' : 'Menghapus penyesuaian ' + m + '…');
        return passMod().atomic('data/rop-adjust.js', 'MW_ROPA', 'Penyesuaian perhitungan Re-Order Point per material', function (cur) {
          cur = cur && cur.m ? cur : { m: {} };
          if (o) cur.m[m] = Object.assign({}, o, { by: who, at: at }); else delete cur.m[m];
          return cur;
        }, (o ? 'Adjust ROP ' : 'Hapus adjust ROP ') + m + ' (' + who + ')')
          .then(function (cur) { S.ropAdj = cur; S.ropAdjVer = (S.ropAdjVer || 0) + 1; tgCheck(true); try { Store.save('ropAdj', cur); } catch (e) {} toast(o ? 'Penyesuaian ' + m + ' disimpan untuk semua pengguna' : 'Penyesuaian ' + m + ' dihapus — kembali ke rumus otomatis'); })
          .catch(function (e) { toast('Gagal menyimpan: ' + e.message, true); throw e; })
          .then(function (x) { loading(false); return x; }, function (e) { loading(false); throw e; });
      },
      // aktif / nonaktif material (berlaku untuk semua pengguna): nonaktif = tidak dihitung Kritis/Re-order & tidak dikirim ke Telegram
      canSetOff: function () { return isOwner() && !isLihat(); },
      saveOff: function (mats, off, allOn) {
        var who = S.user.name, at = new Date().toISOString();
        loading(allOn ? 'Mengaktifkan semua material…' : (off ? 'Menonaktifkan ' : 'Mengaktifkan ') + mats.length + ' material…');
        return passMod().atomic('data/rop-off.js', 'MW_ROPO', 'Material nonaktif di Re-Order Point', function (cur) {
          cur = cur && cur.m ? cur : { m: {} };
          if (allOn) cur.m = {};
          else mats.forEach(function (m) { if (off) cur.m[m] = { by: who, at: at }; else delete cur.m[m]; });
          return cur;
        }, (allOn ? 'Aktifkan semua material ROP' : (off ? 'Nonaktifkan ' : 'Aktifkan ') + (mats.length === 1 ? mats[0] : mats.length + ' material') + ' di ROP') + ' (' + who + ')')
          .then(function (cur) {
            S.ropOff = cur; S.ropOffVer = (S.ropOffVer || 0) + 1; try { Store.save('ropOff', cur); } catch (e) {}
            refreshRopNav(); tgCheck(true);
            toast(allOn ? 'Semua material aktif kembali' : (mats.length === 1 ? mats[0] : mats.length + ' material') + (off ? ' dinonaktifkan untuk semua pengguna' : ' diaktifkan kembali'));
          })
          .catch(function (e) { toast('Gagal menyimpan: ' + e.message, true); throw e; })
          .then(function (x) { loading(false); return x; }, function (e) { loading(false); throw e; });
      },
      // tampil / sembunyi: tampilan per akun, disimpan di browser ini saja
      viewKey: function () { return 'mwj:rop-hidden:' + ((S.user && S.user.name) || '').toLowerCase(); },
      saveBasis: function (cfg) {
        var c = { use: cfg.use, custom: cfg.custom, fm: cfg.fm, at: new Date().toISOString(), by: S.user.name };
        loading('Menyimpan basis perhitungan…');
        return passMod().atomic('data/rop-basis.js', 'MW_ROPB', 'Basis perhitungan Re-Order Point', function () { return c; }, 'Basis Re-Order Point: ' + c.use + ' / FM ' + c.fm + ' (' + S.user.name + ')')
          .then(function () { try { Store.save('ropBasis', c); } catch (e) {} tgCheck(true); toast('Basis perhitungan disimpan untuk semua pengguna'); })
          .catch(function (e) { toast('Gagal menyimpan: ' + e.message, true); throw e; })
          .then(function (x) { loading(false); return x; }, function (e) { loading(false); throw e; });
      }
    });
    return Rop;
  }
  function refreshRopNav() {
    var b = document.getElementById('navRop');
    if (!b) return;
    var s = null;
    try { s = S.idx && canWarehouse() ? ropMod().summary() : null; } catch (e) { s = null; }
    var n = s ? s.kritis + s.reorder : 0;
    b.textContent = n; b.classList.toggle('hidden', !n);
    b.title = s ? s.kritis + ' kritis · ' + s.reorder + ' re-order' : '';
  }
  var Spbi = null;
  function spbiMod() {
    if (!Spbi) Spbi = window.SpbiModule({
      esc: esc, pass: passMod, toast: toast, ver: APP_VERSION, key: function () { return S.key; }, route: function () { return currentRoute().name; },
      canEdit: function () { return !isLihat() && (isOwner() || canReceiving()); }, user: function () { return S.user ? S.user.name : ''; },
      persist: function (fn, msg) { return passMod().atomic('data/spbi.js', 'MW_SPBI', 'Monitoring BBM & Pelumas SPBI', fn, msg + ' (' + S.user.name + ')'); }
    });
    return Spbi;
  }
  var Tg = null;
  function tgMod() {
    if (!Tg) Tg = window.TelegramModule({ S: S, esc: esc, toast: toast, pass: passMod,
      canWrite: function () { return !!ghToken() && !isLihat(); },
      rop: function () { try { return S.idx && canWarehouse() ? ropMod().build() : null; } catch (e) { return null; } },
      draft: draftFiles });
    return Tg;
  }
  // ---------- Draft Call Order (dari notifikasi re-order) ----------
  // spec: [{ m, qty, mode: 'auto' | 'ro' | 'sto' }] — auto: kontrak aktif → RO, tanpa kontrak & ada stok field lain → BAU, selain itu RO tanpa kontrak
  var DRAFT_PL = { W201: 'Subang', W204: 'Tambun' };
  function draftItems(spec) {
    var items = {}, sto = [];
    (spec || []).forEach(function (x, i) {
      var o = S.idx && S.idx.mats.get(x.m); if (!o || !(x.qty > 0)) return;
      var it = { m: o.m, t: Date.now() + i, ro: { on: false, oa: null, qty: null, actual: null, note: '' }, bau: { on: false, alloc: {}, note: '' }, out: { on: false, qty: null, note: '' } };
      var dl = defaultOA(o), src = bauSources(o).filter(function (sr) { return sr.stock > 0; }).sort(function (a, b) { return b.stock - a.stock; });
      if (x.mode === 'sto') { it.bau.on = true; it.bau.note = 'Pilih sumber STO Zona 7 (draft notifikasi)'; sto.push({ o: o, qty: x.qty }); }
      else if (x.mode === 'auto' && !dl && src.length) { it.bau.on = true; it.bau.alloc[src[0].key] = Math.min(x.qty, src[0].stock); }
      else { it.ro.on = true; it.ro.oa = dl ? dl.key : null; it.ro.qty = x.qty; }
      items[o.m] = it;
    });
    return { items: items, sto: sto };
  }
  async function draftFiles(spec) {
    if (!S.idx) return null;
    var di = draftItems(spec), keep = S.cart, co;
    S.cart = Object.assign({}, keep, { items: di.items });
    try { co = buildCO(); } finally { S.cart = keep; }
    var groups = [], files = [], dt = new Date(), stamp = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') + String(dt.getDate()).padStart(2, '0');
    co.roGroups.forEach(function (g) {
      groups.push({ kind: 'RO', title: g.letter + '. RO · ' + (g.po !== '-' ? 'OA ' + g.po + (S.idx.oaMap.get(g.po) && S.idx.oaMap.get(g.po).vendor ? ' – ' + S.idx.oaMap.get(g.po).vendor : '') : 'Tanpa kontrak (pilih OA / PO)'),
        items: g.items.map(function (x) { return { m: x.m, d: x.d, u: x.u, qty: x.qty, price: x.price }; }) });
    });
    co.bauGroups.forEach(function (g) {
      groups.push({ kind: 'BAU', title: g.letter + '. ' + g.title, items: g.items.map(function (x) { return { m: x.m, d: x.d, u: x.u, qty: x.qty, price: x.price != null ? Math.round(x.price) : null }; }) });
    });
    if (di.sto.length) groups.push({ kind: 'STO', title: 'Pilihan STO Zona 7 — pilih sumber di Call Order', items: di.sto.map(function (x) {
      return { m: x.o.m, d: x.o.d, u: x.o.u, qty: x.qty, opt: Object.keys(DRAFT_PL).map(function (p) { return DRAFT_PL[p] + ' ' + fmtQ((x.o.st && x.o.st[p]) || 0); }).join(' · ') }; }) });
    if (co.roGroups.length && window.KertasRO) {
      try { var gs = kertasGroups(co), nm = 'DRAFT - ' + kkFile(gs).replace(/\.docx$/, '') + ' ' + stamp + '.docx'; files.push({ blob: await window.KertasRO.build(gs, nm, { noSave: true, draft: true }), name: nm }); }
      catch (e) { console.warn('draft kertas kerja', e); }
    }
    if (co.bauGroups.length) {
      try { files.push(await Exporter.exportCallOrder(Object.assign({}, co, { roGroups: [], draft: true }), { noSave: true })); } catch (e) { console.warn('draft BAU', e); }
    }
    return { groups: groups, files: files };
  }
  // link #/co-draft/… dari Telegram: material draft langsung masuk Call Order (qty terisi), lalu bisa di-adjust
  function applyDraft() {
    var raw = null; try { raw = sessionStorage.getItem('co-draft'); } catch (e) {}
    if (!raw || !S.idx) return;
    try { sessionStorage.removeItem('co-draft'); } catch (e) {}
    if (isLihat() || !canWarehouse()) return;
    var spec = raw.split('_').map(function (t) { var a = t.split('~'); return { m: a[0], mode: a[1] || 'auto', qty: +a[2] || 0 }; });
    var di = draftItems(spec), n = 0;
    Object.keys(di.items).forEach(function (m) {
      var d = di.items[m], it = item(m, true);
      if (d.ro.on) { it.ro.on = true; it.ro.qty = d.ro.qty; if (!lineOf(S.idx.mats.get(m), it.ro.oa)) it.ro.oa = d.ro.oa; }
      if (d.bau.on) { it.bau.on = true; Object.keys(d.bau.alloc).forEach(function (k) { it.bau.alloc[k] = d.bau.alloc[k]; }); if (!it.bau.note) it.bau.note = d.bau.note; }
      n++;
    });
    saveCart();
    toast(n ? n + ' material dari draft notifikasi masuk Call Order — silakan adjust lalu download' : 'Material draft tidak ditemukan di data website', !n);
  }

  // broadcast Telegram saat Call Order disetujui (tidak menghalangi proses bila gagal)
  function tgOrder(o, file) {
    tgMod().notifyOrder(o, file).then(function (r) {
      if (!r) return;
      if (r.err.length) toast('Telegram: sebagian gagal — ' + r.err.join('; '), true); else toast('Telegram: pesan' + (r.doc != null ? ' + dokumen' : '') + ' terkirim ke ' + r.ok + ' penerima');
    }).catch(function (e) { console.warn('telegram order', e); toast('Telegram gagal: ' + e.message, true); });
  }
  function tgCheck(force) {
    setTimeout(function () { try { tgMod().check({ force: !!force }); } catch (e) {} }, force ? 2500 : 6000);
    setTimeout(function () { try { if (S.idx && canWarehouse()) rkmMod().notify(); } catch (e) {} }, force ? 9000 : 14000);
  }
  var Posto = null;
  function postoMod() {
    if (!Posto) Posto = window.PostoModule({ S: S, esc: esc, toast: toast, loadDet: loadDet, route: function () { return currentRoute().name; } });
    return Posto;
  }
  var Tor = null;
  var Rkm = null;
  function rkmMod() {
    if (!Rkm) Rkm = window.RkmModule({
      S: S, esc: esc, toast: toast, rop: ropMod, route: function () { return currentRoute().name; },
      loadExcel: function () { return Exporter.loadExcelJS(); },
      canOrder: function () { return !isLihat() && canWarehouse(); },
      user: function () { return S.user ? S.user.name : ''; },
      canEditSpud: function () { return (isOwner() || hasP('spud')) && !(isLihat() && !hasP('spud')); },
      canWrite: function () { return !!ghToken() && (!isLihat() || hasP('spud')); },
      tg: tgMod,
      loadJadwal: function () { return passMod().readJSON('data/rkm-jadwal.js'); },
      saveJadwal: function (fn, msg) { return passMod().atomic('data/rkm-jadwal.js', 'MW_RKMJ', 'Jadwal spud / target pekerjaan ABI & status notifikasi (Monitoring RKM)', fn, msg + ' (' + (S.user ? S.user.name : '') + ')'); },
      addOrder: function (m, qty) {
        if (!S.idx || !S.idx.mats.has(m)) { toast('Material ' + m + ' belum ada di data SAP website', true); return; }
        setRO(m, true); var it = item(m, true); it.ro.qty = qty; saveCart();
        toast('Masuk Call Order (RO): ' + m + ' · qty ' + qty + ' (kekurangan sisa RKM)');
      }
    });
    return Rkm;
  }
  function torMod() {
    if (!Tor) Tor = window.TorModule({
      esc: esc, pass: passMod, toast: toast, ver: APP_VERSION, key: function () { return S.key; }, route: function () { return currentRoute().name; },
      canEdit: function () { return !isLihat() && (isOwner() || canReceiving()); }, user: function () { return S.user ? S.user.name : ''; },
      deadstock: function () { S.aging = 'DS'; S.q = ''; S.limit = 60; location.hash = '#/cari'; },
      persist: function (fn, msg) { return passMod().atomic('data/tor.js', 'MW_TOR', 'Dashboard TOR & MP/P', fn, msg + ' (' + S.user.name + ')'); }
    });
    return Tor;
  }
  var Jadwal = null;
  function jadwalMod() {
    if (!Jadwal) Jadwal = window.JadwalModule({
      esc: esc, pass: passMod, key: function () { return S.key; }, route: function () { return currentRoute().name; },
      canEdit: function () { return !isLihat() && (isOwner() || canReceiving() || canFleet()); }, user: function () { return S.user ? S.user.name : ''; },
      loading: loading, toast: toast, audit: logDelete,
      persist: function (fn, msg) {
        return passMod().atomic('data/jadwal.js', 'MW_JADWAL', 'Jadwal Angkutan Berat & Armada Pengiriman', fn, msg + ' (' + S.user.name + ')');
      }
    });
    return Jadwal;
  }
  var Angber = null;
  function angberMod() {
    if (!Angber) Angber = window.AngberModule({
      esc: esc, pass: passMod, key: function () { return S.key; }, route: function () { return currentRoute().name; },
      canEdit: function () { return isOwner() && !isLihat(); },
      persist: function (patch, msg) {
        return passMod().atomic('data/angber.js', 'MW_ANGBER', 'Monitoring Kontrak Angber (kontrak, tarif & pemakaian)', function (cur) { return Object.assign(cur || {}, patch); }, msg + ' (' + S.user.name + ')');
      }
    });
    return Angber;
  }
  var Tgr = null;
  function tgrMod() {
    if (!Tgr) Tgr = window.TerimaGRModule({ S: S, esc: esc, toast: toast, loading: loading, pass: passMod, canReceiving: canReceiving, readOnly: isLihat,
      loadPdfJs: loadPdfJs, audit: logDelete, fmtDateTime: fmtDateTime, route: function () { return currentRoute().name; },
      rerender: function () { var n = currentRoute().name; if (n === 'terima-gr' || n === 'terima-riwayat') render(); } });
    return Tgr;
  }
  var Wpnb = null;
  function wpnbMod() {
    if (!Wpnb) Wpnb = window.WpnbModule({
      S: S, esc: esc, toast: toast, loading: loading, Vault: Vault, gh: gh, ghToken: ghToken, branch: GH_BRANCH, ensureToken: ensureToken,
      route: function () { return currentRoute().name; }, isOwner: isOwner, canReceiving: canReceiving, readOnly: isLihat,
      pass: passMod, loadExcelJS: Exporter.loadExcelJS, audit: logDelete, rerender: function () { if (currentRoute().name === 'wpnb') render(); }
    });
    return Wpnb;
  }
  var Pass = null;
  function passMod() {
    if (!Pass) Pass = window.PassModule({
      S: S, esc: esc, toast: toast, loading: loading, Vault: Vault, gh: gh, ghToken: ghToken, branch: GH_BRANCH,
      route: function () { return currentRoute().name; }, isOwner: isOwner, isMainOwner: isMainOwner, readOnly: isLihat, closeDrawer: closeDrawer, refreshNav: refreshPassNav,
      addManualOut: addManualOut, manualCount: function () { return manualOut().length; }, outForm: outFormHtml, ensureToken: ensureToken, audit: logDelete
    });
    return Pass;
  }
  function refreshPassNav() {
    var b = $('#navPass');
    if (!b) return;
    var n = Pass && isOwner() ? Pass.pendingCount() : 0;
    b.textContent = n; b.classList.toggle('hidden', !n);
    var t = $('#navTerima');
    if (t) { var m = Recv && canReceiving() ? Recv.pendingCount() : 0; t.textContent = m; t.classList.toggle('hidden', !m); }
    var k = $('#navKembali');
    if (k) { var n2 = Ret && canReceiving() ? Ret.pendingCount() : 0; k.textContent = n2; k.classList.toggle('hidden', !n2); }
  }
  // Penerimaan Barang (BASTB / SPB / LHPB / Denda) — memakai penyimpanan, PDF & tanda tangan modul Pass Keluar
  var Recv = null;
  function recvMod() {
    if (!Recv) Recv = window.ReceiveModule({
      S: S, esc: esc, toast: toast, loading: loading, Vault: Vault, route: function () { return currentRoute().name; },
      isOwner: isOwner, isMainOwner: isMainOwner, readOnly: isLihat, closeDrawer: closeDrawer, refreshNav: refreshPassNav,
      loadExcelJS: Exporter.loadExcelJS, pass: passMod, canReceiving: canReceiving, audit: logDelete
    });
    return Recv;
  }
  // Pengembalian Material (TKO B7-044) & Penitipan Material Direct Charge (Memo VP SCM 2230)
  var Ret = null;
  function retMod() {
    if (!Ret) Ret = window.ReturnModule({
      S: S, esc: esc, toast: toast, loading: loading, route: function () { return currentRoute().name; },
      isOwner: isOwner, isMainOwner: isMainOwner, readOnly: isLihat, closeDrawer: closeDrawer, refreshNav: refreshPassNav,
      loadExcelJS: Exporter.loadExcelJS, pass: passMod, canReceiving: canReceiving, audit: logDelete,
      docs: function () { return S.docs || []; }, docBlob: docBlob
    });
    return Ret;
  }
  var Fleet = null;
  function fleet() {
    if (!Fleet) Fleet = window.FleetModule({
      S: S, esc: esc, toast: toast, loading: loading, Vault: Vault, gh: gh, ghToken: ghToken, branch: GH_BRANCH,
      route: function () { return currentRoute().name; }, canAdminFleet: canAdminFleet, readOnly: isLihat, closeDrawer: closeDrawer,
      loadExcelJS: Exporter.loadExcelJS, refreshSide: function () { if (S.user) renderSide(); }, ensureToken: ensureToken, audit: logDelete
    });
    return Fleet;
  }
  function ghToken() { return (isMainOwner() && Store.load('ghToken')) || S.sharedTok || null; }
  // Token bersama: dienkripsi kunci admin (hanya Owner/Co-Owner bisa membuka)
  // Pastikan akses simpan (token bersama) aktif. Bila sesi lama belum membawa kunci akses
  // (login sebelum Owner mengaktifkan akses), minta password akun sekali — tanpa perlu Owner.
  async function ensureToken() {
    if (ghToken()) return true;
    if (isLihat() && !canUploadAny() && !hasP('spud')) return false; // Viewer: hanya melihat
    var t = Date.now();
    await loadScript('data/users.js?t=' + t).catch(function () {});
    await loadScript('data/admin.js?t=' + t).catch(function () {});
    S.users = (S.pending && S.pending.users) || (S.recent && S.recent.users) || window.MW_USERS || S.users;
    await unlockShared();
    if (ghToken()) return true;
    var me = (S.users || []).filter(function (x) { return x.id === S.user.id; })[0];
    if (!me || !me.ak || !Vault.hasAdminKey(me.role, me.perms)) return false; // akses belum diatur Owner Utama
    var pw = await askPassword();
    if (!pw) return false;
    try {
      S.adminKey = await Vault.unlockAdmin(me, pw);
      var sess = sessionGet();
      if (sess) { sess.ak = Vault.toB64(S.adminKey); sessionSet(sess, !!localStorage.getItem('mwj:session')); }
      await unlockShared();
      if (ghToken()) toast('Akses simpan aktif');
      else toast('Kunci akses akun ' + S.user.name + ' tidak cocok dengan token terbaru. Minta Owner Utama mengatur ulang password akun ini (Pengaturan → Pengguna).', true);
      return !!ghToken();
    } catch (e) { toast('Password salah', true); return false; }
  }
  // Publikasi otomatis setelah upload/ubah data: Owner Utama pakai tokennya sendiri,
  // Co-Owner pakai token bersama (bila sesi lama belum membawa kunci, diminta password sekali)
  async function canPublish() {
    if (ghToken()) return true;
    if (!S.user || isMainOwner() || !canUploadAny()) return false;
    return ensureToken();
  }
  function askPassword() {
    return new Promise(function (resolve) {
      var el = document.createElement('div');
      el.className = 'pw-modal';
      el.innerHTML = '<form class="card card-pad"><h3 style="margin:0 0 6px">Aktifkan akses simpan</h3>' +
        '<p class="small muted" style="margin:0 0 12px">Masukkan password akun <b>' + esc(S.user.name) + '</b> sekali agar data bisa tersimpan untuk semua pengguna.</p>' +
        '<input class="input" type="password" autocomplete="current-password" placeholder="Password" style="width:100%">' +
        '<div class="toolbar" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn" data-x>Batal</button><button class="btn primary" type="submit">Aktifkan</button></div></form>';
      document.body.appendChild(el);
      var inp = el.querySelector('input');
      setTimeout(function () { inp.focus(); }, 30);
      function done(v) { el.remove(); resolve(v); }
      el.querySelector('[data-x]').onclick = function () { done(null); };
      el.querySelector('form').onsubmit = function (e) { e.preventDefault(); done(inp.value); };
    });
  }
  // Kunci admin di browser ini masih cocok dengan token bersama terbaru? (sesi lama bisa membawa kunci usang)
  async function adminKeyFresh() {
    if (!S.adminKey) return false;
    await loadScript('data/admin.js?t=' + Date.now()).catch(function () {});
    var adm = localVal('admin') || window.MW_ADMIN;
    if (!adm || !adm.tok) return true;
    try { await Vault.decrypt(S.adminKey, adm.tok); return true; } catch (e) { return false; }
  }
  var STALE_AK = 'Kunci akses di browser ini sudah usang. Keluar (logout), login ulang, lalu ulangi langkah ini.';
  async function unlockShared() {
    S.sharedTok = null;
    var adm = localVal('admin') || window.MW_ADMIN;
    if (!S.adminKey || !adm || !adm.tok) return;
    try { S.sharedTok = (await Vault.decrypt(S.adminKey, adm.tok)).t || null; } catch (e) { console.warn('token bersama tidak bisa dibuka', e); }
  }
  function fmtDateTime(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    return d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function pendingCount() {
    if (!S.pending) return 0;
    return Object.keys(S.pending.files).length + S.pending.deletes.length;
  }
  function pendingBanner() {
    if (!canUploadAny() || !S.pending) return '';
    var hasTok = !!ghToken();
    if (S.pending.stale) return '<div class="card card-pad pending-banner"><div><b>Perubahan di browser ini sudah kedaluwarsa</b> (' + esc((S.pending.msgs || []).join(', ')) + ').<div class="small muted">Sudah ada data yang lebih baru dipublikasikan oleh pengguna lain. Buang perubahan ini lalu upload ulang bila masih perlu.</div></div>' +
      '<button class="btn danger" data-act="drop-pending">Buang perubahan</button></div>';
    return '<div class="card card-pad pending-banner"><div><b>Ada perubahan yang belum dipublikasikan</b> (' + esc((S.pending.msgs || []).join(', ')) + ').<div class="small muted">Saat ini perubahan hanya ada di browser ini. Publikasikan agar semua pengguna melihat data terbaru.</div></div>' +
      '<div class="toolbar">' + (hasTok ? '<button class="btn primary" data-act="publish">Publikasikan sekarang</button>'
        : isMainOwner() ? '<a class="btn primary" href="#/pengaturan">Hubungkan GitHub dulu</a>' : '<button class="btn primary" data-act="publish">Publikasikan sekarang</button>') +
      '<button class="btn" data-act="drop-pending">Buang</button></div></div>';
  }
  function versionsCard(type) {
    var list = S.man.versions[type] || [], act = Vault.activeVersion(S.man, type), owner = isOwner();
    var pinned = act && list[0] && act.id !== list[0].id;
    var rows = list.map(function (v, i) {
      var isAct = act && v.id === act.id;
      var info = v.info || {};
      var det = type === 'stock' ? info.plants + ' plant · ' + nf0.format(info.rows || 0) + ' baris'
        : type === 'oa' ? nf0.format(info.rows || 0) + ' item kontrak'
          : type === 'z7' ? nf0.format(info.rows || 0) + ' kontrak · ' + nf0.format(info.items || 0) + ' item material'
            : type === 'rkm' ? nf0.format(info.rows || 0) + ' usulan · ' + nf0.format(info.materials || 0) + ' material · tahun ' + (info.years || []).join(', ')
            : type === 'mb25' ? nf0.format(info.rows || 0) + ' item reservasi open · ' + nf0.format(info.materials || 0) + ' material'
            : type === 'pass' ? nf0.format(info.rows || 0) + ' baris pass · ' + nf0.format(info.os || 0) + ' In Progress tanpa GI Slip'
            : type === 'zen' ? nf0.format(info.rows || 0) + ' kontrak · ' + nf0.format(info.active || 0) + ' berstatus Aktif'
          : nf0.format(info.materials || 0) + ' material · ' + fmtDate(info.min) + ' – ' + fmtDate(info.max);
      var unpub = S.pending && S.pending.files[Vault.snapPath(v.id)];
      return '<div class="ver' + (isAct ? ' active' : '') + '"><div class="toolbar" style="gap:6px"><b>Data ' + fmtDate(v.date) + '</b>' +
        (isAct ? '<span class="badge ok">Aktif dipakai' + (pinned ? ' · dipilih Owner' : '') + '</span>'
          : i === 0 ? '<span class="badge warn">Terbaru · tidak dipakai</span>' : '<span class="badge">Versi sebelumnya</span>') +
        (unpub ? '<span class="badge warn">Belum dipublikasikan</span>' : '') + '</div>' +
        '<div class="small">' + esc(det) + '</div>' +
        '<div class="small muted">Upload ' + fmtDateTime(v.uploadedAt) + (v.by ? ' · ' + esc(v.by) : '') + '</div>' +
        '<div class="small mono muted" style="word-break:break-all">' + esc((v.files || []).join(', ')) + '</div>' +
        (owner && !isAct ? '<button class="btn sm" style="margin-top:8px" data-act="use-version" data-type="' + type + '" data-id="' + esc(v.id) + '">' +
          (i === 0 ? 'Kembali pakai versi terbaru' : 'Gunakan versi ini') + '</button>' : '') + '</div>';
    }).join('') || '<div class="muted">Belum ada data</div>';
    return '<div class="card ds-card"><h4><i class="dot ' + (list.length ? 'on' : '') + '"></i>' + TYPE_LABEL[type] +
      '<span class="spacer"></span><span class="badge">' + list.length + '/' + Vault.KEEP_VERSIONS + ' versi</span></h4>' + rows + '</div>';
  }
  function renderData() {
    var owner = isOwner(), upl = canUploadAny();
    view.innerHTML = pendingBanner() + statusCard() + (upl ? remindersCard() : '') +
      (upl
        ? '<div class="dropzone" id="dropzone">' + ICON.upload + '<h3>Upload / update database</h3><div class="muted">Tarik &amp; lepas file Excel di sini atau klik untuk memilih — boleh beberapa file sekaligus (ZMB52/MB52, ME2M, MB51, MB25, MC.9, Produksi BOE, RKM, List Kontrak Zona 7, ZEN Tools, KK Logistik / WPNB). Jenis file dikenali otomatis, tanggal dibaca dari nama file (contoh hari ini <span class="mono">' + ('0' + (new Date().getMonth() + 1)).slice(-2) + '.' + ('0' + new Date().getDate()).slice(-2) + '_ZMB52.xlsx</span>).</div></div>'
        : '<div class="card card-pad muted">Hanya <b>Owner</b> yang dapat meng-upload data SAP. Di bawah ini versi data yang sedang dipakai website.</div>') +
      (upl && !owner ? '<div class="small muted" style="margin-top:6px">Akses upload akun Anda: <b>' + PERMS.filter(function (p) { return /^up_/.test(p[0]) && hasP(p[0]); }).map(function (p) { return p[1]; }).join(' · ') + '</b>. File jenis lain akan ditolak.</div>' : '') +
      (S.lastLog ? '<div class="log" style="margin-top:14px">' + esc(S.lastLog) + '</div>' : '') +
      '<div class="ds-grid" style="margin-top:18px">' + Vault.TYPES.map(versionsCard).join('') + '</div>' +
      dataGuide(owner) + (owner ? '<div class="card card-pad" style="margin-top:18px" id="storageCard"><h4 class="section-title">Penyimpanan GitHub</h4><div class="small muted">Menghitung…</div></div>' : '');
    if (owner) fillStorage();
  }

  // ---------- Pemakaian penyimpanan GitHub (repo & website) ----------
  var REPO_SOFT_LIMIT = 1024 * 1024 * 1024; // anjuran GitHub: repo < 1 GB
  var PAGES_LIMIT = 1024 * 1024 * 1024;     // batas GitHub Pages: situs maks. 1 GB
  function fmtSize(b) {
    if (b == null) return '—';
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1).replace('.', ',') + ' KB';
    if (b < 1024 * 1024 * 1024) return (b / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB';
    return (b / 1024 / 1024 / 1024).toFixed(2).replace('.', ',') + ' GB';
  }
  function storageGroup(path) {
    if (/^data\/(stock|oa|mb51)-/.test(path)) return 'Data SAP (stok, kontrak, pemakaian)';
    if (/^data\/docs\//.test(path) || path === 'data/docs.js') return 'Dokumen TKO & Referensi (PDF)';
    if (/^data\/fleet\//.test(path)) return 'Angkutan Berat (reservasi & master)';
    if (/^data\/(pass|signs)\.js$/.test(path)) return 'Pass Keluar & tanda tangan';
    if (/^data\/orders\.js$/.test(path)) return 'Riwayat Order';
    if (/^data\//.test(path)) return 'Data lain (pengguna, manifest, sinonim, dll.)';
    if (/^assets\//.test(path)) return 'Foto & gambar (login, tutorial, logo)';
    if (/^vendor\//.test(path)) return 'Library (Excel, PDF)';
    return 'Kode website (HTML, JS, CSS) & lainnya';
  }
  function bar(used, limit) {
    var pct = Math.min(100, used / limit * 100);
    return '<div class="progress storage-bar' + (pct >= 90 ? ' bad' : pct >= 70 ? ' warn' : '') + '"><i style="width:' + Math.max(pct, 0.6).toFixed(1) + '%"></i></div>';
  }
  async function fillStorage(force) {
    var box = $('#storageCard');
    if (!box) return;
    var head = '<h4 class="section-title" style="display:flex;align-items:center">Penyimpanan GitHub<span class="spacer"></span><button class="btn sm" data-act="storage-refresh">Hitung ulang</button></h4>';
    if (!ghToken()) { box.innerHTML = head + '<div class="small muted">Perlu koneksi GitHub (Pengaturan → Koneksi GitHub) untuk membaca ukuran penyimpanan.</div>'; return; }
    if (force) box.innerHTML = head + '<div class="small muted">Menghitung…</div>';
    try {
      var info = await gh('GET', '');
      var tree = await gh('GET', '/git/trees/' + GH_BRANCH + '?recursive=1');
      var groups = {}, total = 0, files = [];
      tree.tree.forEach(function (e) {
        if (e.type !== 'blob') return;
        total += e.size || 0;
        files.push(e);
        var g = storageGroup(e.path);
        (groups[g] = groups[g] || { size: 0, n: 0 }).size += e.size || 0;
        groups[g].n++;
      });
      var repo = (info.size || 0) * 1024; // GitHub: ukuran repo (KB) termasuk riwayat semua versi
      var gl = Object.keys(groups).sort(function (a, b) { return groups[b].size - groups[a].size; });
      var big = files.sort(function (a, b) { return (b.size || 0) - (a.size || 0); }).slice(0, 6);
      box.innerHTML = head +
        '<div class="storage-grid">' +
        '<div class="storage-kpi"><div class="k">Website (file yang tayang)</div><div class="v">' + fmtSize(total) + '</div>' + bar(total, PAGES_LIMIT) +
        '<div class="s">' + (total / PAGES_LIMIT * 100).toFixed(2).replace('.', ',') + '% dari batas GitHub Pages 1 GB · ' + files.length + ' file</div></div>' +
        '<div class="storage-kpi"><div class="k">Repo GitHub (termasuk riwayat versi)</div><div class="v">' + fmtSize(repo) + '</div>' + bar(repo, REPO_SOFT_LIMIT) +
        '<div class="s">' + (repo / REPO_SOFT_LIMIT * 100).toFixed(2).replace('.', ',') + '% dari anjuran 1 GB · diperbarui GitHub berkala (bisa telat beberapa jam)</div></div></div>' +
        '<div class="storage-cols"><div><div class="small" style="font-weight:700;margin:10px 0 6px">Rincian isi website</div><table class="grid"><tbody>' +
        gl.map(function (g) { return '<tr><td>' + esc(g) + '<div class="small muted">' + groups[g].n + ' file</div></td><td class="num"><b>' + fmtSize(groups[g].size) + '</b></td><td class="num small muted">' + (groups[g].size / total * 100).toFixed(1).replace('.', ',') + '%</td></tr>'; }).join('') +
        '</tbody></table></div><div><div class="small" style="font-weight:700;margin:10px 0 6px">File terbesar</div><table class="grid"><tbody>' +
        big.map(function (e) { return '<tr><td class="mono small" style="word-break:break-all">' + esc(e.path) + '</td><td class="num"><b>' + fmtSize(e.size) + '</b></td></tr>'; }).join('') +
        '</tbody></table></div></div>' +
        '<div class="small muted" style="margin-top:10px">Batas lain GitHub Pages: trafik ±100 GB/bulan, satu file maks. 100 MB. Data lama otomatis dibatasi (SAP 3 versi, Angkutan Berat 6 bulan), jadi ukuran website tetap terkendali; ukuran repo naik pelan karena GitHub menyimpan riwayat setiap perubahan.</div>';
    } catch (e) {
      box.innerHTML = head + '<div class="small" style="color:var(--bad)">Gagal membaca dari GitHub: ' + esc(e.message) + '</div>';
    }
  }

  // Pengingat tarik data: ZMB52 tiap hari; ZMB51 & ME2M tiap ganti bulan (mulai tanggal 1)
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function isoLocal(dt) { return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2); }
  function dataReminders() {
    if (!S.man) return [];
    var now = new Date(), today = isoLocal(now);
    var monthStart = isoLocal(new Date(now.getFullYear(), now.getMonth(), 1));
    var prevEnd = isoLocal(new Date(now.getFullYear(), now.getMonth(), 0));
    var prevName = BULAN[new Date(now.getFullYear(), now.getMonth() - 1, 1).getMonth()];
    function last(t) { return (S.man.versions[t] || [])[0] || null; }
    var st = last('stock'), mb = last('mb51'), oa = last('oa'), z7 = last('z7'), zen = last('zen'), mb25 = last('mb25'), rkm = last('rkm'), pas = last('pass');
    var twoAgo = new Date(now.getTime() - 2 * 864e5).toISOString().slice(0, 10);
    var rkmYear = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
    var rkmHas = !!(rkm && rkm.info && (rkm.info.years || []).map(Number).indexOf(rkmYear) >= 0);
    var weekAgo = new Date(now.getTime() - 7 * 864e5).toISOString().slice(0, 10);
    var mbMax = mb && mb.info && mb.info.max;
    return [
      { type: 'stock', tc: 'ZMB52', ok: !!(st && st.date >= today),
        msg: st && st.date >= today ? 'Stok hari ini sudah ditarik' : 'Stok hari ini belum ditarik' + (st ? ' (terakhir ' + fmtDate(st.date) + ')' : '') },
      { type: 'mb51', tc: 'ZMB51', ok: !!(mbMax && mbMax >= prevEnd),
        msg: mbMax && mbMax >= prevEnd ? 'Pemakaian s/d ' + fmtDate(mbMax) + ' sudah lengkap' : 'Pemakaian bulan ' + prevName + ' belum ditarik' + (mbMax ? ' (data s/d ' + fmtDate(mbMax) + ')' : '') },
      { type: 'oa', tc: 'ME2M', ok: !!(oa && oa.date >= monthStart),
        msg: oa && oa.date >= monthStart ? 'Kontrak bulan ' + BULAN[now.getMonth()] + ' sudah ditarik' : 'Kontrak bulan ' + BULAN[now.getMonth()] + ' belum ditarik' + (oa ? ' (terakhir ' + fmtDate(oa.date) + ')' : '') },
      { type: 'rkm', tc: 'RKM', ok: rkmHas,
        msg: rkmHas ? 'RKM ' + rkmYear + ' sudah diupload (' + fmtDate(rkm.date) + ')' : 'RKM ' + rkmYear + ' belum diupload' + (rkm ? ' (data terakhir: tahun ' + ((rkm.info && rkm.info.years) || []).join(', ') + ')' : '') },
      { type: 'mb25', tc: 'MB25', ok: !!(mb25 && mb25.date >= weekAgo),
        msg: mb25 && mb25.date >= weekAgo ? 'Reservasi minggu ini sudah ditarik (' + fmtDate(mb25.date) + ')' : 'Reservasi minggu ini belum ditarik' + (mb25 ? ' (terakhir ' + fmtDate(mb25.date) + ')' : '') },
      { type: 'pass', tc: 'PASS MATERIAL', ok: !!(pas && pas.date >= twoAgo),
        msg: pas && pas.date >= twoAgo ? 'Laporan Pass Material terbaru sudah diupload (' + fmtDate(pas.date) + ')' : pas ? 'Laporan Pass Material perlu diupdate (terakhir ' + fmtDate(pas.date) + ')' : 'Laporan Pass Material belum diupload — O/S transaksi belum dihitung' },
      { type: 'z7', tc: 'KONTRAK Z7', ok: !!z7,
        msg: z7 ? 'Data ' + fmtDate(z7.date) + ' — update lagi bila ada kontrak baru' : 'List Kontrak Zona 7 belum diupload' },
      { type: 'zen', tc: 'ZEN TOOLS', ok: !!(zen && zen.date >= monthStart),
        msg: zen && zen.date >= monthStart ? 'Data ZEN Tools bulan ' + BULAN[now.getMonth()] + ' sudah diupload' : 'Data ZEN Tools bulan ' + BULAN[now.getMonth()] + ' belum diupload' + (zen ? ' (terakhir ' + fmtDate(zen.date) + ')' : '') }
    ];
  }
  // WPNB: rencana tahun anggaran berikutnya diharapkan ada mulai Oktober
  function wpnbTargetYear() { var n = new Date(); return n.getMonth() >= 9 ? n.getFullYear() + 1 : n.getFullYear(); }
  function wpnbReminder() {
    var info = null, y = wpnbTargetYear();
    try { info = wpnbMod().planInfo(); } catch (e) { info = null; }
    if (!info) {
      if (!S.wpnbChecked) {
        S.wpnbChecked = 1;
        wpnbMod().ensure().then(function () { if (currentRoute().name === 'data') render(); }).catch(function () {});
      }
      return { type: 'wpnb', tc: 'WPNB', ok: true, msg: 'Memeriksa rencana kerja WPNB…' };
    }
    var has = info.filter(function (p) { return p.year === y; })[0];
    return { type: 'wpnb', tc: 'WPNB', ok: !!has,
      msg: has ? 'Rencana kerja WPNB ' + y + ' sudah diupload (' + fmtDate(String(has.at).slice(0, 10)) + ')' : 'Rencana kerja WPNB ' + y + ' belum diupload' + (info.length ? ' (terakhir: tahun ' + info.map(function (p) { return p.year; }).join(', ') + ')' : '') };
  }
  // TOR & MP/P: MC.9 + produksi bulan lalu diharapkan ada sejak awal bulan
  function torReminder() {
    var now = new Date(), prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    var ym = prev.getFullYear() + '-' + ('0' + (prev.getMonth() + 1)).slice(-2), nm = BULAN[prev.getMonth()] + ' ' + prev.getFullYear();
    if (S.torInfo === undefined || S.torInfo === null) {
      if (!S.torChecking) {
        S.torChecking = 1;
        passMod().readJSON('data/tor.js').then(function (d) { S.torInfo = d ? { months: d.months || {}, boeOnly: d.boeOnly || {} } : { months: {}, boeOnly: {} }; })
          .catch(function () { S.torInfo = false; }).then(function () { S.torChecking = 0; if (currentRoute().name === 'data') render(); });
      }
      return { mc: { type: 'mc9', tc: 'MC.9', ok: true, msg: 'Memeriksa data TOR…' }, boe: { type: 'boe', tc: 'PRODUKSI', ok: true, msg: 'Memeriksa data TOR…' } };
    }
    var M = (S.torInfo && S.torInfo.months) || {}, m = M[ym], lastM = Object.keys(M).sort().pop();
    var bo = (m && m.boe > 0 && !m.boeDummy) ? m.boe : (S.torInfo && S.torInfo.boeOnly && S.torInfo.boeOnly[ym]);
    return {
      mc: { type: 'mc9', tc: 'MC.9', ok: !!m, msg: m ? 'Persediaan ' + nm + ' sudah diupload' : 'Persediaan ' + nm + ' belum diupload' + (lastM ? ' (terakhir ' + BULAN[+lastM.slice(5) - 1] + ' ' + lastM.slice(0, 4) + ')' : '') },
      boe: { type: 'boe', tc: 'PRODUKSI', ok: !!bo, msg: bo ? 'Produksi ' + nm + ' sudah diisi (' + nf0.format(bo) + ' BOE)' : 'Produksi BOE ' + nm + ' belum diisi' }
    };
  }
  function remindersCard() {
    var tr = isOwner() ? torReminder() : null;
    var due = dataReminders().concat(tr ? [tr.mc, tr.boe] : []).filter(function (r) { return !r.ok; });
    if (!due.length) return '';
    return '<div class="card card-pad remind-card"><b>Pengingat tarik data SAP</b><ul>' +
      due.map(function (r) { return '<li><span class="mono">' + r.tc + '</span> — ' + esc(r.msg) + '</li>'; }).join('') +
      '</ul><div class="small muted">Panduan langkahnya ada di bagian bawah halaman ini.</div></div>';
  }

  // Panduan tarik data SAP (dari Tutorial Tarik Data Stock SAP) + aturan upload & versi
  function dataGuide(owner) {
    var now = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tag = pad(now.getMonth() + 1) + '.' + pad(now.getDate());
    var d = function (y, m, day) { var x = new Date(y, m, day); return pad(x.getDate()) + '.' + pad(x.getMonth() + 1) + '.' + x.getFullYear(); };
    var y = now.getFullYear(), m = now.getMonth();
    var lastStart = d(y, m - 1, 1), lastEnd = d(y, m, 0), monthEnd = d(y, m + 1, 0);
    var home = homeName(), homeP = (fields().filter(function (f) { return f.home; })[0] || { plants: ['W202'] }).plants.join('/');
    var activeP = [];
    fields().forEach(function (f) { f.plants.forEach(function (p) { activeP.push(p); }); });
    var R = {};
    dataReminders().forEach(function (r) { R[r.type] = r; });
    R.wpnb = wpnbReminder();
    var TR = torReminder(); R.mc9 = TR.mc; R.boe = TR.boe;
    function card(o) {
      return '<div class="guide-card"' + (o.alert && o.rem && !o.rem.ok ? ' style="border:2px solid var(--bad);background:var(--bad-soft)"' : '') + '><div class="guide-head"><span class="guide-tc mono">' + o.tc + '</span><span class="badge ' + o.freqCls + '">' + o.freq + '</span></div>' +
        '<div class="guide-title">' + o.title + '</div>' +
        '<ol class="steps small">' + o.steps.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
        '<div class="guide-name">Simpan / rename file: <b class="mono">' + o.file + '</b></div>' +
        (o.img ? '<details class="guide-shot"><summary>Lihat contoh layar SAP</summary><a href="' + o.img + '" target="_blank" rel="noopener"><img src="' + o.img + '" alt="Layar SAP ' + o.tc + '" loading="lazy"></a></details>' : '') + (o.extra || '') +
        (o.rem ? '<div class="guide-status ' + (o.rem.ok ? 'ok' : 'due') + '">' + (o.rem.ok ? '✓ ' : '● ') + esc(o.rem.msg) + '</div>' : '') + '</div>';
    }
    var guide = !owner ? '' :
      '<div class="card card-pad" style="margin-top:18px"><h4 class="section-title">Panduan tarik data &amp; upload database</h4>' +
      '<p class="small muted" style="margin-top:0">Tarik file SAP (ZMB52, ZMB51, ME2M, MB25, MC.9) + produksi BOE + RKM &amp; WPNB tahunan + file kontrak dari Zona 7 &amp; ZEN Tools di bawah, lalu tarik &amp; lepas ke kotak upload di atas (boleh sekaligus). Nama file, tanggal contoh, dan pengingat di bawah <b>otomatis mengikuti tanggal hari ini</b>.</p>' +
      '<div class="guide-grid">' +
      card({ rem: R.stock, tc: 'ZMB52', title: 'Stok semua Field', freq: 'Setiap hari', freqCls: 'ok', file: tag + '_ZMB52',
        img: 'assets/tutorial/sap-zmb52.png',
        steps: ['Masukkan T-Code <b class="mono">ZMB52</b>.', 'Plant: <b class="mono">W*</b> (semua plant).', 'Centang <b>Display Batch Stocks</b>. <i>No zero stock lines</i> tidak perlu dicentang.', 'Layout: <b class="mono">/BRANJANGAN</b>.', 'Execute → export ke Excel.'] }) +
      card({ rem: R.mb51, tc: 'ZMB51', title: 'Pemakaian ' + esc(home), freq: 'Setiap ganti bulan', freqCls: 'ro', file: tag + '_ZMB51',
        img: 'assets/tutorial/sap-zmb51.png?v=2',
        steps: ['Masukkan T-Code <b class="mono">ZMB51</b>.', 'Plant: <b class="mono">' + esc(homeP) + '</b>.',
          'Storage Location (Multiple Selection): <b class="mono">ST01</b> dan <b class="mono">SC01</b>.',
          'Posting Date: bulan lalu penuh — contoh <b class="mono">' + lastStart + '</b> s/d <b class="mono">' + lastEnd + '</b>.',
          'Display Options: pilih <b>Detail list</b>, Layout <b>dikosongkan</b>.', 'Data Source: <b>Database</b>.', 'Execute → export ke Excel.'] }) +
      card({ rem: R.oa, tc: 'ME2M', title: 'Kontrak OA / RO', freq: 'Setiap ganti bulan', freqCls: 'ro', file: tag + '_ME2M',
        img: 'assets/tutorial/sap-me3m.jpg',
        steps: ['Masukkan T-Code <b class="mono">ME2M</b>.', 'Plant: klik tanda panah (Multiple Selection) lalu pilih <b class="mono">W201</b>, <b class="mono">W204</b>, <b class="mono">W202</b>.', 'Scope of List: <b class="mono">ALV</b>.', 'Purchasing Organization: <b class="mono">2021</b>.', 'Delivery Date: mulai <b class="mono">01.01.2021</b> hingga akhir tahun berjalan — contoh <b class="mono">01.01.2021</b> s/d <b class="mono">31.12.' + (new Date().getFullYear() + 1) + '</b>.', 'Execute → export ke Excel.'] }) +
      card({ rem: R.mc9, tc: 'MC.9', title: 'Nilai persediaan ' + esc(home) + ' (TOR &amp; MP/P)', freq: 'Setiap ganti bulan', freqCls: 'ro', file: 'MC9_' + pad(new Date(y, m - 1, 1).getMonth() + 1) + '.' + new Date(y, m - 1, 1).getFullYear(),
        img: 'assets/tutorial/sap-mc9.png',
        steps: ['Masukkan T-Code <b class="mono">MC.9</b> (Material Analysis: Stock: Selection).', 'Plant: <b class="mono">W202</b>. Storage Location, Material, MRP Controller &amp; Material Groupings dikosongkan.',
          'Period to Analyze → Month: <b>bulan lalu</b> — contoh <b class="mono">' + pad(new Date(y, m - 1, 1).getMonth() + 1) + '.' + new Date(y, m - 1, 1).getFullYear() + '</b>, kolom <i>to</i> dikosongkan (satu file = satu bulan).',
          'Valuation: <b>Standard</b>. Analysis Currency &amp; Exception dikosongkan → Execute <b class="mono">F8</b>.',
          'Di Basic List klik ikon <b>Choose Key Figures</b> (sebelah kiri tombol ◀ ▶). Susun <i>Selection criteria</i>: <b>Valuated Stock Value</b>, <b>Val. stck iss. value</b>, <b>Val. stck rec. value</b> (ambil dari <i>Pool</i> dengan ◀, keluarkan Valuated stock &amp; Consignment stock) → ✔.',
          'Cek header: <b>Material · ValStockValue · ValStckIssValue · ValStckRecValue</b> dan ada baris <b>Total</b>.',
          'Export → <b>Spreadsheet (.xlsx)</b> atau <b>Local File → Unconverted (.txt)</b> — dua-duanya bisa diupload. <b>Nama file sebaiknya memuat bulan data</b> (mis. MC9_' + pad(new Date(y, m - 1, 1).getMonth() + 1) + '.' + new Date(y, m - 1, 1).getFullYear() + '.txt); tanpa bulan di nama file dianggap bulan lalu.'],
        extra: '<div class="small muted" style="margin-top:8px">Dipakai di menu <a href="#/tor">TOR &amp; MP/P Persediaan</a>: stok akhir, issued &amp; received per bulan (Rupiah → US$ dengan kurs tertinggi bulan itu). Bulan yang sama ditimpa; jumlah per material dicek terhadap baris Total.</div>' }) +
      card({ rem: R.boe, tc: 'PRODUKSI', title: 'Produksi ' + esc(home) + ' (MP/P)', freq: 'Setiap ganti bulan', freqCls: 'ro', file: 'Prod_Recap_' + new Date(y, m - 1, 1).getFullYear(),
        steps: ['Ambil rekap produksi bulanan dari laporan produksi / PE.',
          'Format Excel (1 baris = 1 bulan): kolom <b>Bulan ' + new Date(y, m - 1, 1).getFullYear() + '</b> (Januari, Februari, …) + <b>Minyak (BO)</b> + <b>Gas (MMSCF)</b> — total per bulan. Tidak perlu kolom BOE: web mengonversi otomatis <b>BOE = minyak (BO) + gas (MMSCF) × 1.000 ÷ 5,8</b> (1 BOE = 5,8 MSCF; 1 MMSCF ≈ 172,4 BOE).',
          'Juga dibaca: kolom <b>BOPD</b> / <b>MMSCFD</b> (rata-rata harian, dikali jumlah hari), atau langsung kolom <b>BOE</b> / <b>BOEPD</b>.',
          'Tahun diambil dari judul kolom bulan (mis. "Bulan ' + new Date(y, m - 1, 1).getFullYear() + '") atau dari nama file. Baris bulan berjalan yang belum lengkap (mis. "1-10 Desember") dan baris Total dilewati otomatis.',
          'Boleh berisi semua bulan sekaligus — bulan yang sudah ada ditimpa dengan angka terbaru. Upload di kotak upload di atas, boleh bersamaan dengan file MC.9.'],
        extra: '<div class="small muted" style="margin-top:8px">MP/P = rata-rata nilai persediaan (US$) ÷ total produksi BOE dalam jendela bergulir. Produksi juga bisa diketik langsung di menu <a href="#/tor">TOR &amp; MP/P</a> → Update data bulanan.</div>' }) +
      card({ rem: R.rkm, tc: 'RKM', title: 'Rencana Kebutuhan Material ' + homeName(), freq: 'Setahun sekali', freqCls: 'ro', file: 'RKM_' + (now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear()),
        steps: ['Kumpulkan RKM tahun berjalan dari unit kerja (biasanya awal tahun / akhir tahun sebelumnya).',
          'Isi template: <b>Kode Material</b>, <b>Tahun</b>, <b>Jenis RKM</b> (ABO = operasi, ABI Subsurface = drilling / workover sumur, ABI Surface = proyek fasilitas), <b>RKM Q1–Q4</b> (qty per quartal), <b>Unit Kerja Pengusul</b>, dan untuk ABI <b>Sumur / Proyek</b> tempat material dialokasikan. Tanggal spud / target diisi di menu Monitoring RKM. 1 baris = 1 usulan; boleh lebih dari 1 baris per material (dijumlahkan). ABO & ABI juga boleh di sheet terpisah (nama sheet mengandung "ABO" / "ABI").',
          'Bila hanya ada total setahun, isi kolom <b>Total RKM</b> saja (dibagi rata ke 4 quartal).',
          'Upload di kotak upload di atas — cukup 1x setahun; upload ulang bila ada revisi RKM.'],
        extra: '<div style="margin-top:8px"><a class="btn sm" href="assets/rop/template-rkm.xlsx" download>⬇ Download template RKM (.xlsx)</a></div><div class="small muted" style="margin-top:6px">Dipakai di Re-Order Point: RKM vs realisasi per quartal, sisa RKM belum diambil.</div>' }) +
      card({ rem: R.pass, alert: true, tc: 'PASS MATERIAL', title: 'Laporan Pass Material (O/S transaksi)', freq: 'Berkala (tiap hari kerja)', freqCls: 'warn', file: 'Laporan_Pass_Material_&lt;periode&gt;',
        steps: ['Buka <b>website Pass Keluar Barang</b> (aplikasi pass material Zona 7 — bukan menu Pass Keluar di website ini).', 'Masuk ke menu <b>Laporan / Rekap Pass Material</b>.',
          'Periode: <b>awal bulan s/d hari ini</b> (atau sejak pass tertua yang masih <i>In Progress</i>), semua warehouse.', 'Klik <b>Export Excel</b> — file berjudul <i>LAPORAN PASS KELUAR BARANG</i> dengan kolom No. Dokumen, No. Reservasi, Status, No. Material, Qty, <b>No. GI Slip</b>.',
          'Upload di kotak upload di atas (tidak perlu diubah / di-rename). Upload ulang <b>secara berkala</b>: file terbaru menggantikan yang lama.'],
        extra: '<div class="small muted" style="margin-top:8px">Dipakai untuk <b>O/S transaksi</b>: baris <b>Status = In Progress</b> dengan <b>No. GI Slip kosong</b> = material sudah keluar fisik tapi belum di-GI → mengurangi stok tersedia (field mengikuti kolom <i>Dibuat Oleh</i>). Bila di MB51 sudah ada GI mvt 291 / 949 / 351 dengan No. Reservasi &amp; material yang sama, baris itu tidak dikurangi lagi. Completed / Cancelled / sudah ada GI Slip diabaikan.</div>' }) +
      card({ rem: R.mb25, tc: 'MB25', title: 'Reservasi ' + homeName(), freq: 'Setiap minggu', freqCls: 'ro', file: tag + '_MB25',
        steps: ['Masukkan T-Code <b class="mono">MB25</b>.', 'Plant: <b class="mono">W202</b>.', 'Item status: centang <b>hanya item open</b> (belum selesai diambil). Item yang dihapus / final issue otomatis diabaikan.',
          'Layout ALV memuat kolom <b>Reservation</b>, <b>Item</b>, <b>Material</b>, <b>Requirement Date</b>, <b>Requirement Quantity</b>, <b>Quantity Withdrawn</b>, <b>Base Unit of Measure</b> (opsional: Goods Recipient, Cost Center, Order).',
          'Execute → export ke Excel.'],
        extra: '<div class="small muted" style="margin-top:8px">Informasi reservasi open per material di Analisis Pergerakan Material — <b>tidak mengurangi stok tersedia</b> (stok tersedia hanya dikurangi material yang sudah keluar: GI MB51 &amp; O/S transaksi Laporan Pass Material) (Requirement Quantity − Quantity Withdrawn).</div>' }) +
      card({ rem: R.z7, tc: 'KONTRAK Z7', title: 'Monitoring Kontrak Zona 7', freq: 'Saat ada kontrak baru', freqCls: 'ro', file: tag + '_KONTRAK_Z7',
        steps: ['Minta file <b>List Kontrak Zona 7</b> terbaru ke PIC Zona 7 (<b>Pengawas SCM</b>): <b>Mba Elmi</b> — WhatsApp <a href="https://wa.me/6289525089846" target="_blank" rel="noopener">+62 895-2508-9846</a>.',
          'Pastikan file berisi sheet rekap kontrak (kolom <b>NO OA</b>, <b>NILAI KONTRAK</b>, <b>REALISASI</b>, <b>SISA NILAI KONTRAK</b>, <b>JANGKA WAKTU</b>, <b>AMANDEMEN</b>) dan sheet per nomor OA (Kimap, Short Text, UOM, Nett Price).',
          'Jangan ubah susunan kolom; file dikenali otomatis dari judul kolomnya.',
          'Upload di kotak upload di atas — boleh bersama file SAP lain.'],
        extra: '<div class="small muted" style="margin-top:8px">Dipakai untuk melengkapi kontrak ME2M: masa berlaku (termasuk amandemen), nilai &amp; sisa nilai kontrak, judul pekerjaan, serta item kontrak yang tidak ada di ME2M. Tanggal data diambil dari tanggal update di dalam file bila nama file tidak berisi tanggal. Cukup upload ulang bila ada kontrak baru.</div>' }) +
      card({ rem: R.zen, tc: 'ZEN TOOLS', title: 'Data Monitoring Kontrak ZEN Tools', freq: 'Setiap ganti bulan', freqCls: 'ro', file: tag + '_ZENTOOLS',
        steps: ['Buka ZEN Tools: <a href="https://10.204.1.84:2731" target="_blank" rel="noopener" class="mono">https://10.204.1.84:2731</a> (jaringan kantor), login dengan akun ZEN Tools Anda.',
          'Pilih menu <b>Contract</b>.', 'Pilih <b>Data Monitoring Kontrak</b>.', '<b>Ekspor ke Excel</b>.', 'Upload di kotak upload di atas.'],
        extra: '<div class="small muted" style="margin-top:8px">Melengkapi kontrak ME2M: judul pekerjaan, nilai setelah amandemen, realisasi &amp; sisa nilai, tanggal selesai setelah amandemen, status kontrak. Masa berlaku diambil yang paling akhir dari ZEN Tools / List Kontrak Zona 7; nilai &amp; sisa nilai mengikuti data yang paling baru.</div>' }) +
      card({ rem: R.wpnb, tc: 'WPNB', title: 'Rencana Kerja &amp; Anggaran (WP&amp;B) Logistik', freq: 'Setahun sekali', freqCls: 'ro', file: 'KK_LOGISTIK_TBN_' + wpnbTargetYear(),
        steps: ['Siapkan file <b>KK Logistik ' + esc(home) + '</b> tahun anggaran baru setelah WP&amp;B disusun / disetujui (contoh: <b>KK_LOGISTIK_TBN_' + wpnbTargetYear() + '.xlsx</b>).',
          'Pastikan ada sheet <b>1. Biaya Oprasional WH</b>, <b>2. Biaya Pengembangan WH</b>, <b>3. Biaya Transportasi BAU-MTA</b>, <b>4. Kontrak Sewa Angber Logistik</b>, masing-masing dengan kolom <b>Usulan</b> dan tabel <b>USULAN &lt;tahun&gt;</b> (No, Peralatan, Qty, Satuan, Harga, Total Biaya, Keterangan).',
          'Upload di kotak upload di atas — file dikenali otomatis dan menjadi rencana kerja tahun yang tertulis di Excel.',
          'Upload ulang bila ada revisi; laporan realisasi yang sudah diinput tidak terhapus, pagu yang diubah manual tetap dipakai.'],
        extra: '<div class="small muted" style="margin-top:8px">Dipakai di menu <a href="#/wpnb">Monitoring WPNB</a>: anggaran per RK, item yang belum dibeli, dan realisasi per bulan. Tahun sebelumnya tetap tersimpan dan bisa dipilih di menu tersebut.</div>' }) +
      '</div></div>';
    return guide +
      '<div class="card card-pad" style="margin-top:18px"><h4 class="section-title">Aturan versi data</h4><ol class="steps">' +
      '<li>Tiap jenis data (stok, kontrak, pemakaian) disimpan <b>maksimal ' + Vault.KEEP_VERSIONS + ' versi</b>, diurutkan menurut tanggal data. Upload ke-4 menghapus versi paling lama otomatis.</li>' +
      '<li>Website memakai versi <b>terbaru</b>. Jika file terbaru salah, Owner/Co-Owner klik <b>Gunakan versi ini</b> pada versi lain — berlaku untuk semua pengguna. Upload berikutnya otomatis menjadi versi yang dipakai.</li>' +
      '<li>Upload ulang dengan <b>tanggal yang sama</b> menggantikan versi tanggal itu. File yang tidak mengubah apa pun tidak membuat versi baru.</li>' +
      '<li>Semua data tersimpan <b>terenkripsi</b> di GitHub dan hanya terbuka setelah login.</li></ol></div>';
  }

  // ================= Tema (Terang / Gelap / Ikuti sistem) =================
  var THEME_KEY = 'mw-theme';
  var darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function themePref() { try { var t = localStorage.getItem(THEME_KEY); return t === 'dark' || t === 'auto' ? t : 'light'; } catch (e) { return 'light'; } }
  function applyTheme() {
    var t = themePref(), dark = t === 'dark' || (t === 'auto' && darkMq && darkMq.matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', dark ? '#0b1220' : '#0b1730');
  }
  if (darkMq) { var onMq = function () { if (themePref() === 'auto') applyTheme(); }; if (darkMq.addEventListener) darkMq.addEventListener('change', onMq); else if (darkMq.addListener) darkMq.addListener(onMq); }
  applyTheme();
  function themeCard() {
    var t = themePref(), opts = [['light', 'Terang'], ['dark', 'Gelap'], ['auto', 'Ikuti sistem HP/Laptop']];
    return '<div class="card card-pad no-collapse theme-card" style="margin-top:16px"><h4 class="section-title">Tampilan (Dark Mode)</h4>' +
      '<p class="muted small" style="margin-top:0">Pilih tema website. Berlaku di browser/perangkat ini saja dan langsung diterapkan. Dokumen PDF tetap putih seperti aslinya.</p>' +
      '<div class="theme-opts">' + opts.map(function (o) {
        return '<button type="button" class="theme-opt' + (t === o[0] ? ' on' : '') + '" data-act="set-theme" data-theme-v="' + o[0] + '" aria-pressed="' + (t === o[0]) + '"><span class="sw ' + o[0] + '"></span>' + o[1] + '</button>';
      }).join('') + '</div></div>';
  }

  // ================= Halaman: Pengaturan =================
  function renderSettings() {
    var st = S.settings, owner = isOwner();
    if (!canWarehouse()) {
      view.innerHTML = '<div class="card card-pad toolbar"><div><div class="small muted">Masuk sebagai</div><b style="font-size:16px">' + esc(S.user.name) + '</b> ' + roleBadge(S.user.role) + '</div><span class="spacer"></span><button class="btn" data-act="logout">Keluar</button></div>' + themeCard() +
        '<div class="card card-pad" style="margin-top:16px"><h4 class="section-title">Koneksi publikasi</h4>' + (S.sharedTok ? '<span class="badge ok">Aktif</span> <span class="small muted">Reservasi &amp; perubahan langsung tersimpan untuk semua pengguna.</span>'
          : '<span class="badge warn">Belum aktif</span> <span class="small muted">Minta Owner Utama mengatur akses Anda (Pengaturan → Pengguna, isi password Anda) lalu login ulang.</span>') + '</div>' +
        (canAdminFleet() ? fleet().masterCard() : '');
      return;
    }
    var years = [];
    var y0 = S.idx ? S.idx.dataYear : new Date().getFullYear();
    for (var y = y0; y >= y0 - 5; y--) years.push(y);
    var rows = st.fields.map(function (f, i) {
      return '<tr' + (f.main || f.home ? ' class="in-cart"' : '') + '><td class="c"><input type="radio" name="home" data-home="' + i + '"' + (f.home ? ' checked' : '') + '></td>' +
        '<td class="c"><input type="checkbox" data-fmain="' + i + '"' + (f.main || f.home ? ' checked' : '') + (f.home ? ' disabled' : '') + '></td>' +
        '<td><input class="input sm" style="width:90px" data-fzone="' + i + '" value="' + esc(f.zone || '') + '"></td>' +
        '<td><input class="input sm" data-fname="' + i + '" value="' + esc(f.name) + '"></td>' +
        '<td><input class="input sm mono" style="width:100%" data-fplants="' + i + '" value="' + esc(f.plants.join(', ')) + '"></td>' +
        '<td><button class="icon-btn" data-act="del-field" data-i="' + i + '">' + ICON.trash + '</button></td></tr>';
    }).join('');
    var known = S.idx ? S.idx.plantsAll.join(', ') : '-';
    var userRows = S.users.map(function (u) {
      var me = u.id === S.user.id;
      var warn = Vault.hasAdminKey(u.role, u.perms) && u.role !== 'owner' && !u.ak ? ' <span class="badge warn" title="Atur ulang dengan password agar bisa publikasi">belum bisa publikasi</span>' : '';
      var ctl = me || u.role === 'owner' ? '' :
        '<select class="select sm" data-role>' + ['viewer', 'receiving', 'coowner', 'angkutan', 'lihat', 'custom'].map(function (r) { return '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + roleLabel(r) + '</option>'; }).join('') + '</select>' +
        '<input class="input sm" data-rpw type="password" placeholder="Password orang tsb (wajib)" autocomplete="new-password" style="width:200px">' +
        '<button class="btn sm" data-act="set-role" data-id="' + esc(u.id) + '">Simpan</button>' +
        '<button class="btn sm danger" data-act="del-user" data-id="' + esc(u.id) + '">' + ICON.trash + '</button>';
      return '<tr><td><b>' + esc(u.name) + '</b>' + (me ? ' <span class="badge ro">Anda</span>' : '') + '</td><td>' + roleBadge(u.role, u) + warn + '</td>' +
        '<td class="right"><div class="toolbar" style="justify-content:flex-end">' + ctl + '</div>' +
        (ctl ? '<div class="perm-box"' + (u.role === 'custom' ? '' : ' hidden') + '><div class="small muted" style="margin:6px 0 2px;text-align:left">Akses peran Custom:</div>' + permsHtml('data-perm', u.perms) + '</div>' : '') + '</td></tr>';
    }).join('');
    var tok = Store.load('ghToken'), adm = localVal('admin') || window.MW_ADMIN, shared = !!(adm && adm.tok && S.adminKey);
    var main = isMainOwner();
    var coHtml = owner && !main ?
      '<div class="card card-pad" style="margin-top:16px"><h4 class="section-title">Koneksi GitHub</h4><div class="toolbar">' +
      (S.sharedTok ? '<span class="badge ok">Terhubung lewat token Owner Utama</span><span class="small muted">Upload &amp; perubahan Anda langsung dipublikasikan.</span>'
        : '<span class="badge warn">Belum bisa publikasi</span><span class="small muted">Minta Owner Utama mengatur akses Co-Owner Anda (Pengaturan → Pengguna) lalu login ulang.</span>') + '</div></div>' : '';
    var ownerHtml = !main ? coHtml :
      '<div class="card card-pad" style="margin-top:16px"><h4 class="section-title">Pengguna &amp; Login</h4>' +
      '<div class="table-wrap"><table class="grid"><thead><tr><th>Username</th><th>Peran</th><th></th></tr></thead><tbody>' + userRows + '</tbody></table></div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px;margin-top:14px">' +
      '<div><div style="font-weight:700;margin-bottom:6px">Tambah pengguna</div><div class="toolbar">' +
      '<input class="input sm" id="nuName" placeholder="Username" autocomplete="off">' +
      '<input class="input sm" id="nuPw" type="password" placeholder="Password" autocomplete="new-password">' +
      '<select class="select sm" id="nuRole"><option value="viewer">Warehouse (material &amp; Call Order)</option><option value="receiving">Receiving (register, BASTB/LHPB — edit &amp; hapus)</option><option value="coowner">Co-Owner (semua menu, upload &amp; ubah data)</option><option value="angkutan">Angkutan (jadwal angkutan berat &amp; monitoring kontrak angber)</option><option value="lihat">Viewer (hanya melihat semua menu &amp; riwayat, tanpa Pengaturan)</option><option value="custom">Custom (pilih akses sendiri — centang di bawah)</option></select>' +
      '<button class="btn sm primary" data-act="add-user">Tambah</button></div>' +
      '<div class="perm-box" id="nuPerms" hidden><div class="small muted" style="margin:8px 0 2px">Centang akses untuk peran <b>Custom</b>:</div>' + permsHtml('data-nperm', ['up_stock', 'up_oa']) + '</div></div>' +
      '<div><div style="font-weight:700;margin-bottom:6px">Ganti password saya</div><div class="toolbar">' +
      '<input class="input sm" id="cpPw" type="password" placeholder="Password baru" autocomplete="new-password">' +
      '<input class="input sm" id="cpPw2" type="password" placeholder="Ulangi password baru" autocomplete="new-password">' +
      '<button class="btn sm primary" data-act="change-pw">Simpan</button></div></div></div>' +
      '<div class="small muted" style="margin-top:10px"><b>Custom</b>: dasar Viewer + akses yang Anda centang (mis. upload ZMB52 &amp; ME2M saja). Ubah centang cukup klik Simpan tanpa password, kecuali akun tsb baru pertama kali diberi akses simpan/upload. <b>Owner Utama</b>: atur token GitHub &amp; pengguna. <b>Co-Owner</b>: upload data SAP, pilih versi data, kelola order/dokumen/foto/sinonim — publikasi memakai token Owner Utama. <b>Warehouse</b>: material, kontrak, Call Order, ajukan Pass Keluar, Register, Penerimaan Material &amp; Pengembalian Material/Penitipan DC (tanpa edit/hapus), Reservasi Armada. <b>Receiving</b>: seperti Warehouse + edit &amp; hapus Register, Penerimaan Material &amp; Pengembalian Material/Penitipan DC. <b>Angkutan</b>: hanya Reservasi &amp; Riwayat Armada (isi, edit &amp; master armada). Untuk Co-Owner/Angkutan, isi password orang tersebut (lama atau baru) agar akses publikasinya terkunci untuk dia.</div></div>' +
      '<div class="card card-pad" style="margin-top:16px"><h4 class="section-title">Koneksi GitHub</h4><p class="muted small" style="margin-top:0">Agar upload &amp; perubahan langsung tampil untuk semua pengguna.</p>' +
      (S.tokenBad ? '<div class="pending-banner card card-pad" style="display:block;margin:0 0 10px"><b style="color:var(--bad)">Token GitHub sudah tidak berlaku (kedaluwarsa/dicabut).</b><div class="small">Semua akun (Angkutan, Warehouse, Receiving, Co-Owner) belum bisa menyimpan. Buat token baru dengan langkah di bawah, tempel, lalu klik <b>Simpan &amp; Tes</b>. Token baru otomatis dibagikan ke semua akun, jadi tidak perlu atur ulang password siapa pun. Saat membuat token, pilih <b>Expiration</b> yang panjang (mis. 1 tahun) agar tidak cepat habis.</div></div>' : '') +
      '<div class="toolbar" style="margin-bottom:10px"><span>Status:</span>' + (tok ? '<span class="badge ok">Terhubung ke ' + esc(ghRepo()) + '</span>' : '<span class="badge warn">Belum terhubung</span>') + '</div>' +
      '<ol class="steps small"><li>Buka <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub › Fine-grained token baru</a> (login sebagai pemilik repo).</li>' +
      '<li>Isi <b>Token name</b> bebas (mis. "Material Warehouse"), <b>Expiration</b> sesuai kebutuhan (mis. 1 tahun).</li>' +
      '<li><b>Repository access</b> → <i>Only select repositories</i> → pilih <b>' + esc(ghRepo().split('/')[1]) + '</b>.</li>' +
      '<li><b>Permissions › Repository permissions › Contents</b> → <b>Read and write</b>.</li>' +
      '<li>Klik <b>Generate token</b>, salin token (diawali <span class="mono">github_pat_</span>), tempel di bawah lalu klik <b>Simpan &amp; Tes</b>.</li></ol>' +
      '<div class="toolbar" style="margin-top:8px"><input class="input sm mono" id="ghRepo" style="width:240px" value="' + esc(ghRepo()) + '" title="owner/nama-repo">' +
      '<input class="input sm mono masked" id="ghTok" type="text" name="gh-token-' + Date.now() + '" style="flex:1;min-width:260px" placeholder="' + (tok ? 'Token tersimpan — isi untuk mengganti' : 'github_pat_…') + '" autocomplete="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore>' +
      '<button class="btn sm primary" data-act="gh-save">Simpan &amp; Tes</button>' + (tok ? '<button class="btn sm danger" data-act="gh-remove">Putuskan</button>' : '') + '</div>' +
      '<div class="small muted" style="margin-top:8px">Hanya <b>Owner Utama</b> yang mengisi token. Token hanya punya akses ke repo tersebut.</div>' +
      (tok ? '<div class="share-box"><b>Akses Co-Owner</b> — ' + (shared ? '<span class="badge ok">Token sudah dibagikan (terenkripsi)</span> Co-Owner bisa upload &amp; publikasi tanpa melihat token.'
        : '<span class="badge warn">Belum dibagikan</span> Isi password Anda sekali untuk mengunci token secara terenkripsi agar Co-Owner bisa publikasi.') +
        (shared ? '' : '<div class="toolbar" style="margin-top:8px"><input class="input sm" id="shPw" type="password" placeholder="Password login Anda" autocomplete="current-password"><button class="btn sm primary" data-act="gh-share">Bagikan ke Co-Owner</button></div>') + '</div>' : '') +
      '</div>';
    view.innerHTML =
      '<div class="card card-pad toolbar"><div><div class="small muted">Masuk sebagai</div><b style="font-size:16px">' + esc(S.user.name) + '</b> ' + roleBadge(S.user.role) + '</div><span class="spacer"></span><button class="btn" data-act="logout">Keluar</button></div>' + themeCard() +
      ownerHtml + (isOwner() ? activityCard() + tgMod().card() : '') + (isOwner() ? passMod().signCard() : '') + (canAdminFleet() ? fleet().masterCard() : '') + (isOwner() ? heroCard() : '') + synCard() + menuMod().card() +
      '<div class="card card-pad" style="margin-top:16px"><h4 class="section-title">Field &amp; Kode Plant</h4>' +
      '<p class="muted small" style="margin-top:0">Field "Home" = field Anda (stok utama & pemakaian). Centang "Kolom utama" agar field tampil sebagai kolom di Cari Material (default: Lirik, Jambi, Pangkalan Susu). Field lain dicek lewat tombol <b>Cek field lain</b>. Satu field boleh punya beberapa plant, pisahkan dengan koma. Pengaturan ini berlaku di browser ini.</p>' +
      '<div class="table-wrap"><table class="grid"><thead><tr><th class="c">Home</th><th class="c">Kolom utama</th><th>Zona</th><th>Nama Field</th><th>Kode Plant</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="toolbar" style="margin-top:10px"><button class="btn sm" data-act="add-field">+ Tambah Field</button><span class="small muted">Plant di data saat ini: <span class="mono">' + esc(known) + '</span></span></div></div>' +
      '<div class="card card-pad" style="margin-top:16px"><h4 class="section-title">Saran qty &amp; kolom History</h4><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px">' +
      '<label><div class="small muted" style="font-weight:700;margin-bottom:4px">Saran qty: cover berapa bulan?</div><input class="input" type="number" min="1" max="24" id="setCover" value="' + esc(st.coverMonths) + '"><div class="small muted" style="margin-top:4px">Saran = pemakaian/bulan (60% rata-rata 3 bln terakhir + 40% rata-rata 12 bln) × (cover + lead time) − stok ' + esc(homeName()) + '</div></label>' +
      '<label><div class="small muted" style="font-weight:700;margin-bottom:4px">Lead time RO (bulan)</div><input class="input" type="number" min="0" max="12" step="0.5" id="setLead" value="' + esc(st.leadMonths != null ? st.leadMonths : 1) + '"><div class="small muted" style="margin-top:4px">Perkiraan waktu dari Call RO sampai barang tiba di gudang</div></label>' +
      '<label><div class="small muted" style="font-weight:700;margin-bottom:4px">Tahun kolom "History"</div><select class="select" id="setHist"><option value="">Otomatis (tahun lalu)</option>' + years.map(function (y) { return '<option' + (+st.historyYear === y ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select></label></div></div>' +
      (canReceiving() ? '<div class="card card-pad" style="margin-top:16px"><h4 class="section-title">History hapus data</h4><p class="muted small" style="margin-top:0">Catatan siapa yang menghapus data apa &amp; kapan — Register, Penerimaan Material, Pengembalian Material &amp; Penitipan DC, Pass Keluar, Reservasi Armada, Riwayat Order, Dokumen, Foto, Pengguna. Data yang diedit cukup ditandai "Last edit" di masing-masing tabel.</p><button class="btn sm primary" data-act="audit-open">Lihat history hapus</button></div>' : '') +
      '<div class="toolbar" style="margin-top:16px"><button class="btn primary" data-act="save-settings">Simpan Pengaturan</button><button class="btn" data-act="reset-settings">Kembalikan default</button><span class="spacer"></span><button class="btn danger" data-act="wipe">' + ICON.trash + ' Kosongkan Call Order &amp; cache browser</button></div>';
    collapseSettings(view);
    if (isOwner()) passMod().fillSignCard();
    if (isOwner()) fillActivity();
    if (isOwner()) tgMod().fill();
  }
  // Pengaturan ringkas: setiap kartu (kecuali akun) jadi bagian buka-tutup; status buka diingat di browser
  function collapseSettings(root) {
    var open = Store.load('setOpen', {}) || {};
    Array.prototype.slice.call(root.children).forEach(function (card, i) {
      if (i === 0 || !card.classList.contains('card') || card.classList.contains('no-collapse')) return;
      var h = card.querySelector('h4.section-title');
      if (!h || h.parentNode !== card) return;
      var key = h.textContent.trim(), d = document.createElement('details'), sm = document.createElement('summary'), body = document.createElement('div');
      d.className = 'card set-sec'; if (card.id) d.id = card.id;
      if (open[key]) d.open = true;
      sm.innerHTML = '<span class="set-t">' + h.innerHTML + '</span><span class="set-chev" aria-hidden="true"></span>';
      h.remove();
      body.className = 'set-body';
      while (card.firstChild) body.appendChild(card.firstChild);
      d.appendChild(sm); d.appendChild(body);
      d.addEventListener('toggle', function () { var o = Store.load('setOpen', {}) || {}; o[key] = d.open; Store.save('setOpen', o); });
      card.replaceWith(d);
    });
  }
  function heroCard() {
    var list = heroList();
    return '<div class="card card-pad" style="margin-top:16px"><h4 class="section-title">Foto halaman login</h4>' +
      '<p class="muted small" style="margin-top:0">Foto tampil sebagai slideshow (berganti tiap 7 detik, efek zoom pelan) di halaman login. Maks. 6 foto, otomatis diperkecil ke lebar 1920px. Disarankan foto landscape resolusi tinggi. Tanpa foto, halaman login memakai ilustrasi.</p>' +
      (list.length ? '<div class="hero-thumbs">' + list.map(function (p) {
        return '<div class="hero-thumb" style="background-image:url(\'' + heroSrc(p) + '\')"><button class="icon-btn" data-act="hero-del" data-path="' + esc(heroPath(p)) + '" title="Hapus foto">' + ICON.trash + '</button></div>';
      }).join('') + '</div>' : '') +
      '<div class="toolbar" style="margin-top:10px"><input type="file" id="heroFile" accept="image/*" multiple class="input sm"><button class="btn sm primary" data-act="hero-upload">' + ICON.upload + ' Upload foto</button>' +
      (list.length ? '<button class="btn sm" data-act="hero-preview">Lihat halaman login</button>' : '') + '</div></div>';
  }
  function synCard() {
    var custom = customSynonyms(), learned = S.learnedSyn || [], builtin = window.MW_SYNONYMS_BUILTIN || [];
    var txt = custom.map(function (g) { return g.join(' = '); }).join('\n');
    return '<div class="card card-pad" style="margin-top:16px"><h4 class="section-title">Sinonim pencarian</h4>' +
      '<p class="muted small" style="margin-top:0">Saat mencari, istilah dalam satu kelompok dianggap sama — contoh mencari <b>KCL</b> juga menampilkan <b>POTASSIUM CHLORIDE</b>, mencari <b>majun</b> juga menampilkan <b>COTTON WASTE</b> &amp; <b>WIPING RAG</b>. ' +
      'Sudah ada <b>' + builtin.length + '</b> kelompok bawaan (Indonesia ↔ Inggris ↔ rumus kimia) dan <b>' + learned.length + '</b> kelompok yang dipelajari otomatis dari deskripsi SAP' +
      (learned.length ? ' (mis. ' + esc(learned.slice(0, 3).map(function (g) { return g[0] + ' = ' + g[1]; }).join('; ')) + ')' : '') + '.</p>' +
      (isOwner()
        ? '<div style="font-weight:700;margin-bottom:6px">Sinonim tambahan (berlaku untuk semua pengguna)</div>' +
          '<textarea class="input mono" id="synText" rows="6" style="width:100%;font-size:13px" placeholder="Satu kelompok per baris, pisahkan dengan =&#10;contoh:&#10;MAJUN = KAIN LAP = COTTON WASTE&#10;KCL = POTASSIUM CHLORIDE">' + esc(txt) + '</textarea>' +
          '<div class="toolbar" style="margin-top:8px"><button class="btn sm primary" data-act="save-syn">Simpan sinonim</button><span class="small muted">Satu baris = satu kelompok. Pisahkan istilah dengan tanda <span class="mono">=</span></span></div>'
        : (custom.length ? '<div class="small"><b>Sinonim tambahan dari Owner:</b><br>' + custom.map(function (g) { return esc(g.join(' = ')); }).join('<br>') + '</div>' : '')) +
      '<details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:700;color:var(--brand)">Lihat daftar sinonim bawaan &amp; otomatis</summary><div class="small mono" style="margin-top:8px;line-height:1.7;max-height:260px;overflow:auto">' +
      builtin.concat(learned).map(function (g) { return esc(g.join(' = ')); }).join('<br>') + '</div></details></div>';
  }
  function readSettingsForm() {
    var st = clone(S.settings);
    st.fields.forEach(function (f, i) {
      var n = $('[data-fname="' + i + '"]'), p = $('[data-fplants="' + i + '"]'), h = $('[data-home="' + i + '"]');
      var mn = $('[data-fmain="' + i + '"]'), z = $('[data-fzone="' + i + '"]');
      if (mn) f.main = mn.checked;
      if (z) f.zone = z.value.trim();
      if (n) f.name = n.value.trim() || f.name;
      if (p) f.plants = p.value.toUpperCase().split(/[\s,;\/]+/).filter(Boolean);
      if (h) f.home = h.checked;
    });
    var c = $('#setCover'); if (c) st.coverMonths = Math.max(1, +c.value || 3);
    var ld = $('#setLead'); if (ld) st.leadMonths = Math.max(0, +ld.value || 0);
    var hy = $('#setHist'); if (hy) st.historyYear = hy.value ? +hy.value : null;
    return st;
  }

  // ================= Data: load, upload, rebuild =================
  // ---------- Material to material (mvt 309): KIMAP lama digabung ke KIMAP baru ----------
  // Pasangan dibaca dari detail MB51: dalam satu Material Doc. mvt 309, material yang qty-nya minus = KIMAP lama, yang plus = KIMAP baru.
  function m2mFromDet(det) {
    var docs = {}, vote = {};
    Object.keys((det && det.m) || {}).forEach(function (m) {
      det.m[m].forEach(function (r) { if (+r[3] === 309 && r[6]) (docs[r[6]] || (docs[r[6]] = [])).push({ m: m, q: +r[4] || 0 }); });
    });
    Object.keys(docs).forEach(function (d) {
      var L = docs[d], src = L.filter(function (x) { return x.q < 0; }), dst = L.filter(function (x) { return x.q > 0; });
      src.forEach(function (a) {
        var t = dst.filter(function (b) { return b.m !== a.m && Math.abs(b.q + a.q) < 1e-6; })[0] || (src.length === 1 ? dst.filter(function (b) { return b.m !== a.m; }).sort(function (x, y) { return y.q - x.q; })[0] : null);
        if (!t) return;
        var v = vote[a.m] || (vote[a.m] = {}); v[t.m] = (v[t.m] || 0) + Math.abs(a.q);
      });
    });
    var out = {};
    Object.keys(vote).forEach(function (o) { var v = vote[o]; out[o] = Object.keys(v).sort(function (a, b) { return v[b] - v[a]; })[0]; });
    Object.keys(out).forEach(function (o) { if (out[out[o]] === o) { delete out[o]; } });
    return out;
  }
  function applyM2M(map) {
    var M = window.ROP_MASTER || (window.ROP_MASTER = { sb: {}, kimap: {} }), K = M.kimap || (M.kimap = {});
    var fin = function (c) { var seen = {}; while (K[c] && !seen[c]) { seen[c] = 1; c = K[c]; } return c; };
    Object.keys(map || {}).forEach(function (o) {
      if (K[o]) return;
      var n = fin(map[o]); if (n === o) return;
      K[o] = n;
      Object.keys(K).forEach(function (x) { if (K[x] === o) K[x] = n; });
    });
  }
  async function refreshM2M() {
    try {
      var v = Vault.activeVersion(S.man, 'mb51'); if (!v || !v.info || !v.info.det) return;
      var det = await loadDet(); if (!det) return;
      var map = m2mFromDet(det), js = JSON.stringify(map);
      if (js === JSON.stringify(S.m2m || {})) return;
      S.m2m = map; try { Store.save('m2m', map); } catch (e) {}
      rebuild(); try { render(); } catch (e) {}
    } catch (e) { console.warn('m2m', e); }
  }
  function rebuild() {
    applyM2M(S.m2m);
    S.idx = Model.build(S.ds, S.settings);
    S.learnedSyn = Search.learn(S.idx.list.map(function (o) { return o.d; }));
    Search.setSynonyms((window.MW_SYNONYMS_BUILTIN || []).concat(customSynonyms(), S.learnedSyn));
  }
  function customSynonyms() { return localVal('synonyms') || window.MW_SYNONYMS || []; }
  function parseSynText(txt) {
    return String(txt || '').split('\n').map(function (line) {
      return line.split(/[=;|]/).map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);
    }).filter(function (g) { return g.length > 1; });
  }
  async function saveSynonyms(groups) {
    window.MW_SYNONYMS = groups;
    var file = '/* Sinonim pencarian tambahan (diisi Owner). Satu kelompok = istilah yang dianggap sama. */\nwindow.MW_SYNONYMS = ' + JSON.stringify(groups, null, 1) + ';\n';
    await queuePending({ files: { 'data/synonyms.js': file }, deletes: [] }, ['sinonim pencarian'], null, null, { synonyms: groups });
    rebuild();
    if (await canPublish()) await publish();
    else { toast('Sinonim disimpan di browser ini — publikasikan setelah GitHub terhubung'); render(); }
  }
  function parseInWorker(buf, name, lm) {
    function main() {
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          try { resolve(Parser.parseFile(XLSX, buf, name, lm)); } catch (e) { reject(e); }
        }, 60);
      });
    }
    if (location.protocol === 'file:' || typeof Worker === 'undefined') return main();
    return new Promise(function (resolve, reject) {
      var w;
      try { w = new Worker('js/worker.js?v=' + APP_VERSION); } catch (e) { main().then(resolve, reject); return; }
      w.onmessage = function (e) { w.terminate(); if (e.data.ok) resolve(e.data.res); else reject(new Error(e.data.error)); };
      w.onerror = function (e) { e.preventDefault(); w.terminate(); main().then(resolve, reject); };
      w.postMessage({ buf: buf, name: name, lastModified: lm });
    });
  }
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { s.remove(); resolve(); };
      s.onerror = function () { s.remove(); reject(new Error('Gagal memuat ' + src)); };
      document.head.appendChild(s);
    });
  }

  // Owner: upload Excel -> versi baru (terenkripsi) -> publikasi
  async function handleFiles(files) {
    files = Array.prototype.slice.call(files || []);
    if (!files.length) return;
    if (!canUploadAny()) { toast('Akun ini tidak punya akses upload data', true); return; }
    var parsed = [], log = [];
    // File KK Logistik (WPNB) → rencana kerja Monitoring WPNB, bukan data SAP
    var wlog = [], rest = [];
    for (var wi = 0; wi < files.length; wi++) {
      var wf = files[wi], isW = false, wbuf = null;
      if (/\.xls[xm]?$/i.test(wf.name)) {
        try { wbuf = await wf.arrayBuffer(); isW = WpnbPlan.isPlanBook(XLSX.read(new Uint8Array(wbuf), { type: 'array', bookSheets: true }).SheetNames, wf.name); } catch (e) { isW = false; }
      }
      if (!isW) { rest.push(wf); continue; }
      if (!canUp('wpnb')) { wlog.push('✗ ' + wf.name + ': akun ini tidak punya akses upload KK WPNB'); continue; }
      loading('Membaca rencana kerja WPNB dari ' + wf.name + '…');
      try {
        var wr = await wpnbMod().importFile(wf, wbuf);
        wlog.push('✓ ' + wf.name + ' → rencana kerja WPNB ' + wr.year + (wr.replaced ? ' (menggantikan rencana ' + wr.year + ' sebelumnya)' : '') + ': ' + wr.progs + ' RK, ' + wr.items + ' item, total Rp ' + nf0.format(Math.round(wr.total)) +
          (wr.notes.length ? '\n   ⚠ ' + wr.notes.join('\n   ⚠ ') : '') + '\n   Laporan realisasi yang sudah ada tidak berubah. Lihat di menu Monitoring WPNB.');
        toast('Rencana kerja WPNB ' + wr.year + ' tersimpan');
      } catch (e) { wlog.push('✗ ' + wf.name + ' (WPNB): ' + e.message); }
    }
    loading(false);
    if (wlog.length) { S.lastLog = wlog.join('\n'); S.wpnbChecked = 0; }
    files = rest;
    // File MC.9 (nilai persediaan) & Produksi BOE → Dashboard TOR & MP/P (data/tor.js), bukan data SAP stok
    var tMc = [], tBoe = {}, tTor = null, tlog = [], rest2 = [], now0 = new Date();
    var prevYM = TorData.ymAdd(now0.getFullYear() + '-' + ('0' + (now0.getMonth() + 1)).slice(-2), -1);
    for (var ti = 0; ti < files.length; ti++) {
      var tf = files[ti], kind = null, tbuf = null, twb0 = null;
      if (/\.txt$/i.test(tf.name)) {
        try {
          var ttxt = TorData.decodeTxt(await tf.arrayBuffer());
          if (/ValSt(oc)?c?kVal|ValStck(Iss|Rec)Val/i.test(ttxt.slice(0, 4000))) { twb0 = TorData.txtToWB(XLSX, ttxt); kind = TorData.isMC9(XLSX, twb0) ? 'mc9' : null; }
        } catch (e) { kind = null; }
      } else if (/\.(xls[xm]?|csv)$/i.test(tf.name)) {
        try {
          tbuf = await tf.arrayBuffer();
          var head = XLSX.read(new Uint8Array(tbuf), { type: 'array', sheetRows: 60 });
          kind = TorData.isTorBook(XLSX, head) ? 'tor' : TorData.isMC9(XLSX, head) ? 'mc9' : TorData.isProd(XLSX, head) ? 'boe' : null;
        } catch (e) { kind = null; }
      }
      if (!kind) { rest2.push(tf); continue; }
      if (!canUp('tor')) { tlog.push('✗ ' + tf.name + ': akun ini tidak punya akses upload MC.9 / produksi BOE'); continue; }
      loading('Membaca ' + (kind === 'mc9' ? 'MC.9' : kind === 'tor' ? 'data TOR' : 'produksi BOE') + ' dari ' + tf.name + '…');
      try {
        var twb = twb0 || XLSX.read(new Uint8Array(tbuf), { type: 'array', cellDates: true });
        if (kind === 'tor') {
          var tb = TorData.parseTorBook(XLSX, twb), tk = Object.keys(tb).sort();
          if (!tk.length) throw new Error('baris bulan di sheet TOR tidak terbaca');
          tTor = tTor || {}; tk.forEach(function (k) { tTor[k] = tb[k]; });
          tlog.push('✓ ' + tf.name + ' → data TOR ' + tk.length + ' bulan (' + BULAN[+tk[0].slice(5) - 1].slice(0, 3) + ' ' + tk[0].slice(0, 4) + ' – ' + BULAN[+tk[tk.length - 1].slice(5) - 1].slice(0, 3) + ' ' + tk[tk.length - 1].slice(0, 4) + '); bulan yang sama ditimpa, produksi BOE yang sudah ada tetap.');
        } else if (kind === 'mc9') {
          var rows = TorData.parseMC9(XLSX, twb, tf.name, prevYM);
          if (!rows.length) throw new Error('kolom ValStockValue / ValStckIssValue tidak terbaca');
          rows.forEach(function (x) {
            tMc.push(x);
            tlog.push('✓ ' + tf.name + ' → TOR & MP/P ' + BULAN[+x.ym.slice(5) - 1] + ' ' + x.ym.slice(0, 4) + ' (MC.9): stok akhir Rp ' + nf0.format(Math.round(x.stock)) + ', issued Rp ' + nf0.format(Math.round(x.iss)) + (x.hasRec ? ', received Rp ' + nf0.format(Math.round(x.rec)) : '') + ' · ' + x.n + ' material' +
              (x.chk === true ? ' · cocok dengan baris Total' : x.chk === false ? '\n   ⚠ jumlah per material tidak sama dengan baris Total — cek apakah export terpotong' : '') +
              (x.guessed ? '\n   ⚠ bulan tidak ada di nama file → dianggap ' + BULAN[+x.ym.slice(5) - 1] + ' ' + x.ym.slice(0, 4) + '. Kalau salah, ganti nama file jadi MC9_MM.YYYY lalu upload ulang.' : ''));
          });
        } else {
          var px = TorData.parseProdEx(XLSX, twb, tf.name, prevYM), bm = px.map, bk = Object.keys(bm).sort();
          if (!bk.length) throw new Error('kolom BOE / BOEPD atau Minyak (BO) + Gas (MMSCF) tidak terbaca');
          bk.forEach(function (k) { tBoe[k] = bm[k]; });
          tlog.push('✓ ' + tf.name + ' → produksi ' + bk.length + ' bulan (' + px.basis + '):\n   ' + bk.map(function (k) { return BULAN[+k.slice(5) - 1].slice(0, 3) + ' ' + k.slice(0, 4) + ' ' + nf0.format(Math.round(bm[k])) + ' BOE'; }).join(' · ') +
            (px.skipped.length ? '\n   – dilewati (bulan belum lengkap): ' + px.skipped.join(', ') : ''));
        }
      } catch (e) { tlog.push('✗ ' + tf.name + ' (TOR & MP/P): ' + e.message); }
    }
    if (tMc.length || Object.keys(tBoe).length || tTor) {
      loading('Menyimpan data TOR & MP/P…');
      try {
        var who = S.user ? S.user.name : '';
        await passMod().atomic('data/tor.js', 'MW_TOR', 'Dashboard TOR & MP/P', function (cur) {
          var D = TorData.merge(tTor ? TorData.mergeTor(cur, tTor) : cur, tMc, tBoe); D._meta = { by: who, at: new Date().toISOString() }; return D;
        }, 'TOR & MP/P: upload ' + (tTor ? 'data TOR ' : '') + (tMc.length ? 'MC.9 ' : '') + (Object.keys(tBoe).length ? 'produksi BOE' : '') + ' (' + who + ')');
        torMod().reset(); S.torInfo = null;
        tlog.push('   Lihat hasilnya di menu TOR & MP/P Persediaan.');
        toast('Data TOR & MP/P tersimpan');
      } catch (e) { tlog.push('✗ Gagal menyimpan data TOR & MP/P: ' + e.message); }
    }
    loading(false);
    if (tlog.length) { wlog = wlog.concat(tlog); S.lastLog = wlog.join('\n'); }
    files = rest2;
    if (!files.length) { render(); return; }
    log = wlog.slice();
    try {
      for (var i = 0; i < files.length; i++) {
        var f = files[i];
        loading('Membaca ' + f.name + ' (' + (i + 1) + '/' + files.length + ')… file MB51 besar bisa ±10–20 detik');
        try {
          var buf = await f.arrayBuffer();
          parsed.push(await parseInWorker(buf, f.name, f.lastModified));
        } catch (e) {
          log.push('✗ ' + f.name + ': ' + e.message);
        }
      }
      if (!parsed.length) { S.lastLog = log.join('\n'); return; }
      parsed.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      var ds = clone(S.ds), touched = {};
      // detail transaksi MB51 versi aktif ikut digabung (untuk Analisa Material)
      if (parsed.some(function (p) { return p.parts.some(function (pt) { return pt.type === 'mb51'; }); })) {
        try { ds.mb51det = clone((await loadDet()) || { m: {}, mt: {}, min: null, max: null, rows: 0 }); } catch (e) { ds.mb51det = { m: {}, mt: {}, min: null, max: null, rows: 0 }; }
      }
      // akun Custom: hanya jenis data yang diizinkan
      parsed = parsed.filter(function (p) {
        var t0 = function (pt) { return pt.type === 'me3n' ? 'oa' : pt.type === 'mb52' ? 'stock' : pt.type; };
        var bad = p.parts.filter(function (pt) { return !canUp(t0(pt)); });
        if (!bad.length) return true;
        log.push('✗ ' + p.name + ': akun ini tidak punya akses upload ' + bad.map(function (pt) { return TYPE_SHORT[t0(pt)] || t0(pt); }).join(', '));
        return false;
      });
      if (!parsed.length) { S.lastLog = log.join('\n'); loading(false); render(); return; }
      parsed.forEach(function (p) {
        var notes = Model.ingest(ds, p, S.settings);
        log.push('✓ ' + p.name + ' (tanggal data ' + p.date + ')\n   ' + notes.join('\n   '));
        p.parts.forEach(function (pt) {
          if (pt.changed === false) { log.push('   ↳ tidak ada perubahan stok → tidak dibuat versi baru'); return; }
          var t = pt.type === 'me3n' ? 'oa' : pt.type === 'mb52' ? 'stock' : pt.type === 'z7' ? 'z7' : pt.type === 'zen' ? 'zen' : pt.type === 'mb25' ? 'mb25' : pt.type === 'pass' ? 'pass' : pt.type === 'rkm' ? 'rkm' : 'mb51';
          var x = touched[t] || (touched[t] = { date: p.date, files: [] });
          if (p.date > x.date) x.date = p.date;
          if (x.files.indexOf(p.name) < 0) x.files.push(p.name);
        });
      });
      if (/⚠/.test(log.join('\n'))) toast('⚠ Ada peringatan pada file yang diupload — baca catatan upload di halaman Upload Database sebelum dipublikasikan', true);
      loading('Mengenkripsi & menyimpan versi data…');
      var man = clone(S.man), changes = { files: {}, deletes: [], payloads: {} }, msgs = [];
      man.updatedAt = new Date().toISOString();
      for (var t in touched) {
        if (!ds[t]) continue;
        var id = t + '-' + touched[t].date + '-' + Date.now().toString(36);
        var payload = await Vault.encrypt(S.key, ds[t]);
        var info = Vault.summary(t, ds[t]), oldVers = (man.versions[t] || []).slice();
        if (t === 'mb51' && ds.mb51det && ds.mb51det.rows) info.det = ds.mb51det.rows;
        var removed = Vault.addVersion(man, t, {
          id: id, date: touched[t].date, uploadedAt: new Date().toISOString(), by: S.user.name,
          files: touched[t].files, info: info
        });
        changes.files[Vault.snapPath(id)] = Vault.snapFile(id, payload);
        changes.payloads[Vault.snapPath(id)] = payload;
        if (info.det) {
          var dpay = await Vault.encrypt(S.key, ds.mb51det);
          changes.files[Vault.snapPath(id + '-det')] = Vault.snapFile(id + '-det', dpay);
          changes.payloads[Vault.snapPath(id + '-det')] = dpay;
          S.det = { id: id, data: ds.mb51det };
          await Store.set('mb51det', S.det);
        }
        removed.forEach(function (rid) {
          changes.deletes.push(Vault.snapPath(rid));
          var ov = oldVers.filter(function (v) { return v.id === rid; })[0];
          if (ov && ov.info && ov.info.det) changes.deletes.push(Vault.snapPath(rid + '-det'));
          log.push('   ↳ versi lama dihapus: ' + rid);
        });
        await Store.set('ds-' + t, { id: id, data: ds[t] });
        msgs.push(TYPE_SHORT[t] + ' ' + ddmm(touched[t].date));
      }
      if (!msgs.length) { S.lastLog = log.join('\n'); toast('Tidak ada data baru — versi tidak berubah'); return; }
      changes.files['data/manifest.js'] = Vault.manifestFile(man);
      delete ds.mb51det;
      S.man = man; S.ds = ds;
      rebuild();
      await queuePending(changes, msgs, man);
      S.lastLog = log.join('\n');
      if (await canPublish()) { await publish(); tgCheck(true); setTimeout(refreshM2M, 1500); }
      else toast('Data tersimpan di browser ini. Hubungkan GitHub di Pengaturan agar tampil untuk semua pengguna.');
    } catch (e) {
      console.error(e);
      toast('Gagal memproses: ' + e.message, true);
    } finally {
      loading(false);
      render();
    }
  }

  // Owner memilih versi data yang dipakai (dari maks. 3 versi)
  async function useVersion(type, id) {
    if (!isOwner()) return;
    var list = S.man.versions[type] || [], v = list.filter(function (x) { return x.id === id; })[0];
    if (!v) return;
    if (!confirm('Gunakan data ' + TYPE_SHORT[type] + ' tanggal ' + fmtDate(v.date) + ' untuk semua pengguna?')) return;
    var man = clone(S.man);
    man.active = man.active || {};
    if (list[0].id === id) delete man.active[type]; else man.active[type] = id;
    man.updatedAt = new Date().toISOString();
    S.man = man;
    await queuePending({ files: { 'data/manifest.js': Vault.manifestFile(man) }, deletes: [] }, ['pakai ' + TYPE_SHORT[type] + ' ' + ddmm(v.date)], man);
    try { await loadData(); } finally { loading(false); }
    toast('Data ' + TYPE_SHORT[type] + ' ' + fmtDate(v.date) + ' sekarang dipakai');
    if (await canPublish()) await publish();
    render();
  }

  // Perubahan yang belum/baru saja dipublikasikan (GitHub Pages perlu ±1–2 menit untuk tayang)
  function localPayload(path) {
    return (S.pending && S.pending.payloads[path]) || (S.recent && S.recent.payloads && S.recent.payloads[path]) || null;
  }
  function localVal(key) {
    if (S.pending && S.pending[key]) return S.pending[key];
    if (S.recent && S.recent[key]) return S.recent[key];
    return null;
  }
  async function rememberPublished(P) {
    var R = (await Store.get('recent')) || null;
    var merged = { at: Date.now(), payloads: Object.assign({}, R && Date.now() - R.at < RECENT_MS ? R.payloads : {}, P.payloads) };
    ['man', 'users', 'orders', 'docs', 'synonyms', 'hero', 'heroData', 'admin'].forEach(function (k) {
      if (P[k]) merged[k] = P[k];
      else if (R && Date.now() - R.at < RECENT_MS && R[k]) merged[k] = R[k];
    });
    S.recent = merged;
    await Store.set('recent', merged);
  }
  async function queuePending(changes, msgs, man, users, extra) {
    var P = S.pending || { files: {}, deletes: [], payloads: {}, msgs: [] };
    Object.keys(changes.files).forEach(function (path) {
      P.files[path] = changes.files[path];
      P.deletes = P.deletes.filter(function (d) { return d !== path; });
    });
    changes.deletes.forEach(function (path) {
      if (P.files[path]) delete P.files[path];
      else if (P.deletes.indexOf(path) < 0) P.deletes.push(path);
    });
    Object.assign(P.payloads, changes.payloads || {});
    Object.keys(P.payloads).forEach(function (path) { if (!P.files[path]) delete P.payloads[path]; });
    if (man) P.man = man;
    if (users) P.users = users;
    if (extra) Object.assign(P, extra);
    msgs.forEach(function (m) { if (P.msgs.indexOf(m) < 0) P.msgs.push(m); });
    S.pending = P;
    await Store.set('pending', P);
  }

  // ---------- GitHub ----------
  function ghRepo() {
    var saved = Store.load('ghRepo');
    if (saved) return saved;
    var h = location.hostname;
    if (/\.github\.io$/.test(h)) {
      var seg = location.pathname.split('/').filter(Boolean)[0];
      if (seg) return h.split('.')[0] + '/' + seg;
    }
    return DEFAULT_REPO;
  }
  async function gh(method, path, body, token) {
    var res = await fetch('https://api.github.com/repos/' + ghRepo() + path, {
      method: method,
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + (token || ghToken()), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: body ? JSON.stringify(body) : undefined
    });
    var data = res.status === 204 ? null : await res.json().catch(function () { return null; });
    if (res.status === 401) { tokenRejected(!!token); var e401 = new Error(TOKEN_BAD); e401.code = 401; throw e401; }
    if (!res.ok) throw new Error((data && data.message) || ('HTTP ' + res.status));
    return data;
  }
  // Token GitHub ditolak (kedaluwarsa / dicabut): data tetap dibaca dari website, simpan perlu token baru
  var TOKEN_BAD = 'Token GitHub website sudah tidak berlaku (kedaluwarsa/dicabut). Data tetap bisa dilihat, tapi belum bisa disimpan sampai Owner Utama memasang token baru di Pengaturan → Koneksi GitHub.';
  function tokenRejected(testing) {
    if (testing || S.tokenBad) return;
    S.tokenBad = true;
    toast(isMainOwner() ? 'Token GitHub sudah tidak berlaku. Buat token baru lalu tempel di Pengaturan → Koneksi GitHub.' : 'Penyimpanan ke server sedang terganggu (token GitHub kedaluwarsa). Data tetap bisa dilihat; mohon kabari Owner Utama.', true);
  }
  // Satu commit berisi semua file baru/diubah + file yang dihapus
  async function ghCommit(files, deletes, message) {
    var ref = await gh('GET', '/git/ref/heads/' + GH_BRANCH);
    var base = ref.object.sha;
    var commit = await gh('GET', '/git/commits/' + base);
    var tree = await gh('GET', '/git/trees/' + commit.tree.sha + '?recursive=1');
    var exists = {};
    tree.tree.forEach(function (e) { exists[e.path] = 1; });
    var entries = [];
    for (var path in files) {
      var f = files[path];
      var blob = await gh('POST', '/git/blobs', typeof f === 'string' ? { content: f, encoding: 'utf-8' } : { content: f.content, encoding: f.encoding || 'base64' });
      entries.push({ path: path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    deletes.forEach(function (p) { if (exists[p]) entries.push({ path: p, mode: '100644', type: 'blob', sha: null }); });
    var nt = await gh('POST', '/git/trees', { base_tree: commit.tree.sha, tree: entries });
    var nc = await gh('POST', '/git/commits', { message: message, tree: nt.sha, parents: [base] });
    await gh('PATCH', '/git/refs/heads/' + GH_BRANCH, { sha: nc.sha });
  }
  async function publish() {
    if (!S.pending) return;
    if (S.pending.stale) { toast('Perubahan lokal sudah kedaluwarsa — buang dulu di halaman Upload Database', true); location.hash = '#/data'; return; }
    if (!(await canPublish())) {
      if (isMainOwner()) { toast('Hubungkan GitHub dulu di Pengaturan', true); location.hash = '#/pengaturan'; }
      else toast('Akses publikasi belum aktif — minta Owner Utama menyimpan koneksi GitHub di Pengaturan', true);
      return;
    }
    loading('Mempublikasikan ke website (GitHub)…');
    try {
      await ghCommit(S.pending.files, S.pending.deletes, 'Update data: ' + (S.pending.msgs || []).join(', '));
      await rememberPublished(S.pending);
      S.pending = null;
      await Store.del('pending');
      toast('Berhasil dipublikasikan. Website ter-update untuk semua pengguna ±1–2 menit lagi.');
    } catch (e) {
      toast('Gagal publikasi: ' + e.message + ' — perubahan tetap tersimpan, coba lagi nanti.', true);
    } finally {
      loading(false);
      render();
    }
  }

  // ---------- Token bersama untuk Co-Owner ----------
  function adminFile(tokEnc) {
    return '/* Token GitHub Owner Utama untuk publikasi Co-Owner — TERENKRIPSI (hanya Owner/Co-Owner yang bisa membuka) */\n' +
      'window.MW_ADMIN = ' + JSON.stringify({ tok: tokEnc || null, by: S.user.name, at: new Date().toISOString() }) + ';\n';
  }
  // pw diisi saat pertama kali (membuat kunci admin untuk Owner Utama); null = pakai kunci admin yang sudah ada
  // Kunci admin Owner Utama belum terbuka di sesi ini (mis. login lama / token belum dibagikan):
  // minta password Owner sekali, lalu buka kunci yang sudah ada atau bagikan token sekarang.
  async function ensureAdminKey() {
    if (S.adminKey) return true;
    if (!isMainOwner()) { toast('Hanya Owner Utama yang dapat mengatur akses ini', true); return false; }
    var me = (S.users || []).filter(function (x) { return x.id === S.user.id; })[0];
    if (me && me.ak) {
      var pw = await askPassword(); if (!pw) return false;
      try {
        S.adminKey = await Vault.unlockAdmin(me, pw);
        var sess = sessionGet(); if (sess) { sess.ak = Vault.toB64(S.adminKey); sessionSet(sess, !!localStorage.getItem('mwj:session')); }
        await unlockShared(); toast('Kunci akses Owner aktif'); return true;
      } catch (e) { toast('Password salah', true); return false; }
    }
    var tok = Store.load('ghToken');
    if (!tok) { toast('Hubungkan GitHub dulu: Pengaturan → Koneksi GitHub → tempel token → Simpan & Tes, lalu ulangi', true); return false; }
    var pw2 = await askPassword(); if (!pw2) return false;
    await shareToken(pw2, tok);
    return !!S.adminKey;
  }
  async function shareToken(pw, token) {
    if (!isMainOwner() || !token) return;
    loading('Mengunci token untuk Co-Owner…');
    try {
      var users = S.users, msgs = ['token bersama diperbarui'];
      if (!S.adminKey) {
        if (!pw) throw new Error('Isi password Anda');
        await Vault.login(S.users, S.user.name, pw); // cek password
        var ak = Vault.newDataKey();
        var me = S.users.filter(function (x) { return x.id === S.user.id; })[0];
        var entry = await Vault.makeUser(me.name, pw, 'owner', S.key, null, ak);
        users = S.users.map(function (x) { return x.id === me.id ? entry : x; });
        S.adminKey = ak;
        var sess = sessionGet();
        if (sess) { sess.ak = Vault.toB64(ak); sessionSet(sess, !!localStorage.getItem('mwj:session')); }
        msgs.push('akses Co-Owner diaktifkan');
      }
      var tokEnc = await Vault.encrypt(S.adminKey, { t: token });
      var files = { 'data/admin.js': adminFile(tokEnc) };
      if (users !== S.users) files['data/users.js'] = Vault.usersFile(users);
      S.users = users;
      await queuePending({ files: files, deletes: [] }, msgs, null, users !== window.MW_USERS ? users : null, { admin: { tok: tokEnc } });
      await unlockShared();
      loading(false);
      await publish();
      toast('Token dibagikan secara terenkripsi. Co-Owner bisa publikasi setelah login ulang.');
    } catch (e) {
      loading(false);
      toast(e.message === 'Username atau password salah' ? 'Password salah' : e.message, true);
    }
  }
  async function setRole(u, role, pw, perms) {
    if (!isMainOwner() || !u || u.role === 'owner') return;
    // Custom: ubah centang akses saja tanpa password bila kebutuhan kunci simpan tidak berubah
    if (role === 'custom' && !pw && u.role === 'custom' && Vault.hasAdminKey(role, perms) === !!u.ak) {
      await saveUsers(S.users.map(function (x) { return x.id === u.id ? Object.assign({}, u, { perms: perms }) : x; }), u.name + ' → akses Custom diubah');
      return;
    }
    if (Vault.hasAdminKey(role, perms)) {
      if (!S.adminKey && !(await ensureAdminKey())) return;
      if (pw && !(await adminKeyFresh())) { toast(STALE_AK, true); return; }
      if (!pw || pw.length < 6) { toast('Isi password ' + u.name + ' (min. 6 karakter) untuk mengaktifkan akses ' + roleLabel(role), true); return; }
    }
    var entry;
    if (pw) {
      if (pw.length < 6) { toast('Password minimal 6 karakter', true); return; }
      loading('Menyimpan…');
      entry = await Vault.makeUser(u.name, pw, role, S.key, null, S.adminKey, perms);
      loading(false);
    } else {
      entry = Object.assign({}, u, { role: role });
      delete entry.ak; delete entry.aiv;
      if (role === 'custom') entry.perms = perms || []; else delete entry.perms;
    }
    await saveUsers(S.users.map(function (x) { return x.id === u.id ? entry : x; }), u.name + ' → ' + roleLabel(role) + (pw ? ' (password diatur)' : ''));
  }

  // ---------- Pengguna ----------
  async function saveUsers(users, msg) {
    S.users = users;
    await queuePending({ files: { 'data/users.js': Vault.usersFile(users) }, deletes: [] }, [msg], null, users);
    if (await canPublish()) await publish();
    else { toast(msg + ' — tersimpan di browser ini, publikasikan setelah GitHub terhubung'); render(); }
  }

  // ---------- Login / sesi ----------
  function sessionGet() {
    try { var v = sessionStorage.getItem('mwj:session') || localStorage.getItem('mwj:session'); return v ? JSON.parse(v) : null; }
    catch (e) { return null; }
  }
  function sessionSet(sess, remember) {
    try { (remember ? localStorage : sessionStorage).setItem('mwj:session', JSON.stringify(sess)); } catch (e) { /* abaikan */ }
  }
  function sessionClear() {
    try { sessionStorage.removeItem('mwj:session'); localStorage.removeItem('mwj:session'); } catch (e) { /* abaikan */ }
  }
  async function loadRepoMeta() {
    var t = Date.now();
    await loadScript('data/users.js?t=' + t).catch(function () {});
    await loadScript('data/manifest.js?t=' + t).catch(function () {});
    await loadScript('data/synonyms.js?t=' + t).catch(function () {});
    await loadScript('data/hero.js?t=' + t).catch(function () {});
    await loadScript('data/admin.js?t=' + t).catch(function () {});
    S.pending = (await Store.get('pending')) || null;
    var R = (await Store.get('recent')) || null;
    S.recent = R && Date.now() - R.at < RECENT_MS ? R : null;
    var repoMan = window.MW_MANIFEST || null, locMan = localVal('man');
    S.man = locMan && (!repoMan || locMan.updatedAt > repoMan.updatedAt) ? locMan : (repoMan || Vault.emptyManifest());
    S.users = (S.pending && S.pending.users) || (S.recent && S.recent.users) || window.MW_USERS || [];
    if (S.pending) S.pending.stale = !!(S.pending.man && repoMan && repoMan.updatedAt > S.pending.man.updatedAt);
  }
  // Detail transaksi MB51 (semua movement type) — dimuat saat dibutuhkan (Analisa Material)
  async function loadDet() {
    var v = Vault.activeVersion(S.man, 'mb51');
    if (!v || !v.info || !v.info.det) return null;
    var id = v.id + '-det';
    if (S.det && S.det.id === v.id) return S.det.data;
    var cached = await Store.get('mb51det');
    if (cached && cached.id === v.id) { S.det = cached; return cached.data; }
    var payload = localPayload(Vault.snapPath(id));
    if (!payload) {
      await loadScript(Vault.snapPath(id) + '?v=' + encodeURIComponent(id));
      payload = window.MW_SNAP && window.MW_SNAP[id];
    }
    if (!payload) throw new Error('file detail MB51 tidak ditemukan');
    var data = await Vault.decrypt(S.key, payload);
    if (window.MW_SNAP) delete window.MW_SNAP[id];
    S.det = { id: v.id, data: data };
    await Store.set('mb51det', S.det);
    return data;
  }
  async function loadData() {
    var ds = { stock: null, oa: null, mb51: null, mb25: null, rkm: null, z7: null, zen: null, pass: null };
    for (var i = 0; i < Vault.TYPES.length; i++) {
      var type = Vault.TYPES[i], v = Vault.activeVersion(S.man, type);
      if (!v) continue;
      try {
        var cached = await Store.get('ds-' + type);
        if (cached && cached.id === v.id) { ds[type] = cached.data; continue; }
        loading('Memuat data ' + TYPE_SHORT[type] + ' ' + fmtDate(v.date) + '…');
        var payload = localPayload(Vault.snapPath(v.id));
        if (!payload) {
          await loadScript(Vault.snapPath(v.id) + '?v=' + encodeURIComponent(v.id));
          payload = window.MW_SNAP && window.MW_SNAP[v.id];
        }
        if (!payload) throw new Error('file data tidak ditemukan');
        ds[type] = await Vault.decrypt(S.key, payload);
        if (window.MW_SNAP) delete window.MW_SNAP[v.id];
        await Store.set('ds-' + type, { id: v.id, data: ds[type] });
      } catch (e) {
        console.error(e);
        toast('Gagal memuat data ' + TYPE_SHORT[type] + ': ' + e.message, true);
      }
    }
    S.ds = ds;
    S.orders = await loadList('orders', 'data/orders.js', 'MW_ORDERS');
    S.docs = await loadList('docs', 'data/docs.js', 'MW_DOCS');
    try {
      var mcfg = await passMod().readJSON('data/menu.js');
      if (mcfg) { S.menu = mcfg; Store.save('menu', mcfg); }
    } catch (e) { /* tetap pakai susunan tersimpan / default */ }
    S.menuApplied = 1; menuMod().apply();
    try { S.ropBasis = Store.load('ropBasis') || null; } catch (e) { S.ropBasis = null; }
    try {
      var rb = await passMod().readJSON('data/rop-basis.js');
      if (rb) { S.ropBasis = rb; Store.save('ropBasis', rb); }
    } catch (e) { /* default: semua pengeluaran, FM gabungan */ }
    try { S.ropAdj = Store.load('ropAdj') || null; } catch (e) { S.ropAdj = null; }
    try {
      var ra = await passMod().readJSON('data/rop-adjust.js');
      if (ra) { S.ropAdj = ra; Store.save('ropAdj', ra); }
    } catch (e) { /* belum ada penyesuaian */ }
    S.ropAdjVer = (S.ropAdjVer || 0) + 1;
    try { S.ropOff = Store.load('ropOff') || null; } catch (e) { S.ropOff = null; }
    try {
      var ro = await passMod().readJSON('data/rop-off.js');
      if (ro) { S.ropOff = ro; Store.save('ropOff', ro); }
    } catch (e) { /* belum ada material nonaktif */ }
    S.ropOffVer = (S.ropOffVer || 0) + 1;
    try { S.osMan = Store.load('osMan') || null; } catch (e) { S.osMan = null; }
    try {
      var om = await passMod().readJSON('data/os-manual.js');
      if (om) { S.osMan = om; Store.save('osMan', om); }
    } catch (e) { /* belum ada catatan O/S manual */ }
    S.osVer = (S.osVer || 0) + 1;
    try { S.m2m = Store.load('m2m') || {}; } catch (e) { S.m2m = {}; }
    rebuild();
  }
  async function loadList(key, path, varName) {
    var loc = localVal(key);
    if (loc) return loc;
    try {
      window[varName] = null;
      await loadScript(path + '?t=' + Date.now());
      return window[varName] ? await Vault.decrypt(S.key, window[varName]) : [];
    } catch (e) { return []; }
  }
  function showLogin(err) {
    var el = $('#login');
    var items = heroList(), photos = items.map(heroSrc);
    el.classList.toggle('photo', photos.length > 0);
    var icUser = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
    var icLock = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
    var icEye = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    el.innerHTML =
      '<div class="login-hero">' +
      (photos.length
        ? '<div class="lg-photos" aria-hidden="true">' + photos.map(function (src, i) {
            return '<div class="lg-photo' + (i === 0 ? ' on' : '') + '" style="background-image:url(\'' + src + '\');background-position:' + esc(heroPos(items[i])) + '"></div>';
          }).join('') + '<div class="lg-shade"></div></div>'
        : '<div class="lg-bg" aria-hidden="true"><span class="sun"></span><span class="cloud c1"></span><span class="cloud c2"></span><span class="cloud c3"></span><span class="cloud c4"></span></div>') +
      '<div class="lg-hero-inner">' +
      '<div class="lg-logo">' + Brand.full('anim', photos.length ? '#ffffff' : '#111111') + '</div>' +
      '<div class="lg-copy"><div class="lg-eyebrow">Supply Chain Management · Warehouse &amp; Distribution</div>' +
      '<h1>Warehouse Operation<br><span class="lg-grad">PT Pertamina EP Jatibarang</span></h1></div>' +
      (photos.length
        ? (photos.length > 1 ? '<div class="lg-dots">' + photos.map(function (x, i) { return '<i class="' + (i === 0 ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '')
        : '<div class="lg-scene-wrap">' + Scene.html() + '</div>') + '</div></div>' +
      '<div class="login-side"><form class="login-card" id="loginForm" autocomplete="on">' +
      '<div class="lc-logo">' + Brand.mark() + '</div>' +
      '<h2>Selamat datang</h2><p class="muted">Masuk dengan akun yang diberikan Owner.</p>' +
      '<label class="lbl" for="lgUser">Username</label>' +
      '<div class="field">' + icUser + '<input class="input" id="lgUser" name="username" autocomplete="username" placeholder="nama.pengguna" required></div>' +
      '<label class="lbl" for="lgPw">Password</label>' +
      '<div class="field">' + icLock + '<input class="input" id="lgPw" name="password" type="password" autocomplete="current-password" placeholder="••••••••" required>' +
      '<button type="button" class="eye" data-act="toggle-pw" title="Tampilkan password">' + icEye + '</button></div>' +
      '<label class="small remember"><input type="checkbox" id="lgRemember" checked> Ingat saya di perangkat ini</label>' +
      '<div class="lock-err" id="lgErr">' + esc(err || '') + '</div>' +
      '<button class="btn primary lg-btn" type="submit"><span>Masuk</span>' + ICON.arrow + '</button>' +
      (S.users.length ? '' : '<div class="remind-card card-pad small" style="margin-top:12px">Website baru — belum ada akun. <button type="button" class="btn sm primary" data-act="setup-owner" style="margin-top:6px">Buat akun Owner pertama</button></div>') +
      '<div class="lc-foot"><span class="dot3"><i></i><i></i><i></i></span> Internal use only · Data terenkripsi</div>' +
      '</form></div>';
    el.classList.remove('hidden');
    setTimeout(function () { var i = $('#lgUser'); if (i) i.focus(); }, 50);
    // slideshow foto
    clearInterval(S.heroTimer);
    if (photos.length > 1) {
      var k = 0;
      S.heroTimer = setInterval(function () {
        var ps = $$('#login .lg-photo'), ds = $$('#login .lg-dots i');
        if (!ps.length) { clearInterval(S.heroTimer); return; }
        k = (k + 1) % ps.length;
        ps.forEach(function (p, i) { p.classList.toggle('on', i === k); });
        ds.forEach(function (d, i) { d.classList.toggle('on', i === k); });
      }, 7000);
    }
  }

  // ---------- Foto halaman login ----------
  // Item foto: 'path' atau { path, pos } (pos = titik fokus CSS, mis. '70% center')
  function heroList() { return localVal('hero') || window.MW_HERO || []; }
  function heroPath(it) { return typeof it === 'string' ? it : it.path; }
  function heroPos(it) { return (typeof it === 'object' && it.pos) || 'center'; }
  function heroSrc(it) {
    var path = heroPath(it), d = localVal('heroData');
    return (d && d[path]) || (path + '?v=' + encodeURIComponent(path.split('-').pop()));
  }
  function resizeImage(file, maxW) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var sc = Math.min(1, maxW / img.width), c = document.createElement('canvas');
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = function () { reject(new Error('Gambar tidak bisa dibaca: ' + file.name)); };
      img.src = url;
    });
  }
  async function saveHero(list, changes, heroData, msg) {
    var file = '/* Foto halaman login (diatur Owner di Pengaturan) */\nwindow.MW_HERO = ' + JSON.stringify(list) + ';\n';
    changes.files['data/hero.js'] = file;
    window.MW_HERO = list;
    await queuePending(changes, [msg], null, null, { hero: list, heroData: heroData });
    if (await canPublish()) await publish();
    else { toast('Foto tersimpan di browser ini — publikasikan setelah GitHub terhubung'); render(); }
  }
  async function uploadHero(files) {
    files = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type); });
    if (!files.length) { toast('Pilih file gambar (JPG/PNG/WebP)', true); return; }
    var list = heroList().slice(), data = Object.assign({}, localVal('heroData') || {}), changes = { files: {}, deletes: [] };
    if (list.length + files.length > 6) { toast('Maksimal 6 foto', true); return; }
    loading('Memproses foto…');
    try {
      for (var i = 0; i < files.length; i++) {
        var durl = await resizeImage(files[i], 1920);
        var path = 'assets/hero/hero-' + Date.now().toString(36) + i + '.jpg';
        changes.files[path] = { content: durl.split(',')[1], encoding: 'base64' };
        data[path] = durl;
        list.push({ path: path, pos: 'center' });
      }
      await saveHero(list, changes, data, files.length + ' foto halaman login');
      toast(files.length + ' foto ditambahkan ke halaman login');
    } catch (e) { toast(e.message, true); }
    finally { loading(false); render(); }
  }

  async function doLogin() {
    var u = $('#lgUser').value, p = $('#lgPw').value;
    $('#lgErr').textContent = '';
    loading('Memeriksa akun…');
    try {
      var r = await Vault.login(S.users, u, p);
      S.user = r.user; S.key = r.key; S.adminKey = r.adminKey;
      sessionSet({ user: r.user, key: Vault.toB64(r.key), ak: r.adminKey ? Vault.toB64(r.adminKey) : null }, $('#lgRemember').checked);
      $('#login').classList.add('hidden');
      $('#login').innerHTML = '';
      await startApp();
      toast('Selamat datang, ' + r.user.name);
    } catch (e) {
      loading(false);
      $('#lgErr').textContent = e.message;
    }
  }
  async function logout() {
    sessionClear();
    for (var i = 0; i < Vault.TYPES.length; i++) await Store.del('ds-' + Vault.TYPES[i]);
    await Store.del('mb51det'); S.det = null;
    S.user = null; S.key = null; S.adminKey = null; S.sharedTok = null; S.ds = { stock: null, oa: null, mb51: null }; S.idx = null;
    if (Fleet) Fleet.reset();
    if (Pass) Pass.reset();
    if (Recv) Recv.reset();
    if (Ret) Ret.reset();
    refreshPassNav();
    closeDrawer();
    view.innerHTML = '';
    $('#cartbar').classList.add('hidden');
    showLogin();
  }
  // Cek versi terbaru di server: bila browser masih memakai versi lama (cache), muat ulang otomatis sekali
  function checkUpdate() {
    fetch('index.html?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      var m = /app\.js\?v=([\w]+)/.exec(html || '');
      if (!m || m[1] === APP_VERSION) return;
      var k = 'mw:reload-' + m[1];
      try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { return; }
      toast('Versi baru website tersedia — memuat ulang…');
      setTimeout(function () { location.reload(); }, 900);
    }).catch(function () {});
  }
  // juga saat tab dibuka kembali (website yang dibiarkan terbuka lama)
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') checkUpdate(); });
  async function startApp() {
    await unlockShared();
    if (canWarehouse()) await loadData();
    else { S.ds = { stock: null, oa: null, mb51: null, mb25: null, rkm: null, z7: null, zen: null, pass: null }; S.idx = null; }
    loading(false);
    render();
    if (canFleet() || isLihat()) fleet().preload().then(function () { if (S.user) renderSide(); });
    if (isOwner()) passMod().load().then(refreshPassNav, function () {});
    if (canReceiving()) recvMod().load().then(refreshPassNav, function () {});
    if (canReceiving()) retMod().load().then(refreshPassNav, function () {});
    setTimeout(recordActivity, 4000);
    setTimeout(refreshM2M, 3000);
    tgCheck(false);
  }

  // ================= Aktivitas pengguna (terakhir aktif) =================
  // Dicatat terenkripsi di data/activity.js saat login / membuka website — maks. 1x per 3 jam per akun & perangkat.
  // Hanya akun yang punya akses simpan (token bersama); Viewer tidak tercatat. Tanpa prompt password.
  var ACT_PATH = 'data/activity.js', ACT_GAP = 3 * 3600e3, ACT_KEEP_DAYS = 60, ACT_MAX = 4000, actBusy = false;
  function deviceLabel() {
    var ua = navigator.userAgent || '', mob = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
    var os = /Windows/i.test(ua) ? 'Windows' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Android/i.test(ua) ? 'Android' : /Mac OS X|Macintosh/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : '';
    var br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    return (/iPad|Tablet/i.test(ua) ? 'Tablet' : mob ? 'HP' : 'Laptop/PC') + (os ? ' · ' + os : '') + ' · ' + br;
  }
  async function recordActivity() {
    if (!S.user || actBusy || !ghToken() || document.visibilityState === 'hidden') return;
    var k = 'act:' + S.user.id, last = 0;
    try { last = +Store.load(k) || 0; } catch (e) { last = 0; }
    if (Date.now() - last < ACT_GAP) return;
    actBusy = true;
    var me = { id: S.user.id, name: S.user.name, role: S.user.role }, at = new Date().toISOString(), dev = deviceLabel();
    try {
      await passMod().atomic(ACT_PATH, 'MW_ACT', 'Aktivitas pengguna', function (cur) {
        cur = cur && cur.u ? cur : { u: {}, log: [] };
        var o = cur.u[me.id] || {};
        cur.u[me.id] = { n: me.name, r: me.role, last: at, dev: dev, first: o.first || at };
        cur.log.unshift([at, me.id, me.name, me.role, dev]);
        var lim = new Date(Date.now() - ACT_KEEP_DAYS * 864e5).toISOString();
        cur.log = cur.log.filter(function (x) { return x[0] >= lim; }).slice(0, ACT_MAX);
        return cur;
      }, 'Aktivitas: ' + me.name + ' membuka website');
      try { Store.save(k, Date.now()); } catch (e) {}
      S.actData = null;
    } catch (e) { /* gagal mencatat tidak mengganggu pemakaian */ }
    finally { actBusy = false; }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') setTimeout(recordActivity, 1500); });
  function agoText(iso) {
    var d = (Date.now() - new Date(iso).getTime()) / 6e4;
    if (d < 2) return 'baru saja';
    if (d < 60) return Math.round(d) + ' menit lalu';
    var t = new Date(iso), now = new Date(), hm = ('0' + t.getHours()).slice(-2) + '.' + ('0' + t.getMinutes()).slice(-2);
    if (t.toDateString() === now.toDateString()) return 'hari ini ' + hm;
    var y = new Date(now.getTime() - 864e5);
    if (t.toDateString() === y.toDateString()) return 'kemarin ' + hm;
    return fmtDate(iso.slice(0, 10)) + ' ' + hm;
  }
  function activityCard() {
    return '<div class="card card-pad" style="margin-top:16px" id="actCard"><h4 class="section-title">Aktivitas pengguna</h4>' +
      '<p class="muted small" style="margin-top:0">Kapan tiap akun terakhir membuka website (dicatat saat login / membuka website, paling sering 1x per 3 jam per akun). Ini bukan status online real-time. Akun <b>Viewer</b> dan akun yang belum diberi akses simpan tidak tercatat.</p>' +
      '<div id="actBody" class="small muted">Memuat aktivitas…</div></div>';
  }
  async function fillActivity() {
    var box = $('#actBody');
    if (!box) return;
    try {
      if (!S.actData) S.actData = (await passMod().readJSON(ACT_PATH)) || { u: {}, log: [] };
    } catch (e) { box.innerHTML = '<span style="color:var(--bad)">Gagal memuat aktivitas: ' + esc(e.message) + '</span>'; return; }
    var A = S.actData, now = Date.now(), d30 = new Date(now - 30 * 864e5).toISOString(), today = new Date().toDateString();
    var cnt = {}; (A.log || []).forEach(function (x) { if (x[0] >= d30) cnt[x[1]] = (cnt[x[1]] || 0) + 1; });
    var list = (S.users || []).map(function (u) { var a = A.u[u.id] || null; return { u: u, a: a }; });
    Object.keys(A.u).forEach(function (id) { if (!list.some(function (x) { return x.u.id === id; })) list.push({ u: { id: id, name: A.u[id].n, role: A.u[id].r, gone: true }, a: A.u[id] }); });
    list.sort(function (x, y) { return (y.a ? y.a.last : '').localeCompare(x.a ? x.a.last : '') || x.u.name.localeCompare(y.u.name); });
    var nToday = list.filter(function (x) { return x.a && new Date(x.a.last).toDateString() === today; }).length;
    var rows = list.map(function (x) {
      var a = x.a, st;
      if (!a) st = x.u.role === 'lihat' ? '<span class="badge">tidak tercatat (Viewer)</span>' : '<span class="badge">belum tercatat</span>';
      else if (now - new Date(a.last).getTime() < 15 * 6e4) st = '<span class="badge ok">● baru saja aktif</span>';
      else if (new Date(a.last).toDateString() === today) st = '<span class="badge ok">aktif hari ini</span>';
      else if (now - new Date(a.last).getTime() < 7 * 864e5) st = '<span class="badge warn">minggu ini</span>';
      else st = '<span class="badge">lebih dari 7 hari</span>';
      return '<tr><td><b>' + esc(x.u.name) + '</b>' + (x.u.gone ? ' <span class="small muted">(akun dihapus)</span>' : '') + '</td><td>' + roleBadge(x.u.role) + '</td><td>' + st + '</td><td>' + (a ? esc(agoText(a.last)) : '—') + '</td><td class="small">' + (a ? esc(a.dev || '—') : '—') + '</td><td class="num">' + (cnt[x.u.id] || 0) + '</td></tr>';
    }).join('');
    var log = (A.log || []).slice(0, 100).map(function (x) { return '<tr><td>' + esc(agoText(x[0])) + '</td><td><b>' + esc(x[2]) + '</b></td><td>' + roleBadge(x[3]) + '</td><td class="small">' + esc(x[4] || '') + '</td></tr>'; }).join('');
    box.className = '';
    box.innerHTML = '<div class="toolbar" style="margin-bottom:8px"><span class="badge ok">' + nToday + ' akun aktif hari ini</span><span class="small muted">dari ' + (S.users || []).length + ' akun</span><span class="spacer"></span><button class="btn sm" data-act="act-refresh">Muat ulang</button></div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr><th>Akun</th><th>Peran</th><th>Status</th><th>Terakhir aktif</th><th>Perangkat</th><th class="num">Kunjungan 30 hari</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:700">Riwayat kunjungan (100 terakhir, disimpan ' + ACT_KEEP_DAYS + ' hari)</summary>' +
      (log ? '<div class="table-wrap" style="margin-top:6px"><table class="grid"><thead><tr><th>Waktu</th><th>Akun</th><th>Peran</th><th>Perangkat</th></tr></thead><tbody>' + log + '</tbody></table></div>' : '<div class="small muted">Belum ada catatan.</div>') + '</details>';
  }

  // ================= Event handlers =================
  // History hapus: filter modul & cari
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'audQ' || t.id === 'audMod') { var q = $('#audQ'), m = $('#audMod'), pos = q.selectionStart; drawAudit(m.value, q.value); if (t.id === 'audQ') { var nq = $('#audQ'); nq.focus(); nq.setSelectionRange(pos, pos); } }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'q') {
      S.q = t.value; S.limit = 60;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(renderResults, 120);
    } else if (t.id === 'oaq') {
      S.oaF.q = t.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(renderOACards, 150);
    } else if (t.id === 'oadq') {
      S.oaD.q = t.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { renderOAItems($('#oaItems').getAttribute('data-po')); }, 150);
    } else if (t.id === 'ordQ') {
      S.ordQ = t.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { renderOrders(); var i = $('#ordQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250);
    } else if (t.id === 'docQ') {
      S.docQ = t.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { renderDocs(); var i = $('#docQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250);
    } else if (t.hasAttribute('data-pass')) {
      passHead()[t.getAttribute('data-pass')] = t.value; saveCart();
    } else if (t.closest('tr[data-mid]') && (t.hasAttribute('data-outqty') || t.hasAttribute('data-outnote') || t.hasAttribute('data-mf'))) {
      var mid = t.closest('tr').getAttribute('data-mid'), mx = manualOut().filter(function (x) { return x.id === mid; })[0];
      if (mx) {
        if (t.hasAttribute('data-outqty')) mx.qty = numVal(t.value);
        else if (t.hasAttribute('data-outnote')) mx.note = t.value;
        else mx[t.getAttribute('data-mf')] = t.getAttribute('data-mf') === 'd' ? t.value : t.value.toUpperCase();
        saveCart();
      }
    } else if (t.hasAttribute('data-outqty') || t.hasAttribute('data-outnote')) {
      var ito = item(t.closest('tr').getAttribute('data-m'));
      if (t.hasAttribute('data-outqty')) ito.out.qty = numVal(t.value); else ito.out.note = t.value;
      saveCart();
    } else if (t.id === 'coTitle') {
      S.cart.meta.title = t.value; saveCart();
    } else if (t.id === 'coYear') {
      S.cart.meta.year = +t.value || new Date().getFullYear(); saveCart();
    } else if (t.classList.contains('group-title')) {
      S.cart.groupTitles[t.getAttribute('data-po')] = t.value; saveCart();
    } else if (t.hasAttribute('data-oaqty')) {
      var m = t.getAttribute('data-oaqty'), key = t.getAttribute('data-key');
      var it = item(m, true), v = numVal(t.value);
      if (v > 0 && !(it.ro.on && it.ro.oa === key)) {
        setRO(m, true, key);
        var cb = t.closest('tr').querySelector('[data-pick="ro"]'); if (cb) cb.checked = true;
        t.closest('tr').classList.add('in-cart');
      }
      if (it.ro.oa === key) { it.ro.qty = v; saveCart(); }
    } else {
      var tr = t.closest('.ro-table tr[data-m], #bauTable tr[data-m]');
      if (!tr) return;
      var it2 = item(tr.getAttribute('data-m'));
      if (!it2) return;
      var f = t.getAttribute('data-f');
      if (f === 'qty') {
        it2.ro.qty = numVal(t.value);
        var o = S.idx.mats.get(it2.m), l = lineOf(o, it2.ro.oa);
        var cell = tr.querySelector('[data-total]');
        if (cell) cell.textContent = it2.ro.qty > 0 && l ? fmtMoney(it2.ro.qty * l.price, l.cur) : '—';
        saveCart(); refreshCOTotals();
      } else if (f === 'actual') {
        it2.ro.actual = numVal(t.value); saveCart();
        var sb = tr.querySelector('[data-sugbox]'); if (sb) sb.outerHTML = sugHtml(S.idx.mats.get(it2.m), it2.ro.actual);
      }
      else if (f === 'note') { it2.ro.note = t.value; saveCart(); }
      else if (f === 'baunote') { it2.bau.note = t.value; saveCart(); }
      else if (t.hasAttribute('data-alloc')) {
        var v2 = numVal(t.value);
        if (v2 > 0) it2.bau.alloc[t.getAttribute('data-alloc')] = v2; else delete it2.bau.alloc[t.getAttribute('data-alloc')];
        var sum = 0; Object.keys(it2.bau.alloc).forEach(function (k) { sum += it2.bau.alloc[k]; });
        var tt = tr.querySelector('[data-bautotal]'); if (tt) tt.textContent = fmtQ(sum);
        t.closest('.alloc-item').classList.toggle('has', v2 > 0);
        saveCart(); refreshCOTotals();
      }
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'nuRole') { var np0 = $('#nuPerms'); if (np0) np0.hidden = t.value !== 'custom'; return; }
    if (t.hasAttribute('data-role')) { var pb = t.closest('tr').querySelector('.perm-box'); if (pb) pb.hidden = t.value !== 'custom'; return; }
    if (t.hasAttribute('data-pick')) {
      var m = t.getAttribute('data-m'), kind = t.getAttribute('data-pick');
      if (kind === 'ro') setRO(m, t.checked, t.getAttribute('data-key'));
      else if (kind === 'out') setOUT(m, t.checked);
      else setBAU(m, t.checked);
      var r = currentRoute().name;
      // sinkronkan tampilan
      $$('[data-pick="' + kind + '"][data-m="' + CSS.escape(m) + '"]').forEach(function (cb) {
        if (cb !== t && !cb.hasAttribute('data-key')) cb.checked = t.checked;
      });
      var row = t.closest('tr');
      if (row && r === 'cari') row.classList.toggle('in-cart', active(item(m)));
      if (r === 'kontrak' && $('#oaItems')) renderOAItems($('#oaItems').getAttribute('data-po'));
      if (r === 'call-order') renderCO();
      if ($('#drawer').classList.contains('open') && $('#drawer').getAttribute('data-m') === m && !t.closest('#drawer')) openDrawer(m);
      if (t.checked) toast({ ro: 'RO', bau: 'BAU', out: 'Material keluar (OUT)' }[kind] + ' ditambahkan: ' + (S.idx.mats.get(m).d || m));
    } else if (t.getAttribute('data-f') === 'oa') {
      var tr = t.closest('tr'), it = item(tr.getAttribute('data-m'));
      if (t.value === '__other') {
        // buka pilihan kontrak PG lain, pilihan saat ini tetap
        S.roOther[it.m] = true; renderCO();
        var sel = $('#view tr[data-m="' + CSS.escape(it.m) + '"] select[data-f="oa"]');
        if (sel) { sel.focus(); if (sel.showPicker) try { sel.showPicker(); } catch (er) { /* abaikan */ } }
        toast('Kontrak PG lain ditampilkan di pilihan OA');
        return;
      }
      it.ro.oa = t.value; saveCart(); renderCO();
    } else if (t.id === 'coMonth') {
      S.cart.meta.month = +t.value;
      if (S.cart.meta.title && /ZONA [0-9]+ - [A-Z]+$/.test(S.cart.meta.title)) S.cart.meta.title = null;
      saveCart(); renderCO();
    } else if (t.id === 'agingSel') { S.aging = t.value; S.limit = 60; renderResults(); }
    else if (t.id === 'ordStatus') { S.ordStatus = t.value; renderOrders(); }
    else if (t.hasAttribute('data-ordstatus')) {
      var oid = t.getAttribute('data-ordstatus');
      var nl = (S.orders || []).map(function (r) { return r.id === oid ? Object.assign({}, r, { status: t.value }) : r; });
      saveOrders(nl, 'status ' + oid + ': ' + t.value).then(function () { toast('Status ' + oid + ' → ' + t.value); });
    }
    else if (t.id === 'docFile' && t.files[0] && !$('#docTitle').value) { $('#docTitle').value = t.files[0].name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' '); }
    else if (t.id === 'oapg') { S.oaF.pg = t.value; renderOACards(); }
    else if (t.id === 'oasort') { S.oaF.sort = t.value; renderOACards(); }
    else if (t.getAttribute('data-act') === 'drawer-all') { S.drawerAll = t.checked; openDrawer($('#drawer').getAttribute('data-m')); }
    else if (t.id === 'fileInput') { handleFiles(t.files); t.value = ''; }
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    var chip = t.closest('[data-filter]');
    if (chip) { var k = chip.getAttribute('data-filter'); S.filters[k] = !S.filters[k]; chip.classList.toggle('on', S.filters[k]); S.limit = 60; renderResults(); return; }
    var oaf = t.closest('[data-oafilter]');
    if (oaf) { S.oaF.active = !S.oaF.active; oaf.classList.toggle('on', S.oaF.active); renderOACards(); return; }
    var oad = t.closest('[data-oad]');
    if (oad) { var k2 = oad.getAttribute('data-oad'); S.oaD[k2] = !S.oaD[k2]; oad.classList.toggle('on', S.oaD[k2]); renderOAItems($('#oaItems').getAttribute('data-po')); return; }
    var ex = t.closest('[data-ex]');
    if (ex) { e.preventDefault(); S.q = ex.getAttribute('data-ex'); $('#q').value = S.q; renderResults(); return; }
    if (t.closest('#dropzone')) { $('#fileInput').click(); return; }
    if (!t.closest('#popover') && !t.closest('[data-act="other"]')) closePop();
    var dc = t.closest('[data-doccat]');
    if (dc) { S.docCat = dc.getAttribute('data-doccat'); renderDocs(); return; }
    if (t.closest('#scrim')) { closeDrawer(); return; }

    var a = t.closest('[data-act]');
    if (a) {
      var act = a.getAttribute('data-act');
      if (act === 'more') { S.limit += 60; renderResults(); }
      else if (act === 'oa-show-other') { e.preventDefault(); S.oaF.pg = '*other'; var ps = $('#oapg'); if (ps) ps.value = '*other'; renderOACards(); }
      else if (act === 'close-drawer') closeDrawer();
      else if (act === 'detail') { e.preventDefault(); openDrawer(a.getAttribute('data-m')); }
      else if (act === 'copy') {
        var cm = a.getAttribute('data-m');
        copyText(cm ? materialCopyText(cm) : a.getAttribute('data-text')).then(function () { toast(cm ? 'KIMAP, deskripsi & stok disalin' : 'Disalin'); }, function () { toast('Gagal menyalin', true); });
      }
      else if (act === 'use-oa') {
        var mm = a.getAttribute('data-m');
        setRO(mm, true, a.getAttribute('data-key'));
        openDrawer(mm);
        toast('RO memakai OA ' + a.getAttribute('data-key').split('/')[0]);
        if (currentRoute().name === 'cari') renderResults();
        if (currentRoute().name === 'call-order') renderCO();
      }
      else if (act === 'check-all' || act === 'uncheck-all') {
        var h = S.idx.oaMap.get(a.getAttribute('data-po'));
        var lines = oaVisibleLines(h), n = 0;
        lines.forEach(function (l) {
          var it = item(l.m);
          if (act === 'check-all') { if (!(it && it.ro.on && it.ro.oa === l.key)) { setRO(l.m, true, l.key); n++; } }
          else if (it && it.ro.on && it.ro.oa === l.key) { setRO(l.m, false); n++; }
        });
        renderOAItems(h.po);
        toast(n + ' item ' + (act === 'check-all' ? 'ditambahkan ke' : 'dihapus dari') + ' RO');
      }
      else if (act === 'sug') {
        var inp = a.closest('td').querySelector('input[data-f="qty"], input');
        inp.value = a.getAttribute('data-v');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
      else if (act === 'remove') { var rmM = a.getAttribute('data-m'), rmIt = S.cart.items[rmM]; if (currentRoute().name === 'pass' && rmIt && (rmIt.ro.on || rmIt.bau.on)) rmIt.out = { on: false, qty: null, note: '' }; else delete S.cart.items[rmM]; saveCart(); rerenderOut(); }
      else if (act === 'clear-co') {
        if (confirm('Kosongkan semua material di Call Order?')) { S.cart.items = {}; saveCart(); renderCO(); }
      }
      else if (act === 'pass-submit') submitPass();
      else if (act === 'remove-manual') { var rid = a.getAttribute('data-mid'); S.cart.manualOut = manualOut().filter(function (x) { return x.id !== rid; }); saveCart(); rerenderOut(); }
      else if (act === 'pass-preview') { var pl = outPayload(); passMod().previewDraft(pl.head, pl.items); }
      else if (act === 'kertas') { kkOpen(a.getAttribute('data-po') || null); }
      else if (act === 'kk-show') { var kp = a.getAttribute('data-po'); S.kkShow = S.kkShow || {}; S.kkShow[kp] = !S.kkShow[kp]; renderCO(); var kc = view.querySelector('[data-kkpo="' + kp + '"]'); if (kc && S.kkShow[kp]) kc.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else if (act === 'bau-approve') { bauApprove(); }
      else if (act === 'kk-approve') { kkApprove(a.getAttribute('data-po'), a.getAttribute('data-fmt')); }
      else if (act === 'kk-tab') { S.kk.active = +a.getAttribute('data-i'); renderKK(); }
      else if (act === 'kk-reload') { if (confirm('Buang semua perubahan dan ambil ulang data dari Call Order?')) { var pa = S.kk && S.kk.groups[S.kk.active] ? S.kk.groups[S.kk.active].po : null; kkBuild(pa); renderKK(); } }
      else if (act === 'kk-dl') { kkDownload([S.kk.groups[S.kk.active]]); }
      else if (act === 'kk-dl-all') { kkDownload(S.kk.groups); }
      else if (act === 'export') {
        var co = buildCO();
        loading('Menyiapkan file Excel…');
        Exporter.exportCallOrder(co).then(function (fn) {
          return recordOrder(co).then(function (rec) { toast('File dibuat: ' + fn + ' — tercatat di Riwayat Order (' + rec.id + ')'); });
        })
          .catch(function (err) { console.error(err); toast('Gagal export: ' + err.message, true); })
          .then(function () { loading(false); });
      }
      else if (act === 'add-field') { S.settings = readSettingsForm(); S.settings.fields.push({ name: 'Field baru', zone: '', plants: [], main: false }); renderSettings(); }
      else if (act === 'del-field') { S.settings = readSettingsForm(); S.settings.fields.splice(+a.getAttribute('data-i'), 1); renderSettings(); }
      else if (act === 'save-settings') {
        var st = readSettingsForm();
        if (!st.fields.some(function (f) { return f.home; }) && st.fields.length) st.fields[0].home = true;
        S.settings = st; Store.save('settings', st); rebuild(); toast('Pengaturan disimpan'); render();
      }
      else if (act === 'reset-settings') { S.settings = clone(Model.DEFAULT_SETTINGS); Store.save('settings', S.settings); rebuild(); render(); toast('Pengaturan dikembalikan ke default'); }
      else if (act === 'logout') { logout(); }
      else if (act === 'toggle-theme') {
        var nt = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(THEME_KEY, nt); } catch (e) { /* abaikan */ }
        applyTheme();
        document.querySelectorAll('.theme-opt').forEach(function (b) { var on = b.getAttribute('data-theme-v') === nt; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      }
      else if (act === 'set-theme') {
        try { localStorage.setItem(THEME_KEY, a.getAttribute('data-theme-v')); } catch (e) { /* abaikan */ }
        applyTheme();
        document.querySelectorAll('.theme-opt').forEach(function (b) { var on = b === a; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        toast(themePref() === 'dark' ? 'Dark Mode aktif' : themePref() === 'auto' ? 'Tema mengikuti pengaturan perangkat' : 'Tema terang aktif');
      }
      else if (act === 'analisa') { anaMod().open(a.getAttribute('data-m')); }
      else if (act === 'act-refresh') { S.actData = null; var ab = $('#actBody'); if (ab) { ab.className = 'small muted'; ab.textContent = 'Memuat aktivitas…'; } fillActivity(); }
      else if (act === 'audit-open') { openAudit(); }
      else if (act === 'hero-upload') { uploadHero($('#heroFile').files); }
      else if (act === 'hero-del') {
        var hp = a.getAttribute('data-path');
        if (!confirm('Hapus foto ini dari halaman login?')) return;
        var hd = Object.assign({}, localVal('heroData') || {}); delete hd[hp];
        loading('Menghapus foto…');
        saveHero(heroList().filter(function (x) { return heroPath(x) !== hp; }), { files: {}, deletes: [hp] }, hd, 'hapus foto login')
          .then(function () { logDelete('Foto login', hp); })
          .catch(function (err) { toast(err.message, true); }).then(function () { loading(false); render(); });
      }
      else if (act === 'hero-preview') {
        showLogin();
        var bk = document.createElement('button');
        bk.className = 'btn sm hero-back'; bk.textContent = '← Kembali ke Pengaturan';
        bk.onclick = function () { clearInterval(S.heroTimer); $('#login').classList.add('hidden'); bk.remove(); };
        $('#login').appendChild(bk);
      }
      else if (act === 'setup-owner') { showSetup(); }
      else if (act === 'toggle-pw') { var pw = $('#lgPw'); pw.type = pw.type === 'password' ? 'text' : 'password'; a.classList.toggle('on', pw.type === 'text'); }
      else if (act === 'save-syn') {
        var groups = parseSynText($('#synText').value);
        loading('Menyimpan sinonim…');
        saveSynonyms(groups).then(function () { toast(groups.length + ' kelompok sinonim tersimpan'); })
          .catch(function (err) { toast(err.message, true); }).then(function () { loading(false); });
      }
      else if (act === 'other') { e.stopPropagation(); showOther(a, a.getAttribute('data-m')); }
      else if (act === 'close-pop') closePop();
      else if (act === 'ord-toggle') { S.ordOpen = S.ordOpen === a.getAttribute('data-id') ? null : a.getAttribute('data-id'); renderOrders(); }
      else if (act === 'ord-kk') {
        var krec = allOrders().filter(function (r) { return r.id === a.getAttribute('data-id'); })[0];
        if (!krec) return;
        var kg = kkOfRec(krec).gs; if (!kg.length) { toast('Kertas kerja tidak tersedia', true); return; }
        var kfn = kkFile(kg).replace('Kertas Kerja RO', 'Kertas Kerja RO ' + krec.id);
        if (a.getAttribute('data-fmt') === 'pdf') { loading('Membuat PDF…'); window.KertasRO.pdfFile(kg, kfn.replace(/\.docx$/, '')).then(function () { loading(false); }); }
        else { loading('Membuat kertas kerja…'); window.KertasRO.build(kg, kfn).catch(function (err) { toast('Gagal: ' + err.message, true); }).then(function () { loading(false); }); }
      }
      else if (act === 'ord-excel' || act === 'ord-copy' || act === 'ord-del') {
        var rid = a.getAttribute('data-id');
        var rec = allOrders().filter(function (r) { return r.id === rid; })[0];
        if (!rec) return;
        if (act === 'ord-excel') {
          loading('Menyiapkan file Excel…');
          Exporter.exportCallOrder(Object.assign(recToCo(rec), { roGroups: [] })).then(function (fn) { toast('File dibuat: ' + fn); })
            .catch(function (err) { toast('Gagal export: ' + err.message, true); }).then(function () { loading(false); });
        } else if (act === 'ord-copy') {
          if (!confirm('Salin ' + rid + ' ke Call Order? Isi Call Order yang sama akan ditimpa.')) return;
          var nn = copyOrderToCart(rec);
          toast(nn + ' baris disalin ke Call Order');
          location.hash = '#/call-order';
        } else {
          if (!confirm('Hapus ' + rid + ' dari riwayat?')) return;
          if (rec.local) { Store.save('localOrders', (Store.load('localOrders', []) || []).filter(function (r) { return r.id !== rid; })); renderOrders(); }
          else saveOrders(S.orders.filter(function (r) { return r.id !== rid; }), 'hapus order ' + rid).then(function () { logDelete('Riwayat Order', 'Order ' + rid + (rec.date ? ' · ' + rec.date : ''), rec); renderOrders(); });
        }
      }
      else if (act === 'doc-upload') { uploadDoc(); }
      else if (act === 'doc-import') { importDocs(); }
      else if (act === 'doc-view' || act === 'doc-dl') {
        var did0 = a.getAttribute('data-id'), dmeta = (S.docs || []).filter(function (x) { return x.id === did0; })[0];
        loading('Membuka dokumen…');
        docBlob(did0).then(function (url) {
          if (act === 'doc-view') openViewer(dmeta, url);
          else { var dl = document.createElement('a'); dl.href = url; dl.download = dmeta.fileName || (dmeta.title + '.pdf'); document.body.appendChild(dl); dl.click(); dl.remove(); }
        }).catch(function (err) { toast(err.message, true); }).then(function () { loading(false); });
      }
      else if (act === 'doc-del') {
        var did1 = a.getAttribute('data-id'), dm = (S.docs || []).filter(function (x) { return x.id === did1; })[0];
        if (!dm || !confirm('Hapus dokumen "' + dm.title + '"?')) return;
        loading('Menghapus dokumen…');
        saveDocs(S.docs.filter(function (x) { return x.id !== did1; }), { files: {}, deletes: [Vault.docPath(did1)], payloads: {} }, 'hapus dokumen ' + dm.title)
          .then(function () { toast('Dokumen dihapus'); logDelete('Dokumen TKO', dm.title, { id: dm.id, title: dm.title, fileName: dm.fileName }); }).catch(function (err) { toast(err.message, true); }).then(function () { loading(false); render(); });
      }
      else if (act === 'viewer-close') { $('#viewer').classList.add('hidden'); $('#viewer').innerHTML = ''; }
      else if (act === 'publish') { publish(); }
      else if (act === 'storage-refresh') fillStorage(true);
      else if (act === 'use-version') useVersion(a.getAttribute('data-type'), a.getAttribute('data-id'));
      else if (act === 'gh-save') {
        var repo = $('#ghRepo').value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
        var tokIn = $('#ghTok').value.trim() || Store.load('ghToken');
        if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { toast('Format repo harus owner/nama-repo', true); return; }
        if (!tokIn) { toast('Tempel token GitHub dulu', true); return; }
        Store.save('ghRepo', repo);
        loading('Mengecek koneksi GitHub…');
        gh('GET', '', null, tokIn).then(function (info) {
          if (!info.permissions || !info.permissions.push) throw new Error('Token tidak punya izin menulis (Contents: Read and write)');
          var changed = tokIn !== Store.load('ghToken');
          Store.save('ghToken', tokIn);
          S.tokenBad = false;
          toast('GitHub terhubung: ' + info.full_name);
          // token baru -> perbarui token bersama untuk Co-Owner
          if (changed && S.adminKey) return shareToken(null, tokIn);
          if (S.pending) return publish();
        }).catch(function (err) { toast('Koneksi gagal: ' + err.message, true); })
          .then(function () { loading(false); render(); });
      }
      else if (act === 'gh-remove') {
        if (!confirm('Putuskan koneksi GitHub? Co-Owner juga tidak bisa publikasi sampai token diisi lagi.')) return;
        var adm0 = localVal('admin') || window.MW_ADMIN;
        (adm0 && adm0.tok ? queuePending({ files: { 'data/admin.js': adminFile(null) }, deletes: [] }, ['token bersama dicabut'], null, null, { admin: { tok: null } }).then(publish) : Promise.resolve())
          .then(function () { Store.save('ghToken', null); S.sharedTok = null; toast('Koneksi GitHub diputus'); render(); });
      }
      else if (act === 'gh-share') {
        var spw = $('#shPw').value;
        if (!spw) { toast('Isi password Anda', true); return; }
        shareToken(spw, Store.load('ghToken'));
      }
      else if (act === 'set-role') {
        var rid = a.getAttribute('data-id'), ru = S.users.filter(function (x) { return x.id === rid; })[0];
        var row = a.closest('tr'), nrole = row.querySelector('[data-role]').value, rpw = row.querySelector('[data-rpw]').value;
        setRole(ru, nrole, rpw, nrole === 'custom' ? readPerms(row, 'data-perm') : null);
      }
      else if (act === 'drop-pending') {
        if (!confirm('Buang semua perubahan yang belum dipublikasikan di browser ini?')) return;
        S.pending = null;
        Store.del('pending').then(function () { location.reload(); });
      }
      else if (act === 'add-user') {
        if (!isMainOwner()) return;
        var nu = $('#nuName').value.trim(), np = $('#nuPw').value, nr = $('#nuRole').value, nperm = nr === 'custom' ? readPerms($('#nuPerms'), 'data-nperm') : null;
        if (nu.length < 3 || np.length < 6) { toast('Username min. 3 karakter, password min. 6 karakter', true); return; }
        if (Vault.hasAdminKey(nr, nperm) && !S.adminKey) { ensureAdminKey().then(function (ok) { if (ok) a.click(); }); return; }
        loading('Menambah pengguna…');
        Vault.hashUser(nu).then(function (h) {
          if (S.users.some(function (x) { return x.id === h; })) throw new Error('Username sudah ada');
          if (Vault.hasAdminKey(nr, nperm) && !S.adminKey) throw new Error('Bagikan token dulu (Koneksi GitHub → Bagikan ke Co-Owner), lalu tambahkan ' + roleLabel(nr));
          return Vault.hasAdminKey(nr, nperm) ? adminKeyFresh().then(function (ok) { if (!ok) throw new Error(STALE_AK); }) : null;
        }).then(function () {
          return Vault.makeUser(nu, np, nr, S.key, null, S.adminKey, nperm);
        }).then(function (entry) {
          loading(false);
          return saveUsers(S.users.concat([entry]), 'pengguna ' + entry.name + ' ditambahkan');
        }).catch(function (err) { loading(false); toast(err.message, true); });
      }
      else if (act === 'del-user') {
        if (!isMainOwner()) return;
        var did = a.getAttribute('data-id');
        var du = S.users.filter(function (x) { return x.id === did; })[0];
        if (!du || !confirm('Hapus pengguna ' + du.name + '?')) return;
        Promise.resolve(saveUsers(S.users.filter(function (x) { return x.id !== did; }), 'pengguna ' + du.name + ' dihapus')).then(function () { logDelete('Pengguna', du.name + ' (' + roleLabel(du.role) + ')'); });
      }
      else if (act === 'change-pw') {
        var c1 = $('#cpPw').value, c2 = $('#cpPw2').value;
        if (c1.length < 6) { toast('Password minimal 6 karakter', true); return; }
        if (c1 !== c2) { toast('Konfirmasi password tidak sama', true); return; }
        var me = S.users.filter(function (x) { return x.id === S.user.id; })[0];
        loading('Menyimpan password…');
        (S.adminKey && Vault.hasAdminKey(me.role, me.perms) ? adminKeyFresh() : Promise.resolve(true)).then(function (ok) {
          if (!ok) throw new Error(STALE_AK);
          return Vault.makeUser(me.name, c1, me.role, S.key, null, S.adminKey, me.perms);
        }).then(function (entry) {
          loading(false);
          return saveUsers(S.users.map(function (x) { return x.id === me.id ? entry : x; }), 'password ' + me.name + ' diganti');
        }).catch(function (err) { loading(false); toast(err.message, true); });
      }
      else if (act === 'wipe') {
        if (!confirm('Kosongkan Call Order dan muat ulang data dari website?')) return;
        S.cart = { items: {}, meta: {}, groupTitles: {} }; saveCart();
        Promise.all(Vault.TYPES.map(function (k3) { return Store.del('ds-' + k3); })).then(function () {
          loading('Memuat ulang data…'); return startApp();
        });
      }
      return;
    }

    // klik baris hasil pencarian -> detail
    var row = t.closest('#resTable tbody tr.clickable');
    if (row && !t.closest('a, label, input, button')) openDrawer(row.getAttribute('data-m'));
  });

  // drag & drop
  document.addEventListener('dragover', function (e) {
    var dz = $('#dropzone');
    e.preventDefault();
    if (dz) dz.classList.add('drag');
  });
  document.addEventListener('dragleave', function (e) {
    var dz = $('#dropzone');
    if (dz && !e.relatedTarget) dz.classList.remove('drag');
  });
  // popup rincian (stok tersedia / alokasi ABI) — mengambang di atas tabel supaya tidak terpotong scroll tabel
  (function () {
    var fp = null, cur = null;
    function hide() { if (fp) fp.style.display = 'none'; cur = null; }
    document.addEventListener('mouseover', function (e) {
      var h = e.target.closest && e.target.closest('.os-hov, .abi-hov');
      if (!h) { if (cur) hide(); return; }
      if (h === cur) return;
      var src = h.querySelector('.os-tip, .abi-pop'); if (!src) return;
      if (!fp) { fp = document.createElement('div'); fp.id = 'floatPop'; document.body.appendChild(fp); }
      cur = h; fp.innerHTML = src.innerHTML; fp.style.width = h.classList.contains('abi-hov') ? '420px' : '340px'; fp.style.display = 'block';
      var r = h.getBoundingClientRect(), w = fp.offsetWidth, ht = fp.offsetHeight;
      var x = Math.min(Math.max(8, r.left), window.innerWidth - w - 8), y = r.bottom + 6;
      if (y + ht > window.innerHeight - 8) y = Math.max(8, r.top - ht - 6);
      fp.style.left = x + 'px'; fp.style.top = y + 'px';
    });
    window.addEventListener('scroll', hide, true);
  })();
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'setupForm') { e.preventDefault(); setupOwner(); return; }
    if (e.target.id === 'loginForm') { e.preventDefault(); doLogin(); }
  });
  document.addEventListener('drop', function (e) {
    e.preventDefault();
    if (!isOwner()) return;
    var dz = $('#dropzone'); if (dz) dz.classList.remove('drag');
    if (e.dataTransfer && e.dataTransfer.files.length) {
      if (currentRoute().name !== 'data') location.hash = '#/data';
      handleFiles(e.dataTransfer.files);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeDrawer(); closePop(); var vw = $('#viewer'); if (!vw.classList.contains('hidden')) { vw.classList.add('hidden'); vw.innerHTML = ''; } }
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault();
      if (currentRoute().name !== 'cari') location.hash = '#/cari';
      setTimeout(function () { var q = $('#q'); if (q) q.focus(); }, 30);
    }
  });

  window.addEventListener('hashchange', render);

  // ================= Start =================
  (async function init() {
    loading('Memuat…');
    checkUpdate();
    ['stock', 'oa', 'mb51'].forEach(function (k) { Store.del(k); }); // sisa versi lama
    await loadRepoMeta();
    var sess = sessionGet();
    if (sess && sess.user) {
      var u = S.users.filter(function (x) { return x.id === sess.user.id; })[0];
      if (u) { S.user = { id: u.id, name: u.name, role: u.role, perms: u.perms || null }; S.key = Vault.fromB64(sess.key); S.adminKey = sess.ak && Vault.hasAdminKey(u.role, u.perms) ? Vault.fromB64(sess.ak) : null; }
      else sessionClear();
    }
    if (!S.user) { loading(false); showLogin(); return; }
    await startApp();
  })();
})();
