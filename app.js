/* app.js · Winning in Rural v2.1 (07/12/2026) · 2 tab: "Winning in rural tracking" và "Issues".
   Số liệu: data.promo (export Promotion Online) tính bằng wir-core.js (window.PromoCore).
   Tên scheme: data.promo.names {group: tên business}; thiếu thì PromoCore.suggestName.
   SS/SR: data.outlet_map {oid:[S,SS,SR]} (S27 từ data.outlets, S15 từ All Accounts MK1).
   Scheme WR chưa có dữ liệu: data.wr_items (S là chuỗi hoặc mảng). Budget TIP: data.wr_budget. Issue cũ: data.gap, data.overlap.
   So tuần trước: data.promo_hist (bản chụp mỗi lần upload).
   4 chỉ số outlet: Outlet tham gia (đăng ký) · Estimate (cột Estimate Cash/Gratis, giữ đơn vị) · Active (actual > 0) · Pass (đạt theo luật). */
(function(){
'use strict';
function start(){
const C=window.PromoCore;
const get=k=>{const r=window.dash.data(k);return r&&r.status==='ok'?r.data:null;};
const PROMO=get('promo')||{schemes:[],files:[],map:{}};
const META=get('meta')||{};
/* tên SS đầy đủ (data.ss_full: tên ngắn → họ tên) để lọc khớp outlet_map */
const SSF=get('ss_full')||{};const fullSS=r=>Object.assign({},r,{ss:SSF[r.ss]||r.ss});
const GAP=(get('gap')||[]).map(fullSS),OV=(get('overlap')||[]).map(fullSS);
const OMAP=get('outlet_map')||{};
/* Luật anh Thịnh chốt 08/12: scheme chỉ là Winning in Rural khi CÓ trên Promotion Online, tên chứa "Winning Rural"/"Wining Rural"
   (hoặc nằm trong file export WR). Không có trên Promotion Online thì không lên web.
   data.wr_items = code WR đã biết (từ mail / ảnh Promotion Details) nhưng chưa có trong file export → hiện dòng đỏ. Hiện tại rỗng.
   4A theo email: 3 scheme lon 137465/137466/137481 được mail a Bình 17/11 ("Sell out Bivina") ghi "Ct LME, charge LME";
   scheme ly 137540 là "Ct A4, charge TME". Cả 4 đều có "Winning Rural" trong tên trên Promotion Online nên đều là WR, giữ ở A4
   (anh Thịnh chốt 08/12: không tách nhóm LME). Bảng 4A: wir-core.js DEFAULT_A.
   08/12: wr_items có 1 hạng mục: TOFT 1 thùng BIX + 1 chiller 1.6L (mail 17/11 mục 2 "Ct A4"), chưa tạo trên Promotion Online.
   08/12 (anh Thịnh): hạng mục thuộc Winning Rural nhưng không có target / không chạy Promotion Online (brewery tour, signage, TPO,
   taskforce, retailer engagement, banquet, mini banquet, tài trợ bia trưởng nhóm, tặng bia chính quyền) cũng đưa vào wr_items → dòng đỏ.
   Trường via = kênh chạy thay cho Promotion Online.
   08/12 (anh Thịnh): Mass Display (Buy & Display Small Outlet, 10/20 thùng HVN → 1/2 thùng BVN/tháng) là WR, A3, Display;
   wir-core.js nhận ra theo tên (isMass), không cần "Winning Rural" trong tên. Số lấy từ file export anh upload.
   Anh chốt 08/12: chiller 1.6L có chạy ở S27; Banquet 137216 "S27-banquet inhome" tính là WR (A4); Signage = A2; Tặng bia chính quyền = A4.
   14/12 (anh Thịnh): BỎ Mass Display (không theo dõi, wir-core EXCLUDE), bỏ Mini Banquet khỏi dòng đỏ, không đổi 4A scheme cũ.
   Thêm 3 nhóm scheme ngoài Promotion Online (src trong data.promo.schemes, số tính sẵn): Home Delivery túi đá (A4, app Mini-banquet),
   In-home Visibility / Display tại gia (A3, app Mini-banquet), P4G so với plan HTT (A3, S27). Nhãn riêng ở s.lab, trạng thái ở o.st. */
/* Danh mục scheme Winning Rural A1–A4 (anh Thịnh 08/12: mọi scheme WR chưa có số đều phải nằm ở "scheme chưa có dữ liệu").
   Một dòng tự ẩn khi: file export đã có scheme khớp (codes hoặc re trên tên/cơ chế), hoặc data.wr_items đã có dòng khớp re.
   File này không mã hoá: chỉ ghi tên, 4A, loại, S, thời gian; số chia, budget, outlet để trong data.enc. */
const WR_CAT=[
 {key:'brewery',a:'A1',type:'Khác',name:'Brewery Experience: tham quan nhà máy Tiền Giang',period:'03/12 – 15/12/2026',re:/brewery|tham quan/i},
 {key:'htt',a:'A2',type:'Sell-in',name:'Rural HTT (P4G / TIP outlet nông thôn)',period:'Q4/2026',re:/\bhtt\b|p4g|rebuild/i},
 {key:'signage',a:'A2',type:'Khác',name:'Signage H2 Warchest outlet Rural',period:'H2/2026',re:/signage|bảng hiệu/i},
 {key:'expand',a:'A3',type:'Sell-in',name:'Expand Bivina Distribution (gain BIX/BIB + POSM chiller)',period:'07/10 – 31/10/2026',re:/expand|distribution/i},
 {key:'bd20',a:'A3',type:'Display',name:'Buy & Display 20 thùng BIX/BIB + 2 thùng BIX/tháng',period:'07/10 – 31/12/2026',re:/display\s*20\s*(két|thùng)\s*bivina|buy\s*&?\s*display\s*20|20\s*\+\s*2/i},
 {key:'disp10',a:'A3',type:'Display',name:'Display 10 thùng HVN + 1 thùng TC25/tháng',period:'01/10 – 31/12/2026',re:/display\s*10\s*(két|thùng)?\s*(hvn|tc25)|10\s*hvn/i},
 {key:'disp20',a:'A3',type:'Display',name:'Display 20 thùng HVN + 2 thùng TC25/tháng',period:'01/10 – 31/12/2026',re:/display\s*20\s*(két|thùng)?\s*(hvn|tc25)|20\s*hvn/i},
 {key:'tip',a:'A3',type:'Sell-in',name:'Target Inc 4K / 8K',codes:['137167','137169'],period:'11/2026',re:/tip\s*[48]k|target\s*inc|chỉ tiêu doanh số/i},
 {key:'retailer',a:'A3',type:'Khác',name:'Retailer Engagement',period:'Q4/2026',re:/retailer/i},
 {key:'taskforce',a:'A3',type:'Khác',name:'Taskforce Off: chuyển outlet GB sang Bivina',period:'đến 31/12/2026',re:/task\s*force/i},
 {key:'household',a:'A3',type:'Khác',name:'Đưa bia vào hộ gia đình',period:'09 – 12/2026',re:/hộ gia đình|household/i},
 {key:'banquet',a:'A4',type:'Display',name:'Banquet: tiệc đặc biệt',codes:['137216'],re:/^(?!.*mini).*(banquet|inhome)/i},
 {key:'ly',a:'A4',type:'Sell-out',name:'TOFT 1 thùng BIX + 1 ly',codes:['137540'],period:'17/11 – 30/11/2026',re:/\bly\b/i},
 {key:'chiller',a:'A4',type:'Sell-out',name:'TOFT 1 thùng BIX + 1 chiller 1.6L',period:'01/12 – 31/12/2026',re:/chiller\s*1[.,]6|1[.,]6\s*l\b/i},
 {key:'truongnhom',a:'A4',type:'Khác',name:'Tài trợ bia trưởng nhóm cộng đồng',period:'11 – 12/2026',re:/trưởng nhóm|leader/i},
 {key:'chinhquyen',a:'A4',type:'Khác',name:'Tặng bia chính quyền địa phương',re:/chính quyền/i},
 {key:'lmebip',a:'A4',type:'Sell-out',name:'LME: mua 1 két BIP tặng 2 lon',codes:['137465'],period:'16/11 – 31/12/2026',re:/két\s*bi[pP]|bxb.*2\s*lon/i},
 {key:'lmebix',a:'A4',type:'Sell-out',name:'LME: mua 1 thùng BIX tặng 2 lon',codes:['137481'],period:'16/11 – 31/12/2026',re:/thùng\s*bix.*2\s*lon/i},
 {key:'lmeon',a:'A4',type:'Sell-out',name:'LME on-trade: uống chai Bivina Export tặng 1 lon',codes:['137466'],period:'16/11 – 31/12/2026',re:/uống.*chai.*(bivina|bxb)/i}
].map(x=>Object.assign({S:'S27',note:'Chưa có file export Promotion Online cho scheme này. Upload file export thì dòng này tự chuyển thành scheme có số.'},x));
const DATA_ITEMS=get('wr_items')||[];
const ITEMS=DATA_ITEMS.concat(WR_CAT.filter(c=>!DATA_ITEMS.some(x=>c.re.test(x.name||'')||(c.codes&&x.codes&&x.codes.some(k=>c.codes.includes(k)))))),BUDG=get('wr_budget')||[],HIST=get('promo_hist')||[];
const ASOF=PROMO.asOf||'';
const TYPES=C.TYPES,AS=['A1','A2','A3','A4'];
const A_NAME={A1:'Awareness',A2:'Accessibility',A3:'Availability',A4:'Affordability'};

/* ---------- tiện ích ---------- */
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const vn=n=>n==null||isNaN(n)?'–':Math.round(n).toLocaleString('de-DE');
const d1=x=>(Math.round(x*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const d2=x=>(Math.round(x*100)/100).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=v=>v==null?'–':Math.abs(v)>=1e9?d2(v/1e9)+' tỷ đ':Math.abs(v)>=1e6?d1(v/1e6)+' tr đ':v>0?vn(v/1e3)+' nghìn đ':'0 đ';
const qty=(v,u)=>u==='đ'?money(v):vn(v)+' '+u;
const pct=x=>x==null||isNaN(x)||!isFinite(x)?'–':Math.round(x*100)+'%';
const ddmm=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7):'–';
const dmy=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'–';
const $=id=>document.getElementById(id);
async function save(name,data){try{const d=await window.claude.use('downloads');await d.save({filename:name,data});}catch(e){console.error(e);}}
let XLP=null;function loadXLSX(){if(window.XLSX)return Promise.resolve(window.XLSX);if(XLP)return XLP;XLP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='xlsx.full.min.js';s.onload=()=>res(window.XLSX);s.onerror=()=>{XLP=null;rej(new Error('Không tải được bộ Excel'));};document.body.appendChild(s);});return XLP;}
window.WIRloadXLSX=loadXLSX;
async function exportX(name,cols,rows){const X=await loadXLSX();const aoa=[cols.map(c=>c.l)].concat(rows.map(r=>cols.map(c=>{const v=c.x?c.x(r):r[c.k];return v==null?'':v;})));
 const ws=X.utils.aoa_to_sheet(aoa);const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,'Data');const out=X.write(wb,{bookType:'xlsx',type:'array'});
 await save(name.replace(/[\\/:*?"<>|]/g,'-')+'.xlsx',new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));}

/* ---------- tính sẵn ---------- */
const L=C.computeAll(PROMO);
L.forEach(s=>{const a=C.aOf(s,PROMO.amap);s.A=a.a;s.aGuess=a.guess;s.name=C.nameOf(s,PROMO.names);});
const SCH=new Map(L.map(s=>[s.code,s]));
const who=oid=>{const m=OMAP[oid];return m&&m[1]?{ss:m[1],sr:m[2]||''}:{ss:'',sr:''};};
const ROWS=[];L.forEach(s=>s.outlets.forEach(o=>{const w=o.ss?{ss:o.ss,sr:o.sr||""}:who(o.oid);
 ROWS.push({s,o,oid:o.oid,S:s.S,A:s.A,type:s.type,ss:w.ss,sr:w.sr,met:s.type==='Display'&&!s.src?!!o.onTrack:s.type==='Display'?!!o.okAll:!!o.met,track:s.type==='Display'?!!o.onTrack:!!o.met,sold:(o.aQ||0)>0,pay:s.type==='Display'&&!s.src?(o.onTrack?(o.pay||o.eG||0):0):(o.pay||0),est:o.eG||0,g:C.gapOf(o,s)});}));
const ISSC=C.issues(L);
/* bản chụp tuần trước: gần nhất có ngày < ngày hiện tại */
const PREV=HIST.filter(h=>h.asOf&&h.asOf<ASOF).sort((a,b)=>a.asOf<b.asOf?1:-1)[0]||null;
const PROWS=[];if(PREV)Object.entries(PREV.sch).forEach(([code,x])=>{const cur=SCH.get(code);const A=cur?cur.A:C.aOf({code,type:x.type},PROMO.amap).a;
 Object.entries(x.o).forEach(([oid,v])=>{const w=who(oid);PROWS.push({code,S:x.S,A,type:x.type,unit:x.unit,oid,ss:w.ss,sr:w.sr,met:!!v[0],aQ:v[1],pay:v[3]});});});

/* ---------- trạng thái (ngưỡng anh duyệt) · chỉ hiện ở chip khung phải và Issues ---------- */
const ST={
 ok:{n:'Đúng tiến độ',i:'<circle cx="7" cy="7" r="6" fill="#0B8137"/><path d="M4.3 7.2l1.8 1.8 3.6-3.8" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'},
 slow:{n:'Chậm',i:'<path d="M7 1.2 13 12.4H1z" fill="#F2A600"/><path d="M7 5.2v3.4" stroke="#14201A" stroke-width="1.5" stroke-linecap="round"/><circle cx="7" cy="10.4" r=".85" fill="#14201A"/>'},
 risk:{n:'Nguy cơ',i:'<circle cx="7" cy="7" r="6" fill="#E40613"/><path d="M7 3.8v3.8" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><circle cx="7" cy="9.9" r=".9" fill="#fff"/>'},
 done:{n:'Đã kết thúc',i:'<rect x="1.2" y="1.2" width="11.6" height="11.6" rx="3" fill="#AEB8B2"/><path d="M4.3 7.2l1.8 1.8 3.6-3.8" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'},
 grey:{n:'Chưa bắt đầu',i:'<circle cx="7" cy="7" r="5.2" fill="none" stroke="#AEB8B2" stroke-width="1.8"/>'},
 run:{n:'Đang chạy, chưa có ngày kết thúc',i:'<circle cx="7" cy="7" r="6" fill="#0A84CF"/><path d="M5.6 4.4v5.2L9.8 7z" fill="#fff"/>'}};
const ico=k=>`<svg width="14" height="14" viewBox="0 0 14 14" role="img" aria-label="${ST[k].n}" style="flex:none">${ST[k].i}</svg>`;
/* % tiến độ: display dùng "đúng tiến độ" (đủ két + đủ ảnh các tháng đã qua), còn lại dùng % Pass */
function status(s,g){if(s.ended)return 'done';if(s.src&&!s.t1)return s.t0&&s.asOf&&s.t0>s.asOf?'grey':'run';const T=s.tPct||0;if(!T)return 'grey';
 const P=g.n?(s.type==='Display'?g.track:g.ok)/g.n:0;if(P>=1)return 'ok';
 return tgK(s,g.n,g.sold,g.ok,g.track);} /* 14/12: cùng luật màu timegone với thanh phễu */

/* ---------- bộ lọc ---------- */
const F={S:'S27',ss:'',sr:'',A:'all',sel:null,tab:'track',view:'fun',issue:'exp'};
let P={mode:'scheme'};
const inS=r=>F.S==='all'||r.S===F.S;
const inP=r=>(!F.ss||(F.ss==='__none'?!r.ss:r.ss===F.ss))&&(!F.sr||r.sr===F.sr);
const inA=r=>F.A==='all'||r.A===F.A;
const rowsF=()=>ROWS.filter(r=>inS(r)&&inP(r)&&inA(r));
const personOn=()=>!!(F.ss||F.sr);
function aggOf(s,rows){const R=rows.filter(r=>r.s===s);const g={n:R.length,nE:0,nA:0,sold:0,ok:0,track:0,pay:0,est:0,sys:0,rows:R};
 R.forEach(r=>{if(r.est>0)g.nE++;if((r.o.sys||0)>0)g.nA++;if(r.sold)g.sold++;if(r.met)g.ok++;if(r.track)g.track++;g.pay+=r.pay;g.est+=r.est;g.sys+=r.o.sys||0;});
 if(!personOn()&&s.capped!=null)g.pay=s.pay;g.st=status(s,g);return g;}
function schemesF(rows){const set=new Set(rows.map(r=>r.s));return L.filter(s=>inS(s)&&inA(s)&&(set.has(s)||(!personOn()&&s.n===0)))
 .sort((a,b)=>AS.indexOf(a.A)-AS.indexOf(b.A)||TYPES.indexOf(a.type)-TYPES.indexOf(b.type)||(/^TONT/i.test(a.name||'')-/^TONT/i.test(b.name||''))||(a.S<b.S?-1:a.S>b.S?1:0)||(a.t0<b.t0?-1:1));}
/* S của hạng mục: chuỗi hoặc mảng (ví dụ display tại gia áp cả S15 và S27) */
const itemS=x=>[].concat(x.S||'S27');
/* 14/12: xét theo từng S và scheme phải có outlet (S27 có số không làm mất dòng đỏ của S15) */
const itemHas=(it,S)=>L.some(s=>s.S===S&&s.n>0&&((it.codes&&it.codes.includes(s.code))||(it.re?it.re.test((s.name||'')+' '+(s.kind||'')):false)));
/* S còn thiếu số của hạng mục (theo bộ lọc S đang chọn) */
const ndS=it=>(F.S==='all'?itemS(it):itemS(it).filter(S=>S===F.S)).filter(S=>!itemHas(it,S));
const hasData=it=>{const Ss=F.S==='all'?itemS(it):[F.S];return Ss.every(S=>itemHas(it,S));};
const ndList=()=>ITEMS.filter(x=>!hasData(x)&&(F.S==='all'||itemS(x).includes(F.S))&&(F.A==='all'||x.a===F.A)).sort((p,q)=>AS.indexOf(p.a)-AS.indexOf(q.a)||TYPES.indexOf(p.type)-TYPES.indexOf(q.type));

/* ---------- tooltip + click registry ---------- */
let H={},HN=0,TT={};
const act=fn=>{const k='h'+(HN++);H[k]=fn;return k;};
const tip=html=>{const k='t'+(HN++);TT[k]=html;return k;};
document.addEventListener('click',e=>{
 const dd=e.target.closest('[data-dd]');
 if(dd){const m=$(dd.dataset.dd);const o=m.classList.contains('open');document.querySelectorAll('.pp .menu').forEach(x=>x.classList.remove('open'));if(!o)m.classList.add('open');return;}
 if(!e.target.closest('.menu .grp'))document.querySelectorAll('.pp .menu').forEach(x=>x.classList.remove('open'));
 const a=e.target.closest('[data-h]');if(a&&H[a.dataset.h]){e.preventDefault();H[a.dataset.h](e);}
});
const TIP=$('tip');
document.addEventListener('pointermove',e=>{const b=e.target.closest('[data-tt]');if(!b||!TT[b.dataset.tt]){TIP.style.display='none';return;}
 TIP.innerHTML=TT[b.dataset.tt];TIP.style.display='block';const w=TIP.offsetWidth,h=TIP.offsetHeight;let x=e.clientX+14,y=e.clientY+14;
 if(x+w>window.innerWidth-8)x=e.clientX-w-14;if(y+h>window.innerHeight-8)y=e.clientY-h-14;TIP.style.left=x+'px';TIP.style.top=y+'px';});

/* ---------- header ---------- */
function header(){
 /* 14/12 anh Thịnh: không hiện tên file; ngày dữ liệu từng nguồn nằm trên 3 nút Input (upload.js). File gốc tải ở Promotion detail. */
 $('asof').innerHTML=ASOF?'':'<span class="red">Chưa có số liệu Promotion Online</span>';}
async function dlSrc(f){try{const r=await window.fetch(f.url);if(!r.ok)throw new Error();save(f.name,new Blob([await r.arrayBuffer()]));}catch(e){alert('Không tải được file gốc.');}}

/* ---------- filter bar ---------- */
function people(){const R=ROWS.filter(inS);const ss=new Map(),sr=new Map();let none=0;
 R.forEach(r=>{if(!r.ss){none++;return;}const k=r.ss;if(!ss.has(k))ss.set(k,{S:r.S,n:0});ss.get(k).n++;
  if(!F.ss||F.ss===r.ss){const q=r.ss+'|'+r.sr;if(!sr.has(q))sr.set(q,{ss:r.ss,sr:r.sr,n:0});sr.get(q).n++;}});
 return {ss,sr,none};}
function filters(){
 const opts=[['all','Tất cả'],...[...new Set(ROWS.map(r=>r.S))].sort().map(s=>[s,s])];
 $('fS').innerHTML=opts.map(([k,n])=>`<button type="button" class="${F.S===k?'on':''}" data-h="${act(()=>{F.S=k;F.ss='';F.sr='';F.sel=null;P={mode:'scheme'};render();})}">${n}</button>`).join('');
 const pp=people();
 const ssLab=F.ss?(F.ss==='__none'?'<span class="red">Chưa gắn SS/SR</span>':esc(F.ss)):'Tất cả';
 $('fSS').innerHTML=`<span class="v"><span class="k">SS/SE</span>${ssLab}</span><span class="chev">▾</span>`;$('fSS').classList.toggle('act',!!F.ss);
 const setSS=v=>act(()=>{F.ss=v;F.sr='';P={mode:'scheme'};render();});
 let h=`<div class="${!F.ss?'on':''}" data-h="${setSS('')}"><b>Tất cả</b><span>${vn(ROWS.filter(inS).length)} lượt</span></div>`;
 const bys=[...pp.ss.entries()].sort((a,b)=>a[1].S<b[1].S?-1:a[1].S>b[1].S?1:b[1].n-a[1].n);let lastS='';
 bys.forEach(([k,v])=>{if(F.S==='all'&&v.S!==lastS){h+=`<div class="grp">${v.S}</div>`;lastS=v.S;}h+=`<div class="${F.ss===k?'on':''}" data-h="${setSS(k)}">${esc(k)}<span>${vn(v.n)} lượt</span></div>`;});
 if(pp.none)h+=`<div class="${F.ss==='__none'?'on':''}" data-h="${setSS('__none')}"><span class="red">Chưa gắn SS/SR</span><span class="red">${vn(pp.none)} lượt</span></div>`;
 $('mSS').innerHTML=h;
 $('fSR').innerHTML=`<span class="v"><span class="k">SR/DSM</span>${F.sr?esc(F.sr):'Tất cả'}</span><span class="chev">▾</span>`;$('fSR').classList.toggle('act',!!F.sr);
 const setSR=(ss,v)=>act(()=>{F.sr=v;if(v&&ss)F.ss=ss;P={mode:'scheme'};render();});
 let h2=`<div class="${!F.sr?'on':''}" data-h="${setSR('','')}"><b>Tất cả</b></div>`;let lss='';
 if(F.ss==='__none')h2+='<div class="grp">Outlet chưa gắn SS/SR thì chưa có SR</div>';
 else [...pp.sr.values()].sort((a,b)=>a.ss<b.ss?-1:a.ss>b.ss?1:b.n-a.n).forEach(v=>{if(!F.ss&&v.ss!==lss){h2+=`<div class="grp">${esc(v.ss)}</div>`;lss=v.ss;}
  h2+=`<div class="${F.sr===v.sr?'on':''}" data-h="${setSR(v.ss,v.sr)}">${v.sr?esc(v.sr):'<span class="red">Chưa gắn SR</span>'}<span>${vn(v.n)} lượt</span></div>`;});
 $('mSR').innerHTML=h2;
 $('fA').innerHTML=['all',...AS].map(k=>`<button type="button" class="chip ${F.A===k?'on':''}" data-h="${act(()=>{F.A=k;P={mode:'scheme'};render();})}">${k==='all'?'Tất cả':k}</button>`).join('');}

/* ---------- danh sách outlet (khung phải) ---------- */
function rowStatus(r){const s=r.s,o=r.o;if(s.src)return o.st||'–';if(s.type==='Display')return o.okAll?'Pass':!o.met?(o.aQ>0?'Chưa đủ két':'Chưa bán'):o.phPast?'Đúng tiến độ':'Thiếu ảnh';
 if(s.type==='Sell-out')return r.met?'Pass':r.pay>0?'Pass một phần':o.aQ>0?'Bán chưa đủ 1 suất':'Chưa bán';
 return r.met?'Pass':o.aQ>0?'Chưa đủ':'Chưa bán';}
function missTxt(r){const s=r.s,o=r.o;if(s.src)return o.miss||'–';const k=Math.max(0,(o.eQ||0)-(o.aQ||0));const out=[];if(k>0)out.push('thiếu '+vn(k)+' két');
 if(s.type==='Display'){const ph=(s.span||[]).filter(m=>!(o.phM||[]).includes(m));if(ph.length)out.push('ảnh '+ph.map(m=>'T'+(+m.slice(5,7))).join(', '));}
 if(s.type==='Sell-out'&&!r.met&&!k)out.push('thiếu '+vn((o.eG||0)-(o.aG||0))+' '+s.unit);
 return out.length?out.join(' · '):'–';}
const OCOLS=[
 {k:'oid',l:'Mã outlet'},{k:'name',l:'Outlet',x:r=>r.o.name},{k:'S',l:'S'},{k:'ss',l:'SS/SE',x:r=>r.ss||'Chưa gắn'},{k:'sr',l:'SR/DSM',x:r=>r.sr||'Chưa gắn'},
 {k:'dist',l:'NPP',x:r=>r.o.dist},{k:'code',l:'Code',x:r=>r.s.code},{k:'sch',l:'Scheme',x:r=>r.s.name},{k:'type',l:'Loại',x:r=>r.s.type},{k:'A',l:'4A',x:r=>r.s.A},
 {k:'eS',l:'Estimate két (chuỗi)',x:r=>r.o.eS},{k:'eQ',l:'Estimate két',x:r=>r.s.src==='p4g'?'':r.o.eQ},{k:'aS',l:'Actual két (chuỗi)',x:r=>r.o.aS},{k:'aQ',l:'Actual két',x:r=>r.s.src==='p4g'?'':r.o.aQ},
 {k:'act',l:'Active',x:r=>r.sold?'Có':'Không'},
 {k:'eG',l:'Estimate',x:r=>r.o.eG},{k:'sys',l:'Actual',x:r=>r.o.sys},{k:'pass',l:'Pass',x:r=>r.met?'Có':'Không'},{k:'pay',l:'Giá trị Pass',x:r=>r.pay},{k:'unit',l:'Đơn vị',x:r=>r.s.unit},
 {k:'ph',l:'Tháng có ảnh X',x:r=>r.s.src?'':(r.o.phM||[]).join(', ')},{k:'miss',l:'Còn thiếu',x:r=>missTxt(r)},{k:'st',l:'Trạng thái',x:r=>rowStatus(r)},{k:'note',l:'Ghi chú',x:r=>r.o.note||''}];
/* bảng có lọc từng cột + sắp xếp + tải Excel */
function table(host,cols,rows,opt){opt=opt||{};const flt={};let sk=null,sd=1;
 const w=document.createElement('div');w.style.cssText='display:flex;flex-direction:column;gap:6px;min-height:0;flex:1';
 const top=document.createElement('div');top.className='hrow';const cnt=document.createElement('span');cnt.className='cnt';
 const b=document.createElement('button');b.type='button';b.className='btn sec sm';b.textContent='⤓ Tải Excel';
 top.append(cnt,b);const tw=document.createElement('div');tw.className='tbw';w.append(top,tw);host.appendChild(w);
 const val=(c,r)=>{const v=c.v?c.v(r):r[c.k];return v==null?'':v;};
 const cur=()=>{let R=rows.filter(r=>cols.every(c=>{const f=flt[c.k];if(!f)return true;const v=val(c,r);
   if(c.num){const m=/^\s*(>=|<=|>|<|=)?\s*(-?[\d.,]+)\s*$/.exec(f);if(!m)return true;const x=+m[2].replace(/\./g,'').replace(',','.');const y=+v;
    return m[1]==='>='?y>=x:m[1]==='<='?y<=x:m[1]==='>'?y>x:m[1]==='<'?y<x:y===x;}
   if(c.sel)return String(v)===f;return String(v).toLowerCase().includes(f.toLowerCase())||(c.sub&&String(c.sub(r)).toLowerCase().includes(f.toLowerCase()));}));
  if(sk){const c=cols.find(x=>x.k===sk);R=R.slice().sort((a,b)=>{const x=val(c,a),y=val(c,b);return (typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'vi'))*sd;});}
  return R;};
 const draw=()=>{const R=cur();cnt.textContent=vn(R.length)+' / '+vn(rows.length)+' dòng';
  const t=document.createElement('table');t.className='ot';
  let hh='<thead><tr>'+cols.map(c=>`<th class="srt ${c.num?'n':''}" data-k="${c.k}">${esc(c.l)}${sk===c.k?(sd>0?' ▲':' ▼'):''}</th>`).join('')+'</tr><tr class="fl">'+cols.map(c=>{
   if(c.sel){const vs=[...new Set(rows.map(r=>String(val(c,r))))].sort((a,b)=>a.localeCompare(b,'vi'));return `<th><select data-f="${c.k}" aria-label="Lọc ${esc(c.l)}"><option value="">Tất cả</option>${vs.map(v=>`<option ${flt[c.k]===v?'selected':''}>${esc(v)}</option>`).join('')}</select></th>`;}
   return `<th><input data-f="${c.k}" value="${esc(flt[c.k]||'')}" placeholder="${c.num?'>=, <':'Lọc…'}" aria-label="Lọc ${esc(c.l)}"></th>`;}).join('')+'</tr></thead>';
  const body=R.slice(0,600).map(r=>'<tr>'+cols.map(c=>{const v=c.h?c.h(r):esc(c.f?c.f(r):val(c,r));return `<td class="${c.num?'n tnum':''}">${v}${c.sub?`<span class="s2">${esc(c.sub(r))}</span>`:''}</td>`;}).join('')+'</tr>').join('');
  t.innerHTML=hh+'<tbody>'+body+(R.length>600?`<tr><td colspan="${cols.length}" class="mute">Đang hiện 600 dòng đầu · tải Excel để xem đủ</td></tr>`:'')+'</tbody>';
  tw.replaceChildren(t);
  t.querySelectorAll('th.srt').forEach(th=>th.onclick=()=>{const k=th.dataset.k;if(sk===k)sd=-sd;else{sk=k;sd=1;}draw();});
  t.querySelectorAll('[data-f]').forEach(i=>{const ev=i.tagName==='SELECT'?'change':'input';i.addEventListener(ev,()=>{flt[i.dataset.f]=i.value;const pos=i.selectionStart;draw();const n=tw.querySelector(`[data-f="${i.dataset.f}"]`);if(n){n.focus();try{if(pos!=null)n.setSelectionRange(pos,pos);}catch(e){}}});});};
 b.onclick=()=>exportX(opt.name||'danh-sach',opt.xcols||cols.map(c=>({l:c.l,x:r=>val(c,r)})),cur());
 draw();}
/* mở danh sách outlet × scheme ở khung phải */
function openList(title,rows,crumb){P={mode:'list',title,rows,crumb,back:P.mode==='list'?P.back:P};drawPanel();}
const listCols=multi=>[
 {k:'o',l:'Outlet',v:r=>r.o.name+' '+r.oid,f:r=>r.o.name,sub:r=>r.oid+' · '+(r.ss||'Chưa gắn SS')+(r.sr?' · '+r.sr:'')},
 ...(multi?[{k:'sch',l:'Scheme',sel:1,v:r=>r.s.name+' · '+r.s.S}]:[]),
 {k:'k',l:'Két',num:1,v:r=>r.o.aQ,h:r=>r.s.src==='p4g'?'<span class="mute">–</span>':`${vn(r.o.aQ)}<span class="mute">/${vn(r.o.eQ)}</span>`},
 {k:'pay',l:'Pass',num:1,v:r=>r.pay,h:r=>r.pay?esc(qty(r.pay,r.s.unit)):'<span class="mute">0</span>'},
 {k:'st',l:'Trạng thái',sel:1,v:r=>rowStatus(r),sub:r=>missTxt(r)}];

/* ---------- TAB 1 · hàng KPI ---------- */
/* cộng theo đơn vị; số lớn = đ nếu bộ lọc có scheme trả đ, không thì đơn vị có nhiều outlet tham gia nhất */
/* 4 thẻ = 2 khối. Mỗi thẻ: số outlet + budget. Budget: đ là số chính, đơn vị quà ở dòng nhỏ; không có đ thì lấy đơn vị có nhiều outlet nhất. */
function sumUnits(list,G,key){const m=new Map();list.forEach(s=>m.set(s.unit,(m.get(s.unit)||0)+(G.get(s)[key]||0)));return m;}
function mainUnit(list,G){const c=new Map();list.forEach(s=>c.set(s.unit,(c.get(s.unit)||0)+G.get(s).n));if(c.get('đ'))return 'đ';let b=null,bn=-1;c.forEach((n,u)=>{if(n>bn){bn=n;b=u;}});return b;}
/* số lớn: phần số to, đơn vị nhỏ */
const qtyP=(v,u)=>u==='đ'?(Math.abs(v)>=1e9?[d2(v/1e9),'tỷ đ']:Math.abs(v)>=1e6?[d1(v/1e6),'tr đ']:[vn(v),'đ']):[vn(v),u||''];
function r1(rows,list){
 /* 14/12: P4G là so plan (outlet chưa ký HĐ), không phải outlet tham gia → không cộng vào thẻ tổng; xem ở cây scheme */
 rows=rows.filter(r=>r.s.src!=='p4g');list=list.filter(s=>s.src!=='p4g');
 const n=rows.length,uo=new Set(rows.map(r=>r.oid)).size;
 const R_act=rows.filter(r=>r.sold),R_est=rows.filter(r=>r.est>0),R_av=rows.filter(r=>(r.o.sys||0)>0),R_ok=rows.filter(r=>r.met);
 const G=new Map(list.map(s=>[s,aggOf(s,rows)]));const big=mainUnit(list,G);
 const mE=sumUnits(list,G,'est'),mA=sumUnits(list,G,'sys'),mP=sumUnits(list,G,'pay');
 let pv=null,cv=null;if(PREV){const now=new Set(list.map(s=>s.code));const PR=PROWS.filter(r=>now.has(r.code)&&(F.S==='all'||r.S===F.S)&&inP(r)&&inA(r));pv={n:PR.length,sold:PR.filter(r=>r.aQ>0).length,ok:PR.filter(r=>r.met).length};
  /* so tuần trước chỉ trên scheme có trong bản chụp trước, scheme mới thêm không làm phồng mức tăng */
  const CR=rows.filter(r=>PREV.sch[r.s.code]);cv={n:CR.length,sold:CR.filter(r=>r.sold).length,ok:CR.filter(r=>r.met).length};}
 const dl=(cur,k)=>{if(!pv)return '';const d=cv[k]-pv[k];return `<span class="kdl ${d>=0?'up':'dn'}" title="so với ${dmy(PREV.asOf)}">${d>=0?'▲':'▼'} ${vn(Math.abs(d))}</span>`;};
 const open=(t,R)=>act(()=>openList(t,R));
 const pE=mE.get(big)||0,pP=mP.get(big)||0,pA=mA.get(big)||0;
 /* Tracking outlet: chỉ đếm outlet */
 const cntCard=(lab,cnt,pc,R,sub,k)=>`<div class="card kpi"><div class="klab">${lab}${k?dl(cnt,k):''}</div>
  <div class="kbig"><span class="link" data-h="${open(lab,R)}">${n?vn(cnt):'–'}</span>${pc!=null&&n?` <small>${pct(pc)}</small>`:''}</div><div class="ksub">${sub||'&nbsp;'}</div></div>`;
 /* Tiến độ thực thi: budget là số chính (đ to, đơn vị khác dòng nhỏ), số outlet ở dòng phụ */
 const perfCard=(lab,m,R,extra,outTxt,k)=>{const v=m.get(big)||0;const [a,u]=qtyP(v,big);
  const rest=[...m.entries()].filter(([x,y])=>x!==big&&y>0).map(([x,y])=>vn(y)+' '+x).join(' · ');
  return `<div class="card kpi"><div class="klab">${lab}${k?dl(R.length,k):''}</div>
  <div class="kbig"><span class="link" data-h="${open(lab,R)}">${n&&big?a:'–'}</span>${n&&big?`<small> ${esc(u)}</small>`:''}${extra&&n?` <small>${extra}</small>`:''}</div>
  <div class="kunits" title="${esc(rest)}">${rest?'+ '+esc(rest):'&nbsp;'}</div><div class="ksub">${outTxt}</div></div>`;};
 $('r1').innerHTML=`
  <div class="blk"><div class="blkh">Tracking outlet</div><div class="cards">
   ${cntCard('Outlet tham gia',n,null,rows,`${vn(uo)} outlet khác nhau · ${list.filter(s=>G.get(s).n).length} scheme`,'n')}
   ${cntCard('Active',R_act.length,n?R_act.length/n:0,R_act,'','sold')}
  </div></div>
  <div class="blk"><div class="blkh">Tiến độ thực thi</div><div class="cards">
   ${perfCard('Estimate',mE,R_est,'',vn(R_est.length)+' outlet',null)}
   ${perfCard('Actual',mA,R_av,pE?pct(pA/pE)+' est.':'',vn(R_av.length)+' outlet',null)}
   ${perfCard('Pass',mP,rows.filter(r=>r.pay>0),pE?pct(pP/pE)+' est.':'',vn(R_ok.length)+' outlet · '+(n?pct(R_ok.length/n):'–'),'ok')}
  </div></div>`;}

/* ---------- cây scheme ---------- */
const FUNC=['#EEF0F2','#C7CDD3','#0B8137'];
const FW=220;
/* 14/12 anh Thịnh: so với timegone (TG). TG > Active → đỏ · Active ≥ TG > Pass → cam · Pass ≥ TG → xanh.
   Display: "Pass" tính theo đúng tiến độ ảnh (Pass thật chỉ có khi đủ cả kỳ). Scheme chưa có ngày kết thúc: không có TG, giữ xanh. */
const TGC={ok:'#0B8137',slow:'#F2A600',risk:'#E40613'},TGN={ok:'Pass ≥ timegone',slow:'Active ≥ timegone, Pass chậm',risk:'Active chậm hơn timegone'};
const tgOf=s=>s.ended?1:(s.tPct!=null&&s.t1?s.tPct:null);
function tgK(s,n,sold,ok,track){const T=tgOf(s);if(T==null||!n)return 'ok';const P=(s.type==='Display'&&!s.src?track:ok)/n,A=sold/n;return P>=T?'ok':A>=T?'slow':'risk';}
function tgBar(s,g,w,h){h=h||12;const sc=v=>g.n?v/g.n*w:0,T=tgOf(s),k=tgK(s,g.n,g.sold,g.ok,g.track),y=(20-h)/2;
 return `<rect x="0" y="${y}" width="${w}" height="${h}" rx="3" fill="${FUNC[0]}"/>${g.sold?`<rect x="0" y="${y}" width="${sc(g.sold)}" height="${h}" rx="3" fill="${FUNC[1]}"/>`:''}${g.ok?`<rect x="0" y="${y}" width="${sc(g.ok)}" height="${h}" rx="3" fill="${TGC[k]}"/>`:''}
  ${[g.sold,g.ok].filter(v=>v>0&&v<g.n).map(v=>`<rect x="${sc(v)}" y="${y}" width="2" height="${h}" fill="#fff"/>`).join('')}${T!=null?`<rect x="${Math.min(w-2,Math.max(0,T*w-1))}" y="1" width="${s.ended?3:2}" height="18" fill="${s.ended?'#E40613':'#1F2A24'}"/>`:''}`;}
function funnel(s,g){const w=FW;const sc=v=>g.n?v/g.n*w:0;const LB=Object.assign({n:'Outlet tham gia',sold:'Active',est:'Estimate',act:'Actual',pass:'Pass'},s.lab||{});
 const t=tip(`<b>${esc(s.name)}</b><div>${esc(LB.n)} ${vn(g.n)}</div><div>${esc(LB.sold)} ${vn(g.sold)} · ${pct(g.n?g.sold/g.n:0)}</div><div>${esc(LB.est)} ${vn(g.nE)} · ${esc(qty(g.est,s.unit))}</div><div>${esc(LB.act)} ${vn(g.nA)} · ${esc(qty(g.sys,s.unit))}</div><div>${esc(LB.pass)} ${vn(g.ok)} · ${pct(g.n?g.ok/g.n:0)} · ${esc(qty(g.pay,s.unit))}</div>${s.type==='Display'&&!s.src?`<div class="mute">Đúng tiến độ ảnh ${vn(g.track)}</div>`:''}${tgOf(s)!=null?`<div>Timegone ${pct(tgOf(s))} · <b style="color:${TGC[tgK(s,g.n,g.sold,g.ok,g.track)]}">${TGN[tgK(s,g.n,g.sold,g.ok,g.track)]}</b></div>`:'<div class="mute">Chưa có ngày kết thúc, chưa tính timegone</div>'}`);
 return `<svg width="${w}" height="20" data-tt="${t}">${tgBar(s,g,w)}</svg>`;}
const AX0=L.reduce((a,s)=>s.t0&&(!a||s.t0<a)?s.t0:a,null),AX1=L.reduce((a,s)=>s.t1&&(!a||s.t1>a)?s.t1:a,null);
const GC={ok:'#0B8137',slow:'#F2A600',risk:'#E40613',done:'#D5DCD8',grey:'#AEB8B2',run:'#0A84CF'};
function gantt(s,g){const w=FW;if(s.src&&s.t0&&!s.t1)return `<span class="mute">từ ${ddmm(s.t0)} · chưa có ngày kết thúc</span>`;if(!AX0||!AX1||!s.t0||!s.t1)return '<span class="red">Chưa đọc được timing</span>';const a=Date.parse(AX0),b=Date.parse(AX1)+864e5;const x=d=>(Date.parse(d)-a)/(b-a)*w;const day=w/((b-a)/864e5);
 const t=tip(`<b>${esc(s.name)}</b><div>${ddmm(s.t0)} → ${ddmm(s.t1)} · ${s.ended?'đã kết thúc':'còn '+s.daysLeft+' ngày'}</div><div>${ST[g.st].n}</div>`);
 return `<svg width="${w}" height="20" data-tt="${t}"><rect x="0" y="9" width="${w}" height="2" fill="#EDF1EE"/><rect x="${x(s.t0)}" y="4" width="${Math.max(2,x(s.t1)+day-x(s.t0))}" height="12" rx="3" fill="${GC[g.st]}"/>
  ${ASOF?`<rect x="${x(ASOF)+day-0.75}" y="0" width="1.5" height="20" fill="#0A84CF"/>`:''}</svg>`;}
function tree(rows,list){const nd=ndList();
 const head=F.view==='fun'?`<div class="legend"><span class="lk"><i class="sw" style="background:${FUNC[0]};border:1px solid var(--line)"></i>Outlet tham gia</span><span class="lk"><i class="sw" style="background:${FUNC[1]}"></i>Active</span><span class="lk"><i class="sw" style="width:2px;height:14px;background:#1F2A24"></i>Timegone</span><span class="lk"><i class="sw" style="width:3px;height:14px;background:#E40613"></i>Đã kết thúc</span><span class="lk">Pass:</span><span class="lk"><i class="sw" style="background:${TGC.ok}"></i>≥ timegone</span><span class="lk"><i class="sw" style="background:${TGC.slow}"></i>Active ≥ timegone</span><span class="lk"><i class="sw" style="background:${TGC.risk}"></i>Active &lt; timegone</span></div>`
  :`<div class="legend"><span class="lk"><i class="sw" style="width:2px;height:12px;background:var(--blue)"></i>ngày số liệu ${ddmm(ASOF)}</span><span>${AX0?ddmm(AX0)+' → '+ddmm(AX1):''}</span><span class="lk"><i class="sw" style="background:#0B8137"></i>đúng tiến độ</span><span class="lk"><i class="sw" style="background:#F2A600"></i>chậm</span><span class="lk"><i class="sw" style="background:#E40613"></i>nguy cơ</span></div>`;
 let h=`<div class="hrow">${head}<div class="seg"><button type="button" class="${F.view==='fun'?'on':''}" data-h="${act(()=>{F.view='fun';render();})}">Phễu</button><button type="button" class="${F.view==='gantt'?'on':''}" data-h="${act(()=>{F.view='gantt';render();})}">Lịch</button></div></div>
  <div class="hd"><span>Scheme</span><span>${F.view==='fun'?'':'Thời gian'}</span><span style="text-align:right">Pass / Outlet tham gia</span><span style="text-align:right">Pass</span></div><div class="tb">`;
 let any=false;
 AS.filter(a=>F.A==='all'||F.A===a).forEach(a=>{const Ls=list.filter(s=>s.A===a);any=any||Ls.length>0;
  const G=Ls.map(s=>aggOf(s,rows));const o=G.reduce((x,g)=>x+g.n,0),d=G.reduce((x,g)=>x+g.ok,0),na=G.reduce((x,g)=>x+g.sold,0);
  h+=`<div class="ah${Ls.length?'':' off'}"><span class="a">${a}</span><span class="an">${A_NAME[a]}</span><span class="sum">${Ls.length?`${Ls.length} scheme${['risk','slow','ok'].map(k=>{const c=Ls.filter((z,j)=>!z.ended&&tgOf(z)!=null&&G[j].n&&tgK(z,G[j].n,G[j].sold,G[j].ok,G[j].track)===k).length;return c?` <span title="${TGN[k]}" style="display:inline-flex;align-items:center;gap:3px;margin-left:6px"><i style="width:8px;height:8px;border-radius:2px;background:${TGC[k]};display:inline-block"></i><b style="color:var(--ink)">${c}</b></span>`:'';}).join('')} · Active <b style="color:var(--ink)">${pct(o?na/o:0)}</b> · Pass <b style="color:var(--ink)">${pct(o?d/o:0)}</b>`:'không có scheme có số'}</span></div>`;
  Ls.forEach((s,i)=>{const g=G[i];
   h+=`<div class="sr ${F.sel===s.code?'on':''}" data-h="${act(()=>{F.sel=s.code;P={mode:'scheme'};render();})}">
    <span class="nm" title="${esc(s.name)} · #${s.code}">${esc(s.name)}<span class="ty">${s.type}${F.S==='all'?' · '+s.S:''}</span></span>
    ${F.view==='fun'?funnel(s,g):gantt(s,g)}
    <span class="tnum" style="text-align:right;white-space:nowrap"><b class="link" data-h="${act(e=>{e.stopPropagation();F.sel=s.code;openList(s.name+' · Pass',g.rows.filter(r=>r.met));})}">${vn(g.ok)}</b><span class="mute"> / </span><span class="link mute" data-h="${act(e=>{e.stopPropagation();F.sel=s.code;openList(s.name+' · outlet tham gia',g.rows);})}">${vn(g.n)}</span></span>
    <span class="tnum" style="text-align:right;white-space:nowrap">${esc(qty(g.pay,s.unit))}${s.capped!=null&&!personOn()?' <span class="red">trần</span>':''}</span></div>`;});});
 if(!any)h+='<div class="empty">Không có scheme nào khớp bộ lọc</div>';
 h+='</div>';
 if(nd.length)h+=`<div class="ndr" data-h="${act(()=>{P={mode:'nodata'};drawPanel();})}">${nd.length} scheme chưa có dữ liệu ›</div>`;
 $('tree').innerHTML=h;}

/* ---------- khung phải ---------- */
const ndCard=x=>`<div class="ndc"><div class="nm red">${esc(x.name)}</div>
  <dl class="kv" style="margin-top:6px"><dt>4A · Loại</dt><dd>${x.a} ${A_NAME[x.a]||''} · ${x.type}</dd>${x.S?`<dt>S</dt><dd>${esc((ndS(x).length?ndS(x):itemS(x)).join(', '))}</dd>`:''}${x.mechanic?`<dt>Cơ chế</dt><dd>${esc(x.mechanic)}</dd>`:''}${x.period?`<dt>Thời gian</dt><dd>${esc(x.period)}</dd>`:''}
  ${x.allocation?`<dt>Allocation</dt><dd>${esc(x.allocation)}</dd>`:''}${x.charge?`<dt>Charge</dt><dd>${esc(x.charge)}</dd>`:''}<dt>Code</dt><dd>${x.codes&&x.codes.length?'#'+x.codes.join(', #'):x.via?'<span class="red">Không có trên Promotion Online</span> · '+esc(x.via):'<span class="red">Chưa tạo trên Promotion Online</span>'}</dd>
  ${x.note?`<dt>Ghi chú</dt><dd>${esc(x.note)}</dd>`:''}${x.src?`<dt>Nguồn</dt><dd>${esc(x.src)}</dd>`:''}</dl>
  ${x.alloc_ss&&x.alloc_ss.length?`<div class="sec-t" style="margin-top:10px"><span>PHÂN BỔ THEO SS</span><span class="mute" style="font-weight:500">${vn(x.alloc_ss.reduce((a,r)=>a+r.n,0))} ${esc(x.alloc_unit||'')}</span></div>
   ${x.alloc_ss.map(r=>`<div class="it3"><span>${esc(r.ss)}</span><b class="tnum">${vn(r.n)}</b></div>`).join('')}`:''}</div>`;
function ndPanel(el){const Ls=ndList();const card=ndCard;
 el.innerHTML=`<div><div class="crumb">Winning in Rural › scheme chưa có dữ liệu</div><div class="ptitle red" style="margin-top:4px">${Ls.length} scheme chưa có dữ liệu</div></div>
  <div style="overflow:auto;min-height:0">${AS.filter(a=>Ls.some(x=>x.a===a)).map(a=>{const G=Ls.filter(x=>x.a===a);return `<div class="sec-t ndg"><span>${a}${A_NAME[a]?' · '+A_NAME[a]:''}</span><span class="mute" style="font-weight:500">${G.length} scheme</span></div>${G.map(card).join('')}`;}).join('')}</div>
  <div class="pfoot"><button type="button" class="btn sec" data-h="${act(()=>{P={mode:'scheme'};drawPanel();})}">‹ Quay lại</button><button type="button" class="btn pri" data-h="${act(()=>exportX('scheme-chua-co-du-lieu',[{l:'4A',k:'a'},{l:'Scheme',k:'name'},{l:'Loại',k:'type'},{l:'S',x:r=>(ndS(r).length?ndS(r):itemS(r)).join(', ')},{l:'Thời gian',k:'period'},{l:'Cơ chế',k:'mechanic'},{l:'Allocation',k:'allocation'},{l:'Charge',k:'charge'},{l:'Code',x:r=>(r.codes||[]).join(', ')},{l:'Chạy qua',k:'via'},{l:'Ghi chú',k:'note'},{l:'Phân bổ SS',x:r=>(r.alloc_ss||[]).map(z=>z.ss+': '+z.n).join('; ')},{l:'Nguồn',k:'src'}],Ls))}">Tải danh sách</button></div>`;}
function drawPanel(){const el=$('panel');
 if(P.mode==='list'){el.innerHTML=`<div><div class="crumb">${esc(P.crumb||'Danh sách outlet')}</div><div class="ptitle" style="margin-top:4px">${esc(P.title)}</div></div>`;
  const multi=new Set(P.rows.map(r=>r.s)).size>1;table(el,listCols(multi),P.rows,{name:P.title,xcols:OCOLS});
  const f=document.createElement('div');f.className='pfoot';f.innerHTML=`<button type="button" class="btn sec" data-h="${act(()=>{P=P.back&&P.back.mode!=='list'?P.back:{mode:'scheme'};drawPanel();})}">‹ Quay lại</button>`;el.appendChild(f);return;}
 if(P.mode==='nodata'){ndPanel(el);return;}
 const rows=rowsF();const list=schemesF(rows);const s=list.find(x=>x.code===F.sel)||list.find(x=>aggOf(x,rows).n)||list[0];
 if(!s){el.innerHTML='<div class="mute">Không có scheme nào khớp bộ lọc</div>';return;}
 F.sel=s.code;if(PV.code!==s.code){PV.code=s.code;PV.ss=null;}const g=aggOf(s,rows);const k=g.st;
 const near=g.rows.filter(r=>!r.met).sort((a,b)=>b.g.p-a.g.p||(a.g.k-b.g.k)).slice(0,4);
 const capTxt=(()=>{const b=budgetOfScheme(s);if(b&&b.name){const grp=BUDG.find(x=>'B:'+x.id===b.key);const gp=L.filter(z=>grp.codes.includes(z.code)).reduce((a,z)=>a+z.pay,0);return `Nhóm ${esc(b.name)}: ${esc(qty(gp,'đ'))} / ${esc(qty(b.cap,'đ'))} (${pct(gp/b.cap)})`;}
  if(b)return `${esc(qty(personOn()?g.pay:s.pay,b.unit))} / ${esc(qty(b.cap,b.unit))} (${pct((personOn()?g.pay:s.pay)/b.cap)})`;
  if(s.budget&&s.budget.outlet)return `<span class="gry">không có budget</span> · allocation ${vn(s.budget.outlet)} outlet (đang ${vn(s.n)})`;return '<span class="gry">không có budget</span>';})();
 const fileTxt=(PROMO.files||[]).find(f=>f.name===s.file);const phTxt=s.phFile?(PROMO.files||[]).find(f=>f.name===s.phFile):null;
 const LB=Object.assign({n:'Outlet tham gia',sold:'Active',est:'Estimate',act:'Actual',pass:'Pass'},s.lab||{});
 const box=(lab,cnt,pc,R)=>`<div class="pbx" data-h="${act(()=>openList(s.name+' · '+lab,R))}"><span class="pl">${lab}</span><b class="tnum">${vn(cnt)}${pc!=null?` <small>${pct(pc)}</small>`:''}</b></div>`;
 const vbox=(lab,val,R,sub)=>{const [a,u]=qtyP(val,s.unit);return `<div class="pbx" title="${esc(lab+': '+qty(val,s.unit)+' · '+sub.join(' · '))}" data-h="${act(()=>openList(s.name+' · '+lab,R))}"><span class="pl">${lab}</span><b class="tnum">${a} <small>${esc(u)}</small></b><i>${sub.join(' · ')}</i></div>`;};
 el.innerHTML=`<div><div class="crumb">${s.S} › ${s.A} ${A_NAME[s.A]} › ${s.type}${s.aGuess?' <span class="red">(4A tạm xếp)</span>':''}</div>
   <div class="ptitle" style="margin-top:4px">${esc(s.name)} <span class="mute" style="font-size:13px;font-weight:600">${s.S}</span></div>
   <div class="pchips"><span class="st ${k}">${ico(k)}${ST[k].n}</span><span class="pc">#${esc(s.code)}</span><span class="pc">${ddmm(s.t0)} → ${ddmm(s.t1)}</span>${!s.ended&&s.daysLeft!=null?`<span class="pc">còn ${s.daysLeft} ngày</span>`:''}${tgOf(s)!=null?`<span class="pc">Timegone ${pct(tgOf(s))} · Active ${pct(g.n?g.sold/g.n:0)} · Pass ${pct(g.n?(s.type==='Display'&&!s.src?g.track:g.ok)/g.n:0)}${s.type==='Display'&&!s.src?' (đúng tiến độ ảnh)':''}</span>`:''}${personOn()?`<span class="pc">${esc(F.sr||(F.ss==='__none'?'Chưa gắn':F.ss))}</span>`:''}</div></div>
  <details class="more"><summary>Promotion detail</summary><dl class="kv"><dt>Promotion kind</dt><dd>${esc(s.kind)}</dd><dt>Objective</dt><dd>${s.objective&&s.objective.length>2?esc(s.objective):'<span class="red">Trống (file ghi "'+esc(s.objective)+'")</span>'}</dd><dt>Budget</dt><dd>${capTxt}</dd><dt>Số liệu</dt><dd>${dmy(s.asOf)} · ${fileTxt?`<a class="link" data-h="${act(()=>dlSrc(fileTxt))}">${esc(s.file)}</a>`:esc(s.file)}</dd>${s.phFile?`<dt>Ảnh trưng bày</dt><dd>${dmy(s.phFrom)} · ${phTxt?`<a class="link" data-h="${act(()=>dlSrc(phTxt))}">${esc(s.phFile)}</a>`:esc(s.phFile)}</dd>`:''}</dl></details>
  <div class="pst1">
   ${box(LB.n,g.n,null,g.rows)}
   ${box(LB.sold,g.sold,g.n?g.sold/g.n:0,g.rows.filter(r=>r.sold))}
   ${vbox(LB.est,g.est,g.rows.filter(r=>r.est>0),[vn(g.nE)+' outlet'])}
   ${vbox(LB.act,g.sys,g.rows.filter(r=>(r.o.sys||0)>0),[vn(g.nA)+' outlet'].concat(g.est?[pct(g.sys/g.est)+' est.']:[]))}
   ${vbox(LB.pass,g.pay,g.rows.filter(r=>r.met),[vn(g.ok)+' outlet'].concat(g.est?[pct(g.pay/g.est)+' est.']:[]))}</div>
  ${s.note?`<div class="cap" style="color:var(--red-text);font-weight:600;margin-top:6px">${esc(s.note)}</div>`:''}${s.phFrom?`<div class="cap" style="color:var(--red-text);font-weight:600;margin-top:6px">Ảnh trưng bày lấy từ file ngày ${esc(dmy(s.phFrom))}: file số liệu ngày ${esc(dmy(s.asOf))} không có dòng ảnh.</div>`:''}
  ${s.capped!=null&&!personOn()?'<div class="cap red">Pass đã chặn ở trần '+esc(qty(s.capped,s.unit))+'</div>':''}
  ${s.type==='Display'&&!s.src?`<div class="legend" style="gap:14px;flex-wrap:wrap"><span>Đủ két <b class="link" style="color:var(--ink)" data-h="${act(()=>openList(s.name+' · đủ két',g.rows.filter(r=>r.o.met)))}">${vn(g.rows.filter(r=>r.o.met).length)}</b>/${vn(g.n)}</span><span>Đúng tiến độ ảnh = Pass <b class="link" style="color:var(--ink)" data-h="${act(()=>openList(s.name+' · đúng tiến độ',g.rows.filter(r=>r.track)))}">${vn(g.track)}</b>/${vn(g.n)}</span><span>Đã đủ ảnh cả kỳ <b class="link" style="color:var(--ink)" data-h="${act(()=>openList(s.name+' · đủ cả kỳ',g.rows.filter(r=>r.o.okAll)))}">${vn(g.rows.filter(r=>r.o.okAll).length)}</b>/${vn(g.n)}</span></div>`:''}
  <div class="bdv"><div class="sec-t"><span>THEO ${PV.by==='ss'?'SS':PV.by==='sr'?'SR':'OUTLET'}${PV.ss&&PV.by!=='ss'?' · '+esc(PV.ss):''}</span>
   <span class="seg sm">${[['ss','SS'],['sr','SR'],['ol','Outlet']].map(([k,l])=>`<button type="button" class="${PV.by===k?'on':''}" data-h="${act(()=>{PV.by=k;if(k==='ss')PV.ss=null;drawPanel();})}">${l}</button>`).join('')}</span></div>
   ${PV.ss&&PV.by!=='ss'?`<div class="bdf"><span>Đang lọc SS <b>${esc(PV.ss)}</b></span><a class="link" data-h="${act(()=>{PV.ss=null;drawPanel();})}">bỏ lọc ×</a></div>`:''}
   <div id="bdh" class="bdh"></div></div>
  <div class="pfoot"><button type="button" class="btn sec" data-h="${act(()=>openList(s.name+' · outlet tham gia',g.rows))}">Xem ${vn(g.n)} outlet</button><button type="button" class="btn pri" data-h="${act(()=>exportX(s.code+' '+s.name,OCOLS,g.rows))}">Tải Excel</button></div>`;
 breakdown($('bdh'),s,g);}
/* khung phải · xem theo SS (mặc định) / SR / Outlet */
let PV={by:'ss',ss:null,code:null};
function breakdown(host,s,g){if(!host)return;
 const R0=PV.ss&&PV.by!=='ss'?g.rows.filter(r=>(r.ss||'Chưa gắn SS')===PV.ss):g.rows;
 if(PV.by==='ol'){const R=R0.slice().sort((a,b)=>(a.met-b.met)||(b.g.p-a.g.p)||(a.g.k-b.g.k));
  table(host,listCols(false),R,{name:s.code+' theo outlet',xcols:OCOLS});return;}
 const key=PV.by==='ss'?(r=>r.ss||'Chưa gắn SS'):(r=>r.sr||'Chưa gắn SR');const M=new Map();
 R0.forEach(r=>{const k=key(r);if(!M.has(k))M.set(k,{nm:k,ss:r.ss||'Chưa gắn SS',rows:[]});M.get(k).rows.push(r);});
 const G=[...M.values()].map(x=>{const R=x.rows;const est=R.reduce((a,r)=>a+(r.est||0),0),sys=R.reduce((a,r)=>a+(r.o.sys||0),0),pay=R.reduce((a,r)=>a+(r.pay||0),0);
  return Object.assign(x,{n:R.length,sold:R.filter(r=>r.sold).length,ok:R.filter(r=>r.met).length,track:R.filter(r=>r.track).length,est,sys,pay,pa:est?sys/est:null});}).map(x=>Object.assign(x,{tg:tgK(s,x.n,x.sold,x.ok,x.track),tgr:['risk','slow','ok'].indexOf(tgK(s,x.n,x.sold,x.ok,x.track))})).sort((a,b)=>b.n-a.n||a.nm.localeCompare(b.nm,'vi'));
 const L1=(t,R,txt)=>`<span class="link" data-h="${act(()=>openList(s.name+' · '+t,R))}">${txt}</span>`;
 const cols=[
  {k:'nm',l:PV.by==='ss'?'SS':'SR',h:r=>PV.by==='ss'?`<span class="link" title="Xem SR của ${esc(r.nm)}" data-h="${act(()=>{PV.by='sr';PV.ss=r.nm;drawPanel();})}">${esc(r.nm)} ›</span>`:esc(r.nm),sub:PV.by==='sr'&&!PV.ss?(r=>r.ss):null},
  {k:'n',l:'Tham gia',num:1,h:r=>L1(r.nm+' · outlet tham gia',r.rows,vn(r.n))},
  {k:'sold',l:'Active',num:1,h:r=>L1(r.nm+' · Active',r.rows.filter(x=>x.sold),vn(r.sold))+` <span class="mute">${pct(r.n?r.sold/r.n:0)}</span>`},
  {k:'ok',l:'Pass',num:1,h:r=>L1(r.nm+' · Pass',r.rows.filter(x=>x.met),vn(r.ok))+` <b style="color:${TGC[r.tg]}">${pct(r.n?r.ok/r.n:0)}</b>`},
  {k:'tgr',l:tgOf(s)!=null?'So timegone '+pct(tgOf(s)):'Tiến độ',h:r=>`<svg width="80" height="20" style="vertical-align:middle" data-tt="${tip(`<b>${esc(r.nm)}</b><div>Active ${pct(r.n?r.sold/r.n:0)} · Pass ${pct(r.n?r.ok/r.n:0)}</div>${tgOf(s)!=null?`<div>Timegone ${pct(tgOf(s))} · <b style="color:${TGC[r.tg]}">${TGN[r.tg]}</b></div>`:''}`)}">${tgBar(s,r,80,10)}</svg>`},
  {k:'pa',l:'Actual/Est.',num:1,h:r=>r.pa==null?'<span class="mute">–</span>':`<span title="${esc(qty(r.sys,s.unit))} / ${esc(qty(r.est,s.unit))}">${pct(r.pa)}</span>`}];
 if(!cols[0].sub)delete cols[0].sub;
 table(host,cols,G,{name:s.code+' theo '+(PV.by==='ss'?'SS':'SR'),xcols:[{l:PV.by==='ss'?'SS':'SR',k:'nm'},...(PV.by==='sr'?[{l:'SS',k:'ss'}]:[]),{l:'Outlet tham gia',k:'n'},{l:'Active',k:'sold'},{l:'Pass',k:'ok'},{l:'Estimate',k:'est'},{l:'Actual',k:'sys'},{l:'Giá trị Pass',k:'pay'},{l:'Đơn vị',x:()=>s.unit}]});}
function budgetOfScheme(s){const g=BUDG.find(b=>b.codes.includes(s.code));if(g)return {key:'B:'+g.id,cap:g.money,unit:'đ',name:g.name};
 if(s.unit==='đ'&&s.budget&&s.budget.money)return {key:'S:'+s.code,cap:s.budget.money,unit:'đ'};
 if(s.unit!=='đ'&&s.budget&&s.budget.pax)return {key:'S:'+s.code,cap:s.budget.pax,unit:s.unit};return null;}

/* ---------- TAB 2 · Issues ---------- */
const LV=[{n:'Cao',k:'risk'},{n:'Trung',k:'slow'},{n:'Thấp',k:'grey'}];
function issueModel(){const rows=rowsF();const list=schemesF(rows);const codes=new Set(list.map(s=>s.code));
 const sc=list.map(s=>({s,g:aggOf(s,rows)}));
 const exp=sc.filter(x=>x.g.n&&x.g.st==='risk'&&x.s.src!=='p4g');
 const picR=rows.filter(r=>r.type==='Display'&&((r.o.met&&!r.o.phPast)||(r.o.phN>r.o.phX)||(r.o.phOut>0)));
 const picA=picR.filter(r=>r.o.met&&!r.o.phPast).length,picB=picR.filter(r=>r.o.phN>r.o.phX||r.o.phOut>0).length;
 const overI=[];list.forEach(s=>{const g=aggOf(s,rows);const b=s.budget||{};
  if(s.capped!=null)overI.push({S:s.S,code:s.code,sch:s.name,msg:'Pass '+qty(s.payRaw,s.unit)+' > trần '+qty(s.capped,s.unit)});
  const capO=b.outlet||(b.pax&&/1\s*pax\s*\/\s*outlet/i.test(s.objective)?b.pax:null);
  if(capO&&s.n>capO)overI.push({S:s.S,code:s.code,sch:s.name,msg:'Outlet tham gia '+vn(s.n)+' > allocation '+vn(capO)});
  const ov=g.rows.filter(r=>r.type==='Sell-out'&&!r.s.src&&r.o.sys>r.o.eG);if(ov.length)overI.push({S:s.S,code:s.code,sch:s.name,msg:ov.length+' outlet có Actual > Estimate',rows:ov});});
 const dupR=OV.filter(r=>(F.S==='all'||F.S==='S27')&&inP(r));const dupO=new Set(dupR.map(r=>r.oid)).size;
 const nod=ndList();
 const unaR=rows.filter(r=>!r.ss);const unaO=new Set(unaR.map(r=>r.oid)).size;
 /* anh Thịnh 07/12: không theo dõi đã trả hay chưa → bỏ "Chưa có chứng từ chi" */
 const ERRC=['Objective trống','Outlet trống NPP','Ngày trong tên sai','Estimate két = 0'];
 const errI=ISSC.filter(i=>codes.has(i.code)&&ERRC.includes(i.cat)).map(i=>({S:i.S,code:i.code,sch:(SCH.get(i.code)||{}).name,cat:i.cat,msg:i.msg}));
 list.filter(s=>s.aGuess).forEach(s=>errI.push({S:s.S,code:s.code,sch:s.name,cat:'Chưa xếp 4A',msg:'Scheme mới, đang tạm xếp '+s.A+' theo loại · chọn 4A khi upload'}));
 const errCnt={};errI.forEach(i=>{errCnt[i.cat]=(errCnt[i.cat]||0)+1;});
 const zeroR=rows.filter(r=>!r.sold&&!r.s.ended&&r.s.src!=='p4g'&&(r.s.tPct||0)>0.5);
 let dropR=null;if(PREV){const pm=new Map(PROWS.filter(r=>r.met).map(r=>[r.code+'|'+r.oid,1]));dropR=rows.filter(r=>!r.met&&pm.has(r.s.code+'|'+r.oid));}
 const potR=GAP.filter(r=>(F.S==='all'||F.S==='S27')&&inP(r));
 const Q=[
  {k:'exp',lv:0,c:exp.length,u:'scheme',t:'Sắp hết hạn, Pass thấp',h:exp.map(x=>x.s.name).join(' · ')||'Không có',own:'SR · SS theo dõi',act:'Đẩy đơn bù',data:exp},
  {k:'drop',lv:0,c:dropR?new Set(dropR.map(r=>r.oid)).size:null,u:'outlet',t:'Rớt từ Pass xuống chưa Pass',h:PREV?'So với số liệu '+dmy(PREV.asOf):'Cần ít nhất 2 lần cập nhật để so',own:'SR · SS',act:'Ghé kiểm tra',rows:dropR||[]},
  {k:'pic',lv:0,c:new Set(picR.map(r=>r.oid)).size,u:'outlet',t:'Display thiếu ảnh / chưa duyệt',h:picA+' đủ két thiếu ảnh tháng đã qua · '+picB+' có ảnh chưa đánh X hoặc ngoài timing',own:'SR chụp · SS duyệt',act:'Nhắc chụp ảnh',rows:picR},
  {k:'over',lv:0,c:overI.length,u:'vấn đề',t:'Vượt budget / allocation',h:overI.length?overI.map(x=>x.sch).filter((v,i,a)=>a.indexOf(v)===i).join(' · '):'Không có',own:'SS → ASM',act:'Xem scheme',items:overI},
  {k:'dup',lv:0,c:dupO,u:'outlet',t:'Trùng promotion',h:vn(dupR.length)+' cặp',own:'SS',act:'Chọn 1 scheme',ov:dupR},
  ...(nod.length?[{k:'nod',lv:1,c:nod.length,u:'scheme',t:'Scheme chưa có dữ liệu',h:nod.map(z=>z.name).join(' · '),own:'SS hỏi owner',act:'Tạo / lấy code'}]:[]),
  {k:'una',lv:1,c:unaO,u:'outlet',t:'Chưa gắn SS/SR',h:unaO?'Không có trong danh mục outlet':'Mọi outlet đã có SS/SR',own:'Sales Admin · SS',act:'Bổ sung route',rows:unaR},
  {k:'err',lv:1,c:errI.length,u:'vấn đề',t:'Lỗi dữ liệu export',h:Object.entries(errCnt).map(([k,v])=>v+' × '+k).join(' · ')||'Không có',own:'Người upload',act:'Kiểm file gốc',items:errI},
  {k:'zero',lv:1,c:new Set(zeroR.map(r=>r.oid)).size,u:'outlet',t:'Tham gia nhưng chưa Active',h:vn(zeroR.length)+' lượt · '+new Set(zeroR.map(r=>r.s)).size+' scheme',own:'SR',act:'Ghé xác nhận',rows:zeroR},
  {k:'pot',lv:2,c:F.S==='S15'?null:potR.length,u:'outlet',t:'Potential chưa mời',h:F.S==='S15'?'Chưa có danh sách potential cho S15':'Danh sách potential S27',own:'SS',act:'Xem danh sách',gap:potR}];
 return {Q,nod};}
function issuesTab(){const M=issueModel();const Q=M.Q;
 $('iss-badge').textContent=Q.filter(x=>x.c).length;
 const top=['exp','dup',...(Q.some(i=>i.k==='nod')?['nod']:['pic']),'pot'];
 $('ikpis').innerHTML=top.map(k=>{const x=Q.find(i=>i.k===k);return `<div class="card ik" data-h="${act(()=>{F.issue=k;issuesTab();})}">
  <div class="hrow"><span class="klab">${x.t}</span><span class="st ${LV[x.lv].k}">${ico(LV[x.lv].k)}${LV[x.lv].n}</span></div>
  <div class="kbig ${k==='nod'&&x.c?'red':''}">${x.c==null?'<span class="red" style="font-size:18px">Chưa có số</span>':vn(x.c)} <small>${x.u}</small></div>
  <div class="delta">${esc(x.h)}</div></div>`;}).join('');
 $('queue').innerHTML=`<div class="hrow"><h3>Việc cần xử lý <span class="sub">${Q.length} loại · xếp theo mức</span></h3><span class="legend">bấm một dòng → chi tiết bên phải</span></div>
  <div class="qh"><span style="text-align:right">Số</span><span>Vấn đề</span><span>Ai xử lý</span><span>Δ tuần</span><span>Hành động</span></div><div class="qb">
  ${[0,1,2].map(l=>{const G=Q.filter(x=>x.lv===l);return `<div class="lvl">${ico(LV[l].k)}Mức ${LV[l].n}<span class="cnt">${G.length} loại</span></div>
   ${G.map(x=>`<div class="qi ${F.issue===x.k?'on':''}" data-h="${act(()=>{F.issue=x.k;issuesTab();})}">
    <span class="c">${x.c==null?'<span class="red" style="font-size:11px;letter-spacing:0">Chưa có số</span>':`<span class="${x.c?'link':'mute'}">${vn(x.c)}</span>`}<small>${x.u}</small></span>
    <div style="min-width:0"><div class="t">${x.t}</div><div class="h" title="${esc(x.h)}">${esc(x.h)}</div></div>
    <span class="own">${x.own}</span><span class="mute">${PREV?'':'—'}</span><span><span class="btn sec sm">${x.act}</span></span></div>`).join('')}`;}).join('')}</div>`;
 const nd=M.nod;
 $('ndl').hidden=!nd.length;$('queue').parentNode.classList.toggle('one',!nd.length);
 if(nd.length)$('ndl').innerHTML=`<div class="hrow"><h3>Scheme chưa có dữ liệu</h3><b class="${nd.length?'red':'mute'}" style="font-size:18px">${nd.length}</b></div><div class="nb">
  ${AS.filter(a=>nd.some(x=>x.a===a)).map(a=>{const G=nd.filter(x=>x.a===a);return `<div class="g">${a}${A_NAME[a]?' · '+A_NAME[a]:''}<span>${G.length?G.length+' scheme':''}</span></div>
   ${G.length?G.map(x=>`<div class="it"><span class="nm">${esc(x.name)}</span><span class="ty2">${x.type}${x.period?' · '+esc(x.period):''}</span></div>`).join(''):'<div class="it"><span class="mute">Không có scheme thiếu dữ liệu</span></div>'}`;}).join('')}</div>`;
 issuePanel(Q.find(x=>x.k===F.issue)||Q[0]);}
function issuePanel(x){const el=$('ipanel');
 const head=`<div><div class="crumb">Issues › Mức ${LV[x.lv].n}</div><div class="ptitle" style="margin-top:4px">${x.c==null?'':vn(x.c)+' '+x.u+' · '}${esc(x.t)}</div>
  <div class="pchips"><span class="pc">Ai xử lý: ${esc(x.own)}</span><span class="pc">Hành động: ${esc(x.act)}</span></div>${x.k==='exp'?'':`<p class="cap" style="margin-top:8px">${esc(x.h)}</p>`}</div>`;
 if(x.k==='exp'){const rate=z=>(z.g.n?(z.s.type==='Display'?z.g.track:z.g.ok)/z.g.n:0)/(z.s.tPct||1);const L2=x.data.slice().sort((a,b)=>rate(a)-rate(b));
  el.innerHTML=head+`<div class="legend"><span class="lk"><i class="sw" style="background:var(--green)"></i>% Pass</span><span class="lk"><i class="sw" style="width:3px;height:12px;background:var(--blue)"></i>% thời gian</span></div>
   <div>${L2.length?L2.map(({s,g})=>{const w=92,pk=s.type==='Display'?g.track:g.ok,p=g.n?pk/g.n:0,t=s.tPct||0;const miss=g.rows.filter(r=>!r.met);
    return `<div class="lr" data-h="${act(()=>{F.sel=s.code;F.tab='track';P={mode:'list',title:s.name+' · chưa Pass',rows:miss,back:{mode:'scheme'}};render();})}"><div style="min-width:0"><div class="nm">${esc(s.name)} <span class="ty">${s.S}</span></div><div class="mt">còn ${s.daysLeft} ngày · <b style="color:var(--ink)">${vn(miss.length)}</b> outlet chưa Pass</div></div>
     <svg width="${w}" height="16"><rect y="4" width="${w}" height="8" rx="2" fill="#EDF1EE"/>${p?`<rect y="4" width="${Math.max(4,p*w)}" height="8" rx="2" fill="#0B8137"/>`:''}<rect x="${t*w-1}" y="0" width="2.5" height="16" rx="1" fill="#0A84CF"/></svg>
     <b class="tnum" style="text-align:right">${vn(pk)}<span class="mute" style="font-weight:400">/${vn(g.n)}</span></b></div>`;}).join(''):'<p class="mute">Không có scheme nguy cơ</p>'}</div>
   <div class="pfoot"><button type="button" class="btn pri" data-h="${act(()=>exportX('outlet-chua-pass-scheme-nguy-co',OCOLS,[].concat(...L2.map(z=>z.g.rows.filter(r=>!r.met)))))}">Tải outlet chưa Pass</button></div>`;return;}
 el.innerHTML=head;
 const host=document.createElement('div');host.style.cssText='display:flex;flex-direction:column;min-height:0;flex:1';el.appendChild(host);
 if(x.rows){if(!x.rows.length){host.innerHTML=`<p class="mute">${x.c==null?esc(x.h):'Không có outlet nào'}</p>`;return;}table(host,listCols(new Set(x.rows.map(r=>r.s)).size>1),x.rows,{name:x.t,xcols:OCOLS});return;}
 if(x.items){if(!x.items.length){host.innerHTML='<p class="mute">Không có vấn đề nào</p>';return;}
  table(host,[{k:'code',l:'Code',sub:r=>r.S},{k:'sch',l:'Scheme',sel:1,sub:r=>r.cat||''},{k:'msg',l:'Chi tiết'}],x.items,{name:x.t});return;}
 if(x.ov){table(host,[{k:'outlet',l:'Outlet',sub:r=>r.oid+' · '+(r.ss||'')+' · '+(r.sr||'')},{k:'pair',l:'Cặp trùng',sel:1,sub:r=>r.months||''},{k:'logic',l:'Logic',sel:1,sub:r=>r.skus||''}],x.ov,
  {name:'trung-promotion',xcols:[{l:'Mã',k:'oid'},{l:'Outlet',k:'outlet'},{l:'SS',k:'ss'},{l:'SR',k:'sr'},{l:'Logic',k:'logic'},{l:'Chương trình A',k:'prog_a'},{l:'Chương trình B',k:'prog_b'},{l:'SKU trùng',k:'skus'},{l:'Tháng',k:'months'},{l:'Quy tắc',k:'rule'}]});
  host.appendChild(Object.assign(document.createElement('p'),{className:'cap',textContent:'Nguồn: dữ liệu outlet S27 bản trước (T10–T11).'}));return;}
 if(x.gap){if(x.c==null){host.innerHTML='<p class="mute">'+esc(x.h)+'</p>';return;}
  table(host,[{k:'outlet',l:'Outlet',sub:r=>r.oid+' · '+(r.ss||'')+' · '+(r.sr||'')},{k:'tier',l:'Tier',sel:1},{k:'vol3m',l:'Thùng TB 3T',num:1}],x.gap,
  {name:'potential-chua-moi',xcols:[{l:'Mã',k:'oid'},{l:'Outlet',k:'outlet'},{l:'SS',k:'ss'},{l:'SR',k:'sr'},{l:'Tier',k:'tier'},{l:'Kênh',k:'kenh'},{l:'Thùng TB 3T',k:'vol3m'},{l:'Đang có',k:'hien_co'},{l:'Scheme đề xuất',k:'de_xuat'}]});
  host.appendChild(Object.assign(document.createElement('p'),{className:'cap',textContent:'Nguồn: danh sách potential S27 bản trước.'}));return;}
 if(x.k==='nod'){host.style.overflow='auto';host.innerHTML=ndList().map(ndCard).join('');return;}}

/* ---------- vẽ ---------- */
/* 14/12: vẽ lại không làm nhảy: giữ vị trí cuộn của trang và các khung cuộn */
const SCR=['.tree .tb','.panel','.tbw','.q .qb','.ndl .nb'];
function render(){const sy=window.scrollY,sx=window.scrollX,keep=SCR.map(q=>[...document.querySelectorAll(q)].map(e=>e.scrollTop));
 try{render0();}finally{SCR.forEach((q,i)=>[...document.querySelectorAll(q)].forEach((e,j)=>{if(keep[i][j]!=null)e.scrollTop=keep[i][j];}));window.scrollTo(sx,sy);}}
function render0(){H={};TT={};HN=0;
 header();filters();
 document.querySelectorAll('.pp .tab').forEach(b=>{const on=b.dataset.tab===F.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});
 $('tab-track').hidden=F.tab!=='track';$('tab-issues').hidden=F.tab!=='issues';
 if(F.tab==='track'){const rows=rowsF();const list=schemesF(rows);
  if(!list.find(s=>s.code===F.sel)){const f=list.find(s=>aggOf(s,rows).st==='risk')||list[0];F.sel=f?f.code:null;}
  r1(rows,list);tree(rows,list);drawPanel();}
 issuesTab();}
document.querySelectorAll('.pp .tab').forEach(b=>b.addEventListener('click',()=>{F.tab=b.dataset.tab;render();}));
render();
window.WIRapp={F,render,L,ROWS};
}
if(window.PromoCore)start();else window.__wirStart=start;
})();
