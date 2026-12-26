/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Monitoring Kontrak Angber (sewa alat & angkutan berat) — digabung dari aplikasi monitoring-kontrak-angber.
 * Data kontrak, tarif & pemakaian disimpan terenkripsi di data/angber.js: { master: {kontrak, tarif}, pakai: {info, rows} }.
 * Perhitungan: js/angber-hitung.js (Hitung), pembaca Excel: js/angber-xlsx.js (XlsxReader), grafik: vendor/d3.min.js.
 */
(function (root) {
  'use strict';
  var TEMPLATE = "<div class=\"ak\">\n<header id=\"judul\">\n  <h2 class=\"ak-title\">Pemakaian Kontrak Angkutan Berat</h2>\n  <p class=\"ak-sub\" id=\"kontrak-info\">\u2014</p>\n  <p class=\"ak-lead\">Per <b data-cut>\u2014</b>, tagihan sudah menyerap <b data-k=\"terserap\" data-fmt=\"pct\">\u2014</b> nilai kontrak, sementara waktu kontrak baru berjalan <b data-k=\"waktu_berjalan\" data-fmt=\"pct\">\u2014</b>. Pemakaian rata-rata <b data-k=\"status\" data-fmt=\"statusKecil\" data-cls=\"status\">\u2014</b>.</p>\n  <div class=\"ak-controls\">\n    <label>Kontrak<select id=\"pilih-kontrak\" class=\"ak-select\"></select></label>\n    <label>Dari periode<select id=\"pilih-dari\" class=\"ak-select\"></select></label>\n    <label>Sampai periode<select id=\"pilih-cutoff\" class=\"ak-select\"></select></label>\n    <div class=\"ak-preset\" role=\"group\" aria-label=\"Rentang cepat\"><span>Rentang cepat:</span><button type=\"button\" data-preset=\"\">Sejak awal kontrak</button><button type=\"button\" data-preset=\"3\">3 bln</button><button type=\"button\" data-preset=\"6\">6 bln</button><button type=\"button\" data-preset=\"12\">12 bln</button><button type=\"button\" data-preset=\"ytd\">Tahun berjalan</button></div>\n  </div>\n</header>\n\n<p class=\"ak-alert\" id=\"ak-kosong\" hidden>Belum ada data kontrak &amp; pemakaian Angber. Owner: buka tab <b>Master kontrak &amp; tarif</b> \u2192 <b>Impor cadangan (.json)</b> lalu pilih file <b>Paket-Angber-awal.json</b>, atau upload rekap Excel di tab <b>Upload data Excel</b>.</p>\n<nav class=\"ak-tabs\" aria-label=\"Menu\">\n  <button type=\"button\" data-tab=\"dashboard\" class=\"on\">Dashboard</button>\n  <button type=\"button\" data-tab=\"upload\">Upload data Excel</button>\n  <button type=\"button\" data-tab=\"master\">Master kontrak &amp; tarif</button>\n</nav>\n\n<!-- ============ MENU DASHBOARD ============ -->\n<main id=\"dashboard\" class=\"ak-tab\">\n  <section id=\"kpi\" class=\"ak-grid\">\n    <div class=\"ak-card\"><div class=\"ak-lbl\">Nilai kontrak</div><div class=\"ak-val\" data-k=\"nilai\" data-fmt=\"rpM\">\u2014</div><div class=\"ak-exact\" data-k=\"nilai\" data-fmt=\"rp\">\u2014</div></div>\n    <div class=\"ak-card\"><div class=\"ak-lbl\">Total tagihan s/d <span data-cut>\u2014</span></div><div class=\"ak-val\" data-k=\"total\" data-fmt=\"rpM\">\u2014</div><div class=\"ak-exact\" data-k=\"total\" data-fmt=\"rp\">\u2014</div></div>\n    <div class=\"ak-card\"><div class=\"ak-lbl\">Realisasi (terserap)</div><div class=\"ak-val\" data-k=\"terserap\" data-fmt=\"pct\">\u2014</div><div class=\"ak-exact\">dari nilai kontrak</div></div>\n    <div class=\"ak-card\"><div class=\"ak-lbl\">Sisa nilai kontrak</div><div class=\"ak-val\" data-k=\"sisa\" data-fmt=\"rpM\" data-cls=\"sisa\">\u2014</div><div class=\"ak-exact\" data-k=\"sisa\" data-fmt=\"rp\">\u2014</div></div>\n    <div class=\"ak-card\"><div class=\"ak-lbl\">Rata-rata ideal / bulan</div><div class=\"ak-val\" data-k=\"ideal_bulanan\" data-fmt=\"rpM\">\u2014</div><div class=\"ak-exact\">nilai kontrak \u00f7 <span data-k=\"bulan_kontrak\" data-fmt=\"num\">\u2014</span> bulan</div></div>\n    <div class=\"ak-card\"><div class=\"ak-lbl\">Realisasi rata-rata / bulan</div><div class=\"ak-val\" data-k=\"realisasi_bulanan\" data-fmt=\"rpM\">\u2014</div><div class=\"ak-exact\">total tagihan \u00f7 <span data-k=\"bulan_berjalan\" data-fmt=\"num\">\u2014</span> bulan berjalan</div></div>\n    <div class=\"ak-card\"><div class=\"ak-lbl\">% terhadap rata-rata ideal</div><div class=\"ak-val\" data-k=\"pct_ideal\" data-fmt=\"pct0\" data-cls=\"status\">\u2014</div><div class=\"ak-exact\">sejalan = 90\u2013110% dari ideal</div></div>\n    <div class=\"ak-card\"><div class=\"ak-lbl\">Status pemakaian</div><div class=\"ak-val\" data-k=\"status\" data-fmt=\"teks\" data-cls=\"status\">\u2014</div><div class=\"ak-exact\">rata-rata realisasi vs ideal</div></div>\n  </section>\n\n  <section class=\"ak-card ak-range\" id=\"ak-rentang\" hidden>\n    <div class=\"ak-range-head\"><h2 id=\"rentang-judul\">Analisis rentang</h2><button type=\"button\" class=\"ak-btn\" id=\"b-rentang-reset\">Tutup analisis rentang</button></div>\n    <p class=\"ak-note\" id=\"rentang-lead\">\u2014</p>\n    <div class=\"ak-grid ak-grid-r\" id=\"rentang-kpi\"></div>\n  </section>\n\n  <section class=\"ak-two\">\n    <div class=\"ak-card ak-narasi\" id=\"catatan\">\n      <h2>Catatan pemakaian</h2>\n      <div class=\"ak-prog\">\n        <span>Nilai terserap</span><div class=\"ak-track\"><div class=\"ak-fill c0\" data-bar=\"terserap\"></div></div><b data-k=\"terserap\" data-fmt=\"pct\">\u2014</b>\n        <span>Waktu berjalan</span><div class=\"ak-track\"><div class=\"ak-fill c2\" data-bar=\"waktu_berjalan\"></div></div><b data-k=\"waktu_berjalan\" data-fmt=\"pct\">\u2014</b>\n      </div>\n      <p>Realisasi rata-rata <b data-k=\"realisasi_bulanan\" data-fmt=\"rpM\">\u2014</b>/bulan, atau <b data-k=\"pct_ideal\" data-fmt=\"pct0\">\u2014</b> dari ideal <b data-k=\"ideal_bulanan\" data-fmt=\"rpM\">\u2014</b>/bulan.</p>\n      <p>Secara kumulatif tagihan <span data-k=\"selisih_kumulatif\" data-fmt=\"arah\">\u2014</span> <b data-k=\"selisih_kumulatif\" data-fmt=\"rpMabs\">\u2014</b> dibanding rencana ideal (<b data-k=\"pct_target\" data-fmt=\"pct0\">\u2014</b> dari target s/d <span data-cut>\u2014</span>).</p>\n      <p>Dengan rata-rata pemakaian 12 bulan terakhir (<b data-k=\"rata12\" data-fmt=\"rpM\">\u2014</b>/bulan), perkiraan tagihan s/d akhir kontrak <b data-k=\"proyeksi\" data-fmt=\"rpM\" data-cls=\"proyeksi\">\u2014</b>, yaitu <b data-k=\"pct_proyeksi\" data-fmt=\"pct0\" data-cls=\"proyeksi\">\u2014</b> dari nilai kontrak.</p>\n      <p id=\"habis-catatan\" class=\"ak-habis-note\" hidden></p>\n      <p>Agar kontrak terserap penuh, sisa nilai perlu \u00b1 <b data-k=\"kebutuhan_bulanan\" data-fmt=\"rpM\">\u2014</b>/bulan selama <b data-k=\"bulan_sisa\" data-fmt=\"num\">\u2014</b> bulan tersisa.</p>\n      <p class=\"ak-alert\" id=\"peringatan-melebihi\" hidden>\u26a0 Dengan laju pemakaian saat ini, tagihan diperkirakan <b>melebihi nilai kontrak</b> sebelum masa kontrak berakhir. Pertimbangkan amandemen nilai kontrak atau pengendalian pemakaian.</p>\n      <p class=\"ak-alert\" id=\"peringatan-tarif\" hidden>\u26a0 Ada <b id=\"n-tanpa-tarif\">\u2014</b> baris pemakaian yang tarifnya belum ada di master tarif kontrak ini, sehingga belum ikut dihitung. Lengkapi di menu Master kontrak &amp; tarif.</p>\n    </div>\n    <div class=\"ak-card\">\n      <h2>Total tagihan vs sisa nilai kontrak</h2>\n      <div class=\"ak-legend\"><span><i class=\"ak-sw c0\"></i>Sudah ditagih</span><span><i class=\"ak-sw muted\"></i>Sisa kontrak</span></div>\n      <div class=\"ak-chart\" id=\"chart-donut\" style=\"min-height:240px\"></div>\n    </div>\n  </section>\n\n  <section class=\"ak-card\">\n    <h2>Tagihan per bulan vs rata-rata realisasi ideal</h2>\n    <div class=\"ak-legend\"><span><i class=\"ak-sw c0\"></i>Tagihan per bulan</span><span><i class=\"ak-sw c1\"></i>Bulan cut-off</span><span><i class=\"ak-sw dash\"></i>Rata-rata ideal / bulan</span><span id=\"leg-bulanan\">24 bulan terakhir s/d <span data-cut>\u2014</span></span><span>Rp miliar</span></div>\n    <div class=\"ak-chart\" id=\"chart-bulanan\"></div>\n  </section>\n\n  <section class=\"ak-card\">\n    <h2>Kumulatif: total tagihan vs realisasi ideal</h2>\n    <div class=\"ak-legend\"><span><i class=\"ak-sw line c0\"></i>Tagihan kumulatif</span><span><i class=\"ak-sw line c1\"></i>Proyeksi (rata-rata 12 bulan)</span><span><i class=\"ak-sw line muted\"></i>Ideal kumulatif</span><span><i class=\"ak-sw dash\"></i>Nilai kontrak</span><span>Rp miliar</span></div>\n    <div class=\"ak-chart\" id=\"chart-kumulatif\" style=\"min-height:300px\"></div>\n  </section>\n\n  <section class=\"ak-two\">\n    <div class=\"ak-card\"><h2>Tagihan per jenis armada</h2><p class=\"ak-note\" data-rng>\u2014</p><div class=\"ak-hbars\" id=\"per-jenis\"></div></div>\n    <div class=\"ak-card\"><h2>Tagihan per fungsi</h2><p class=\"ak-note\" data-rng>\u2014</p><div class=\"ak-hbars\" id=\"per-fungsi\"></div></div>\n  </section>\n\n  <section>\n    <h2>Keterserapan per bulan vs ideal</h2>\n    <p class=\"ak-note\"><span data-rng-tabel></span> Baris berwarna = bulan terakhir (cut-off). \u25bc di bawah 90% ideal, \u2714 sejalan 90\u2013110%, \u25b2 di atas 110%.</p>\n    <div class=\"ak-tablewrap\">\n      <table class=\"ak-table\">\n        <thead><tr><th>Periode</th><th class=\"num\">Tagihan (Rp)</th><th class=\"num\">Ideal / bulan (Rp)</th><th class=\"num\">% thd ideal</th><th class=\"num\">Selisih thd ideal (Rp)</th><th class=\"num\">Kumulatif (Rp)</th><th class=\"num\">Kumulatif ideal (Rp)</th><th class=\"num\">% terserap kumulatif</th><th>Status bulan</th><th>Status kumulatif</th></tr></thead>\n        <tbody id=\"tabel-bulanan\"></tbody>\n      </table>\n    </div>\n  </section>\n</main>\n\n<!-- ============ MENU UPLOAD ============ -->\n<section id=\"upload\" class=\"ak-tab\" hidden>\n  <div>\n    <h2>Upload data pemakaian dari Excel</h2>\n    <p class=\"ak-note\">Unggah file rekap pemakaian (.xlsx) dengan format yang sama seperti template: sheet <b>Input Timesheet</b> (kolom Tanggal, Fungsi, Jenis Alat, Jam Ditagih) dan sheet <b>Input Surat Jalan</b> (kolom Tanggal, Fungsi, Jenis Armada, Range Jarak (Km), Jumlah Trip). File dibaca di browser, lalu setelah klik Simpan isinya disimpan terenkripsi di website dan mengganti seluruh data pemakaian.</p>\n  </div>\n  <div class=\"ak-card\">\n    <p class=\"ak-note\" id=\"upload-info\">\u2014</p>\n    <label class=\"ak-pick\">Pilih file Excel (.xlsx)<input id=\"u-file\" type=\"file\" accept=\".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\"></label>\n    <h3>Pratinjau isi file</h3>\n    <div id=\"upload-preview\">Belum ada file dipilih.</div>\n    <div class=\"ak-btns\">\n      <button class=\"ak-btn pri\" id=\"b-upload-simpan\" type=\"button\" disabled>Simpan &amp; perbarui dashboard</button>\n      <button class=\"ak-btn\" id=\"b-unduh-pemakaian\" type=\"button\">Unduh cadangan pemakaian (.json)</button>\n      \n    </div>\n    <p class=\"ak-msg\" id=\"upload-msg\" role=\"status\"></p>\n  </div>\n  <p class=\"ak-note\">Data yang disimpan langsung tersimpan terenkripsi di website dan dipakai semua pengguna. Upload ulang file rekap terbaru setiap bulan \u2014 data lama diganti dengan isi file.</p>\n</section>\n\n<!-- ============ MENU MASTER ============ -->\n<section id=\"master\" class=\"ak-tab\" hidden>\n  <div>\n    <h2>Master data kontrak &amp; tarif</h2>\n    <p class=\"ak-note\">Semua angka dashboard dihitung dari data ini: jam/trip pemakaian \u00d7 tarif kontrak, dibandingkan dengan nilai dan masa kontrak. Bila kontrak diamandemen, ubah datanya; bila ganti kontrak, simpan sebagai kontrak baru lalu sesuaikan tarifnya. Pemakaian dihitung ke kontrak yang masa berlakunya mencakup tanggal pemakaian.</p>\n  </div>\n  <div class=\"ak-tablewrap\" style=\"max-height:none\">\n    <table class=\"ak-table\">\n      <thead><tr><th>No. kontrak</th><th>Vendor</th><th class=\"num\">Nilai kontrak (Rp)</th><th>Mulai</th><th>Berakhir</th></tr></thead>\n      <tbody id=\"tabel-kontrak\"></tbody>\n    </table>\n  </div>\n  <div class=\"ak-mastergrid\">\n    <div class=\"ak-card\">\n      <h3>Ubah atau tambah kontrak</h3>\n      <label class=\"ak-pick\">Kontrak yang diubah<select id=\"pilih-edit\" class=\"ak-select\"></select></label>\n      <div class=\"ak-form\">\n        <label>No. kontrak<input id=\"f-no\" type=\"text\" autocomplete=\"off\"></label>\n        <label>Vendor<input id=\"f-vendor\" type=\"text\" autocomplete=\"off\"></label>\n        <label class=\"wide\">Pengguna jasa<input id=\"f-pengguna\" type=\"text\" autocomplete=\"off\"></label>\n        <label class=\"wide\">Judul kontrak<input id=\"f-judul\" type=\"text\" autocomplete=\"off\"></label>\n        <label>Nilai total kontrak (Rp)<input id=\"f-nilai\" type=\"number\" min=\"0\" step=\"1\"></label>\n        <label>Tanggal mulai<input id=\"f-mulai\" type=\"date\"></label>\n        <label>Tanggal berakhir<input id=\"f-akhir\" type=\"date\"></label>\n      </div>\n      <div class=\"ak-btns\">\n        <button class=\"ak-btn pri\" id=\"b-simpan-kontrak\" type=\"button\">Simpan perubahan</button>\n        <button class=\"ak-btn\" id=\"b-kontrak-baru\" type=\"button\">Simpan sebagai kontrak baru (salin tarif)</button>\n        <button class=\"ak-btn del\" id=\"b-hapus-kontrak\" type=\"button\">Hapus kontrak\u2026</button>\n        <button class=\"ak-btn del\" id=\"b-hapus-kontrak-ya\" type=\"button\" hidden>Ya, hapus kontrak ini beserta tarifnya</button>\n      </div>\n      <p class=\"ak-msg\" id=\"kontrak-msg\" role=\"status\"></p>\n    </div>\n    <div class=\"ak-card\">\n      <h3>Tarif kontrak <span id=\"edit-lbl\">\u2014</span></h3>\n      <p class=\"ak-note\">Klik baris tarif untuk mengubahnya. Untuk jenis alat/armada baru, ketik namanya persis seperti di file Excel.</p>\n      <div class=\"ak-form\">\n        <label class=\"wide\">Jenis alat / armada<input id=\"t-jenis\" type=\"text\" list=\"list-jenis\" autocomplete=\"off\"></label>\n        <label>Range jarak / satuan<input id=\"t-range\" type=\"text\" list=\"list-range\" autocomplete=\"off\"></label>\n        <label>Tarif (Rp)<input id=\"t-tarif\" type=\"number\" min=\"0\" step=\"1\"></label>\n      </div>\n      <datalist id=\"list-jenis\"></datalist><datalist id=\"list-range\"></datalist>\n      <div class=\"ak-btns\">\n        <button class=\"ak-btn pri\" id=\"b-simpan-tarif\" type=\"button\">Simpan tarif</button>\n        <button class=\"ak-btn del\" id=\"b-hapus-tarif\" type=\"button\">Hapus tarif ini</button>\n      </div>\n      <p class=\"ak-msg\" id=\"tarif-msg\" role=\"status\"></p>\n      <div class=\"ak-tablewrap\" style=\"max-height:360px\">\n        <table class=\"ak-table\">\n          <thead><tr><th>Jenis</th><th>Range / satuan</th><th class=\"num\">Tarif (Rp)</th></tr></thead>\n          <tbody id=\"tabel-tarif\"></tbody>\n        </table>\n      </div>\n    </div>\n  </div>\n  <div class=\"ak-card\">\n    <h3>Simpan &amp; bagikan master data</h3>\n    <p class=\"ak-note\">Perubahan master langsung tersimpan terenkripsi untuk semua pengguna. <b>Impor cadangan</b> menerima file master (.json) maupun paket lengkap master + pemakaian (Paket-Angber-awal.json).</p>\n    <div class=\"ak-btns\">\n      \n      <button class=\"ak-btn\" id=\"b-unduh-master-json\" type=\"button\">Unduh cadangan (.json)</button>\n      <label class=\"ak-btn\">Impor cadangan (.json)<input id=\"i-master-json\" type=\"file\" accept=\".json,application/json\" hidden></label>\n      \n    </div>\n    <p class=\"ak-msg\" id=\"master-msg\" role=\"status\"></p>\n  </div>\n  <details><summary>Cara menghitung</summary>\n    <p class=\"ak-note\">Tagihan = jam ditagih (timesheet crane) atau jumlah trip/unit (surat jalan) \u00d7 tarif kontrak sesuai jenis dan range jarak. Ideal per bulan = nilai kontrak \u00f7 jumlah bulan kontrak. Realisasi rata-rata = total tagihan \u00f7 bulan berjalan. Status: di atas ideal \u2265 110%, sejalan 90\u2013110%, di bawah ideal &lt; 90%. Proyeksi = total tagihan + rata-rata 12 bulan terakhir \u00d7 sisa bulan kontrak. Data s/d periode otomatis memakai bulan terakhir yang ada data pemakaiannya.</p>\n  </details>\n</section>\n</div>";
  root.AngberModule = function (ctx) {
    var ROOT = null, API = null, loading = false;
    function loadD3() {
      if (root.d3) return Promise.resolve();
      return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'vendor/d3.min.js?v=7'; s.onload = ok; s.onerror = function () { no(new Error('Grafik (d3) gagal dimuat')); }; document.head.appendChild(s); });
    }
    async function render(view) {
      if (ROOT && ctx.key() === ROOT._key) { view.innerHTML = ''; view.appendChild(ROOT); API.show(); return; }
      view.innerHTML = '<div class="card empty"><div class="ico">⏳</div><h3>Memuat monitoring kontrak Angber…</h3></div>';
      if (loading) return;
      loading = true;
      try {
        var res = await Promise.all([ctx.pass().readJSON('data/angber.js'), loadD3()]);
        if (ctx.route() !== 'angber-kontrak') return;
        ROOT = document.createElement('div'); ROOT.innerHTML = TEMPLATE; ROOT = ROOT.firstElementChild; ROOT._key = ctx.key();
        view.innerHTML = ''; view.appendChild(ROOT);
        API = init(res[0] || {}, ROOT);
      } catch (e) { view.innerHTML = '<div class="card empty"><h3>Gagal memuat</h3><p>' + ctx.esc(e.message) + '</p></div>'; ROOT = null; }
      finally { loading = false; }
    }
    function init(DATA, ROOT) {
/* Dashboard Monitoring Kontrak Angber — tampilan, penyimpanan lokal, upload Excel dan master data. */
  'use strict';
  const H = window.Hitung, X = window.XlsxReader;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // ---------- Format angka & tanggal (Indonesia) ----------
  const nf = (d) => new Intl.NumberFormat('id-ID', {minimumFractionDigits: d, maximumFractionDigits: d});
  const n0 = nf(0), n1 = nf(1), n2 = nf(2);
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const bad = (v) => v == null || v === '' || !isFinite(+v);
  const F = {
    rp: (v) => bad(v) ? '—' : (v < 0 ? '−Rp ' : 'Rp ') + n0.format(Math.abs(v)),
    rpM: (v) => bad(v) ? '—' : (v < 0 ? '−Rp ' : 'Rp ') + n2.format(Math.abs(v) / 1e9) + ' M',
    rpMabs: (v) => bad(v) ? '—' : 'Rp ' + n2.format(Math.abs(v) / 1e9) + ' M',
    num: (v) => bad(v) ? '—' : n0.format(v),
    pct: (v) => bad(v) ? '—' : n1.format(v * 100) + '%',
    pct0: (v) => bad(v) ? '—' : n0.format(v * 100) + '%',
    teks: (v) => v == null ? '—' : String(v),
    statusKecil: (v) => v === '-' || v == null ? 'belum ada data' : String(v).replace(/^[^ ]+ /, '').toLowerCase(),
    arah: (v) => v < 0 ? 'kurang' : 'lebih',
  };
  const lblS = (k) => k ? BLN[+k.slice(5, 7) - 1] + ' ' + k.slice(2, 4) : '—';
  const lblL = (k) => k ? BULAN[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4) : '—';
  const tgl = (s) => { if (!s) return '—'; const [y, m, d] = String(s).split('-'); return +d + ' ' + BULAN[+m - 1] + ' ' + y; };
  const css = (name) => getComputedStyle(ROOT).getPropertyValue(name.replace(/^--/, '--ak-')).trim();

  // ---------- Penyimpanan (localStorage, dengan data bawaan dari folder data/) ----------
  const KEY_PARAM = 'angber-jtb.param.v1';
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const load = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
  const save = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch { return false; } };
  const state = {
    master: DATA.master && Array.isArray(DATA.master.kontrak) ? DATA.master : {kontrak: [], tarif: []},
    pakai: DATA.pakai && Array.isArray(DATA.pakai.rows) ? DATA.pakai : {info: null, rows: []},
    param: Object.assign({kontrak: '', cutoff: '', dari: ''}, load(KEY_PARAM, {})),
    hasil: null, editK: null, upload: null,
  };
  // Simpan terenkripsi untuk semua pengguna (data/angber.js)
  const simpanMaster = () => ctx.persist({master: state.master}, 'Angber: ubah master kontrak & tarif');
  const simpanParam = () => save(KEY_PARAM, state.param);

  // ---------- Pesan status ----------
  const pesan = (id, teks, jenis) => { const el = $(id); if (!el) return; el.textContent = teks || ''; el.className = 'ak-msg' + (jenis ? ' ' + jenis : ''); };

  // ---------- Unduh file ----------
  function unduh(nama, isi, tipe) {
    const url = URL.createObjectURL(new Blob([isi], {type: tipe}));
    const a = document.createElement('a'); a.href = url; a.download = nama; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // =====================================================================
  //  MENU DASHBOARD
  // =====================================================================
  function hitungUlang() { state.hasil = H.hitungSemua(state.pakai.rows, state.master, state.param); }

  function renderHabis(r) {
    const hb = r && r.habis, cat = $('#habis-catatan');
    cat.classList.remove('ak-bad-note', 'ak-ok-note');
    if (!r || !r.total || !hb) { cat.hidden = true; return; }
    cat.hidden = false;
    const akhir = lblL(r.akhir);
    if (hb.sudah) {
      cat.classList.add('ak-bad-note');
      cat.innerHTML = `<b>Kapan nilai kontrak habis:</b> nilai kontrak <b>sudah terlampaui sejak ${lblL(hb.periode)}</b>; tagihan melebihi nilai kontrak ${F.rpM(-r.sisa)}, sementara kontrak berakhir ${akhir}.`;
      return;
    }
    const alt = r.habis_awal && !r.habis_awal.sudah && r.habis_awal.periode !== hb.periode
      ? ` Jika memakai rata-rata sejak awal kontrak (${F.rpM(r.realisasi_bulanan)}/bulan), habis <b>${lblL(r.habis_awal.periode)}</b>.` : '';
    if (hb.dalam_kontrak) {
      cat.classList.add('ak-bad-note');
      cat.innerHTML = `<b>Kapan nilai kontrak habis:</b> dengan laju tagihan 12 bulan terakhir (${F.rpM(r.rata12)}/bulan), sisa nilai ${F.rpM(r.sisa)} diperkirakan <b>habis ${lblL(hb.periode)}</b> — ± ${hb.bulan_lagi} bulan lagi, <b>${hb.sebelum_akhir > 0 ? hb.sebelum_akhir + ' bulan sebelum kontrak berakhir (' + akhir + ')' : 'tepat di bulan akhir kontrak (' + akhir + ')'}</b>.${alt}`;
    } else {
      cat.classList.add('ak-ok-note');
      cat.innerHTML = `<b>Kapan nilai kontrak habis:</b> dengan laju tagihan 12 bulan terakhir (${F.rpM(r.rata12)}/bulan), sisa nilai ${F.rpM(r.sisa)} baru habis ± <b>${lblL(hb.periode)}</b>, ${-hb.sebelum_akhir} bulan setelah kontrak berakhir (${akhir}) — <b>nilai kontrak cukup</b> s/d akhir masa kontrak.${alt}`;
    }
  }

  function renderDashboard() {
    const h = state.hasil, r = h && h.ringkasan;
    const k = h && h.kontrak;
    $('#kontrak-info').textContent = k
      ? `Sewa Alat & Angkutan Berat • No. Kontrak ${k.no_kontrak} • ${k.vendor || '—'} • ${k.pengguna_jasa || '—'} • Masa kontrak ${tgl(k.mulai)} – ${tgl(k.akhir)} (${H.nBulan(k)} bulan)`
      : 'Belum ada kontrak yang lengkap di master data. Isi di menu Master kontrak & tarif.';
    $$('[data-cut]').forEach((el) => { el.textContent = r && r.periode ? lblL(r.periode) : '—'; });
    $$('[data-k]').forEach((el) => {
      const v = r ? r[el.dataset.k] : null;
      el.textContent = r ? (F[el.dataset.fmt] || F.teks)(v) : '—';
      el.classList.remove('ak-good', 'ak-warn', 'ak-bad');
      if (!r) return;
      const c = el.dataset.cls;
      if (c === 'status' && r.status !== '-') el.classList.add(r.status.startsWith('✔') ? 'ak-good' : r.pct_proyeksi > 1 ? 'ak-bad' : 'ak-warn');
      if (c === 'sisa' && r.sisa < 0) el.classList.add('ak-bad');
      if (c === 'proyeksi' && r.pct_proyeksi > 1) el.classList.add('ak-bad');
    });
    $$('[data-bar]').forEach((el) => { el.style.width = r ? Math.min(100, Math.max(0, r[el.dataset.bar] * 100)) + '%' : '0'; });
    $('#peringatan-melebihi').hidden = !(r && r.pct_proyeksi > 1);
    renderHabis(r);
    const nt = h ? h.tanpaTarif.length : 0;
    $('#peringatan-tarif').hidden = !nt; $('#n-tanpa-tarif').textContent = F.num(nt);

    renderPilihan();
    renderRentang(h);
    const rng = h && h.dari ? lblS(h.dari) + ' – ' + lblS(h.cut) : '';
    $$('[data-rng]').forEach((el) => { el.textContent = h ? (h.dari ? 'Rentang ' + lblL(h.dari) + ' s/d ' + lblL(h.cut) : 'Sejak awal kontrak s/d ' + lblL(h.cut)) : '—'; });
    const tr = $('[data-rng-tabel]'); if (tr) tr.textContent = h && h.dari ? 'Menampilkan rentang ' + lblL(h.dari) + ' s/d ' + lblL(h.cut) + '.' : '';
    $('#leg-bulanan').textContent = h && h.dari ? 'Rentang ' + rng : '24 bulan terakhir s/d ' + (h ? lblL(h.cut) : '—');
    donut($('#chart-donut'), r);
    chartBulanan($('#chart-bulanan'), h ? h.bulanan : [], h && h.dari);
    chartKum($('#chart-kumulatif'), h ? h.bulanan : [], r);
    hbars($('#per-jenis'), h ? h.perJenis : [], 'jenis');
    hbars($('#per-fungsi'), h ? h.perFungsi : [], 'fungsi');
    tabelBulanan(h ? (h.dari ? h.bulanan.filter((x) => x.periode >= h.dari && x.periode <= h.cut) : h.bulanan) : []);
  }

  // ---------- Analisis rentang bulan ----------
  function renderRentang(h) {
    const R = h && h.rentang, box = $('#ak-rentang');
    box.hidden = !R;
    $$('.ak-preset [data-preset]').forEach((b) => b.classList.toggle('on', R ? !!b.dataset.preset && b.dataset.preset === state.param.preset : !b.dataset.preset));
    if (!R) return;
    $('#rentang-judul').textContent = 'Analisis rentang ' + lblL(R.dari) + ' – ' + lblL(R.sampai) + ' (' + R.bulan + ' bulan)';
    $('#rentang-lead').textContent = 'Selama ' + R.bulan + ' bulan ini tagihan ' + F.rpM(R.total) + ' atau rata-rata ' + F.rpM(R.rata) + '/bulan, yaitu ' + F.pct0(R.pct_ideal) +
      ' dari ideal ' + F.rpM(h.ringkasan.ideal_bulanan) + '/bulan (' + F.statusKecil(R.status) + '). Rentang ini menyerap ' + F.pct(R.porsi) + ' nilai kontrak.';
    const card = (lbl, val, sub, cls) => '<div class="ak-card"><div class="ak-lbl">' + lbl + '</div><div class="ak-val' + (cls ? ' ' + cls : '') + '">' + val + '</div><div class="ak-exact">' + sub + '</div></div>';
    const cls = R.status.startsWith('✔') ? 'ak-good' : R.status.startsWith('▲') ? 'ak-bad' : R.status === '-' ? '' : 'ak-warn';
    $('#rentang-kpi').innerHTML =
      card('Total tagihan rentang', F.rpM(R.total), F.rp(R.total)) +
      card('Rata-rata / bulan', F.rpM(R.rata), 'total ÷ ' + R.bulan + ' bulan') +
      card('Ideal rentang', F.rpM(R.ideal), 'ideal ' + F.rpM(h.ringkasan.ideal_bulanan) + ' × ' + R.bulan + ' bulan') +
      card('% terhadap ideal', F.pct0(R.pct_ideal), 'selisih ' + (R.selisih < 0 ? '−' : '+') + F.rpMabs(R.selisih), cls) +
      card('Status rentang', F.teks(R.status), 'sejalan = 90–110% dari ideal', cls) +
      card('Porsi dari nilai kontrak', F.pct(R.porsi), F.pct(R.porsi_tagihan) + ' dari total tagihan s/d ' + lblS(R.sampai)) +
      card('Bulan tertinggi', R.tertinggi ? lblS(R.tertinggi.periode) : '—', R.tertinggi ? F.rp(R.tertinggi.tagihan) : '') +
      card('Bulan terendah', R.terendah ? lblS(R.terendah.periode) : '—', R.terendah ? F.rp(R.terendah.tagihan) : '');
  }

  function renderPilihan() {
    const list = state.master.kontrak.filter(H.valid).sort((a, b) => String(b.mulai).localeCompare(String(a.mulai)));
    const aktif = H.pilihKontrak(list, '');
    const sel = $('#pilih-kontrak');
    sel.replaceChildren(new Option('Otomatis (kontrak terbaru)' + (aktif ? ' – ' + aktif.no_kontrak : ''), ''),
      ...list.map((k) => new Option(k.no_kontrak + ' – ' + (k.vendor || ''), String(k.no_kontrak))));
    sel.value = state.param.kontrak || ''; if (sel.selectedIndex < 0) sel.value = '';
    const b = state.hasil ? state.hasil.bulanan : [];
    const last = b.filter((x) => x.tagihan > 0).map((x) => x.periode).pop();
    const batas = state.param.cutoff && last && state.param.cutoff > last ? state.param.cutoff : last;
    const months = b.map((x) => x.periode).filter((m) => !batas || m <= batas).reverse();
    const sc = $('#pilih-cutoff');
    sc.replaceChildren(new Option('Otomatis (bulan tagihan terakhir)', ''), ...months.map((m) => new Option(lblL(m), m)));
    sc.value = state.param.cutoff || ''; if (sc.selectedIndex < 0) sc.value = '';
    const cut = state.hasil ? state.hasil.cut : '';
    const sd = $('#pilih-dari');
    const asc = b.map((x) => x.periode).filter((m) => !cut || m <= cut);
    sd.replaceChildren(new Option('Awal kontrak', ''), ...asc.slice().reverse().map((m) => new Option(lblL(m), m)));
    sd.value = state.hasil && state.hasil.dari ? state.hasil.dari : ''; if (sd.selectedIndex < 0) sd.value = '';
  }

  // ---------- Grafik ----------
  function tooltip(el) { return d3.select(el).append('div').attr('class', 'ak-tip').style('display', 'none'); }
  function tampilTip(tip, el, ev, W, lines, geser) {
    const [x, y] = d3.pointer(ev, el);
    tip.style('display', null).style('left', Math.max(0, Math.min(x + 12, W - (geser || 200))) + 'px').style('top', Math.max(0, y - 64) + 'px');
    tip.selectAll('*').remove();
    lines.forEach((t, i) => tip.append('div').attr('class', i === lines.length - 1 && lines.length > 1 ? 'm' : null).text(t));
  }

  function donut(el, r) {
    el.replaceChildren();
    if (!r) { el.textContent = 'Belum ada data.'; return; }
    const W = el.clientWidth || 300, S = Math.min(W, 240), rad = S / 2;
    const parts = [{k: 'Sudah ditagih', v: Math.max(0, r.total), c: css('--c0')}, {k: 'Sisa kontrak', v: Math.max(0, r.sisa), c: css('--chart-muted')}];
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', S).attr('role', 'img')
      .attr('aria-label', 'Donat: sudah ditagih ' + F.rpM(parts[0].v) + ', sisa ' + F.rpM(parts[1].v));
    const g = svg.append('g').attr('transform', `translate(${W / 2},${S / 2})`);
    const tip = tooltip(el);
    g.selectAll('path').data(d3.pie().sort(null).value((d) => d.v)(parts)).join('path')
      .attr('d', d3.arc().innerRadius(rad * 0.62).outerRadius(rad - 2)).attr('fill', (d) => d.data.c).attr('stroke', css('--panel')).attr('stroke-width', 2)
      .on('pointermove', (ev, d) => tampilTip(tip, el, ev, W, [d.data.k, F.rp(d.data.v) + ' · ' + F.pct(r.nilai ? d.data.v / r.nilai : 0)], 180))
      .on('pointerleave', () => tip.style('display', 'none'));
    g.append('text').attr('text-anchor', 'middle').attr('dy', '0.1em').attr('fill', css('--fg')).style('font-family', 'var(--serif)').style('font-size', '26px').text(F.pct(r.terserap));
    g.append('text').attr('text-anchor', 'middle').attr('dy', '1.7em').attr('class', 'ak-axis').text('terserap');
  }

  function chartBulanan(el, bulanan, dari) {
    el.replaceChildren();
    const done = bulanan.filter((r) => r.tagihan != null);
    const rows = dari ? done.filter((r) => r.periode >= dari) : done.slice(-24);
    if (!rows.length) { el.textContent = 'Belum ada data tagihan.'; return; }
    const W = el.clientWidth || 600, H2 = 280, m = {t: 12, r: 8, b: 26, l: 44};
    const x = d3.scaleBand(rows.map((r) => r.periode), [m.l, W - m.r]).padding(0.22);
    const y = d3.scaleLinear([0, d3.max(rows, (r) => Math.max(r.tagihan, r.ideal)) * 1.08], [H2 - m.b, m.t]).nice();
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H2).attr('role', 'img')
      .attr('aria-label', 'Batang tagihan per bulan, ' + rows.length + ' bulan, dibanding garis rata-rata ideal per bulan');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((v) => n2.format(v / 1e9))).call((g) => g.select('.domain').remove());
    const step = Math.max(1, Math.ceil(46 / x.step()));
    svg.append('g').attr('transform', `translate(0,${H2 - m.b})`).call(d3.axisBottom(x).tickValues(x.domain().filter((_, i) => (rows.length - 1 - i) % step === 0)).tickFormat(lblS).tickSizeOuter(0));
    svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.periode)).attr('width', x.bandwidth())
      .attr('y', (r) => y(r.tagihan)).attr('height', (r) => y(0) - y(r.tagihan)).attr('rx', 2).attr('fill', (r) => r.cutoff ? css('--c1') : css('--c0'));
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(rows[0].ideal)).attr('y2', y(rows[0].ideal))
      .attr('stroke', css('--ref')).attr('stroke-width', 2).attr('stroke-dasharray', '6 4');
    const tip = tooltip(el);
    svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.periode) - x.step() * x.paddingInner() / 2).attr('width', x.step())
      .attr('y', m.t).attr('height', H2 - m.b - m.t).attr('fill', 'transparent')
      .on('pointermove', (ev, r) => tampilTip(tip, el, ev, W, [lblL(r.periode), 'Tagihan ' + F.rp(r.tagihan), F.pct0(r.pct_ideal) + ' dari ideal · ' + r.status_bulan]))
      .on('pointerleave', () => tip.style('display', 'none'));
  }

  function chartKum(el, rows, r0) {
    el.replaceChildren();
    if (!rows.length || !r0) { el.textContent = 'Belum ada data.'; return; }
    const ci = rows.findIndex((r) => r.cutoff);
    const proy = rows.map((r, i) => (ci >= 0 && i >= ci) ? rows[ci].kumulatif + r0.rata12 * (i - ci) : null);
    const W = el.clientWidth || 600, H2 = 300, m = {t: 12, r: 10, b: 26, l: 44};
    const x = d3.scalePoint(rows.map((r) => r.periode), [m.l, W - m.r]);
    const ymax = d3.max([r0.nilai, d3.max(rows, (r) => r.kumulatif_ideal), d3.max(proy) || 0, d3.max(rows, (r) => r.kumulatif) || 0]) * 1.05;
    const y = d3.scaleLinear([0, ymax], [H2 - m.b, m.t]).nice();
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H2).attr('role', 'img')
      .attr('aria-label', 'Garis tagihan kumulatif dibanding ideal kumulatif dan proyeksi sampai akhir kontrak');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((v) => n0.format(v / 1e9))).call((g) => g.select('.domain').remove());
    const step = Math.max(1, Math.ceil(52 / x.step()));
    svg.append('g').attr('transform', `translate(0,${H2 - m.b})`).call(d3.axisBottom(x).tickValues(x.domain().filter((_, i) => i % step === 0)).tickFormat(lblS).tickSizeOuter(0));
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(r0.nilai)).attr('y2', y(r0.nilai)).attr('stroke', css('--ref')).attr('stroke-width', 1.5).attr('stroke-dasharray', '6 4');
    const line = (acc) => d3.line().defined((r, i) => acc(r, i) != null).x((r) => x(r.periode)).y((r, i) => y(acc(r, i)));
    svg.append('path').datum(rows).attr('d', line((r) => r.kumulatif_ideal)).attr('fill', 'none').attr('stroke', css('--chart-muted')).attr('stroke-width', 2);
    svg.append('path').datum(rows).attr('d', line((r, i) => proy[i])).attr('fill', 'none').attr('stroke', css('--c1')).attr('stroke-width', 2).attr('stroke-dasharray', '4 3');
    svg.append('path').datum(rows).attr('d', line((r) => r.kumulatif)).attr('fill', 'none').attr('stroke', css('--c0')).attr('stroke-width', 2.5);
    // Penanda: kapan nilai kontrak habis menurut proyeksi tagihan
    const hb = r0.habis;
    if (hb && x(hb.periode) != null) {
      const hx = x(hb.periode), hy = y(r0.nilai), red = css('--bad') || '#d0312d';
      svg.append('line').attr('x1', hx).attr('x2', hx).attr('y1', m.t).attr('y2', H2 - m.b).attr('stroke', red).attr('stroke-width', 1.5).attr('stroke-dasharray', '3 3');
      svg.append('circle').attr('cx', hx).attr('cy', hy).attr('r', 5).attr('fill', red).attr('stroke', css('--panel') || '#fff').attr('stroke-width', 2);
      const lbl = (hb.sudah ? 'Nilai habis ' : 'Perkiraan nilai habis ') + lblS(hb.periode), right = hx > W * 0.7;
      svg.append('text').attr('x', hx + (right ? -8 : 8)).attr('y', m.t + 12).attr('text-anchor', right ? 'end' : 'start')
        .attr('fill', red).attr('font-size', 12).attr('font-weight', 700).text(lbl);
      if (!hb.sudah && hb.sebelum_akhir > 0) svg.append('text').attr('x', hx + (right ? -8 : 8)).attr('y', m.t + 27).attr('text-anchor', right ? 'end' : 'start')
        .attr('fill', css('--muted') || '#666').attr('font-size', 11).text(hb.sebelum_akhir + ' bln sebelum akhir kontrak');
    }
    const dot = svg.append('circle').attr('r', 4).attr('fill', css('--c0')).style('display', 'none');
    const tip = tooltip(el);
    svg.append('rect').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', m.t).attr('height', H2 - m.b - m.t).attr('fill', 'transparent')
      .on('pointermove', (ev) => {
        const [px] = d3.pointer(ev, el);
        const i = Math.max(0, Math.min(rows.length - 1, Math.round((px - m.l) / x.step()))), r = rows[i];
        const yy = r.kumulatif != null ? r.kumulatif : proy[i];
        dot.style('display', yy == null ? 'none' : null).attr('cx', x(r.periode)).attr('cy', yy == null ? 0 : y(yy));
        const lines = [lblL(r.periode)];
        if (r.kumulatif != null) lines.push('Kumulatif ' + F.rp(r.kumulatif)); else if (proy[i] != null) lines.push('Proyeksi ' + F.rp(proy[i]));
        lines.push('Ideal ' + F.rp(r.kumulatif_ideal));
        if (hb && r.periode === hb.periode) lines.push(hb.sudah ? '⚠ Nilai kontrak terlampaui' : '⚠ Perkiraan nilai kontrak habis');
        tampilTip(tip, el, ev, W, lines, 220);
      })
      .on('pointerleave', () => { tip.style('display', 'none'); dot.style('display', 'none'); });
  }

  function hbars(el, rows, key) {
    el.replaceChildren();
    if (!rows.length) { el.textContent = 'Belum ada data.'; return; }
    const max = d3.max(rows, (r) => r.tagihan) || 1, tot = d3.sum(rows, (r) => r.tagihan);
    for (const r of rows) {
      const row = document.createElement('div'); row.className = 'ak-hrow';
      const a = document.createElement('span'); a.textContent = r[key];
      const v = document.createElement('span'); v.className = 'v'; v.textContent = F.rpM(r.tagihan) + ' · ' + F.pct0(tot ? r.tagihan / tot : 0);
      const b = document.createElement('div'); b.className = 'bar'; b.style.width = (r.tagihan / max * 100) + '%';
      row.append(a, v, b); el.append(row);
    }
  }

  function tabelBulanan(rows) {
    const tb = $('#tabel-bulanan'); tb.replaceChildren();
    for (const r of rows) {
      const tr = tb.insertRow(); if (r.cutoff) tr.className = 'cut'; else if (r.tagihan == null) tr.className = 'fut';
      const c = (t, num) => { const td = tr.insertCell(); td.textContent = t; if (num) td.className = 'num'; };
      c(lblL(r.periode)); c(F.num(r.tagihan), 1); c(F.num(r.ideal), 1); c(F.pct0(r.pct_ideal), 1); c(F.num(r.selisih), 1);
      c(F.num(r.kumulatif), 1); c(F.num(r.kumulatif_ideal), 1); c(F.pct(r.pct_terserap), 1); c(r.status_bulan); c(r.status_kumulatif);
    }
  }

  // =====================================================================
  //  MENU UPLOAD
  // =====================================================================
  function renderUploadInfo() {
    const i = state.pakai.info;
    $('#upload-info').textContent = i
      ? `Data saat ini dari ${i.file || '—'}, diunggah ${i.diunggah ? new Date(i.diunggah).toLocaleString('id-ID', {dateStyle: 'long', timeStyle: 'short'}) : '—'} — ${F.num(i.baris)} baris, ${lblL(i.periode_awal)} s/d ${lblL(i.periode_akhir)}.` +
        ' (Tersimpan terenkripsi, dipakai semua pengguna.)'
      : 'Belum ada data pemakaian.';
  }

  function renderPreview() {
    const el = $('#upload-preview'); el.replaceChildren();
    const u = state.upload;
    if (!u) { el.textContent = 'Belum ada file dipilih.'; return; }
    const rows = u.rows, bulan = [...new Set(rows.map((r) => r[0].slice(0, 7)))].sort();
    const jam = d3.sum(rows.filter((r) => r[4] === 'Per Jam'), (r) => r[5]), trip = d3.sum(rows.filter((r) => r[4] !== 'Per Jam'), (r) => r[5]);
    const ks = state.master.kontrak.filter(H.valid);
    const ada = new Set(state.master.tarif.map((t) => t.no_kontrak + '|' + t.jenis + '|' + t.range));
    const kurang = new Map(); let luar = 0;
    for (const r of rows) {
      const k = ks.find((x) => r[0] >= x.mulai && r[0] <= x.akhir);
      if (!k) { luar++; continue; }
      if (!ada.has(k.no_kontrak + '|' + r[3] + '|' + r[4])) { const key = r[3] + ' · ' + r[4]; kurang.set(key, (kurang.get(key) || 0) + 1); }
    }
    const dl = document.createElement('dl'); dl.className = 'ak-dl';
    const add = (a, b) => { const dt = document.createElement('dt'); dt.textContent = a; const dd = document.createElement('dd'); dd.textContent = b; dl.append(dt, dd); };
    add('File', u.nama);
    add('Baris timesheet crane', F.num(u.ts) + ' baris · ' + F.num(jam) + ' jam ditagih');
    add('Baris surat jalan angkutan', F.num(u.sj) + ' baris · ' + F.num(trip) + ' trip/unit');
    add('Periode', bulan.length ? lblL(bulan[0]) + ' – ' + lblL(bulan[bulan.length - 1]) + ' (' + bulan.length + ' bulan)' : '—');
    el.append(dl);
    const warn = (t) => { const p = document.createElement('p'); p.className = 'ak-msg err'; p.textContent = t; el.append(p); };
    if (u.lewat) warn('⚠ ' + F.num(u.lewat) + ' baris dilewati karena tanggalnya tidak terbaca.');
    if (luar) warn('⚠ ' + F.num(luar) + ' baris bertanggal di luar masa kontrak mana pun di master data, jadi tidak akan dihitung.');
    if (kurang.size) warn('⚠ Tarif belum ada di master untuk: ' + [...kurang].map(([k, n]) => k + ' (' + n + ' baris)').join('; ') + '. Baris ini baru dihitung setelah tarifnya ditambahkan.');
  }

  $('#u-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    state.upload = null; $('#b-upload-simpan').disabled = true; renderPreview();
    if (!f) { pesan('#upload-msg', ''); return; }
    pesan('#upload-msg', 'Membaca file…');
    try {
      state.upload = await X.baca(f);
      if (!state.upload.rows.length) { state.upload = null; pesan('#upload-msg', 'Tidak ada baris pemakaian bertanggal di file ini.', 'err'); }
      else pesan('#upload-msg', 'File terbaca. Periksa pratinjau, lalu klik Simpan.', 'ok');
    } catch (err) { state.upload = null; pesan('#upload-msg', 'File tidak dapat dibaca: ' + (err && err.message), 'err'); }
    $('#b-upload-simpan').disabled = !state.upload; renderPreview();
  });

  $('#b-upload-simpan').addEventListener('click', async () => {
    const u = state.upload; if (!u) return;
    const bulan = [...new Set(u.rows.map((r) => r[0].slice(0, 7)))].sort();
    const data = {info: {file: u.nama, diunggah: new Date().toISOString(), baris: u.rows.length, timesheet: u.ts, surat_jalan: u.sj, periode_awal: bulan[0], periode_akhir: bulan[bulan.length - 1]}, rows: u.rows};
    pesan('#upload-msg', 'Menyimpan data pemakaian…');
    let ok = true;
    try { await ctx.persist({pakai: data}, 'Angber: upload pemakaian ' + u.nama + ' (' + data.info.baris + ' baris)'); } catch (err) { ok = false; pesan('#upload-msg', 'Gagal menyimpan: ' + (err && err.message), 'err'); return; }
    state.pakai = data;
    state.upload = null; $('#u-file').value = ''; $('#b-upload-simpan').disabled = true;
    state.param.cutoff = ''; simpanParam();
    hitungUlang(); renderDashboard(); renderUploadInfo(); renderPreview();
    pesan('#upload-msg', 'Data pemakaian tersimpan untuk semua pengguna. Dashboard sudah memakai data dari file ini.', 'ok');
  });

  $('#b-unduh-pemakaian').addEventListener('click', () => unduh('pemakaian-angber.json', JSON.stringify(state.pakai), 'application/json'));

  // =====================================================================
  //  MENU MASTER
  // =====================================================================
  const val = (id) => ($(id).value || '').trim();
  const current = () => state.master.kontrak.find((k) => String(k.no_kontrak) === state.editK) || null;

  function isiForm() {
    const k = current();
    $('#f-no').value = k ? k.no_kontrak : ''; $('#f-vendor').value = k ? k.vendor || '' : ''; $('#f-pengguna').value = k ? k.pengguna_jasa || '' : '';
    $('#f-judul').value = k ? k.judul || '' : ''; $('#f-nilai').value = k ? k.nilai : ''; $('#f-mulai').value = k ? k.mulai : ''; $('#f-akhir').value = k ? k.akhir : '';
    $('#b-hapus-kontrak-ya').hidden = true;
  }

  function renderMaster() {
    const list = state.master.kontrak.slice().sort((a, b) => String(b.mulai || '').localeCompare(String(a.mulai || '')));
    if (!state.editK || !list.some((k) => String(k.no_kontrak) === state.editK)) {
      const a = H.pilihKontrak(list, state.param.kontrak) || list[0]; state.editK = a ? String(a.no_kontrak) : null; isiForm();
    }
    const tb = $('#tabel-kontrak'); tb.replaceChildren();
    if (!list.length) { const td = tb.insertRow().insertCell(); td.colSpan = 5; td.textContent = 'Belum ada kontrak. Isi form lalu pilih “Simpan sebagai kontrak baru”.'; }
    for (const k of list) {
      const tr = tb.insertRow();
      [k.no_kontrak, k.vendor || '—', F.num(k.nilai), tgl(k.mulai), tgl(k.akhir)].forEach((t, i) => { const td = tr.insertCell(); td.textContent = t; if (i === 2) td.className = 'num'; });
    }
    const sel = $('#pilih-edit');
    sel.replaceChildren(...list.map((k) => new Option(k.no_kontrak + ' – ' + (k.vendor || ''), String(k.no_kontrak))));
    sel.value = state.editK || '';
    $('#edit-lbl').textContent = state.editK || '—';

    const tt = $('#tabel-tarif'); tt.replaceChildren();
    const tarif = state.master.tarif.filter((t) => String(t.no_kontrak) === state.editK)
      .sort((a, b) => String(a.jenis).localeCompare(String(b.jenis)) || String(a.range).localeCompare(String(b.range), undefined, {numeric: true}));
    if (!tarif.length) { const td = tt.insertRow().insertCell(); td.colSpan = 3; td.textContent = 'Belum ada tarif untuk kontrak ini.'; }
    for (const t of tarif) {
      const tr = tt.insertRow(); tr.className = 'pick';
      [t.jenis, t.range, F.num(t.tarif)].forEach((x, i) => { const td = tr.insertCell(); td.textContent = x; if (i === 2) td.className = 'num'; });
      tr.addEventListener('click', () => { $('#t-jenis').value = t.jenis; $('#t-range').value = t.range; $('#t-tarif').value = t.tarif; pesan('#tarif-msg', ''); });
    }
    const opts = (el, vals) => el.replaceChildren(...[...new Set(vals.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), undefined, {numeric: true}))
      .map((v) => { const o = document.createElement('option'); o.value = v; return o; }));
    opts($('#list-jenis'), [...state.master.tarif.map((t) => t.jenis), ...state.pakai.rows.map((r) => r[3])]);
    opts($('#list-range'), [...state.master.tarif.map((t) => t.range), ...state.pakai.rows.map((r) => r[4]), 'Per Jam', 'Mobilisasi', 'Demobilisasi']);
  }

  const setelahUbahMaster = async (id, teks) => {
    hitungUlang(); renderDashboard(); renderMaster();
    pesan(id, 'Menyimpan…');
    try { await simpanMaster(); pesan(id, teks + ' Tersimpan untuk semua pengguna.', 'ok'); }
    catch (err) { pesan(id, 'Gagal menyimpan: ' + (err && err.message) + '. Muat ulang halaman lalu coba lagi.', 'err'); }
  };

  $('#pilih-edit').addEventListener('change', (e) => { state.editK = e.target.value; isiForm(); pesan('#kontrak-msg', ''); pesan('#tarif-msg', ''); renderMaster(); });

  const bacaKontrak = () => ({no_kontrak: val('#f-no'), vendor: val('#f-vendor'), pengguna_jasa: val('#f-pengguna'), judul: val('#f-judul'), nilai: Number(val('#f-nilai')), mulai: val('#f-mulai'), akhir: val('#f-akhir')});
  const lengkap = (k) => k.no_kontrak && k.nilai > 0 && H.valid(k);

  $('#b-simpan-kontrak').addEventListener('click', () => {
    const k = bacaKontrak();
    if (!lengkap(k)) return pesan('#kontrak-msg', 'Lengkapi no. kontrak, nilai, tanggal mulai dan tanggal berakhir (berakhir harus setelah mulai).', 'err');
    if (state.editK && k.no_kontrak !== state.editK) return pesan('#kontrak-msg', 'No. kontrak berbeda dengan kontrak yang diubah. Untuk nomor baru, pakai “Simpan sebagai kontrak baru”.', 'err');
    const i = state.master.kontrak.findIndex((x) => String(x.no_kontrak) === k.no_kontrak);
    if (i >= 0) state.master.kontrak[i] = k; else state.master.kontrak.push(k);
    state.editK = k.no_kontrak;
    setelahUbahMaster('#kontrak-msg', 'Kontrak tersimpan.');
  });

  $('#b-kontrak-baru').addEventListener('click', () => {
    const k = bacaKontrak();
    if (!lengkap(k)) return pesan('#kontrak-msg', 'Lengkapi no. kontrak, nilai, tanggal mulai dan tanggal berakhir (berakhir harus setelah mulai).', 'err');
    if (state.master.kontrak.some((x) => String(x.no_kontrak) === k.no_kontrak)) return pesan('#kontrak-msg', 'No. kontrak itu sudah ada. Pilih kontrak tersebut untuk mengubahnya.', 'err');
    const asal = state.editK;
    state.master.kontrak.push(k);
    state.master.tarif.push(...state.master.tarif.filter((t) => String(t.no_kontrak) === asal).map((t) => ({...t, no_kontrak: k.no_kontrak})));
    state.editK = k.no_kontrak;
    setelahUbahMaster('#kontrak-msg', 'Kontrak baru tersimpan dan tarif kontrak sebelumnya sudah disalin. Sesuaikan tarifnya di sebelah.');
  });

  $('#b-hapus-kontrak').addEventListener('click', () => { $('#b-hapus-kontrak-ya').hidden = !current(); });
  $('#b-hapus-kontrak-ya').addEventListener('click', () => {
    const k = current(); if (!k) return;
    state.master.kontrak = state.master.kontrak.filter((x) => x !== k);
    state.master.tarif = state.master.tarif.filter((t) => String(t.no_kontrak) !== String(k.no_kontrak));
    if (state.param.kontrak === String(k.no_kontrak)) { state.param.kontrak = ''; state.param.cutoff = ''; simpanParam(); }
    state.editK = null;
    setelahUbahMaster('#kontrak-msg', 'Kontrak dan tarifnya sudah dihapus.');
    isiForm();
  });

  $('#b-simpan-tarif').addEventListener('click', () => {
    const jenis = val('#t-jenis'), range = val('#t-range'), tarifStr = val('#t-tarif'), tarif = Number(tarifStr);
    if (!state.editK || !jenis || !range || tarifStr === '' || !(tarif >= 0)) return pesan('#tarif-msg', 'Isi jenis, range/satuan dan tarif.', 'err');
    const i = state.master.tarif.findIndex((t) => String(t.no_kontrak) === state.editK && t.jenis === jenis && t.range === range);
    const row = {no_kontrak: state.editK, jenis, range, tarif, satuan: H.satuan(range)};
    if (i >= 0) state.master.tarif[i] = row; else state.master.tarif.push(row);
    setelahUbahMaster('#tarif-msg', 'Tarif tersimpan.');
  });

  $('#b-hapus-tarif').addEventListener('click', () => {
    const jenis = val('#t-jenis'), range = val('#t-range');
    const n = state.master.tarif.length;
    state.master.tarif = state.master.tarif.filter((t) => !(String(t.no_kontrak) === state.editK && t.jenis === jenis && t.range === range));
    if (state.master.tarif.length === n) return pesan('#tarif-msg', 'Tarif dengan jenis dan range itu tidak ditemukan.', 'err');
    setelahUbahMaster('#tarif-msg', 'Tarif dihapus.');
  });

  $('#b-unduh-master-json').addEventListener('click', () => unduh('master-angber.json', JSON.stringify(state.master, null, 2), 'application/json'));
  $('#i-master-json').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try {
      const m0 = JSON.parse(await f.text());
      if (m0 && m0.master && m0.pakai && Array.isArray(m0.pakai.rows)) {
        pesan('#master-msg', 'Menyimpan paket…');
        await ctx.persist({master: m0.master, pakai: m0.pakai}, 'Angber: impor paket ' + f.name);
        state.master = m0.master; state.pakai = m0.pakai; state.editK = null; state.param.cutoff = ''; simpanParam();
        hitungUlang(); renderDashboard(); renderMaster();
        pesan('#master-msg', 'Paket ' + f.name + ' diimpor: ' + m0.master.kontrak.length + ' kontrak, ' + m0.master.tarif.length + ' tarif, ' + F.num(m0.pakai.rows.length) + ' baris pemakaian. Tersimpan untuk semua pengguna.', 'ok');
        e.target.value = ''; return;
      }
      const m = m0;
      if (!m || !Array.isArray(m.kontrak) || !Array.isArray(m.tarif)) throw new Error('format');
      state.master = {kontrak: m.kontrak, tarif: m.tarif}; state.editK = null;
      setelahUbahMaster('#master-msg', 'Master data diimpor dari ' + f.name + '.');
    } catch (err) { pesan('#master-msg', err && err.message !== 'format' && !(err instanceof SyntaxError) ? 'Gagal menyimpan: ' + err.message : 'File bukan cadangan master / paket Angber yang valid.', 'err'); }
    e.target.value = '';
  });

  // =====================================================================
  //  MENU, PILIHAN & AWAL
  // =====================================================================
  const TABS = ['dashboard', 'upload', 'master'];
  let TAB = 'dashboard';
  function show(id) {
    if (!TABS.includes(id) || (!ctx.canEdit() && id !== 'dashboard')) id = 'dashboard';
    TAB = id;
    $('#ak-kosong').hidden = !!(state.master.kontrak.length || state.pakai.rows.length);
    $$('.ak-tabs [data-tab]').forEach((b) => { if (b.dataset.tab !== 'dashboard') b.hidden = !ctx.canEdit(); });
    TABS.forEach((t) => { $('#' + t).hidden = t !== id; });
    $$('.ak-tabs [data-tab]').forEach((b) => { b.classList.toggle('on', b.dataset.tab === id); b.setAttribute('aria-selected', String(b.dataset.tab === id)); });
    if (id === 'dashboard') renderDashboard();
    if (id === 'master') renderMaster();
    if (id === 'upload') { renderUploadInfo(); renderPreview(); }
  }
  $$('.ak-tabs [data-tab]').forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));
  window.addEventListener('beforeprint', () => { if (document.contains(ROOT)) show('dashboard'); });

  $('#pilih-kontrak').addEventListener('change', (e) => { state.param.kontrak = e.target.value; state.param.cutoff = ''; state.param.dari = ''; state.param.preset = ''; simpanParam(); hitungUlang(); renderDashboard(); });
  $('#pilih-cutoff').addEventListener('change', (e) => { state.param.cutoff = e.target.value; if (state.param.dari && e.target.value && state.param.dari > e.target.value) state.param.dari = e.target.value; state.param.preset = ''; simpanParam(); hitungUlang(); renderDashboard(); });
  $('#pilih-dari').addEventListener('change', (e) => { state.param.dari = e.target.value; state.param.preset = ''; simpanParam(); hitungUlang(); renderDashboard(); });
  $('#b-rentang-reset').addEventListener('click', () => { state.param.dari = ''; state.param.preset = ''; simpanParam(); hitungUlang(); renderDashboard(); });
  $$('.ak-preset [data-preset]').forEach((b) => b.addEventListener('click', () => {
    const p = b.dataset.preset;
    state.param.preset = p;
    if (!p) state.param.dari = '';
    else {
      state.param.dari = ''; hitungUlang();
      const cut = state.hasil ? state.hasil.cut : '';
      if (cut) state.param.dari = p === 'ytd' ? cut.slice(0, 4) + '-01' : H.addM(cut, -(+p - 1));
    }
    simpanParam(); hitungUlang(); renderDashboard();
  }));

  let t;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (document.contains(ROOT) && !$('#dashboard').hidden) renderDashboard(); }, 150); });

  hitungUlang();
  show('dashboard');
  return { show: (id) => show(id || TAB) };

    }
    return { render: render };
  };
})(this);
