/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Pembaca file Excel (.xlsx) tanpa library: membuka zip dengan DecompressionStream
 * lalu membaca sheet "Input Timesheet" dan "Input Surat Jalan".
 * Hasil: {nama, rows:[[tanggal, sumber, fungsi, jenis, range, qty]...], ts, sj, lewat}
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.XlsxReader = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const u16 = (b, o) => b[o] | (b[o + 1] << 8);
  const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
  async function inflate(bytes) {
    const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function unzip(buf, wanted) {
    const b = new Uint8Array(buf); let e = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 65600); i--) if (u32(b, i) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('bukan file .xlsx');
    const n = u16(b, e + 10); let p = u32(b, e + 16); const out = {}; const dec = new TextDecoder();
    for (let k = 0; k < n; k++) {
      if (u32(b, p) !== 0x02014b50) throw new Error('zip rusak');
      const method = u16(b, p + 10), csize = u32(b, p + 20), nl = u16(b, p + 28), xl = u16(b, p + 30), cl = u16(b, p + 32), lo = u32(b, p + 42);
      const name = dec.decode(b.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      if (!wanted(name)) continue;
      const start = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28), data = b.subarray(start, start + csize);
      out[name] = dec.decode(method === 0 ? data : await inflate(data));
    }
    return out;
  }
  const ent = (s) => s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-fA-F]+);/g, (m, c) => c === 'lt' ? '<' : c === 'gt' ? '>' : c === 'quot' ? '"' : c === 'apos' ? "'" : c === 'amp' ? '&' : String.fromCodePoint(c[1] === 'x' ? parseInt(c.slice(2), 16) : +c.slice(1)));
  const texts = (x) => { let s = ''; x.replace(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, (m, t) => { s += t; }); return ent(s); };
  const attr = (a, k) => { const m = a.match(new RegExp('\\b' + k + '="([^"]*)"')); return m ? m[1] : null; };
  const colIdx = (s) => { let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  function sheetRows(xml, ss) {
    const rows = new Map();
    const re = /<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g; let m;
    while ((m = re.exec(xml))) {
      const r = attr(m[1], 'r'); if (!r || !m[2]) continue;
      const mm = r.match(/^([A-Z]+)(\d+)$/); if (!mm) continue;
      const t = attr(m[1], 't'), inner = m[2]; let v;
      if (t === 'inlineStr') v = texts(inner);
      else { const vm = inner.match(/<v>([\s\S]*?)<\/v>/); if (!vm) continue; v = ent(vm[1]); if (t === 's') v = ss[+v] ?? ''; else if (t === 'str' || t === 'e') v = String(v); else if (t === 'b') v = v === '1'; else v = Number(v); }
      const ri = +mm[2]; if (!rows.has(ri)) rows.set(ri, []); rows.get(ri)[colIdx(mm[1])] = v;
    }
    return rows;
  }
  const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  const pad = (n) => String(n).padStart(2, '0');
  function tanggal(v) {
    if (typeof v === 'number' && isFinite(v) && v > 20000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 864e5)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
    const s = String(v ?? '').trim(); let m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
    if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
    return null;
  }
  function tabel(rows, nama, kolom) {
    let hr = null, map = null;
    for (const [ri, r] of [...rows].sort((a, b) => a[0] - b[0]).slice(0, 15)) {
      const idx = {}; (r || []).forEach((v, i) => { if (typeof v === 'string') idx[norm(v)] = i; });
      if ('tanggal' in idx) { hr = ri; map = idx; break; }
    }
    if (hr == null) throw new Error('Baris judul kolom (Tanggal, …) tidak ditemukan di sheet "' + nama + '".');
    const col = {};
    for (const [k, alts] of Object.entries(kolom)) { const f = alts.find((a) => a in map); if (f == null) throw new Error('Kolom "' + alts[0] + '" tidak ditemukan di sheet "' + nama + '".'); col[k] = map[f]; }
    const out = []; let lewat = 0;
    for (const [ri, r] of rows) { if (ri <= hr || !r) continue; const raw = r[col.tanggal]; if (raw == null || raw === '') continue; const t = tanggal(raw); if (!t) { lewat++; continue; } out.push({t, r, col}); }
    return {out, lewat};
  }
  // file: File dari <input type=file>, atau {name, arrayBuffer()}
  async function baca(file) {
    const files = await unzip(await file.arrayBuffer(), (n) => n === 'xl/workbook.xml' || n === 'xl/_rels/workbook.xml.rels' || n === 'xl/sharedStrings.xml' || n.startsWith('xl/worksheets/sheet'));
    const wb = files['xl/workbook.xml'], rels = files['xl/_rels/workbook.xml.rels'];
    if (!wb || !rels) throw new Error('File bukan workbook Excel (.xlsx).');
    const ss = []; (files['xl/sharedStrings.xml'] || '').replace(/<si>([\s\S]*?)<\/si>/g, (m, x) => { ss.push(texts(x.replace(/<rPh[\s\S]*?<\/rPh>/g, ''))); });
    const target = {}; rels.replace(/<Relationship\s([^>]*?)\/?>/g, (m, a) => { target[attr(a, 'Id')] = attr(a, 'Target'); });
    const sheets = {}; wb.replace(/<sheet\s([^>]*?)\/?>/g, (m, a) => { let tg = target[attr(a, 'r:id')] || ''; tg = tg.replace(/^\/?xl\//, '').replace(/^\//, ''); sheets[norm(ent(attr(a, 'name') || ''))] = files['xl/' + tg]; });
    const ambil = (nama) => { const x = sheets[norm(nama)]; if (!x) throw new Error('Sheet "' + nama + '" tidak ada di file.'); return sheetRows(x, ss); };
    const ts = tabel(ambil('Input Timesheet'), 'Input Timesheet', {tanggal: ['tanggal'], fungsi: ['fungsi'], jenis: ['jenis alat', 'jenis armada'], qty: ['jam ditagih']});
    const sj = tabel(ambil('Input Surat Jalan'), 'Input Surat Jalan', {tanggal: ['tanggal'], fungsi: ['fungsi'], jenis: ['jenis armada', 'jenis alat'], range: ['range jarak (km)', 'range jarak'], qty: ['jumlah trip']});
    const s = (v) => String(v ?? '').trim();
    const rows = [
      ...ts.out.map(({t, r, col}) => [t, 'Timesheet', s(r[col.fungsi]), s(r[col.jenis]), 'Per Jam', Number(r[col.qty]) || 0]),
      ...sj.out.map(({t, r, col}) => [t, 'Surat Jalan', s(r[col.fungsi]), s(r[col.jenis]), s(r[col.range]), Number(r[col.qty]) || 0]),
    ].sort((a, b) => a[0].localeCompare(b[0]));
    return {nama: file.name, rows, ts: ts.out.length, sj: sj.out.length, lewat: ts.lewat + sj.lewat};
  }
  return {baca};
});
