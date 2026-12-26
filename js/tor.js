/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Dashboard TOR & MP/P — Inventory Turn Over Ratio dan Material Persediaan per Produksi (US$/BOE).
 * Aplikasi aslinya (repo dashboard-tor-mpp) dijalankan di iframe assets/tor/app.html.
 * Data disimpan terenkripsi di data/tor.js lewat jembatan window.TOR_BRIDGE (bukan localStorage).
 */
(function (root) {
  'use strict';
  var PATH = 'data/tor.js';

  root.TorModule = function (ctx) {
    var data = null, key = null, view0 = null, timer = null, pending = null, saving = false, frame = null, meta = null, api = null;

    function fmtTime(iso) { try { return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } }
    function status(txt, cls) {
      var el = document.getElementById('spStatus');
      if (el) { el.innerHTML = txt; el.className = 'sp-status ' + (cls || ''); }
    }
    function idleText() {
      if (!data) return '<b>Belum ada data.</b> ' + (ctx.canEdit() ? 'Klik <b>Impor data awal</b> (TOR.xlsx / bulan.json) atau <b>Unggah MC.9</b> di bawah.' : 'Owner / Receiving belum mengisi data.');
      return 'Tersimpan terenkripsi untuk semua pengguna' + (meta && meta.at ? ' · terakhir ' + ctx.esc(fmtTime(meta.at)) + (meta.by ? ' oleh ' + ctx.esc(meta.by) : '') : '');
    }
    function flush() {
      timer = null;
      if (saving || !pending) return;
      var S = pending; pending = null; saving = true;
      status('Menyimpan perubahan…', 'busy');
      S._meta = { by: ctx.user(), at: new Date().toISOString() };
      ctx.persist(function () { return S; }, 'TOR & MP/P: update data persediaan')
        .then(function () { data = S; meta = S._meta; status(idleText(), 'ok'); })
        .catch(function (e) { status('Gagal menyimpan: ' + ctx.esc(e.message) + ' — perubahan terakhir belum tersimpan, coba ulangi.', 'err'); ctx.toast('Gagal menyimpan data TOR: ' + e.message, true); })
        .then(function () { saving = false; if (pending) timer = setTimeout(flush, 300); });
    }
    function bridge() {
      root.TOR_BRIDGE = {
        data: data, view: view0,
        canEdit: function () { return ctx.canEdit(); },
        save: function (S) { if (!ctx.canEdit()) return; pending = S; status('Ada perubahan — menyimpan otomatis…', 'busy'); clearTimeout(timer); timer = setTimeout(flush, 1200); },
        height: function (h) { if (frame) frame.style.height = Math.max(600, h + 8) + 'px'; },
        ready: function (a) { api = a; },
        deadstock: function () { ctx.deadstock(); }
      };
    }

    async function render(view) {
      if (key !== ctx.key()) { key = ctx.key(); data = null; meta = null; }
      view.innerHTML = '<div class="card empty"><div class="ico">⏳</div><h3>Memuat dashboard TOR &amp; MP/P…</h3></div>';
      try {
        if (!data) { data = (await ctx.pass().readJSON(PATH)) || null; meta = data && data._meta || null; }
      } catch (e) { view.innerHTML = '<div class="card empty"><h3>Gagal memuat data TOR</h3><p>' + ctx.esc(e.message) + '</p></div>'; return; }
      if (ctx.route() !== 'tor') return;
      bridge();
      view.innerHTML = '<div class="sp-status" id="spStatus"></div><iframe class="sp-frame" id="spFrame" title="Dashboard TOR & MP/P" src="assets/tor/app.html?v=' + ctx.ver + '"></iframe>';
      frame = document.getElementById('spFrame');
      status(saving || pending ? 'Menyimpan perubahan…' : idleText(), saving || pending ? 'busy' : 'ok');
    }
    // tema website berubah → ikut di iframe
    new MutationObserver(function () {
      try { if (frame && frame.contentDocument) frame.contentDocument.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') || ''); } catch (e) {}
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('beforeunload', function (e) { if (pending || saving) { e.preventDefault(); e.returnValue = ''; } });

    return { render: render, reset: function () { if (!pending && !saving) { data = null; meta = null; key = null; } } };
  };
})(this);
