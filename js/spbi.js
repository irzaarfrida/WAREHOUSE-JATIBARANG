/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Monitoring BBM & Pelumas SPBI — live stock tangki timbun, SIKA, tren & forecast BBM/pelumas.
 * Aplikasi aslinya (repo spbi-bbm-live-stock) dijalankan di iframe assets/spbi/app.html agar gayanya tidak
 * bertabrakan dengan website. Data tidak lagi di localStorage: disimpan terenkripsi di data/spbi.js
 * lewat jembatan window.SPBI_BRIDGE (baca saat halaman dibuka, simpan otomatis setiap ada perubahan).
 */
(function (root) {
  'use strict';
  var PATH = 'data/spbi.js', VAR = 'MW_SPBI', NOTE = 'Monitoring BBM & Pelumas SPBI';

  root.SpbiModule = function (ctx) {
    var data = null, key = null, view0 = 'live', timer = null, pending = null, saving = false, frame = null, meta = null, api = null;

    function fmtTime(iso) { try { return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } }
    function status(txt, cls) {
      var el = document.getElementById('spStatus');
      if (el) { el.innerHTML = txt; el.className = 'sp-status ' + (cls || ''); }
    }
    function idleText() {
      if (!data) return '<b>Data contoh</b> — belum ada data asli. ' + (ctx.canEdit() ? 'Buka <b>Input data → Impor &amp; cadangan</b> untuk memuat workbook Excel, atau langsung isi Input Harian. Data contoh ikut tersimpan begitu ada perubahan pertama.' : 'Owner / Receiving belum mengisi data.');
      return 'Tersimpan terenkripsi untuk semua pengguna' + (meta && meta.at ? ' · terakhir ' + ctx.esc(fmtTime(meta.at)) + (meta.by ? ' oleh ' + ctx.esc(meta.by) : '') : '') +
        (data.sample ? ' · <b>masih data contoh</b>' : '');
    }
    function flush() {
      timer = null;
      if (saving || !pending) return;
      var S = pending; pending = null; saving = true;
      status('Menyimpan perubahan…', 'busy');
      S._meta = { by: ctx.user(), at: new Date().toISOString() };
      ctx.persist(function () { return S; }, 'SPBI: update data BBM / pelumas')
        .then(function () { data = S; meta = S._meta; status(idleText(), 'ok'); })
        .catch(function (e) { status('Gagal menyimpan: ' + ctx.esc(e.message) + ' — perubahan terakhir belum tersimpan, coba ulangi.', 'err'); ctx.toast('Gagal menyimpan data SPBI: ' + e.message, true); })
        .then(function () { saving = false; if (pending) timer = setTimeout(flush, 300); });
    }
    function bridge() {
      root.SPBI_BRIDGE = {
        data: data, view: view0,
        canEdit: function () { return ctx.canEdit(); },
        save: function (S) { if (!ctx.canEdit()) return; pending = S; status('Ada perubahan — menyimpan otomatis…', 'busy'); clearTimeout(timer); timer = setTimeout(flush, 1200); },
        height: function (h) { if (frame) frame.style.height = Math.max(600, h + 8) + 'px'; },
        ready: function (a) { api = a; }
      };
      Object.defineProperty(root.SPBI_BRIDGE, 'view', { get: function () { return view0; }, set: function (v) { view0 = v; } });
    }

    async function render(view) {
      if (key !== ctx.key()) { key = ctx.key(); data = null; meta = null; }
      view.innerHTML = '<div class="card empty"><div class="ico">⏳</div><h3>Memuat monitoring BBM SPBI…</h3></div>';
      try {
        if (!data) { data = (await ctx.pass().readJSON(PATH)) || null; meta = data && data._meta || null; }
      } catch (e) { view.innerHTML = '<div class="card empty"><h3>Gagal memuat data SPBI</h3><p>' + ctx.esc(e.message) + '</p></div>'; return; }
      if (ctx.route() !== 'spbi') return;
      bridge();
      view.innerHTML = '<div class="sp-status" id="spStatus"></div><iframe class="sp-frame" id="spFrame" title="Monitoring BBM & Pelumas SPBI" src="assets/spbi/app.html?v=' + ctx.ver + '"></iframe>';
      frame = document.getElementById('spFrame');
      status(saving || pending ? 'Menyimpan perubahan…' : idleText(), saving || pending ? 'busy' : 'ok');
    }
    // tema website berubah → ikut di iframe
    new MutationObserver(function () {
      try { if (frame && frame.contentDocument) frame.contentDocument.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') || ''); } catch (e) {}
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('beforeunload', function (e) { if (pending || saving) { e.preventDefault(); e.returnValue = ''; } });

    return { render: render };
  };
})(this);
