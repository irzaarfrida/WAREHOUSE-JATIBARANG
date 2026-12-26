/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Dokumen penerimaan dari GR: SP3, Pakta Integritas, LHPB, BASTB (HTML A4 siap cetak / simpan PDF).
 * Input d = { type:'stok'|'dc', fungsi, g (hasil GR.read), items, denda, sp3:{…}, lhpbNo, lhpb:{…}, bastbDocs, sign:{…} }
 */
(function (root) {
  'use strict';
  var BULAN = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
  var HARI = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var COST = { stok: 'BS314110', PO: 'BS314114', PE: 'BS314112', WS: 'BS314113', RAM: 'BS314115', HSSE: 'BS314116' };
  var FUNGSI = { PO: 'Production Operation', PE: 'Petroleum Engineering', WS: 'Well Service', RAM: 'Reliability & Asset Management', HSSE: 'HSSE' };
  // PIC default — bisa diubah di layar penerimaan (Pengaturan PIC)
  var PIC = {
    irza: { name: '', jab: 'Jr. Officer SCM Support & Receiving Jatibarang', nopek: '' },
    anisah: { name: '', jab: 'Jr. Officer Warehouse & Distribution Jatibarang', nopek: '' },
    asman: { name: 'Demarseska Handung Gunantyo', jab: 'Asst.Manager Warehouse Operation Zone 7', nopek: '' },
    srmgr: { name: '', jab: 'Senior Manager Jatibarang Field', nopek: '' }
  };
  var LHPB_DOCS = ['Copy Purchase Order (include delivery date stamp) ( Vendor)', 'Surat Pengantar / DO ( Vendor)', 'Surat Keterangan Asal Barang ( Vendor)',
    'Surat Pernyataan Realisasi TKDN ( Vendor)', 'Material Mill Certificate', 'Vendor Warranty', 'Vendor Quality Assurance (Jaminan Kualitas)',
    'Surat Pernyataan material GENUINE (asli) BRAND NEW',
    'Surat Pernyataan diatas materai Rp. 10.000.- yang ditandatangani oleh pimpinan perusahaan yang menyatakan bahwa barang yang ditawarkan adalah maksimum produksi 6 bulan sebelum pengiriman ke Gudang Pertamina'];
  var LHPB_DEF_ON = [0, 1, 3]; // Copy PO, DO, TKDN — pasti ada
  var BASTB_DOCS = ['Copy Purchase Order (include delivery date stamp)', 'Surat Pengantar / DO', 'Surat Keterangan Asal Barang', 'Surat Pernyataan Realisasi TKDN'];
  var CHECK_COLS = [['kemasan', 'Kondisi Kemasan', 'baik'], ['barang', 'Kondisi Barang', 'baik'], ['spek', 'Spesifikasi Barang', 'sesuai'], ['jumlah', 'Jumlah Barang', 'cukup'], ['acc', 'Accessoris Barang', 'baik']];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var SAT = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function terbilang(n) {
    n = Math.floor(Math.abs(n));
    if (n < 12) return SAT[n];
    if (n < 20) return terbilang(n - 10) + ' belas';
    if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh' + (n % 10 ? ' ' + terbilang(n % 10) : '');
    if (n < 200) return 'seratus' + (n - 100 ? ' ' + terbilang(n - 100) : '');
    if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 2000) return 'seribu' + (n - 1000 ? ' ' + terbilang(n - 1000) : '');
    if (n < 1e6) return terbilang(Math.floor(n / 1000)) + ' ribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    if (n < 1e9) return terbilang(Math.floor(n / 1e6)) + ' juta' + (n % 1e6 ? ' ' + terbilang(n % 1e6) : '');
    if (n < 1e12) return terbilang(Math.floor(n / 1e9)) + ' milyar' + (n % 1e9 ? ' ' + terbilang(n % 1e9) : '');
    return terbilang(Math.floor(n / 1e12)) + ' triliun' + (n % 1e12 ? ' ' + terbilang(n % 1e12) : '');
  }
  function dt(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  function dmyDot(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : '……'; }
  function dmyDash(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : '……'; }
  // "Pada hari ini SELASA Tanggal SATU Bulan DESEMBER Tahun DUA RIBU DUA PULUH ENAM"
  function hariIni(iso) {
    var d = dt(iso);
    if (!d) return 'Pada hari ini …… Tanggal …… Bulan …… Tahun ……';
    return 'Pada hari ini <b>' + HARI[d.getDay()] + '</b> Tanggal <b>' + terbilang(d.getDate()).toUpperCase() + '</b> Bulan <b>' + BULAN[d.getMonth()] + '</b> Tahun <b>' + terbilang(d.getFullYear()).toUpperCase() + '</b>';
  }
  var nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
  function rp(v) { return 'Rp.' + nf.format(Math.round(v || 0)); }
  function qty(v) { return nf.format(v || 0); }
  function lhpbSuggest(list, iso) { // list = nomor LHPB yang sudah dipakai
    var d = dt(iso) || new Date(), y = d.getFullYear(), max = 0;
    (list || []).forEach(function (s) { var m = /^(\d+)\/LHPB\/[IVX]+\/(\d{4})/.exec(String(s)); if (m && +m[2] === y) max = Math.max(max, +m[1]); });
    return ('00' + (max + 1)).slice(-3) + '/LHPB/' + ROMAN[d.getMonth()] + '/' + y;
  }
  function total(d) { return d.items.reduce(function (a, i) { return a + (+i.value || 0); }, 0); }
  function jenis(d) { return d.type === 'stok' ? 'Stock' : 'Non Stock'; }
  function itemsText(d) { var n = d.items.length; return n + ' (' + terbilang(n) + ') item'; }
  // penerima BASTB sesuai nilai
  function bastbReceiver(d) {
    var r = bastbRule(d), S = d.sign || {};
    return S.bastb ? { name: S.bastb.name, jab: S.bastb.jab, tier: r.tier } : r;
  }
  function bastbRule(d) {
    var v = total(d), S = {};
    if (d.type === 'stok') {
      if (v <= 1e9) return S.bastb || { name: PIC.asman.name, jab: PIC.asman.jab, tier: 's/d Rp 1 M — Asst. Manager SCM' };
      if (v <= 5e10) return S.bastb || { name: PIC.srmgr.name, jab: PIC.srmgr.jab, tier: '> Rp 1 M s/d Rp 50 M — Senior Manager Field' };
      return S.bastb || { name: '', jab: 'General Manager', tier: '> Rp 50 M — GM (isi manual)' };
    }
    if (v <= 1e9) return S.bastb || { name: '', jab: 'Asst. Manager ' + (FUNGSI[d.fungsi] || 'Fungsi terkait'), tier: 's/d Rp 1 M — Asst. Manager fungsi (isi manual)' };
    if (v <= 1e10) return S.bastb || { name: '', jab: 'Manager ' + (FUNGSI[d.fungsi] || 'Fungsi terkait'), tier: '> Rp 1 M s/d Rp 10 M — Manager fungsi (isi manual)' };
    if (v <= 5e10) return S.bastb || { name: PIC.srmgr.name, jab: PIC.srmgr.jab, tier: '> Rp 10 M s/d Rp 50 M — Senior Manager' };
    return S.bastb || { name: '', jab: 'General Manager', tier: '> Rp 50 M — GM (isi manual)' };
  }

  function logos(title, sub) {
    return '<div class="rd-head"><img src="assets/terima/logo-skkmigas.png" class="rd-logo-l" alt=""><div class="rd-title"><div class="t">' + title + '</div><div class="s">' + sub + '</div></div><img src="assets/terima/logo-pep.png" class="rd-logo-r" alt=""></div>';
  }
  function blank(v, w) { return v ? esc(v) : '<span class="rd-dots" style="width:' + (w || 120) + 'px"></span>'; }

  // ================= SP3 =================
  function sp3(d) {
    var g = d.g, s = d.sp3 || {}, tot = total(d), den = +d.denda || 0;
    function row(l, v, l2, v2) {
      if (v == null && l2 == null) return '<tr><td class="dash">-</td><td colspan="4">' + l + '</td></tr>';
      return '<tr><td class="dash">-</td><td class="lb">' + l + '</td><td>' + (v || '') + '</td><td class="tg">' + (l2 || '') + '</td><td class="tv">' + (v2 || '') + '</td></tr>';
    }
    function kv(l, v) { return '<tr><td class="k">' + l + '</td><td class="c">:</td><td>' + v + '</td></tr>'; }
    return '<div class="rd-page rd-sp3"><div class="rd-pep-only"><img src="assets/terima/logo-pep.png" alt=""></div>' +
      '<h1 class="rd-sp3-t">Surat Permintaan Proses Pembayaran</h1>' +
      '<table class="rd-kv">' + kv('No', esc(s.no || 'SP3-            /PEP82500/' + (dt(g.postDate) || new Date()).getFullYear() + '-S0')) + kv('Tanggal', s.tanggal ? esc(dmyDash(s.tanggal)) : '…………………………………') +
      kv('Kepada', esc(s.kepada || 'Assistant Manager Field Finance Zone 7')) + kv('Dari', esc(s.dari || 'Sr Manager Jatibarang Field')) + '</table><hr>' +
      '<p>Terlampir kami kirimkan dokumen pendukung pembayaran yang terdiri dari :</p>' +
      '<table class="rd-list">' + row('Invoice No. ......................', '', 'Tanggal', '......................') + row('Kwitansi No. ......................', '', 'Tanggal', '......................') +
      row('Faktur Pajak No. ......................', '', 'Tanggal', '......................') +
      row('Nilai Total Good Receipt (GR)', ': <b>' + rp(tot) + '</b>', 'Tanggal', dmyDot(g.postDate)) +
      row('Nilai Total Service Acceptance (SA) : ......................') + row('Selisih SA dengan Invoice (jika ada) : ......................') +
      row('Pemotongan lain : ......................') +
      row('Perhitungan Denda / Nota Pemotongan (jika ada) : ' + (den ? '<b>' + rp(den) + '</b>' : '......................')) +
      row('Dokumen tagihan lainnya sesuai dengan lampiran kontrak') + '</table>' +
      '<table class="rd-kv2">' + kv('Untuk Pembayaran', esc(s.untuk || '')) + '<tr><td colspan="3" style="height:8px"></td></tr>' + kv('Jumlah Pembayaran', '<b>' + rp(tot - den) + '</b>') + '</table>' +
      '<div class="rd-sec">Agar dibayarkan kepada</div><table class="rd-kv3">' + kv('Nomor Vendor', esc(g.vendorNo)) + kv('Nama Vendor', esc(g.vendor)) + kv('NPWP', blank(s.npwp)) + '</table>' +
      '<div class="rd-sec">Rekening Bank</div><table class="rd-kv3">' + kv('Nama Bank', blank(s.bank)) + kv('Cabang', blank(s.cabang)) + kv('Rekening No', blank(s.rek)) + kv('Atas Nama', blank(s.atasNama || g.vendor)) + '</table>' +
      '<div class="rd-sec">SPB/Kontrak No.</div><table class="rd-kv3">' + kv('OAS No.', esc(g.oa)) + kv('PO/RO No.', esc(g.po)) + kv('SA/GR No.', esc(g.gr)) + kv('Plant', esc(s.plant || 'W202')) +
      kv('Cost Center', '<b>' + esc(d.type === 'stok' ? COST.stok : COST[d.fungsi] || '') + '</b>') + kv('WBS Element', esc(s.wbs || '')) + '</table>' +
      '<p class="rd-just">Bersama ini kami menyatakan bahwa transaksi yang ditagihkan ini benar &amp; absah untuk dibayar. Dokumen terkait yang tidak dilampirkan pada Surat Permintaan Proses Pembayaran ini disimpan ditempat kami dan dapat diperlihatkan kepada fungsi keuangan apabila diperlukan.</p>' +
      '<div class="rd-sp3-sign">Menyetujui,<br><b>' + esc(s.signTitle || 'Sr Manager Jatibarang Field') + '</b><div class="sp"></div><b><u>' + esc((s.signName || PIC.srmgr.name).toUpperCase()) + '</u></b></div></div>';
  }

  // ================= Pakta Integritas =================
  function pakta(d) {
    var g = d.g, S = d.sign || {}, po = g.po, tot = total(d);
    var rows = d.type === 'stok'
      ? [[S.p1 || PIC.irza, 'Menerima Penerimaan Barang sesuai spesifikasi berdasarkan <b>RO. ' + esc(po) + '</b>'],
        [S.p2 || PIC.anisah, 'Memeriksa Penerimaan Barang sesuai spesifikasi berdasarkan <b>RO. ' + esc(po) + '</b>'],
        [S.p3 || PIC.asman, 'Menyetujui proses penerimaan Barang sesuai <b>RO. ' + esc(po) + '</b>']]
      : [[S.p1 || PIC.irza, 'Menerima Penerimaan Barang sesuai spesifikasi berdasarkan <b>RO. ' + esc(po) + '</b>'],
        [S.spv || { name: '', jab: 'Supervisor ' + (FUNGSI[d.fungsi] || '') }, 'Memeriksa Penerimaan Barang sesuai spesifikasi berdasarkan <b>RO. ' + esc(po) + '</b>'],
        [S.asmanF || { name: '', jab: 'Asst. Manager ' + (FUNGSI[d.fungsi] || '') }, 'Menyetujui Penerimaan Barang sesuai spesifikasi berdasarkan <b>RO. ' + esc(po) + '</b>'],
        [S.p3 || PIC.asman, 'Menyetujui proses penerimaan Barang sesuai <b>RO. ' + esc(po) + '</b>']];
    var nilai = tot < 1e9 ? 'DIBAWAH 1 MILYAR' : tot <= 5e10 ? '1 MILYAR S/D 50 MILYAR' : 'DIATAS 50 MILYAR';
    return '<div class="rd-page rd-pakta"><h1>PAKTA INTEGRITAS</h1>' +
      '<p>Saya yang bertanda tangan di bawah ini, dalam rangka proses Penerimaan Barang :</p><p><b>' + itemsText(d) + ' RO : ' + esc(po) + '</b></p>' +
      '<p>Dengan ini menyatakan bahwa saya :</p><ol><li>Tidak akan melakukan praktek KKN</li><li>Akan melaporkan kepada pihak yang berwajib / berwenang apabila mengetahui ada indikasi KKN di dalam proses Penerimaan ini.</li>' +
      '<li>Dalam proses Penerimaan ini, berjanji akan melaksanakan tugas secara bersih, transparan, dan profesional dalam arti akan mengerahkan segala kemampuan dan sumber daya secara optimal untuk memberikan hasil kerja terbaik.</li>' +
      '<li>Apabila saya melanggar hal-hal yang telah saya nyatakan dalam PAKTA INTEGRITAS ini, saya bersedia dikenakan sanksi moral, sanksi administrasi serta dituntut ganti rugi dan pidana sesuai ketentuan peraturan perundang-undangan yang berlaku.</li></ol>' +
      '<p class="rd-place">Jatibarang, ' + dmyDash(g.postDate) + '</p>' +
      '<div class="rd-pk-t">PROSES PENERIMAAN BARANG SAMPAI DENGAN TRANSFER PEMBAYARAN<br>UNTUK PENGADAAN DENGAN NILAI ' + nilai + '</div>' +
      '<table class="rd-grid rd-pk"><thead><tr><th style="width:7%">NO</th><th style="width:20%">NAMA</th><th style="width:24%">JABATAN / PERUSAHAAN</th><th>PERAN</th><th style="width:16%">TANDA TANGAN</th></tr></thead><tbody>' +
      rows.map(function (r, i) { return '<tr><td class="c">' + (i + 1) + '</td><td>' + blank(r[0].name, 100) + '</td><td>' + esc(r[0].jab) + '</td><td>' + r[1] + '</td><td></td></tr>'; }).join('') + '</tbody></table></div>';
  }

  // ================= LHPB =================
  function lhpb(d) {
    var g = d.g, L = d.lhpb || {}, S = d.sign || {}, chk = L.check || {};
    var left = d.type === 'stok' ? (S.l1 || PIC.irza) : (S.p3 || PIC.asman);
    var right = d.type === 'stok' ? (S.p3 || PIC.asman) : (S.asmanF || { name: '', jab: 'Asst. Manager ' + (FUNGSI[d.fungsi] || 'Fungsi terkait') });
    var bottom = d.type === 'stok' ? (S.p2 || PIC.anisah) : (S.spv || { name: '', jab: 'Supervisor ' + (FUNGSI[d.fungsi] || ''), nopek: '' });
    var docs = L.docs || LHPB_DOCS.map(function (t, i) { return { t: t, on: LHPB_DEF_ON.indexOf(i) >= 0 }; });
    var kes = L.kesimpulan || 'terima';
    var items = d.items.map(function (it) {
      var c = chk[it.kimap] || {};
      return '<tr><td class="c mono" rowspan="2">' + esc(it.kimap) + '</td><td rowspan="2"><b>' + esc(it.short || it.desc) + '</b></td><td class="c" rowspan="2">' + qty(it.qty) + ' ' + esc(it.uom) + '</td><td class="c" rowspan="2">' + jenis(d) + '</td>' +
        CHECK_COLS.map(function (k) { return '<td class="c hd">' + k[1] + '</td>'; }).join('') + '</tr><tr>' +
        CHECK_COLS.map(function (k) { return '<td class="c it">' + esc(c[k[0]] || k[2]) + '</td>'; }).join('') + '</tr>';
    }).join('');
    function box(on) { return '<span class="rd-box">' + (on ? 'X' : '') + '</span>'; }
    return '<div class="rd-page rd-lhpb">' + logos('LAPORAN HASIL PEMERIKSAAN BARANG', 'PT. PERTAMINA EP ASSET 3 JATIBARANG FIELD<br>No. ' + esc(d.lhpbNo || '……/LHPB/……/……')) +
      '<p>' + hariIni(g.recvDate) + ' telah dilaksanakan pemeriksaan dan pengecekan fisik terhadap barang PO/RO bersama user terkait di penerimaan SCM Jatibarang Field, sebagai berikut :</p>' +
      '<table class="rd-kv3">' + [['- PO/RO No.', g.po], ['- Vendor Supplier', g.vendor], ['- Tanggal Tiba &amp; Dokument Lengkap', dmyDot(g.recvDate)], ['- Jumlah Item', d.items.length + ' (' + terbilang(d.items.length) + ') Item']]
        .map(function (r) { return '<tr><td class="k" style="width:290px">' + r[0] + '</td><td>: ' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
      '<table class="rd-grid rd-lh"><thead><tr><th style="width:15%">KIMAP</th><th>Material</th><th style="width:8%">Qty</th><th style="width:8%">Jenis</th><th colspan="5">Ceklist Kelengkapan Material</th></tr></thead><tbody>' + items + '</tbody></table>' +
      '<div class="small rd-note">* [Baik/Sesuai/Cukup/Ada : √ ]</div>' +
      '<p><b>Catatan / <i>Remark</i> :</b> <span class="small">[ Hasil Pemeriksaan dan Pengecekan *) ]</span> ' + esc(L.catatan || '') + '</p>' +
      '<table class="rd-kes"><tr><td rowspan="3" style="width:110px"><u>Kesimpulan</u> :</td><td>' + box(kes === 'terima') + ' Material Sesuai Pesanan</td><td>( DITERIMA )</td></tr>' +
      '<tr><td>' + box(kes === 'tolak') + ' Material Tidak Sesuai Pesanan</td><td>( DITOLAK )</td></tr><tr><td>' + box(kes === 'independen') + ' Perlu Pengecekan Pihak Independent</td><td></td></tr>' +
      '<tr><td></td><td colspan="2" class="small"><i>bubuhkan tanda "X" pada kotak yang sesuai</i></td></tr></table>' +
      '<p>Demikian Berita Acara Hasil Pemeriksaan Barang ini dibuat dengan sebenarnya.</p>' +
      '<div class="rd-sign2"><div><b>' + esc(left.jab) + '</b><div class="sp"></div>' + blank(left.name, 180) + '</div><div><b>' + esc(right.jab) + '</b><div class="sp"></div>' + blank(right.name, 180) + '</div></div>' +
      '<table class="rd-grid rd-pem"><thead><tr><th>Nama</th><th>No.Pekerja</th><th>Bagian/Fungsi</th><th>Lokasi Field</th><th>Tanda tangan</th></tr></thead><tbody><tr><td>' + blank(bottom.name, 140) + '</td><td class="c">' + esc(bottom.nopek || '') + '</td><td>' + esc(bottom.jab) + '</td><td class="c">Jatibarang</td><td style="height:34px"></td></tr></tbody></table>' +
      '<div class="small" style="margin-top:10px">Checklist Dokumen : *)</div><table class="rd-grid rd-ck"><thead><tr><th style="width:6%">No</th><th>Dokumen</th><th style="width:6%"></th><th style="width:10%">Paraf</th></tr></thead><tbody>' +
      docs.map(function (x, i) { return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(x.t) + '</td><td class="c">' + (x.on ? 'v' : '') + '</td><td class="c">.....</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="small">*) diisi sesuai kebutuhan</div><div class="rd-foot">Document printed is issued by PT.Pertamina EP - SCM Field Jatibarang</div></div>';
  }

  // ================= BASTB =================
  function bastb(d) {
    var g = d.g, rc = bastbReceiver(d), docs = d.bastbDocs || BASTB_DOCS.map(function (t) { return { t: t, on: true }; });
    function kv(l, v) { return '<tr><td class="k">' + l + '</td><td class="c">:</td><td>' + v + '</td></tr>'; }
    return '<div class="rd-page rd-bastb">' + logos('BERITA ACARA SERAH TERIMA BARANG', 'PT. PERTAMINA EP REGION 2 ZONA 7<br>JATIBARANG FIELD<br>NO. ' + esc(g.gr)) +
      '<p>' + hariIni(g.postDate) + '. telah dilaksanakan penyerahan barang di SCM PT Pertamina EP Region 2 Zona 7 Jatibarang Field.</p>' +
      '<table class="rd-kv3 rd-bk">' + kv('Penyedia Barang (Vendor)', esc(g.vendor)) + kv('RO / PO No.', esc(g.po)) + kv('Jumlah Item yang diserahterimakan', d.items.length + ' Item') +
      kv('Nomor LHPB', esc(d.lhpbNo || '')) + kv('Tanggal Tiba', dmyDot(g.recvDate)) + kv('Kelengkapan Dokumen Pendukung', '') + '</table>' +
      '<table class="rd-bdoc">' + docs.map(function (x, i) { return '<tr><td style="width:26px">' + 'abcdefghij'.charAt(i) + '.)</td><td>' + esc(x.t) + '</td><td class="rd-vbox">' + (x.on ? 'v' : '') + '</td></tr>'; }).join('') + '</table>' +
      '<table class="rd-grid rd-bt"><thead><tr><th style="width:5%">No</th><th>Deskripsi Material / Barang</th><th style="width:10%">Kuantitas</th><th style="width:15%">KIMAP</th><th style="width:12%">Harga satuan</th><th style="width:14%">Jumlah Harga</th></tr></thead><tbody>' +
      d.items.map(function (it, i) { return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(it.short || it.desc) + '</td><td class="c">' + qty(it.qty) + ' ' + esc(it.uom) + '</td><td class="c">' + esc(it.kimap) + '</td><td>' + rp(it.price) + '</td><td>' + rp(it.value) + '</td></tr>'; }).join('') +
      '<tr><td colspan="5"></td><td><b>' + rp(total(d)) + '</b></td></tr></tbody></table>' +
      '<p>Barang diserahterimakan dalam kondisi baik dan sesuai dengan spesifikasi dan persyaratan Release Order (RO) / Purchase Order (PO).</p><p>Demikian berita acara ini dibuat sesuai dengan kondisi sebenarnya.</p>' +
      '<div class="rd-sign2"><div>Yang Menerima,<br><b>PT. Pertamina EP Region 2 Zona 7</b><div class="sp"></div>' + blank(rc.name, 180) + '<div class="small">' + esc(rc.jab) + '</div></div>' +
      '<div>Yang Menyerahkan,<br><b>' + esc(g.vendor) + '</b><div class="sp"></div><span class="rd-dots" style="width:200px"></span></div></div></div>';
  }

  root.RcvDocs = { sp3: sp3, pakta: pakta, lhpb: lhpb, bastb: bastb, PIC: PIC, COST: COST, FUNGSI: FUNGSI, LHPB_DOCS: LHPB_DOCS, LHPB_DEF_ON: LHPB_DEF_ON, BASTB_DOCS: BASTB_DOCS,
    CHECK_COLS: CHECK_COLS, lhpbSuggest: lhpbSuggest, bastbReceiver: bastbReceiver, total: total, terbilang: terbilang, hariIni: hariIni };
})(this);
