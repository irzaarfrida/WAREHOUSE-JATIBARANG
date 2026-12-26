/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Atur menu sidebar: sembunyikan / tampilkan, urutkan, pindah grup & ganti nama grup.
 * Berlaku untuk semua pengguna — disimpan terenkripsi di data/menu.js:
 *   { groups: [{ name, items: [route, …] }], hidden: [route, …], at, by }
 * Grup "Website Terhubung" (link eksternal) selalu di paling bawah dan tidak diatur.
 */
(function (root) {
  'use strict';
  var DEFAULT_HIDDEN = ['pass', 'kembali', 'kembali-riwayat'];
  var LOCKED = { pengaturan: 1, data: 1 }; // tidak boleh disembunyikan
  var FLEET = { 'angber-jadwal': 1, 'angber-kontrak': 1 };

  root.MenuModule = function (ctx) {
    var S = ctx.S, esc = ctx.esc;
    var nav = document.getElementById('nav');
    var anchors = {}, labels = {}, tail = [], defaults = { groups: [], hidden: DEFAULT_HIDDEN.slice() };
    var draft = null;

    // ---- tangkap susunan bawaan dari index.html ----
    (function capture() {
      var cur = null, inTail = false;
      Array.prototype.slice.call(nav.children).forEach(function (el) {
        if (el.classList.contains('nav-group')) {
          if (/website terhubung/i.test(el.textContent)) inTail = true;
          if (inTail) { tail.push(el); return; }
          cur = { name: el.textContent.trim(), items: [] };
          defaults.groups.push(cur);
          return;
        }
        if (inTail || !el.getAttribute('data-route')) { tail.push(el); return; }
        var r = el.getAttribute('data-route');
        anchors[r] = el;
        var lb = el.querySelector('.lbl');
        labels[r] = (lb ? lb.textContent : el.textContent).replace(/\s+/g, ' ').trim();
        if (cur) cur.items.push(r);
      });
    })();

    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    // gabungkan konfigurasi tersimpan dengan menu yang ada sekarang (menu baru otomatis ikut di grup bawaannya)
    function normalize(cfg) {
      if (!cfg || !Array.isArray(cfg.groups) || !cfg.groups.length) return clone(defaults);
      var out = { groups: [], hidden: (cfg.hidden || []).filter(function (r) { return anchors[r] && !LOCKED[r]; }) }, seen = {};
      cfg.groups.forEach(function (g) {
        var items = (g.items || []).filter(function (r) { if (!anchors[r] || seen[r]) return false; seen[r] = 1; return true; });
        out.groups.push({ name: String(g.name || 'Grup').trim() || 'Grup', items: items });
      });
      defaults.groups.forEach(function (dg) {
        dg.items.forEach(function (r, i) {
          if (seen[r]) return;
          seen[r] = 1;
          var tg = out.groups.filter(function (g) { return g.name.toLowerCase() === dg.name.toLowerCase(); })[0];
          if (!tg) { tg = { name: dg.name, items: [] }; out.groups.push(tg); }
          tg.items.splice(Math.min(i, tg.items.length), 0, r);
        });
      });
      return out;
    }
    function current() { return normalize(S.menu); }

    // ---- terapkan ke sidebar ----
    function apply(cfg) {
      cfg = cfg || current();
      var hid = {};
      cfg.hidden.forEach(function (r) { hid[r] = 1; });
      while (nav.firstChild) nav.removeChild(nav.firstChild);
      cfg.groups.forEach(function (g) {
        var h = document.createElement('div');
        h.className = 'nav-group';
        h.setAttribute('data-group', g.items.some(function (r) { return FLEET[r]; }) ? 'fleet' : 'wh');
        h.textContent = g.name;
        nav.appendChild(h);
        g.items.forEach(function (r) { var a = anchors[r]; a.classList.toggle('menu-off', !!hid[r]); nav.appendChild(a); });
      });
      tail.forEach(function (el) { nav.appendChild(el); });
      groupVisibility();
    }
    // judul grup disembunyikan bila semua menunya tersembunyi / tidak boleh diakses
    function groupVisibility() {
      var head = null, any = false;
      function close() { if (head && !any) head.classList.add('hidden'); }
      Array.prototype.slice.call(nav.children).forEach(function (el) {
        if (el.classList.contains('nav-group')) { close(); head = el; any = false; return; }
        if (!el.classList.contains('hidden') && !el.classList.contains('menu-off')) any = true;
      });
      close();
    }

    // ---- kartu di Pengaturan ----
    function card() {
      if (!ctx.isOwner()) return '';
      var cfg = draft || current(), hid = {};
      cfg.hidden.forEach(function (r) { hid[r] = 1; });
      var gOpts = function (gi) { return cfg.groups.map(function (g, j) { return '<option value="' + j + '"' + (j === gi ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join(''); };
      var html = cfg.groups.map(function (g, gi) {
        return '<div class="mn-group"><div class="mn-ghead"><input class="input sm" data-mname="' + gi + '" value="' + esc(g.name) + '" title="Nama grup">' +
          '<button class="btn sm" data-mact="gup" data-g="' + gi + '"' + (gi ? '' : ' disabled') + ' title="Naikkan grup">↑</button>' +
          '<button class="btn sm" data-mact="gdown" data-g="' + gi + '"' + (gi < cfg.groups.length - 1 ? '' : ' disabled') + ' title="Turunkan grup">↓</button>' +
          (g.items.length ? '' : '<button class="btn sm danger" data-mact="gdel" data-g="' + gi + '" title="Hapus grup kosong">✕</button>') + '</div>' +
          (g.items.length ? g.items.map(function (r, ii) {
            var off = !!hid[r];
            return '<div class="mn-item' + (off ? ' off' : '') + '"><label class="mn-vis" title="' + (LOCKED[r] ? 'Menu ini selalu tampil' : 'Tampilkan / sembunyikan') + '"><input type="checkbox" data-mvis="' + r + '"' + (off ? '' : ' checked') + (LOCKED[r] ? ' disabled' : '') + '> <span>' + (off ? 'Disembunyikan' : 'Tampil') + '</span></label>' +
              '<span class="mn-lbl">' + esc(labels[r]) + '</span>' +
              '<button class="btn sm" data-mact="up" data-g="' + gi + '" data-i="' + ii + '"' + (gi || ii ? '' : ' disabled') + ' title="Naikkan">↑</button>' +
              '<button class="btn sm" data-mact="down" data-g="' + gi + '" data-i="' + ii + '"' + (gi < cfg.groups.length - 1 || ii < g.items.length - 1 ? '' : ' disabled') + ' title="Turunkan">↓</button>' +
              '<select class="select sm" data-mmove="' + gi + ':' + ii + '" title="Pindah ke grup">' + gOpts(gi) + '</select></div>';
          }).join('') : '<div class="small muted mn-empty">Grup kosong — pindahkan menu ke sini atau hapus grup.</div>') + '</div>';
      }).join('');
      return '<div class="card card-pad" style="margin-top:16px" id="menuCard"><h4 class="section-title">Atur menu sidebar</h4>' +
        '<p class="muted small" style="margin-top:0">Sembunyikan / tampilkan menu, ubah urutan (↑ ↓), pindahkan ke grup lain, atau ganti nama grup. Perubahan langsung terlihat di sidebar sebagai pratinjau, lalu klik <b>Simpan untuk semua pengguna</b>. Menu yang disembunyikan tidak tampil di sidebar, datanya tetap aman dan bisa ditampilkan lagi kapan saja.' +
        (S.menu && S.menu.at ? ' <span class="muted">Terakhir diubah ' + esc(ctx.fmtDateTime(S.menu.at)) + ' oleh ' + esc(S.menu.by || '') + '.</span>' : '') + '</p>' +
        '<div class="mn-list">' + html + '</div>' +
        '<div class="toolbar" style="margin-top:12px"><button class="btn sm" data-mact="gadd">+ Tambah grup</button><span class="spacer"></span>' +
        (draft ? '<button class="btn sm" data-mact="cancel">Batal</button>' : '') +
        '<button class="btn sm" data-mact="reset">Kembalikan susunan default</button>' +
        '<button class="btn sm primary" data-mact="save"' + (draft ? '' : ' disabled') + '>Simpan untuk semua pengguna</button></div></div>';
    }
    function edit(fn) {
      draft = draft || current();
      fn(draft);
      apply(draft);
      ctx.refreshNav();
      var el = document.getElementById('menuCard');
      if (el) el.outerHTML = card();
    }
    function move(c, gi, ii, dir) {
      var g = c.groups[gi], r = g.items[ii];
      if (dir < 0) {
        if (ii > 0) { g.items.splice(ii, 1); g.items.splice(ii - 1, 0, r); }
        else if (gi > 0) { g.items.splice(ii, 1); c.groups[gi - 1].items.push(r); }
      } else {
        if (ii < g.items.length - 1) { g.items.splice(ii, 1); g.items.splice(ii + 1, 0, r); }
        else if (gi < c.groups.length - 1) { g.items.splice(ii, 1); c.groups[gi + 1].items.unshift(r); }
      }
    }
    async function save() {
      if (!draft) return;
      var cfg = { groups: draft.groups, hidden: draft.hidden, at: new Date().toISOString(), by: S.user.name };
      ctx.loading('Menyimpan susunan menu…');
      try {
        await ctx.pass().atomic('data/menu.js', 'MW_MENU', 'Susunan menu sidebar', function () { return cfg; }, 'Atur menu sidebar (' + S.user.name + ')');
        S.menu = cfg; draft = null;
        try { ctx.Store.save('menu', cfg); } catch (e) {}
        ctx.toast('Susunan menu disimpan untuk semua pengguna');
      } catch (e) { ctx.toast('Gagal menyimpan: ' + e.message, true); }
      finally { ctx.loading(false); apply(); ctx.refreshNav(); var el = document.getElementById('menuCard'); if (el) el.outerHTML = card(); }
    }

    document.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-mact]');
      if (!t || t.disabled) return;
      var a = t.getAttribute('data-mact'), gi = +t.getAttribute('data-g'), ii = +t.getAttribute('data-i');
      if (a === 'save') return save();
      if (a === 'cancel') { draft = null; apply(); ctx.refreshNav(); var el = document.getElementById('menuCard'); if (el) el.outerHTML = card(); return; }
      if (a === 'reset') return edit(function (c) { var d = clone(defaults); c.groups = d.groups; c.hidden = d.hidden; });
      edit(function (c) {
        if (a === 'up' || a === 'down') move(c, gi, ii, a === 'up' ? -1 : 1);
        else if (a === 'gup' && gi > 0) c.groups.splice(gi - 1, 0, c.groups.splice(gi, 1)[0]);
        else if (a === 'gdown' && gi < c.groups.length - 1) c.groups.splice(gi + 1, 0, c.groups.splice(gi, 1)[0]);
        else if (a === 'gdel' && !c.groups[gi].items.length) c.groups.splice(gi, 1);
        else if (a === 'gadd') c.groups.push({ name: 'Grup baru', items: [] });
      });
    });
    document.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.hasAttribute('data-mvis')) {
        var r = t.getAttribute('data-mvis');
        edit(function (c) { c.hidden = c.hidden.filter(function (x) { return x !== r; }); if (!t.checked) c.hidden.push(r); });
      } else if (t.hasAttribute('data-mmove')) {
        var p = t.getAttribute('data-mmove').split(':'), to = +t.value;
        edit(function (c) { var r2 = c.groups[+p[0]].items.splice(+p[1], 1)[0]; c.groups[to].items.push(r2); });
      } else if (t.hasAttribute('data-mname')) {
        var gi = +t.getAttribute('data-mname'), v = t.value.trim() || 'Grup';
        edit(function (c) { c.groups[gi].name = v; });
      }
    });

    return { apply: apply, groupVisibility: groupVisibility, card: card, isHidden: function (r) { return current().hidden.indexOf(r) >= 0; } };
  };
})(this);
