/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/* Logo Pertamina (SVG) untuk sidebar, halaman login & favicon */
(function (root) {
  'use strict';
  var RED = 'M973 132H1400Q1500 132 1555 215L1790 578H1360Q1262 578 1207 495Z';
  var GREEN = 'M1360 690H1790L1555 1052Q1500 1135 1400 1135H973L1207 773Q1262 690 1360 690Z';
  var BLUE = 'M655 690H1110Q1050 735 1020 785L648 1362Q593 1447 495 1447H64L500 775Q555 690 655 690Z';

  // Simbol saja; cls dipakai untuk animasi tiap bagian
  function mark(cls) {
    cls = cls || '';
    return '<svg class="pm-mark ' + cls + '" viewBox="40 110 1780 1360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pertamina">' +
      '<path class="pm-red" fill="#ED1C2E" d="' + RED + '"/>' +
      '<path class="pm-green" fill="#ACC42A" d="' + GREEN + '"/>' +
      '<path class="pm-blue" fill="#006CB8" d="' + BLUE + '"/></svg>';
  }
  // Simbol + tulisan PERTAMINA
  function full(cls, textColor) {
    return '<svg class="pm-full ' + (cls || '') + '" viewBox="40 110 1840 1720" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pertamina">' +
      '<path class="pm-red" fill="#ED1C2E" d="' + RED + '"/>' +
      '<path class="pm-green" fill="#ACC42A" d="' + GREEN + '"/>' +
      '<path class="pm-blue" fill="#006CB8" d="' + BLUE + '"/>' +
      '<text class="pm-word" x="960" y="1800" text-anchor="middle" textLength="1800" lengthAdjust="spacingAndGlyphs" ' +
      'font-family="\'Plus Jakarta Sans\', Arial, sans-serif" font-weight="800" font-size="300" fill="' + (textColor || '#000') + '">PERTAMINA</text></svg>';
  }
  function favicon() {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 110 1780 1360">' +
      '<path fill="#ED1C2E" d="' + RED + '"/><path fill="#ACC42A" d="' + GREEN + '"/><path fill="#006CB8" d="' + BLUE + '"/></svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }
  root.Brand = { mark: mark, full: full, favicon: favicon };

  // ---------- Tanda pembuat (tersembunyi): metadata dokumen, console & kartu info ----------
  // © 2026 Irza Rizkya Arfrida — dibuat & dikembangkan untuk Warehouse PT Pertamina EP.
  var AUTHOR = 'Irza Rizkya Arfrida', SIGN = 'IRA-WH-2026-7F3K';
  var MWSign = {
    author: AUTHOR, code: SIGN,
    text: 'Dibuat oleh ' + AUTHOR + ' · ' + SIGN,
    // jsPDF: setiap dokumen PDF baru diberi properti Author/Creator/Keywords
    pdf: function (JsPDF) {
      try {
        if (JsPDF && JsPDF.API && JsPDF.API.events && !JsPDF.__mwSign) {
          JsPDF.__mwSign = true;
          JsPDF.API.events.push(['initialized', function () { try { this.setProperties({ author: AUTHOR, creator: 'Warehouse Web — ' + AUTHOR, keywords: SIGN, subject: 'Dokumen dibuat oleh website Warehouse (' + AUTHOR + ')' }); } catch (e) {} }]);
        }
      } catch (e) {}
      return JsPDF;
    },
    // pdf-lib (dokumen gabungan)
    pdfLib: function (doc) { try { doc.setAuthor(AUTHOR); doc.setCreator('Warehouse Web — ' + AUTHOR); doc.setKeywords([SIGN]); doc.setProducer('Warehouse Web · ' + SIGN); } catch (e) {} return doc; },
    // ExcelJS: setiap workbook baru diberi Creator/Keywords
    xlsx: function (ExcelJS) {
      try {
        if (ExcelJS && ExcelJS.Workbook && !ExcelJS.__mwSign) {
          var W = ExcelJS.Workbook;
          var Signed = function () { var wb = new W(); try { wb.creator = AUTHOR; wb.lastModifiedBy = AUTHOR; wb.keywords = SIGN; wb.company = 'Warehouse Web — ' + AUTHOR; } catch (e) {} return wb; };
          Signed.prototype = W.prototype;
          ExcelJS.Workbook = Signed; ExcelJS.__mwSign = true;
        }
      } catch (e) {}
      return ExcelJS;
    }
  };
  root.MWSign = MWSign;
  if (typeof document !== 'undefined' && root.console) {
    try { console.log('%c Warehouse Web %c dibuat & dikembangkan oleh ' + AUTHOR + ' · ' + SIGN + ' ', 'background:#006CB8;color:#fff;padding:3px 6px;border-radius:4px 0 0 4px;font-weight:700', 'background:#eef4fb;color:#0b3a66;padding:3px 6px;border-radius:0 4px 4px 0'); } catch (e) {}
    // kartu info: klik logo 5x cepat atau Ctrl+Alt+I
    var clicks = [], show = function () {
      if (document.getElementById('mwCredit')) return;
      var d = document.createElement('div'); d.id = 'mwCredit';
      d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,20,35,.45);display:flex;align-items:center;justify-content:center';
      d.innerHTML = '<div style="background:#fff;color:#0f172a;border-radius:16px;padding:22px 26px;max-width:360px;box-shadow:0 20px 60px rgba(0,0,0,.3);text-align:center;font:14px/1.6 system-ui,sans-serif">' +
        '<div style="width:56px;margin:0 auto 8px">' + mark('') + '</div><div style="font-weight:800;font-size:16px">Warehouse Web</div>' +
        '<div style="margin-top:6px">Dirancang &amp; dikembangkan oleh<br><b style="font-size:15px">' + AUTHOR + '</b></div>' +
        '<div style="color:#64748b;font-size:12px;margin-top:8px">Jr. Officer SCM Receiving &amp; Support · PT Pertamina EP<br>sejak 2026 · kode ' + SIGN + (root.APP_VERSION ? ' · versi ' + root.APP_VERSION : '') + '</div>' +
        '<button style="margin-top:14px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:6px 16px;cursor:pointer">Tutup</button></div>';
      d.addEventListener('click', function (e) { if (e.target === d || e.target.tagName === 'BUTTON') d.remove(); });
      document.body.appendChild(d);
    };
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest || !t.closest('.brand-mark, .login-logo, .pm-mark')) return;
      var now = Date.now(); clicks = clicks.filter(function (x) { return now - x < 2000; }); clicks.push(now);
      if (clicks.length >= 5) { clicks = []; show(); }
    });
    document.addEventListener('keydown', function (e) { if (e.ctrlKey && e.altKey && (e.key === 'i' || e.key === 'I')) { e.preventDefault(); show(); } });
  }
})(typeof self !== "undefined" ? self : this);
