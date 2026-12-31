/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Notifikasi Telegram — bot mengirim info material KRITIS (Re-Order Point W202, General Material).
 * Website statis (tanpa server): pengecekan berjalan di browser setiap kali data dimuat / diupload oleh akun
 * yang punya akses simpan. Material yang sudah dikirim dicatat terenkripsi di data/telegram.js, jadi satu
 * material hanya dikirim SEKALI saat menjadi KRITIS (dikirim lagi kalau sempat pulih lalu kritis lagi).
 * Token bot & daftar penerima juga disimpan terenkripsi di file yang sama (bukan di kode / repo publik).
 */
(function (root) {
  'use strict';
  var PATH = 'data/telegram.js', VAR = 'MW_TG', NOTE = 'Notifikasi Telegram (bot)';
  var SITE = 'https://irzaarfrida.github.io/WAREHOUSE-JATIBARANG/';
  var MAXLEN = 3900;

  root.TelegramModule = function (ctx) {
    var S = ctx.S, esc = ctx.esc;
    var nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
    var nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
    var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var T = null, busy = false, lastRun = 0, tries = 0;

    function h(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function q0(n) { return n == null || !isFinite(n) ? '–' : nf0.format(Math.round(n)); }
    function q1(n) { return n == null || !isFinite(n) ? '–' : nf1.format(n); }
    function rp(n) { return n == null || !isFinite(n) ? '–' : 'Rp ' + nf0.format(Math.round(n)); }
    function fd(s) { if (!s) return '–'; var p = String(s).slice(0, 10).split('-'); return +p[2] + ' ' + BLN[+p[1] - 1] + ' ' + p[0]; }
    function now() { return new Date().toISOString(); }
    function empty() { return { token: '', to: [], opt: { kritis: true, reorder: true, sb: true, draft: true, pulih: true, ulang: 7, order: true }, sent: {}, log: [] }; }

    async function load(force) {
      if (!T || force) T = Object.assign(empty(), (await ctx.pass().readJSON(PATH)) || {});
      T.opt = Object.assign(empty().opt, T.opt || {});
      return T;
    }
    function save(mutate, msg) {
      return ctx.pass().atomic(PATH, VAR, NOTE, function (cur) { var c = Object.assign(empty(), cur || {}); c.opt = Object.assign(empty().opt, c.opt || {}); return mutate(c) || c; }, msg)
        .then(function (d) { T = d; return d; });
    }

    // ---------- kirim ke Telegram ----------
    // Kirim sebagai form biasa (tanpa header JSON) supaya browser tidak melakukan "preflight" CORS yang ditolak Telegram.
    function form(params) { var f = new URLSearchParams(); Object.keys(params || {}).forEach(function (k) { var v = params[k]; f.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v)); }); return f; }
    async function api(token, method, params) {
      var url = 'https://api.telegram.org/bot' + token + '/' + method;
      try {
        var r = await fetch(url, { method: 'POST', body: form(params) });
        var j = await r.json();
        if (!j.ok) throw new Error(j.description || ('HTTP ' + r.status));
        return j.result;
      } catch (e) {
        if (method !== 'sendMessage' || !(e instanceof TypeError)) throw e;
        // balasan tidak bisa dibaca browser: kirim tanpa membaca balasan (pesan tetap terkirim)
        await fetch(url, { method: 'POST', mode: 'no-cors', body: form(params) });
        return { opaque: true };
      }
    }
    // topik per penerima: rop (Re-Order Point), order (Call Order disetujui), rkm (RKM / jadwal spud). Default semua aktif.
    var TOPICS = [['rop', 'ROP'], ['order', 'Call Order'], ['rkm', 'RKM / Spud']];
    function wants(x, topic) { return x.on !== false && String(x.id || '').trim() && (!topic || !x.tp || x.tp[topic] !== false); }
    async function broadcast(D, texts, topic) {
      var to = (D.to || []).filter(function (x) { return wants(x, topic); }), ok = 0, err = [];
      for (var i = 0; i < to.length; i++) {
        for (var j = 0; j < texts.length; j++) {
          try { await api(D.token, 'sendMessage', { chat_id: String(to[i].id).trim(), text: texts[j], parse_mode: 'HTML', disable_web_page_preview: true }); if (j === 0) ok++; }
          catch (e) { err.push((to[i].name || to[i].id) + ': ' + e.message); break; }
          await new Promise(function (res) { setTimeout(res, 120); });
        }
      }
      return { ok: ok, total: to.length, err: err };
    }
    function chunk(head, lines) {
      var out = [], cur = head;
      lines.forEach(function (l) { if ((cur + '\n' + l).length > MAXLEN) { out.push(cur); cur = '<i>(lanjutan)</i>'; } cur += '\n' + l; });
      out.push(cur); return out;
    }

    // ---------- isi pesan ----------
    function dataLine(R) {
      var sd = (S.idx && S.idx.homeDate) || (S.ds.stock && S.ds.stock.date);
      return 'Data: stok W202 per ' + fd(sd) + ' · transaksi ZMB51 s.d. ' + fd(R.cut);
    }
    function dataStamp(R) { return ((S.idx && S.idx.homeDate) || (S.ds.stock && S.ds.stock.date) || '') + '|' + (R.cut || ''); }
    // ---------- template pesan (bisa diubah di Pengaturan) ----------
    // *teks* = tebal, _teks_ = miring, {kode} = diisi otomatis. Baris yang memuat kode kosong otomatis disembunyikan.
    var TPL = {
      detail: '{ikon} *MATERIAL {status}* — Re-Order Point W202\n\n*{kimap}*\n{deskripsi}\n\n' +
        '📦 Stok aktual *{stok}* · O/S {os} → tersedia *{tersedia} {satuan}*\n' +
        '🛡 Safety stock {ss} · ROP/Min {rop} · Max {max} {satuan}\n' +
        '🚚 PO outstanding {po} · tersedia + PO {tersedia_po} {satuan}\n' +
        '📉 Pemakaian rata-rata {pemakaian} {satuan}/bulan ({basis}) · {tier}\n\n' +
        '➡ *Qty to be order: {qty_order} {satuan}*\n💰 Estimasi nilai *{nilai_order}* (harga {harga})\n' +
        '📄 {kontrak}\n🔁 Bisa STO – tersedia {sto}\n✎ Disesuaikan manual: {penyesuaian}\n{catatan}\n\n_{data}_\n🔗 {link}',
      baris: '{no}. {ikon} *{kimap}* {deskripsi_singkat}\n    stok aktual {stok} · tersedia {tersedia} / SS {ss} / ROP {rop} {satuan} → order *{qty_order}* ({nilai_order})\n    {status_lama} sejak {sejak} ({lama_hari} hari)',
      detailSB: '{ikon} *MATERIAL {status}* — D&P · Chemical · OCTG W202\n\n*{kimap}*\n{deskripsi}\n🏷 {kelompok}\n\n' +
        '📍 *Mencapai re-order point*: tersedia *{tersedia} {satuan}* ≤ titik ROP *{rop} {satuan}*\n' +
        '📦 Stok aktual {stok} · O/S {os} → tersedia {tersedia} {satuan}\n' +
        '🛡 Safety stock {ss} · ROP/Min {rop} · Max {max} {satuan}\n' +
        '🚚 PO outstanding {po} · tersedia + PO {tersedia_po} {satuan}\n' +
        '📉 Pemakaian rata-rata {pemakaian} {satuan}/bulan\n\n' +
        '🔁 *Pilihan STO Zona 7*: {pilihan_sto}\n' +
        '➡ *Saran Call Order: {qty_order} {satuan}* (s.d. Max)\n💰 Estimasi nilai *{nilai_order}* (harga {harga})\n' +
        '📄 {kontrak}\n✎ Disesuaikan manual: {penyesuaian}\n{catatan}\n\n_{data}_\n🔗 {link}',
      barisSB: '{no}. {ikon} *{kimap}* {deskripsi_singkat}\n    stok aktual {stok} · tersedia {tersedia} / ROP {rop} {satuan} → {tindakan}\n    {status_lama} sejak {sejak} ({lama_hari} hari)',
      draft: '📝 *DRAFT CALL ORDER* — W202 (belum disetujui)\n{jumlah} material re-order · estimasi {estimasi}\n\n{daftar}\n\n_File terlampir bertanda DRAFT. Untuk adjust qty / kontrak / sumber lalu download final, buka:_\n🔗 {link}',
      aktivasi: '📋 *NOTIFIKASI RE-ORDER POINT W202 AKTIF*\nDaftar material yang saat ini {jenis}:\n{jumlah} material ({rincian}) · estimasi order {estimasi}\n_{data}_',
      baru: '🔴 *{jumlah} MATERIAL BARU {jenis}* — Re-Order Point W202\n{rincian} · estimasi order {estimasi}\n_{data}_',
      ingat: '⏰ *PENGINGAT {periode} — MASIH {jenis} & PERLU ORDER*\nData sudah diperbarui, tetapi {jumlah} material di bawah ini belum pulih ({rincian}) · estimasi order {estimasi}\n_{data}_',
      pulih: '🟢 *SUDAH TIDAK {jenis}* — Re-Order Point W202',
      order: '✅ *{jenis_order} DISETUJUI* — Call Order W202\n\n*{judul}*\n📄 {kontrak}\n🧾 {no_order} · {tanggal} · oleh {oleh}\n\n{daftar}\n\n💰 Total *{total}*\n🔗 {link}',
      spud: '⚠ {ikon} *H-{hari} {pekerjaan}* — *{sumur}*\n📅 {label_tanggal}: {tanggal} · Warehouse W202\n📦 Material teralokasi {jumlah} item — {ringkasan}\nMaterial yang *belum tersedia*:\n\n{daftar}\n\n🔗 {link}',
      spudBaris: '{no}. *{kimap}* {deskripsi_singkat}\n    alokasi {alokasi} {satuan} · dari stok {dari_stok} · {status_material}',
      keluar: '📦 *MATERIAL TERALOKASI ABI KELUAR* — Warehouse W202\n_ZMB51 tidak mencatat tujuan sumur — mohon dicek apakah dipakai untuk sumur/proyek berikut._\n\n{daftar}\n\n🔗 {link}',
      keluarBaris: '{no}. *{kimap}* {deskripsi_singkat}\n    keluar {qty_keluar} {satuan} ({periode_keluar})\n    teralokasi: {alokasi_sumur}'
    };
    var TPL_INFO = [
      ['detail', 'Pesan detail per material', 'dikirim saat material baru menjadi KRITIS / RE-ORDER'],
      ['baris', 'Baris daftar material', 'dipakai di pesan ringkasan & pengingat (satu blok per material)'],
      ['detailSB', 'Pesan detail D&P / Chemical / OCTG', 'dikirim saat material D&P / Chemical / OCTG mencapai KRITIS / RE-ORDER'],
      ['barisSB', 'Baris daftar D&P / Chemical / OCTG', 'dipakai di pesan ringkasan & pengingat untuk material D&P / Chemical / OCTG'],
      ['aktivasi', 'Judul pesan aktivasi', 'pengiriman pertama, diikuti daftar material'],
      ['baru', 'Judul ringkasan material baru', 'bila dalam satu upload ada lebih dari 8 material baru'],
      ['ingat', 'Judul pengingat ulang', 'pengingat material yang masih kritis / re-order'],
      ['pulih', 'Judul info pulih', 'diikuti daftar material yang sudah AMAN'],
      ['draft', 'Draft Call Order (otomatis)', 'dikirim sesudah notifikasi material baru KRITIS / RE-ORDER, bersama file Word / Excel bertanda DRAFT — link membuka Call Order yang sudah terisi'],
      ['order', 'Call Order disetujui', 'dikirim saat kertas kerja RO (Word/PDF) atau Excel BAU di-download di Call Order — file dokumennya ikut dikirim sesudah pesan ini'],
      ['spud', 'RKM — material ABI belum tersedia (H-30)', 'dikirim mulai H-30 sebelum est. spud / target proyek, hanya bila ada material teralokasi yang kurang atau masih menunggu PO — penerima topik RKM / Spud'],
      ['spudBaris', 'RKM — baris material belum tersedia', 'satu blok per material yang kurang / menunggu PO'],
      ['keluar', 'RKM — material teralokasi keluar', 'dikirim saat ZMB51 baru menunjukkan material yang dialokasikan ke sumur/proyek aktif sudah keluar'],
      ['keluarBaris', 'RKM — baris material keluar', 'satu blok per material di pesan material teralokasi keluar']];
    var VARS_S = [['ikon', '🛢 / 🏗'], ['hari', 'sisa hari'], ['pekerjaan', 'SPUD DRILLING / SPUD WORKOVER / TARGET PROYEK'], ['sumur', 'nama sumur / proyek'], ['label_tanggal', 'Est. spud / Target'], ['tanggal', 'tanggal spud / target'],
      ['jumlah', 'jumlah material'], ['ringkasan', '✅ siap · 🟡 tunggu PO · 🔴 kurang'], ['daftar', 'daftar material (baris)'], ['link', 'tautan Monitoring RKM'],
      ['no', 'nomor urut'], ['kimap', 'nomor material'], ['deskripsi_singkat', 'deskripsi ≤44 huruf'], ['alokasi', 'qty alokasi'], ['satuan', 'UoM'], ['dari_stok', 'tertutup stok'], ['dari_po', 'tertutup PO'], ['kurang', 'qty kurang'], ['status_material', '✅ siap / 🟡 tunggu PO / 🔴 kurang n'],
      ['qty_keluar', 'qty keluar (ZMB51)'], ['periode_keluar', 'tanggal keluar'], ['alokasi_sumur', 'sumur/proyek yang mengalokasikan']];
    var VARS_O = [['jenis_order', 'RELEASE ORDER / BAU'], ['judul', 'judul grup / kontrak'], ['kontrak', 'OA + vendor, atau sumber BAU'], ['no_order', 'nomor riwayat order'], ['tanggal', 'tanggal & jam'],
      ['oleh', 'akun yang men-download'], ['daftar', 'daftar material & qty'], ['total', 'total nilai'], ['link', 'tautan Riwayat Order']];
    var VARS_M = [['kimap', 'nomor material'], ['deskripsi', 'deskripsi lengkap'], ['deskripsi_singkat', 'deskripsi ≤48 huruf'], ['status', 'KRITIS / RE-ORDER'], ['ikon', '🔴 / 🟠'], ['tier', 'TIER FM'],
      ['stok', 'stok SAP (ZNORMAL + ZSURPLUS)'], ['os', 'O/S transaksi + manual (±)'], ['reservasi', 'reservasi MB25 (info)'], ['tersedia', 'stok tersedia'], ['satuan', 'UoM'], ['ss', 'safety stock'], ['rop', 'ROP/Min'], ['max', 'Max'], ['po', 'PO outstanding'], ['tersedia_po', 'tersedia + PO'],
      ['pemakaian', 'rata-rata/bulan'], ['basis', 'basis pemakaian'], ['qty_order', 'qty to be order'], ['nilai_order', 'estimasi nilai (Rp)'], ['harga', 'harga satuan'], ['oa', 'nomor OA'], ['vendor', 'vendor'], ['sisa_kontrak', 'sisa nilai kontrak'],
      ['kontrak', 'OA + vendor + sisa, atau "Belum ada kontrak"'], ['sto', 'W201/W204 bila bisa STO'], ['penyesuaian', 'catatan adjust manual'], ['catatan', 'catatan sistem'], ['link', 'tautan ke web'], ['data', 'tanggal data'],
      ['no', 'nomor urut (daftar)'], ['sejak', 'tanggal mulai kritis (pengingat)'], ['lama_hari', 'lama kritis (pengingat)'], ['status_lama', 'status (pengingat)']];
    var VARS_B = [['kelompok', 'D&P / Chemical / OCTG'], ['pilihan_sto', 'stok Tambun & Subang (khusus web Jatibarang)'], ['tindakan', 'ringkas: call order … (baris daftar)']];
    var VARS_D = [['jumlah', 'jumlah material'], ['estimasi', 'total estimasi nilai'], ['daftar', 'daftar per kontrak / BAU / pilihan STO'], ['link', 'tautan Call Order (isi otomatis)']];
    var VARS_H = [['jumlah', 'jumlah material'], ['rincian', '🔴 n KRITIS · 🟠 n RE-ORDER'], ['estimasi', 'total estimasi order'], ['jenis', 'KRITIS / RE-ORDER'], ['periode', 'MINGGUAN, dst.'], ['data', 'tanggal data']];

    function tplOf(D, k) { var t = D && D.tpl && D.tpl[k]; return t && String(t).trim() ? t : TPL[k]; }
    function fillT(tpl, v, raw) {
      return String(tpl).replace(/\r/g, '').split('\n').map(function (line) {
        var keys = [], bad = false;
        line.replace(/\{([a-z_]+)\}/g, function (m0, k) { if (k in v) { keys.push(k); if (v[k] === '' || v[k] == null) bad = true; } return m0; });
        if (bad) return null;
        var tok = [];
        var t = line.replace(/\{([a-z_]+)\}/g, function (m0, k) { if (!(k in v)) return m0; tok.push(raw && raw[k] ? v[k] : h(v[k])); return '\u0001' + (tok.length - 1) + '\u0002'; });
        t = h(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s).,:;!?])/g, '$1<i>$2</i>');
        return t.replace(/\u0001(\d+)\u0002/g, function (m0, n) { return tok[+n]; });
      }).filter(function (l) { return l !== null; }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }
    function varsM(r, R, extra) {
      var link = '<a href="' + SITE + '#/rop-cek/' + encodeURIComponent(r.m) + '">Buka Analisis Pergerakan Material</a>';
      var v = {
        kimap: r.m, deskripsi: r.d || '', deskripsi_singkat: String(r.d || '').slice(0, 48), status: r.status, ikon: r.status === 'KRITIS' ? '🔴' : '🟠', tier: r.tier || '',
        stok: q0(r.stock), os: (function () { var o = (r.osM || 0) - (r.osT || 0); return o ? (o > 0 ? '+' : '') + q0(o) : '0'; })(), reservasi: q0(r.res), tersedia: q0(r.avail), satuan: r.u || '', ss: q1(r.rSs), rop: q0(r.rRop), max: q0(r.rMax), po: q0(r.poOut), tersedia_po: q0(r.availPO),
        pemakaian: q1(r.rAvg), basis: r.basis || '', qty_order: q0(r.qtyOrder), nilai_order: r.price > 0 ? rp(r.valOrder) : '', harga: r.price > 0 ? rp(r.price) : '',
        oa: r.oa || '', vendor: r.vendor || '', sisa_kontrak: r.oa && r.sisa != null ? rp(r.sisa) : '',
        kontrak: r.oa ? 'OA ' + r.oa + (r.vendor ? ' – ' + r.vendor : '') + (r.sisa != null ? ' · sisa nilai ' + rp(r.sisa) : '') : 'Belum ada kontrak / OA',
        sto: r.sto ? 'W201: ' + q0(r.w201) + ' · W204: ' + q0(r.w202) + ' ' + (r.u || '') : '', penyesuaian: adjTxt(r),
        catatan: (r.notes || []).slice(0, 3).map(function (n) { return '• ' + n; }).join('\n'), link: link, data: dataLine(R), no: '', sejak: '', lama_hari: '', status_lama: ''
      };
      if (r.sb) {
        var u = r.u || '', need = needQty(r), opts = stoOpts(r);
        Object.assign(v, { status: lab(r), ikon: lab(r) === 'KRITIS' ? '🔴' : '🟠', tier: r.group || 'D&P / Chemical / OCTG', kelompok: r.group || 'D&P / Chemical / OCTG',
          ss: q1(r.ss), rop: q0(r.rop), max: q0(r.max), pemakaian: q1(r.avg), qty_order: q0(need), nilai_order: need && r.price > 0 ? rp(need * r.price) : '',
          pilihan_sto: opts ? opts.map(function (o) { return o.name + ' (' + o.p + ') ' + q0(o.q); }).join(' · ') + ' ' + u : '',
          tindakan: (opts ? 'STO zona 7 / ' : '') + 'call order ' + q0(need) + ' ' + u + (r.price > 0 ? ' (' + rp(need * r.price) + ')' : ''), sto: '' });
      } else Object.assign(v, { kelompok: '', pilihan_sto: '', tindakan: '' });
      return Object.assign(v, extra || {});
    }
    var RAW = { link: true };
    // Penyesuaian manual: yang ditampilkan bagian 3 (timpa SS / ROP / Max langsung) & 4 (MOQ / qty langsung, bila diisi). Max yang ditimpa = kapasitas simpan gudang (default).
    function adjTxt(r) {
      var a = r.adj; if (!a) return '';
      var u = r.u ? ' ' + r.u : '', parts = [];
      if (a.ss != null) parts.push('Safety stock ' + q1(+a.ss) + u);
      if (a.rop != null) parts.push('ROP ' + q0(+a.rop) + u);
      if (a.max != null) parts.push('Max ' + q0(+a.max) + u + ' — ' + (a.maxNote || 'sesuai kapasitas simpan gudang'));
      if (a.lot != null) parts.push('MOQ ' + q0(+a.lot) + u);
      if (a.qty != null) parts.push('Qty order ' + q0(+a.qty) + u + ' (langsung)');
      return parts.join(' · ');
    }
    // STO_ZONA true: D&P/Chemical/OCTG menampilkan pilihan STO dari plant Zona 7 lain; false: langsung Call Order (kontrak / BAU)
    var STO_ZONA = false; // Jatibarang: D&P / Chemical / OCTG langsung Call Order
    var PLANT_NM = { W201: 'Subang', W204: 'Tambun', W202: 'Jatibarang' };
    function stoOpts(r) {
      if (!STO_ZONA || !r.sb) return null;
      var o = [{ p: 'W204', q: r.w202 || 0 }, { p: 'W201', q: r.w201 || 0 }].map(function (x) { x.name = PLANT_NM[x.p]; return x; });
      return o.some(function (x) { return x.q > 0; }) ? o : null;
    }
    // D&P / Chemical / OCTG dinotifikasi sebagai KRITIS (di bawah SS) / RE-ORDER (di bawah ROP)
    function lab(r) { return r.sb ? (r.lvl === 'KRITIS' || (r.ss > 0 && r.avail < r.ss) ? 'KRITIS' : 'RE-ORDER') : r.status; }
    var ST_ORD = { 'KRITIS': 0, 'RE-ORDER': 1 };
    function stOrd(a, b) { return (ST_ORD[lab(a)] != null ? ST_ORD[lab(a)] : 9) - (ST_ORD[lab(b)] != null ? ST_ORD[lab(b)] : 9) || (a.sb ? 1 : 0) - (b.sb ? 1 : 0); }
    function needQty(r) {
      if (!r.sb) return r.qtyOrder;
      var a = r.sbAdj || {}, at = r.availPO != null ? r.availPO : (r.avail || 0) + (r.poOut || 0);
      var n = a.qty != null ? (r.procQty || 0) : Math.max(0, (r.max || 0) - at), lot = a.lot;
      return lot > 0 && n > 0 && a.qty == null ? Math.ceil(n / lot) * lot : n; // kebutuhan s.d. Max (tanpa STO), dibulatkan kelipatan MOQ bila diatur
    }
    function jenisTxt(D) { return D.opt.reorder !== false || D.opt.sb !== false ? 'KRITIS / RE-ORDER' : 'KRITIS'; }
    // ---------- Monitoring RKM: jadwal spud/target H-30 & material teralokasi keluar ----------
    function withList(tpl, v, lines) {
      var parts = String(tpl).split('{daftar}'), head = fillT(parts[0], v, RAW), tail = parts.length > 1 ? fillT(parts.slice(1).join(''), v, RAW) : '';
      var out = [], cur = head;
      var first = true;
      lines.forEach(function (l) { if ((cur + '\n\n' + l).length > MAXLEN - tail.length - 4) { out.push(cur); cur = '<i>(lanjutan)</i>'; first = false; } cur += (first && cur ? '\n\n' : cur ? '\n' : '') + l; first = false; });
      out.push(cur + (tail ? '\n\n' + tail : ''));
      return out;
    }
    function rkmLink() { return '<a href="' + SITE + '#/rkm">Buka Monitoring RKM</a>'; }
    // w: { tipe: 'SUB'|'SUR', name, kerja, tanggal, hari, siap, po, kurang, items: [{ m, d, u, qty, fromS, fromP, short, st }] }
    function spudMsgs(w, D) {
      var sub = w.tipe !== 'SUR';
      var ring = ['✅ siap ' + w.siap].concat(w.po ? ['🟡 tunggu PO ' + w.po] : []).concat(w.kurang ? ['🔴 kurang ' + w.kurang] : []).join(' · ');
      var lines = w.items.map(function (it, i) {
        return fillT(tplOf(D, 'spudBaris'), { no: i + 1, kimap: it.m, deskripsi_singkat: String(it.d || '').slice(0, 44), alokasi: q0(it.qty), satuan: it.u || '', dari_stok: q0(it.fromS || 0), dari_po: it.fromP ? q0(it.fromP) : '',
          kurang: it.short ? q0(it.short) : '', status_material: it.short ? '🔴 kurang ' + q0(it.short) : it.fromP ? '🟡 tunggu PO ' + q0(it.fromP) : '✅ siap' }, RAW);
      });
      return withList(tplOf(D, 'spud'), { ikon: sub ? '🛢' : '🏗', hari: w.hari, pekerjaan: sub ? 'SPUD ' + String(w.kerja || 'sumur').toUpperCase() : 'TARGET PROYEK', sumur: w.name, label_tanggal: sub ? 'Est. spud' : 'Target',
        tanggal: w.tanggal, jumlah: w.total || w.items.length, ringkasan: ring, link: rkmLink() }, lines);
    }
    // list: [{ m, d, u, q, periode, wells: 'JTB-031 24 (15 Jan 2027), …' }]
    function keluarMsgs(list, D) {
      var lines = list.map(function (x, i) {
        return fillT(tplOf(D, 'keluarBaris'), { no: i + 1, kimap: x.m, deskripsi_singkat: String(x.d || '').slice(0, 44), qty_keluar: q0(x.q), satuan: x.u || '', periode_keluar: x.periode, alokasi_sumur: x.wells }, RAW);
      });
      return withList(tplOf(D, 'keluar'), { link: rkmLink() }, lines);
    }
    async function rkmTexts(o) {
      var D = await load(), out = [];
      (o.spud || []).forEach(function (w) { out = out.concat(spudMsgs(w, D)); });
      if (o.used && o.used.length) out = out.concat(keluarMsgs(o.used, D));
      return out;
    }
    var RKM_SAMPLE = {
      w: { tipe: 'SUB', name: 'CONTOH-012', kerja: 'Drilling', tanggal: '25 Jan 2027', hari: 30, siap: 2, po: 1, kurang: 1, total: 4, items: [
        { m: '766230000037', d: 'FLANGE,SO,CS,A105,RF-SSF,150LB,2IN', u: 'PCS', qty: 24, fromS: 22, short: 2 },
        { m: '603534000054', d: 'GAUGE,PRESS,BTUBE,4-1/2IN', u: 'PCS', qty: 4, fromS: 1, fromP: 3 }] },
      used: [{ m: '766230000037', d: 'FLANGE,SO,CS,A105,RF-SSF,150LB,2IN', u: 'PCS', q: 5, periode: '20 Des 2026', wells: 'CONTOH-012 24 (25 Jan 2027)' }]
    };
    // ---------- Call Order disetujui (download kertas kerja RO / Excel BAU) ----------
    // o: { kind: 'RO'|'BAU', id, by, title, kontrak, items: [{ m, d, u, qty, price, cur, src }] }
    function orderMsg(o, D) {
      var tot = 0, lines = o.items.map(function (x, i) {
        var v = x.qty > 0 && x.price != null ? x.qty * x.price : null; if (v) tot += v;
        return (i + 1) + '. <b>' + h(x.m) + '</b> ' + h(String(x.d || '').slice(0, 48)) + '\n    ' + q0(x.qty) + ' ' + h(x.u || '') + (x.src ? ' dari ' + h(x.src) : '') + (x.price != null ? ' × ' + rp(x.price) + ' = ' + rp(v) : '');
      });
      if (lines.length > 25) lines = lines.slice(0, 25).concat(['<i>… ' + (o.items.length - 25) + ' material lainnya (lihat Riwayat Order)</i>']);
      var d = new Date(), tgl = d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      var t = fillT(tplOf(D, 'order'), { jenis_order: o.kind === 'BAU' ? 'BANTUAN ANTAR UNIT (BAU)' : 'RELEASE ORDER', judul: o.title || '', kontrak: o.kontrak || '', no_order: o.id || '', tanggal: tgl, oleh: o.by || '',
        daftar: lines.join('\n'), total: tot ? rp(tot) : '', link: '<a href="' + SITE + '#/riwayat">Buka Riwayat Order</a>' }, { link: true, daftar: true });
      return t.length > MAXLEN ? t.slice(0, MAXLEN - 20) + '\n<i>(terpotong)</i>' : t;
    }
    // file: { blob, name } — dokumen (Word/PDF kertas kerja atau Excel BAU) ikut dikirim ke setiap penerima
    async function sendDoc(token, chatId, file, caption) {
      var url = 'https://api.telegram.org/bot' + token + '/sendDocument';
      var fd = function () { var f = new FormData(); f.append('chat_id', chatId); f.append('document', file.blob, file.name); if (caption) { f.append('caption', caption); f.append('parse_mode', 'HTML'); } return f; };
      try {
        var r = await fetch(url, { method: 'POST', body: fd() }), j = await r.json();
        if (!j.ok) throw new Error(j.description || ('HTTP ' + r.status));
      } catch (e) {
        if (!(e instanceof TypeError)) throw e;
        await fetch(url, { method: 'POST', mode: 'no-cors', body: fd() });
      }
    }
    async function notifyOrder(o, file) {
      var D = await load(true);
      if (!D.token || D.opt.order === false || !(D.to || []).some(function (x) { return wants(x, 'order'); })) return null;
      var res = await broadcast(D, [orderMsg(o, D)], 'order');
      if (file && file.blob) {
        var to = (D.to || []).filter(function (x) { return wants(x, 'order'); }), cap = '📎 ' + h(file.name) + (o.id ? ' · ' + h(o.id) : '');
        res.doc = 0;
        for (var i = 0; i < to.length; i++) {
          try { await sendDoc(D.token, String(to[i].id).trim(), file, cap); res.doc++; }
          catch (e) { res.err.push((to[i].name || to[i].id) + ' (dokumen): ' + e.message); }
          await new Promise(function (r2) { setTimeout(r2, 150); });
        }
      }
      return res;
    }
    function detailMsg(r, R, D) { return fillT(tplOf(D, r.sb ? 'detailSB' : 'detail'), varsM(r, R), RAW); }
    function varsH(list, R, D, more) {
      var n = function (st) { return list.filter(function (r) { return lab(r) === st; }).length; }, nb = list.filter(function (r) { return r.sb; }).length;
      var rin = [['🔴', 'KRITIS'], ['🟠', 'RE-ORDER']].map(function (x) { var c = n(x[1]); return c ? x[0] + ' ' + c + ' ' + x[1] : ''; }).filter(Boolean).join(' · ') + (nb ? ' — ' + nb + ' D&P/Chemical/OCTG' : '');
      return Object.assign({ jumlah: String(list.length), rincian: rin || '0 material', estimasi: rp(list.reduce(function (a, r) { return a + ((r.sb ? needQty(r) * (r.price || 0) : r.valOrder) || 0); }, 0)),
        jenis: jenisTxt(D), periode: '', data: dataLine(R) }, more || {});
    }
    function listMsgs(list, R, D, key, more, sentMap) {
      list = list.slice().sort(stOrd);
      var head = fillT(tplOf(D, key), varsH(list, R, D, more), RAW) + '\n';
      var lines = list.map(function (r, i) {
        var s = sentMap && sentMap[r.m], ex = { no: String(i + 1) };
        if (s && s.since) { ex.sejak = fd(s.since); ex.lama_hari = String(Math.max(1, Math.round((Date.now() - Date.parse(s.since)) / 864e5))); ex.status_lama = lab(r).toLowerCase(); }
        return fillT(tplOf(D, r.sb ? 'barisSB' : 'baris'), varsM(r, R, ex), RAW);
      });
      var out = chunk(head, lines);
      out[out.length - 1] += '\n\n🔗 <a href="' + SITE + '#/rop">Buka Notifikasi Re-Order Point</a>';
      return out;
    }
    function watched(R, D) {
      var want = { 'KRITIS': D.opt.kritis !== false, 'RE-ORDER': D.opt.reorder !== false };
      var gen = (R.rutin || []).filter(function (r) { return want[r.status]; });
      if (D.opt.sb === false) return gen;
      return gen.concat((R.sb || []).filter(function (r) { return !r.off && (r.status === 'PERLU PENGADAAN' || r.status === 'BISA STO'); }));
    }

    // ---------- Draft Call Order otomatis (file DRAFT + link Call Order terisi) ----------
    function draftSpec(list) {
      return list.map(function (r) { var q = Math.round(needQty(r) || 0); return q > 0 ? { m: r.m, qty: q, mode: r.sb ? (stoOpts(r) ? 'sto' : 'ro') : 'auto' } : null; }).filter(Boolean);
    }
    function draftLink(spec) { return SITE + '#/co-draft/' + spec.map(function (x) { return x.m + '~' + x.mode + '~' + x.qty; }).join('_'); }
    function draftMsgs(dr, spec, D) {
      var tot = 0, lines = [];
      dr.groups.forEach(function (g) {
        var gl = ['<b>' + h(g.title) + '</b>'];
        g.items.forEach(function (x, i) {
          var v = x.qty > 0 && x.price != null ? x.qty * x.price : null; if (v && g.kind !== 'STO') tot += v;
          gl.push((i + 1) + '. <b>' + h(x.m) + '</b> ' + h(String(x.d || '').slice(0, 44)) + '\n    ' + (g.kind === 'STO' ? 'butuh ' : '') + q0(x.qty) + ' ' + h(x.u || '') +
            (g.kind === 'STO' ? ' · ' + h(x.opt || '') : x.price != null ? ' × ' + rp(x.price) + ' = ' + rp(v) : ''));
        });
        lines.push(gl.join('\n'));
      });
      return withList(tplOf(D, 'draft'), { jumlah: String(spec.length), estimasi: rp(tot), link: '<a href="' + draftLink(spec) + '">Buka Call Order (draft terisi otomatis)</a>' }, lines);
    }
    async function sendDraft(list, R, D) {
      if (!ctx.draft) return null;
      var spec = draftSpec(list); if (!spec.length) return null;
      var dr = await ctx.draft(spec); if (!dr || !dr.groups.length) return null;
      var res = await broadcast(D, draftMsgs(dr, spec, D), 'rop'), to = (D.to || []).filter(function (x) { return wants(x, 'rop'); });
      for (var f = 0; f < dr.files.length; f++) for (var i = 0; i < to.length; i++) {
        try { await sendDoc(D.token, String(to[i].id).trim(), dr.files[f], '📝 ' + h(dr.files[f].name)); } catch (e) { res.err.push((to[i].name || to[i].id) + ' (draft): ' + e.message); }
        await new Promise(function (r2) { setTimeout(r2, 150); });
      }
      return res;
    }

    // ---------- pengecekan otomatis ----------
    async function check(opts) {
      opts = opts || {};
      if (busy || !S.user || !ctx.canWrite()) return null;
      if (!opts.force && Date.now() - lastRun < 60e3) return null;
      var R = ctx.rop();
      if (!R) return null;
      if (R.basis && R.basis.state === 'loading') { if (tries++ < 12) setTimeout(function () { check(opts); }, 5000); return null; }
      tries = 0; busy = true; lastRun = Date.now();
      try {
        var D = await load(true);
        if (!D.token || !(D.to || []).some(function (x) { return x.on !== false && x.id; })) return null;
        var list = watched(R, D), cur = {}; list.forEach(function (r) { cur[r.m] = r; });
        var isFirst = !D.init;
        var fresh = list.filter(function (r) { var s = D.sent[r.m]; return !s || s.st !== lab(r); });
        var isOff = function (m) { return !!(R.byM[m] && R.byM[m].off); };
        var gone = Object.keys(D.sent).filter(function (m) { return !cur[m] && !isOff(m); });
        var stamp = dataStamp(R), days = +D.opt.ulang || 0;
        var due = function (s, r) { return days > 0 && s && s.st === lab(r) && needQty(r) > 0 && s.ds && s.ds !== stamp && Date.now() - Date.parse(s.at) >= days * 864e5 - 36e5; };
        var remind = list.filter(function (r) { return due(D.sent[r.m], r); });
        if (!fresh.length && !gone.length && !remind.length && !isFirst) return { sent: 0 };
        // kunci dulu di repo (supaya 2 orang yang membuka web bersamaan tidak mengirim dobel), baru kirim
        var toSend = [], toPulih = [], toRemind = [], wasFirst = false;
        await save(function (c) {
          wasFirst = !c.init;
          toSend = list.filter(function (r) { var s = c.sent[r.m]; return !s || s.st !== lab(r); });
          toPulih = Object.keys(c.sent).filter(function (m) { return !cur[m] && !isOff(m); }).map(function (m) { return { m: m, d: c.sent[m].d, st: c.sent[m].st, r: R.byM[m] }; });
          toPulih.forEach(function (x) { delete c.sent[x.m]; });
          toRemind = list.filter(function (r) { return due(c.sent[r.m], r); });
          toRemind.forEach(function (r) { var s = c.sent[r.m]; s.at = now(); s.ds = stamp; s.n = (s.n || 1) + 1; });
          toSend.forEach(function (r) { c.sent[r.m] = { st: lab(r), at: now(), since: now(), ds: stamp, d: r.d }; });
          // entri lama (sebelum fitur pengingat) diberi cap data agar ikut dihitung
          Object.keys(c.sent).forEach(function (m) { if (!c.sent[m].ds) c.sent[m].ds = stamp; if (!c.sent[m].since) c.sent[m].since = c.sent[m].at; });
          c.init = c.init || now();
          return c;
        }, 'Telegram: ' + (isFirst ? 'aktivasi' : fresh.length + ' material baru' + (remind.length ? ', ' + remind.length + ' pengingat' : '')) + ' (' + S.user.name + ')');
        var texts = [];
        // aktivasi / reset: ≤ 8 material dikirim dalam format detail lengkap (stok aktual, SS, ROP, Max, PO, kontrak); lebih dari itu ringkasan daftar
        if (wasFirst && toSend.length > 8) texts = texts.concat(listMsgs(toSend, R, D, 'aktivasi'));
        else if (!wasFirst && toSend.length > 8) texts = texts.concat(listMsgs(toSend, R, D, 'baru'));
        else toSend.forEach(function (r) { texts.push(detailMsg(r, R, D)); });
        if (D.opt.pulih && toPulih.length && !wasFirst) {
          texts = texts.concat(chunk(fillT(tplOf(D, 'pulih'), varsH([], R, D), RAW), toPulih.map(function (x) {
            var r = x.r; return '• <b>' + h(x.m) + '</b> ' + h(String(x.d || '').slice(0, 48)) + (r ? ' → ' + h(r.status || 'non-FM') + ', tersedia ' + q0(r.avail) + ' ' + h(r.u || '') : '');
          })));
        }
        if (toRemind.length && !wasFirst) texts = texts.concat(listMsgs(toRemind, R, D, 'ingat', { periode: { 3: '3 HARIAN', 7: 'MINGGUAN', 14: '2 MINGGUAN', 30: 'BULANAN' }[days] || days + ' HARIAN' }, T.sent || {}));
        if (!texts.length) return { sent: 0 };
        var res = await broadcast(T, texts, 'rop');
        if (toSend.length && T.opt.draft !== false) { try { res.draft = await sendDraft(toSend, R, T); } catch (e) { console.warn('Telegram draft', e); } }
        await save(function (c) { c.log = [[now(), (wasFirst ? 'Aktivasi: ' : '') + toSend.length + ' material' + (toRemind.length ? ', ' + toRemind.length + ' pengingat' : '') + (toPulih.length ? ', ' + toPulih.length + ' pulih' : '') + ' → ' + res.ok + '/' + res.total + ' penerima' + (res.err.length ? ' · gagal: ' + res.err.join('; ') : '')]].concat(c.log || []).slice(0, 40); return c; }, 'Telegram: log kirim (' + S.user.name + ')');
        if (res.ok) ctx.toast('Telegram: ' + (toSend.length + toRemind.length) + ' material dikirim ke ' + res.ok + ' penerima');
        return { sent: toSend.length + toRemind.length, baru: toSend.length, ingat: toRemind.length, res: res };
      } catch (e) { console.warn('Telegram check', e); return null; }
      finally { busy = false; }
    }

    // ---------- kartu Pengaturan (Owner) ----------
    function card() {
      return '<div class="card card-pad" style="margin-top:16px" id="tgCard"><h4 class="section-title">Notifikasi Telegram (bot)</h4>' +
        '<p class="muted small" style="margin-top:0">Bot mengirim info detail ke Telegram saat material General Material menjadi <b>KRITIS</b> atau <b>RE-ORDER</b>, dan saat material D&amp;P / Chemical / OCTG mencapai KRITIS / RE-ORDER (sekali per material / saat statusnya berubah; dikirim lagi bila sempat pulih lalu kritis lagi). Dicek otomatis setiap web dibuka / data diupload oleh akun yang punya akses simpan. Token & penerima tersimpan terenkripsi.</p>' +
        '<div id="tgBody" class="small muted">Memuat…</div></div>';
    }
    async function fill() {
      var box = document.getElementById('tgBody'); if (!box) return;
      var D;
      try { D = await load(true); } catch (e) { box.textContent = 'Gagal memuat: ' + e.message; return; }
      var rows = (D.to || []).map(function (x, i) {
        return '<tr><td><input class="input sm" data-tg-name="' + i + '" value="' + esc(x.name || '') + '" placeholder="Nama"></td><td><input class="input sm mono" data-tg-id="' + i + '" value="' + esc(x.id || '') + '" placeholder="chat ID, mis. 123456789 atau -100…"></td>' +
          '<td style="text-align:center"><input type="checkbox" data-tg-on="' + i + '"' + (x.on !== false ? ' checked' : '') + '></td>' + tpCells(i, x.tp) + '<td><button class="btn sm" data-tg-del="' + i + '">Hapus</button></td></tr>';
      }).join('');
      var nSent = Object.keys(D.sent || {}).length;
      box.className = '';
      box.innerHTML =
        '<ol class="small" style="margin:0 0 12px;padding-left:18px;line-height:1.7">' +
        '<li>Di Telegram buka <b>@BotFather</b> → <span class="mono">/newbot</span> → beri nama (mis. <i>Warehouse Jatibarang Bot</i>) → salin <b>token</b> dan tempel di bawah.</li>' +
        '<li>Setiap penerima membuka bot tersebut dan menekan <b>Start</b> (atau tambahkan bot ke <b>grup Telegram</b> tim, lalu kirim 1 pesan di grup).</li>' +
        '<li>Klik <b>Cari penerima</b> → pilih nama yang muncul. Telegram tidak bisa mengirim ke nomor HP langsung; yang dipakai <b>chat ID</b> orang/grup yang sudah Start bot.</li>' +
        '<li>Klik <b>Kirim pesan uji</b>, pastikan pesan masuk, lalu <b>Simpan</b>. Pengiriman pertama berisi daftar semua material yang saat ini KRITIS & RE-ORDER.</li></ol>' +
        '<div style="display:grid;grid-template-columns:minmax(260px,1fr) 1fr;gap:14px;max-width:820px;align-items:end"><label class="small" style="display:flex;flex-direction:column;gap:4px"><b>Token bot</b><input class="input sm mono" style="width:100%" id="tgToken" type="password" autocomplete="off" placeholder="' + (D.token ? 'tersimpan — kosongkan bila tidak diganti' : '123456789:AA…') + '"></label>' +
        '<div class="small"><b>Kirim untuk</b><div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:8px"><label><input type="checkbox" id="tgOptK"' + (D.opt.kritis !== false ? ' checked' : '') + '> KRITIS</label><label><input type="checkbox" id="tgOptR"' + (D.opt.reorder !== false ? ' checked' : '') + '> RE-ORDER</label><label title="Material stok bersama Zona 7 (D&amp;P, Chemical, OCTG)"><input type="checkbox" id="tgOptB"' + (D.opt.sb !== false ? ' checked' : '') + '> D&amp;P / Chemical / OCTG (KRITIS / RE-ORDER)</label><label title="Sesudah notifikasi material baru, kirim draft Call Order (Word kertas kerja RO / Excel BAU bertanda DRAFT) + link Call Order terisi otomatis"><input type="checkbox" id="tgOptD"' + (D.opt.draft !== false ? ' checked' : '') + '> Draft Call Order otomatis</label><label><input type="checkbox" id="tgOptP"' + (D.opt.pulih ? ' checked' : '') + '> info saat pulih</label><label><input type="checkbox" id="tgOptO"' + (D.opt.order !== false ? ' checked' : '') + '> Call Order disetujui (download KK RO / Excel BAU)</label></div></div>' +
        '<label class="small" style="display:flex;flex-direction:column;gap:4px;grid-column:1/-1"><b>Pengingat ulang material yang masih kritis / re-order</b><span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><select class="input sm" id="tgUlang" style="width:auto">' + [[0, 'Tidak'], [3, 'Setiap 3 hari'], [7, 'Setiap 1 minggu'], [14, 'Setiap 2 minggu'], [30, 'Setiap 1 bulan']].map(function (o) { return '<option value="' + o[0] + '"' + (+D.opt.ulang === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><span class="muted">dikirim bila sudah lewat jangka waktu tsb, <b>ada data baru</b> diupload, dan material masih kritis / re-order dengan qty order &gt; 0</span></span></label></div>' +
        '<div class="table-wrap" style="margin-top:10px"><table class="grid"><thead><tr><th>Penerima</th><th>Chat ID</th><th style="text-align:center">Aktif</th>' + TOPICS.map(function (t) { return '<th style="text-align:center" title="Penerima ini menerima notifikasi ' + t[1] + '">' + t[1] + '</th>'; }).join('') + '<th></th></tr></thead><tbody id="tgRows">' + (rows || '<tr><td colspan="7" class="muted small">Belum ada penerima.</td></tr>') + '</tbody></table></div>' +
        tplSection(D) +
        '<div class="toolbar" style="margin-top:10px;flex-wrap:wrap;gap:8px"><button class="btn sm" id="tgAdd">+ Tambah baris</button><button class="btn sm" id="tgFind">Cari penerima (yang sudah Start bot)</button><button class="btn sm" id="tgTest">Kirim pesan uji</button><span class="spacer"></span><button class="btn sm" id="tgNow">Cek &amp; kirim sekarang</button><button class="btn primary sm" id="tgSave">Simpan</button></div>' +
        '<div id="tgFound" class="small" style="margin-top:8px"></div><div id="tgMsg" class="small" style="margin-top:6px"></div>' +
        '<div class="small muted" style="margin-top:10px">Status: ' + (D.init ? 'aktif sejak ' + fd(D.init) + ' · ' + nSent + ' material sedang tercatat ' + jenisTxt(D).toLowerCase() : 'belum aktif (belum pernah kirim)') + ' · <a href="#" id="tgReset">ulangi dari awal</a></div>' +
        ((D.log || []).length ? '<details style="margin-top:8px"><summary class="small" style="cursor:pointer;font-weight:700">Riwayat kirim</summary><div class="small" style="margin-top:6px">' + D.log.slice(0, 20).map(function (l) { return '<div>' + esc(fd(l[0])) + ' ' + esc(String(l[0]).slice(11, 16)) + ' — ' + esc(l[1]) + '</div>'; }).join('') + '</div></details>' : '');
      bind(box, D);
    }
    function tplSection(D) {
      var chips = function (arr) { return arr.map(function (x) { return '<code class="tg-var" data-tg-ins="{' + x[0] + '}" title="' + esc(x[1]) + ' — klik untuk menyisipkan" style="cursor:pointer;display:inline-block;margin:2px;padding:1px 6px;border-radius:6px;background:var(--surface-2,#eef1f6);font-size:11.5px">{' + x[0] + '}</code>'; }).join(''); };
      var cust = Object.keys(D.tpl || {}).filter(function (k) { return D.tpl[k] && D.tpl[k] !== TPL[k]; }).length;
      return '<details id="tgTpl" style="margin-top:12px;border:1px solid var(--line,#e3e7ee);border-radius:10px;padding:8px 12px"><summary style="cursor:pointer;font-weight:700" class="small">✎ Template pesan' + (cust ? ' <span class="muted">(' + cust + ' diubah)</span>' : '') + '</summary>' +
        '<p class="small muted" style="margin:8px 0">Tulis <b>*teks*</b> untuk tebal, <b>_teks_</b> untuk miring. <b>{kode}</b> diisi otomatis — klik kode untuk menyisipkannya di kotak yang sedang aktif. Baris yang memuat kode kosong (mis. harga belum ada, tidak bisa STO) otomatis tidak ditampilkan. Kosongkan kotak atau klik <i>Default</i> untuk kembali ke template awal. Klik <b>Simpan</b> di bawah untuk menerapkan.</p>' +
        '<div class="small"><b>Kode material:</b> ' + chips(VARS_M) + '</div><div class="small" style="margin-top:4px"><b>Kode judul ringkasan:</b> ' + chips(VARS_H) + '</div>' +
        '<div class="small" style="margin-top:4px"><b>Kode D&amp;P / Chemical / OCTG:</b> ' + chips(VARS_B) + '</div>' +
        '<div class="small" style="margin-top:4px"><b>Kode draft Call Order:</b> ' + chips(VARS_D) + '</div>' +
        '<div class="small" style="margin-top:4px"><b>Kode Call Order disetujui:</b> ' + chips(VARS_O) + '</div>' +
        '<div class="small" style="margin-top:4px"><b>Kode RKM (spud &amp; material keluar):</b> ' + chips(VARS_S) + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:12px;margin-top:10px">' + TPL_INFO.map(function (t) {
          return '<div><div class="small" style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span><b>' + t[1] + '</b> <span class="muted">— ' + t[2] + '</span></span><a href="#" data-tg-def="' + t[0] + '">Default</a></div>' +
            '<textarea class="input mono" data-tg-tpl="' + t[0] + '" rows="' + Math.min(18, TPL[t[0]].split('\n').length + 1) + '" style="width:100%;font-size:12px;line-height:1.45;margin-top:4px;resize:vertical">' + esc(tplOf(D, t[0])) + '</textarea></div>';
        }).join('') + '</div>' +
        '<div class="toolbar" style="margin-top:8px;gap:8px;flex-wrap:wrap"><button class="btn sm" id="tgPrev">Pratinjau</button><button class="btn sm" id="tgPrevSend">Kirim contoh ke penerima</button><span class="small muted">memakai material KRITIS / RE-ORDER teratas saat ini</span></div>' +
        '<div id="tgPrevBox" style="display:none;margin-top:8px;gap:12px;grid-template-columns:repeat(auto-fit,minmax(320px,1fr))"></div></details>';
    }
    function readTpl(box) {
      var o = {}; box.querySelectorAll('[data-tg-tpl]').forEach(function (el) { var k = el.getAttribute('data-tg-tpl'), v = el.value.replace(/\r/g, ''); if (v.trim() && v !== TPL[k]) o[k] = v; });
      return o;
    }
    function samples(box, D) {
      var R = ctx.rop(); if (!R) return null;
      var Dx = Object.assign({}, D, { tpl: readTpl(box), opt: D.opt });
      var all = watched(R, Dx).slice().sort(stOrd), list = all.filter(function (r) { return !r.sb; }), sbs = all.filter(function (r) { return r.sb; });
      if (!sbs.length) sbs = (R.sb || []).filter(function (r) { return r.status === 'PERLU PENGADAAN' || r.status === 'BISA STO'; }).slice(0, 2);
      if (!list.length) list = (R.rutin || []).slice(0, 3);
      var rkmS = [['RKM — material ABI belum tersedia H-30 (contoh)', spudMsgs(RKM_SAMPLE.w, Dx)[0]], ['RKM — material teralokasi keluar (contoh)', keluarMsgs(RKM_SAMPLE.used, Dx)[0]]];
      var sbS = sbs.length ? [['Pesan detail D&P / Chemical / OCTG', detailMsg(sbs[0], R, Dx)]].concat(sbs.length > 1 ? [['Ringkasan D&P / Chemical / OCTG (contoh)', listMsgs(sbs.slice(0, 3), R, Dx, 'baru')[0]]] : []) : [];
      rkmS = sbS.concat(rkmS);
      if (!list.length) return rkmS;
      var few = list.slice(0, 3), since = {}; few.forEach(function (r) { since[r.m] = { since: new Date(Date.now() - 9 * 864e5).toISOString() }; });
      return [['Pesan detail', detailMsg(list[0], R, Dx)], ['Ringkasan aktivasi (contoh 3 material)', listMsgs(few, R, Dx, 'aktivasi')[0]],
        ['Pengingat', listMsgs(few, R, Dx, 'ingat', { periode: 'MINGGUAN' }, since)[0]],
        ['Call Order disetujui', orderMsg({ kind: 'RO', id: 'CO-CONTOH', by: S.user ? S.user.name : '', title: 'A. CONTOH - Kontrak 46xxxxxxxx', kontrak: 'OA 46xxxxxxxx – PT CONTOH',
          items: few.map(function (r) { return { m: r.m, d: r.d, u: r.u, qty: r.qtyOrder || 1, price: r.price > 0 ? r.price : null }; }) }, Dx)]].concat(rkmS);
    }
    function tpCells(i, tp) { return TOPICS.map(function (t) { return '<td style="text-align:center"><input type="checkbox" data-tg-tp="' + i + ':' + t[0] + '"' + (!tp || tp[t[0]] !== false ? ' checked' : '') + '></td>'; }).join(''); }
    function tpRead(box, i) { var o = {}; TOPICS.forEach(function (t) { var c = box.querySelector('[data-tg-tp="' + i + ':' + t[0] + '"]'); o[t[0]] = !c || c.checked; }); return o; }
    function readForm(box, D) {
      var to = []; box.querySelectorAll('[data-tg-id]').forEach(function (el) { var i = el.getAttribute('data-tg-id'); to.push({ name: box.querySelector('[data-tg-name="' + i + '"]').value.trim(), id: el.value.trim(), on: box.querySelector('[data-tg-on="' + i + '"]').checked, tp: tpRead(box, i) }); });
      var tk = box.querySelector('#tgToken').value.trim();
      return { token: tk || D.token, to: to.filter(function (x) { return x.id || x.name; }), opt: { kritis: box.querySelector('#tgOptK').checked, reorder: box.querySelector('#tgOptR').checked, sb: box.querySelector('#tgOptB').checked, draft: box.querySelector('#tgOptD').checked, pulih: box.querySelector('#tgOptP').checked, order: box.querySelector('#tgOptO').checked, ulang: +box.querySelector('#tgUlang').value }, tpl: readTpl(box) };
    }
    function msg(box, t, bad) { var m = box.querySelector('#tgMsg'); m.innerHTML = t; m.style.color = bad ? 'var(--bad)' : ''; }
    function bind(box, D) {
      var addRow = function (name, id) {
        var tb = box.querySelector('#tgRows'), i = tb.querySelectorAll('[data-tg-id]').length + Math.floor(Math.random() * 1e6);
        if (!tb.querySelector('[data-tg-id]')) tb.innerHTML = '';
        tb.insertAdjacentHTML('beforeend', '<tr><td><input class="input sm" data-tg-name="' + i + '" value="' + esc(name || '') + '" placeholder="Nama"></td><td><input class="input sm mono" data-tg-id="' + i + '" value="' + esc(id || '') + '" placeholder="chat ID"></td><td style="text-align:center"><input type="checkbox" data-tg-on="' + i + '" checked></td>' + tpCells(i, null) + '<td><button class="btn sm" data-tg-del="' + i + '">Hapus</button></td></tr>');
      };
      box.querySelector('#tgAdd').onclick = function () { addRow('', ''); };
      var lastTa = null;
      box.querySelectorAll('[data-tg-tpl]').forEach(function (ta) { ta.addEventListener('focus', function () { lastTa = ta; }); });
      box.querySelectorAll('[data-tg-ins]').forEach(function (c) { c.addEventListener('mousedown', function (e) { e.preventDefault(); }); c.onclick = function () {
        var ta = lastTa || box.querySelector('[data-tg-tpl="detail"]'), k = c.getAttribute('data-tg-ins'), a = ta.selectionStart, b = ta.selectionEnd;
        ta.value = ta.value.slice(0, a) + k + ta.value.slice(b); ta.focus(); ta.selectionStart = ta.selectionEnd = a + k.length; }; });
      box.querySelectorAll('[data-tg-def]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); box.querySelector('[data-tg-tpl="' + a.getAttribute('data-tg-def') + '"]').value = TPL[a.getAttribute('data-tg-def')]; }; });
      box.querySelector('#tgPrev').onclick = function () {
        var pv = box.querySelector('#tgPrevBox'), sm = samples(box, D);
        pv.style.display = 'grid';
        pv.innerHTML = sm ? sm.map(function (x) { return '<div><div class="small muted" style="margin-bottom:4px">' + esc(x[0]) + '</div><div class="small" style="white-space:pre-wrap;background:#eef3f8;border-radius:12px;padding:10px 12px;line-height:1.5;max-height:420px;overflow:auto">' + x[1] + '</div></div>'; }).join('') : '<div class="small muted">Data Re-Order Point belum siap.</div>';
      };
      box.querySelector('#tgPrevSend').onclick = async function () {
        var f = readForm(box, D), sm = samples(box, D);
        if (!f.token || !f.to.length) { msg(box, 'Isi token dan minimal satu penerima.', true); return; }
        if (!sm) { msg(box, 'Data Re-Order Point belum siap.', true); return; }
        msg(box, 'Mengirim contoh…');
        var res = await broadcast(f, ['🧪 <i>Contoh template — bukan notifikasi sungguhan</i>'].concat(sm.map(function (x) { return x[1]; })));
        msg(box, res.err.length ? 'Sebagian gagal: ' + esc(res.err.join('; ')) : 'Contoh terkirim ke ' + res.ok + ' penerima.', !!res.err.length);
      };
      box.addEventListener('click', function (e) { var b = e.target.closest('[data-tg-del]'); if (b) b.closest('tr').remove(); });
      box.querySelector('#tgFind').onclick = async function () {
        var f = readForm(box, D), out = box.querySelector('#tgFound');
        if (!f.token) { msg(box, 'Isi token bot dulu.', true); return; }
        out.textContent = 'Mencari…';
        try {
          var up = await api(f.token, 'getUpdates', { limit: 100 }), seen = {};
          (up || []).forEach(function (u) { var m = u.message || u.channel_post || u.my_chat_member || {}; var c = m.chat; if (!c) return; seen[c.id] = c.title || [c.first_name, c.last_name].filter(Boolean).join(' ') + (c.username ? ' (@' + c.username + ')' : ''); });
          var ks = Object.keys(seen);
          out.innerHTML = ks.length ? 'Klik untuk menambahkan: ' + ks.map(function (k) { return '<button class="btn sm" data-tg-pick="' + esc(k) + '" data-name="' + esc(seen[k]) + '">' + esc(seen[k]) + ' · <span class="mono">' + esc(k) + '</span></button>'; }).join(' ') : 'Belum ada yang menekan Start / mengirim pesan ke bot dalam 24 jam terakhir. Minta penerima membuka bot lalu tekan Start, kemudian klik lagi.';
          out.querySelectorAll('[data-tg-pick]').forEach(function (b) { b.onclick = function () { addRow(b.getAttribute('data-name'), b.getAttribute('data-tg-pick')); b.disabled = true; }; });
        } catch (e) { out.innerHTML = '<span style="color:var(--bad)">Gagal membaca daftar dari Telegram (' + esc(e.message) + ').</span> Alternatif: penerima membuka <b>@userinfobot</b> di Telegram untuk melihat chat ID-nya, lalu isi manual.'; }
      };
      box.querySelector('#tgTest').onclick = async function () {
        var f = readForm(box, D);
        if (!f.token || !f.to.length) { msg(box, 'Isi token dan minimal satu penerima.', true); return; }
        msg(box, 'Mengirim…');
        var res = await broadcast(f, ['✅ <b>Tes notifikasi Warehouse Jatibarang</b>\nBot terhubung. Info material KRITIS & RE-ORDER (Re-Order Point W202) akan dikirim ke sini.\n<i>Dikirim oleh ' + h(S.user.name) + '</i>']);
        msg(box, res.err.length ? 'Sebagian gagal: ' + esc(res.err.join('; ')) : 'Terkirim ke ' + res.ok + ' penerima — cek Telegram masing-masing. (Bila browser membatasi, pesan tetap terkirim tetapi status tidak bisa dibaca.)', !!res.err.length);
      };
      box.querySelector('#tgSave').onclick = async function () {
        var f = readForm(box, D);
        if (!f.token) { msg(box, 'Token bot wajib diisi.', true); return; }
        msg(box, 'Menyimpan…');
        try { await save(function (c) { c.token = f.token; c.to = f.to; c.opt = f.opt; c.tpl = f.tpl; return c; }, 'Telegram: pengaturan bot (' + S.user.name + ')'); msg(box, 'Tersimpan. Pengecekan material KRITIS berjalan…'); var r = await check({ force: true }); fill(); if (r && r.sent) ctx.toast('Telegram aktif: ' + r.sent + ' material dikirim'); }
        catch (e) { msg(box, 'Gagal menyimpan: ' + esc(e.message), true); }
      };
      box.querySelector('#tgNow').onclick = async function () { msg(box, 'Memeriksa…'); var r = await check({ force: true }); msg(box, r == null ? 'Belum bisa memeriksa (token/penerima belum ada atau data ROP belum siap).' : r.sent ? r.sent + ' material dikirim' + (r.ingat ? ' (' + r.ingat + ' pengingat)' : '') + '.' : 'Tidak ada material KRITIS baru / jatuh tempo pengingat sejak pengiriman terakhir.'); fill(); };
      box.querySelector('#tgReset').onclick = async function (e) {
        e.preventDefault();
        if (!confirm('Ulangi dari awal? Pengecekan berikutnya akan mengirim lagi daftar semua material yang saat ini KRITIS.')) return;
        await save(function (c) { c.sent = {}; delete c.init; return c; }, 'Telegram: reset catatan kirim (' + S.user.name + ')'); fill();
      };
    }
    // kirim ke penerima yang memilih topik tertentu (dipakai Monitoring RKM: jadwal spud & material teralokasi)
    async function ready(topic) { var D = await load(true); return !!(D.token && (D.to || []).some(function (x) { return wants(x, topic); })); }
    async function sendTopic(texts, topic) { var D = await load(); if (!D.token) return null; return broadcast(D, texts, topic); }
    return { check: check, card: card, fill: fill, notifyOrder: notifyOrder, ready: ready, sendTopic: sendTopic, rkmTexts: rkmTexts };
  };
})(this);
