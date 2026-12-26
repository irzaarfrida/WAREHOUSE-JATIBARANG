/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Monitoring WPNB (Work Program & Budget) Logistik Field Jatibarang.
 *
 * Rencana kerja per tahun diimpor dari Excel "KK LOGISTIK TBN <tahun>" (sheet 1.–4.: blok USULAN <tahun>),
 * lalu realisasi dilaporkan lewat website (Peralatan, Qty, Satuan, Harga, Total, Keterangan + bukti).
 * Data: data/wpnb.js (terenkripsi) — { plans: { '2027': plan }, list: [laporan] }.
 * Lampiran bukti: data/docs/wpnb-*.js (terenkripsi, sama seperti dokumen TKO).
 */
(function (root) {
  'use strict';
  var PROG = {
    1: { short: 'Biaya Operasional Warehouse', ico: 'OPS', col: 'Peralatan' },
    2: { short: 'Biaya Pengembangan Warehouse', ico: 'DEV', col: 'Program Kerja' },
    3: { short: 'Biaya Transportasi BAU-MTA', ico: 'BAU', col: 'Material' },
    4: { short: 'Kontrak Sewa Angber Logistik', ico: 'ANG', col: 'Periode Sewa' }
  };
  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BLS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var STAT = ['Terealisasi', 'Proses pengadaan'];
  var PATH = 'data/wpnb.js', VAR = 'MW_WPNB', NOTE = 'Monitoring WPNB Logistik';

  // ================= Parser Excel KK Logistik =================
  function num(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v).replace(/rp/i, '').replace(/\s/g, '');
    if (/^-?[\d.]+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    else s = s.replace(/,/g, '');
    var n = parseFloat(s);
    return isFinite(n) ? n : null;
  }
  function txt(v) { return v == null ? '' : String(v).replace(/\s+/g, ' ').trim(); }
  function parsePlan(XLSX, wb) {
    var progs = {}, year = null, kurs = null, notes = [];
    wb.SheetNames.forEach(function (sn) {
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null, blankrows: true });
      // kurs dari sheet ringkasan
      rows.forEach(function (r) {
        var c = txt(r && r[2]);
        var mk = /^KURS\s*TH\s*(20\d\d)/i.exec(c);
        if (mk && num(r[3])) { kurs = kurs || {}; kurs[mk[1]] = num(r[3]); }
      });
      var m = /^\s*([1-4])\s*\./.exec(sn);
      if (!m || /\(\d\)/.test(sn)) return;
      var no = +m[1];
      if (progs[no]) return;
      var y = null, hr = -1, uc = -1;
      for (var i = 0; i < Math.min(rows.length, 8); i++) {
        var r = rows[i] || [];
        for (var j = 0; j < r.length; j++) {
          var t = txt(r[j]);
          var my = /rencana kerja\s*(20\d\d)/i.exec(t);
          if (my) y = +my[1];
          if (hr < 0 && /^usulan$/i.test(t)) { hr = i; uc = j; }
        }
      }
      if (!y || hr < 0) { notes.push('Sheet "' + sn + '" dilewati (kolom Usulan / tahun tidak ditemukan)'); return; }
      year = year || y;
      var H = rows[hr] || [], prevCols = {};
      H.forEach(function (h, j) {
        var t = txt(h);
        if (prevCols.wpnb == null && /persetujuan|ilustrasi wp/i.test(t)) prevCols.wpnb = j;
        if (prevCols.real == null && /^realisasi/i.test(t)) prevCols.real = j;
        if (prevCols.outlook == null && /^outlook/i.test(t)) prevCols.outlook = j;
        if (prevCols.label == null && /^realisasi\s*\(/i.test(t)) prevCols.label = t.replace(/^realisasi\s*/i, '');
      });
      var pr = -1;
      for (i = hr + 1; i < Math.min(rows.length, hr + 6); i++) if (num(rows[i] && rows[i][0]) != null && txt(rows[i][2])) { pr = i; break; }
      if (pr < 0) { notes.push('Sheet "' + sn + '": baris program tidak ditemukan'); return; }
      var P = rows[pr];
      var prog = { no: no, cluster: txt(P[1]), name: txt(P[2]), budget: num(P[uc]), usulan: num(P[uc]), items: [],
        prev: { year: y - 1, wpnb: num(P[prevCols.wpnb]), real: num(P[prevCols.real]), outlook: num(P[prevCols.outlook]), realLabel: prevCols.label || '' } };
      // blok tahun usulan (baris dengan kolom A = tahun)
      var ym = -1;
      for (i = pr + 1; i < rows.length; i++) if (txt(rows[i] && rows[i][0]) === String(y)) ym = ym < 0 ? i : ym;
      for (i = rows.length - 1; i > pr; i--) if (txt(rows[i] && rows[i][0]) === String(y)) { ym = i; break; }
      var tables = [];
      if (ym >= 0) {
        for (i = ym; i < rows.length; i++) {
          r = rows[i] || [];
          if (!/^no\.?$/i.test(txt(r[1]))) continue;
          var C = {};
          r.forEach(function (h, j) {
            var t = txt(h);
            if (!t || j < 2) return;
            function set(k) { if (C[k] == null) C[k] = j; }
            if (/^(qty|quantity|vol)/i.test(t)) set('qty');
            else if (/^satuan/i.test(t)) set('unit');
            else if (/^harga/i.test(t)) set('price');
            else if (/^(total|jumlah)/i.test(t)) set('total');
            else if (/^keterangan/i.test(t)) set('note');
            else if (/^lokasi/i.test(t)) set('lokasi');
            else if (/^berat/i.test(t)) set('berat');
            else if (/^kontrak/i.test(t)) set('kontrak');
            else if (/^evaluasi/i.test(t)) set('eval');
            else if (/peralatan|program kerja|material|armada|uraian|periode/i.test(t)) set('name');
          });
          if (C.name == null) continue;
          var items = [];
          for (var k = i + 1; k < rows.length; k++) {
            var q = rows[k] || [];
            if (/^total/i.test(txt(q[1])) || /^no\.?$/i.test(txt(q[1]))) break;
            if (num(q[0]) != null && txt(q[1])) break; // judul blok berikutnya
            var nm = txt(q[C.name]);
            if (!nm) continue;
            var it = { no: num(q[1]), name: nm, qty: C.qty != null ? num(q[C.qty]) : 1, unit: C.unit != null ? txt(q[C.unit]) : (no === 4 ? 'Bulan' : 'Ls'),
              price: C.price != null ? num(q[C.price]) : null, total: C.total != null ? num(q[C.total]) : null,
              note: C.note != null ? txt(q[C.note]) : '' };
            if (C.lokasi != null) it.lokasi = txt(q[C.lokasi]);
            if (C.berat != null) it.berat = num(q[C.berat]);
            if (C.kontrak != null) it.kontrak = txt(q[C.kontrak]);
            if (it.total == null && it.qty != null && it.price != null) it.total = it.qty * it.price;
            if (it.price == null && it.total != null && it.qty) it.price = it.total / it.qty;
            if (it.total == null) continue;
            items.push(it);
          }
          if (items.length) tables.push({ items: items, hasQty: C.qty != null, start: i });
          i = k;
        }
      }
      var best = tables.filter(function (t) { return t.hasQty; })[0] || tables[0];
      if (best) prog.items = best.items.map(function (it, idx) { it.id = 'p' + no + '-' + (idx + 1); it.no = idx + 1; return it; });
      var sum = prog.items.reduce(function (a, x) { return a + (x.total || 0); }, 0);
      if (!prog.budget) prog.budget = sum;
      if (prog.items.length && Math.abs(sum - prog.budget) > 1) notes.push('Program ' + no + ': total rincian ' + fmtRp(sum) + ' berbeda dengan usulan ' + fmtRp(prog.budget));
      progs[no] = prog;
    });
    var list = [1, 2, 3, 4].filter(function (n) { return progs[n]; }).map(function (n) { return progs[n]; });
    if (!list.length) throw new Error('Format tidak dikenali — pastikan file KK Logistik berisi sheet "1. Biaya Oprasional WH" s.d. "4. Kontrak Sewa Angber Logistik"');
    return { year: year, kurs: kurs && kurs[year] || null, programs: list, notes: notes };
  }
  var nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  var nfq = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 });
  function fmtRp(v) { return v == null ? '—' : 'Rp ' + nf0.format(Math.round(v)); }
  function fmtJt(v) {
    if (v == null) return '—';
    var a = Math.abs(v);
    if (a >= 1e9) return 'Rp ' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(v / 1e9) + ' M';
    if (a >= 1e6) return 'Rp ' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(v / 1e6) + ' jt';
    return fmtRp(v);
  }
  function pct(a, b) { return b > 0 ? a / b * 100 : 0; }
  function fmtPct(v) { return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(v) + '%'; }

  // ================= Modul halaman =================
  root.WpnbModule = function (ctx) {
    var S = ctx.S, esc = ctx.esc, toast = ctx.toast, loading = ctx.loading, Vault = ctx.Vault;
    var W = S.wpnb = S.wpnb || { data: null, tab: 'dash', prog: 1, year: null, f: { prog: '', mon: '', q: '' }, edit: null, files: {} };

    function $(s) { return document.querySelector(s); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function dmy(s) { if (!s) return ''; var p = s.split('-'); return p[2] + '-' + p[1] + '-' + p[0]; }
    function ro() { return !!(ctx.readOnly && ctx.readOnly()); }
    function canSubmit() { return !ro() && ctx.canReceiving(); }
    function canPlan() { return !ro() && ctx.isOwner(); }
    function canEdit(e) { return !ro() && (ctx.isOwner() || (S.user && e.byId === S.user.id)); }
    function emptyData() { return { plans: {}, list: [] }; }

    // ---------- simpan (read-latest → mutate → commit, + lampiran) ----------
    function b64text(b64) {
      var bin = atob(String(b64).replace(/\s/g, '')), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(u8);
    }
    function payloadOf(text) { var m = /"(MWK1\.[^"]+)"/.exec(text || ''); return m ? m[1] : null; }
    async function commit(mutate, message, extra) {
      var gh = ctx.gh;
      if (!ctx.ghToken() && ctx.ensureToken) await ctx.ensureToken();
      if (!ctx.ghToken()) throw new Error('Akun ini belum diberi akses simpan. Minta Owner Utama mengatur akses (Pengaturan → Pengguna), lalu coba lagi.');
      extra = extra || {};
      var blobs = {};
      for (var p in extra.files || {}) blobs[p] = (await gh('POST', '/git/blobs', { content: extra.files[p], encoding: 'utf-8' })).sha;
      for (var attempt = 0; attempt < 4; attempt++) {
        var ref = await gh('GET', '/git/ref/heads/' + ctx.branch), base = ref.object.sha;
        var cm = await gh('GET', '/git/commits/' + base);
        var tree = await gh('GET', '/git/trees/' + cm.tree.sha + '?recursive=1');
        var ent = tree.tree.filter(function (e) { return e.path === PATH; })[0], cur = null;
        if (ent) { var b = await gh('GET', '/git/blobs/' + ent.sha), pl = payloadOf(b64text(b.content)); cur = pl ? await Vault.decrypt(S.key, pl) : null; }
        var next = mutate(cur || emptyData());
        var main = await gh('POST', '/git/blobs', { content: '/* ' + NOTE + ' — TERENKRIPSI */\nwindow.' + VAR + ' = ' + JSON.stringify(await Vault.encrypt(S.key, next)) + ';\n', encoding: 'utf-8' });
        var entries = [{ path: PATH, mode: '100644', type: 'blob', sha: main.sha }];
        Object.keys(blobs).forEach(function (p) { entries.push({ path: p, mode: '100644', type: 'blob', sha: blobs[p] }); });
        var have = {}; tree.tree.forEach(function (e) { have[e.path] = 1; });
        (extra.deletes || []).forEach(function (p) { if (have[p]) entries.push({ path: p, mode: '100644', type: 'blob', sha: null }); });
        var nt = await gh('POST', '/git/trees', { base_tree: cm.tree.sha, tree: entries });
        var nc = await gh('POST', '/git/commits', { message: message, tree: nt.sha, parents: [base] });
        try { await gh('PATCH', '/git/refs/heads/' + ctx.branch, { sha: nc.sha }); }
        catch (e) { if (/fast forward|422|conflict/i.test(e.message) && attempt < 3) continue; throw e; }
        W.data = next;
        return next;
      }
      throw new Error('Gagal menyimpan, coba lagi');
    }
    async function load(force) {
      if (!W.data || force) W.data = (await ctx.pass().readJSON(PATH)) || emptyData();
      W.data.plans = W.data.plans || {}; W.data.list = W.data.list || [];
      return W.data;
    }
    async function attachUrl(f) {
      if (W.files[f.id]) return W.files[f.id];
      var path = Vault.docPath(f.id), text = null;
      try { var res = await fetch(path + '?t=' + Date.now(), { cache: 'no-store' }); if (res.ok) text = await res.text(); } catch (e) { text = null; }
      if (!payloadOf(text) && ctx.ghToken()) {
        try {
          var meta = await ctx.gh('GET', '/contents/' + path + '?ref=' + ctx.branch);
          var bl = await ctx.gh('GET', '/git/blobs/' + meta.sha);
          text = b64text(bl.content);
        } catch (e) { text = null; }
      }
      var pl = payloadOf(text);
      if (!pl) throw new Error('Lampiran belum terpublikasi — tunggu 1–2 menit lalu coba lagi');
      var bytes = await Vault.decryptBytes(S.key, pl);
      return (W.files[f.id] = URL.createObjectURL(new Blob([bytes], { type: f.type || 'application/octet-stream' })));
    }

    // ---------- perhitungan ----------
    function years() {
      var ys = Object.keys(W.data.plans).map(Number);
      W.data.list.forEach(function (e) { if (ys.indexOf(e.year) < 0) ys.push(e.year); });
      return ys.sort();
    }
    function curYear() {
      var ys = years();
      if (W.year && (ys.indexOf(W.year) >= 0 || !ys.length)) return W.year;
      var y = new Date().getFullYear();
      if (ys.indexOf(y) >= 0) return y;
      return ys.length ? ys.filter(function (x) { return x >= y; })[0] || ys[ys.length - 1] : y + 1;
    }
    function plan(y) { return W.data.plans[String(y)] || null; }
    function progOf(P, no) { return P ? P.programs.filter(function (p) { return p.no === no; })[0] : null; }
    function entries(y, no) { return W.data.list.filter(function (e) { return e.year === y && (!no || e.prog === no); }); }
    function itemReal(y, it) {
      var es = W.data.list.filter(function (e) { return e.year === y && e.item === it.id; });
      var q = 0, rp = 0;
      es.forEach(function (e) { q += +e.qty || 0; rp += +e.total || 0; });
      var st = !es.length ? 'Belum' : ((it.qty && q >= it.qty - 1e-9) || rp >= (it.total || 0) * 0.98 ? 'Selesai' : 'Sebagian');
      return { n: es.length, qty: q, rp: rp, st: st };
    }
    function stats(y) {
      var P = plan(y), out = { budget: 0, real: 0, progs: [], items: 0, done: 0, n: entries(y).length, months: [] };
      for (var i = 0; i < 12; i++) out.months.push(0);
      [1, 2, 3, 4].forEach(function (no) {
        var p = progOf(P, no), es = entries(y, no);
        var real = es.reduce(function (a, e) { return a + (+e.total || 0); }, 0);
        es.forEach(function (e) { var m = +String(e.date || '').slice(5, 7); if (m >= 1 && m <= 12) out.months[m - 1] += +e.total || 0; });
        var items = p ? p.items : [], done = 0, part = 0;
        items.forEach(function (it) { var r = itemReal(y, it); if (r.st === 'Selesai') done++; else if (r.st === 'Sebagian') part++; });
        var extra = es.filter(function (e) { return !e.item; });
        var pr = { no: no, p: p, budget: p ? p.budget || 0 : 0, real: real, n: es.length, items: items.length, done: done, part: part, extra: extra.length,
          extraRp: extra.reduce(function (a, e) { return a + (+e.total || 0); }, 0) };
        out.budget += pr.budget; out.real += real; out.items += items.length; out.done += done;
        out.progs.push(pr);
      });
      return out;
    }

    // ================= Render =================
    async function render(view, arg) {
      if (W.key !== S.key) { W.key = S.key; W.data = null; W.files = {}; }
      if (!W.data) {
        view.innerHTML = '<div class="card empty"><div class="ico">⏳</div><h3>Memuat data WPNB…</h3></div>';
        try { await load(); } catch (e) { view.innerHTML = '<div class="card empty"><h3>Gagal memuat data WPNB</h3><p>' + esc(e.message) + '</p></div>'; return; }
        if (ctx.route() !== 'wpnb') return;
      }
      if (arg === 'lapor' && W.tab !== 'form') { W.tab = 'form'; W.edit = null; }
      var y = curYear(), P = plan(y), ys = years();
      if (ys.indexOf(y) < 0) ys.push(y);
      var head = '<div class="card card-pad toolbar wp-head" style="margin-bottom:14px">' +
        '<label class="toolbar" style="gap:6px"><b class="small muted">Tahun</b><select class="select sm" id="wpYear">' + ys.sort().map(function (x) { return '<option' + (x === y ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
        '<div class="rop-seg">' + [['dash', 'Dashboard'], ['plan', 'Rencana Kerja'], ['list', 'Laporan Realisasi']].map(function (t) {
          return '<button data-wptab="' + t[0] + '" class="' + (W.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
        }).join('') + '</div><span class="spacer"></span>' +
        (P && canSubmit() ? '<button class="btn primary" data-wp="new">+ Lapor Realisasi</button>' : '') +
        (P ? '<button class="btn" data-wp="xlsx">Export Excel</button>' : '') +
        (canPlan() ? '<button class="btn" data-wp="imp-open">' + (P ? 'Perbarui rencana (Excel)' : 'Import rencana (Excel)') + '</button>' : '') + '</div>';
      var body;
      if (!P && W.tab !== 'imp') body = emptyPlan(y);
      else if (W.tab === 'imp') body = importCard(y);
      else if (W.tab === 'form') body = formCard(y, P);
      else if (W.tab === 'plan') body = planView(y, P);
      else if (W.tab === 'list') body = listView(y, P);
      else body = dashView(y, P);
      view.innerHTML = head + body;
      bind(view, y, P);
    }
    function emptyPlan(y) {
      return '<div class="card empty"><div class="ico">📊</div><h3>Rencana kerja WPNB ' + y + ' belum diimpor</h3>' +
        (canPlan() ? '<p>Upload file <b>KK LOGISTIK TBN ' + y + '.xlsx</b> di menu <a href="#/data">Upload Database</a>, atau klik <b>Import rencana (Excel)</b> lalu pilih file <b>KK LOGISTIK TBN ' + y + '.xlsx</b>. Website membaca blok <i>USULAN ' + y + '</i> di sheet 1–4 (Biaya Operasional WH, Pengembangan WH, Transportasi BAU-MTA, Sewa Angber).</p><button class="btn primary" data-wp="imp-open">Import rencana (Excel)</button>'
          : '<p>Owner belum mengimpor rencana kerja WPNB tahun ini.</p>') + '</div>';
    }
    function importCard(y) {
      var pv = W.preview;
      var h = '<div class="card card-pad"><h3 style="margin:0 0 6px">Import rencana kerja dari Excel KK Logistik</h3>' +
        '<p class="small muted" style="margin:0 0 12px">Pilih file KK Logistik (mis. <b>KK_LOGISTIK_TBN_2027.xlsx</b>). Yang dibaca: kolom <b>Usulan</b> tiap program sebagai pagu, dan tabel <b>USULAN &lt;tahun&gt;</b> (No, Peralatan, Qty, Satuan, Harga, Total Biaya, Keterangan) sebagai daftar item. Laporan realisasi yang sudah ada tidak terhapus.</p>' +
        '<div class="toolbar"><input type="file" id="wpFile" accept=".xlsx,.xls" class="input sm"><button class="btn primary" data-wp="imp-read">Baca file</button><button class="btn" data-wp="imp-cancel">Batal</button></div>';
      if (pv) {
        var tot = pv.programs.reduce(function (a, p) { return a + (p.budget || 0); }, 0);
        h += '<div style="margin-top:14px"><b>Pratinjau rencana ' + pv.year + '</b> — total ' + fmtRp(tot) +
          (W.data.plans[String(pv.year)] ? ' <span class="badge warn">menggantikan rencana ' + pv.year + ' yang sudah ada</span>' : '') +
          '<div class="table-wrap" style="margin-top:8px"><table class="grid"><thead><tr><th>No</th><th>Program</th><th>Clustering</th><th class="num">Item</th><th class="num">Pagu (Usulan)</th></tr></thead><tbody>' +
          pv.programs.map(function (p) { return '<tr><td>' + p.no + '</td><td><b>' + esc(p.name) + '</b></td><td>' + esc(p.cluster) + '</td><td class="num">' + p.items.length + '</td><td class="num">' + fmtRp(p.budget) + '</td></tr>'; }).join('') +
          '</tbody></table></div>' +
          (pv.notes.length ? '<div class="small" style="margin-top:8px;color:var(--warn)">' + pv.notes.map(esc).join('<br>') + '</div>' : '') +
          '<div class="toolbar" style="margin-top:12px"><button class="btn primary" data-wp="imp-save">Simpan rencana ' + pv.year + '</button></div></div>';
      }
      return h + '</div>';
    }

    // ---------- Dashboard ----------
    function dashView(y, P) {
      var s = stats(y), now = new Date();
      var elapsed = now.getFullYear() > y ? 100 : now.getFullYear() < y ? 0 : (now - new Date(y, 0, 1)) / (new Date(y + 1, 0, 1) - new Date(y, 0, 1)) * 100;
      var serap = pct(s.real, s.budget);
      var tiles = '<div class="rop-tiles wp-tiles">' +
        tile('Anggaran WPNB ' + y, fmtJt(s.budget), fmtRp(s.budget), 'info') +
        tile('Realisasi', fmtJt(s.real), fmtPct(serap) + ' dari anggaran', serap > 100 ? 'bad' : 'ok') +
        tile('Sisa anggaran', fmtJt(s.budget - s.real), fmtRp(s.budget - s.real), s.budget - s.real < 0 ? 'bad' : '') +
        tile('Item rencana selesai', s.done + ' / ' + s.items, s.n + ' laporan realisasi', '') + '</div>' +
        '<div class="card card-pad small wp-pace" style="margin-bottom:14px">' + paceText(y, elapsed, serap) + '</div>';
      var cards = '<div class="wp-progs">' + s.progs.map(function (pr) {
        var p = pr.p, pc = pct(pr.real, pr.budget);
        return '<button class="card wp-prog" data-wpprog="' + pr.no + '"><div class="toolbar" style="gap:8px;align-items:flex-start"><span class="wp-no">' + pr.no + '</span><div style="min-width:0;flex:1;text-align:left">' +
          '<div class="wp-pname">' + esc(PROG[pr.no].short) + '</div><div class="small muted">' + esc(p ? p.name : '') + '</div></div></div>' +
          '<div class="wp-nums"><div><span>Anggaran</span><b>' + fmtJt(pr.budget) + '</b></div><div><span>Realisasi</span><b>' + fmtJt(pr.real) + '</b></div><div><span>Sisa</span><b' + (pr.budget - pr.real < 0 ? ' style="color:var(--bad)"' : '') + '>' + fmtJt(pr.budget - pr.real) + '</b></div></div>' +
          bar(pc) + '<div class="small muted wp-sub"><b>' + fmtPct(pc) + '</b> terserap · ' + pr.done + '/' + pr.items + ' item selesai' + (pr.part ? ' · ' + pr.part + ' sebagian' : '') + (pr.extra ? ' · ' + pr.extra + ' di luar rencana' : '') + '</div></button>';
      }).join('') + '</div>';
      return tiles + cards + pendingCard(y, P) + chart(y, s) + recentCard(y, P);
    }
    function rkTabs(kind, cur, withSum, counts) {
      var t = withSum ? [['all', 'Summary']] : [];
      [1, 2, 3, 4].forEach(function (n) { t.push([String(n), 'RK ' + n]); });
      return '<div class="rop-seg wp-rk">' + t.map(function (x) {
        var c = counts && counts[x[0]] != null ? ' <span class="wp-cnt">' + counts[x[0]] + '</span>' : '';
        return '<button data-wpdt="' + kind + ':' + x[0] + '" class="' + (String(cur) === x[0] ? 'on' : '') + '" title="' + (x[0] === 'all' ? 'Semua RK' : esc(PROG[+x[0]].short)) + '">' + x[1] + c + '</button>';
      }).join('') + '</div>';
    }
    function rkTitle(no, P) { var p = progOf(P, no); return '<div class="wp-rkhead"><span class="wp-no">' + no + '</span><div><b>' + esc(PROG[no].short) + '</b><div class="small muted">' + esc(p ? p.name : '') + '</div></div></div>'; }
    // Item rencana yang belum / baru sebagian dibeli, per RK
    function pendingCard(y, P) {
      var cur = W.pendTab || 1, counts = {}, sumRp = {};
      [1, 2, 3, 4].forEach(function (n) {
        var p = progOf(P, n), c = 0, rp = 0;
        (p ? p.items : []).forEach(function (it) { var r = itemReal(y, it); if (r.st !== 'Selesai') { c++; rp += Math.max(0, (it.total || 0) - r.rp); } });
        counts[n] = c; sumRp[n] = rp;
      });
      var none = [1, 2, 3, 4].filter(function (n) { return progOf(P, n) && !entries(y, n).length; });
      var p = progOf(P, cur), rows = (p ? p.items : []).map(function (it) { return { it: it, r: itemReal(y, it) }; }).filter(function (x) { return x.r.st !== 'Selesai'; });
      var head = '<div class="toolbar" style="flex-wrap:wrap;gap:10px"><h3 style="margin:0">Belum terealisasi</h3>' + rkTabs('pend', cur, false, counts) + '</div>' +
        (none.length ? '<div class="wp-alert">RK yang <b>belum ada realisasi sama sekali</b>: ' + none.map(function (n) { return '<button class="wp-link" data-wpdt="pend:' + n + '">RK ' + n + ' · ' + esc(PROG[n].short) + '</button>'; }).join(', ') + '</div>' : '');
      var body = rkTitle(cur, P) + '<div class="small muted" style="margin:6px 0 8px"><b>' + counts[cur] + '</b> dari ' + (p ? p.items.length : 0) + ' item belum selesai · sisa nilai rencana <b>' + fmtRp(sumRp[cur]) + '</b></div>' +
        (rows.length ? '<div class="table-wrap"><table class="grid wp-t wp-plan"><thead><tr><th class="num">No.</th><th>' + PROG[cur].col + '</th><th class="num">Qty rencana</th><th class="num">Sudah</th><th class="num">Belum dibeli</th><th>Satuan</th><th class="num">Sisa nilai</th><th>Keterangan</th><th>Status</th><th></th></tr></thead><tbody>' +
          rows.map(function (x) {
            var it = x.it, r = x.r;
            return '<tr><td class="num">' + it.no + '</td><td><b>' + esc(it.name) + '</b></td><td class="num">' + nfq.format(it.qty || 0) + '</td><td class="num">' + (r.qty ? nfq.format(r.qty) : '—') + '</td><td class="num"><b>' + nfq.format(Math.max(0, (it.qty || 0) - r.qty)) + '</b></td><td>' + esc(it.unit) + '</td>' +
              '<td class="num">' + fmtRp(Math.max(0, (it.total || 0) - r.rp)) + '</td><td class="small">' + esc(it.note || (it.kontrak ? 'Kontrak ' + it.kontrak : '')) + '</td><td><span class="badge ' + (r.st === 'Sebagian' ? 'warn' : '') + '">' + r.st + '</span></td>' +
              '<td>' + (canSubmit() ? '<button class="btn sm" data-wp="lapor-item" data-prog="' + cur + '" data-id="' + esc(it.id) + '">Lapor</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="small" style="color:var(--ok)"><b>Semua item RK ' + cur + ' sudah terealisasi.</b></p>');
      return '<div class="card card-pad" style="margin-top:14px">' + head + body + '</div>';
    }
    function recentCard(y, P) {
      var cur = W.recTab || 1, counts = {};
      [1, 2, 3, 4].forEach(function (n) { counts[n] = entries(y, n).length; });
      var es = entries(y, cur).slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.at || '').localeCompare(a.at || ''); });
      var tot = es.reduce(function (a, e) { return a + (+e.total || 0); }, 0);
      return '<div class="card card-pad"><div class="toolbar" style="flex-wrap:wrap;gap:10px"><h3 style="margin:0">Realisasi peralatan / material</h3>' + rkTabs('rec', cur, false, counts) + '<span class="spacer"></span><button class="btn sm" data-wptab="list">Lihat semua laporan</button></div>' +
        rkTitle(cur, P) + '<div class="small muted" style="margin:6px 0 8px"><b>' + es.length + '</b> laporan · total <b>' + fmtRp(tot) + '</b></div>' +
        (es.length ? '<div class="table-wrap"><table class="grid wp-t"><thead><tr><th class="num">No.</th><th>Tanggal</th><th>' + PROG[cur].col + '</th><th class="num">Qty</th><th>Satuan</th><th class="num">Harga</th><th class="num">Total Biaya</th><th>Keterangan</th><th>No. Dokumen</th></tr></thead><tbody>' +
          es.map(function (e, i) { return '<tr><td class="num">' + (i + 1) + '</td><td>' + dmy(e.date) + '</td><td><b>' + esc(e.name) + '</b>' + (e.item ? '' : ' <span class="badge">di luar rencana</span>') + '</td><td class="num">' + nfq.format(e.qty || 0) + '</td><td>' + esc(e.unit) + '</td><td class="num">' + fmtRp(e.price) + '</td><td class="num"><b>' + fmtRp(e.total) + '</b></td><td class="small">' + esc(e.note) + '</td><td class="mono small">' + esc(e.doc || '') + '</td></tr>'; }).join('') +
          '</tbody><tfoot><tr><td></td><td></td><td><b>Total</b></td><td></td><td></td><td></td><td class="num"><b>' + fmtRp(tot) + '</b></td><td></td><td></td></tr></tfoot></table></div>'
          : '<p class="small muted">Belum ada realisasi untuk RK ' + cur + ' tahun ' + y + '.</p>') + '</div>';
    }
    function tile(lbl, big, sub, cls) { return '<div class="rop-tile ' + cls + '" style="cursor:default"><span>' + esc(lbl) + '</span><b>' + big + '</b><small class="muted">' + esc(sub) + '</small></div>'; }
    function bar(pc) { return '<div class="wp-bar" title="' + fmtPct(pc) + '"><i style="width:' + Math.min(100, pc).toFixed(1) + '%;' + (pc > 100 ? 'background:var(--bad)' : '') + '"></i></div>'; }
    function paceText(y, el, se) {
      if (el <= 0) return 'Tahun anggaran ' + y + ' belum berjalan. Realisasi yang dilaporkan sekarang tetap tercatat untuk tahun ' + y + '.';
      var d = se - el;
      return 'Waktu berjalan <b>' + fmtPct(el) + '</b> tahun ' + y + ', anggaran terserap <b>' + fmtPct(se) + '</b> — ' +
        (Math.abs(d) < 5 ? 'serapan sesuai jalur.' : d < 0 ? '<b style="color:var(--warn)">serapan tertinggal ' + fmtPct(-d) + '</b> dari waktu berjalan.' : '<b style="color:var(--brand)">serapan lebih cepat ' + fmtPct(d) + '</b> dari waktu berjalan.');
    }
    function chart(y, s0) {
      var ct = W.chartTab || 'all', s = s0;
      if (ct !== 'all') {
        var pr = s0.progs[+ct - 1], ms = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        entries(y, +ct).forEach(function (e) { var m = +String(e.date || '').slice(5, 7); if (m >= 1 && m <= 12) ms[m - 1] += +e.total || 0; });
        s = { budget: pr.budget, months: ms };
      }
      var Wd = 1100, Hd = 250, L = 70, R = 16, T = 16, B = 30, pw = Wd - L - R, ph = Hd - T - B;
      var cum = [], c = 0; s.months.forEach(function (v) { c += v; cum.push(c); });
      var now = new Date(), last = now.getFullYear() > y ? 11 : now.getFullYear() < y ? -1 : now.getMonth();
      s.months.forEach(function (v, i) { if (v && i > last) last = i; });
      var max = Math.max(s.budget, c, 1) * 1.05;
      function X(i) { return L + pw * (i + 0.5) / 12; }
      function Yv(v) { return T + ph - ph * v / max; }
      var g = '';
      for (var k = 0; k <= 4; k++) { var v = max * k / 4; g += '<line x1="' + L + '" x2="' + (Wd - R) + '" y1="' + Yv(v) + '" y2="' + Yv(v) + '" class="wp-grid"/><text x="' + (L - 8) + '" y="' + (Yv(v) + 4) + '" text-anchor="end" class="wp-ax">' + fmtJt(v).replace('Rp ', '') + '</text>'; }
      var bw = pw / 12 - 10, bars = '';
      s.months.forEach(function (v, i) {
        var h = ph * v / max;
        bars += '<rect x="' + (X(i) - bw / 2) + '" y="' + (T + ph - h) + '" width="' + bw + '" height="' + Math.max(0, h) + '" rx="3" class="wp-bar-m"><title>' + BLN[i] + ' ' + y + ': realisasi ' + fmtRp(v) + '</title></rect>' +
          '<rect x="' + (X(i) - pw / 24) + '" y="' + T + '" width="' + pw / 12 + '" height="' + ph + '" fill="transparent"><title>' + BLN[i] + ' ' + y + '\nRealisasi bulan ini: ' + fmtRp(v) + '\nKumulatif: ' + fmtRp(cum[i]) + '\nJalur anggaran: ' + fmtRp(s.budget * (i + 1) / 12) + '</title></rect>' +
          '<text x="' + X(i) + '" y="' + (Hd - 10) + '" text-anchor="middle" class="wp-ax">' + BLS[i] + '</text>';
      });
      var pace = 'M' + L + ' ' + Yv(0) + ' L' + (Wd - R) + ' ' + Yv(s.budget);
      var pts = [], line = '';
      for (var i = 0; i <= last; i++) pts.push(X(i) + ' ' + Yv(cum[i]));
      if (pts.length) line = '<path d="M' + pts.join(' L') + '" class="wp-cum"/>' + pts.map(function (p, i) { var q = p.split(' '); return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="4" class="wp-dot"><title>Kumulatif s/d ' + BLN[i] + ': ' + fmtRp(cum[i]) + '</title></circle>'; }).join('');
      return '<div class="card card-pad" style="margin:14px 0"><div class="toolbar" style="flex-wrap:wrap;gap:10px"><h3 style="margin:0">Realisasi per bulan ' + y + '</h3>' + rkTabs('chart', ct, true) + '<span class="spacer"></span>' +
        '</div><div class="toolbar" style="margin-top:8px">' + (ct === 'all' ? '<b>Summary semua RK</b>' : rkTitle(+ct, plan(y))) + '<span class="spacer"></span><span class="small muted">Realisasi ' + fmtRp(s.months.reduce(function (a, b) { return a + b; }, 0)) + ' dari ' + fmtRp(s.budget) + '</span></div><div class="toolbar" style="justify-content:flex-end">' +
        '<span class="wp-leg"><i class="m"></i>Realisasi bulanan</span><span class="wp-leg"><i class="c"></i>Kumulatif</span><span class="wp-leg"><i class="p"></i>Jalur anggaran (linear)</span></div>' +
        '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '" class="wp-svg" role="img" aria-label="Grafik realisasi WPNB per bulan">' + g +
        '<line x1="' + L + '" x2="' + (Wd - R) + '" y1="' + Yv(s.budget) + '" y2="' + Yv(s.budget) + '" class="wp-budget"/><text x="' + (Wd - R) + '" y="' + (Yv(s.budget) - 5) + '" text-anchor="end" class="wp-ax">Anggaran ' + fmtJt(s.budget) + '</text>' +
        bars + '<path d="' + pace + '" class="wp-pace-l"/>' + line + '</svg>' +
        (ct !== 'all' ? '' : '<details class="small" style="margin-top:6px" open><summary style="cursor:pointer">Tabel summary per bulan &amp; RK</summary><div class="table-wrap"><table class="grid wp-t"><thead><tr><th>Program</th>' + BLS.map(function (b) { return '<th class="num">' + b + '</th>'; }).join('') + '<th class="num">Total</th></tr></thead><tbody>' +
        [1, 2, 3, 4].map(function (no) {
          var ms = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
          entries(y, no).forEach(function (e) { var m = +String(e.date || '').slice(5, 7); if (m) ms[m - 1] += +e.total || 0; });
          return '<tr><td>RK ' + no + ' · ' + esc(PROG[no].short) + '</td>' + ms.map(function (v) { return '<td class="num">' + (v ? nf0.format(v / 1e6) + ' jt' : '·') + '</td>'; }).join('') + '<td class="num"><b>' + fmtJt(ms.reduce(function (a, b) { return a + b; }, 0)) + '</b></td></tr>';
        }).join('') + '</tbody></table></div></details>') + '</div>';
    }

    // ---------- Rencana kerja ----------
    function planView(y, P) {
      var no = W.prog, p = progOf(P, no);
      var seg = '<div class="rop-seg wp-pseg" style="margin-bottom:12px;flex-wrap:wrap">' + P.programs.map(function (q) { return '<button data-wpprog="' + q.no + '" class="' + (q.no === no ? 'on' : '') + '">' + q.no + '. ' + esc(PROG[q.no].short) + '</button>'; }).join('') + '</div>';
      if (!p) return seg + '<div class="card empty"><h3>Program ini tidak ada di rencana ' + y + '</h3></div>';
      var es = entries(y, no), real = es.reduce(function (a, e) { return a + (+e.total || 0); }, 0), pc = pct(real, p.budget);
      var sumPlan = p.items.reduce(function (a, x) { return a + (x.total || 0); }, 0);
      var info = '<div class="card card-pad" style="margin-bottom:12px"><div class="toolbar" style="align-items:flex-start"><span class="wp-no">' + no + '</span><div style="flex:1;min-width:0"><h3 style="margin:0">' + esc(PROG[no].short) + '</h3><div class="small muted">' + esc(p.name) + ' · ' + esc(p.cluster) + ' · Rencana kerja ' + y + '</div></div>' +
        (canPlan() ? '<button class="btn sm" data-wp="pagu">Ubah pagu</button>' : '') + '</div>' +
        '<div class="wp-nums wide"><div><span>Pagu ' + y + '</span><b>' + fmtRp(p.budget) + '</b></div><div><span>Realisasi</span><b>' + fmtRp(real) + '</b></div><div><span>Sisa</span><b' + (p.budget - real < 0 ? ' style="color:var(--bad)"' : '') + '>' + fmtRp(p.budget - real) + '</b></div><div><span>Serapan</span><b>' + fmtPct(pc) + '</b></div></div>' + bar(pc) +
        (p.prev && (p.prev.wpnb || p.prev.outlook) ? '<div class="small muted" style="margin-top:8px">Pembanding ' + p.prev.year + ': WP&amp;B ' + fmtRp(p.prev.wpnb) + ' · Realisasi ' + esc(p.prev.realLabel) + ' ' + fmtRp(p.prev.real) + ' · Outlook ' + fmtRp(p.prev.outlook) + '</div>' : '') + '</div>';
      var extraCols = no === 3 ? '<th>Lokasi</th><th class="num">Berat (MT)</th>' : '';
      var rows = p.items.map(function (it) {
        var r = itemReal(y, it), cls = r.st === 'Selesai' ? 'ok' : r.st === 'Sebagian' ? 'warn' : '';
        return '<tr><td class="num">' + it.no + '</td><td><b>' + esc(it.name) + '</b></td>' +
          (no === 3 ? '<td class="small">' + esc(it.lokasi || '') + '</td><td class="num">' + (it.berat != null ? nfq.format(it.berat) : '') + '</td>' : '') +
          '<td class="num">' + nfq.format(it.qty || 0) + '</td><td>' + esc(it.unit) + '</td><td class="num">' + fmtRp(it.price) + '</td><td class="num">' + fmtRp(it.total) + '</td><td class="small">' + esc(it.note || it.kontrak || '') + '</td>' +
          '<td class="num">' + (r.n ? nfq.format(r.qty) : '—') + '</td><td class="num">' + (r.n ? fmtRp(r.rp) : '—') + '</td><td><span class="badge ' + cls + '">' + r.st + '</span></td>' +
          '<td>' + (canSubmit() ? '<button class="btn sm" data-wp="lapor-item" data-id="' + esc(it.id) + '">Lapor</button>' : '') + '</td></tr>';
      }).join('');
      var tbl = '<div class="card card-pad"><h3 style="margin:0 0 8px">Rincian rencana &amp; realisasi</h3><div class="table-wrap"><table class="grid wp-t wp-plan"><thead><tr><th class="num">No.</th><th>' + PROG[no].col + '</th>' + extraCols + '<th class="num">Qty</th><th>Satuan</th><th class="num">Harga</th><th class="num">Total Biaya</th><th>Keterangan</th><th class="num">Qty real.</th><th class="num">Rp real.</th><th>Status</th><th></th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="12" class="muted">Tidak ada rincian item.</td></tr>') + '</tbody><tfoot><tr><td></td><td><b>Total</b></td>' + (no === 3 ? '<td></td><td></td>' : '') + '<td></td><td></td><td></td><td class="num"><b>' + fmtRp(sumPlan) + '</b></td><td></td><td></td><td class="num"><b>' + fmtRp(es.filter(function (e) { return e.item; }).reduce(function (a, e) { return a + (+e.total || 0); }, 0)) + '</b></td><td></td><td></td></tr></tfoot></table></div></div>';
      var extra = es.filter(function (e) { return !e.item; });
      var ex = extra.length ? '<div class="card card-pad" style="margin-top:12px"><h3 style="margin:0 0 8px">Realisasi di luar rencana (' + extra.length + ')</h3>' + entryTable(extra, false) + '</div>' : '';
      return seg + info + tbl + ex;
    }

    // ---------- Laporan ----------
    function listView(y, P) {
      var f = W.f, q = (f.q || '').toUpperCase();
      var es = entries(y).filter(function (e) {
        if (f.prog && e.prog !== +f.prog) return false;
        if (f.mon && +String(e.date || '').slice(5, 7) !== +f.mon) return false;
        return !q || [e.name, e.note, e.doc, e.unit, e.lokasi, e.by].join(' ').toUpperCase().indexOf(q) >= 0;
      }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.at || '').localeCompare(a.at || ''); });
      var tot = es.reduce(function (a, e) { return a + (+e.total || 0); }, 0);
      return '<div class="card card-pad toolbar" style="margin-bottom:12px"><select class="select sm" id="wpFP"><option value="">Semua program</option>' + [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (+f.prog === n ? ' selected' : '') + '>' + n + '. ' + PROG[n].short + '</option>'; }).join('') + '</select>' +
        '<select class="select sm" id="wpFM"><option value="">Semua bulan</option>' + BLN.map(function (b, i) { return '<option value="' + (i + 1) + '"' + (+f.mon === i + 1 ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select>' +
        '<input class="input sm" id="wpFQ" style="flex:1;min-width:200px" placeholder="Cari peralatan, keterangan, no. PO/SP3…" value="' + esc(f.q || '') + '"><span class="small muted"><b>' + es.length + '</b> laporan · <b>' + fmtRp(tot) + '</b></span></div>' +
        '<div class="card card-pad">' + (es.length ? entryTable(es, true) : '<p class="small muted">Belum ada laporan yang cocok.</p>') + '</div>';
    }
    function entryTable(es, showProg) {
      return '<div class="table-wrap"><table class="grid wp-t"><thead><tr><th>Tanggal</th>' + (showProg ? '<th>Prog.</th>' : '') + '<th>Peralatan / Material</th><th class="num">Qty</th><th>Satuan</th><th class="num">Harga</th><th class="num">Total Biaya</th><th>Keterangan</th><th>No. Dokumen</th><th>Status</th><th>Bukti</th><th>Pelapor</th><th></th></tr></thead><tbody>' +
        es.map(function (e) {
          return '<tr><td>' + dmy(e.date) + (e.periode ? '<div class="small muted">Periode ' + BLN[e.periode - 1] + '</div>' : '') + '</td>' + (showProg ? '<td><span class="wp-chip" title="' + esc(PROG[e.prog].short) + '">' + e.prog + '</span></td>' : '') +
            '<td><b>' + esc(e.name) + '</b>' + (e.item ? '' : ' <span class="badge">di luar rencana</span>') + (e.lokasi ? '<div class="small muted">' + esc(e.lokasi) + (e.berat ? ' · ' + nfq.format(e.berat) + ' MT' : '') + '</div>' : '') + '</td>' +
            '<td class="num">' + nfq.format(e.qty || 0) + '</td><td>' + esc(e.unit) + '</td><td class="num">' + fmtRp(e.price) + '</td><td class="num"><b>' + fmtRp(e.total) + '</b></td><td class="small">' + esc(e.note) + '</td><td class="mono small">' + esc(e.doc || '') + '</td>' +
            '<td><span class="badge ' + (e.status === 'Terealisasi' ? 'ok' : 'warn') + '">' + esc(e.status || 'Terealisasi') + '</span></td>' +
            '<td>' + (e.file ? '<button class="btn sm" data-wp="file" data-id="' + esc(e.id) + '" title="' + esc(e.file.name) + '">Lihat</button>' : '<span class="muted small">—</span>') + '</td>' +
            '<td class="small">' + esc(e.by || '') + '</td><td style="white-space:nowrap">' + (canEdit(e) ? '<button class="btn sm" data-wp="edit" data-id="' + esc(e.id) + '">Ubah</button> <button class="btn sm danger" data-wp="del" data-id="' + esc(e.id) + '" title="Hapus">✕</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }

    // ---------- Form lapor ----------
    function formCard(y, P) {
      var e = W.edit || { prog: W.prog || 1, item: '', date: today(), qty: 1, status: 'Terealisasi' };
      var no = +e.prog, p = progOf(P, no);
      var opts = (p ? p.items : []).map(function (it) {
        var r = itemReal(y, it);
        return '<option value="' + esc(it.id) + '"' + (e.item === it.id ? ' selected' : '') + '>' + it.no + '. ' + esc(it.name) + ' — ' + nfq.format(it.qty || 0) + ' ' + esc(it.unit) + ' · ' + fmtRp(it.total) + (r.n ? ' (' + r.st.toLowerCase() + ')' : '') + '</option>';
      }).join('');
      function fld(lbl, html, wide) { return '<label class="wp-f' + (wide ? ' wide' : '') + '"><span>' + lbl + '</span>' + html + '</label>'; }
      var x = function (v) { return esc(v == null ? '' : String(v)); };
      return '<div class="card card-pad"><h3 style="margin:0 0 4px">' + (W.edit && W.edit.id ? 'Ubah laporan realisasi' : 'Lapor realisasi WPNB ' + y) + '</h3>' +
        '<p class="small muted" style="margin:0 0 12px">Isi apa yang sudah dibeli / dilaksanakan. Pilih item dari rencana kerja agar status rencana ter-update otomatis, atau pilih <b>Di luar rencana</b> untuk pembelian tambahan.</p>' +
        '<div class="wp-form">' +
        fld('Program', '<select class="select" id="wpProg">' + P.programs.map(function (q) { return '<option value="' + q.no + '"' + (q.no === no ? ' selected' : '') + '>' + q.no + '. ' + esc(PROG[q.no].short) + ' — ' + esc(q.name) + '</option>'; }).join('') + '</select>', true) +
        fld('Item rencana kerja', '<select class="select" id="wpItem"><option value="">— Di luar rencana / item baru —</option>' + opts + '</select>', true) +
        fld(no === 4 ? 'Periode sewa' : 'Peralatan / Material', '<input class="input" id="wpName" value="' + x(e.name) + '" placeholder="' + (no === 4 ? 'mis. SEWA ANGKUTAN BERAT PERIODE JANUARI 2027' : 'mis. WD 40 412ml') + '">', true) +
        (no === 4 ? fld('Bulan periode', '<select class="select" id="wpPer">' + BLN.map(function (b, i) { return '<option value="' + (i + 1) + '"' + (+e.periode === i + 1 ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select>') : '') +
        fld('Qty', '<input class="input" type="number" step="any" min="0" id="wpQty" value="' + x(e.qty) + '">') +
        fld('Satuan', '<input class="input" id="wpUnit" value="' + x(e.unit) + '" placeholder="pcs / Set / Rol / JTS">') +
        fld('Harga satuan (Rp)', '<input class="input" type="number" step="any" min="0" id="wpPrice" value="' + x(e.price) + '">') +
        fld('Total biaya (Rp)', '<input class="input" type="number" step="any" min="0" id="wpTotal" value="' + x(e.total) + '"><small class="muted" id="wpTotHint">Otomatis Qty × Harga, boleh diubah</small>') +
        (no === 3 ? fld('Lokasi asal → tujuan', '<input class="input" id="wpLok" value="' + x(e.lokasi) + '" placeholder="mis. PEP Prabumulih - Jatibarang">') + fld('Berat volumetrik (MT)', '<input class="input" type="number" step="any" min="0" id="wpBerat" value="' + x(e.berat) + '">') : '') +
        fld('Keterangan', '<input class="input" id="wpNote" value="' + x(e.note) + '" placeholder="mis. IOG E-commerce PT …  / Padi CV … / Ref OA …">', true) +
        fld('No. dokumen', '<input class="input" id="wpDoc" value="' + x(e.doc) + '" placeholder="No. PO / SP3 / Reservasi / SES / OA">') +
        fld('Tanggal realisasi', '<input class="input" type="date" id="wpDate" value="' + x(e.date) + '">') +
        fld('Status', '<select class="select" id="wpStat">' + STAT.map(function (s) { return '<option' + (e.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>') +
        fld('Bukti (PDF / foto, opsional, maks. 8 MB)', '<input type="file" class="input" id="wpFileUp" accept="application/pdf,image/*">' + (e.file ? '<small class="muted">Sudah ada: ' + esc(e.file.name) + ' (pilih file baru untuk mengganti)</small>' : ''), true) +
        '</div><div id="wpPlanHint" class="small muted" style="margin-top:8px"></div>' +
        '<div class="toolbar" style="margin-top:14px"><button class="btn primary" data-wp="save">' + (W.edit && W.edit.id ? 'Simpan perubahan' : 'Kirim laporan') + '</button><button class="btn" data-wp="cancel">Batal</button></div></div>';
    }
    function readForm(P) {
      var no = +$('#wpProg').value, v = function (id) { var el = $(id); return el ? el.value.trim() : ''; };
      var n = function (id) { var s = v(id); return s === '' ? null : +s; };
      var e = { prog: no, item: v('#wpItem'), name: v('#wpName'), qty: n('#wpQty'), unit: v('#wpUnit'), price: n('#wpPrice'), total: n('#wpTotal'),
        note: v('#wpNote'), doc: v('#wpDoc'), date: v('#wpDate'), status: v('#wpStat') };
      if ($('#wpPer')) e.periode = +v('#wpPer');
      if ($('#wpLok')) { e.lokasi = v('#wpLok'); e.berat = n('#wpBerat'); }
      if (e.total == null && e.qty != null && e.price != null) e.total = e.qty * e.price;
      return e;
    }
    function fillFromItem(P) {
      var p = progOf(P, +$('#wpProg').value), id = $('#wpItem').value, it = p && p.items.filter(function (x) { return x.id === id; })[0];
      var hint = $('#wpPlanHint');
      if (!it) { if (hint) hint.innerHTML = ''; return; }
      var y = curYear(), r = itemReal(y, it), remQ = Math.max(0, (it.qty || 0) - r.qty), remRp = Math.max(0, (it.total || 0) - r.rp);
      if (!$('#wpName').value || W.lastItem !== id) $('#wpName').value = it.name;
      $('#wpUnit').value = it.unit || '';
      $('#wpPrice').value = it.price != null ? Math.round(it.price * 100) / 100 : '';
      $('#wpQty').value = remQ || it.qty || 1;
      if ($('#wpLok') && it.lokasi) $('#wpLok').value = it.lokasi;
      if ($('#wpBerat') && it.berat != null) $('#wpBerat').value = it.berat;
      if ($('#wpPer')) { var mm = BLN.map(function (b) { return b.toUpperCase(); }).findIndex(function (b) { return it.name.toUpperCase().indexOf(b) >= 0; }); if (mm >= 0) $('#wpPer').value = mm + 1; }
      $('#wpTotal').value = +$('#wpQty').value && it.price != null ? Math.round(+$('#wpQty').value * it.price) : (it.total || '');
      if (!$('#wpNote').value && (it.note || it.kontrak)) $('#wpNote').value = it.kontrak ? 'Kontrak ' + it.kontrak : it.note;
      W.lastItem = id;
      if (hint) hint.innerHTML = 'Rencana: <b>' + nfq.format(it.qty || 0) + ' ' + esc(it.unit) + ' · ' + fmtRp(it.total) + '</b>' + (it.note ? ' — ' + esc(it.note) : '') +
        (r.n ? ' · sudah dilaporkan ' + nfq.format(r.qty) + ' ' + esc(it.unit) + ' (' + fmtRp(r.rp) + '), sisa ' + nfq.format(remQ) + ' / ' + fmtRp(remRp) : '');
    }
    async function save(y, P) {
      var e = readForm(P);
      if (!e.name) { toast('Isi nama peralatan / material', true); return; }
      if (!(e.total > 0)) { toast('Isi total biaya (atau qty & harga)', true); return; }
      if (!e.date) { toast('Isi tanggal realisasi', true); return; }
      var fy = +e.date.slice(0, 4);
      if (fy !== y && !confirm('Tanggal realisasi ' + dmy(e.date) + ' berada di luar tahun ' + y + '. Tetap simpan untuk WPNB ' + y + '?')) return;
      var f = $('#wpFileUp') && $('#wpFileUp').files[0], extra = { files: {}, deletes: [] }, file = null;
      if (f && f.size > 8 * 1048576) { toast('Ukuran bukti maksimal 8 MB', true); return; }
      loading('Menyimpan laporan realisasi…');
      try {
        var old = W.edit && W.edit.id ? W.edit : null;
        if (f) {
          var fid = 'wpnb-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
          var u8 = new Uint8Array(await f.arrayBuffer());
          extra.files[Vault.docPath(fid)] = Vault.docFile(fid, await Vault.encryptBytes(S.key, u8));
          file = { id: fid, name: f.name, size: f.size, type: f.type || '' };
          W.files[fid] = URL.createObjectURL(f);
          if (old && old.file) extra.deletes.push(Vault.docPath(old.file.id));
        }
        var id = old ? old.id : 'R' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        var label = PROG[e.prog].short + ': ' + e.name + ' ' + fmtRp(e.total);
        await commit(function (D) {
          D.list = D.list || [];
          var i = D.list.findIndex(function (x) { return x.id === id; });
          var base = i >= 0 ? D.list[i] : { id: id, by: S.user.name, byId: S.user.id, at: new Date().toISOString() };
          var rec = Object.assign({}, base, e, { year: y });
          if (file) rec.file = file;
          if (i >= 0) { rec.upd = new Date().toISOString(); rec.updBy = S.user.name; D.list[i] = rec; } else D.list.push(rec);
          return D;
        }, 'WPNB ' + y + ': ' + (old ? 'ubah' : 'lapor') + ' realisasi ' + label + ' (' + S.user.name + ')', extra);
        toast(old ? 'Laporan diperbarui' : 'Laporan realisasi terkirim');
        W.edit = null; W.prog = e.prog; W.tab = 'plan';
        if (location.hash !== '#/wpnb') location.hash = '#/wpnb'; else ctx.rerender();
      } catch (err) { toast('Gagal menyimpan: ' + err.message, true); }
      finally { loading(false); }
    }
    async function del(id, y) {
      var e = W.data.list.filter(function (x) { return x.id === id; })[0];
      if (!e || !confirm('Hapus laporan "' + e.name + '" (' + fmtRp(e.total) + ')?')) return;
      loading('Menghapus…');
      try {
        await commit(function (D) { D.list = (D.list || []).filter(function (x) { return x.id !== id; }); return D; },
          'WPNB ' + y + ': hapus realisasi ' + e.name + ' (' + S.user.name + ')', { deletes: e.file ? [Vault.docPath(e.file.id)] : [] });
        if (ctx.audit) ctx.audit('Monitoring WPNB', e.name + ' · ' + fmtRp(e.total), e).catch(function () {});
        toast('Laporan dihapus');
        ctx.rerender();
      } catch (err) { toast('Gagal menghapus: ' + err.message, true); }
      finally { loading(false); }
    }

    // ---------- Import rencana ----------
    async function readPlanFile() {
      var f = $('#wpFile') && $('#wpFile').files[0];
      if (!f) { toast('Pilih file Excel KK Logistik dulu', true); return; }
      loading('Membaca Excel…');
      try {
        var wb = root.XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array' });
        var pv = parsePlan(root.XLSX, wb);
        pv.source = f.name;
        W.preview = pv;
      } catch (e) { toast('Gagal membaca: ' + e.message, true); W.preview = null; }
      finally { loading(false); ctx.rerender(); }
    }
    async function savePlanData(pv) {
      await commit(function (D) {
        D.plans = D.plans || {};
        var old = D.plans[String(pv.year)];
        var plan = { year: pv.year, kurs: pv.kurs, source: pv.source, importedAt: new Date().toISOString(), importedBy: S.user.name, programs: pv.programs };
        if (old) plan.programs.forEach(function (p) { var o = old.programs.filter(function (q) { return q.no === p.no; })[0]; if (o && o.paguManual) { p.budget = o.budget; p.paguManual = o.paguManual; } });
        D.plans[String(pv.year)] = plan;
        return D;
      }, 'WPNB: import rencana kerja ' + pv.year + ' dari ' + pv.source + ' (' + S.user.name + ')');
    }
    // Dipanggil dari halaman Upload Database
    async function importFile(f, buf) {
      var wb = root.XLSX.read(new Uint8Array(buf || await f.arrayBuffer()), { type: 'array' });
      var pv = parsePlan(root.XLSX, wb);
      pv.source = f.name;
      await load(true);
      var existed = !!W.data.plans[String(pv.year)];
      await savePlanData(pv);
      W.year = pv.year;
      return { year: pv.year, total: pv.programs.reduce(function (a, p) { return a + (p.budget || 0); }, 0), progs: pv.programs.length,
        items: pv.programs.reduce(function (a, p) { return a + p.items.length; }, 0), replaced: existed, notes: pv.notes };
    }
    function planInfo() {
      if (!W.data || W.key !== S.key) return null;
      return Object.keys(W.data.plans).sort().map(function (y) { var P = W.data.plans[y]; return { year: +y, at: P.importedAt, by: P.importedBy, source: P.source,
        total: P.programs.reduce(function (a, p) { return a + (p.budget || 0); }, 0) }; });
    }
    async function ensure() { if (W.key !== S.key) { W.key = S.key; W.data = null; W.files = {}; } await load(); return planInfo(); }
    async function savePlan() {
      var pv = W.preview;
      if (!pv) return;
      loading('Menyimpan rencana kerja ' + pv.year + '…');
      try {
        await savePlanData(pv);
        W.year = pv.year; W.preview = null; W.tab = 'dash';
        toast('Rencana kerja ' + W.year + ' tersimpan');
      } catch (e) { toast('Gagal menyimpan: ' + e.message, true); }
      finally { loading(false); ctx.rerender(); }
    }
    async function editPagu(y, P) {
      var p = progOf(P, W.prog);
      var s = prompt('Pagu / anggaran disetujui untuk "' + p.name + '" tahun ' + y + ' (Rp).\nUsulan awal: ' + fmtRp(p.usulan), String(Math.round(p.budget || 0)));
      if (s == null) return;
      var v = num(s);
      if (!(v >= 0)) { toast('Angka tidak valid', true); return; }
      loading('Menyimpan pagu…');
      try {
        await commit(function (D) {
          var pl = D.plans[String(y)], q = pl && pl.programs.filter(function (x) { return x.no === W.prog; })[0];
          if (q) { q.budget = v; q.paguManual = { by: S.user.name, at: new Date().toISOString() }; }
          return D;
        }, 'WPNB ' + y + ': ubah pagu program ' + W.prog + ' menjadi ' + fmtRp(v) + ' (' + S.user.name + ')');
        toast('Pagu diperbarui');
      } catch (e) { toast('Gagal: ' + e.message, true); }
      finally { loading(false); ctx.rerender(); }
    }

    // ---------- Export Excel ----------
    async function exportXlsx(y, P) {
      loading('Membuat Excel…');
      try {
        var ExcelJS = await ctx.loadExcelJS(), wb = new ExcelJS.Workbook();
        var thin = { style: 'thin', color: { argb: 'FF000000' } }, bd = { top: thin, left: thin, bottom: thin, right: thin };
        var head = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } };
        var rp = '"Rp" #,##0';
        var s = stats(y), ws = wb.addWorksheet('Resume ' + y);
        ws.columns = [{ width: 6 }, { width: 30 }, { width: 48 }, { width: 20 }, { width: 20 }, { width: 20 }, { width: 11 }];
        ws.addRow(['MONITORING WPNB LOGISTIK FIELD JATIBARANG ' + y]).font = { bold: true, size: 13 };
        ws.addRow(['Per ' + dmy(today())]);
        ws.addRow([]);
        var hr = ws.addRow(['No.', 'Clustering', 'Program Kerja', 'Anggaran ' + y, 'Realisasi', 'Sisa', '% Serapan']);
        s.progs.concat([{ tot: 1 }]).forEach(function (pr) {
          var r = pr.tot ? ws.addRow(['', '', 'TOTAL', s.budget, s.real, s.budget - s.real, s.budget ? s.real / s.budget : 0])
            : ws.addRow([pr.no, pr.p ? pr.p.cluster : '', pr.p ? pr.p.name : PROG[pr.no].short, pr.budget, pr.real, pr.budget - pr.real, pr.budget ? pr.real / pr.budget : 0]);
          if (pr.tot) r.font = { bold: true };
        });
        for (var ri = 4; ri <= ws.rowCount; ri++) ws.getRow(ri).eachCell({ includeEmpty: true }, function (c, ci) {
          c.border = bd; if (ri === 4) { c.fill = head; c.font = { bold: true }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; }
          else { if (ci >= 4 && ci <= 6) c.numFmt = rp; if (ci === 7) c.numFmt = '0.0%'; }
        });
        P.programs.forEach(function (p) {
          var sh = wb.addWorksheet((p.no + '. ' + PROG[p.no].short).slice(0, 31));
          sh.columns = [{ width: 6 }, { width: 46 }, { width: 8 }, { width: 12 }, { width: 18 }, { width: 18 }, { width: 60 }, { width: 10 }, { width: 18 }, { width: 13 }];
          sh.addRow([p.no + '. ' + p.name + ' — Rencana & Realisasi ' + y]).font = { bold: true, size: 12 };
          sh.addRow([]);
          sh.addRow(['No.', PROG[p.no].col, 'Qty', 'Satuan', 'Harga', 'Total Biaya', 'Keterangan', 'Qty Real.', 'Realisasi (Rp)', 'Status']);
          var r0 = sh.rowCount;
          p.items.forEach(function (it) { var r = itemReal(y, it); sh.addRow([it.no, it.name, it.qty, it.unit, it.price, it.total, it.note || it.kontrak || '', r.qty || null, r.rp || null, r.st]); });
          sh.addRow(['', 'Total', '', '', '', p.items.reduce(function (a, x) { return a + (x.total || 0); }, 0), '', '', entries(y, p.no).filter(function (e) { return e.item; }).reduce(function (a, e) { return a + (+e.total || 0); }, 0), '']).font = { bold: true };
          for (var i = r0; i <= sh.rowCount; i++) sh.getRow(i).eachCell({ includeEmpty: true }, function (c, ci) {
            c.border = bd; c.alignment = { vertical: 'middle', wrapText: ci === 2 || ci === 7, horizontal: i === r0 ? 'center' : undefined };
            if (i === r0) { c.fill = head; c.font = { bold: true }; } else if (ci === 5 || ci === 6 || ci === 9) c.numFmt = rp;
          });
          var es = entries(y, p.no).slice().sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); });
          sh.addRow([]);
          sh.addRow(['Laporan realisasi ' + y]).font = { bold: true };
          sh.addRow(['No.', 'Peralatan / Material', 'Qty', 'Satuan', 'Harga', 'Total Biaya', 'Keterangan', 'Tanggal', 'No. Dokumen', 'Status']);
          var r1 = sh.rowCount;
          es.forEach(function (e, i) { sh.addRow([i + 1, e.name + (e.item ? '' : ' (di luar rencana)'), e.qty, e.unit, e.price, e.total, e.note, dmy(e.date), e.doc || '', e.status || 'Terealisasi']); });
          sh.addRow(['', 'Total', '', '', '', es.reduce(function (a, e) { return a + (+e.total || 0); }, 0), '', '', '', '']).font = { bold: true };
          for (i = r1; i <= sh.rowCount; i++) sh.getRow(i).eachCell({ includeEmpty: true }, function (c, ci) {
            c.border = bd; c.alignment = { vertical: 'middle', wrapText: ci === 2 || ci === 7, horizontal: i === r1 ? 'center' : undefined };
            if (i === r1) { c.fill = head; c.font = { bold: true }; } else if (ci === 5 || ci === 6) c.numFmt = rp;
          });
        });
        var buf = await wb.xlsx.writeBuffer();
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
        a.download = 'Monitoring WPNB Logistik Jatibarang ' + y + ' - ' + dmy(today()) + '.xlsx';
        document.body.appendChild(a); a.click(); a.remove();
      } catch (e) { toast('Gagal export: ' + e.message, true); }
      finally { loading(false); }
    }

    // ---------- Event ----------
    function bind(view, y, P) {
      view.onclick = async function (ev) {
        var t = ev.target.closest('[data-wptab],[data-wpprog],[data-wpdt],[data-wp]');
        if (!t) return;
        if (t.hasAttribute('data-wptab')) { W.tab = t.getAttribute('data-wptab'); return ctx.rerender(); }
        if (t.hasAttribute('data-wpdt')) {
          var kv = t.getAttribute('data-wpdt').split(':'), v = kv[1] === 'all' ? 'all' : +kv[1];
          if (kv[0] === 'chart') W.chartTab = v; else if (kv[0] === 'pend') W.pendTab = v; else W.recTab = v;
          var sy = window.scrollY; ctx.rerender(); window.scrollTo(0, sy); return;
        }
        if (t.hasAttribute('data-wpprog')) { W.prog = +t.getAttribute('data-wpprog'); W.tab = 'plan'; return ctx.rerender(); }
        var a = t.getAttribute('data-wp'), id = t.getAttribute('data-id');
        if (a === 'new') { W.edit = null; W.tab = 'form'; return ctx.rerender(); }
        if (a === 'cancel') { W.edit = null; W.tab = 'dash'; if (location.hash !== '#/wpnb') location.hash = '#/wpnb'; else ctx.rerender(); return; }
        if (a === 'save') return save(y, P);
        if (a === 'lapor-item') {
          if (t.getAttribute('data-prog')) W.prog = +t.getAttribute('data-prog');
          var it = progOf(P, W.prog).items.filter(function (x) { return x.id === id; })[0];
          W.edit = { prog: W.prog, item: id, date: today(), status: 'Terealisasi', name: it.name }; W.lastItem = null; W.tab = 'form'; ctx.rerender();
          setTimeout(function () { fillFromItem(P); }, 0); return;
        }
        if (a === 'edit') { W.edit = Object.assign({}, W.data.list.filter(function (x) { return x.id === id; })[0]); W.lastItem = W.edit.item; W.tab = 'form'; ctx.rerender(); setTimeout(function () { var h = $('#wpPlanHint'); if (h && W.edit.item) fillHintOnly(P); }, 0); return; }
        if (a === 'del') return del(id, y);
        if (a === 'file') {
          var e = W.data.list.filter(function (x) { return x.id === id; })[0];
          loading('Membuka bukti…');
          try { window.open(await attachUrl(e.file), '_blank'); } catch (err) { toast(err.message, true); } finally { loading(false); }
          return;
        }
        if (a === 'xlsx') return exportXlsx(y, P);
        if (a === 'imp-open') { W.tab = 'imp'; W.preview = null; return ctx.rerender(); }
        if (a === 'imp-cancel') { W.tab = 'dash'; W.preview = null; return ctx.rerender(); }
        if (a === 'imp-read') return readPlanFile();
        if (a === 'imp-save') return savePlan();
        if (a === 'pagu') return editPagu(y, P);
      };
      var yr = $('#wpYear'); if (yr) yr.onchange = function () { W.year = +yr.value; ctx.rerender(); };
      var fp = $('#wpFP'); if (fp) fp.onchange = function () { W.f.prog = fp.value; ctx.rerender(); };
      var fm = $('#wpFM'); if (fm) fm.onchange = function () { W.f.mon = fm.value; ctx.rerender(); };
      var fq = $('#wpFQ'); if (fq) fq.oninput = function () { W.f.q = fq.value; clearTimeout(W.qt); W.qt = setTimeout(function () { ctx.rerender(); var el = $('#wpFQ'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 250); };
      var pg = $('#wpProg');
      if (pg) {
        pg.onchange = function () { W.edit = Object.assign(W.edit || {}, readForm(P), { prog: +pg.value, item: '' }); if (+pg.value !== 4) delete W.edit.periode; W.lastItem = null; ctx.rerender(); };
        $('#wpItem').onchange = function () { fillFromItem(P); };
        var recalc = function () { var q = +$('#wpQty').value, pr = +$('#wpPrice').value; if ($('#wpQty').value !== '' && $('#wpPrice').value !== '') $('#wpTotal').value = Math.round(q * pr); };
        $('#wpQty').oninput = recalc; $('#wpPrice').oninput = recalc;
        var per = $('#wpPer');
        if (per) per.onchange = function () {
          var p4 = progOf(P, 4), nm = BLN[+per.value - 1].toUpperCase();
          var it = p4 && p4.items.filter(function (x) { return x.name.toUpperCase().indexOf(nm) >= 0; })[0];
          if (it) { $('#wpItem').value = it.id; W.lastItem = null; $('#wpName').value = ''; fillFromItem(P); per.value = BLN.indexOf(nm.charAt(0) + nm.slice(1).toLowerCase()) + 1; }
        };
      }
    }
    function fillHintOnly(P) {
      var p = progOf(P, +$('#wpProg').value), id = $('#wpItem').value, it = p && p.items.filter(function (x) { return x.id === id; })[0], h = $('#wpPlanHint');
      if (it && h) h.innerHTML = 'Rencana: <b>' + nfq.format(it.qty || 0) + ' ' + esc(it.unit) + ' · ' + fmtRp(it.total) + '</b>' + (it.note ? ' — ' + esc(it.note) : '');
    }

    return { render: render, reload: function () { return load(true); }, importFile: importFile, planInfo: planInfo, ensure: ensure };
  };
  // File KK Logistik / WPNB dikenali dari nama sheet: "1. Biaya …" s.d. "4. …" + sheet RK/Resume
  function isPlanBook(names, fileName) {
    var nums = {};
    (names || []).forEach(function (n) { var m = /^\s*([1-4])\s*\./.exec(n); if (m) nums[m[1]] = 1; });
    var hasRk = (names || []).some(function (n) { return /RK\s*Logistik|RESUME\s*WP|Biaya\s*Op/i.test(n); });
    return Object.keys(nums).length >= 3 && (hasRk || /KK.?LOGISTIK|WPNB|WP.?B/i.test(fileName || ''));
  }
  root.WpnbPlan = { parse: parsePlan, isPlanBook: isPlanBook };
})(this);
