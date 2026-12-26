/*! © 2026 Irza Rizkya Arfrida — Warehouse Web (PT Pertamina EP). Dirancang & dikembangkan oleh Irza Rizkya Arfrida. Kode IRA-WH-2026-7F3K */
/*
 * Jadwal Angkutan Berat (lifting operation) & Armada Pengiriman — papan Gantt harian.
 * Digabung dari aplikasi jadwal-angber. Data terenkripsi di data/jadwal.js:
 *   { lifting: [pekerjaan], pengiriman: [pekerjaan], units: {lifting: [...], pengiriman: [...]}, meta: {by, at} }
 */
(function (root) {
  'use strict';
  var TEMPLATE = "<div class=\"jd\" id=\"jdRoot\">\n<header class=\"band top\">\n <div class=\"wrap\">\n  <nav class=\"tabs\" id=\"tabs\" aria-label=\"Menu\">\n   <button class=\"tab\" type=\"button\" data-m=\"lifting\">Angkutan berat (lifting operation)</button>\n   <button class=\"tab\" type=\"button\" data-m=\"pengiriman\">Armada pengiriman</button>\n  </nav>\n  <div class=\"head\">\n   <div>\n    <h1 id=\"ttl\">Jadwal lifting operation</h1>\n    <p class=\"find\" id=\"find\">Memuat jadwal\u2026</p>\n   </div>\n   <button class=\"btn pri jd-edit\" id=\"addBtn\" type=\"button\">+ Tambah pekerjaan</button>\n  </div>\n  <div class=\"files\">\n   \n   \n   \n   <span class=\"src\" id=\"src\"></span>\n  </div>\n  <div class=\"banner\" id=\"banner\"></div>\n  <div class=\"tally\" id=\"tally\"></div>\n </div>\n</header>\n\n\n<main class=\"band\">\n <div class=\"wrap\">\n  <div class=\"bar-ctl\">\n   <span class=\"rng\" id=\"rng\"></span>\n   <div class=\"seg\" role=\"group\" aria-label=\"Geser tanggal\">\n    <button class=\"btn\" id=\"prev\" type=\"button\" aria-label=\"Sebelumnya\">\u2039</button>\n    <button class=\"btn\" id=\"tdy\" type=\"button\">Hari ini</button>\n    <button class=\"btn\" id=\"next\" type=\"button\" aria-label=\"Berikutnya\">\u203a</button>\n   </div>\n   <div class=\"seg\" role=\"group\" aria-label=\"Rentang\" id=\"span\">\n    <button class=\"btn\" data-d=\"7\" type=\"button\">1 minggu</button>\n    <button class=\"btn\" data-d=\"14\" type=\"button\">2 minggu</button>\n    <button class=\"btn\" data-d=\"30\" type=\"button\">30 hari</button>\n   </div>\n  </div>\n  <div class=\"flt\">\n   <input id=\"q\" type=\"search\" placeholder=\"Cari pekerjaan\" aria-label=\"Cari\">\n   <select id=\"fUnit\" aria-label=\"Alat\"></select>\n   <select id=\"fLoc\" aria-label=\"Lokasi\"></select>\n   <select id=\"fPic\" aria-label=\"PIC\"></select>\n   <select id=\"fSt\" aria-label=\"Status\"></select>\n  </div>\n  <div class=\"legend\">\n   <span><i class=\"dot d-plan\"></i>Rencana</span>\n   <span><i class=\"dot d-prog\"></i>Berjalan</span>\n   <span><i class=\"dot d-late\"></i>Terlambat</span>\n   <span><i class=\"dot d-done\"></i>Selesai</span>\n   <span><i class=\"dot d-canc\"></i>Batal</span>\n   <span>Arsir merah: hari lewat dari rencana selesai</span>\n  </div>\n  <div class=\"gs\"><div class=\"g\" id=\"g\"></div></div>\n  <p class=\"note\" id=\"rule\"></p>\n  <p class=\"note\" id=\"sampleNote\" hidden>Data awal (ID L-001 s.d. L-007 dan K-001 s.d. K-007) adalah contoh. Hapus atau ganti setelah input data asli dimulai.</p>\n </div>\n</main>\n\n\n<section class=\"band jd-log\" style=\"padding-top:0\">\n <div class=\"wrap\">\n  <h2>Daftar pekerjaan</h2>\n  <p>Rencana, aktual dan update terakhir. Klik nama pekerjaan untuk update.</p>\n  <div class=\"scroll\"><table class=\"stack\"><thead><tr><th>Pekerjaan</th><th id=\"thU\">Alat</th><th id=\"thL\">Lokasi</th><th>PIC</th><th>Rencana</th><th>Aktual</th><th>Status</th><th>Progres</th><th>Catatan</th><th>Update terakhir</th></tr></thead><tbody id=\"tb\"></tbody></table></div>\n </div>\n</section>\n\n\n<div class=\"ov\" id=\"ovForm\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"fTitle\">\n <form class=\"pane\" id=\"form\">\n  <h3 id=\"fTitle\">Tambah pekerjaan</h3>\n  <div class=\"fg\">\n   <label class=\"w\"><span id=\"lbName\">Pekerjaan</span><input id=\"f-name\" required maxlength=\"120\"></label>\n   <label><span id=\"lbUnit\">Alat</span><select id=\"f-unit\" required></select></label>\n   <label id=\"f-unitNewL\" hidden><span id=\"lbUnitNew\">Nama alat baru</span><input id=\"f-unitNew\" maxlength=\"60\" placeholder=\"mis. Crane 70 Ton\"></label>\n   <label>PIC<input id=\"f-pic\" list=\"dlPic\" maxlength=\"60\"></label>\n   <label class=\"lf\"><span>Lokasi</span><input id=\"f-loc\" list=\"dlLoc\" maxlength=\"80\"></label>\n   <label class=\"lf\">PA (personel authority)<input id=\"f-pa\" list=\"dlPa\" maxlength=\"60\"></label>\n   <label class=\"kf\">Asal<input id=\"f-from\" list=\"dlFrom\" maxlength=\"80\"></label>\n   <label class=\"kf\">Tujuan<input id=\"f-to\" list=\"dlLoc\" maxlength=\"80\"></label>\n   <label>Rencana mulai<input id=\"f-ps\" type=\"date\" required></label>\n   <label>Rencana selesai<input id=\"f-pe\" type=\"date\" required></label>\n   <label>Estimasi selesai<input id=\"f-es\" type=\"date\"></label>\n   <label>Aktual mulai<input id=\"f-as\" type=\"date\"></label>\n   <label>Aktual selesai<input id=\"f-ae\" type=\"date\"></label>\n   <label>Status<select id=\"f-st\"></select></label>\n   <label>Progres (%)<input id=\"f-pr\" type=\"number\" min=\"0\" max=\"100\" step=\"5\" value=\"0\"></label>\n   <label class=\"w\">Catatan<textarea id=\"f-note\" rows=\"2\" maxlength=\"300\" placeholder=\"Kegiatan hari ini, alasan terlambat\u2026\"></textarea></label>\n  </div>\n  <p class=\"err\" id=\"fErr\"></p>\n  <div class=\"acts\">\n   <button class=\"btn del\" type=\"button\" id=\"fDel\">Hapus</button>\n   <button class=\"btn\" type=\"button\" id=\"fCancel\">Batal</button>\n   <button class=\"btn pri\" type=\"submit\">Simpan</button>\n  </div>\n </form>\n</div>\n<div class=\"ov\" id=\"ovInfo\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"iTitle\">\n <div class=\"pane\">\n  <h3 id=\"iTitle\"></h3>\n  <p class=\"warnbox\" id=\"iWarn\" hidden></p>\n  <dl class=\"dl\" id=\"iDl\"></dl>\n  <div class=\"acts\">\n   <button class=\"btn\" type=\"button\" id=\"iClose\">Tutup</button>\n   <button class=\"btn pri jd-edit\" type=\"button\" id=\"iEdit\">Update hari ini</button>\n  </div>\n </div>\n</div>\n<datalist id=\"dlLoc\"></datalist><datalist id=\"dlFrom\"></datalist><datalist id=\"dlPic\"></datalist><datalist id=\"dlPa\"></datalist>\n</div>";
  root.JadwalModule = function (ctx) {
    var ROOT = null, API = null, busyLoad = false;
    async function render(view) {
      if (ROOT && ROOT._key === ctx.key()) { view.innerHTML = ''; view.appendChild(ROOT); API.show(); return; }
      view.innerHTML = '<div class="card empty"><div class="ico">⏳</div><h3>Memuat jadwal angkutan berat…</h3></div>';
      if (busyLoad) return;
      busyLoad = true;
      try {
        var d = (await ctx.pass().readJSON('data/jadwal.js')) || {};
        if (ctx.route() !== 'angber-jadwal') return;
        var tmp = document.createElement('div'); tmp.innerHTML = TEMPLATE; ROOT = tmp.firstElementChild; ROOT._key = ctx.key();
        view.innerHTML = ''; view.appendChild(ROOT);
        API = init(d, ROOT);
      } catch (e) { ROOT = null; view.innerHTML = '<div class="card empty"><h3>Gagal memuat jadwal</h3><p>' + ctx.esc(e.message) + '</p></div>'; }
      finally { busyLoad = false; }
    }
    function init(DATA, ROOT) {

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY=864e5,pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const t0=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const dd=(a,b)=>Math.round((a-b)/DAY);
const MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],WD=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const MONL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const fmt=s=>{const d=pd(s);return d?`${d.getDate()} ${MON[d.getMonth()]}`:'–'};
const ST={planned:['Rencana','plan'],progress:['Berjalan','prog'],delayed:['Terlambat','late'],done:['Selesai','done'],canceled:['Batal','canc']};
const STK=Object.fromEntries(Object.entries(ST).map(([k,v])=>[v[0].toLowerCase(),k]));

/* the two menus; CSV columns match the Excel input sheets */
const M={
  lifting:{file:'data/lifting.csv',pre:'L-',title:'Jadwal lifting operation',unitL:'Alat',add:'+ Tambah pekerjaan lifting',
    units:['Crane 25 Ton','Crane 50 Ton','TMC 12 Ton'],loc:a=>a.location||'',
    cols:[['id','ID'],['name','Pekerjaan'],['unit','Alat'],['location','Lokasi'],['pa','PA'],['pic','PIC'],['planStart','Rencana Mulai'],['planEnd','Rencana Selesai'],['estEnd','Estimasi Selesai'],['actStart','Aktual Mulai'],['actEnd','Aktual Selesai'],['status','Status'],['progress','Progres (%)'],['note','Catatan'],['updated','Update Terakhir']],
    rule:'Setiap kotak berisi pekerjaan, alat, lokasi, PIC dan estimasi selesai. Geser ke samping untuk melihat tanggal lain.'},
  pengiriman:{file:'data/pengiriman.csv',pre:'K-',title:'Jadwal armada pengiriman',unitL:'Armada',add:'+ Tambah pengiriman',
    units:['Trailer Highbed 1','Trailer Highbed 2','Trailer Lowbed 1','Trailer Lowbed 2','Colt Diesel 1'],loc:a=>a.to||'',
    cols:[['id','ID'],['name','Pekerjaan'],['unit','Armada'],['from','Asal'],['to','Tujuan'],['pic','PIC'],['planStart','Rencana Mulai'],['planEnd','Rencana Selesai'],['estEnd','Estimasi Selesai'],['actStart','Aktual Mulai'],['actEnd','Aktual Selesai'],['status','Status'],['progress','Progres (%)'],['note','Catatan'],['updated','Update Terakhir']],
    rule:'Satu baris per armada. Armada tanpa jadwal di rentang ini tampil kosong, artinya tersedia.'}
};
let cur='lifting';
const data={lifting:(DATA.lifting||[]).slice(),pengiriman:(DATA.pengiriman||[]).slice()};let META=DATA.meta||{};
if(DATA.units){if(Array.isArray(DATA.units.lifting)&&DATA.units.lifting.length)M.lifting.units=DATA.units.lifting;if(Array.isArray(DATA.units.pengiriman)&&DATA.units.pengiriman.length)M.pengiriman.units=DATA.units.pengiriman}
let editing=null,info=null,delArm=false;
const mon=d=>add(d,-((d.getDay()+6)%7));
const view={start:mon(t0()),n:14};
const items=()=>data[cur];

/* ---- CSV ---- */
function parseCSV(text){
  text=text.replace(/^﻿/,'');
  const first=text.split(/\r?\n/,1)[0]||'',del=(first.split(';').length>first.split(',').length)?';':',';
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;
    else if(c===del){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}
    else f+=c}
  if(f!==''||row.length){row.push(f);rows.push(row)}
  return rows.filter(r=>r.some(x=>x.trim()!==''));
}
const normDate=v=>{v=String(v||'').trim();if(!v)return'';let m;
  if(m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return`${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  if(m=v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/))return`${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  return''};
function fromCSV(m,text){
  const rows=parseCSV(text);if(!rows.length)return[];
  const head=rows[0].map(h=>h.trim().toLowerCase()),idx={};
  for(const[k,h]of M[m].cols)idx[k]=head.indexOf(h.toLowerCase());
  if(idx.name<0||idx.planStart<0)throw new Error('Kolom "Pekerjaan" dan "Rencana Mulai" tidak ditemukan. Pastikan baris pertama CSV adalah judul kolom seperti di Excel.');
  return rows.slice(1).map((r,i)=>{const a={};for(const[k]of M[m].cols)a[k]=idx[k]>=0?(r[idx[k]]??'').trim():'';
    for(const k of['planStart','planEnd','estEnd','actStart','actEnd','updated'])a[k]=normDate(a[k]);
    a.status=STK[a.status.toLowerCase()]||'planned';a.progress=Math.max(0,Math.min(100,Math.round(parseFloat(String(a.progress).replace(',','.'))||0)));
    if(!a.id)a.id=M[m].pre+pad(i+1).padStart(3,'0');return a}).filter(a=>a.name);
}
function toCSV(m){
  const q=v=>{v=String(v??'');return/[",\n\r;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const lines=[M[m].cols.map(c=>q(c[1])).join(',')];
  for(const a of data[m])lines.push(M[m].cols.map(([k])=>q(k==='status'?ST[a.status][0]:a[k])).join(','));
  return'﻿'+lines.join('\r\n')+'\r\n';
}
/* simpan terenkripsi untuk semua pengguna: baca versi terbaru → ubah → commit */
const persist=(fn,msg)=>ctx.persist(cur0=>{const c=cur0||{};c.lifting=c.lifting||[];c.pengiriman=c.pengiriman||[];fn(c);c.meta={by:ctx.user(),at:new Date().toISOString()};return c},msg)
  .then(r=>{data.lifting=(r&&r.lifting)||[];data.pengiriman=(r&&r.pengiriman)||[];META=(r&&r.meta)||{};if(r&&r.units){if(r.units.lifting&&r.units.lifting.length)M.lifting.units=r.units.lifting;if(r.units.pengiriman&&r.units.pengiriman.length)M.pengiriman.units=r.units.pengiriman}return r});
const busy=on=>ctx.loading(on?'Menyimpan jadwal…':false);
/* status shown: open work past its dates counts as delayed */
const eff=a=>{
  const td=t0(),pe=pd(a.planEnd),ps=pd(a.planStart);
  if(a.status==='progress'&&pe&&pe<td)return['delayed','Lewat rencana selesai'];
  if(a.status==='planned'&&ps&&ps<td&&!a.actStart)return['delayed','Belum mulai sesuai rencana'];
  return[a.status in ST?a.status:'planned',''];
};
const span=a=>{
  const td=t0(),[st]=eff(a);
  const s=pd(a.actStart)||pd(a.planStart),pe=pd(a.planEnd)||s,ae=pd(a.actEnd);
  let e=pe;
  if(st==='done'||st==='canceled')e=ae||pe;
  else if(st==='delayed'){const es=pd(a.estEnd);e=ae&&ae>pe?ae:new Date(Math.max(pe,td,es||0))}
  return{s,e,pe};
};

const filt=()=>{
  const q=$('#q').value.trim().toLowerCase(),u=$('#fUnit').value,l=$('#fLoc').value,p=$('#fPic').value,s=$('#fSt').value;
  return items().filter(a=>(!q||`${a.name} ${a.unit} ${a.from||''} ${a.to||''} ${a.location||''}`.toLowerCase().includes(q))&&(!u||a.unit===u)&&(!l||M[cur].loc(a)===l)&&(!p||a.pic===p)&&(!s||eff(a)[0]===s));
};
const opts=(el,label,vals)=>{const v=el.value;el.innerHTML=`<option value="">${label}</option>`+vals.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');el.value=vals.includes(v)?v:''};
const uniq=(f,list=items())=>[...new Set(list.map(f).filter(Boolean))].sort();
const unitsAll=()=>[...new Set([...M[cur].units,...uniq(a=>a.unit)])];

function render(){
  const c=M[cur];
  for(const b of $$('#tabs .tab'))b.classList.toggle('on',b.dataset.m===cur);
  $('#ttl').textContent=c.title;$('#addBtn').textContent=c.add;$('#rule').textContent=c.rule;
  $('#thU').textContent=c.unitL;$('#thL').textContent=cur==='lifting'?'Lokasi':'Rute';
  opts($('#fUnit'),cur==='lifting'?'Semua alat':'Semua armada',unitsAll());
  opts($('#fLoc'),cur==='lifting'?'Semua lokasi':'Semua tujuan',uniq(c.loc));
  opts($('#fPic'),'Semua PIC',uniq(a=>a.pic));
  const sv=$('#fSt').value;$('#fSt').innerHTML='<option value="">Semua status</option>'+Object.entries(ST).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');$('#fSt').value=sv;
  const all=[...data.lifting,...data.pengiriman];
  $('#dlLoc').innerHTML=uniq(a=>a.location||a.to,all).map(v=>`<option value="${esc(v)}">`).join('');
  $('#dlFrom').innerHTML=uniq(a=>a.from,all).map(v=>`<option value="${esc(v)}">`).join('');
  $('#dlPic').innerHTML=uniq(a=>a.pic,all).map(v=>`<option value="${esc(v)}">`).join('');
  $('#dlPa').innerHTML=uniq(a=>a.pa,all).map(v=>`<option value="${esc(v)}">`).join('');
  tally();board();table();
  $('#sampleNote').hidden=!items().some(a=>/^[LK]-00[1-7]$/.test(a.id)&&/Hendra|Agus P\./.test(a.pa+a.pic));
  $('#src').textContent=META.at?`Tersimpan terenkripsi untuk semua pengguna · update terakhir ${new Date(META.at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}${META.by?' oleh '+META.by:''}`:'Tersimpan terenkripsi untuk semua pengguna';
  ROOT.classList.toggle('jd-ro',!ctx.canEdit());
  const ban=$('#banner');
  if(loadErr[cur]){ban.textContent=loadErr[cur];ban.style.display='block'}else ban.style.display='none';
}
const loadErr={lifting:'',pengiriman:''};

function tally(){
  const c={planned:0,progress:0,delayed:0,done:0,canceled:0},td=ymd(t0()),L=items();
  let stale=0;
  for(const a of L){const[s]=eff(a);c[s]++;if((s==='progress'||s==='delayed')&&a.updated!==td)stale++}
  const busy=new Set(L.filter(a=>{const[s]=eff(a);const{s:st,e}=span(a);return(s==='progress'||s==='delayed')&&st&&st<=t0()&&e>=t0()}).map(a=>a.unit)).size;
  let h=[['delayed','late'],['progress','prog'],['planned','plan'],['done','done'],['canceled','canc']].map(([k,x])=>`<div class="tile"><b class="num">${c[k]}</b><span><i class="dot d-${x}"></i>${ST[k][0]}</span></div>`).join('');
  h+=`<div class="tile"><b class="num">${busy}/${M[cur].units.length}</b><span>${cur==='lifting'?'Alat dipakai hari ini':'Armada jalan hari ini'}</span></div><div class="tile"><b class="num">${stale}</b><span>Belum update hari ini</span></div>`;
  $('#tally').innerHTML=h;
  const f=$('#find'),bits=[];
  if(!L.length){f.textContent='Belum ada jadwal. Tambahkan pekerjaan pertama untuk mengisi papan.';return}
  if(c.delayed)bits.push(`<b>${c.delayed} pekerjaan terlambat</b>`);
  bits.push(`${c.progress} berjalan sesuai jadwal`);
  if(stale)bits.push(`${stale} belum diupdate hari ini`);
  f.innerHTML=bits.join(', ')+'.';
}

const BH=96,BG=8;
function bar(a,x,S,n,top){
  const[st,why]=eff(a),late=st==='delayed'&&x.e>x.pe,end=late?x.pe:x.e;
  const i0=Math.max(0,dd(x.s,S)),i1=Math.min(n,dd(end,S)+1);let h='';
  const where=cur==='lifting'?(a.location||'–'):`${a.from||'?'} → ${a.to||'?'}`;
  const est=a.status==='done'?`Selesai ${fmt(a.actEnd||a.planEnd)}`:a.status==='canceled'?'Batal':`Est. selesai ${fmt(a.estEnd||a.planEnd)}`;
  if(i1>i0){
    const tip=`${a.name} · ${a.unit} · ${ST[st][0]}${why?' ('+why+')':''} · ${where} · PIC ${a.pic||'–'} · ${est}`;
    h+=`<button type="button" class="bar st-${ST[st][1]}" data-id="${esc(a.id)}" title="${esc(tip)}" style="left:${i0/n*100}%;width:calc(${(i1-i0)/n*100}% - 3px);top:${top}px;height:${BH}px">${st==='progress'?`<i class="f" style="width:${a.progress}%"></i>`:''}<span class="t">${esc(a.name)}</span>${cur==='lifting'?`<span class="u">${esc(a.unit)}</span>`:''}<span class="s">${esc(where)}</span><span class="s">PIC ${esc(a.pic||'–')}</span><span class="s">${esc(est)}${st==='progress'?' · '+a.progress+'%':''}</span></button>`;
  }
  if(late){const a0=Math.max(0,dd(x.pe,S)+1),a1=Math.min(n,dd(x.e,S)+1);if(a1>a0)h+=`<i class="tail" style="left:${a0/n*100}%;width:calc(${(a1-a0)/n*100}% - 3px);top:${top}px;height:${BH}px"></i>`}
  return h;
}
const pack=acts=>{const lanes=[];for(const x of acts){let l=lanes.findIndex(e=>e<x.s);if(l<0){l=lanes.length;lanes.push(0)}lanes[l]=x.e;x.l=l}return Math.max(1,lanes.length)};

function board(){
  const n=view.n,S=view.start,E=add(S,n-1),td=t0();
  $('#rng').textContent=`${S.getDate()} ${MON[S.getMonth()]} – ${E.getDate()} ${MON[E.getMonth()]} ${E.getFullYear()}`;
  for(const b of $$('#span .btn'))b.classList.toggle('on',+b.dataset.d===n);
  const g=$('#g');g.style.setProperty('--n',n);g.className='g '+(cur==='lifting'?'nl':'kr');
  let days='',we='';const mos=[];
  for(let i=0;i<n;i++){const d=add(S,i),w=d.getDay()===0||d.getDay()===6,t=+d===+td;
    days+=`<div class="day${w?' wk':''}${t?' td':''}">${WD[d.getDay()]}<b>${d.getDate()}</b></div>`;
    if(i===0||d.getDate()===1)mos.push([d,0]);mos[mos.length-1][1]++;
    if(w)we+=`<i class="we" style="left:${i/n*100}%;width:${100/n}%"></i>`}
  const list=filt().map(a=>({a,...span(a)})).filter(x=>x.s&&x.e&&x.e>=S&&x.s<=E).sort((x,y)=>x.s-y.s);
  let rows='';
  if(cur==='lifting'){
    if(list.length){const L=pack(list);rows=`<div class="row"><div class="trk" style="height:${L*(BH+BG)+BG}px">${we}${list.map(x=>bar(x.a,x,S,n,BG+x.l*(BH+BG))).join('')}</div></div>`}
  }else{
    const f=$('#fUnit').value,units=unitsAll().filter(u=>!f||u===f),q=$('#q').value.trim()||$('#fLoc').value||$('#fPic').value||$('#fSt').value;
    for(const u of units){
      const acts=list.filter(x=>x.a.unit===u);if(q&&!acts.length)continue;
      const L=pack(acts),busy=acts.some(x=>x.s<=td&&x.e>=td&&['progress','delayed'].includes(eff(x.a)[0]));
      rows+=`<div class="row"><div class="lab"><b>${esc(u)}</b><small>${acts.length?(busy?'Sedang jalan':'Terjadwal'):'Tersedia'}</small></div><div class="trk" style="height:${L*(BH+BG)+BG}px">${we}${acts.map(x=>bar(x.a,x,S,n,BG+x.l*(BH+BG))).join('')}</div></div>`}
  }
  const now=new Date(),fr=(dd(td,S)+(now-td)/DAY)/n;
  g.innerHTML=`<div class="hr">${cur==='lifting'?'':'<div class="lab">Armada</div>'}<div><div class="mo">${mos.map(([d,k])=>`<div style="grid-column:span ${k}">${MONL[d.getMonth()]} ${d.getFullYear()}</div>`).join('')}</div><div class="days">${days}</div></div></div>`+(rows||`<div class="empty">${items().length?'Tidak ada jadwal di tanggal atau filter ini.':'Belum ada jadwal. Gunakan tombol tambah untuk mengisi papan.'}</div>`)+(fr>=0&&fr<=1&&rows?`<i class="now" style="--f:${fr}"></i>`:'');
}

function table(){
  const td=ymd(t0());
  const rows=filt().sort((a,b)=>(a.planStart||'').localeCompare(b.planStart||''));
  $('#tb').innerHTML=rows.map(a=>{const[st,why]=eff(a),open=st==='progress'||st==='delayed';
    const where=cur==='lifting'?(a.location||'–'):`${a.from||'?'} → ${a.to||'?'}`;
    return`<tr><td data-l="Pekerjaan"><button class="lnk" type="button" data-id="${esc(a.id)}">${esc(a.name)}</button></td><td data-l="${M[cur].unitL}" class="nw">${esc(a.unit)}</td><td data-l="${cur==='lifting'?'Lokasi':'Rute'}">${esc(where)}</td><td data-l="PIC">${esc(a.pic||'–')}</td><td data-l="Rencana" class="nw">${fmt(a.planStart)} – ${fmt(a.planEnd)}${a.estEnd&&a.estEnd!==a.planEnd&&!['done','canceled'].includes(a.status)?`<small class="stale">Est. selesai ${fmt(a.estEnd)}</small>`:''}</td><td data-l="Aktual" class="nw">${a.actStart?fmt(a.actStart)+' – '+(a.actEnd?fmt(a.actEnd):'…'):'–'}</td><td data-l="Status"><span class="pill"><i class="dot d-${ST[st][1]}"></i>${ST[st][0]}</span>${why?`<small class="stale">${esc(why)}</small>`:''}</td><td data-l="Progres" class="nw">${a.progress}%</td><td data-l="Catatan">${esc(a.note||'–')}</td><td data-l="Update terakhir" class="nw">${fmt(a.updated)}${open&&a.updated!==td?'<small class="stale">Perlu update hari ini</small>':''}</td></tr>`}).join('')||`<tr><td colspan="10" class="empty">Tidak ada data.</td></tr>`;
}

/* detail + form */
const byId=id=>items().find(a=>a.id===id);
function openInfo(id){
  const a=byId(id);if(!a)return;info=id;const[st,why]=eff(a);
  $('#iTitle').textContent=a.name;$('#iWarn').hidden=true;
  const rows=[['ID',a.id],[M[cur].unitL,a.unit]];
  if(cur==='lifting')rows.push(['Lokasi',a.location||'–'],['PA',a.pa||'–']);else rows.push(['Rute',`${a.from||'?'} → ${a.to||'?'}`]);
  rows.push(['PIC',a.pic||'–'],['Rencana',`${fmt(a.planStart)} – ${fmt(a.planEnd)}`],['Estimasi selesai',fmt(a.estEnd||a.planEnd)],['Aktual',a.actStart?`${fmt(a.actStart)} – ${a.actEnd?fmt(a.actEnd):'berjalan'}`:'Belum mulai'],['Status',ST[st][0]+(why?` (${why})`:'')],['Progres',a.progress+'%'],['Catatan',a.note||'–'],['Update terakhir',fmt(a.updated)]);
  $('#iDl').innerHTML=rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
  $('#ovInfo').classList.add('open');$('#iClose').focus();
}
const close=id=>$(id).classList.remove('open');
function openForm(id){
  const a=id?byId(id):null,c=M[cur];editing=a?a.id:null;delArm=false;
  $('#fTitle').textContent=a?`Update: ${a.name}`:(cur==='lifting'?'Tambah pekerjaan lifting':'Tambah pengiriman');
  $('#lbName').textContent=cur==='lifting'?'Pekerjaan lifting':'Muatan / pekerjaan';$('#lbUnit').textContent=c.unitL;
  for(const e of $$('.lf'))e.hidden=cur!=='lifting';for(const e of $$('.kf'))e.hidden=cur==='lifting';
  $('#f-unit').innerHTML='<option value="">Pilih…</option>'+unitsAll().map(u=>`<option value="${esc(u)}">${esc(u)}</option>`).join('')+`<option value="__new">+ Tambah ${cur==='lifting'?'alat lifting':'armada'} baru…</option>`;
  $('#f-unitNew').value='';$('#f-unitNewL').hidden=true;$('#lbUnitNew').textContent=cur==='lifting'?'Nama alat lifting baru':'Nama armada baru';
  $('#f-unitNew').placeholder=cur==='lifting'?'mis. Crane 70 Ton':'mis. Trailer Lowbed 3';
  $('#f-st').innerHTML=Object.entries(ST).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
  const v=(k,x)=>{$('#f-'+k).value=x??''};
  v('name',a?.name);v('unit',a?.unit);v('pic',a?.pic);v('loc',a?.location);v('pa',a?.pa);v('from',a?.from);v('to',a?.to);
  v('ps',a?.planStart||ymd(t0()));v('pe',a?.planEnd||ymd(t0()));v('es',a?.estEnd);v('as',a?.actStart);v('ae',a?.actEnd);
  v('st',a?.status||'planned');v('pr',a?.progress??0);v('note',a?.note);
  $('#fDel').hidden=!a;$('#fDel').textContent='Hapus';$('#fErr').textContent='';
  close('#ovInfo');$('#ovForm').classList.add('open');$('#f-name').focus();
}
async function save(ev){
  ev.preventDefault();
  if(!ctx.canEdit())return;
  const g=k=>$('#f-'+k).value.trim();
  const o={name:g('name'),unit:g('unit'),pic:g('pic'),planStart:g('ps'),planEnd:g('pe'),estEnd:g('es'),actStart:g('as'),actEnd:g('ae'),status:g('st'),progress:Math.max(0,Math.min(100,Math.round(+g('pr')||0))),note:g('note'),updated:ymd(t0())};
  if(cur==='lifting')Object.assign(o,{location:g('loc'),pa:g('pa')});else Object.assign(o,{from:g('from'),to:g('to')});
  let newUnit='';
  if(o.unit==='__new'){newUnit=$('#f-unitNew').value.trim().replace(/\s+/g,' ');
    if(!newUnit){$('#fErr').textContent=`Isi nama ${cur==='lifting'?'alat lifting':'armada'} baru.`;$('#f-unitNew').focus();return}
    const ex=unitsAll().find(u=>u.toLowerCase()===newUnit.toLowerCase());o.unit=ex||newUnit;if(ex)newUnit=''}
  if(!o.name||!o.unit||!pd(o.planStart)||!pd(o.planEnd)){$('#fErr').textContent=`Isi pekerjaan, ${M[cur].unitL.toLowerCase()} dan kedua tanggal rencana.`;return}
  if(pd(o.planEnd)<pd(o.planStart)){$('#fErr').textContent='Rencana selesai lebih awal dari rencana mulai.';return}
  if(o.actStart&&o.actEnd&&pd(o.actEnd)<pd(o.actStart)){$('#fErr').textContent='Aktual selesai lebih awal dari aktual mulai.';return}
  if(o.status==='done'){o.progress=100;if(!o.actEnd)o.actEnd=ymd(t0());if(!o.actStart)o.actStart=o.planStart}
  if(o.status==='progress'&&!o.actStart)o.actStart=ymd(t0());
  const m=cur,id=editing;
  busy(true);
  try{
    await persist(c=>{if(newUnit){c.units=c.units||{};const U=c.units[m]&&c.units[m].length?c.units[m]:M[m].units.slice();if(!U.some(u=>u.toLowerCase()===newUnit.toLowerCase()))U.push(newUnit);c.units[m]=U}
      const L=c[m];const old=id?L.find(a=>a.id===id):null;
      if(old)Object.assign(old,o);
      else{const pre=M[m].pre,max=Math.max(0,...L.map(a=>String(a.id).startsWith(pre)?parseInt(String(a.id).slice(pre.length))||0:0));L.push({id:pre+String(max+1).padStart(3,'0'),...o})}},
      (id?'Jadwal: update ':'Jadwal: tambah ')+(m==='lifting'?'lifting ':'pengiriman ')+o.name+' ('+ST[o.status][0]+')');
    close('#ovForm');render();ctx.toast(newUnit?`Jadwal tersimpan · ${m==='lifting'?'alat':'armada'} baru "${newUnit}" ditambahkan`:'Jadwal tersimpan');
  }catch(err){$('#fErr').textContent='Gagal menyimpan: '+err.message}
  finally{busy(false)}
}
function del(){
  if(!editing)return;
  if(!delArm){delArm=true;$('#fDel').textContent='Klik lagi untuk hapus';return}
  const m=cur,id=editing,a=byId(id);busy(true);
  persist(c=>{c[m]=c[m].filter(x=>x.id!==id)},'Jadwal: hapus '+(a?a.name:id))
    .then(()=>{if(a&&ctx.audit)ctx.audit('Jadwal Angkutan Berat',a.name+' · '+a.unit,a);close('#ovForm');render();ctx.toast('Jadwal dihapus')})
    .catch(err=>{$('#fErr').textContent='Gagal menghapus: '+err.message}).finally(()=>busy(false));
}

/* events */
const setMenu=m=>{if(!M[m])return;cur=m;for(const id of['#q','#fUnit','#fLoc','#fPic','#fSt'])$(id).value='';render()};
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b)setMenu(b.dataset.m)});
$('#form').addEventListener('submit',save);
$('#f-unit').addEventListener('change',e=>{const on=e.target.value==='__new';$('#f-unitNewL').hidden=!on;if(on)$('#f-unitNew').focus()});
$('#fDel').addEventListener('click',del);
$('#fCancel').addEventListener('click',()=>close('#ovForm'));
$('#iClose').addEventListener('click',()=>close('#ovInfo'));
$('#iEdit').addEventListener('click',()=>{if(ctx.canEdit())openForm(info)});
$('#addBtn').addEventListener('click',()=>{if(ctx.canEdit())openForm(null)});
for(const o of['#ovForm','#ovInfo'])$(o).addEventListener('click',e=>{if(e.target===e.currentTarget)close(o)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.contains(ROOT)){close('#ovForm');close('#ovInfo')}});
ROOT.addEventListener('click',e=>{const b=e.target.closest('.bar,.lnk');if(b&&b.dataset.id)openInfo(b.dataset.id)});
const shift=()=>view.n===30?14:7;
$('#prev').addEventListener('click',()=>{view.start=add(view.start,-shift());render()});
$('#next').addEventListener('click',()=>{view.start=add(view.start,shift());render()});
const home=()=>view.n===30?add(mon(t0()),-7):mon(t0());
$('#tdy').addEventListener('click',()=>{view.start=home();render()});
$('#span').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;view.n=+b.dataset.d;view.start=home();try{localStorage.setItem('angber-jtb-span',view.n)}catch(e){}render()});
for(const id of['#q','#fUnit','#fLoc','#fPic','#fSt'])$(id).addEventListener('input',()=>{board();table()});
const tick=setInterval(()=>{if(document.contains(ROOT))board()},60000);
try{const s=+localStorage.getItem('angber-jtb-span');if([7,14,30].includes(s)){view.n=s;view.start=home()}}catch(e){}

render();
return {show:()=>render(),reload:d=>{data.lifting=d.lifting||[];data.pengiriman=d.pengiriman||[];META=d.meta||{};render()}};

    }
    return { render: render };
  };
})(this);
