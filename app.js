/* app.js · Winning in Rural (2 tab: Winning in rural tracking · Issues). Bản 07/12/2026.
   Số liệu: data.promo (Promotion Online export) tính bằng wir-core.js (window.PromoCore).
   Kế hoạch / issue cũ: data.programs, data.wr_plan, data.gap, data.overlap, data.outlets. */
(function(){
'use strict';
function start(){
const C=window.PromoCore;
const get=k=>{const r=window.dash.data(k);return r&&r.status==='ok'?r.data:null;};
const PROMO=get('promo')||{schemes:[],files:[],map:{}};
const PROGRAMS=get('programs')||[],PLAN=get('wr_plan')||[],GAP=get('gap')||[],OV=get('overlap')||[],OUT=get('outlets')||[];
const OM=new Map(OUT.map(o=>[String(o.oid),o]));
const L=C.computeAll(PROMO);
const ISS=C.issues(L);
const TY=C.TYPES;const TC={'Sell-in':'t-si','Sell-out':'t-so','Display':'t-dp','Khác':'t-kh'};
const sOrder=s=>s;

/* ---------- tiện ích ---------- */
const $=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const vn=n=>n==null||isNaN(n)?'–':Number(n).toLocaleString('vi-VN');
const money=n=>{if(n==null)return '–';const a=Math.abs(n);if(a>=1e9)return (n/1e9).toLocaleString('vi-VN',{maximumFractionDigits:2})+' tỷ';if(a>=1e6)return (n/1e6).toLocaleString('vi-VN',{maximumFractionDigits:1})+' tr';return vn(n);};
const pc=x=>x==null||isNaN(x)?'–':Math.round(x*100)+'%';
const dd=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'–';
const short=k=>String(k||'').replace(/^VA\d+[-_ ]*/,'').replace(/^(LME|TME)[-_ ]*/i,'').replace(/^S\d{2}[-_ ]*/i,'').replace(/^(LME|TME)[-_ ]*/i,'').replace(/^Win+ing Rural[-_ ]*/i,'').replace(/\s*\([^()]*\d{1,2}\/\d{1,2}[^()]*\)\s*/g,' ').replace(/,?\s*(prolong|kéo dài).*$/i,'').replace(/\s+/g,' ').trim();
const unitTxt=(v,u)=>u==='đ'?money(v)+' đ':vn(v)+' '+u;
const fullUnit=(v,u)=>u==='đ'?vn(v)+' đ':vn(v)+' '+u;
function units(list,k){const m=new Map();list.forEach(s=>{m.set(s.unit,(m.get(s.unit)||0)+(s[k]||0));});
 return [...m.entries()].sort((a,b)=>a[0]==='đ'?-1:b[0]==='đ'?1:a[0].localeCompare(b[0]));}
function unitsNode(list,k,cls){const w=$('span','units');units(list,k).forEach(([u,v])=>{const s=$('span',cls||null,unitTxt(v,u));s.title=fullUnit(v,u);w.appendChild(s);});if(!w.childNodes.length)w.textContent='–';return w;}
function bar(x,cls){const b=$('span','bar'+(cls?' '+cls:''));const i=$('i');i.style.width=Math.max(0,Math.min(100,(x||0)*100))+'%';b.appendChild(i);return b;}
async function save(name,data){try{const d=await window.claude.use('downloads');await d.save({filename:name,data});}catch(e){console.error(e);}}
let XLP=null;function loadXLSX(){if(window.XLSX)return Promise.resolve(window.XLSX);if(XLP)return XLP;XLP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='xlsx.full.min.js';s.onload=()=>res(window.XLSX);s.onerror=()=>{XLP=null;rej(new Error('Không tải được bộ Excel'));};document.body.appendChild(s);});return XLP;}
window.WIRloadXLSX=loadXLSX;
async function exportX(name,cols,rows){const X=await loadXLSX();const aoa=[cols.map(c=>c.l)].concat(rows.map(r=>cols.map(c=>{const v=c.x?c.x(r):r[c.k];return v==null?'':v;})));
 const ws=X.utils.aoa_to_sheet(aoa);const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,'Data');const out=X.write(wb,{bookType:'xlsx',type:'array'});
 await save(name.replace(/[\\/:*?"<>|]/g,'-')+'.xlsx',new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));}

/* bảng có lọc từng cột, sắp xếp, xuất Excel */
function table(host,cols,rows,opt){opt=opt||{};const st={f:{},sort:null,dir:1,lim:200};
 const bar0=$('div','dt-bar');const cnt=$('span','dt-cnt');const xb=$('button','xbtn','⤓ Tải Excel');xb.type='button';bar0.append(cnt,xb);
 const w=$('div','dtw');const t=$('table','dtab');const th=$('thead');const h1=$('tr');const h2=$('tr','f');
 cols.forEach(c=>{const h=$('th',c.n?'n':null,c.l);h.title='Bấm để sắp xếp';h.onclick=()=>{st.dir=st.sort===c.k?-st.dir:1;st.sort=c.k;draw();};h1.appendChild(h);
  const f=$('th');const vals=[...new Set(rows.map(r=>txt(c,r)))].filter(v=>v!=='');
  let el;if(!c.n&&vals.length>1&&vals.length<=14){el=$('select');el.appendChild(new Option('Tất cả',''));vals.sort().forEach(v=>el.appendChild(new Option(v,v)));el.onchange=()=>{st.f[c.k]=el.value?{eq:el.value}:null;st.lim=200;draw();};}
  else{el=$('input');el.type='search';el.placeholder=c.n?'>=, <':'Lọc…';el.oninput=()=>{st.f[c.k]=el.value.trim()?{q:el.value.trim()}:null;st.lim=200;draw();};}
  el.setAttribute('aria-label','Lọc '+c.l);f.appendChild(el);h2.appendChild(f);});
 th.append(h1,h2);const tb=$('tbody');t.append(th,tb);w.appendChild(t);
 const more=$('button','more','Hiện thêm');more.type='button';more.onclick=()=>{st.lim+=300;draw();};
 host.append(bar0,w,more);
 function txt(c,r){const v=c.x?c.x(r):r[c.k];return v==null?'':String(v);}
 function val(c,r){return c.x?c.x(r):r[c.k];}
 function pass(r){for(const c of cols){const f=st.f[c.k];if(!f)continue;const v=val(c,r);
   if(f.eq!=null){if(txt(c,r)!==f.eq)return false;continue;}
   const m=c.n&&/^(>=|<=|>|<|=)\s*(-?[\d.,]+)$/.exec(f.q);
   if(m){const x=+m[2].replace(/\./g,'').replace(',','.'),y=+v;if(isNaN(y))return false;if(m[1]==='>='&&!(y>=x)||m[1]==='<='&&!(y<=x)||m[1]==='>'&&!(y>x)||m[1]==='<'&&!(y<x)||m[1]==='='&&y!==x)return false;continue;}
   if(!txt(c,r).toLowerCase().includes(f.q.toLowerCase()))return false;}return true;}
 let cur=[];
 function draw(){cur=rows.filter(pass);if(st.sort){const c=cols.find(c=>c.k===st.sort);cur=cur.slice().sort((a,b)=>{const x=val(c,a),y=val(c,b);return (typeof x==='number'&&typeof y==='number'?x-y:String(x==null?'':x).localeCompare(String(y==null?'':y),'vi'))*st.dir;});}
  tb.replaceChildren();cur.slice(0,st.lim).forEach(r=>{const tr=$('tr');if(opt.click){tr.className='clk';tr.onclick=()=>{tb.querySelectorAll('tr.sel').forEach(x=>x.classList.remove('sel'));tr.classList.add('sel');opt.click(r);};}
   cols.forEach(c=>{const td=$('td',(c.n?'n ':'')+(c.cls||''));let v=c.f?c.f(r):undefined;if(v==null)v=val(c,r);if(v instanceof Node)td.appendChild(v);else td.textContent=v==null||v===''?'–':(c.n&&typeof v==='number'?vn(v):v);tr.appendChild(td);});tb.appendChild(tr);});
  if(!cur.length){const tr=$('tr');const td=$('td','empty','Không có dòng nào');td.colSpan=cols.length;tr.appendChild(td);tb.appendChild(tr);}
  cnt.textContent=vn(cur.length)+' / '+vn(rows.length)+' dòng'+(cur.length>st.lim?' · đang hiện '+vn(st.lim):'');more.hidden=cur.length<=st.lim;}
 xb.onclick=()=>exportX(opt.name||'danh-sach',cols,cur);
 draw();return {redraw:draw};}

/* ---------- header ---------- */
const files=PROMO.files||[];
const sub=document.getElementById('h-sub');
if(L.length){sub.replaceChildren();sub.append('Promotion Online đến ',$('b',null,dd(PROMO.asOf)),' · nguồn: ');
 files.forEach((f,i)=>{if(i)sub.append(', ');if(f.url){const a=$('a',null,f.name);a.href='#';a.title='Tải file gốc';a.onclick=async e=>{e.preventDefault();try{const r=await window.fetch(f.url);const b=await r.arrayBuffer();save(f.name,new Blob([b]));}catch(x){console.error(x);}};sub.appendChild(a);}else sub.append(f.name);sub.append(' ('+(f.sheets||0)+' scheme)');});}
else{sub.replaceChildren($('span','miss','Chưa có dữ liệu promotion online · bấm "Cập nhật Promotion Online" để tải file'));}

/* ---------- tabs ---------- */
document.querySelectorAll('#tabs [data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#tabs [data-tab]').forEach(x=>x.setAttribute('aria-selected',x===b?'true':'false'));
 document.getElementById('tab-wr').hidden=b.dataset.tab!=='wr';document.getElementById('tab-is').hidden=b.dataset.tab!=='is';try{sessionStorage.setItem('wir_tab',b.dataset.tab);}catch(e){}});
try{const t=sessionStorage.getItem('wir_tab');if(t==='is')document.querySelector('#tabs [data-tab="is"]').click();}catch(e){}

/* ---------- scheme có trong kế hoạch nhưng chưa có số ---------- */
const have=new Set(L.map(s=>s.code));
const MISS=[];
PROGRAMS.filter(p=>p.project==='Winning Rural').forEach(p=>{const codes=(p.codes||[]).map(c=>String(c.code));if(codes.some(c=>have.has(c)))return;
 MISS.push({S:'S27',type:TY.includes(p.kind)?p.kind:'Khác',name:p.short||p.name,full:p.name,codes,cat:p.cat||'',period:p.period||'',status:p.status||'',src:'Chương trình Winning Rural (kế hoạch)'});});
PLAN.filter(w=>!String(w.sis||'').trim()).forEach(w=>MISS.push({S:'S27',type:/^TPO$/i.test(w.action)?'Sell-in':'Khác',name:w.action,full:w.action,codes:[],cat:w.pillar||'',period:'',status:'Owner: '+(w.owner||'–'),src:'Kế hoạch WR (re-submit)',plan:w}));

/* ---------- tab 1: cây ---------- */
const Ss=[...new Set(L.map(s=>s.S).concat(MISS.map(m=>m.S)))].sort();
const byS=s=>L.filter(x=>x.S===s);
const sel={lvl:'all'};
const open=new Set(Ss);
function agg(list){const n=list.reduce((a,s)=>a+s.n,0),ok=list.reduce((a,s)=>a+s.nOk,0);
 const oids=new Set();list.forEach(s=>s.outlets.forEach(o=>oids.add(o.oid)));
 return {k:list.length,n,ok,pct:n?ok/n:0,uniq:oids.size};}
function scope(){if(sel.lvl==='C')return L.filter(s=>s.code===sel.code);if(sel.lvl==='T')return L.filter(s=>s.S===sel.S&&s.type===sel.T);if(sel.lvl==='S')return byS(sel.S);return L;}
function scopeMiss(){if(sel.lvl==='C')return [];if(sel.lvl==='T')return MISS.filter(m=>m.S===sel.S&&m.type===sel.T);if(sel.lvl==='S')return MISS.filter(m=>m.S===sel.S);if(sel.lvl==='M')return [sel.m];return MISS;}
function kpis(){const host=document.getElementById('wr-kpi');host.replaceChildren();const list=scope(),a=agg(list),mm=scopeMiss();
 const k=(cls,l,v,s,on)=>{const d=$('div','kpi '+cls);d.append($('span','l',l));const vv=$('div','v');if(v instanceof Node)vv.appendChild(v);else vv.textContent=v;d.append(vv);if(s){const ss=$('div','s');if(s instanceof Node)ss.appendChild(s);else ss.innerHTML=s;d.append(ss);}if(on){d.classList.add('click');d.onclick=on;}host.appendChild(d);};
 const sv=$('span');sv.append(String(a.k));if(mm.length){sv.append(' ');const m=$('small','miss','+'+mm.length+' chưa có số');sv.append(m);}
 k('','Scheme',sv,'có số liệu Promotion Online'+(mm.length?' · <b class="miss">'+mm.length+'</b> scheme kế hoạch chưa có dữ liệu':''));
 k('b','Outlet tham gia',vn(a.uniq),'<b>'+vn(a.n)+'</b> lượt outlet × scheme',()=>panelOutlets('all'));
 const ov=$('span');ov.append(vn(a.ok)+' ');ov.appendChild($('small',null,pc(a.pct)));
 k('','Lượt đạt',ov,'trên '+vn(a.n)+' lượt · display = đủ két + đủ ảnh',()=>panelOutlets('ok'));
 const u=units(list,'pay');const uv=$('span');if(u.length){uv.textContent=unitTxt(u[0][1],u[0][0]);uv.title=fullUnit(u[0][1],u[0][0]);}else uv.textContent='–';
 const rest=$('span');u.slice(1).forEach(([uu,v],i)=>{if(i)rest.append(' · ');rest.appendChild($('b',null,unitTxt(v,uu)));});
 const ue=units(list,'est');const es=$('span');es.append(u.length>1?' · ':'','estimate: ');ue.forEach(([uu,v],i)=>{if(i)es.append(' · ');es.append(unitTxt(v,uu));});rest.appendChild(es);
 k('gr','Chi theo luật',uv,rest,()=>panelOutlets('pay'));}
function tree(){const host=document.getElementById('wr-tree');host.replaceChildren();
 if(!L.length&&!MISS.length){host.appendChild($('p','empty','Chưa có dữ liệu'));return;}
 const t=$('table','tree');t.innerHTML='<thead><tr><th>S · loại · scheme</th><th class="n">Outlet</th><th class="n">Đạt</th><th>% đạt</th><th class="n">Chi theo luật</th><th class="n">Estimate</th><th class="n">Còn</th></tr></thead>';
 const tb=$('tbody');t.appendChild(tb);
 const numCell=(v,fn)=>{const td=$('td','n');const s=$('span','num',v);s.onclick=e=>{e.stopPropagation();fn();};td.appendChild(s);return td;};
 const row=(cls,name,list,onSel,isSel,extra)=>{const tr=$('tr',cls+(isSel?' sel':''));const a=agg(list);
  const td0=$('td');td0.appendChild(name);tr.appendChild(td0);
  if(!list.length){const tm=$('td','miss','Chưa có dữ liệu promotion online');tm.colSpan=6;tr.appendChild(tm);tr.onclick=()=>{onSel();};tb.appendChild(tr);return tr;}
  tr.appendChild(numCell(vn(a.n),()=>{onSel();panelOutlets('all');}));
  tr.appendChild(numCell(vn(a.ok),()=>{onSel();panelOutlets('ok');}));
  const tp=$('td');tp.append(bar(a.pct),$('span','pct',pc(a.pct)));tr.appendChild(tp);
  const tpay=$('td','n');const pn=unitsNode(list,'pay','num');pn.onclick=e=>{e.stopPropagation();onSel();panelOutlets('pay');};tpay.appendChild(pn);tr.appendChild(tpay);
  const te=$('td','n');te.appendChild(unitsNode(list,'est','mut'));tr.appendChild(te);
  const tl=$('td','n mut');tl.textContent=extra||'';tr.appendChild(tl);
  tr.onclick=()=>{onSel();};tb.appendChild(tr);return tr;};
 Ss.forEach(S=>{const ls=byS(S);const ms=MISS.filter(m=>m.S===S);
  const nm=$('span','nm');const t1=$('span');const tw=$('span','tw0',open.has(S)?'▾':'▸');t1.append(tw,S);nm.append(t1,$('small',null,ls.length+' scheme có số'+(ms.length?' · '+ms.length+' chưa có dữ liệu':'')));
  const r1=row('l1',nm,ls,()=>{if(sel.lvl==='S'&&sel.S===S){open.has(S)?open.delete(S):open.add(S);}else open.add(S);go({lvl:'S',S});},sel.lvl==='S'&&sel.S===S);
  if(!open.has(S))return;
  TY.forEach(T=>{const lt=ls.filter(s=>s.type===T);const mt=ms.filter(m=>m.type===T);if(!lt.length&&!mt.length)return;
   const n2=$('span','nm');const b=$('span');b.append($('span','bdg '+TC[T],T));n2.append(b,$('small',null,lt.length+' scheme'+(mt.length?' · '+mt.length+' chưa có dữ liệu':'')));
   row('l2',n2,lt,()=>go({lvl:'T',S,T}),sel.lvl==='T'&&sel.S===S&&sel.T===T);
   lt.slice().sort((a,b)=>(a.t0||'').localeCompare(b.t0||'')||a.code.localeCompare(b.code)).forEach(s=>{const n3=$('span','nm');n3.append($('span',null,short(s.kind)||s.code),$('small',null,s.code+' · '+(s.timingText||'').replace(/\s+to\s+/,' → ')));if(s.capped!=null)n3.appendChild($('small','miss','Chi đã chặn ở trần '+unitTxt(s.capped,s.unit)));
    row('l3',n3,[s],()=>go({lvl:'C',code:s.code}),sel.lvl==='C'&&sel.code===s.code,s.ended?'đã hết':(s.daysLeft!=null?s.daysLeft+' ngày':''));});
   mt.forEach(m=>{const tr=$('tr','l3'+(sel.lvl==='M'&&sel.m===m?' sel':''));const td=$('td');const n3=$('span','nm');n3.append($('span',null,m.name),$('small',null,(m.codes.length?m.codes.join(', ')+' · ':'')+(m.period||m.status||'')));td.appendChild(n3);
    const tm=$('td','miss','Chưa có dữ liệu promotion online');tm.colSpan=6;tr.append(td,tm);tr.onclick=()=>go({lvl:'M',m});tb.appendChild(tr);});
  });});
 host.appendChild(t);}
function go(s){Object.keys(sel).forEach(k=>delete sel[k]);Object.assign(sel,s);kpis();tree();panel();}

/* ---------- khung phải ---------- */
const P=document.getElementById('wr-panel');
let pf='all';
function stCls(s){return /^Đạt|Đủ estimate/.test(s)?'ok':/Đúng tiến độ|Có chi/.test(s)?'tk':/Thiếu ảnh|Chưa đủ két|Chưa đạt|Bán chưa đủ/.test(s)?'wa':'no';}
function rowsOf(list){const R=[];list.forEach(s=>s.outlets.forEach(o=>{const m=OM.get(o.oid)||{};R.push(Object.assign({},o,{code:s.code,S:s.S,type:s.type,unit:s.unit,sname:short(s.kind),sr:m.sr||'',ss:m.ss||'',okk:s.type==='Display'?o.okAll:o.met}));}));return R;}
function panelOutlets(f){pf=f;panel();}
function head(crumb,title,badges){const h=$('div','ph');h.append($('div','crumb',crumb),$('h2',null,title));if(badges){const b=$('div','badges');badges.forEach(x=>b.appendChild(x));h.appendChild(b);}return h;}
function prog(rows){const w=$('div','prog');rows.forEach(([l,x,v,cls])=>{const r=$('div','row');const t=$('div','track'+(cls?' '+cls:''));const i=$('i');i.style.width=Math.max(0,Math.min(100,(x||0)*100))+'%';t.appendChild(i);r.append($('span',null,l),t,$('span',null,v));w.appendChild(r);});return w;}
function panel(){P.replaceChildren();
 if(sel.lvl==='M'){const m=sel.m;P.append(head('S27 · '+m.type+' · kế hoạch',m.name,[$('span','bdg '+TC[m.type],m.type),$('span','bdg red','Chưa có dữ liệu promotion online')]));
  const b=$('div','pb');const dl=$('dl','facts');const f=(k,v)=>{if(!v)return;dl.append($('dt',null,k),$('dd',null,v));};
  f('Tên đầy đủ',m.full);f('Code',m.codes.join(', '));f('4A',m.cat);f('Thời gian',m.period);f('Trạng thái',m.status);f('Nguồn',m.src);
  if(m.plan){f('Plan',vn(m.plan.plan_outlets)+' outlet · '+vn(m.plan.plan_budget)+' đ');f('Re-submit',vn(m.plan.resub_outlets)+' outlet · '+vn(m.plan.resub_budget)+' đ');}
  b.appendChild(dl);b.appendChild($('p','rule','Scheme này có trong kế hoạch Winning Rural nhưng chưa có trong file Promotion Online đã tải. Khi export có code này, web tự cập nhật.'));P.appendChild(b);return;}
 const list=scope();
 let title='Tất cả scheme',crumb='Winning in Rural',bd=null;
 if(sel.lvl==='S'){title=sel.S;crumb='Cấp 1 · S';}
 if(sel.lvl==='T'){title=sel.T;crumb=sel.S+' · cấp 2 · loại';bd=[$('span','bdg '+TC[sel.T],sel.T)];}
 const s=sel.lvl==='C'?list[0]:null;
 if(s){title=short(s.kind)||s.code;crumb=s.S+' · '+s.type+' · cấp 3 · scheme';bd=[$('span','bdg code',s.code),$('span','bdg '+TC[s.type],s.type),$('span','bdg',s.S)];if(s.ended)bd.push($('span','bdg','Đã kết thúc'));}
 P.appendChild(head(crumb,title,bd));
 const b=$('div','pb');P.appendChild(b);
 if(!list.length){b.appendChild($('p','empty','Chưa có số liệu'));return;}
 if(s){const dl=$('dl','facts');const f=(k,v,c)=>{if(v==null||v==='')return;const d=$('dd',c||null);if(v instanceof Node)d.appendChild(v);else d.textContent=v;dl.append($('dt',null,k),d);};
  f('Code',s.code);f('Timing',s.timingText);f('Promotion kind',s.kind);
  f('Objective',s.objective&&s.objective.length>2?s.objective:$('span','miss','"'+(s.objective||'')+'" · chưa có thông tin'));
  f('Brand - SKU',s.brand);f('Số chốt dòng 9',s.note9!=null?vn(s.note9):null);
  f('Số liệu đến',dd(s.asOf)+' · '+s.file);b.appendChild(dl);
  const rule={'Sell-in':'Sell-in: bán ≥ estimate thì chi đúng bằng estimate, chưa đủ thì không chi. Cột "Hệ thống tính" là số tính theo tỷ lệ, không phải số chi.',
   'Sell-out':'Sell-out: bán đủ estimate thì chi bằng estimate, chưa đủ thì chi theo thực tế; tổng không vượt allocation/budget.',
   'Display':'Display: đạt khi đủ số két estimate (cộng dồn cả kỳ) và đủ '+s.phNeed+' ảnh được đánh X (1 ảnh/tháng: '+s.span.map(m=>'T'+(+m.slice(5))).join(', ')+'). Đạt thì chi bằng estimate.',
   'Khác':'Chưa có luật tính riêng.'}[s.type];b.appendChild($('p','rule',rule));
  if(s.capped!=null){const w=$('p','rule');w.style.cssText='background:#FDECEA;color:#B42318;font-weight:700';w.textContent='Đã chặn ở trần: tổng theo outlet '+unitTxt(s.payRaw,s.unit)+' > trần '+unitTxt(s.capped,s.unit)+' trong Objective → chi theo luật = '+unitTxt(s.pay,s.unit)+'.';b.appendChild(w);}}
 // số lớn
 const a=agg(list);const g=$('div','big4');const mini=(l,v,e,cls)=>{const d=$('div','mini'+(cls?' '+cls:''));d.append($('span',null,l),$('b',null,v));if(e)d.append($('em',null,e));g.appendChild(d);};
 mini('Outlet',vn(a.uniq),a.n!==a.uniq?vn(a.n)+' lượt':'');
 mini('Đạt',vn(a.ok),pc(a.pct)+' lượt');
 const up=units(list,'pay'),us=units(list,'sys');
 mini('Chi theo luật',up.length?unitTxt(up[0][1],up[0][0]):'–',up.slice(1).map(([u,v])=>unitTxt(v,u)).join(' · '));
 mini('Hệ thống tính',us.length?unitTxt(us[0][1],us[0][0]):'–',us.slice(1).map(([u,v])=>unitTxt(v,u)).join(' · '));
 b.appendChild(g);
 if(s){const rows=[['Thời gian đã qua',s.tPct,s.ended?'đã kết thúc':(s.daysLeft!=null?'còn '+s.daysLeft+' ngày':''),'gr'],['Outlet đạt',s.pct,vn(s.nOk)+' / '+vn(s.n)]];
  if(s.type==='Display'){rows.push(['Đủ két',s.n?s.nVol/s.n:0,vn(s.nVol)+' / '+vn(s.n)],['Đúng tiến độ ảnh',s.n?s.nTrack/s.n:0,vn(s.nTrack)+' / '+vn(s.n),'b']);}
  rows.push(['Chi / estimate',s.est?s.pay/s.est:0,unitTxt(s.pay,s.unit)+' / '+unitTxt(s.est,s.unit)]);
  if(s.unit!=='đ'&&s.budget.pax)rows.push(['Chi / allocation',s.pay/s.budget.pax,vn(s.pay)+' / '+vn(s.budget.pax)+' '+s.unit,'b']);
  if(s.unit==='đ'&&s.budget.money)rows.push(['Chi / budget',s.pay/s.budget.money,money(s.pay)+' / '+money(s.budget.money),'b']);
  b.appendChild(prog(rows));}
 else{// danh sách scheme gọn
  const cols=[{k:'code',l:'Code',cls:'mono'},{k:'sn',l:'Scheme',x:r=>short(r.kind)},{k:'type',l:'Loại'},{k:'n',l:'Outlet',n:1},{k:'nOk',l:'Đạt',n:1},{k:'pct',l:'% đạt',n:1,x:r=>Math.round(r.pct*100),f:r=>pc(r.pct)},{k:'pay',l:'Chi theo luật',n:1,f:r=>unitTxt(r.pay,r.unit),x:r=>r.pay},{k:'unit',l:'Đơn vị'}];
  const w=$('div');table(w,cols,list.slice().sort((x,y)=>TY.indexOf(x.type)-TY.indexOf(y.type)||x.code.localeCompare(y.code)),{name:'scheme',click:r=>go({lvl:'C',code:r.code})});b.appendChild(w);}
 // danh sách outlet
 const R=rowsOf(list);
 const segs=[['all','Tất cả',R.length],['ok','Đạt',R.filter(r=>r.okk).length],['no','Chưa đạt',R.filter(r=>!r.okk).length],['pay','Có chi',R.filter(r=>r.pay>0).length]];
 if(s&&s.type==='Display')segs.splice(2,0,['tk','Đúng tiến độ',R.filter(r=>r.onTrack&&!r.okAll).length],['wa','Thiếu ảnh / két',R.filter(r=>!r.onTrack).length]);
 const sg=$('div','seg');sg.setAttribute('role','group');segs.forEach(([k,l,n])=>{const bt=$('button',null,l);bt.type='button';bt.append($('b',null,vn(n)));bt.setAttribute('aria-pressed',pf===k?'true':'false');bt.onclick=()=>{pf=k;panel();};sg.appendChild(bt);});
 b.appendChild($('h3',null,'Danh sách outlet'));b.lastChild.style.cssText='font-size:15px;margin-top:14px';b.appendChild(sg);
 const F={all:r=>true,ok:r=>r.okk,no:r=>!r.okk,pay:r=>r.pay>0,tk:r=>r.onTrack&&!r.okAll,wa:r=>!r.onTrack};
 const rows=R.filter(F[pf]||F.all);
 const multi=!s;const disp=list.some(x=>x.type==='Display');
 const cols=[{k:'oid',l:'Mã',cls:'mono'},{k:'name',l:'Outlet'}];
 if(multi)cols.push({k:'code',l:'Scheme',cls:'mono'},{k:'type',l:'Loại'});
 cols.push({k:'dist',l:'NPP',x:r=>r.dist?r.dist.replace(/\(\d+\)$/,'').replace(/^(\w+)\s*-\s*.*$/,'$1').slice(0,22):'',f:r=>r.dist?null:$('span','miss','trống')},
  {k:'sr',l:'SR/DSM'},{k:'eQ',l:'Estimate (két)',n:1},{k:'aQ',l:'Thực tế (két)',n:1},
  {k:'pay',l:'Chi theo luật',n:1,f:r=>unitTxt(r.pay,r.unit)},{k:'sys',l:'Hệ thống tính',n:1,f:r=>unitTxt(r.sys,r.unit)});
 if(disp)cols.push({k:'ph',l:'Tháng có ảnh / cần',x:r=>r.type==='Display'?r.phMN+'/'+r.phNeed:'',f:r=>r.type==='Display'?((r.phM||[]).map(m=>'T'+(+m.slice(5))).join(' ')||'chưa có')+' ('+r.phMN+'/'+r.phNeed+' tháng)':''});
 cols.push({k:'st',l:'Trạng thái',f:r=>$('span','st '+stCls(r.st),r.st)});
 const w=$('div');table(w,cols,rows,{name:(s?s.code:sel.lvl==='S'?sel.S:sel.lvl==='T'?sel.S+'-'+sel.T:'tat-ca')+'-outlet-'+pf});b.appendChild(w);
 b.appendChild($('p','src','Nguồn: '+[...new Set(list.map(x=>x.file))].join(', ')+' · số liệu đến '+dd(PROMO.asOf)+'. SR/DSM lấy từ danh sách outlet S27 cũ (S15 chưa có).'));}

/* ---------- kế hoạch vs thực tế ---------- */
function plan(){const host=document.getElementById('wr-plan');host.replaceChildren();if(!PLAN.length){host.appendChild($('p','empty','Chưa có kế hoạch'));return;}
 const t=$('table','tree plan');t.innerHTML='<thead><tr><th>Action</th><th>4A</th><th>Owner</th><th class="n">Plan</th><th class="n">Re-submit</th><th>Thực tế Promotion Online</th></tr></thead>';const tb=$('tbody');t.appendChild(tb);
 PLAN.forEach(w=>{const codes=String(w.sis||'').match(/\d{6}/g)||[];const ls=L.filter(s=>codes.includes(s.code));const tr=$('tr');
  const n=$('td');const nm=$('span','nm');nm.append($('span',null,w.action),$('small',null,codes.join(', ')));n.appendChild(nm);
  const pl=$('td','n');pl.append($('span',null,w.plan_outlets!=null?vn(w.plan_outlets)+' outlet':'–'),$('br'),$('span','mut',w.plan_budget!=null?money(w.plan_budget)+' đ':''));
  const rs=$('td','n');rs.append($('span',null,w.resub_outlets!=null?vn(w.resub_outlets)+(w.note?' (số lượng)':' outlet'):'–'),$('br'),$('span','mut',w.resub_budget!=null?money(w.resub_budget)+' đ':''));
  const ac=$('td');
  if(ls.length){const a=agg(ls);ac.append($('b',null,vn(a.uniq)+' outlet'),' · đạt '+vn(a.ok)+' lượt ('+pc(a.pct)+') · chi ');units(ls,'pay').forEach(([u,v],i)=>{if(i)ac.append(' + ');ac.append($('b',null,unitTxt(v,u)));});
   tr.onclick=()=>go(ls.length===1?{lvl:'C',code:ls[0].code}:{lvl:'C',code:ls[0].code});}
  else{ac.className='miss';ac.textContent='Chưa có dữ liệu promotion online';const m=MISS.find(x=>x.plan===w);if(m)tr.onclick=()=>go({lvl:'M',m});}
  tr.append(n,$('td',null,w.pillar||''),$('td',null,w.owner||''),pl,rs,ac);tb.appendChild(tr);});
 host.appendChild(t);}

/* ---------- tab 2: Issues ---------- */
const IP=document.getElementById('is-panel');
const CATS=['Objective trống','Outlet trống NPP','Estimate két = 0','Ngày trong tên sai','Display thiếu ảnh','Ảnh chưa được duyệt','Sell-out vượt estimate','Vượt budget','Chưa có chứng từ chi','Sắp hết hạn, đạt thấp'];
const CATD={'Objective trống':'Ô Objective trống hoặc chỉ 1 ký tự','Estimate két = 0':'Outlet có estimate chi nhưng estimate két = 0 · đang tính là đạt, cần kiểm','Outlet trống NPP':'Outlet không có Distributor trong export','Ngày trong tên sai':'Ngày ghi trong tên khác ngày trên hệ thống','Display thiếu ảnh':'Đủ két nhưng thiếu ảnh tháng đã qua','Ảnh chưa được duyệt':'Có ảnh chưa đánh X ở cột OK, hoặc ảnh X nằm ngoài timing','Sell-out vượt estimate':'Hệ thống tính vượt estimate, chỉ chi bằng estimate','Vượt budget':'Tổng chi theo outlet vượt allocation / budget ghi trong Objective · web đã chặn ở trần','Chưa có chứng từ chi':'Scheme đã kết thúc, outlet đủ điều kiện nhưng chưa có Payment Doc.','Sắp hết hạn, đạt thấp':'Còn ≤ 30 ngày mà dưới 50% outlet đạt (display: đúng tiến độ)'};
let isel=null;
function issuesTab(){const K=document.getElementById('is-kpi');K.replaceChildren();
 const k=(l,v,s,cls,on)=>{const d=$('div','kpi '+(cls||''));d.append($('span','l',l),$('div','v',v),$('div','s',s));if(on){d.classList.add('click');d.onclick=on;}K.appendChild(d);};
 const potO=new Set(GAP.map(g=>g.oid)).size,ovO=new Set(OV.map(o=>o.oid)).size;
 k('Vấn đề dữ liệu promotion',vn(ISS.length),'trong '+vn(new Set(ISS.map(i=>i.code)).size)+' scheme · tự tính mỗi lần tải file','r');
 k('Scheme chưa có dữ liệu',vn(MISS.length),'có trong kế hoạch WR, chưa có trong export','r',()=>{isel='miss';issuesTab();});
 k('Potential chưa có promotion',vn(potO),'outlet Gold, Platinum, Silver ≥ 50 thùng','b',()=>{isel='gap';issuesTab();});
 k('Trùng promotion',vn(ovO),vn(OV.length)+' cặp trùng','b',()=>{isel='ov';issuesTab();});
 const Lh=document.getElementById('is-left');Lh.replaceChildren();
 const sec=(t,items)=>{Lh.appendChild($('h3','isec',t));const g=$('div','icards');items.forEach(([key,title,v,d,green])=>{const c=$('div','ic'+(isel===key?' sel':''));c.setAttribute('role','button');c.tabIndex=0;c.append($('span','t',title),$('span','v'+(green?' g':''),vn(v)),$('span','d',d));c.onclick=()=>{isel=key;issuesTab();};c.onkeydown=e=>{if(e.key==='Enter')c.click();};g.appendChild(c);});Lh.appendChild(g);};
 sec('Dữ liệu Promotion Online',CATS.map(c=>{const l=ISS.filter(i=>i.cat===c);return ['c:'+c,c,l.length,CATD[c]+(l.length?' · '+[...new Set(l.map(i=>i.code))].length+' scheme':''),!l.length];}));
 sec('Kế hoạch và outlet',[['miss','Scheme chưa có dữ liệu promotion online',MISS.length,'Có trong kế hoạch Winning Rural'],['gap','Outlet potential chưa có promotion',potO,'Gold, Platinum, Silver ≥ 50 thùng chưa có sell-in/sell-out'],['ov','Outlet trùng promotion',ovO,vn(OV.length)+' cặp chương trình trùng']]);
 if(!isel)isel='c:'+(CATS.find(c=>ISS.some(i=>i.cat===c))||CATS[0]);
 ipanel();}
function ipanel(){IP.replaceChildren();const b=$('div','pb');
 if(isel&&isel.startsWith('c:')){const c=isel.slice(2);const l=ISS.filter(i=>i.cat===c);IP.appendChild(head('Issues · dữ liệu Promotion Online',c,[$('span','bdg red',vn(l.length)+' vấn đề')]));IP.appendChild(b);
  b.appendChild($('p','rule',CATD[c]));
  if(!l.length){b.appendChild($('p','empty','Không có vấn đề nào'));return;}
  const det=$('div');
  table(b,[{k:'S',l:'S'},{k:'code',l:'Code',cls:'mono'},{k:'sn',l:'Scheme',x:r=>short((L.find(s=>s.code===r.code)||{}).kind)},{k:'type',l:'Loại'},{k:'msg',l:'Chi tiết'},{k:'no',l:'Outlet',n:1,x:r=>r.outlets.length}],l,{name:'issue-'+c,click:r=>{det.replaceChildren();if(!r.outlets.length){det.appendChild($('p','mut','Vấn đề ở cấp scheme, không có danh sách outlet.'));return;}
   const sc=L.find(s=>s.code===r.code)||{};det.appendChild($('h3',null,r.code+' · '+vn(r.outlets.length)+' outlet'));det.lastChild.style.cssText='font-size:15px;margin-top:14px';
   const cols=[{k:'oid',l:'Mã',cls:'mono'},{k:'name',l:'Outlet'},{k:'dist',l:'NPP',f:o=>o.dist?null:$('span','miss','trống')},{k:'sr',l:'SR/DSM',x:o=>(OM.get(o.oid)||{}).sr||''},{k:'eQ',l:'Estimate (két)',n:1},{k:'aQ',l:'Thực tế (két)',n:1},{k:'eG',l:'Estimate chi',n:1,f:o=>unitTxt(o.eG,sc.unit)},{k:'sys',l:'Hệ thống tính',n:1,f:o=>unitTxt(o.sys,sc.unit)}];
   if(sc.type==='Display')cols.push({k:'ph',l:'Tháng có ảnh / cần',x:o=>o.phMN+'/'+o.phNeed+' tháng · ảnh X '+o.phX+'/'+o.phN});
   cols.push({k:'st',l:'Trạng thái',f:o=>$('span','st '+stCls(o.st),o.st)});
   table(det,cols,r.outlets,{name:r.code+'-'+c});}});
  b.appendChild(det);return;}
 if(isel==='miss'){IP.appendChild(head('Issues · kế hoạch','Scheme chưa có dữ liệu promotion online',[$('span','bdg red',vn(MISS.length))]));IP.appendChild(b);
  table(b,[{k:'S',l:'S'},{k:'type',l:'Loại'},{k:'name',l:'Scheme / action'},{k:'cs',l:'Code',x:r=>r.codes.join(', ')},{k:'cat',l:'4A'},{k:'period',l:'Thời gian'},{k:'status',l:'Trạng thái'},{k:'src',l:'Nguồn'}],MISS,{name:'scheme-chua-co-du-lieu'});return;}
 if(isel==='gap'){IP.appendChild(head('Issues · outlet','Outlet potential chưa có promotion',[$('span','bdg',vn(GAP.length)+' outlet')]));IP.appendChild(b);
  table(b,[{k:'oid',l:'Mã',cls:'mono'},{k:'outlet',l:'Outlet'},{k:'sr',l:'SR/DSM'},{k:'ss',l:'SS'},{k:'tier',l:'Tier'},{k:'kenh',l:'Kênh'},{k:'vol3m',l:'Thùng TB 3T',n:1},{k:'hien_co',l:'Đang có'},{k:'de_xuat',l:'Scheme đề xuất'}],GAP,{name:'potential-chua-co-promotion'});
  b.appendChild($('p','src','Nguồn: danh sách potential và promotion T11–T12 (bản dữ liệu outlet S27 trước đó).'));return;}
 if(isel==='ov'){IP.appendChild(head('Issues · outlet','Outlet trùng promotion',[$('span','bdg',vn(OV.length)+' cặp')]));IP.appendChild(b);
  table(b,[{k:'oid',l:'Mã',cls:'mono'},{k:'outlet',l:'Outlet'},{k:'sr',l:'SR/DSM'},{k:'ss',l:'SS'},{k:'logic',l:'Logic'},{k:'prog_a',l:'Chương trình A'},{k:'prog_b',l:'Chương trình B'},{k:'skus',l:'SKU trùng'},{k:'months',l:'Tháng'}],OV,{name:'trung-promotion'});
  b.appendChild($('p','src','Quy tắc: cùng logic, cùng SKU, cùng tháng. Nguồn: bản dữ liệu outlet S27 trước đó.'));return;}}

kpis();tree();panel();plan();issuesTab();
}
if(window.PromoCore)start();else window.__wirStart=start;
})();
