/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Penerimaan Material dari GR (Material Stok / Material Direct Charge).
 * Upload PDF GR SAP → SP3, Pakta Integritas, LHPB, BASTB (cetak / simpan PDF).
 * Data terenkripsi di data/terimagr.js: { list: [penerimaan], pic: {irza, anisah, asman, srmgr}, vendors: { noVendor: {npwp, bank, cabang, rek, atasNama} } }
 */
(function (root) {
  'use strict';
  var PATH = 'data/terimagr.js', VAR = 'MW_TERIMAGR', NOTE = 'Penerimaan Material dari GR (SP3/Pakta/LHPB/BASTB)';
  var DOCS = { sp3: 'SP3', pakta: 'Pakta Integritas', lhpb: 'LHPB', bastb: 'BASTB' };

  root.TerimaGRModule = function (ctx) {
    var S = ctx.S, esc = ctx.esc, toast = ctx.toast, loading = ctx.loading, D = root.RcvDocs;
    var DEF_PIC = JSON.parse(JSON.stringify(D.PIC));
    var T = S.tgr = S.tgr || { data: null, tab: 'new', st: null };
    var nf = new Intl.NumberFormat('id-ID');
    function rp(v) { return 'Rp ' + nf.format(Math.round(v || 0)); }
    function dot(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : '—'; }
    function $(s) { return document.querySelector(s); }
    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function canEdit() { return ctx.canReceiving() && !(ctx.readOnly && ctx.readOnly()); }

    async function load(force) {
      if (T.key !== S.key) { T.key = S.key; T.data = null; T.st = null; }
      if (!T.data || force) T.data = (await ctx.pass().readJSON(PATH)) || {};
      T.data.list = T.data.list || []; T.data.vendors = T.data.vendors || {};
      // PIC default tersimpan → dipakai dokumen
      Object.keys(DEF_PIC).forEach(function (k) { D.PIC[k] = Object.assign({}, DEF_PIC[k], (T.data.pic || {})[k] || {}); });
      return T.data;
    }
    function save(mutate, msg) {
      return ctx.pass().atomic(PATH, VAR, NOTE, function (cur) {
        cur = cur || {}; cur.list = cur.list || []; cur.vendors = cur.vendors || {};
        return mutate(cur) || cur;
      }, msg).then(function (r) { T.data = r; return load(); });
    }
    function usedLhpb(exceptId) { return T.data.list.filter(function (r) { return r.id !== exceptId; }).map(function (r) { return r.lhpbNo; }); }
    function shortOf(kimap, desc) { var o = S.idx && S.idx.mats && S.idx.mats.get(kimap); return (o && o.d) || desc; }
    function untukFrom(g) { var n = (g.notes || []).join(' '), m = /MATERIAL\s+(.+?)\s+SECARA/i.exec(n); return 'Material ' + (m ? m[1] : (g.items[0] ? g.items[0].desc.split(/[ ,]/)[0] : '')) + ' di Jatibarang'; }
    function fresh(g, file) {
      var v = T.data.vendors[g.vendorNo] || {};
      g.items.forEach(function (i) { i.short = shortOf(i.kimap, i.desc); });
      return { id: null, type: T.st ? T.st.type : 'stok', fungsi: T.st ? T.st.fungsi : 'PO', doc: 'lhpb', file: file, g: g, denda: 0,
        lhpbNo: D.lhpbSuggest(usedLhpb(), g.recvDate),
        sp3: { untuk: untukFrom(g), npwp: v.npwp || '', bank: v.bank || '', cabang: v.cabang || '', rek: v.rek || '', atasNama: v.atasNama || g.vendor, plant: 'W202', wbs: '' },
        ldocs: D.LHPB_DOCS.map(function (t, i) { return { t: t, on: D.LHPB_DEF_ON.indexOf(i) >= 0 }; }), bdocs: D.BASTB_DOCS.map(function (t) { return { t: t, on: true }; }),
        kes: 'terima', catatan: '', pic: clone(D.PIC),
        spv: { name: '', jab: 'Supervisor ' + D.FUNGSI.PO + ' Jatibarang', nopek: '' }, asmanF: { name: '', jab: 'Asst. Manager ' + D.FUNGSI.PO + ' Jatibarang' }, bastbOv: null };
    }
    function model(st) {
      var P = st.pic;
      var d = { type: st.type, fungsi: st.fungsi, g: st.g, items: st.g.items, denda: +st.denda || 0, lhpbNo: st.lhpbNo, sp3: st.sp3,
        lhpb: { docs: st.ldocs, kesimpulan: st.kes, catatan: st.catatan }, bastbDocs: st.bdocs,
        sign: { p1: P.irza, p2: P.anisah, p3: P.asman, l1: P.irza, spv: st.spv, asmanF: st.asmanF } };
      var save0 = D.PIC.srmgr; D.PIC.srmgr = P.srmgr || save0;
      var auto = D.bastbReceiver(Object.assign({}, d, { sign: {} }));
      if (st.type === 'stok' && total(st) <= 1e9) auto = { name: P.asman.name, jab: P.asman.jab, tier: auto.tier };
      if (st.type === 'dc' && total(st) <= 1e9) auto = { name: st.asmanF.name, jab: st.asmanF.jab, tier: auto.tier };
      D.PIC.srmgr = save0;
      d.sign.bastb = st.bastbOv || { name: auto.name, jab: auto.jab };
      d.tier = auto.tier;
      return d;
    }
    function total(st) { return st.g.items.reduce(function (a, i) { return a + (+i.value || 0); }, 0); }

    // ================= Render =================
    async function render(view, mode) {
      if (!T.data || T.key !== S.key) {
        view.innerHTML = '<div class="card empty"><div class="ico">⏳</div><h3>Memuat data penerimaan…</h3></div>';
        try { await load(); } catch (e) { view.innerHTML = '<div class="card empty"><h3>Gagal memuat</h3><p>' + esc(e.message) + '</p></div>'; return; }
        if (!inPage()) return;
      }
      var n = T.data.list.length;
      if (mode === 'list') {
        view.innerHTML = '<div class="card card-pad toolbar" style="margin-bottom:14px"><b>' + n + ' penerimaan</b><span class="small muted">dari upload GR</span><span class="spacer"></span>' +
          (canEdit() ? '<a class="btn primary" href="#/terima-gr" data-tg="new">+ Penerimaan baru</a>' : '') + '</div><div id="tgBody"></div>';
        return renderList();
      }
      view.innerHTML = (T.st ? '<div class="card card-pad toolbar" style="margin-bottom:14px"><b>' + (T.st.id ? 'Ubah penerimaan GR ' + esc(T.st.g.gr) : 'Penerimaan baru · GR ' + esc(T.st.g.gr)) + '</b><span class="spacer"></span>' +
        '<a class="btn" href="#/terima-riwayat">Riwayat (' + n + ')</a><button class="btn" data-tg="new">+ Penerimaan baru</button></div>' : '') + '<div id="tgBody"></div>';
      renderNew();
    }
    function renderList() {
      var L = T.data.list.slice().sort(function (a, b) { return (b.g.postDate || '').localeCompare(a.g.postDate || '') || (b.at || '').localeCompare(a.at || ''); });
      $('#tgBody').innerHTML = '<div class="card card-pad">' + (L.length ? '<div class="table-wrap"><table class="grid"><thead><tr><th>Posting date</th><th>Jenis</th><th>No. GR</th><th>PO / RO</th><th>Vendor</th><th class="num">Item</th><th class="num">Nilai GR</th><th>No. LHPB</th><th>Dibuat</th><th></th></tr></thead><tbody>' +
        L.map(function (r) {
          return '<tr><td>' + dot(r.g.postDate) + '</td><td><span class="badge ' + (r.type === 'stok' ? 'ok' : 'ro') + '">' + (r.type === 'stok' ? 'Stok' : 'DC · ' + esc(r.fungsi)) + '</span></td><td class="mono">' + esc(r.g.gr) + '</td><td class="mono">' + esc(r.g.po) + '</td><td>' + esc(r.g.vendor) + '</td>' +
            '<td class="num">' + r.g.items.length + '</td><td class="num">' + rp(total(r)) + '</td><td class="mono small">' + esc(r.lhpbNo) + '</td><td class="small">' + esc(r.by || '') + '<div class="muted">' + esc(ctx.fmtDateTime(r.at)) + '</div></td>' +
            '<td style="white-space:nowrap"><button class="btn sm" data-tg="open" data-id="' + esc(r.id) + '">Buka</button> <button class="btn sm" data-tg="printrec" data-id="' + esc(r.id) + '">Cetak</button>' +
            (canEdit() ? ' <button class="btn sm danger" data-tg="del" data-id="' + esc(r.id) + '" title="Hapus">✕</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty"><h3>Belum ada penerimaan</h3><p>Buka menu <a href="#/terima-gr">Penerimaan Material</a> lalu upload PDF Goods Receipt.</p></div>') + '</div>';
    }
    function renderNew() {
      var st = T.st, type = st ? st.type : (T.type0 || 'stok');
      var types = '<div class="tg-types">' + [['stok', 'STK', 'Material Stok', 'Fungsi SCM'],
        ['dc', 'DC', 'Material Direct Charge (User)', st && st.type === 'dc' ? 'Fungsi ' + st.fungsi + (D.FUNGSI[st.fungsi] !== st.fungsi ? ' (' + D.FUNGSI[st.fungsi] + ')' : '') : 'Fungsi PO / PE / WS / RAM / HSSE']]
        .map(function (t) { return '<button class="tg-type ' + (type === t[0] ? 'on' : '') + '" data-tg-type="' + t[0] + '"><h3><span class="ic">' + t[1] + '</span>' + t[2] + '</h3><p>' + t[3] + '</p></button>'; }).join('') + '</div>';
      var up = '<label class="tg-drop"><input type="file" id="tgFile" accept="application/pdf"><b>Upload dokumen GR (PDF dari SAP)</b><span class="small muted">Klik atau tarik file ke sini — data GR, PO, vendor, tanggal &amp; item terbaca otomatis</span></label>';
      if (!st) { $('#tgBody').innerHTML = types + '<div class="card card-pad">' + up + '</div>'; return; }
      $('#tgBody').innerHTML = types + '<div class="card card-pad" id="tgGR"></div><div class="tg-two"><div class="card card-pad" id="tgData"></div><div class="card card-pad" id="tgSign"></div></div>' +
        '<div class="toolbar tg-dtabs"><div class="rop-seg" id="tgTabs"></div><span class="spacer"></span>' +
        '<button class="btn" data-tg="printall">Cetak / PDF semua</button><button class="btn" data-tg="print">Cetak / PDF dokumen ini</button>' +
        (canEdit() ? '<button class="btn primary" data-tg="save">' + (st.id ? 'Simpan perubahan' : 'Simpan penerimaan') + '</button>' : '') + '</div><div class="tg-docview"><div id="tgDoc"></div></div>';
      renderGR(); renderData(); renderSign(); renderDoc();
    }
    function renderGR() {
      var st = T.st, g = st.g;
      $('#tgGR').innerHTML = '<div class="toolbar"><h3 style="margin:0">Dokumen GR</h3><span class="badge ok">✓ ' + esc(st.file || 'GR') + '</span><span class="spacer"></span>' +
        '<label class="btn sm" style="cursor:pointer">Ganti file GR<input type="file" id="tgFile" accept="application/pdf" hidden></label></div>' +
        '<div class="tg-grbox"><div><span>GR Number</span><b>' + esc(g.gr) + '</b></div><div><span>Receiving date</span><b>' + dot(g.recvDate) + '</b></div><div><span>Posting date</span><b>' + dot(g.postDate) + '</b></div><div><span>PO / RO</span><b>' + esc(g.po) + '</b></div><div><span>OA</span><b>' + esc(g.oa || '—') + '</b></div>' +
        '<div class="w2"><span>Vendor</span><b>' + esc(g.vendor) + '</b> <span class="small muted">· No. ' + esc(g.vendorNo) + '</span></div><div><span>TKDN</span><b>' + (g.tkdn != null ? nf.format(g.tkdn) + '%' : '—') + '</b></div><div><span>Jumlah item</span><b>' + g.items.length + ' item</b></div><div><span>Nilai GR</span><b>' + rp(total(st)) + '</b></div></div>' +
        '<div class="small" style="margin-top:12px;font-weight:700">Item dari GR <span class="muted" style="font-weight:400">— deskripsi singkat diambil dari data material, bisa diedit</span></div>' +
        '<div class="table-wrap" style="max-height:300px;overflow:auto;margin-top:6px"><table class="grid"><thead><tr><th>No</th><th>KIMAP</th><th style="min-width:300px">Deskripsi singkat (LHPB &amp; BASTB)</th><th class="num">Qty</th><th>UoM</th><th class="num">Harga</th><th class="num">Nilai</th></tr></thead><tbody>' +
        g.items.map(function (i, k) { return '<tr><td>' + i.no + '</td><td class="mono">' + esc(i.kimap) + '</td><td><input class="input sm" style="width:100%" data-tg-short="' + k + '" value="' + esc(i.short || i.desc) + '"></td><td class="num">' + nf.format(i.qty) + '</td><td>' + esc(i.uom) + '</td><td class="num">' + rp(i.price) + '</td><td class="num">' + rp(i.value) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    function payHint() { var st = T.st, t = total(st); return 'SP3 — invoice, kwitansi &amp; faktur pajak dikosongkan · Nilai GR <b>' + rp(t) + '</b> tgl ' + dot(st.g.postDate) + ' · Jumlah pembayaran = ' + rp(t) + ' − ' + rp(st.denda) + ' = <b>' + rp(t - (+st.denda || 0)) + '</b>'; }
    function renderData() {
      var st = T.st, cc = st.type === 'stok' ? D.COST.stok : D.COST[st.fungsi], sug = D.lhpbSuggest(usedLhpb(st.id), st.g.recvDate);
      function f(lbl, html, cls) { return '<label class="tg-f ' + (cls || '') + '"><span>' + lbl + '</span>' + html + '</label>'; }
      function inp(attr, v, ph, type) { return '<input class="input" ' + attr + ' value="' + esc(v == null ? '' : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (type ? ' type="' + type + '"' : '') + '>'; }
      $('#tgData').innerHTML = '<h3 style="margin:0 0 10px">Data dokumen</h3><div class="tg-fg">' +
        (st.type === 'dc' ? f('Fungsi user', '<select class="select" id="tgFungsi">' + ['PO', 'PE', 'WS', 'RAM', 'HSSE'].map(function (x) { return '<option value="' + x + '"' + (x === st.fungsi ? ' selected' : '') + '>' + x + ' — ' + D.FUNGSI[x] + '</option>'; }).join('') + '</select>')
          : f('Fungsi', '<input class="input" value="SCM — Material Stok" disabled>')) +
        f('Cost center (otomatis)', '<input class="input mono" value="' + cc + '" disabled>') +
        f('No. LHPB <span class="pill-s">saran: ' + sug + '</span>' + (st.lhpbNo !== sug ? ' <button class="btn sm" data-tg="usesug" type="button">Pakai saran</button>' : ''), inp('data-tg-k="lhpbNo"', st.lhpbNo)) +
        f('Denda keterlambatan (Rp)', inp('data-tg-k="denda"', st.denda, '', 'number')) +
        f('Untuk pembayaran (SP3)', inp('data-tg-s="untuk"', st.sp3.untuk), 'full') +
        f('NPWP vendor', inp('data-tg-s="npwp"', st.sp3.npwp, 'tersimpan per vendor')) + f('Nama bank', inp('data-tg-s="bank"', st.sp3.bank, 'mis. BRI')) +
        f('Cabang', inp('data-tg-s="cabang"', st.sp3.cabang, 'mis. JAKARTA')) + f('No. rekening', inp('data-tg-s="rek"', st.sp3.rek)) +
        f('Atas nama rekening', inp('data-tg-s="atasNama"', st.sp3.atasNama), 'full') + '</div>' +
        '<div class="small muted" id="tgPay" style="margin-top:8px">' + payHint() + '</div>' +
        '<h4 class="tg-h">Hasil pemeriksaan LHPB</h4><div class="tg-ck">' + [['terima', 'Material Sesuai Pesanan (DITERIMA)'], ['tolak', 'Material Tidak Sesuai Pesanan (DITOLAK)'], ['independen', 'Perlu Pengecekan Pihak Independent']]
          .map(function (x) { return '<label><input type="radio" name="tgKes" value="' + x[0] + '"' + (st.kes === x[0] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '</div>' +
        f('Catatan / remark', inp('data-tg-k="catatan"', st.catatan, 'opsional'), 'full') +
        '<h4 class="tg-h">Checklist dokumen LHPB <span class="small muted" style="font-weight:400">— Copy PO, DO &amp; TKDN otomatis tercentang</span></h4><div class="tg-ck">' +
        st.ldocs.map(function (x, i) { return '<div class="tg-row"><input type="checkbox" data-tg-ld="' + i + '"' + (x.on ? ' checked' : '') + '><input class="input sm" data-tg-ldt="' + i + '" value="' + esc(x.t) + '"><button class="btn sm" type="button" data-tg="lddel" data-i="' + i + '" title="Hapus baris">✕</button></div>'; }).join('') +
        '<button class="btn sm" type="button" data-tg="ldadd" style="justify-self:start">+ Tambah dokumen</button></div>' +
        '<h4 class="tg-h">Kelengkapan dokumen BASTB</h4><div class="tg-ck">' + st.bdocs.map(function (x, i) { return '<label><input type="checkbox" data-tg-bd="' + i + '"' + (x.on ? ' checked' : '') + '> ' + esc(x.t) + '</label>'; }).join('') + '</div>';
    }
    function renderSign() {
      var st = T.st, d = model(st), P = st.pic;
      function S2(lbl, key, p, manual) { return '<div class="tg-sg"><span class="l">' + lbl + '</span><input class="input sm" data-tg-p="' + key + '.name" value="' + esc(p.name) + '" placeholder="' + (manual ? 'isi nama' : '') + '"><input class="input sm" data-tg-p="' + key + '.jab" value="' + esc(p.jab) + '"><span class="pill-s ' + (manual ? '' : 'g') + '">' + (manual ? 'manual' : 'default') + '</span></div>'; }
      var body = st.type === 'stok'
        ? '<div class="small b">Pakta Integritas</div>' + S2('1. Menerima', 'irza', P.irza) + S2('2. Memeriksa', 'anisah', P.anisah) + S2('3. Menyetujui', 'asman', P.asman) +
          '<div class="small b" style="margin-top:14px">LHPB</div><div class="small muted" id="tgLsum">' + lsum(st) + '</div>' +
          '<div class="tg-sg"><span class="l">No. pekerja pemeriksa</span><input class="input sm" data-tg-p="anisah.nopek" value="' + esc(P.anisah.nopek || '') + '"></div>'
        : '<div class="small b">Pakta Integritas</div>' + S2('1. Menerima', 'irza', P.irza) + S2('2. Supervisor', 'spv', st.spv, 1) + S2('3. Asman fungsi', 'asmanF', st.asmanF, 1) + S2('4. Menyetujui', 'asman', P.asman) +
          '<div class="small b" style="margin-top:14px">LHPB</div><div class="small muted" id="tgLsum">' + lsum(st) + '</div>' +
          '<div class="tg-sg"><span class="l">No. pekerja supervisor</span><input class="input sm" data-tg-p="spv.nopek" value="' + esc(st.spv.nopek || '') + '"></div>';
      var rc = d.sign.bastb;
      var rule = st.type === 'stok' ? 's/d Rp 1 M → ' + P.asman.name + ' · > 1 M s/d 50 M → ' + P.srmgr.name + ' · > 50 M → GM (isi manual)'
        : 's/d Rp 1 M → Asman fungsi · > 1 M s/d 10 M → Manager fungsi · > 10 M s/d 50 M → ' + P.srmgr.name + ' · > 50 M → GM (isi manual)';
      $('#tgSign').innerHTML = '<div class="toolbar"><h3 style="margin:0">Penandatangan</h3><span class="spacer"></span>' +
        (canEdit() ? '<button class="btn sm" data-tg="picsave" title="Nama & jabatan PIC Receiving / Warehouse / Asst. Manager / Sr Manager saat ini dipakai untuk penerimaan berikutnya">Jadikan PIC default</button>' : '') +
        '<button class="btn sm" data-tg="picreset">Pakai PIC default</button></div><div class="small muted" style="margin:2px 0 6px">Nama &amp; jabatan bisa langsung diedit bila PIC berganti — ikut ke semua dokumen.</div>' + body +
        '<div class="small b" style="margin-top:14px">BASTB — Yang menerima <span class="pill-s">' + esc(d.tier) + '</span></div>' +
        '<div class="tg-sg"><span class="l">Penerima</span><input class="input sm" data-tg-b="name" value="' + esc(rc.name) + '" placeholder="isi nama"><input class="input sm" data-tg-b="jab" value="' + esc(rc.jab) + '"><span class="pill-s ' + (st.bastbOv ? '' : 'g') + '">' + (st.bastbOv ? 'diubah' : 'otomatis') + '</span></div>' +
        '<div class="small muted" style="margin-top:4px">Aturan (nilai GR ' + rp(total(st)) + '): ' + esc(rule) + (st.bastbOv ? ' · <button class="btn sm" data-tg="bauto">Kembali ke otomatis</button>' : '') + '</div>' +
        '<div class="tg-sg"><span class="l">Sr Manager (SP3 &amp; BASTB)</span><input class="input sm" data-tg-p="srmgr.name" value="' + esc(P.srmgr.name) + '"><input class="input sm" data-tg-p="srmgr.jab" value="' + esc(P.srmgr.jab) + '"><span class="pill-s g">default</span></div>' +
        '<div class="small b" style="margin-top:14px">BASTB — Yang menyerahkan</div><div class="small muted">Otomatis vendor GR: <b>' + esc(st.g.vendor) + '</b></div>';
    }
    function lsum(st) {
      var P = st.pic;
      return st.type === 'stok' ? 'TTD kiri <b>' + esc(P.irza.name) + '</b> · TTD kanan <b>' + esc(P.asman.name) + '</b> · kotak pemeriksa <b>' + esc(P.anisah.name) + '</b>'
        : 'TTD kiri <b>' + esc(P.asman.name) + '</b> · TTD kanan <b>' + esc(st.asmanF.name || 'asman fungsi') + '</b> · kotak <b>' + esc(st.spv.name || 'supervisor') + '</b>';
    }
    function docsModel(st) {
      var d = model(st);
      d.sp3 = Object.assign({}, st.sp3, { signName: st.pic.srmgr.name, signTitle: 'Sr Manager Jatibarang Field' });
      return d;
    }
    function renderDoc() {
      var st = T.st;
      $('#tgTabs').innerHTML = Object.keys(DOCS).map(function (k) { return '<button data-tg-doc="' + k + '" class="' + (k === st.doc ? 'on' : '') + '">' + DOCS[k] + '</button>'; }).join('');
      var save0 = D.PIC.srmgr; D.PIC.srmgr = st.pic.srmgr;
      $('#tgDoc').innerHTML = D[st.doc](docsModel(st));
      D.PIC.srmgr = save0;
    }
    function printDocs(st, keys) {
      var save0 = D.PIC.srmgr; D.PIC.srmgr = st.pic.srmgr;
      var html = keys.map(function (k) { return D[k](docsModel(st)); }).join('');
      D.PIC.srmgr = save0;
      var box = document.createElement('div');
      box.className = 'rd-print'; box.innerHTML = html;
      document.body.appendChild(box); document.body.classList.add('rd-printing');
      var title = document.title;
      document.title = (keys.length > 1 ? 'Dokumen Penerimaan' : DOCS[keys[0]]) + ' ' + st.g.gr;
      setTimeout(function () {
        window.print();
        setTimeout(function () { box.remove(); document.body.classList.remove('rd-printing'); document.title = title; }, 500);
      }, 300);
    }

    async function readGR(file) {
      loading('Membaca dokumen GR…');
      try {
        await ctx.loadPdfJs();
        var g = await root.GR.read(file);
        var dup = T.data.list.filter(function (r) { return r.g.gr === g.gr; })[0];
        if (dup && !confirm('GR ' + g.gr + ' sudah pernah disimpan (LHPB ' + dup.lhpbNo + '). Buka data yang tersimpan?\n\nOK = buka data tersimpan · Batal = buat baru dari file ini')) dup = null;
        if (dup) { T.st = clone(dup); T.st.doc = 'lhpb'; }
        else { var type = T.st ? T.st.type : (T.type0 || 'stok'); T.st = fresh(g, file.name); T.st.type = type; }
        toast('GR ' + g.gr + ' terbaca: ' + g.items.length + ' item · ' + rp(total(T.st)));
      } catch (e) { toast('Gagal membaca GR: ' + e.message, true); }
      finally { loading(false); ctx.rerender(); }
    }
    async function saveRec() {
      var st = T.st;
      if (!st.lhpbNo) { toast('Isi nomor LHPB', true); return; }
      var clash = T.data.list.filter(function (r) { return r.id !== st.id && r.lhpbNo === st.lhpbNo; })[0];
      if (clash && !confirm('No. LHPB ' + st.lhpbNo + ' sudah dipakai GR ' + clash.g.gr + '. Tetap simpan?')) return;
      if (st.type === 'dc' && (!st.spv.name || !st.asmanF.name)) { if (!confirm('Nama supervisor / asst. manager fungsi belum diisi. Tetap simpan?')) return; }
      var rec = clone(st); delete rec.doc;
      rec.id = rec.id || 'G' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      var isNew = !st.id;
      rec.at = rec.at || new Date().toISOString(); rec.by = rec.by || S.user.name;
      if (!isNew) { rec.upd = new Date().toISOString(); rec.updBy = S.user.name; }
      loading('Menyimpan penerimaan…');
      try {
        await save(function (cur) {
          var i = cur.list.findIndex(function (r) { return r.id === rec.id; });
          if (i >= 0) cur.list[i] = rec; else cur.list.push(rec);
          if (rec.g.vendorNo) cur.vendors[rec.g.vendorNo] = { npwp: rec.sp3.npwp, bank: rec.sp3.bank, cabang: rec.sp3.cabang, rek: rec.sp3.rek, atasNama: rec.sp3.atasNama };
        }, (isNew ? 'Penerimaan GR ' : 'Ubah penerimaan GR ') + rec.g.gr + ' (' + (rec.type === 'stok' ? 'Stok' : 'DC ' + rec.fungsi) + ') LHPB ' + rec.lhpbNo + ' (' + S.user.name + ')');
        T.st.id = rec.id; T.st.at = rec.at; T.st.by = rec.by;
        toast('Penerimaan GR ' + rec.g.gr + ' tersimpan');
      } catch (e) { toast('Gagal menyimpan: ' + e.message, true); }
      finally { loading(false); ctx.rerender(); }
    }
    async function del(id) {
      var r = T.data.list.filter(function (x) { return x.id === id; })[0];
      if (!r || !confirm('Hapus penerimaan GR ' + r.g.gr + ' (LHPB ' + r.lhpbNo + ')?')) return;
      loading('Menghapus…');
      try {
        await save(function (cur) { cur.list = cur.list.filter(function (x) { return x.id !== id; }); }, 'Hapus penerimaan GR ' + r.g.gr + ' (' + S.user.name + ')');
        if (ctx.audit) ctx.audit('Penerimaan dari GR', 'GR ' + r.g.gr + ' · LHPB ' + r.lhpbNo, r);
        if (T.st && T.st.id === id) T.st = null;
        toast('Penerimaan dihapus');
      } catch (e) { toast('Gagal menghapus: ' + e.message, true); }
      finally { loading(false); ctx.rerender(); }
    }
    async function picSave() {
      var P = T.st.pic;
      if (!confirm('Jadikan nama & jabatan berikut sebagai PIC default untuk penerimaan berikutnya?\n\n' + ['irza', 'anisah', 'asman', 'srmgr'].map(function (k) { return '• ' + P[k].name + ' — ' + P[k].jab; }).join('\n'))) return;
      loading('Menyimpan PIC default…');
      try { await save(function (cur) { cur.pic = clone(P); }, 'PIC default penerimaan (' + S.user.name + ')'); toast('PIC default disimpan'); }
      catch (e) { toast('Gagal: ' + e.message, true); }
      finally { loading(false); }
    }

    // ---------- event (dipasang sekali) ----------
    function inPage() { var r = ctx.route(); return r === 'terima-gr' || r === 'terima-riwayat'; }
    document.addEventListener('click', function (ev) {
      if (!inPage()) return;
      var t = ev.target.closest('[data-tg-type],[data-tg-doc],[data-tg]');
      if (!t) return;
      var st = T.st;
      if (t.hasAttribute('data-tg-type')) {
        var ty = t.getAttribute('data-tg-type');
        T.type0 = ty;
        if (st) { st.type = ty; st.bastbOv = null; }
        return ctx.rerender();
      }
      if (t.hasAttribute('data-tg-doc')) { st.doc = t.getAttribute('data-tg-doc'); return renderDoc(); }
      var a = t.getAttribute('data-tg'), id = t.getAttribute('data-id');
      if (a === 'new') { T.st = null; if (ctx.route() !== 'terima-gr') return; ev.preventDefault(); return ctx.rerender(); }
      if (a === 'open') { T.st = clone(T.data.list.filter(function (r) { return r.id === id; })[0]); T.st.doc = 'lhpb'; if (ctx.route() !== 'terima-gr') location.hash = '#/terima-gr'; else ctx.rerender(); return; }
      if (a === 'printrec') { var r = clone(T.data.list.filter(function (x) { return x.id === id; })[0]); return printDocs(r, Object.keys(DOCS)); }
      if (a === 'del') return del(id);
      if (!st) return;
      if (a === 'save') return saveRec();
      if (a === 'print') return printDocs(st, [st.doc]);
      if (a === 'printall') return printDocs(st, Object.keys(DOCS));
      if (a === 'usesug') { st.lhpbNo = D.lhpbSuggest(usedLhpb(st.id), st.g.recvDate); renderData(); return renderDoc(); }
      if (a === 'ldadd') { st.ldocs.push({ t: 'Dokumen lain', on: true }); renderData(); return renderDoc(); }
      if (a === 'lddel') { st.ldocs.splice(+t.getAttribute('data-i'), 1); renderData(); return renderDoc(); }
      if (a === 'picreset') { st.pic = clone(D.PIC); st.bastbOv = null; renderSign(); return renderDoc(); }
      if (a === 'picsave') return picSave();
      if (a === 'bauto') { st.bastbOv = null; renderSign(); return renderDoc(); }
    });
    document.addEventListener('input', function (ev) {
      if (!inPage() || !T.st) return;
      var t = ev.target, st = T.st, ds = t.dataset;
      if (ds.tgShort != null) st.g.items[+ds.tgShort].short = t.value;
      else if (ds.tgK) { st[ds.tgK] = ds.tgK === 'denda' ? (+t.value || 0) : t.value; if (ds.tgK === 'denda') $('#tgPay').innerHTML = payHint(); }
      else if (ds.tgS) st.sp3[ds.tgS] = t.value;
      else if (ds.tgLdt != null) st.ldocs[+ds.tgLdt].t = t.value;
      else if (ds.tgP) { var kp = ds.tgP.split('.'), o = kp[0] === 'spv' ? st.spv : kp[0] === 'asmanF' ? st.asmanF : st.pic[kp[0]]; o[kp[1]] = t.value;  var ls = $('#tgLsum'); if (ls) ls.innerHTML = lsum(st); }
      else if (ds.tgB) { var d = model(st); st.bastbOv = st.bastbOv || { name: d.sign.bastb.name, jab: d.sign.bastb.jab }; st.bastbOv[ds.tgB] = t.value; }
      else return;
      renderDoc();
    });
    document.addEventListener('change', function (ev) {
      if (!inPage()) return;
      var t = ev.target, st = T.st, ds = t.dataset;
      if (t.id === 'tgFile' && t.files[0]) return readGR(t.files[0]);
      if (!st) return;
      if (t.id === 'tgFungsi') {
        st.fungsi = t.value;
        st.spv.jab = 'Supervisor ' + D.FUNGSI[st.fungsi] + ' Jatibarang'; st.asmanF.jab = 'Asst. Manager ' + D.FUNGSI[st.fungsi] + ' Jatibarang'; st.bastbOv = null;
        var sy = window.scrollY; ctx.rerender(); window.scrollTo(0, sy); return;
      }
      if (ds.tgLd != null) st.ldocs[+ds.tgLd].on = t.checked;
      else if (ds.tgBd != null) st.bdocs[+ds.tgBd].on = t.checked;
      else if (t.name === 'tgKes') st.kes = t.value;
      else return;
      renderDoc();
    });
    // drag & drop PDF ke kotak upload
    document.addEventListener('dragover', function (ev) { if (inPage() && ev.target.closest('.tg-drop')) ev.preventDefault(); });
    document.addEventListener('drop', function (ev) {
      if (!inPage() || !ev.target.closest('.tg-drop')) return;
      ev.preventDefault();
      var f = ev.dataTransfer.files[0];
      if (f) readGR(f);
    });

    return { render: render };
  };
})(this);
