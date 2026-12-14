/* upload.js · 3 nút trên header (14/12): Input P4G tracking · Input Promotion Online tracking · Input Banquet App tracking.
   Promotion Online:
   Chọn 1 hay nhiều file export "Outlet Promotion Payment" (ví dụ S15 + S27) → đọc ngay trên trình duyệt (wir-core.js)
   → bảng xem trước (code, S, loại, outlet, đạt, chi) → Áp dụng: scheme có trong file thay bằng số mới, scheme khác giữ nguyên.
   Lưu trên máy (IndexedDB) hoặc đẩy data.enc mới lên GitHub bằng token người dùng tự nhập. */
(function(){
'use strict';
const W=window.WIR,C=window.PromoCore;if(!W||!C)return;
/* rev của bản đang xem (bản trên máy = bản mình vừa lưu, web chưa kịp cập nhật) */
const SHOWN=+((W.B.data.meta||{}).rev)||0;
const BASES=()=>[W.remoteRev||0].concat(W.local&&SHOWN?[SHOWN]:[]);
const REPO='thinhnextgen2025/winning-in-rural',BR='main';
const $=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const vn=n=>n==null?'–':Number(n).toLocaleString('vi-VN');
const two=n=>String(n).padStart(2,'0');
const stamp=d=>two(d.getDate())+'/'+two(d.getMonth()+1)+' '+two(d.getHours())+':'+two(d.getMinutes());
const tick=()=>new Promise(r=>setTimeout(r,30));

/* 3 nút nhập (anh Thịnh 14/12): P4G · Promotion Online · Banquet App. Mỗi nút ghi ngày dữ liệu đang có, không hiện tên file. */
const KINDS=[{k:'p4g',l:'Input P4G tracking',t:'File Tracking Tie-up (sheet S27/S15). Chọn kèm file MKD "Danh sách outlets - Rural (HTT)" nếu plan thay đổi'},
 {k:'promo',l:'Input Promotion Online tracking',t:'1 hoặc nhiều file export Outlet Promotion Payment / PromoRequest (ví dụ S15 và S27)'},
 {k:'app',l:'Input Banquet App tracking',t:'File Home Delivery MK1-2 (app Mini-banquet): Home Delivery túi đá + In-home Visibility'}];
const dmy=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'–';
function dateOf(k){const P=W.B.data.promo||{};const S=(P.schemes||[]);
 if(k==='promo'){const d=S.filter(s=>!s.src).map(s=>s.asOf||P.asOf).filter(Boolean).sort();return d.length?d[d.length-1]:'';}
 const d=S.filter(s=>s.src===k).map(s=>s.asOf).filter(Boolean).sort();return d.length?d[d.length-1]:'';}
function header(){
 const host=document.querySelector('.pp .hero-tt');if(!host||host.querySelector('.upbtn'))return;
 KINDS.forEach(K=>{const b=$('button','upbtn');b.type='button';b.title=K.t;b.dataset.kind=K.k;
  const tx=$('span','upbt');tx.append($('span','upl',K.l),$('span','upd','Dữ liệu đến '+dmy(dateOf(K.k))));b.append(icon(),tx);
  if(W.user===UPLOADER)b.onclick=()=>pick(K.k);else{b.disabled=true;b.classList.add('off');b.title='Chỉ tài khoản '+UPLOADER+' được nhập dữ liệu';}host.appendChild(b);});
}
function icon(){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 16 16');s.setAttribute('aria-hidden','true');
 s.innerHTML='<path d="M8 11V2.5M4.5 6 8 2.5 11.5 6M2.5 10.5v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';return s;}
const loadXLSX=()=>window.WIRloadXLSX?window.WIRloadXLSX():Promise.reject(new Error('Thiếu bộ đọc Excel'));

function pick(kind){const i=document.createElement('input');i.type='file';i.accept='.xlsx,.xls,.xlsm,.xlsb';i.multiple=kind!=='app';i.id='wir-upin';i.style.display='none';document.body.appendChild(i);
 i.onchange=()=>{const fs=[...(i.files||[])];i.remove();if(fs.length)(kind==='promo'?read(fs):readSrc(kind,fs));};i.click();}
async function read(fs){const m=modal('Đang đọc '+fs.length+' file…');
 try{const X=await loadXLSX();const out=[];
  for(const f of fs){const buf=new Uint8Array(await f.arrayBuffer());const wb=X.read(buf,{type:'array'});
   const sheets=wb.SheetNames.map(n=>{const ws=wb.Sheets[n];const o=ws['!ref']?X.utils.decode_range(ws['!ref']).s:{r:0,c:0};
    return {name:n,rows:X.utils.sheet_to_json(ws,{header:1,raw:true,defval:null,blankrows:true}),merges:(ws['!merges']||[]).map(m=>({s:{r:m.s.r-o.r,c:m.s.c-o.c},e:{r:m.e.r-o.r,c:m.e.c-o.c}}))};});
   const P=C.parseWorkbook(sheets,f.name);out.push({file:f,buf,schemes:P});}
  /* trùng code giữa các file trong cùng lần upload: chỉ giữ sheet đầu tiên */
  const seen=new Set();out.forEach(o=>{const dups=(o.schemes.dups||[]).slice();
   const keep=o.schemes.filter(s=>{if(s.errors.length)return true;if(seen.has(s.code)){dups.push({code:s.code,sheet:o.file.name+' / '+s.sheet});return false;}seen.add(s.code);return true;});
   keep.excluded=o.schemes.excluded||[];keep.dups=dups;o.schemes=keep;});
  const exc=[].concat(...out.map(o=>o.schemes.excluded||[]));
  if(!out.some(o=>o.schemes.some(s=>!s.errors.length))){m.body.replaceChildren($('p','uperr',exc.length?'File chỉ có scheme không theo dõi trên web Winning Rural ('+exc.map(e=>e.code+' '+e.why).join(', ')+'). Không có gì để cập nhật.':'Không thấy sheet nào dạng "Outlet Promotion Payment" (cần Group No, Timing, S/No, ID…).'));return;}
  preview(m,out);
 }catch(e){console.error(e);m.body.replaceChildren($('p','uperr','Không đọc được file: '+e.message));}}
// expose cho test tự động
window.WIRupload=read;

function modal(title){
 const bg=$('div','upbg');const box=$('div','upbox');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
 const hd=$('div','uphd');const h=$('h2',null,title);const x=$('button','upx','×');x.type='button';x.setAttribute('aria-label','Đóng');x.onclick=()=>bg.remove();
 hd.append(h,x);const body=$('div','upbd');box.append(hd,body);bg.appendChild(box);document.querySelector('.pp').appendChild(bg);
 bg.addEventListener('click',e=>{if(e.target===bg)bg.remove();});
 return {bg,box,h,body,close:()=>bg.remove()};}

function preview(m,out){
 const D=W.B.data;const old=D.promo||{schemes:[],files:[],map:{}};
 m.h.textContent='Input Promotion Online tracking · '+out.length+' file';
 const all=[];out.forEach(o=>o.schemes.forEach(s=>all.push(s)));
 const yr=new Date().getFullYear();let as=null;for(const o of out){as=C.asOfFromName(o.file.name,yr);if(as)break;}
 const d0=new Date();const todayIso=d0.getFullYear()+'-'+two(d0.getMonth()+1)+'-'+two(d0.getDate());
 const names={};all.forEach(s=>{names[s.code]=C.nameOf(s,old.names);});
 const choice={},choiceA={};all.forEach(s=>{choice[s.code]=C.typeOf(s,old.map);choiceA[s.code]=C.aOf(Object.assign({},s,{type:choice[s.code]}),old.amap).a;});
 const wrap=$('div');const top=$('div','uptop');
 /* 14/12: báo sheet bị bỏ (Mass Display) và sheet trùng code; ảnh trưng bày giữ từ bản cũ nếu file mới không có dòng ảnh */
 const exc=[].concat(...out.map(o=>(o.schemes.excluded||[]).map(e=>e.code+' ('+e.why+', sheet '+e.sheet+')')));
 const dup=[].concat(...out.map(o=>(o.schemes.dups||[]).map(e=>e.code+' (sheet '+e.sheet+')')));
 const noPh=all.filter(s=>!s.errors.length&&!(s.outlets||[]).some(x=>(x.ph||[]).length)&&(old.schemes||[]).some(x=>x.code===s.code&&(x.outlets||[]).some(y=>(y.ph||[]).length))).map(s=>s.code);
 const warn=[];if(exc.length)warn.push('Bỏ qua, không theo dõi: '+exc.join(', ')+'.');if(dup.length)warn.push('Sheet trùng code, chỉ lấy sheet đầu: '+dup.join(', ')+'.');
 if(noPh.length)warn.push('File không có dòng ảnh trưng bày cho '+noPh.join(', ')+': khi áp dụng sẽ giữ ảnh của bản cũ (Pass ở bảng dưới đã tính ảnh cũ).');
 if(warn.length)wrap.appendChild($('p','upnote uperr',warn.join(' ')));
 const dl=$('label','update');dl.append($('span',null,'Số liệu đến ngày'));const di=$('input');di.type='date';di.value=as||todayIso;dl.appendChild(di);
 if(!as)di.style.borderColor='#B42318';
 top.append($('p','upnote'+(as?'':' uperr'),(as?'Ngày đoán từ cuối tên file (ví dụ _7.12), kiểm lại trước khi áp dụng. ':'Không đoán được ngày từ tên file: nhập ngày số liệu ở ô bên phải. ')+'Scheme có trong file sẽ thay bằng số mới, scheme khác giữ nguyên. Loại scheme đã đoán sẵn, sửa được nếu sai.'),dl);
 const tb=$('table','uptb');tb.innerHTML='<thead><tr><th>File</th><th>Code</th><th>S</th><th>Tên hiển thị</th><th>Loại</th><th>4A</th><th>Timing</th><th class="n">Outlet tham gia</th><th class="n">Pass</th><th class="n">Giá trị Pass</th><th></th></tr></thead>';
 const body=$('tbody');tb.appendChild(body);
 const rowsUI=[];
 function draw(){body.replaceChildren();const asOf=di.value||todayIso;
  out.forEach(o=>o.schemes.forEach(s=>{const tr=$('tr');
   if(s.errors.length){tr.append($('td',null,o.file.name),$('td','mono',s.code),$('td',null,s.S),$('td','uperr',s.errors.join('; ')));const td=$('td');td.colSpan=7;tr.appendChild(td);body.appendChild(tr);return;}
   const r=C.compute(Object.assign({},C.carryPhotos((old.schemes||[]).find(x=>x.code===s.code),s),{asOf}),{[s.code]:choice[s.code]},asOf);
   const sel=$('select');C.TYPES.forEach(t=>sel.appendChild(new Option(t,t)));sel.value=choice[s.code];sel.onchange=()=>{choice[s.code]=sel.value;draw();};sel.setAttribute('aria-label','Loại của '+s.code);
   const tdT=$('td');tdT.appendChild(sel);
   const selA=$('select');C.AS.forEach(a=>selA.appendChild(new Option(a,a)));selA.value=choiceA[s.code];selA.onchange=()=>{choiceA[s.code]=selA.value;};selA.setAttribute('aria-label','4A của '+s.code);
   const tdA=$('td');tdA.appendChild(selA);
   const tdN=$('td');const inN=$('input','upname');inN.value=names[s.code];inN.setAttribute('aria-label','Tên hiển thị của '+s.code);inN.oninput=()=>{names[s.code]=inN.value;};inN.onchange=()=>{if(!inN.value.trim()){names[s.code]=C.suggestName(s);inN.value=names[s.code];}};
   tdN.append(inN,$('span','upkind',C.shortKind(s.kind)));
   const isNew=!(old.schemes||[]).some(x=>x.code===s.code);
   tr.append($('td',null,o.file.name),$('td','mono',s.code),$('td',null,s.S),tdN,tdT,tdA,$('td',null,s.timingText),$('td','n',vn(r.n)),$('td','n',vn(r.nOk)),$('td','n',(r.unit==='đ'?vn(r.pay)+' đ':vn(r.pay)+' '+r.unit)+(r.capped!=null?' (đã chặn ở trần)':'')),$('td','mut',(isNew?'mới':'thay số')+(s.sheet&&s.sheet!==s.code?' · sheet '+s.sheet:'')));
   body.appendChild(tr);}));}
 di.onchange=draw;draw();
 const msg=$('p','upmsg');const act=$('div','upact');const tok=getTok();
 const bLocal=$('button','upb2','Chỉ áp dụng trên máy này');bLocal.type='button';
 const bAll=$('button','upb1','Áp dụng và lưu lên web'+(tok||RP()?'':'…'));bAll.type='button';
 const bTok=$('button','uplink','Đổi GitHub token');bTok.type='button';bTok.hidden=!tok&&!RP();bTok.textContent=RP()?'Lưu bằng GitHub token (dự phòng)':'Đổi GitHub token';bTok.onclick=()=>{if(RP()){bAll.dataset.tok='1';run(true);}else askTok();};
 act.append(bTok,$('span','sp'),bLocal,bAll);
 const tw=$('div','uptw');tw.appendChild(tb);wrap.append(top,tw,msg,act);m.body.replaceChildren(wrap);
 const run=async push=>{bLocal.disabled=bAll.disabled=true;
  try{let token=null;if(push&&(!RP()||bAll.dataset.tok)){token=getTok()||await askTok();if(!token){bLocal.disabled=bAll.disabled=false;return;}}
   const asOf=di.value;if(!/^\d{4}-\d{2}-\d{2}$/.test(asOf))throw new Error('Ngày số liệu không hợp lệ');
   msg.className='upmsg';msg.textContent='Đang tính lại…';await tick();
   const res=await build(out,choice,asOf,choiceA,names);
   res.label='Promotion Online';await commit(res,push,token,msg);
  }catch(e){console.error(e);msg.className='upmsg uperr';msg.textContent=e.message||String(e);bLocal.disabled=bAll.disabled=false;}};
 bLocal.onclick=()=>run(false);bAll.onclick=()=>run(true);}

/* ghi bản mới: mã hoá → lưu máy → (đẩy GitHub) → tải lại */
async function commit(res,push,token,msg){
 msg.textContent='Đang mã hoá…';await tick();
 const encData=await W.enc(new TextEncoder().encode(JSON.stringify(res.B)));
 const pend=Object.entries(W.localFiles||{}).filter(([k])=>res.B.files[k]).map(([url,bin])=>({url,path:res.B.files[url],bin})).concat(res.srcs);
 await W.saveLocal({rev:res.B.data.meta.rev,data:encData,srcs:pend});
 if(push&&!token){await pushRelay(res,encData,pend,msg);msg.textContent='Đã lưu lên web. Mọi người thấy số mới sau khoảng 1 phút. Đang mở bản mới…';}
 else if(push){msg.textContent='Đang lưu lên GitHub…';await tick();await pushGH(token,res,encData,pend);msg.textContent='Đã lưu. Web cập nhật cho mọi người sau khoảng 1 phút. Đang mở bản mới…';}
 else msg.textContent='Đã áp dụng trên máy này. Đang mở bản mới…';
 try{sessionStorage.setItem('wir_uprep',JSON.stringify(res.report));}catch(e){}
 if(push)await waitWeb(res.B.data.meta.rev,msg);
 await W.keepOnce();setTimeout(()=>location.reload(),push?600:900);}
/* chờ web (GitHub Pages) có đúng bản vừa lưu rồi mới tải lại, để mọi chỗ đều là số trên web */
async function waitWeb(rev,msg){const t0=Date.now();
 while(Date.now()-t0<180000){try{const r=await fetch('rev.txt?t='+Date.now(),{cache:'no-store'});if(r.ok&&+(await r.text()).trim()>=rev){msg.textContent='Đã lên web. Đang mở bản mới…';return;}}catch(e){}
  msg.textContent='Đã lưu. Đang chờ web cập nhật cho mọi người… '+Math.round((Date.now()-t0)/1000)+' giây';await new Promise(z=>setTimeout(z,4000));}}

/* ---- Banquet App / P4G ---- */
const rowsOf=(X,wb)=>wb.SheetNames.filter(n=>wb.Sheets[n]).map(n=>{const ws=wb.Sheets[n];return {name:n,rows:X.utils.sheet_to_json(ws,{header:1,raw:true,defval:null,blankrows:true})};});
const SHEETS={app:['Raw','Danh sách'],p4g:['Outlets','S27','S15','S1','S2','S3','S4','S5','S6','S7','S8','S9','S10','S11','S12','S13','S14','S16','S17','S18','S19','S20','S21','S22','S23','S24','S25','S26','S28','S29','S30']};
const tieDate=n=>{const m=/(\d{1,2})\.(\d{1,2})\.(\d{2,4})(?!.*\d{1,2}\.\d{1,2}\.\d)/.exec(String(n||''));if(!m)return null;const y=m[3].length===2?'20'+m[3]:m[3];const iso=y+'-'+two(+m[2])+'-'+two(+m[1]);return isNaN(Date.parse(iso))?null:iso;};
async function readSrc(kind,fs){const K=KINDS.find(x=>x.k===kind);const m=modal('Đang đọc '+fs.length+' file…');
 try{const X=await loadXLSX();const files=[];
  for(const f of fs){m.h.textContent='Đang đọc '+f.name+'…';await tick();const buf=new Uint8Array(await f.arrayBuffer());
   const wb=X.read(buf,{type:'array',sheets:SHEETS[kind]});files.push({file:f,buf,sheets:rowsOf(X,wb)});}
  const D=W.B.data;let st;
  if(kind==='app'){const o=files.find(x=>C.isBanquetApp(x.sheets));
   if(!o)throw new Error('Không thấy file Banquet App: cần sheet "Raw" có cột Outlet ID, Status, SL 1, POS 1, SL POS 1 (file Home_Delivery_MK1_2_MTD_performance…).');
   const r=C.fromBanquetApp(o.sheets,D.outlet_map||{},o.file.name);if(r.fatal||!r.asOf)throw new Error(r.errors.join(' · ')||'Sheet Raw không có ngày đơn (Date/Time).');
   st={kind,K,src:[o],asOf:r.asOf,warn:r.errors,
    calc:()=>r.schemes,hint:'Ngày = đơn mới nhất trong sheet Raw ('+(r.rawMax?r.rawMax.slice(8,10)+'/'+r.rawMax.slice(5,7)+' '+r.rawMax.slice(11,16):'?')+').'+(r.info&&r.info.noMap?' File gồm cả MK1-2: '+r.info.noMap+' outlet có đơn không thuộc S15/S27, không tính.':'')};}
  else{const pf=files.find(x=>C.isP4GPlan(x.sheets)),tf=files.find(x=>x!==pf&&C.isTieup(x.sheets));
   if(!tf)throw new Error('Không thấy file Tracking Tie-up: cần sheet S27/S15 có cột OutletID, Contract#, TYPE TIE UP.');
   const plan=pf?C.p4gPlanFrom(pf.sheets):((D.p4g_plan||{}).rows||null);
   if(!plan||!plan.length)throw new Error('Chưa có plan P4G: chọn kèm file MKD "Danh sách outlets - Rural (HTT)" (sheet Outlets).');
   const as=tieDate(tf.file.name);
   st={kind,K,src:[tf].concat(pf?[pf]:[]),asOf:as,plan,planNew:!!pf,planFile:pf?pf.file.name:((D.p4g_plan||{}).file||''),warn:[],
    calc:asOf=>{const r=C.fromP4G(tf.sheets,plan,tf.file.name,asOf);st.warn2=r.errors;return r.schemes;},
    hint:(as?'Ngày đoán từ tên file (ví dụ 07.12.26), kiểm lại. ':'Không đoán được ngày từ tên file: nhập ngày của file tie-up. ')+'Plan: '+(pf?'file mới chọn ('+plan.length+' outlet P4G)':'plan đang lưu ('+plan.length+' outlet P4G)')+'.'};}
  previewSrc(m,st);
 }catch(e){console.error(e);m.h.textContent=K.l;m.body.replaceChildren($('p','uperr',e.message||String(e)));}}
function previewSrc(m,st){m.h.textContent=st.K.l;const old=W.B.data.promo||{};
 const wrap=$('div'),top=$('div','uptop');const d0=new Date();const today=d0.getFullYear()+'-'+two(d0.getMonth()+1)+'-'+two(d0.getDate());
 const dl=$('label','update');dl.append($('span',null,'Số liệu đến ngày'));const di=$('input');di.type='date';di.value=st.asOf||today;dl.appendChild(di);if(!st.asOf)di.style.borderColor='#B42318';
 if(st.kind==='app'){di.disabled=true;di.title='Ngày lấy từ đơn mới nhất trong file';}
 const note=$('p','upnote'+(st.asOf?'':' uperr'),st.hint+' Áp dụng: thay số các scheme dưới đây, scheme khác giữ nguyên.');top.append(note,dl);
 const warn=$('p','upnote uperr');
 const tb=$('table','uptb');tb.innerHTML='<thead><tr><th>Code</th><th>S</th><th>Scheme</th><th>4A</th><th>Loại</th><th class="n">Outlet</th><th class="n">Active</th><th class="n">Pass</th><th class="n">Giá trị Pass</th><th></th></tr></thead>';
 const body=$('tbody');tb.appendChild(body);let cur=[];
 function draw(){const asOf=di.value||today;cur=st.calc(asOf).map(s=>Object.assign(s,{asOf}));body.replaceChildren();
  const w=(st.warn||[]).concat(st.warn2||[]);warn.textContent=w.join(' · ');warn.hidden=!w.length;
  cur.forEach(s=>{const r=C.compute(s,null,asOf);const L=Object.assign({n:'Outlet',sold:'Active',pass:'Pass'},s.lab||{});const tr=$('tr');
   const isNew=!(old.schemes||[]).some(x=>x.code===s.code);
   tr.append($('td','mono',s.code),$('td',null,s.S),$('td',null,C.SRC_NAMES[s.code.split('-')[0]]||s.code),$('td',null,s.fixA),$('td',null,s.fixType),
    $('td','n',vn(r.n)),$('td','n',vn(r.nSold)),$('td','n',vn(r.nOk)),$('td','n',vn(r.pay)+' '+r.unit),$('td','mut',isNew?'mới':'thay số'));body.appendChild(tr);});}
 di.onchange=draw;draw();
 const msg=$('p','upmsg'),act=$('div','upact');const tok=getTok();
 const bLocal=$('button','upb2','Chỉ áp dụng trên máy này');bLocal.type='button';
 const bAll=$('button','upb1','Áp dụng và lưu lên web'+(tok||RP()?'':'…'));bAll.type='button';
 const bTok=$('button','uplink','Đổi GitHub token');bTok.type='button';bTok.hidden=!tok&&!RP();bTok.textContent=RP()?'Lưu bằng GitHub token (dự phòng)':'Đổi GitHub token';bTok.onclick=()=>{if(RP()){bAll.dataset.tok='1';run(true);}else askTok();};
 act.append(bTok,$('span','sp'),bLocal,bAll);const tw=$('div','uptw');tw.appendChild(tb);wrap.append(top,warn,tw,msg,act);m.body.replaceChildren(wrap);
 const run=async push=>{bLocal.disabled=bAll.disabled=true;
  try{let token=null;if(push&&(!RP()||bAll.dataset.tok)){token=getTok()||await askTok();if(!token){bLocal.disabled=bAll.disabled=false;return;}}
   if(!/^\d{4}-\d{2}-\d{2}$/.test(di.value))throw new Error('Ngày số liệu không hợp lệ');if(!cur.length)throw new Error('Không có scheme nào để cập nhật');
   if(st.kind==='p4g'&&(st.warn2||[]).length)throw new Error('Chưa áp dụng: '+st.warn2.join(' · '));
   msg.className='upmsg';msg.textContent='Đang tính lại…';await tick();
   const res=await buildSrc(st,cur);res.label=st.K.l.replace(/^Input /,'');await commit(res,push,token,msg);
  }catch(e){console.error(e);msg.className='upmsg uperr';msg.textContent=e.message||String(e);bLocal.disabled=bAll.disabled=false;}};
 bLocal.onclick=()=>run(false);bAll.onclick=()=>run(true);}
async function buildSrc(st,schemes){
 const B=JSON.parse(JSON.stringify(W.B));const D=B.data;const srcs=[],files=[];
 for(const o of st.src){const url='/_blob/'+rnd(16),path='f/'+rnd(8)+'.bin';B.files[url]=path;srcs.push({url,path,bin:await W.enc(o.buf)});
  const isPlan=st.kind==='p4g'&&st.planNew&&o!==st.src[0];
  files.push(Object.assign({name:o.file.name,url,sheets:o.sheets.length,S:[...new Set(schemes.map(s=>s.S))].join(', ')},isPlan?{keep:true,note:'plan P4G'}:{}));}
 const oldUrls=new Set((D.promo&&D.promo.files||[]).map(f=>f.url));
 D.promo=C.mergeSrc(D.promo,schemes,files,W.user||'');
 if(st.kind==='p4g'&&st.planNew){const old=(D.promo.files||[]).filter(f=>f.keep&&f.note==='plan P4G'&&f.name!==st.planFile);D.promo.files=D.promo.files.filter(f=>!old.includes(f));
  D.p4g_plan={rows:st.plan,file:st.planFile,updated:stamp(new Date())};}
 // file nguồn cũ không còn scheme nào dùng thì bỏ
 const used=new Set(D.promo.files.map(f=>f.url));Object.keys(B.files).forEach(u=>{if(oldUrls.has(u)&&!used.has(u))delete B.files[u];});
 // không đụng promo_hist: bản chụp chỉ chốt khi nạp Promotion Online (giữ đúng mốc so tuần)
 const report=schemes.map(s=>{const r=C.compute(s,D.promo.map,s.asOf);return {code:r.code,S:r.S,type:r.type,name:C.nameOf(r,D.promo.names),n:r.n,ok:r.nOk,pay:r.pay,unit:r.unit};});
 D.meta=Object.assign({},D.meta||{},{rev:Date.now(),updated:stamp(new Date()),by:W.user||'',report:null});
 return {B,report,srcs};}

async function build(out,choice,asOf,choiceA,names){
 const B=JSON.parse(JSON.stringify(W.B));const D=B.data;
 const parsed=[];const files=[];const srcs=[];
 for(const o of out){const ok=o.schemes.filter(s=>!s.errors.length);if(!ok.length)continue;
  const url='/_blob/'+rnd(16),path='f/'+rnd(8)+'.bin';B.files[url]=path;
  srcs.push({url,path,bin:await W.enc(o.buf)});
  files.push({name:o.file.name,url,sheets:ok.length,S:[...new Set(ok.map(s=>s.S))].join(', ')});
  ok.forEach(s=>parsed.push(s));}
 const map={};parsed.forEach(s=>{map[s.code]=choice[s.code];});
 D.promo=C.merge(D.promo,parsed,files,asOf,map,W.user||'');
 const nm={};parsed.forEach(s=>{const v=String((names&&names[s.code])||'').trim();nm[s.code]=v||C.suggestName(s);});D.promo.names=Object.assign({},D.promo.names||{},nm);
 const am={};parsed.forEach(s=>{if(choiceA&&choiceA[s.code])am[s.code]=choiceA[s.code];});D.promo.amap=Object.assign({},D.promo.amap||{},am);
 // bản chụp để so tuần sau (khoá = ngày số liệu)
 D.promo_hist=C.addSnapshot(D.promo_hist,C.snapshot(C.computeAll(D.promo),asOf));
 // file nguồn cũ không còn scheme nào dùng thì bỏ khỏi danh sách tải
 const used=new Set(D.promo.files.map(f=>f.url));/* merge() đã giữ file là nguồn ảnh (phFile) */Object.keys(B.files).forEach(u=>{if((W.B.data.promo&&W.B.data.promo.files||[]).some(f=>f.url===u)&&!used.has(u))delete B.files[u];});
 const d=new Date();
 const report=D.promo.schemes.filter(s=>parsed.some(p=>p.code===s.code)).map(s=>{const r=C.compute(s,D.promo.map,asOf);return {code:r.code,S:r.S,type:r.type,name:C.nameOf(r,D.promo.names),n:r.n,ok:r.nOk,pay:r.pay,unit:r.unit};});
 D.meta=Object.assign({},D.meta||{},{rev:Date.now(),updated:stamp(d),by:W.user||'',file:files.map(f=>f.name).join(' + '),asOf,report:null});
 return {B,report,srcs};}
function rnd(n){const a=new Uint8Array(n);crypto.getRandomValues(a);return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('').slice(0,n*2>32?32:n*2);}

/* ---- Cầu nối VPS (14/12): lưu lên web không cần token ----
   Trình duyệt → Firestore (googleapis, máy công ty mở) → VPS ~/apps/wir-relay kiểm giải mã + rev → git push.
   CHỈ tài khoản nhhieu được nhập/lưu dữ liệu (anh Thịnh 14/12). Firebase: tài khoản cầu nối wir@wir.invalid do VPS tạo, mật khẩu = HMAC(khoá dữ liệu).
   Gói gửi kèm owner + proof (= wir_rp, PBKDF2 từ mật khẩu nhhieu lúc đăng nhập); VPS ghim sha256(proof) ở lần đầu, sau đó chỉ nhận đúng proof. */
const UPLOADER='nhhieu';
const FB={key:'AIzaSyDoKZUBguqHmA137tY-lBLBt4UYFuafF6w',p:'tg3-connect-71f4a0-e0667'};
const FS='https://firestore.googleapis.com/v1/projects/'+FB.p+'/databases/(default)/documents/';
const RP=()=>{try{return (W.user===UPLOADER&&(W.rp?W.rp():sessionStorage.getItem('wir_rp')))||'';}catch(e){return '';}};
const hex=u=>Array.from(new Uint8Array(u),b=>b.toString(16).padStart(2,'0')).join('');
async function pushRelay(res,encData,pend,msg){
 msg.textContent='Đang kết nối…';await tick();
 const IT=(op,body)=>window.fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+op+'?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!W.relayPass)throw new Error('Trang chưa tải bản mới: bấm "Đăng xuất", tải lại trang rồi thử lại.');
 const lr=await IT('signInWithPassword',{email:'wir@wir.invalid',password:await W.relayPass(),returnSecureToken:true}),lj=await lr.json().catch(()=>({}));
 if(!lr.ok)throw new Error('Không đăng nhập được cầu nối lưu web ('+((lj.error||{}).message||lr.status)+'). Bấm "Đăng xuất", đăng nhập lại rồi thử lại, hoặc dùng "Lưu bằng GitHub token".');
 const tk=lj.idToken,uid=lj.localId,H={'Authorization':'Bearer '+tk,'Content-Type':'application/json'};
 const job=uid+'_'+Date.now().toString(36)+rnd(4);
 const put=async(col,id,fields)=>{for(let a=0;a<4;a++){const r=await window.fetch(FS+col+'?documentId='+encodeURIComponent(id),{method:'POST',headers:H,body:JSON.stringify({fields})});if(r.ok)return;if(r.status<500&&r.status!==429){let m='';try{m=(await r.json()).error.message;}catch(e){}throw new Error('Firestore '+r.status+(m?': '+m:''));}await new Promise(z=>setTimeout(z,1500*(a+1)));}throw new Error('Firestore không trả lời, thử lại sau');};
 const files=[{path:'data.enc',bin:encData}].concat(pend.map(f=>({path:f.path,bin:f.bin})));
 const CH=900000;const tasks=[];const man=[];
 for(let f=0;f<files.length;f++){const s=b64e(files[f].bin);const n=Math.max(1,Math.ceil(s.length/CH));man.push({path:files[f].path,n,sha:hex(await crypto.subtle.digest('SHA-256',files[f].bin))});
  for(let i=0;i<n;i++)tasks.push([job+'_'+f+'_'+i,s.slice(i*CH,(i+1)*CH)]);}
 let done=0;const now=()=>({timestampValue:new Date().toISOString()});
 const worker=async()=>{while(tasks.length){const [id,z]=tasks.shift();await put('w_up',id,{uid:{stringValue:uid},z:{stringValue:z},t:now()});done++;msg.textContent='Đang gửi '+done+'/'+(done+tasks.length)+' phần…';}};
 await Promise.all([worker(),worker(),worker()]);
 const m={base:W.remoteRev||0,bases:BASES(),rev:res.B.data.meta.rev,files:man,label:res.label||'Promotion Online',codes:(res.report||[]).map(r=>r.code),by:W.user||'',owner:W.user||'',proof:RP()};
 await put('w_job',job,{uid:{stringValue:uid},m:{stringValue:JSON.stringify(m)},t:now()});
 const t0=Date.now();
 while(Date.now()-t0<300000){msg.textContent='Đã gửi, VPS đang kiểm và đẩy lên web… '+Math.round((Date.now()-t0)/1000)+' giây';await new Promise(z=>setTimeout(z,3000));
  const r=await window.fetch(FS+'w_res/'+job,{headers:H,cache:'no-store'});if(r.status===404)continue;if(!r.ok)continue;
  const d=(await r.json()).fields||{};if(d.ok&&d.ok.booleanValue)return;throw new Error((d.msg&&d.msg.stringValue)||'VPS từ chối bản này');}
 throw new Error('VPS chưa xác nhận sau 5 phút. Số đã lưu trên máy này; VPS sẽ tự đẩy khi chạy lại. Tải lại trang sau ít phút để kiểm tra, hoặc dùng "Lưu bằng GitHub token".');}

/* ---- GitHub ---- */
const TK='wir_gh_'+(W.user||'');let TOK=null;
function getTok(){return TOK;}
async function loadTok(){try{const s=localStorage.getItem(TK);if(!s)return;TOK=new TextDecoder().decode(await W.dec(b64d(s)));}catch(e){TOK=null;}}
async function askTok(){
 return new Promise(res=>{const m=modal('GitHub token để lưu lên web');
  const p=$('div','uptok');
  p.innerHTML='<p>Cần nhập 1 lần trên mỗi máy. Token được mã hoá bằng khoá đăng nhập và chỉ nằm trên máy này.</p><ol><li>Mở <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com → Fine-grained token</a> (đăng nhập tài khoản chủ repo).</li><li>Repository access: <b>Only select repositories</b> → <b>winning-in-rural</b>.</li><li>Permissions → Repository → <b>Contents: Read and write</b>.</li><li>Bấm Generate, copy token dán vào ô dưới.</li></ol>';
  const i=$('input','upin');i.type='password';i.placeholder='github_pat_…';i.autocomplete='off';
  const e=$('p','upmsg');const b=$('button','upb1','Lưu token');b.type='button';
  b.onclick=async()=>{const t=i.value.trim();if(!t){e.textContent='Chưa nhập token.';return;}b.disabled=true;e.textContent='Đang kiểm tra…';
   try{const r=await window.fetch('https://api.github.com/repos/'+REPO,{headers:hd(t)});if(!r.ok)throw new Error('Token không dùng được ('+r.status+')');const j=await r.json();if(!(j.permissions&&j.permissions.push))throw new Error('Token chưa có quyền ghi (Contents: Read and write)');
    TOK=t;try{localStorage.setItem(TK,b64e(await W.enc(new TextEncoder().encode(t))));}catch(_){}
    m.close();res(t);}catch(x){e.textContent=x.message;b.disabled=false;}};
  const x=m.box.querySelector('.upx');x.onclick=()=>{m.close();res(null);};
  p.append(i,e,b);m.body.appendChild(p);i.focus();});}
const hd=t=>({'Authorization':'Bearer '+t,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'});
async function gh(t,path,method,body){const r=await window.fetch('https://api.github.com/repos/'+REPO+path,{method:method||'GET',headers:Object.assign({'Content-Type':'application/json'},hd(t)),body:body?JSON.stringify(body):undefined,cache:'no-store'});
 if(!r.ok){let m='';try{m=(await r.json()).message;}catch(e){}const er=new Error('GitHub '+r.status+(m?': '+m:''));er.status=r.status;throw er;}return r.status===204?null:r.json();}
async function pushGH(t,res,encData,pend){
 const ref=await gh(t,'/git/ref/heads/'+BR);const head=ref.object.sha;
 let remoteRev=0;try{const f=await gh(t,'/contents/rev.txt?ref='+head);remoteRev=+atob(f.content.replace(/\n/g,'')).trim()||0;}catch(e){if(e.status!==404)throw e;}
 if(!BASES().includes(remoteRev))throw new Error('Trên web đã có bản mới hơn (vừa có người cập nhật). Tải lại trang rồi upload lại để không ghi đè số của họ.');
 const cm=await gh(t,'/git/commits/'+head);
 const blob=async u8=>(await gh(t,'/git/blobs','POST',{content:b64e(u8),encoding:'base64'})).sha;
 const items=[{path:'data.enc',mode:'100644',type:'blob',sha:await blob(encData)},{path:'rev.txt',mode:'100644',type:'blob',sha:await blob(new TextEncoder().encode(String(res.B.data.meta.rev)+'\n'))}];
 for(const f of pend)items.push({path:f.path,mode:'100644',type:'blob',sha:await blob(f.bin)});
 const tree=await gh(t,'/git/trees','POST',{base_tree:cm.tree.sha,tree:items});
 const msg='Cập nhật '+(res.label||'Promotion Online')+': '+res.report.map(r=>r.code).join(', ')+' ('+(W.user||'web')+')';
 const nc=await gh(t,'/git/commits','POST',{message:msg,tree:tree.sha,parents:[head]});
 await gh(t,'/git/refs/heads/'+BR,'PATCH',{sha:nc.sha,force:false});}
function b64e(u){let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}
function b64d(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}

/* ---- báo kết quả sau khi tải lại ---- */
function toast(){let rep=null;try{rep=JSON.parse(sessionStorage.getItem('wir_uprep')||'null');sessionStorage.removeItem('wir_uprep');}catch(e){}
 if(!rep||!rep.length)return;const m=modal('Đã cập nhật '+rep.length+' scheme');
 const tb=$('table','uptb');tb.innerHTML='<thead><tr><th>S</th><th>Code</th><th>Loại</th><th>Scheme</th><th class="n">Outlet tham gia</th><th class="n">Pass</th><th class="n">Giá trị Pass</th></tr></thead>';
 const b=$('tbody');rep.forEach(r=>{const tr=$('tr');tr.append($('td',null,r.S),$('td','mono',r.code),$('td',null,r.type),$('td',null,r.name),$('td','n',vn(r.n)),$('td','n',vn(r.ok)),$('td','n',r.unit==='đ'?vn(r.pay)+' đ':vn(r.pay)+' '+r.unit));b.appendChild(tr);});
 tb.appendChild(b);const w=$('div','uptw');w.appendChild(tb);m.body.append(w);}

loadTok().then(()=>{header();toast();});
})();
