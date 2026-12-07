/* app.js · Winning in Rural v2 (07/12/2026) · 2 tab: "Winning in rural tracking" và "Issues".
   Số liệu: data.promo (export Promotion Online) tính bằng wir-core.js (window.PromoCore).
   SS/SR: data.outlet_map {oid:[S,SS,SR]} (S27 từ data.outlets, S15 từ All Accounts MK1).
   Kế hoạch WR (S27): data.wr_items, data.wr_budget, data.wr_plan. Issue cũ: data.gap, data.overlap.
   So tuần trước: data.promo_hist (bản chụp mỗi lần upload). */
(function(){
'use strict';
function start(){
const C=window.PromoCore;
const get=k=>{const r=window.dash.data(k);return r&&r.status==='ok'?r.data:null;};
const PROMO=get('promo')||{schemes:[],files:[],map:{}};
const META=get('meta')||{};
const GAP=get('gap')||[],OV=get('overlap')||[];
const OMAP=get('outlet_map')||{};
const ITEMS=get('wr_items')||[],BUDG=get('wr_budget')||[],HIST=get('promo_hist')||[];
const ASOF=PROMO.asOf||'';
const TYPES=C.TYPES,AS=['A1','A2','A3','A4'];
const A_NAME={A1:'Awareness',A2:'',A3:'Availability',A4:'Affordability'};
const SHORT={'136235':'Chỉ tiêu 4k/két HVN','136572':'1 két BIX tặng chiller','136568':'Trưng bày 20 két','137167':'TIP 4k T11','137169':'TIP 8k T11',
 '137761':'TIP 4k T12','137760':'TIP 8k T12','136471':'Distribution Bivina','136473':'Trưng bày 20 két','137465':'1 két BXB +2 lon',
 '137466':'5 chai +1 lon','137481':'1 thùng BIX +2 lon','137540':'1 thùng BIX +1 ly'};

/* ---------- tiện ích ---------- */
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const vn=n=>n==null||isNaN(n)?'–':Math.round(n).toLocaleString('de-DE');
const d1=x=>(Math.round(x*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const d2=x=>(Math.round(x*100)/100).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=v=>v==null?'–':Math.abs(v)>=1e9?d2(v/1e9)+' tỷ đ':Math.abs(v)>=1e6?d1(v/1e6)+' tr đ':v>0?vn(v/1e3)+' nghìn đ':'0 đ';
const qty=(v,u)=>u==='đ'?money(v):vn(v)+' '+u;
const pct=x=>x==null||isNaN(x)?'–':Math.round(x*100)+'%';
const ddmm=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7):'–';
const dmy=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'–';
const short=k=>String(k||'').replace(/^VA\d+[-_ ]*/,'').replace(/^(LME|TME)[-_ ]*/i,'').replace(/^S\d{2}[-_ ]*/i,'').replace(/^(LME|TME)[-_ ]*/i,'').replace(/^Win+ing Rural[-_ ]*/i,'').replace(/\s*\([^()]*\d{1,2}\/\d{1,2}[^()]*\)\s*/g,' ').replace(/,?\s*(prolong|kéo dài).*$/i,'').replace(/\s+/g,' ').trim();
const lastName=n=>{const w=String(n||'').trim().split(/\s+/);return w.length>1?w[w.length-1]:String(n||'');};
const $=id=>document.getElementById(id);
async function save(name,data){try{const d=await window.claude.use('downloads');await d.save({filename:name,data});}catch(e){console.error(e);}}
let XLP=null;function loadXLSX(){if(window.XLSX)return Promise.resolve(window.XLSX);if(XLP)return XLP;XLP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='xlsx.full.min.js';s.onload=()=>res(window.XLSX);s.onerror=()=>{XLP=null;rej(new Error('Không tải được bộ Excel'));};document.body.appendChild(s);});return XLP;}
window.WIRloadXLSX=loadXLSX;
async function exportX(name,cols,rows){const X=await loadXLSX();const aoa=[cols.map(c=>c.l)].concat(rows.map(r=>cols.map(c=>{const v=c.x?c.x(r):r[c.k];return v==null?'':v;})));
 const ws=X.utils.aoa_to_sheet(aoa);const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,'Data');const out=X.write(wb,{bookType:'xlsx',type:'array'});
 await save(name.replace(/[\\/:*?"<>|]/g,'-')+'.xlsx',new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));}

/* ---------- tính sẵn ---------- */
const L=C.computeAll(PROMO);
L.forEach(s=>{const a=C.aOf(s,PROMO.amap);s.A=a.a;s.aGuess=a.guess;s.name=SHORT[s.code]||short(s.kind)||s.code;});
const SCH=new Map(L.map(s=>[s.code,s]));
const who=oid=>{const m=OMAP[oid];return m&&m[1]?{ss:m[1],sr:m[2]||''}:{ss:'',sr:''};};
const ROWS=[];L.forEach(s=>s.outlets.forEach(o=>{const w=who(o.oid);
 ROWS.push({s,o,oid:o.oid,S:s.S,A:s.A,type:s.type,ss:w.ss,sr:w.sr,met:s.type==='Display'?!!o.okAll:!!o.met,track:s.type==='Display'?!!o.onTrack:!!o.met,sold:(o.aQ||0)>0,paid:!!(o.pdoc&&o.pay>0),pay:o.pay||0,g:C.gapOf(o,s)});}));
const ISSC=C.issues(L);
/* bản chụp tuần trước: gần nhất có ngày < ngày hiện tại */
const PREV=HIST.filter(h=>h.asOf&&h.asOf<ASOF).sort((a,b)=>a.asOf<b.asOf?1:-1)[0]||null;
const PROWS=[];if(PREV)Object.entries(PREV.sch).forEach(([code,x])=>{const cur=SCH.get(code);const A=cur?cur.A:C.aOf({code,type:x.type},PROMO.amap).a;
 Object.entries(x.o).forEach(([oid,v])=>{const w=who(oid);PROWS.push({code,S:x.S,A,type:x.type,unit:x.unit,oid,ss:w.ss,sr:w.sr,met:!!v[0],aQ:v[1],pay:v[3]});});});

/* ---------- trạng thái (ngưỡng anh duyệt) ---------- */
const ST={
 ok:{n:'Đúng tiến độ',c:'#0B8137',i:'<circle cx="7" cy="7" r="6" fill="#0B8137"/><path d="M4.3 7.2l1.8 1.8 3.6-3.8" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'},
 slow:{n:'Chậm',c:'#F2A600',i:'<path d="M7 1.2 13 12.4H1z" fill="#F2A600"/><path d="M7 5.2v3.4" stroke="#14201A" stroke-width="1.5" stroke-linecap="round"/><circle cx="7" cy="10.4" r=".85" fill="#14201A"/>'},
 risk:{n:'Nguy cơ',c:'#E40613',i:'<circle cx="7" cy="7" r="6" fill="#E40613"/><path d="M7 3.8v3.8" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><circle cx="7" cy="9.9" r=".9" fill="#fff"/>'},
 done:{n:'Đã kết thúc',c:'#AEB8B2',i:'<rect x="1.2" y="1.2" width="11.6" height="11.6" rx="3" fill="#AEB8B2"/><path d="M4.3 7.2l1.8 1.8 3.6-3.8" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'},
 grey:{n:'Chưa bắt đầu',c:'#AEB8B2',i:'<circle cx="7" cy="7" r="5.2" fill="none" stroke="#AEB8B2" stroke-width="1.8"/>'}};
const ico=k=>`<svg width="14" height="14" viewBox="0 0 14 14" role="img" aria-label="${ST[k].n}" style="flex:none">${ST[k].i}</svg>`;
/* % tiến độ: display dùng "đúng tiến độ" (đủ két + đủ ảnh các tháng đã qua), còn lại dùng % outlet đạt */
function status(s,g){if(s.ended)return 'done';const T=s.tPct||0;if(!T)return 'grey';
 const P=g.n?(s.type==='Display'?g.track:g.ok)/g.n:0;if(P>=1)return 'ok';
 if(s.daysLeft!=null&&s.daysLeft<=7&&P<.8)return 'risk';const R=P/T;return R>=.9?'ok':R>=.6?'slow':'risk';}

/* ---------- bộ lọc ---------- */
const F={S:'S27',ss:'',sr:'',A:'all',T:'all',sel:null,tab:'track',view:'fun',issue:'exp'};
let P={mode:'scheme'};let IP=null;
const inS=r=>F.S==='all'||r.S===F.S;
const inP=r=>(!F.ss||(F.ss==='__none'?!r.ss:r.ss===F.ss))&&(!F.sr||r.sr===F.sr);
const inAT=r=>(F.A==='all'||r.A===F.A)&&(F.T==='all'||r.type===F.T);
const rowsF=()=>ROWS.filter(r=>inS(r)&&inP(r)&&inAT(r));
const personOn=()=>!!(F.ss||F.sr);
function aggOf(s,rows){const R=rows.filter(r=>r.s===s);const g={n:R.length,sold:0,ok:0,track:0,paid:0,pay:0,est:0,rows:R};
 R.forEach(r=>{if(r.sold)g.sold++;if(r.met)g.ok++;if(r.track)g.track++;if(r.paid)g.paid++;g.pay+=r.pay;g.est+=r.o.eG||0;});
 if(!personOn()&&s.capped!=null)g.pay=s.pay;g.st=status(s,g);return g;}
function schemesF(rows){const set=new Set(rows.map(r=>r.s));return L.filter(s=>inS(s)&&(F.A==='all'||s.A===F.A)&&(F.T==='all'||s.type===F.T)&&(set.has(s)||(!personOn()&&s.n===0)))
 .sort((a,b)=>AS.indexOf(a.A)-AS.indexOf(b.A)||TYPES.indexOf(a.type)-TYPES.indexOf(b.type)||(a.S<b.S?-1:a.S>b.S?1:0)||(a.t0<b.t0?-1:1));}
const hasData=it=>it.codes&&it.codes.some(c=>SCH.has(c));
const ndList=()=>(F.S==='S15')?[]:ITEMS.filter(x=>!hasData(x)&&(F.A==='all'||x.a===F.A)&&(F.T==='all'||x.type===F.T));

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
 const fl=(PROMO.files||[]).map(f=>`<a data-h="${act(()=>dlSrc(f))}" title="Tải file gốc">${esc(f.name)}</a>`).join(' · ');
 $('asof').innerHTML=ASOF?`Số liệu đến <b>${dmy(ASOF)}</b>${META.updated?' · cập nhật '+esc(META.updated):''}<div class="src">${fl}</div>`:'<span class="red">Chưa có số liệu Promotion Online</span>';}
async function dlSrc(f){try{const r=await window.fetch(f.url);if(!r.ok)throw new Error();save(f.name,new Blob([await r.arrayBuffer()]));}catch(e){alert('Không tải được file gốc.');}}

/* ---------- filter bar ---------- */
function people(){const R=ROWS.filter(inS);const ss=new Map(),sr=new Map();let none=0;const noneO=new Set();
 R.forEach(r=>{if(!r.ss){none++;noneO.add(r.oid);return;}const k=r.ss;if(!ss.has(k))ss.set(k,{S:r.S,n:0});ss.get(k).n++;
  if(!F.ss||F.ss===r.ss){const q=r.ss+'|'+r.sr;if(!sr.has(q))sr.set(q,{ss:r.ss,sr:r.sr,n:0});sr.get(q).n++;}});
 return {ss,sr,none,noneO};}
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
 $('fA').innerHTML=['all',...AS].map(k=>`<button type="button" class="chip ${F.A===k?'on':''}" data-h="${act(()=>{F.A=k;P={mode:'scheme'};render();})}">${k==='all'?'Tất cả':k}</button>`).join('');
 $('fT').innerHTML=['all',...TYPES].map(k=>`<button type="button" class="chip ${F.T===k?'on':''}" data-h="${act(()=>{F.T=k;P={mode:'scheme'};render();})}">${k==='all'?'Tất cả':k}</button>`).join('');}

/* ---------- danh sách outlet (khung phải) ---------- */
function rowStatus(r){const s=r.s,o=r.o;if(s.type==='Display')return o.okAll?'Đạt':!o.met?(o.aQ>0?'Chưa đủ két':'Chưa bán'):o.phPast?'Đúng tiến độ':'Thiếu ảnh';
 if(s.type==='Sell-out')return r.met?'Đủ estimate':r.pay>0?'Có chi một phần':o.aQ>0?'Bán chưa đủ 1 suất':'Chưa bán';
 return r.met?'Đạt':o.aQ>0?'Chưa đạt':'Chưa bán';}
function missTxt(r){const s=r.s,o=r.o;const k=Math.max(0,(o.eQ||0)-(o.aQ||0));const out=[];if(k>0)out.push('thiếu '+vn(k)+' két');
 if(s.type==='Display'){const ph=(s.span||[]).filter(m=>!(o.phM||[]).includes(m));if(ph.length)out.push('ảnh '+ph.map(m=>'T'+(+m.slice(5,7))).join(', '));}
 if(s.type==='Sell-out'&&!r.met&&!k)out.push('thiếu '+vn((o.eG||0)-(o.aG||0))+' '+s.unit);
 return out.length?out.join(' · '):'–';}
const OCOLS=[
 {k:'oid',l:'Mã outlet'},{k:'name',l:'Outlet',x:r=>r.o.name},{k:'S',l:'S'},{k:'ss',l:'SS/SE',x:r=>r.ss||'Chưa gắn'},{k:'sr',l:'SR/DSM',x:r=>r.sr||'Chưa gắn'},
 {k:'dist',l:'NPP',x:r=>r.o.dist},{k:'code',l:'Code',x:r=>r.s.code},{k:'sch',l:'Scheme',x:r=>r.s.name},{k:'type',l:'Loại',x:r=>r.s.type},{k:'A',l:'4A',x:r=>r.s.A},
 {k:'eS',l:'Estimate (chuỗi)',x:r=>r.o.eS},{k:'eQ',l:'Estimate két',x:r=>r.o.eQ},{k:'aS',l:'Actual (chuỗi)',x:r=>r.o.aS},{k:'aQ',l:'Actual két',x:r=>r.o.aQ},
 {k:'eG',l:'Estimate chi/quà',x:r=>r.o.eG},{k:'pay',l:'Chi theo luật',x:r=>r.pay},{k:'unit',l:'Đơn vị',x:r=>r.s.unit},{k:'sys',l:'Hệ thống tính',x:r=>r.o.sys},
 {k:'ph',l:'Tháng có ảnh X',x:r=>(r.o.phM||[]).join(', ')},{k:'miss',l:'Còn thiếu',x:r=>missTxt(r)},{k:'st',l:'Trạng thái',x:r=>rowStatus(r)},{k:'pdoc',l:'Payment Doc.',x:r=>r.o.pdoc}];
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
 {k:'k',l:'Két',num:1,v:r=>r.o.aQ,h:r=>`${vn(r.o.aQ)}<span class="mute">/${vn(r.o.eQ)}</span>`},
 {k:'pay',l:'Chi',num:1,v:r=>r.pay,h:r=>r.pay?esc(qty(r.pay,r.s.unit)):'<span class="mute">0</span>'},
 {k:'st',l:'Trạng thái',sel:1,v:r=>rowStatus(r),sub:r=>missTxt(r)}];

/* ---------- TAB 1 ---------- */
function unitsLine(list){const m=new Map();list.forEach(([u,v])=>{if(u==='đ')return;m.set(u,(m.get(u)||0)+v);});return [...m.entries()].filter(x=>x[1]>0).map(([u,v])=>vn(v)+' '+u).join(' · ');}
function budgetOfScheme(s){const g=BUDG.find(b=>b.codes.includes(s.code));if(g)return {key:'B:'+g.id,cap:g.money,unit:'đ',name:g.name};
 if(s.unit==='đ'&&s.budget&&s.budget.money)return {key:'S:'+s.code,cap:s.budget.money,unit:'đ'};
 if(s.unit!=='đ'&&s.budget&&s.budget.pax)return {key:'S:'+s.code,cap:s.budget.pax,unit:s.unit};return null;}
function r1(rows,list){
 const uo=new Set(rows.map(r=>r.oid)).size,n=rows.length,ok=rows.filter(r=>r.met).length;
 const G=new Map(list.map(s=>[s,aggOf(s,rows)]));
 const payU=new Map();list.forEach(s=>payU.set(s.unit,(payU.get(s.unit)||0)+G.get(s).pay));
 const dPay=payU.get('đ')||0;const others=unitsLine([...payU.entries()]);
 // budget theo đ: chỉ scheme có budget
 const caps=new Map();let bPay=0;list.filter(s=>s.unit==='đ').forEach(s=>{const b=budgetOfScheme(s);if(!b)return;caps.set(b.key,b.cap);bPay+=G.get(s).pay;});
 const bud=[...caps.values()].reduce((a,b)=>a+b,0);
 // tuần trước
 let dl='tuần trước: chưa có';const dlt=(cur,prev,f)=>{const d=cur-prev;return `tuần trước: <span class="${d>=0?'up':'dn'}">${d>=0?'▲':'▼'} ${f(Math.abs(d))}</span>`;};
 let pv=null;if(PREV){const PR=PROWS.filter(r=>(F.S==='all'||r.S===F.S)&&inP(r)&&(F.A==='all'||r.A===F.A)&&(F.T==='all'||r.type===F.T));
  pv={uo:new Set(PR.map(r=>r.oid)).size,ok:PR.filter(r=>r.met).length,pay:PR.filter(r=>r.unit==='đ').reduce((a,r)=>a+r.pay,0)};}
 const open=(t,R)=>act(()=>openList(t,R));
 const lines=budgetLines(list,G);
 $('r1').innerHTML=`
  <div class="card kpi" data-h="${open('Outlet tham gia',rows)}" style="cursor:pointer"><div class="klab">Outlet tham gia</div><div class="kbig link">${vn(uo)}</div>
   <div class="ksub">${vn(n)} lượt · ${list.filter(s=>s.n).length} scheme có số</div><div class="delta">${pv?dlt(uo,pv.uo,vn):dl}</div></div>
  <div class="card kpi"><div class="klab">Lượt đạt</div><div class="kbig"><span class="link" data-h="${open('Lượt đạt',rows.filter(r=>r.met))}">${vn(ok)}</span> <small>${n?pct(ok/n):'–'}</small></div>
   <span class="meter" style="height:6px"><i style="width:${n?ok/n*100:0}%"></i></span><div class="delta">${pv?dlt(ok,pv.ok,vn):dl}</div></div>
  <div class="card kpi"><div class="klab">Chi theo luật · đ</div><div class="kbig"><span class="link" data-h="${open('Outlet được chi',rows.filter(r=>r.pay>0))}">${dPay>=1e6?d1(dPay/1e6)+'<small> tr</small>':vn(dPay)+'<small> đ</small>'}</span></div>
   <div class="ksub wrap" style="font-size:11px">${others?'+ '+esc(others):'không có quà khác'}</div><div class="delta">${pv?dlt(dPay,pv.pay,money):dl}</div></div>
  <div class="card kpi"><div class="klab">% dùng budget (đ)</div><div class="kbig">${bud?pct(bPay/bud):'<span class="gry" style="font-size:20px">không có budget</span>'}</div>
   <div class="ksub">${bud?'đã chi '+money(bPay)+' / '+money(bud):'chỉ tính scheme trả tiền có budget'}</div><div class="delta">${personOn()&&bud?'phần người đang lọc / cả scheme':'chỉ tính scheme trả tiền'}</div></div>
  <div class="card">
   <div class="hrow"><h3>Chi theo 4A so với budget</h3><div class="legend"><span class="lk"><i class="sw" style="background:var(--green)"></i>chi</span><span class="lk"><i class="sw" style="background:var(--g100)"></i>budget</span><span class="lk"><i class="sw" style="width:3px;height:12px;background:var(--blue)"></i>t.gian</span></div></div>
   <div class="bud">${lines||'<div class="mute" style="padding:18px 0">Không có scheme trong bộ lọc này</div>'}</div></div>`;}
function budgetLines(list,G){const by=new Map();
 list.forEach(s=>{const k=s.A+'|'+s.unit;if(!by.has(k))by.set(k,{A:s.A,unit:s.unit,pay:0,payB:0,caps:new Map(),ss:[],tw:0,n:0});const x=by.get(k);const g=G.get(s);
  x.pay+=g.pay;x.ss.push(s);x.tw+=(s.tPct||0)*(g.n||0);x.n+=g.n||0;const b=budgetOfScheme(s);if(b){x.caps.set(b.key,b.cap);x.payB+=g.pay;}});
 const L2=[...by.values()].sort((a,b)=>AS.indexOf(a.A)-AS.indexOf(b.A)||(a.unit==='đ'?-1:b.unit==='đ'?1:a.unit.localeCompare(b.unit)));
 return L2.map(x=>{const cap=[...x.caps.values()].reduce((a,b)=>a+b,0);const T=x.n?x.tw/x.n:null;
  const lab=`<span class="n">${x.A} <span>${esc(x.unit)}</span></span>`;
  const t=tip(`<b>${x.A} ${A_NAME[x.A]} · ${esc(x.unit)}</b><div>${x.ss.map(s=>esc(s.name)+' ('+s.S+')').join(', ')}</div>${cap?`<div>${esc(qty(x.payB,x.unit))} / ${esc(qty(cap,x.unit))}</div>`:''}${T!=null?`<div style="color:var(--blue)">${pct(T)} thời gian đã qua</div>`:''}${x.payB<x.pay?`<div class="mute">${esc(qty(x.pay-x.payB,x.unit))} thuộc scheme không có budget</div>`:''}`);
  if(!cap)return `<div class="bA" data-tt="${t}">${lab}<span class="gry" style="font-size:10.5px;white-space:nowrap">không có budget</span><span class="v"><b>${esc(qty(x.pay,x.unit))}</b></span><span class="p mute">–</span></div>`;
  return `<div class="bA" data-tt="${t}">${lab}<span class="meter"><i style="width:${Math.min(100,x.payB/cap*100)}%"></i>${T!=null?`<span class="tm" style="left:calc(${T*100}% - 1px)"></span>`:''}</span>
   <span class="v tnum"><b>${esc(qty(x.payB,x.unit).replace(/ (tr|tỷ) đ$/,' $1'))}</b> <span class="mute">/ ${esc(qty(cap,x.unit))}</span></span><span class="p tnum">${pct(x.payB/cap)}</span></div>`;}).join('');}

const FUNC=['#EDF1EE','#ABD8BA','#0B8137','#05541F'];
function funnel(s,g,w){w=w||214;const sc=v=>g.n?v/g.n*w:0;const okv=s.type==='Display'?g.ok:g.ok;
 const t=tip(`<b>${esc(s.name)}</b><div>Tham gia ${vn(g.n)} · phát sinh ${vn(g.sold)} · đạt ${vn(okv)} · đã trả ${vn(g.paid)}</div>${s.type==='Display'?`<div>Đúng tiến độ ảnh ${vn(g.track)}</div>`:''}<div class="mute">đã trả = có Payment Doc.</div>`);
 return `<svg width="${w}" height="20" data-tt="${t}"><rect x="0" y="4" width="${w}" height="12" rx="3" fill="${FUNC[0]}"/>${g.sold?`<rect x="0" y="4" width="${sc(g.sold)}" height="12" rx="3" fill="${FUNC[1]}"/>`:''}${okv?`<rect x="0" y="4" width="${sc(okv)}" height="12" rx="3" fill="${FUNC[2]}"/>`:''}${g.paid?`<rect x="0" y="4" width="${sc(g.paid)}" height="12" rx="3" fill="${FUNC[3]}"/>`:''}
  ${[g.sold,okv,g.paid].filter(v=>v>0&&v<g.n).map(v=>`<rect x="${sc(v)}" y="4" width="2" height="12" fill="#fff"/>`).join('')}</svg>`;}
const AX0=L.reduce((a,s)=>s.t0&&(!a||s.t0<a)?s.t0:a,null),AX1=L.reduce((a,s)=>s.t1&&(!a||s.t1>a)?s.t1:a,null);
function gantt(s,g,w){w=w||214;if(!AX0||!AX1||!s.t0||!s.t1)return '<span class="red">Chưa đọc được timing</span>';const a=Date.parse(AX0),b=Date.parse(AX1)+864e5;const x=d=>(Date.parse(d)-a)/(b-a)*w;
 const k=g.st;const t=tip(`<b>${esc(s.name)}</b><div>${ddmm(s.t0)} → ${ddmm(s.t1)} · ${s.ended?'đã kết thúc':'còn '+s.daysLeft+' ngày'}</div>`);
 return `<svg width="${w}" height="20" data-tt="${t}"><rect x="0" y="9" width="${w}" height="2" fill="#EDF1EE"/><rect x="${x(s.t0)}" y="4" width="${Math.max(2,x(s.t1)+w/((b-a)/864e5)-x(s.t0))}" height="12" rx="3" fill="${k==='done'?'#D5DCD8':ST[k].c}"/>
  ${ASOF?`<rect x="${x(ASOF)+w/((b-a)/864e5)-0.75}" y="0" width="1.5" height="20" fill="#0A84CF"/>`:''}</svg>`;}
function tree(rows,list){const nd=ndList();
 const head=F.view==='fun'?`<div class="legend"><span class="lk"><i class="sw" style="background:${FUNC[0]};border:1px solid var(--line)"></i>tham gia</span><span class="lk"><i class="sw" style="background:${FUNC[1]}"></i>phát sinh</span><span class="lk"><i class="sw" style="background:${FUNC[2]}"></i>đạt</span><span class="lk"><i class="sw" style="background:${FUNC[3]}"></i>đã trả</span></div>`
  :`<div class="legend"><span class="lk"><i class="sw" style="width:2px;height:12px;background:var(--blue)"></i>ngày số liệu ${ddmm(ASOF)}</span><span>${AX0?ddmm(AX0)+' → '+ddmm(AX1):''}</span></div>`;
 let h=`<div class="hrow"><h3>Cây 4A</h3>${head}<div class="seg" style="transform:scale(.9);transform-origin:right"><button type="button" class="${F.view==='fun'?'on':''}" data-h="${act(()=>{F.view='fun';render();})}">Phễu</button><button type="button" class="${F.view==='gantt'?'on':''}" data-h="${act(()=>{F.view='gantt';render();})}">Lịch</button></div></div>
  <div class="hd"><span></span><span>Scheme</span><span>${F.view==='fun'?'Outlet':'Thời gian'}</span><span style="text-align:right">Đạt</span><span style="text-align:right">Chi theo luật</span></div><div class="tb">`;
 let any=false;
 AS.filter(a=>F.A==='all'||F.A===a).forEach(a=>{const Ls=list.filter(s=>s.A===a),N=nd.filter(x=>x.a===a);
  if(!Ls.length&&!N.length&&a!=='A2'&&F.A==='all'&&F.S==='S15')return;
  any=any||Ls.length>0;
  const G=Ls.map(s=>aggOf(s,rows));const o=G.reduce((x,g)=>x+g.n,0),d=G.reduce((x,g)=>x+g.ok,0);
  const cnt={risk:0,slow:0};G.forEach(g=>{if(cnt[g.st]!=null)cnt[g.st]++;});
  h+=`<div class="ah"><span class="a" style="${Ls.length?'':'color:var(--ink-3)'}">${a}</span><span class="an">${A_NAME[a]}</span><span class="sum">${Ls.length?`<span>${Ls.length} scheme · đạt <b style="color:var(--ink)">${pct(o?d/o:0)}</b></span>${cnt.risk?`<span class="lk">${ico('risk')}${cnt.risk}</span>`:''}${cnt.slow?`<span class="lk">${ico('slow')}${cnt.slow}</span>`:''}`:''}
   ${N.length?`<span class="red">${N.length} chưa có dữ liệu</span>`:''}${!Ls.length&&!N.length?(a==='A2'?'<span class="red">Chưa có scheme có dữ liệu</span>':'<span class="gry">không có scheme</span>'):''}</span></div>`;
  Ls.forEach((s,i)=>{const g=G[i];
   h+=`<div class="sr ${F.sel===s.code?'on':''}" data-h="${act(()=>{F.sel=s.code;P={mode:'scheme'};render();})}">${ico(g.st)}
    <span class="nm" title="${esc(short(s.kind))}">${esc(s.name)}<span class="ty">${s.type}${F.S==='all'?' · '+s.S:''}</span></span>
    ${F.view==='fun'?funnel(s,g):gantt(s,g)}
    <span class="tnum" style="text-align:right;white-space:nowrap"><b class="link" data-h="${act(e=>{e.stopPropagation();F.sel=s.code;openList(s.name+' · đạt',g.rows.filter(r=>r.met));})}">${vn(g.ok)}</b><span class="mute">/</span><span class="link mute" data-h="${act(e=>{e.stopPropagation();F.sel=s.code;openList(s.name+' · tham gia',g.rows);})}">${vn(g.n)}</span></span>
    <span class="tnum" style="text-align:right;white-space:nowrap">${esc(qty(g.pay,s.unit))}${s.capped!=null&&!personOn()?' <span class="red" title="Đã chặn ở trần budget">trần</span>':''}</span></div>`;});
  if(N.length)h+=`<div class="ndr" data-h="${act(()=>{P={mode:'nodata',a};drawPanel();})}"><span class="red" style="flex:none">Chưa có dữ liệu:</span><span class="names">${N.map(x=>esc(x.name)).join(' · ')}</span></div>`;});
 if(!any&&!nd.length)h+='<div class="empty">Không có scheme nào khớp bộ lọc</div>';
 $('tree').innerHTML=h+'</div>';}
function scatter(rows,list){const W=352,Hh=196,m={l:34,r:8,t:8,b:26},pw=W-m.l-m.r,ph=Hh-m.t-m.b;const X=v=>m.l+v*pw,Y=v=>m.t+(1-v)*ph;
 const pts=list.map(s=>{const g=aggOf(s,rows);return {s,g,x:s.tPct||0,y:g.n?(s.type==='Display'?g.track:g.ok)/g.n:0,k:g.st};}).filter(p=>p.g.n);
 const run=pts.filter(p=>p.k!=='done'&&p.k!=='grey');const below=run.filter(p=>p.k==='risk'||p.k==='slow').length;
 const poly=k=>`${X(0)},${Y(0)} ${X(1)},${Y(0)} ${X(1)},${Y(k)}`;const sel=pts.find(p=>p.s.code===F.sel);
 $('scatter').innerHTML=`<div class="hrow"><h3>Nhịp scheme <span class="sub">${below}/${run.length} dưới đường</span></h3>
  <div class="legend"><span class="lk"><i class="sw" style="background:var(--red-50);border:1px solid #F6C9CB"></i>nguy cơ</span><span class="lk"><i class="sw" style="background:var(--amber-50);border:1px solid #F5DFAE"></i>chậm</span></div></div>
  <svg width="${W}" height="${Hh}" style="display:block;margin-top:4px" role="img" aria-label="% outlet đạt so với % thời gian đã qua">
   <polygon points="${poly(.9)}" fill="#FEF5E0"/><polygon points="${poly(.6)}" fill="#FDECEC"/>
   ${[0,.5,1].map(v=>`<line x1="${X(0)}" x2="${X(1)}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E2E8E4"/><text x="${m.l-6}" y="${Y(v)+3.5}" text-anchor="end" font-size="10" fill="#8A968F">${v*100}%</text>`).join('')}
   ${[0,.5,1].map(v=>`<text x="${X(v)}" y="${Hh-12}" text-anchor="${v===0?'start':v===1?'end':'middle'}" font-size="10" fill="#8A968F">${v*100}%</text>`).join('')}
   <text x="${X(.5)}" y="${Hh-1}" text-anchor="middle" font-size="10" fill="#5B6B62">% thời gian đã qua →</text>
   <text transform="translate(9 ${Y(.5)}) rotate(-90)" text-anchor="middle" font-size="10" fill="#5B6B62">% outlet đạt →</text>
   <line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="#5B6B62" stroke-width="1"/>
   <text x="${X(.6)}" y="${Y(.66)}" font-size="10" fill="#5B6B62" transform="rotate(-${Math.atan(ph/pw)*180/Math.PI} ${X(.6)} ${Y(.66)})">đúng nhịp</text>
   ${pts.map(p=>{const t=tip(`<b>${esc(p.s.name)}</b> <span class="mute">${p.s.S}</span><div>${pct(p.y)} ${p.s.type==='Display'?'đúng tiến độ':'outlet đạt'} · <span style="color:var(--blue);font-weight:600">${pct(p.x)} thời gian</span></div><div>${ST[p.k].n}</div>`);
    return `<g data-tt="${t}" data-h="${act(()=>{F.sel=p.s.code;P={mode:'scheme'};render();})}" style="cursor:pointer"><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="12" fill="#fff" fill-opacity="0"/><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.s.code===F.sel?7:5}" fill="${ST[p.k].c}" stroke="#fff" stroke-width="2"/></g>`;}).join('')}
   ${sel?`<text x="${sel.x>.6?X(sel.x)-10:X(sel.x)+10}" y="${Y(sel.y)-9}" text-anchor="${sel.x>.6?'end':'start'}" font-size="11" font-weight="700" fill="#14201A" stroke="#fff" stroke-width="3" paint-order="stroke">${esc(sel.s.name)}</text>`:''}
  </svg>`;}
const HEAT=['#D5ECDD','#ABD8BA','#77BE90','#3FA066','#076B2D'];
const heatC=p=>p<.2?[HEAT[0],'#14201A']:p<.4?[HEAT[1],'#14201A']:p<.6?[HEAT[2],'#14201A']:p<.8?[HEAT[3],'#14201A']:[HEAT[4],'#fff'];
function heat(rows,list){const bySR=!!F.ss&&F.ss!=='__none';const key=r=>bySR?r.sr:r.ss;
 const cols=[...new Set(rows.map(key))].filter(Boolean).sort((a,b)=>rows.filter(r=>key(r)===b).length-rows.filter(r=>key(r)===a).length);
 const hasNone=rows.some(r=>!key(r));const C2=cols.concat(hasNone?['']:[]);
 const L2=list.filter(s=>rows.some(r=>r.s===s));
 if(!L2.length||!C2.length){$('heat').innerHTML=`<h3>% đạt theo ${bySR?'SR':'SS'}</h3><div style="padding:30px 0;text-align:center" class="mute">Không có số cho bộ lọc này</div>`;return;}
 const cw=Math.max(34,Math.floor((352-112-C2.length*2)/C2.length));
 let h=`<div class="hrow"><h3>% đạt theo ${bySR?'SR/DSM':'SS/SE'} <span class="sub">${bySR?esc(F.ss):''}</span></h3><div class="scale">0%${HEAT.map(c=>`<i style="background:${c}"></i>`).join('')}100%</div></div>
  <div class="hmw"><div class="hm" style="grid-template-columns:112px repeat(${C2.length},${cw}px)"><span class="ch" style="left:0;z-index:2"></span>${C2.map(c=>`<span class="ch${bySR?' w2':''}" title="${esc(c||'Chưa gắn')}" style="${c?'':'color:var(--red-text)'}">${esc(c?(bySR?c:/\s/.test(c)&&!/\(/.test(c)?lastName(c):c):'Chưa gắn')}</span>`).join('')}`;
 L2.forEach(s=>{h+=`<div class="rh" title="${esc(s.name)} · ${s.S}">${esc(s.name)}</div>`;
  C2.forEach(c=>{const R=rows.filter(r=>r.s===s&&key(r)===c);if(!R.length){h+='<div class="hc empty">·</div>';return;}
   const ok=R.filter(r=>r.met).length,p=ok/R.length;const t=tip(`<b>${ok}/${R.length} outlet đạt</b><div>${pct(p)} · ${esc(s.name)}</div><div class="mute">${esc(c||'Chưa gắn SS/SR')}</div>`);
   const go=act(()=>{F.sel=s.code;openList(s.name+' · '+(c||'Chưa gắn'),R);});
   if(!c)h+=`<div class="hc" data-tt="${t}" data-h="${go}" style="background:#fff;color:var(--red-text);box-shadow:inset 0 0 0 1.5px #E40613">${R.length} ol</div>`;
   else{const [bg,fg]=heatC(p);h+=`<div class="hc" data-tt="${t}" data-h="${go}" style="background:${bg};color:${fg}">${Math.round(p*100)}</div>`;}});});
 $('heat').innerHTML=h+'</div></div>';}

/* ---------- khung phải ---------- */
function drawPanel(){const el=$('panel');H_panel=[];
 if(P.mode==='list'){el.innerHTML=`<div><div class="crumb">${esc(P.crumb||'Danh sách outlet')}</div><div class="ptitle" style="margin-top:4px">${esc(P.title)}</div></div>`;
  const multi=new Set(P.rows.map(r=>r.s)).size>1;table(el,listCols(multi),P.rows,{name:P.title,xcols:OCOLS});
  const f=document.createElement('div');f.className='pfoot';f.innerHTML=`<button type="button" class="btn sec" data-h="${act(()=>{P=P.back&&P.back.mode!=='list'?P.back:{mode:'scheme'};drawPanel();})}">‹ Quay lại</button>`;el.appendChild(f);return;}
 if(P.mode==='nodata'){const Ls=ndList().filter(x=>!P.a||x.a===P.a);
  el.innerHTML=`<div><div class="crumb">Kế hoạch WR S27 › chưa có dữ liệu</div><div class="ptitle red" style="margin-top:4px">${Ls.length} scheme chưa có dữ liệu promotion online</div></div>
   <div class="ndl">${AS.map(a=>{const G=Ls.filter(x=>x.a===a);return G.length?`<div class="g">${a} · ${A_NAME[a]}<span>${G.length}</span></div>${G.map(x=>`<div class="it"><span class="nm">${esc(x.name)}${x.codes.length?' <span class="mute" style="font-weight:400">#'+x.codes.join(', #')+'</span>':''}</span><span class="ty2">${x.type}${x.owner?' · '+esc(x.owner):''}</span></div>`).join('')}`:'';}).join('')}</div>
   <p class="cap">Nguồn: kế hoạch WR (wr_plan) và danh sách chương trình. Khi file export có code của scheme, scheme tự chuyển sang có số.</p>
   <div class="pfoot"><button type="button" class="btn sec" data-h="${act(()=>{P={mode:'scheme'};drawPanel();})}">‹ Quay lại</button><button type="button" class="btn pri" data-h="${act(()=>exportX('ke-hoach-chua-co-du-lieu',[{l:'4A',k:'a'},{l:'Scheme',k:'name'},{l:'Loại',k:'type'},{l:'Code',x:r=>r.codes.join(', ')},{l:'Owner',k:'owner'},{l:'Nguồn',k:'src'}],Ls))}">Tải danh sách</button></div>`;return;}
 const rows=rowsF();const list=schemesF(rows);const s=list.find(x=>x.code===F.sel)||list.find(x=>aggOf(x,rows).n)||list[0];
 if(!s){el.innerHTML='<div class="mute">Không có scheme nào khớp bộ lọc</div>';return;}
 F.sel=s.code;const g=aggOf(s,rows);const k=g.st;
 const near=g.rows.filter(r=>!r.met).sort((a,b)=>b.g.p-a.g.p||(a.g.k-b.g.k)).slice(0,5);
 const capTxt=(()=>{const b=budgetOfScheme(s);if(b&&b.name){const grp=BUDG.find(x=>'B:'+x.id===b.key);const gp=L.filter(z=>grp.codes.includes(z.code)).reduce((a,z)=>a+z.pay,0);return `Nhóm ${esc(b.name)}: ${esc(qty(gp,'đ'))} / ${esc(qty(b.cap,'đ'))} (${pct(gp/b.cap)})`;}
  if(b)return `${esc(qty(personOn()?g.pay:s.pay,b.unit))} / ${esc(qty(b.cap,b.unit))} (${pct((personOn()?g.pay:s.pay)/b.cap)})`;
  if(s.budget&&s.budget.outlet)return `<span class="gry">không có budget</span> · allocation ${vn(s.budget.outlet)} outlet (đang ${vn(s.n)})`;return '<span class="gry">không có budget</span>';})();
 const fileTxt=(PROMO.files||[]).find(f=>f.name===s.file);
 el.innerHTML=`<div><div class="crumb">${s.S} › ${s.A} ${A_NAME[s.A]} › ${s.type}${s.aGuess?' <span class="red">(4A tạm xếp)</span>':''}</div>
   <div class="ptitle" style="margin-top:4px">${esc(s.name)} <span class="mute" style="font-size:13px;font-weight:600">${s.S}</span></div>
   <div class="pchips"><span class="st ${k}">${ico(k)}${ST[k].n}</span><span class="pc">#${esc(s.code)}</span><span class="pc">${ddmm(s.t0)} → ${ddmm(s.t1)}</span><span class="pc">${s.ended?'đã kết thúc':s.daysLeft!=null?'còn '+s.daysLeft+' ngày':'–'}</span>${personOn()?`<span class="pc">${esc(F.sr||(F.ss==='__none'?'Chưa gắn':F.ss))}</span>`:''}</div></div>
  <dl class="kv"><dt>Promotion kind</dt><dd>${esc(s.kind)}</dd><dt>Objective</dt><dd>${s.objective&&s.objective.length>2?esc(s.objective):'<span class="red">Trống (file ghi "'+esc(s.objective)+'")</span>'}</dd><dt>Budget</dt><dd>${capTxt}</dd><dt>Số liệu</dt><dd>${dmy(s.asOf)} · ${fileTxt?`<a class="link" data-h="${act(()=>dlSrc(fileTxt))}">${esc(s.file)}</a>`:esc(s.file)}</dd></dl>
  <div class="pst">
   <div><b class="link" data-h="${act(()=>openList(s.name+' · tham gia',g.rows))}">${vn(g.n)}</b><span>tham gia</span></div>
   <div><b class="link" data-h="${act(()=>openList(s.name+' · đạt',g.rows.filter(r=>r.met)))}">${vn(g.ok)}</b><span>đạt · ${pct(g.n?g.ok/g.n:0)}</span></div>
   <div><b style="color:var(--blue)">${pct(s.tPct)}</b><span>thời gian</span></div>
   <div><b class="tnum" title="${esc(qty(g.pay,s.unit))}">${s.unit==='đ'?(g.pay>=1e6?d1(g.pay/1e6)+'tr':vn(g.pay)):vn(g.pay)}</b><span>${s.unit==='đ'?'đ':esc(s.unit)} · ${pct(g.est?g.pay/g.est:0)} est.</span></div></div>
  ${s.type==='Display'?`<div class="legend" style="gap:14px;flex-wrap:wrap"><span>Đủ két <b class="link" style="color:var(--ink)" data-h="${act(()=>openList(s.name+' · đủ két',g.rows.filter(r=>r.o.met)))}">${vn(g.rows.filter(r=>r.o.met).length)}</b>/${vn(g.n)}</span><span>Đúng tiến độ ảnh <b class="link" style="color:var(--ink)" data-h="${act(()=>openList(s.name+' · đúng tiến độ',g.rows.filter(r=>r.track)))}">${vn(g.track)}</b>/${vn(g.n)}</span><span>Cần ${s.phNeed} ảnh: ${(s.span||[]).map(m=>'T'+(+m.slice(5,7))).join(', ')}</span></div>`:''}
  ${!personOn()?`<div class="cap">Hệ thống tính: <b>${esc(qty(s.sys,s.unit))}</b> · chi theo luật: <b>${esc(qty(s.pay,s.unit))}</b>${s.capped!=null?' <span class="red">(đã chặn ở trần '+esc(qty(s.capped,s.unit))+')</span>':''}</div>`:''}
  <div style="flex:none"><div class="sec-t"><span>OUTLET SẮP ĐẠT · chốt tuần này</span><span class="mute" style="font-weight:500">${vn(g.n-g.ok)} chưa đạt</span></div>
   ${near.length?near.map(r=>`<div class="ol"><div style="min-width:0"><div class="on1" title="${esc(r.o.name)}">${esc(r.o.name)}</div><div class="on2" title="${esc(r.sr)}">${esc(r.ss||'Chưa gắn SS')}${r.sr?' · '+esc(r.sr):''} · ${esc(r.oid)}</div></div>
    <span class="meter" style="height:7px"><i style="width:${Math.round(r.g.p*100)}%"></i></span><span class="miss">${esc(missTxt(r))}</span></div>`).join(''):'<div class="mute" style="padding:8px 0">Mọi outlet đã đạt</div>'}</div>
  <div class="pfoot"><button type="button" class="btn sec" data-h="${act(()=>openList(s.name+' · tham gia',g.rows))}">Xem ${vn(g.n)} outlet</button><button type="button" class="btn pri" data-h="${act(()=>exportX(s.code+' '+s.name,OCOLS,g.rows))}">Tải Excel</button></div>`;}
let H_panel=[];

/* ---------- TAB 2 · Issues ---------- */
const LV=[{n:'Cao',k:'risk'},{n:'Trung',k:'slow'},{n:'Thấp',k:'grey'}];
function issueModel(){const rows=rowsF();const list=schemesF(rows);const codes=new Set(list.map(s=>s.code));
 const sc=list.map(s=>({s,g:aggOf(s,rows)}));
 const exp=sc.filter(x=>x.g.n&&x.g.st==='risk');
 const picR=rows.filter(r=>r.type==='Display'&&((r.o.met&&!r.o.phPast)||(r.o.phN>r.o.phX)||(r.o.phOut>0)));
 const picA=picR.filter(r=>r.o.met&&!r.o.phPast).length,picB=picR.filter(r=>r.o.phN>r.o.phX||r.o.phOut>0).length;
 const overI=[];list.forEach(s=>{const g=aggOf(s,rows);const b=s.budget||{};
  if(s.capped!=null)overI.push({S:s.S,code:s.code,sch:s.name,msg:'Tổng chi '+qty(s.payRaw,s.unit)+' vượt trần '+qty(s.capped,s.unit)+' · đã chặn'});
  const capO=b.outlet||(b.pax&&/1\s*pax\s*\/\s*outlet/i.test(s.objective)?b.pax:null);
  if(capO&&s.n>capO)overI.push({S:s.S,code:s.code,sch:s.name,msg:'Tham gia '+vn(s.n)+' outlet > allocation '+vn(capO)});
  const ov=g.rows.filter(r=>r.type==='Sell-out'&&r.o.sys>r.o.eG);if(ov.length)overI.push({S:s.S,code:s.code,sch:s.name,msg:ov.length+' outlet hệ thống tính vượt estimate · chỉ chi bằng estimate',rows:ov});});
 const dupR=OV.filter(r=>(F.S==='all'||F.S==='S27')&&inP(r));const dupO=new Set(dupR.map(r=>r.oid)).size;
 const nod=ndList();
 const unaR=rows.filter(r=>!r.ss);const unaO=new Set(unaR.map(r=>r.oid)).size;
 const ERRC=['Objective trống','Outlet trống NPP','Ngày trong tên sai','Estimate két = 0','Chưa có chứng từ chi'];
 const errI=ISSC.filter(i=>codes.has(i.code)&&ERRC.includes(i.cat)).map(i=>({S:i.S,code:i.code,sch:(SCH.get(i.code)||{}).name,cat:i.cat,msg:i.msg}));
 list.filter(s=>s.aGuess).forEach(s=>errI.push({S:s.S,code:s.code,sch:s.name,cat:'Chưa xếp 4A',msg:'Scheme mới, đang tạm xếp '+s.A+' theo loại · chọn 4A khi upload'}));
 const errCnt={};errI.forEach(i=>{errCnt[i.cat]=(errCnt[i.cat]||0)+1;});
 const zeroR=rows.filter(r=>!r.sold&&!r.s.ended&&(r.s.tPct||0)>0.5);
 let dropR=null;if(PREV){const pm=new Map(PROWS.filter(r=>r.met).map(r=>[r.code+'|'+r.oid,1]));dropR=rows.filter(r=>!r.met&&pm.has(r.s.code+'|'+r.oid));}
 const potR=GAP.filter(r=>(F.S==='all'||F.S==='S27')&&inP(r));
 const Q=[
  {k:'exp',lv:0,c:exp.length,u:'scheme',t:'Sắp hết hạn, đạt thấp',h:'Nguy cơ: % đạt dưới 60% nhịp thời gian, hoặc còn ≤ 7 ngày mà dưới 80%',own:'SR · SS theo dõi',act:'Đẩy đơn bù',data:exp},
  {k:'drop',lv:0,c:dropR?new Set(dropR.map(r=>r.oid)).size:null,u:'outlet',t:'Rớt từ đạt xuống chưa đạt',h:PREV?'So với số liệu '+dmy(PREV.asOf):'Cần ít nhất 2 lần cập nhật để so',own:'SR · SS',act:'Ghé kiểm tra',rows:dropR||[]},
  {k:'pic',lv:0,c:new Set(picR.map(r=>r.oid)).size,u:'outlet',t:'Display thiếu ảnh / chưa duyệt',h:picA+' đủ két thiếu ảnh tháng đã qua · '+picB+' có ảnh chưa đánh X hoặc ngoài timing',own:'SR chụp · SS duyệt',act:'Nhắc chụp ảnh',rows:picR},
  {k:'over',lv:0,c:overI.length,u:'vấn đề',t:'Vượt budget / allocation',h:overI.length?overI.map(x=>x.sch).filter((v,i,a)=>a.indexOf(v)===i).join(' · '):'Không có',own:'SS → ASM',act:'Xem scheme',items:overI},
  {k:'dup',lv:0,c:dupO,u:'outlet',t:'Trùng promotion',h:vn(dupR.length)+' cặp · cùng logic, cùng SKU, cùng tháng',own:'SS',act:'Chọn 1 scheme',ov:dupR},
  {k:'nod',lv:1,c:F.S==='S15'?0:nod.length,u:'scheme',t:'Kế hoạch chưa có dữ liệu',h:F.S==='S15'?'S15 không có kế hoạch WR riêng':'Có trong kế hoạch WR S27, chưa có trong export',own:'SS hỏi owner',act:'Lấy mã SIS'},
  {k:'una',lv:1,c:unaO,u:'outlet',t:'Chưa gắn SS/SR',h:unaO?'Không có trong danh mục outlet':'Mọi outlet đã có SS/SR',own:'Sales Admin · SS',act:'Bổ sung route',rows:unaR},
  {k:'err',lv:1,c:errI.length,u:'vấn đề',t:'Lỗi dữ liệu export',h:Object.entries(errCnt).map(([k,v])=>v+' × '+k).join(' · ')||'Không có',own:'Người upload',act:'Kiểm file gốc',items:errI},
  {k:'zero',lv:1,c:new Set(zeroR.map(r=>r.oid)).size,u:'outlet',t:'Tham gia nhưng chưa bán',h:'Actual = 0 sau hơn 50% thời gian scheme',own:'SR',act:'Ghé xác nhận',rows:zeroR},
  {k:'pot',lv:2,c:F.S==='S15'?null:potR.length,u:'outlet',t:'Potential chưa mời',h:F.S==='S15'?'Chưa có danh sách potential cho S15':'Gold, Platinum, Silver ≥ 50 thùng chưa có promotion',own:'SS',act:'Xem danh sách',gap:potR}];
 return {Q,nod};}
function issuesTab(){const M=issueModel();const Q=M.Q;
 $('iss-badge').textContent=Q.filter(x=>x.c).length;
 const top=['exp','dup','nod','pot'];
 $('ikpis').innerHTML=top.map(k=>{const x=Q.find(i=>i.k===k);return `<div class="card ik" data-h="${act(()=>{F.issue=k;issuesTab();})}">
  <div class="hrow"><span class="klab">${x.t}</span><span class="st ${LV[x.lv].k}">${ico(LV[x.lv].k)}${LV[x.lv].n}</span></div>
  <div class="kbig ${k==='nod'&&x.c?'red':''}">${x.c==null?'<span class="red" style="font-size:18px">Chưa có số</span>':vn(x.c)} <small>${x.u}</small></div>
  <div class="delta">${esc(x.h).slice(0,60)}${x.h.length>60?'…':''}</div></div>`;}).join('');
 $('queue').innerHTML=`<div class="hrow"><h3>Việc cần xử lý <span class="sub">${Q.length} loại · xếp theo mức</span></h3><span class="legend">bấm một dòng → chi tiết bên phải</span></div>
  <div class="qh"><span style="text-align:right">Số</span><span>Vấn đề</span><span>Ai xử lý</span><span>Δ tuần</span><span>Hành động</span></div><div class="qb">
  ${[0,1,2].map(l=>{const G=Q.filter(x=>x.lv===l);return `<div class="lvl">${ico(LV[l].k)}Mức ${LV[l].n}<span class="cnt">${G.length} loại</span></div>
   ${G.map(x=>`<div class="qi ${F.issue===x.k?'on':''}" data-h="${act(()=>{F.issue=x.k;issuesTab();})}">
    <span class="c">${x.c==null?'<span class="red" style="font-size:11px;letter-spacing:0">Chưa có số</span>':`<span class="${x.c?'link':'mute'}">${vn(x.c)}</span>`}<small>${x.u}</small></span>
    <div style="min-width:0"><div class="t">${x.t}</div><div class="h" title="${esc(x.h)}">${esc(x.h)}</div></div>
    <span class="own">${x.own}</span><span class="mute">${PREV?'':'—'}</span><span><span class="btn sec sm">${x.act}</span></span></div>`).join('')}`;}).join('')}</div>`;
 const nd=M.nod;
 $('ndl').innerHTML=`<div class="hrow"><h3>Kế hoạch chưa có dữ liệu</h3><b class="${nd.length&&F.S!=='S15'?'red':'mute'}" style="font-size:18px">${F.S==='S15'?0:nd.length}</b></div><div class="nb">
  ${F.S==='S15'?'<p class="mute" style="padding:12px 0">S15 không có kế hoạch Winning in Rural riêng</p>':AS.map(a=>{const G=nd.filter(x=>x.a===a);return `<div class="g">${a}${A_NAME[a]?' · '+A_NAME[a]:''}<span>${G.length?G.length+' scheme':''}</span></div>
   ${G.length?G.map(x=>`<div class="it"><span class="nm">${esc(x.name)}</span><span class="ty2">${x.type}</span></div>`).join(''):'<div class="it"><span class="mute">Không có scheme thiếu dữ liệu</span></div>'}`;}).join('')}</div>`;
 issuePanel(Q.find(x=>x.k===F.issue)||Q[0]);}
function issuePanel(x){const el=$('ipanel');
 const head=`<div><div class="crumb">Issues › Mức ${LV[x.lv].n}</div><div class="ptitle" style="margin-top:4px">${x.c==null?'':vn(x.c)+' '+x.u+' · '}${esc(x.t)}</div>
  <div class="pchips"><span class="pc">Ai xử lý: ${esc(x.own)}</span><span class="pc">Hành động: ${esc(x.act)}</span></div><p class="cap" style="margin-top:8px">${esc(x.h)}</p></div>`;
 if(x.k==='exp'){const L2=x.data.slice().sort((a,b)=>((a.g.n?(a.s.type==='Display'?a.g.track:a.g.ok)/a.g.n:0)/(a.s.tPct||1))-((b.g.n?(b.s.type==='Display'?b.g.track:b.g.ok)/b.g.n:0)/(b.s.tPct||1)));
  el.innerHTML=head+`<div class="legend"><span class="lk"><i class="sw" style="background:var(--green)"></i>% outlet đạt</span><span class="lk"><i class="sw" style="width:3px;height:12px;background:var(--blue)"></i>% thời gian</span></div>
   <div>${L2.length?L2.map(({s,g})=>{const w=92,p=g.n?(s.type==='Display'?g.track:g.ok)/g.n:0,t=s.tPct||0;const miss=g.rows.filter(r=>!r.met);
    return `<div class="lr" data-h="${act(()=>{F.sel=s.code;F.tab='track';P={mode:'list',title:s.name+' · chưa đạt',rows:miss,back:{mode:'scheme'}};render();})}"><div style="min-width:0"><div class="nm">${esc(s.name)} <span class="ty">${s.S}</span></div><div class="mt">còn ${s.daysLeft} ngày · <b style="color:var(--ink)">${vn(miss.length)}</b> outlet chưa đạt</div></div>
     <svg width="${w}" height="16"><rect y="4" width="${w}" height="8" rx="2" fill="#EDF1EE"/>${p?`<rect y="4" width="${Math.max(4,p*w)}" height="8" rx="2" fill="#0B8137"/>`:''}<rect x="${t*w-1}" y="0" width="2.5" height="16" rx="1" fill="#0A84CF"/></svg>
     <b class="tnum" style="text-align:right">${vn(s.type==='Display'?g.track:g.ok)}<span class="mute" style="font-weight:400">/${vn(g.n)}</span></b></div>`;}).join(''):'<p class="mute">Không có scheme nguy cơ</p>'}</div>
   <p class="cap">Bấm một scheme để mở danh sách outlet chưa đạt ở tab tracking. Display tính theo "đúng tiến độ" (đủ két + đủ ảnh các tháng đã qua).</p>
   <div class="pfoot"><button type="button" class="btn pri" data-h="${act(()=>exportX('outlet-chua-dat-scheme-nguy-co',OCOLS,[].concat(...L2.map(z=>z.g.rows.filter(r=>!r.met)))))}">Tải outlet chưa đạt</button></div>`;return;}
 el.innerHTML=head;
 const host=document.createElement('div');host.style.cssText='display:flex;flex-direction:column;min-height:0;flex:1';el.appendChild(host);
 if(x.rows){if(!x.rows.length){host.innerHTML=`<p class="mute">${x.c==null?esc(x.h):'Không có outlet nào'}</p>`;return;}table(host,listCols(new Set(x.rows.map(r=>r.s)).size>1),x.rows,{name:x.t,xcols:OCOLS});return;}
 if(x.items){if(!x.items.length){host.innerHTML='<p class="mute">Không có vấn đề nào</p>';return;}
  table(host,[{k:'code',l:'Code',sub:r=>r.S},{k:'sch',l:'Scheme',sel:1,sub:r=>r.cat||''},{k:'msg',l:'Chi tiết'}],x.items,{name:x.t});return;}
 if(x.ov){table(host,[{k:'outlet',l:'Outlet',sub:r=>r.oid+' · '+(r.ss||'')+' · '+lastName(r.sr)},{k:'pair',l:'Cặp trùng',sel:1,sub:r=>r.months||''},{k:'logic',l:'Logic',sel:1,sub:r=>r.skus||''}],x.ov,
  {name:'trung-promotion',xcols:[{l:'Mã',k:'oid'},{l:'Outlet',k:'outlet'},{l:'SS',k:'ss'},{l:'SR',k:'sr'},{l:'Logic',k:'logic'},{l:'Chương trình A',k:'prog_a'},{l:'Chương trình B',k:'prog_b'},{l:'SKU trùng',k:'skus'},{l:'Tháng',k:'months'},{l:'Quy tắc',k:'rule'}]});
  host.appendChild(Object.assign(document.createElement('p'),{className:'cap',textContent:'Nguồn: dữ liệu outlet S27 bản trước (T10–T11). Quy tắc: cùng logic, cùng SKU, cùng tháng.'}));return;}
 if(x.gap){if(x.c==null){host.innerHTML='<p class="mute">'+esc(x.h)+'</p>';return;}
  table(host,[{k:'outlet',l:'Outlet',sub:r=>r.oid+' · '+(r.ss||'')+' · '+lastName(r.sr)},{k:'tier',l:'Tier',sel:1},{k:'vol3m',l:'Thùng TB 3T',num:1}],x.gap,
  {name:'potential-chua-moi',xcols:[{l:'Mã',k:'oid'},{l:'Outlet',k:'outlet'},{l:'SS',k:'ss'},{l:'SR',k:'sr'},{l:'Tier',k:'tier'},{l:'Kênh',k:'kenh'},{l:'Thùng TB 3T',k:'vol3m'},{l:'Đang có',k:'hien_co'},{l:'Scheme đề xuất',k:'de_xuat'}]});
  host.appendChild(Object.assign(document.createElement('p'),{className:'cap',textContent:'Nguồn: danh sách potential S27 bản trước (Gold, Platinum, Silver ≥ 50 thùng).'}));return;}
 if(x.k==='nod'){host.innerHTML='<p class="cap">Danh sách ở cột giữa. Khi upload file có code của scheme, scheme tự có số.</p>';return;}}

/* ---------- vẽ ---------- */
function render(){H={};TT={};HN=0;
 header();filters();
 document.querySelectorAll('.pp .tab').forEach(b=>{const on=b.dataset.tab===F.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});
 $('tab-track').hidden=F.tab!=='track';$('tab-issues').hidden=F.tab!=='issues';
 if(F.tab==='track'){const rows=rowsF();const list=schemesF(rows);
  if(!list.find(s=>s.code===F.sel)){const f=list.find(s=>aggOf(s,rows).st==='risk')||list[0];F.sel=f?f.code:null;}
  r1(rows,list);tree(rows,list);scatter(rows,list);heat(rows,list);drawPanel();}
 issuesTab();}
document.querySelectorAll('.pp .tab').forEach(b=>b.addEventListener('click',()=>{F.tab=b.dataset.tab;render();}));
render();
window.WIRapp={F,render,L,ROWS};
}
if(window.PromoCore)start();else window.__wirStart=start;
})();
