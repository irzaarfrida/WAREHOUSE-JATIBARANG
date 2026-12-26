/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Logika perhitungan pemakaian kontrak (tanpa DOM), dipakai browser dan tes Node.
 * Baris pemakaian: [tanggal 'YYYY-MM-DD', sumber, fungsi, jenis, range, qty]
 * Range 'Per Jam' = timesheet crane (qty = jam ditagih); selain itu = surat jalan (qty = trip/unit).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Hitung = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const addM = (k, i) => {
    let y = +k.slice(0, 4), m = +k.slice(5, 7) - 1 + i;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + '-' + String(m + 1).padStart(2, '0');
  };
  const dUTC = (s) => { const [y, m, d] = String(s).split('-').map(Number); return Date.UTC(y, m - 1, d); };
  // Jumlah bulan kontrak, sama dengan rumus Excel: ROUND((akhir-mulai+1)/(365.25/12),0)
  const nBulan = (k) => Math.max(1, Math.round(((dUTC(k.akhir) - dUTC(k.mulai)) / 864e5 + 1) / (365.25 / 12)));
  const valid = (k) => !!(k && k.no_kontrak && /^\d{4}-\d{2}-\d{2}$/.test(k.mulai || '') && /^\d{4}-\d{2}-\d{2}$/.test(k.akhir || '') && k.akhir > k.mulai);
  const status = (r) => r >= 1.1 ? '▲ Di atas' : r >= 0.9 ? '✔ Sejalan' : '▼ Di bawah';
  const statusBesar = (r) => r >= 1.1 ? '▲ Di atas ideal' : r >= 0.9 ? '✔ Sejalan' : '▼ Di bawah ideal';
  const satuan = (range) => range === 'Per Jam' ? 'jam' : (range === 'Mobilisasi' || range === 'Demobilisasi') ? 'kali' : 'trip';
  const sum = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);
  const group = (a, key) => { const m = new Map(); for (const x of a) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };

  // Kontrak yang dipilih; bila kosong = kontrak dengan tanggal mulai paling akhir.
  function pilihKontrak(kontrak, no) {
    const list = (kontrak || []).filter(valid);
    if (!list.length) return null;
    return list.find((k) => String(k.no_kontrak) === String(no || '')) ||
      list.slice().sort((a, b) => String(b.mulai).localeCompare(String(a.mulai)))[0];
  }

  /**
   * @param rows    baris pemakaian
   * @param master  {kontrak:[], tarif:[]}
   * @param params  {kontrak:'' | no_kontrak, cutoff:'' | 'YYYY-MM'}
   */
  function hitungSemua(rows, master, params) {
    params = params || {};
    const k = pilihKontrak(master.kontrak, params.kontrak);
    if (!k) return null;
    const no = String(k.no_kontrak), nilai = +k.nilai;
    const tar = new Map((master.tarif || []).filter((t) => String(t.no_kontrak) === no).map((t) => [t.jenis + '|' + t.range, +t.tarif]));
    const pakai = [], miss = [];
    for (const r of rows || []) {
      const [tgl, , fungsi, jenis, range, qty] = r;
      if (!tgl || tgl < k.mulai || tgl > k.akhir) continue;
      const tf = tar.get(jenis + '|' + range);
      if (tf == null || !isFinite(tf)) { miss.push(r); continue; }
      const q = +qty || 0;
      pakai.push({bulan: tgl.slice(0, 7), fungsi: fungsi || '(tanpa fungsi)', jenis, range, qty: q, jumlah: q * tf});
    }
    const n = nBulan(k), start = k.mulai.slice(0, 7), end = addM(start, n - 1);
    const lastData = pakai.reduce((a, r) => r.bulan > a ? r.bulan : a, '');
    let cut = /^\d{4}-\d{2}$/.test(params.cutoff || '') ? params.cutoff : (lastData || start);
    if (cut < start) cut = start;
    if (cut > end) cut = end;
    const dipakai = pakai.filter((r) => r.bulan <= cut);
    // Rentang analisis opsional: dari bulan 'dari' s/d cut-off
    let dari = /^\d{4}-\d{2}$/.test(params.dari || '') ? params.dari : '';
    if (dari && dari < start) dari = start;
    if (dari && dari > cut) dari = cut;
    const diRentang = dari ? dipakai.filter((r) => r.bulan >= dari) : dipakai;

    // Keterserapan per bulan vs ideal
    const perBulan = new Map([...group(dipakai, (r) => r.bulan)].map(([b, v]) => [b, sum(v, (r) => r.jumlah)]));
    const ideal = nilai / n;
    const bulanan = [];
    let kum = 0;
    for (let i = 0; i < n; i++) {
      const b = addM(start, i), kumIdeal = ideal * (i + 1);
      if (b <= cut) {
        const t = perBulan.get(b) || 0; kum += t;
        bulanan.push({periode: b, tagihan: t, ideal, pct_ideal: t / ideal, selisih: t - ideal, kumulatif: kum, kumulatif_ideal: kumIdeal,
          pct_terserap: kum / nilai, status_bulan: status(t / ideal), status_kumulatif: status(kum / kumIdeal), cutoff: b === cut});
      } else {
        bulanan.push({periode: b, tagihan: null, ideal, pct_ideal: null, selisih: null, kumulatif: null, kumulatif_ideal: kumIdeal,
          pct_terserap: null, status_bulan: '', status_kumulatif: '', cutoff: false});
      }
    }

    // Ringkasan (sama dengan sheet "Dashboard Kontrak" di Excel)
    const done = bulanan.filter((r) => r.tagihan != null);
    const jalan = done.length, total = sum(done, (r) => r.tagihan);
    const real = jalan ? total / jalan : 0, pi = ideal ? real / ideal : 0;
    const last12 = done.slice(-12), rata12 = last12.length ? sum(last12, (r) => r.tagihan) / last12.length : 0;
    const bulanSisa = Math.max(0, n - jalan), sisa = nilai - total, proyeksi = total + rata12 * bulanSisa, target = ideal * jalan;
    const ringkasan = {
      no_kontrak: no, periode: jalan ? done[jalan - 1].periode : '', nilai, total,
      terserap: nilai ? total / nilai : 0, sisa, bulan_kontrak: n, bulan_berjalan: jalan, waktu_berjalan: jalan / n,
      ideal_bulanan: ideal, realisasi_bulanan: real, pct_ideal: pi, status: total ? statusBesar(pi) : '-',
      rata12, proyeksi, pct_proyeksi: nilai ? proyeksi / nilai : 0, selisih_kumulatif: total - target,
      pct_target: target ? total / target : 0, bulan_sisa: bulanSisa, kebutuhan_bulanan: bulanSisa ? Math.max(0, sisa) / bulanSisa : 0,
    };

    // Perkiraan kapan nilai kontrak habis (laju rata-rata 12 bulan terakhir & sejak awal kontrak)
    const kapanHabis = (laju) => {
      if (!(nilai > 0) || !jalan) return null;
      if (sisa <= 0) { const r = done.find((x) => x.kumulatif >= nilai); return {sudah: true, periode: r ? r.periode : cut}; }
      if (!(laju > 0)) return null;
      const m = Math.ceil(sisa / laju - 1e-9), idx = jalan - 1 + m;
      return {sudah: false, periode: addM(cut, m), bulan_lagi: m, sebelum_akhir: (n - 1) - idx, dalam_kontrak: idx <= n - 1};
    };
    ringkasan.habis = kapanHabis(rata12);
    ringkasan.habis_awal = kapanHabis(real);
    ringkasan.akhir = end;

    const perJenis = [...group(diRentang, (r) => r.jenis)].map(([jenis, v]) => ({
      jenis, tagihan: sum(v, (r) => r.jumlah),
      jam: sum(v.filter((r) => r.range === 'Per Jam'), (r) => r.qty), trip: sum(v.filter((r) => r.range !== 'Per Jam'), (r) => r.qty),
    })).sort((a, b) => b.tagihan - a.tagihan);
    const perFungsi = [...group(diRentang, (r) => r.fungsi)].map(([fungsi, v]) => ({fungsi, tagihan: sum(v, (r) => r.jumlah)})).sort((a, b) => b.tagihan - a.tagihan);
    const tanpaTarif = miss.filter((r) => r[0].slice(0, 7) <= cut);

    let rentang = null;
    if (dari) {
      const rb = done.filter((r) => r.periode >= dari), nb = rb.length, tot = sum(rb, (r) => r.tagihan), idealR = ideal * nb;
      const pr = idealR ? tot / idealR : 0;
      rentang = { dari, sampai: cut, bulan: nb, total: tot, rata: nb ? tot / nb : 0, ideal: idealR, pct_ideal: pr, selisih: tot - idealR,
        status: tot ? statusBesar(pr) : '-', porsi: nilai ? tot / nilai : 0, porsi_tagihan: total ? tot / total : 0,
        tertinggi: rb.reduce((a, r) => (!a || r.tagihan > a.tagihan ? r : a), null), terendah: rb.reduce((a, r) => (!a || r.tagihan < a.tagihan ? r : a), null),
        jam: sum(diRentang.filter((r) => r.range === 'Per Jam'), (r) => r.qty), trip: sum(diRentang.filter((r) => r.range !== 'Per Jam'), (r) => r.qty) };
    }
    return {kontrak: k, start, end, cut, dari, rentang, bulanan, ringkasan, perJenis, perFungsi, tanpaTarif};
  }

  return {addM, nBulan, valid, status, statusBesar, satuan, pilihKontrak, hitungSemua};
});
