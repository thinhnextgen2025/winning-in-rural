/* wir-core.js · Lõi đọc và tính file "Outlet Promotion Payment" (Promotion Online export).
   Chạy được cả trình duyệt (window.PromoCore) lẫn Node (module.exports).
   Mỗi sheet = 1 scheme; khoá scheme = Group No (dòng "Group No:"), không phụ thuộc tên sheet.
   Luật tính (anh Thịnh duyệt 07/12/2026):
   - Sell-in: actual két ≥ estimate két → chi = estimate; còn lại 0. (Actual Cash của hệ thống là tỷ lệ, không phải số chi.)
   - Sell-out: mỗi outlet chi = min(estimate, actual); tổng bị chặn ở trần allocation/budget nếu đọc được trong Objective.
   - Display: đạt = actual két ≥ estimate két VÀ có ảnh đánh X ở đủ các tháng trong timing (mặc định 1 ảnh/tháng) → chi = estimate.
   - Estimate két = 0 mà estimate chi > 0: coi là đạt khi actual ≥ 0, và báo issue để kiểm. */
(function(){
'use strict';
const TYPES=['Sell-in','Sell-out','Display','Khác'];
/* loại đã xác nhận với anh Thịnh; code mới thì đoán theo chữ, người upload sửa được */
const DEFAULT_TYPE={'136235':'Sell-in','136572':'Sell-in','136568':'Display',
 '137167':'Sell-in','137169':'Sell-in','137760':'Sell-in','137761':'Sell-in','136471':'Sell-in',
 '137465':'Sell-out','137466':'Sell-out','137481':'Sell-out','137540':'Sell-out','136473':'Display','137216':'Display','137804':'Sell-out'};
/* anh Thịnh 14/12: Mass Display (137221/137250, MKD Buy & Display Small Outlet) KHÔNG theo dõi trên web WR → bỏ qua khi đọc file */
const EXCLUDE={'137221':'Mass Display','137250':'Mass Display'};

const str=v=>v==null?'':String(v).trim();
/* đọc 1 con số dạng chữ: "1,180" "1.000.000" "1.5" "1,5" "-3" */
function num(t){t=str(t).replace(/\s/g,'');if(!t)return NaN;const neg=/^-/.test(t);t=t.replace(/^[-+]/,'');
 let v;
 if(/^\d{1,3}(\.\d{3})+$/.test(t))v=+t.replace(/\./g,'');           // 1.000.000
 else if(/^\d{1,3}(,\d{3})+$/.test(t))v=+t.replace(/,/g,'');         // 1,180
 else if(/^\d{1,3}(,\d{3})+\.\d+$/.test(t))v=+t.replace(/,/g,'');    // 1,180.5
 else if(/^\d{1,3}(\.\d{3})+,\d+$/.test(t))v=+t.replace(/\./g,'').replace(',','.'); // 1.180,5
 else if(/^\d+([.,]\d+)?$/.test(t))v=+t.replace(',','.');            // 12 · 1.5 · 1,5
 else v=NaN;
 return neg?-v:v;}
/* số két trong chuỗi "20Bix + 5Tss" = tổng các số đứng trước mã SKU; ô số thì lấy nguyên */
function qty(v){if(v==null||v==='')return 0;if(typeof v==='number')return v;const s=String(v);
 if(!/[A-Za-z]/.test(s)){const n=num(s);return isNaN(n)?0:n;}
 let t=0;s.replace(/(-?\d[\d.,]*)\s*[A-Za-z]/g,(m,n)=>{const x=num(n);if(!isNaN(x))t+=x;return m;});return t;}
const p2=n=>String(n).padStart(2,'0');
/* ngày ảnh → "yyyy-mm-dd hh:mm" theo giờ ghi trong file (giờ Việt Nam), không đổi múi giờ */
function serialToISO(v){const d=new Date(Math.round((v-25569)*864e5));return d.getUTCFullYear()+'-'+p2(d.getUTCMonth()+1)+'-'+p2(d.getUTCDate())+' '+p2(d.getUTCHours())+':'+p2(d.getUTCMinutes());}
function dateToISO(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+' '+p2(d.getHours())+':'+p2(d.getMinutes());} // Date từ cellDates = giờ địa phương như trong file
function textDate(s){const m=/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(str(s));if(!m)return null;let y=+m[3];if(y<100)y+=2000;
 const iso=y+'-'+p2(+m[2])+'-'+p2(+m[1]);if(!validISO(iso))return null;return iso+' '+p2(+(m[4]||0))+':'+p2(+(m[5]||0));}
function dmy(s){const m=/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(str(s));if(!m)return null;let y=+m[3];if(y<100)y+=2000;
 const iso=y+'-'+p2(+m[2])+'-'+p2(+m[1]);return validISO(iso)?iso:null;}
function validISO(iso){if(!iso)return false;const [y,m,d]=iso.split('-').map(Number);const t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;}
function months(a,b){const r=[];if(!a||!b)return r;let [y,m]=a.split('-').map(Number);const [y2,m2]=b.split('-').map(Number);
 for(let i=0;i<60&&(y<y2||(y===y2&&m<=m2));i++){r.push(y+'-'+p2(m));m++;if(m>12){m=1;y++;}}return r;}

/* ---------- đọc 1 sheet ---------- */
/* rows: mảng 2 chiều (sheet_to_json header:1, raw:true); merges: ws['!merges'] (tuỳ chọn, toạ độ tính từ ô đầu của rows) */
function parseSheet(name,rows,fileName,merges){
 const R=rows||[];const info={};const LAB={'group no':'group','brand - sku item':'brand','timing':'timing','promotion kind / ratio':'kind','objective':'objective'};
 let hdr=-1;
 for(let i=0;i<Math.min(R.length,40);i++){const r=R[i]||[];
  for(let j=0;j<r.length;j++){const t=str(r[j]).replace(/:$/,'').trim().toLowerCase();
   if(LAB[t]&&info[LAB[t]]==null){let v=null;for(let k=j+1;k<r.length;k++){if(r[k]!=null&&str(r[k])!==''){v=r[k];break;}}info[LAB[t]]=str(v);}
   if(t==='s/no'&&hdr<0)hdr=i;}
 }
 const g=str(info.group).replace(/\.0+$/,'');
 const sc={code:g||str(name),sheet:str(name),file:fileName||'',brand:info.brand||'',timingText:info.timing||'',kind:info.kind||'',objective:info.objective||'',errors:[],outlets:[]};
 // số lẻ ngay sau Objective (ví dụ dòng 9 có số đã chốt)
 if(hdr>0){for(let i=0;i<hdr;i++){const r=R[i]||[];if(r.some(c=>/^objective/i.test(str(c))))
  for(let k=i+1;k<hdr;k++){const v=(R[k]||[]).filter(c=>c!=null&&str(c)!=='');if(v.length===1&&typeof v[0]==='number'){sc.note9=v[0];break;}}}}
 const tm=/(\S+)\s+to\s+(\S+)/i.exec(sc.timingText);const t1=/^\s*(\S+)/.exec(sc.timingText);
 sc.t0=tm?dmy(tm[1]):t1?dmy(t1[1]):null;sc.t1=tm?dmy(tm[2]):null;
 const S=/(?:^|[^A-Z0-9])S(\d{2})(?![0-9])/i.exec(sc.kind)||/(?:^|[^A-Z0-9])S(\d{2})(?![0-9])/i.exec(fileName||'');sc.S=S?'S'+S[1]:'?';
 if(hdr<0){sc.errors.push('Không thấy dòng tiêu đề S/No');return sc;}
 const top=R[hdr]||[],sub=R[hdr+1]||[];const W=Math.max(top.length,sub.length);
 // khoảng cột của nhóm Estimate / Actual: theo merge nếu có, không thì từ chữ nhóm tới chữ nhóm kế tiếp ở dòng tiêu đề
 const grp={};const starts=[];for(let j=0;j<W;j++){if(str(top[j]))starts.push(j);}
 ['estimate','actual'].forEach(k=>{const j=starts.find(x=>str(top[x]).toLowerCase()===k);if(j==null)return;
  let e=null;(merges||[]).forEach(m=>{if(m.s.r===hdr&&m.s.c===j)e=m.e.c;});
  if(e==null){const nx=starts.find(x=>x>j);e=nx!=null?nx-1:W-1;}grp[k]=[j,e];});
 const inG=(k,j)=>grp[k]&&j>=grp[k][0]&&j<=grp[k][1];
 const C={};
 for(let j=0;j<W;j++){let t=str(sub[j]);if(!t)t=str(top[j]);if(!t)continue;const l=t.toLowerCase();
  let k=null;
  if(l==='id')k='id';else if(l==='name')k='name';else if(l==='address')k='addr';else if(l==='req. id')k='req';else if(l==='distributor')k='dist';
  else if(l==='total sales'||l==='cash'||l==='beer gratis'){const side=inG('actual',j)?'a':inG('estimate',j)?'e':null;
   if(side)k=side+(l==='total sales'?'S':'G');if(k&&k.endsWith('G'))C[k+'name']=C[k+'name']||l;}
  else if(l==='gratis req.')k='gr';else if(l==='ok')k='ok';else if(l==='note')k='note';else if(l==='payment doc.')k='pdoc';else if(l==='payment date')k='pdate';else if(l==='s/no')k='sno';
  if(k&&C[k]==null)C[k]=j;}
 ['id','eS','eG','aS','aG'].forEach(k=>{if(C[k]==null)sc.errors.push('Thiếu cột '+({id:'ID',eS:'Estimate Total Sales',eG:'Estimate Cash/Gratis',aS:'Actual Total Sales',aG:'Actual Cash/Gratis'})[k]);});
 if(sc.errors.length)return sc;
 sc.gCol=C.eGname||'';sc.photoForm=C.ok!=null;
 let cur=null;
 for(let i=hdr+2;i<R.length;i++){const r=R[i]||[];
  const id=r[C.id];const sno=C.sno!=null?r[C.sno]:null;
  if(str(sno).toLowerCase()==='total'||(r.slice(0,4).some(c=>str(c).toLowerCase()==='total')))break;
  const isId=(typeof id==='number'&&id>1e6)||/^\d{7,}$/.test(str(id));
  if(isId){cur={oid:String(typeof id==='number'?Math.round(id):str(id)),name:str(r[C.name]),addr:str(r[C.addr]),req:C.req!=null?str(r[C.req]):'',dist:str(r[C.dist]),
    eS:str(r[C.eS]),eQ:qty(r[C.eS]),eG:qty(r[C.eG]),eGs:typeof r[C.eG]==='string'?str(r[C.eG]):'',aS:str(r[C.aS]),aQ:qty(r[C.aS]),aG:qty(r[C.aG]),
    gr:r[C.gr]==null?null:r[C.gr],ok:C.ok!=null?str(r[C.ok]):'',note:C.note!=null?str(r[C.note]):'',pdoc:C.pdoc!=null?str(r[C.pdoc]):'',pdate:C.pdate!=null?str(r[C.pdate]):'',ph:[]};
   sc.outlets.push(cur);continue;}
  if(!cur)continue;
  // dòng ảnh: có ô ngày (số serial Excel, Date của cellDates, hoặc chữ dd/mm/yyyy hh:mm)
  let iso=null;for(let j=0;j<r.length;j++){const v=r[j];
   if(v instanceof Date&&!isNaN(v)){iso=dateToISO(v);break;}
   if(typeof v==='number'&&v>40000&&v<80000){iso=serialToISO(v);break;}
   if(typeof v==='string'){const t=textDate(v);if(t){iso=t;break;}}}
  if(iso){const okv=C.ok!=null?str(r[C.ok]):r.some(c=>str(c).toUpperCase()==='X')?'X':'';
   cur.ph.push({t:iso,x:okv.toUpperCase()==='X'?1:0});}
 }
 if(!sc.photoForm&&sc.outlets.some(o=>o.ph.length))sc.photoForm=true;
 return sc;
}
/* giữ mọi sheet có dạng Outlet Promotion Payment (kể cả 0 outlet) để số cũ không còn sót */
/* 14/12: bỏ scheme không theo dõi (EXCLUDE / Mass Display) và bỏ sheet trùng Group No (giữ sheet đầu). Danh sách bị bỏ ở .excluded / .dups */
function parseWorkbook(sheets,fileName){const all=sheets.map(s=>parseSheet(s.name,s.rows,fileName,s.merges)).filter(s=>!s.errors.length||s.kind||s.timingText);
 const out=[],seen=new Set();out.excluded=[];out.dups=[];
 all.forEach(s=>{if(EXCLUDE[s.code]||isMass(s)){out.excluded.push({code:s.code,sheet:s.sheet,why:EXCLUDE[s.code]||'Mass Display'});return;}
  if(!s.errors.length&&seen.has(s.code)){out.dups.push({code:s.code,sheet:s.sheet});return;}if(!s.errors.length)seen.add(s.code);out.push(s);});
 return out;}

/* ---------- phân loại ---------- */
/* Mass Display (Buy & Display Small Outlet, Trade 05/11). Anh Thịnh 14/12: không theo dõi trên web WR (xem EXCLUDE). */
function isMass(sc){return /mass\s*display|display\s*small\s*outlet/i.test(str(sc.kind)+' '+str(sc.objective)+' '+str(sc.sheet));}
function guessType(sc){const t=(sc.kind+' '+sc.objective).toLowerCase();
 if(isMass(sc))return 'Display';
 if(/trưng bày|chụp hình|display/.test(t)||sc.photoForm)return 'Display';
 if(/chỉ tiêu doanh số|target|chiller/.test(t))return 'Sell-in';
 if(/uống|tặng\s*\d*\s*(lon|ly|chai)|sampling|\btme\b|sell.?out/.test(t))return 'Sell-out';
 return 'Khác';}
function typeOf(sc,map){if(sc.src&&sc.fixType)return sc.fixType;const m=(map&&map[sc.code])||DEFAULT_TYPE[sc.code];return m&&TYPES.includes(m)?m:guessType(sc);}
function unitOf(sc,type){const t=(sc.kind+' '+sc.objective).toLowerCase();
 const mx=Math.max(0,...sc.outlets.map(o=>o.eG));
 if(mx>=1000||(sc.gCol==='cash'&&type==='Display'&&mx>=1000))return 'đ';
 if(type==='Display'){const m=/-?[\d.,]+\s*([A-Za-z]+)/.exec((sc.outlets.find(o=>/[A-Za-z]/.test(o.eGs||''))||{}).eGs||'');return 'thùng'+(m?' '+m[1].toUpperCase():'');}
 if(/chiller/.test(t))return 'chiller';if(/\bly\b/.test(t))return 'ly';return 'suất';}
/* trần budget/allocation trong Objective. "Budget 2M: 216,074,176" → 216.074.176 (lấy số lớn có ngăn nghìn sau chữ budget) */
function budgetOf(obj){const o=str(obj);const r={};
 const bi=o.search(/budget/i);
 if(bi>=0){const seg=o.slice(bi).split(/;|\n/)[0];const ns=(seg.match(/\d{1,3}(?:[.,]\d{3})+|\d{4,}/g)||[]).map(x=>+x.replace(/[.,]/g,''));if(ns.length)r.money=Math.max(...ns);}
 let m=/(\d[\d.,]*)\s*pax(?!\s*\/)/i.exec(o);if(m)r.pax=num(m[1]);
 else{m=/(\d[\d.,]*)\s*ly\b/i.exec(o);if(m)r.pax=num(m[1]);
  else{m=/allocat\w*\s*:?\s*(\d[\d.,]*)\s*(?:$|[;,.])/i.exec(o);if(m)r.pax=num(m[1]);}}
 m=/(\d[\d.,]*)\s*outlet/i.exec(o);if(m)r.outlet=num(m[1]);
 return r;}

/* ---------- tính 1 scheme ---------- */
function compute(sc,map,asOfDefault){
 const type=typeOf(sc,map);const asOf=sc.asOf||asOfDefault||'';
 const span=months(sc.t0,sc.t1);const asM=asOf.slice(0,7);
 const past=span.filter(m=>m<asM);const ended=!!(sc.t1&&asOf&&sc.t1<asOf);
 const unit=sc.src&&sc.unit?sc.unit:unitOf(sc,type);
 /* 14/12 · scheme ngoài Promotion Online (src: 'app' = app Mini-banquet: Home Delivery, In-home; 'p4g' = P4G so với plan HTT).
    Số đã tính sẵn lúc dựng (met, pay, st, note); không áp luật két/ảnh của Promotion Online. */
 const O=sc.outlets.map(o=>{const r=Object.assign({},o);
  if(sc.src){r.met=!!o.met;r.pay=o.pay||0;r.st=o.st||'';r.e0=false;
   if(type==='Display'){r.okAll=r.onTrack=r.met;r.phPast=r.phFull=true;r.phM=[];r.phMN=0;r.phN=0;r.phX=0;r.phOut=0;r.phNeed=0;}
   r.sys=o.aG||0;return r;}
  r.e0=o.eQ===0&&o.eG>0;                    // estimate két = 0 mà vẫn có estimate chi
  r.met=r.e0?o.aQ>=0:(o.eQ>0&&o.aQ>=o.eQ);
  if(type==='Sell-in'){r.pay=r.met?o.eG:0;r.st=r.met?'Đạt':o.aQ>0?'Chưa đạt':'Chưa bán';}
  else if(type==='Sell-out'){r.pay=Math.max(0,Math.min(o.eG,o.aG));r.met=o.eG>0&&o.aG>=o.eG;r.st=r.met?'Đủ estimate':r.pay>0?'Có chi một phần':o.aQ>0?'Bán chưa đủ 1 suất':'Chưa bán';}
  else if(type==='Display'){
   const xm=[...new Set(o.ph.filter(p=>p.x).map(p=>p.t.slice(0,7)))];
   const pm=xm.filter(m=>span.includes(m)).sort();      // chỉ tháng nằm trong timing, mỗi tháng tính 1
   r.phM=pm;r.phMN=pm.length;r.phN=o.ph.length;r.phX=o.ph.filter(p=>p.x).length;r.phOut=xm.length-pm.length;r.phNeed=span.length;
   r.phFull=span.length>0&&span.every(m=>pm.includes(m));r.phPast=past.every(m=>pm.includes(m));
   r.okAll=r.met&&r.phFull;r.onTrack=r.met&&r.phPast;r.pay=r.okAll?o.eG:0;
   r.st=r.okAll?'Đạt':!r.met?(o.aQ>0?'Chưa đủ két':'Chưa bán'):r.phPast?'Đúng tiến độ':'Thiếu ảnh';}
  else{r.pay=0;r.st=o.aQ>0?'Có bán':'Chưa bán';}
  r.sys=o.aG;return r;});
 const sum=k=>O.reduce((a,o)=>a+(+o[k]||0),0);
 const nOk=type==='Display'?O.filter(o=>o.okAll).length:O.filter(o=>o.met).length;
 const budget=budgetOf(sc.objective);
 const res={code:sc.code,sheet:sc.sheet,S:sc.S,type,unit,file:sc.file,asOf,brand:sc.brand,timingText:sc.timingText,t0:sc.t0,t1:sc.t1,kind:sc.kind,objective:sc.objective,note9:sc.note9,
  span,past,ended,budget:sc.src?{}:budget,outlets:O,src:sc.src||'',fixA:sc.fixA||'',fixType:sc.fixType||'',lab:sc.lab||null,note:sc.note||'',phFrom:sc.phFrom||'',phFile:sc.phFile||'',
  n:O.length,nSold:O.filter(o=>o.aQ>0).length,nOk,pay:sum('pay'),est:sum('eG'),sys:sum('sys'),
  eQ:sum('eQ'),aQ:sum('aQ')};
 // sell-out: tổng chi chặn ở trần allocation (đơn vị quà) hoặc budget (đ)
 res.payRaw=res.pay;
 if(type==='Sell-out'&&!sc.src){const cap=unit==='đ'?budget.money:budget.pax;if(cap!=null&&!isNaN(cap)&&res.pay>cap){res.pay=cap;res.capped=cap;}}
 if(type==='Display'){res.nVol=O.filter(o=>o.met).length;res.nTrack=O.filter(o=>o.onTrack).length;res.payTrack=O.filter(o=>o.onTrack).reduce((a,o)=>a+o.eG,0);res.phNeed=span.length;}
 res.pct=res.n?res.nOk/res.n:0;
 if(sc.t0&&sc.t1&&asOf){const a=Date.parse(sc.t0),b=Date.parse(sc.t1)+864e5,c=Date.parse(asOf)+864e5;res.tPct=Math.max(0,Math.min(1,(c-a)/(b-a)));res.daysLeft=Math.round((b-c)/864e5);}
 return res;}

/* ---------- lỗi / thiếu dữ liệu ---------- */
function dateTokens(s){const r=[];String(s||'').replace(/(\d{1,2})\/(\d{1,2})(?:\/(\d{1,4}))?/g,(m,d,mo,y)=>{r.push({d:+d,m:+mo,y:y?(+y<100?2000+ +y:+y):null,raw:m});return m;});return r;}
function issues(list){
 const I=[];const add=(cat,sc,msg,outlets)=>I.push({cat,code:sc.code,S:sc.S,type:sc.type,msg,outlets:outlets||[]});
 (list||[]).forEach(sc=>{const O=sc.outlets||[];if(sc.src)return;
  const ob=str(sc.objective);
  if(!ob||ob.length<=2)add('Objective trống',sc,'Objective chỉ ghi "'+ob+'" · không biết budget/allocation');
  if(!sc.t0||!sc.t1)add('Ngày trong tên sai',sc,'Timing trên hệ thống thiếu hoặc không đọc được: "'+(sc.timingText||'')+'"');
  const nd=O.filter(o=>!o.dist);if(nd.length)add('Outlet trống NPP',sc,nd.length+' outlet không có Distributor',nd);
  const e0=O.filter(o=>o.e0);if(e0.length)add('Estimate két = 0',sc,e0.length+' outlet có estimate chi nhưng estimate két = 0 · đang tính là đạt',e0);
  // ngày trong tên scheme
  const par=/\(([^()]*\d{1,2}\/\d{1,2}[^()]*)\)/.exec(sc.kind||'');
  if(par&&sc.t0){const tk=dateTokens(par[1]);const all=dateTokens(sc.kind);
   const bad=tk.filter(t=>{const y=t.y||+sc.t0.slice(0,4);const iso=y+'-'+p2(t.m)+'-'+p2(t.d);return t.m>=1&&t.m<=12&&t.d>=1&&!validISO(iso);});
   if(bad.length)add('Ngày trong tên sai',sc,'Tên ghi "'+bad.map(b=>b.raw).join(', ')+'" · ngày không có thật (hệ thống: '+sc.timingText+')');
   if(tk.length>=2){const s0=tk[0];const sd=+sc.t0.slice(8,10),sm=+sc.t0.slice(5,7);
    if(s0.m>=1&&s0.m<=12&&(s0.d!==sd||s0.m!==sm))add('Ngày trong tên sai',sc,'Tên ghi bắt đầu '+s0.raw+' · hệ thống bắt đầu '+String(sc.timingText).split(/\s+to\s+/i)[0]);
    if(sc.t1){const ed=+sc.t1.slice(8,10),em=+sc.t1.slice(5,7);const anyEnd=all.some(t=>t.d===ed&&t.m===em);
     if(!anyEnd&&!bad.length)add('Ngày trong tên sai',sc,'Tên ghi kết thúc '+tk[tk.length-1].raw+' · hệ thống kết thúc '+(String(sc.timingText).split(/\s+to\s+/i)[1]||'–'));}}
  }
  if(sc.type==='Display'){
   const miss=O.filter(o=>o.met&&!o.phPast);if(miss.length)add('Display thiếu ảnh',sc,miss.length+' outlet đủ két nhưng thiếu ảnh tháng đã qua',miss);
   const nox=O.filter(o=>o.phN>o.phX);if(nox.length)add('Ảnh chưa được duyệt',sc,nox.length+' outlet có ảnh chưa đánh X ở cột OK',nox);
   const out=O.filter(o=>o.phOut>0);if(out.length)add('Ảnh chưa được duyệt',sc,out.length+' outlet có ảnh X nằm ngoài timing (không tính)',out);}
  if(sc.type==='Sell-out'){const ov=O.filter(o=>o.sys>o.eG);if(ov.length)add('Sell-out vượt estimate',sc,ov.length+' outlet hệ thống tính vượt estimate · chỉ chi bằng estimate',ov);}
  if(sc.capped!=null)add('Vượt budget',sc,'Tổng chi theo outlet '+(sc.unit==='đ'?sc.payRaw.toLocaleString('vi-VN')+' đ':sc.payRaw+' '+sc.unit)+' vượt trần '+(sc.unit==='đ'?sc.capped.toLocaleString('vi-VN')+' đ':sc.capped+' '+sc.unit)+' · đã chặn ở trần');
  else{if(sc.unit!=='đ'&&sc.budget&&sc.budget.pax&&sc.pay>sc.budget.pax)add('Vượt budget',sc,'Chi '+sc.pay+' '+sc.unit+' > allocation '+sc.budget.pax);
   if(sc.unit==='đ'&&sc.budget&&sc.budget.money&&sc.pay>sc.budget.money)add('Vượt budget',sc,'Chi '+sc.pay.toLocaleString('vi-VN')+' đ > budget '+sc.budget.money.toLocaleString('vi-VN')+' đ');}
  const np=O.filter(o=>o.pay>0&&!o.pdoc);if(sc.ended&&np.length)add('Chưa có chứng từ chi',sc,'Đã kết thúc · '+np.length+' outlet đủ điều kiện chi nhưng chưa có Payment Doc.',np);
  const pk=sc.type==='Display'?(sc.nTrack||0)/(sc.n||1):sc.pct;
  if(!sc.ended&&sc.daysLeft!=null&&sc.daysLeft<=30&&sc.n>0&&pk<0.5)add('Sắp hết hạn, đạt thấp',sc,'Còn '+sc.daysLeft+' ngày · '+(sc.type==='Display'?'đúng tiến độ ':'đạt ')+Math.round(pk*100)+'% outlet',O.filter(o=>!(sc.type==='Display'?o.onTrack:o.met)));
 });
 return I;}

/* ---------- gộp bản upload mới (khoá = code = Group No) ---------- */
/* 14/12: file "PromoRequest" (.xls) không có dòng ảnh trưng bày. Scheme có ảnh ở bản cũ mà bản mới không có ảnh nào
   → giữ ảnh cũ theo outlet, ghi phFrom = ngày bản cũ để web báo đỏ "ảnh lấy từ file ngày …". */
function carryPhotos(oldS,newS){const hasPh=s=>(s.outlets||[]).some(o=>(o.ph||[]).length);
 if(!oldS||hasPh(newS)||!hasPh(oldS))return newS;const m=new Map(oldS.outlets.map(o=>[o.oid,o.ph||[]]));
 const outs=newS.outlets.map(o=>Object.assign({},o,{ph:(m.get(o.oid)||[]).slice()}));if(!outs.some(o=>o.ph.length))return newS;
 /* phFile: file chứa ảnh gốc, giữ link tải khi dọn file cũ */
 return Object.assign({},newS,{photoForm:true,phFrom:oldS.phFrom||oldS.asOf||'?',phFile:oldS.phFile||oldS.file||'',outlets:outs});}
function merge(old,parsed,files,asOf,map,by){
 const P=JSON.parse(JSON.stringify(old||{schemes:[],files:[],map:{}}));P.map=Object.assign({},P.map||{},map||{});
 parsed=parsed.map(s=>carryPhotos((P.schemes||[]).find(x=>x.code===s.code),s));
 const codes=new Set(parsed.map(s=>s.code));
 P.schemes=(P.schemes||[]).filter(s=>!codes.has(s.code)&&!EXCLUDE[s.code]).concat(parsed.map(s=>Object.assign({},s,{asOf})));
 const fn=new Set(files.map(f=>f.name));P.files=(P.files||[]).filter(f=>!fn.has(f.name)&&(f.keep||P.schemes.some(s=>s.file===f.name||s.phFile===f.name))).concat(files);
 P.asOf=asOf;P.updated=new Date().toISOString();P.by=by||'';return P;}
/* ngày chốt ở CUỐI tên file: "..._7.12.xlsx" → yyyy-12-07 (năm = năm truyền vào). Không chắc thì trả null để hỏi người dùng. */
function asOfFromName(n,year){const b=String(n||'').replace(/\.(xlsx|xlsm|xls)$/i,'');
 const m=/(?:^|[^\d.])(\d{1,2})\.(\d{1,2})$/.exec(b);if(!m)return null;
 const iso=year+'-'+p2(+m[2])+'-'+p2(+m[1]);return validISO(iso)?iso:null;}

/* ---------- 4A (anh Thịnh duyệt 07/12: TIP 4k/8k = A3) ---------- */
const AS=['A1','A2','A3','A4'];
const DEFAULT_A={'136235':'A3','136572':'A3','136568':'A3','137167':'A3','137169':'A3','137760':'A3','137761':'A3','136471':'A3','136473':'A3',
 '137465':'A4','137466':'A4','137481':'A4','137540':'A4','137216':'A4','137804':'A4'};
/* code chưa có trong bảng: Sell-out → A4, còn lại → A3, đánh dấu guess để báo Issues */
function aOf(sc,amap){if(sc.src&&sc.fixA)return {a:sc.fixA,guess:false};const m=(amap&&amap[sc.code])||DEFAULT_A[sc.code];if(m&&AS.includes(m))return {a:m,guess:false};
 return {a:sc.type==='Sell-out'?'A4':'A3',guess:true};}
/* outlet còn thiếu gì để đạt: số két thiếu, các tháng thiếu ảnh (display), tỷ lệ tiến độ 0–1 */
function gapOf(o,sc){const r={k:Math.max(0,(o.eQ||0)-(o.aQ||0)),ph:[],p:0};
 const pk=o.eQ>0?Math.min(1,(o.aQ||0)/o.eQ):(o.met?1:0);
 if(sc.type==='Display'){r.ph=(sc.span||[]).filter(m=>!(o.phM||[]).includes(m));const need=(sc.span||[]).length||1;r.p=(pk+Math.min(1,(o.phMN||0)/need))/2;}
 else if(sc.type==='Sell-out'){r.p=o.eG>0?Math.min(1,(o.aG||0)/o.eG):pk;}
 else r.p=pk;
 return r;}
/* tên hiển thị kiểu business (anh Thịnh duyệt 07/12). Lưu ở promo.names {group: tên}; group mới thì gợi ý theo quy tắc dưới. */
function shortKind(k){return str(k).replace(/^VA\d+[-_ ]*/,'').replace(/^(LME|TME)[-_ ]*/i,'').replace(/^S\d{2}[-_ ]*/i,'').replace(/^(LME|TME)[-_ ]*/i,'').replace(/^Win+ing Rural[-_ ]*/i,'').replace(/\s*\([^()]*\d{1,2}\/\d{1,2}[^()]*\)\s*/g,' ').replace(/,?\s*(prolong|kéo dài).*$/i,'').replace(/\s+/g,' ').trim();}
function skuOf(t,pack){t=str(t);const m=/\b(BIX|BXB|BXP|HNK|TGR|LRB)\b/.exec(t);if(m)return m[1];
 if(/bivina\s*export/i.test(t))return /chai|két|ket/i.test(pack)?'BXB':'BIX';return t;}
function suggestName(sc){const k=shortKind(sc.kind);const biv=/bix|bxb|bivina/i.test(k);
 if(isMass(sc)){const n=(/(\d+)\s*(?:thùng|két|ket)/i.exec(k)||/mua\s*(\d+)/i.exec(k)||[])[1];const g=(/(?:nhận|tặng)\s*(\d+)\s*thùng/i.exec(k)||[])[1];
  return 'Mass Display'+(n?' '+n+' thùng HVN':'')+(g?' + '+g+' thùng BVN/tháng':'');}
 const one=sc.t0&&sc.t1&&sc.t0.slice(0,7)===sc.t1.slice(0,7)?' T'+(+sc.t0.slice(5,7)):'';
 let m=/chỉ tiêu doanh số\s*([\d.,]+)/i.exec(k);
 if(m){const v=num(m[1]);const kk=v>=1000?(v/1000)+'K':String(v);
  const br=/heineken|tiger/i.test(k)?'HNK/Tiger':/larue|bivina|bia vi[eệ]t/i.test(k)?'Larue/Bivina/BV':/hvn/i.test(k)?'all HVN':'';
  return ('TIP '+kk+' '+br).trim()+one;}
 m=/tặng\s*(\d+)\s*chiller/i.exec(k);
 if(m){const n=(/mua\s*(\d+)/i.exec(k)||[])[1]||'1';return 'Distribution '+(biv?'Bivina '+n+' két BIX/BXB':n+' két')+' + '+m[1]+' chiller';}
 m=/trưng bày\s*(\d+)\s*(két|thùng)/i.exec(k);
 if(m){const g=/tặng\s*(\d+)\s*thùng\s*([A-Za-z]{2,4})?/i.exec(k);
  return 'Display '+m[1]+' két'+(biv?' Bivina':'')+(g?' + '+g[1]+' thùng'+(g[2]?' '+g[2].toUpperCase():'')+(/mỗi tháng/i.test(k)?'/tháng':''):'');}
 const gift=(n,u)=>n+' '+u+(u==='lon'&&biv?' BIX':'');
 m=/uống\s*(\d+)\s*(chai|lon)\s*(.+?)\s*(?:tại quán\s*)?tặng\s*(\d+)\s*(lon|ly|chai)/i.exec(k);
 if(m)return 'TONT '+m[1]+' '+m[2]+' '+skuOf(m[3],m[2])+' + '+gift(m[4],m[5].toLowerCase());
 m=/mua\s*(\d+)\s*(két|ket|thùng)\s*(.+?)\s*tặng\s*(\d+)\s*(lon|ly|chai)/i.exec(k);
 if(m){const u=/thùng/i.test(m[2])?'thùng':'két';return 'TOFT '+m[1]+' '+u+' '+skuOf(m[3],u)+' + '+gift(m[4],m[5].toLowerCase());}
 return k||sc.code;}
function nameOf(sc,names){return (names&&str(names[sc.code]))||suggestName(sc);}
/* bản chụp gọn để so tuần sau: theo scheme × outlet [đạt, actual két, số tháng ảnh X, chi] */
function snapshot(list,asOf){const sch={};(list||[]).forEach(sc=>{const o={};(sc.outlets||[]).forEach(x=>{o[x.oid]=[(sc.type==='Display'?x.okAll:x.met)?1:0,x.aQ||0,x.phMN||0,x.pay||0];});
 sch[sc.code]={S:sc.S,type:sc.type,unit:sc.unit,n:sc.n,ok:sc.nOk,pay:sc.pay,o};});return {asOf:asOf||'',sch};}
function addSnapshot(hist,snap){const H=(hist||[]).filter(h=>h.asOf!==snap.asOf);H.push(snap);H.sort((a,b)=>a.asOf<b.asOf?-1:1);return H.slice(-26);}

/* ---------- 14/12 · nguồn ngoài Promotion Online (nút "Input Banquet App tracking" / "Input P4G tracking") ----------
   Banquet App = file "Home_Delivery_MK1_2_MTD_performance…" (app Mini-banquet, chủ anh Tú): sheet Raw (đơn) + Danh sách (outlet đăng ký Home Delivery).
     Raw lệch tiêu đề: cột "Volume" là tên SKU, "SL 1" là số két, "SL POS 1" là số quà. Đơn hợp lệ = Đã giao + Đã duyệt + Nợ quà.
     Home Delivery = Phân loại Activities "Home Delivery" (túi đá). In-home = POS 1 chứa "TRƯNG BÀY TẠI GIA" (hộ = SĐT + tên người nhận).
   P4G = plan HTT (data.p4g_plan, đọc từ file MKD "Danh sách outlets - Rural (HTT)", sheet Outlets) so với file Tracking Tie-up (sheet S27/S15):
     TPO cần ký RS, Non-TPO cần ký SE; xét HĐ còn hiệu lực tại ngày số liệu. */
const SRC_S=[['S27','South 27'],['S15','South 15']];
const pad2=v=>String(v).padStart(2,'0');
/* ngày Excel (số serial hoặc chuỗi dd/mm/yyyy [hh:mm[:ss]] / yyyy-mm-dd) → 'yyyy-mm-ddThh:mm:ss' */
const okD=s=>{const d=new Date(s.slice(0,10)+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s.slice(0,10)?s:'';};
function xlTime(v){const r=xlTime0(v);return r?okD(r):'';}
function xlTime0(v){if(v==null||v==='')return '';if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,19);
 if(typeof v==='number'&&isFinite(v)){const d=new Date(Math.round((v-25569)*864e5));return isNaN(d)?'':d.toISOString().slice(0,19);}
 const s=String(v).trim();let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
 if(m)return `${m[3]}-${pad2(m[2])}-${pad2(m[1])}T${pad2(m[4]||0)}:${m[5]||'00'}:${m[6]||'00'}`;
 m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);if(m)return `${m[1]}-${m[2]}-${m[3]}T${m[4]||'00'}:${m[5]||'00'}:${m[6]||'00'}`;return '';}
const oidOf=v=>{const s=str(v).replace(/\.0+$/,'');return /^\d{8}$/.test(s)?s:'';};
const nOf=v=>{const x=typeof v==='number'?v:parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(x)?x:0;};
const vnI=x=>Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const ddmm=s=>s?s.slice(8,10)+'/'+s.slice(5,7):'';
const dmyS=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
/* bảng có tiêu đề: tìm dòng tiêu đề trong 12 dòng đầu chứa đủ các cột cần (so sau khi cắt xuống dòng đầu, bỏ khoảng trắng) */
function table(rows,need){const key=c=>str(c).split(/\r?\n/)[0].trim();
 for(let i=0;i<Math.min(12,rows.length);i++){const h=(rows[i]||[]).map(key);if(need.every(n=>h.includes(n))){
  const ix={};h.forEach((n,j)=>{if(n&&ix[n]==null)ix[n]=j;});return {ix,body:rows.slice(i+1),hi:i};}}return null;}
const SRC_META={
 HD:{src:'app',fixType:'Sell-out',fixA:'A4',unit:'túi đá',t0:'2026-10-05',t1:null,sheet:'Raw',timingText:'Từ 05/10/2026, chưa có ngày kết thúc',
  kind:'Home Delivery: mua 1 két/thùng Bivina tặng 1 túi đá 10.000 đ (app Mini-banquet)',
  lab:{n:'Outlet trong danh sách',sold:'Active (có đơn đã giao)',est:'Túi đá đơn hợp lệ',act:'Túi đá đã giao',pass:'Đã giao'},note:''},
 INHOME:{src:'app',fixType:'Display',fixA:'A3',unit:'hộ',t0:'2026-12-01',t1:'2026-12-31',sheet:'Raw',timingText:'01/12–31/12/2026',
  kind:'In-home Visibility: retailer giao ≥5 két Bivina chai cho 1 hộ, chụp ảnh tuần 1 và tuần 3 → 100.000 đ/hộ',
  lab:{n:'Outlet có đơn',sold:'Có đơn đã giao',est:'Hộ đơn hợp lệ',act:'Hộ đã giao',pass:'Hộ đã giao'},
  note:'Chưa có ảnh tuần 1 và tuần 3 nên chưa xét điều kiện thưởng 100.000 đ/hộ. Chưa có danh sách đăng ký: chỉ đếm outlet đã có đơn trên app.'},
 P4G:{src:'p4g',fixType:'Sell-in',fixA:'A3',unit:'outlet',t0:'2026-10-01',t1:'2026-12-31',sheet:'Outlets',timingText:'Q4/2026 (01/10–31/12/2026)',
  kind:'P4G/TPO theo plan HTT Rural: so danh sách plan (TPO cần ký RS, Non-TPO cần ký SE) với file Tracking Tie-up',
  lab:{n:'Outlet trong plan',sold:'Có HĐ còn hiệu lực',est:'Plan',act:'Có HĐ còn hiệu lực',pass:'Đã ký HĐ'},note:''}};
const SRC_NAMES={HD:'Home Delivery · 1 két/thùng Bivina tặng túi đá 10k',INHOME:'In-home Visibility · Display tại gia Bivina 5 két',P4G:'P4G/TPO so với plan HTT Rural'};
const isBanquetApp=sheets=>{const r=sheets.find(s=>s.name==='Raw');return !!(r&&table(r.rows,['Outlet ID','Status','SL 1','POS 1','SL POS 1']));};
/* sheets: [{name,rows}] · OM: data.outlet_map {oid:[S,SS,SR]} → {asOf, rawMax, schemes, errors} */
function fromBanquetApp(sheets,OM,fileName){
 const R=sheets.find(s=>s.name==='Raw'),Dn=sheets.find(s=>s.name==='Danh sách');const errors=[];
 const NEED=['Outlet ID','Outlet name','Date/Time','Status','SL 1','POS 1','SL POS 1','Phân loại Activities','Party owner name','Party owner phone number'];
 const tr=R&&table(R.rows,NEED);
 if(!tr)return {errors:['Sheet Raw thiếu cột, cần đủ: '+NEED.join(', ')],schemes:[],fatal:true};
 const td=Dn&&table(Dn.rows,['Area_Name','Outlet ID','Outlet name','Cancel từ tháng 12']);
 if(!td)errors.push('Không thấy sheet "Danh sách" (Area_Name, Outlet ID, Cancel từ tháng 12): Home Delivery chỉ lấy outlet có đơn');
 const I=tr.ix,g=(r,k)=>I[k]==null?null:r[I[k]];
 const raw=tr.body.map(r=>({oid:oidOf(g(r,'Outlet ID')),name:str(g(r,'Outlet name')),st:str(g(r,'Status')),ket:nOf(g(r,'SL 1')),qua:nOf(g(r,'SL POS 1')),
  pos:str(g(r,'POS 1')),act:str(g(r,'Phân loại Activities')),dt:xlTime(g(r,'Date/Time')),ph:g(r,'Party owner phone number'),pn:g(r,'Party owner name')})).filter(x=>x.oid);
 const rawMax=raw.reduce((a,x)=>x.dt>a?x.dt:a,'');const asOf=rawMax.slice(0,10);
 const OK=['Đã giao','Đã duyệt','Nợ quà'];
 const agg=rs=>{const acc=rs.filter(x=>OK.includes(x.st)),dl=rs.filter(x=>x.st==='Đã giao');const sm=(a,k)=>a.reduce((s,x)=>s+x[k],0);const ds=rs.map(x=>x.dt).filter(Boolean).sort();
  return {nOrd:rs.length,nAcc:acc.length,nDel:dl.length,nRej:rs.filter(x=>x.st==='Bị từ chối').length,nNo:rs.filter(x=>x.st==='Nợ quà').length,nApp:rs.filter(x=>x.st==='Đã duyệt').length,
   eQ:sm(acc,'ket'),eG:sm(acc,'qua'),aQ:sm(dl,'ket'),aG:sm(dl,'qua'),first:ds.length?ds[0].slice(0,10):'',last:ds.length?ds[ds.length-1].slice(0,10):''};};
 const missOf=a=>{const m=[];if(a.nApp)m.push(a.nApp+' đơn đã duyệt chưa giao');if(a.nNo)m.push('nợ quà '+a.nNo+' đơn');if(a.nRej)m.push(a.nRej+' đơn bị từ chối');return m.join(', ')||'–';};
 const by=(arr)=>{const m=new Map();arr.forEach(x=>{if(!m.has(x.oid))m.set(x.oid,[]);m.get(x.oid).push(x);});return m;};
 const Sof=o=>(OM&&OM[o]||[])[0]||'';
 let ds=[];if(td){const J=td.ix,h=(r,k)=>J[k]==null?null:r[J[k]];const seen=new Set();
  td.body.forEach(r=>{const oid=oidOf(h(r,'Outlet ID'));if(!oid||seen.has(oid))return;const area=str(h(r,'Area_Name'));if(!SRC_S.some(s=>s[1]===area))return;seen.add(oid);
   ds.push({oid,area,name:str(h(r,'Outlet name')),inList:str(h(r,'Phân loại Activities')),cancel:str(h(r,'Cancel từ tháng 12'))==='Cancel',tier:str(h(r,'Vol Tier'))});});}
 const hd=raw.filter(x=>x.act==='Home Delivery');const hdBy=by(hd);
 const schemes=[];const base=k=>Object.assign({},SRC_META[k],{file:fileName,asOf,errors:[],objective:''});
 SRC_S.forEach(([S,area])=>{const L=ds.filter(x=>x.area===area);const ids=new Set(L.map(x=>x.oid));
  const extra=[...hdBy.keys()].filter(o=>!ids.has(o)&&Sof(o)===S);
  const rows=L.map(x=>Object.assign(agg(hdBy.get(x.oid)||[]),{oid:x.oid,name:x.name,inList:x.inList,cancel:x.cancel,tier:x.tier}))
   .concat(extra.map(o=>Object.assign(agg(hdBy.get(o)),{oid:o,name:hdBy.get(o)[0].name,inList:'Ngoài danh sách file',cancel:false,tier:''})));
  const outs=rows.map(r=>{let st=r.aQ>0?'Active':r.nAcc>0?'Có đơn chờ giao':r.nOrd>0?'Chỉ có đơn bị từ chối':'Chưa có đơn';if(r.cancel)st+=' · Cancel từ T12';
   const note=[];if(r.inList==='Ngoài danh sách file')note.push('Ngoài danh sách đăng ký trong file, có đơn');if(r.tier)note.push('Tier '+r.tier);if(r.nOrd)note.push(`${r.nOrd} đơn (${ddmm(r.first)}–${ddmm(r.last)})`);
   return {oid:r.oid,name:r.name,dist:'',eQ:r.eQ,eG:r.eG,aQ:r.aQ,aG:r.aG,met:r.aQ>0,pay:r.aG,st,miss:missOf(r),note:note.join(' · '),ph:[]};});
  schemes.push(Object.assign(base('HD'),{code:'HD-'+S,S,outlets:outs,
   objective:`Số liệu từ app Mini-banquet (file Home Delivery MK1-2, dòng Raw đến ${ddmm(rawMax)} ${rawMax.slice(11,16)}). Estimate = két/túi của đơn hợp lệ (Đã giao + Đã duyệt + Nợ quà). Actual = két/túi đã giao. Active = outlet có ít nhất 1 đơn đã giao.`}));});
 const ih=raw.filter(x=>x.pos.toUpperCase().includes('TRƯNG BÀY T'));
 const hh=rs=>new Set(rs.map(x=>(x.ph==null||x.ph===''?'':String(x.ph))+'|'+str(x.pn).toLowerCase())).size;
 SRC_S.forEach(([S])=>{const m=by(ih.filter(x=>Sof(x.oid)===S));
  const outs=[...m.keys()].sort().map(o=>{const rs=m.get(o);const a=agg(rs);const acc=rs.filter(x=>OK.includes(x.st)),dl=rs.filter(x=>x.st==='Đã giao');
   const st=a.aQ>0?'Đã giao':a.nAcc>0?'Có đơn chờ giao':'Chỉ có đơn bị từ chối';
   return {oid:o,name:rs[0].name,dist:'',eQ:a.eQ,eG:hh(acc),aQ:a.aQ,aG:hh(dl),met:a.aQ>0,pay:hh(dl),st,miss:missOf(a),note:`${a.nOrd} đơn (${ddmm(a.first)}–${ddmm(a.last)}) · ${vnI(a.aQ)} két đã giao`,ph:[]};});
  schemes.push(Object.assign(base('INHOME'),{code:'INHOME-'+S,S,outlets:outs,
   objective:`Số liệu từ app Mini-banquet (POS "BIVINA - TRƯNG BÀY TẠI GIA"), Raw đến ${ddmm(rawMax)} ${rawMax.slice(11,16)}. Estimate = số hộ của đơn hợp lệ, Actual = số hộ đã giao (hộ = người nhận khác nhau, theo SĐT + tên).`}));});
 const noMap=new Set(raw.filter(x=>(x.act==='Home Delivery'||x.pos.toUpperCase().includes('TRƯNG BÀY T'))&&!Sof(x.oid)).map(x=>x.oid)).size;
 return {asOf,rawMax,schemes,errors,info:{orders:raw.length,noMap}};}
/* plan P4G từ file MKD "Danh sách outlets - Rural (HTT)" sheet Outlets → [{oid,name,S,plan,need,tgt,cash,ss,sr}] */
const isP4GPlan=sheets=>{const o=sheets.find(s=>s.name==='Outlets');return !!(o&&table(o.rows,['OutletID','Activities','AreaName']));};
function p4gPlanFrom(sheets){const o=sheets.find(s=>s.name==='Outlets');const t=o&&table(o.rows,['OutletID','Activities','AreaName']);if(!t)return null;
 const I=t.ix,g=(r,k)=>I[k]==null?null:r[I[k]];const out=[];
 t.body.forEach(r=>{const oid=oidOf(g(r,'OutletID'));if(!oid)return;const act=str(g(r,'Activities')).toUpperCase();if(act!=='P4G TPO'&&act!=='P4G NON TPO')return;
  const m=str(g(r,'AreaName')).match(/south\s*(\d+)/i);if(!m)return;
  out.push({oid,name:str(g(r,'OutletName')),S:'S'+m[1],plan:act,need:act==='P4G TPO'?'RS':'SE',tgt:nOf(g(r,'Target Q4/2026')),cash:nOf(g(r,'Cash Q4/2026')),ss:str(g(r,'SS')),sr:str(g(r,'SR/DSM'))});});
 return out;}
const isTieup=sheets=>sheets.some(s=>/^S\d+$/.test(s.name.trim())&&table(s.rows,['OutletID','Contract#','TYPE TIE UP']));
/* tie-up: sheet tên S27/S15 · plan: data.p4g_plan.rows · asOf: ngày số liệu (yyyy-mm-dd) */
function fromP4G(sheets,plan,fileName,asOf){const errors=[],schemes=[];
 if(!plan||!plan.length)return {errors:['Chưa có plan P4G: chọn kèm file MKD "Danh sách outlets - Rural (HTT)"'],schemes};
 const Ss=[...new Set(plan.map(p=>p.S))].sort().reverse();
 Ss.forEach(S=>{const sh=sheets.find(s=>s.name.trim()===S);const t=sh&&table(sh.rows,['OutletID','Contract#','TYPE TIE UP','Startingdate','Completedate']);
  if(!t){errors.push('File tie-up không có sheet '+S+' đúng dạng (OutletID, Contract#, TYPE TIE UP, Startingdate, Completedate)');return;}
  const I=t.ix,g=(r,k)=>I[k]==null?null:r[I[k]];
  const tie=t.body.map(r=>({oid:oidOf(g(r,'OutletID')),ct:str(g(r,'Contract#')),typ:str(g(r,'TYPE TIE UP')),t0:xlTime(g(r,'Startingdate')).slice(0,10),t1:xlTime(g(r,'Completedate')).slice(0,10),
   money:nOf(g(r,'Total cash sponsorship')),tm:str(g(r,'Target Monthly')),lic:str(g(r,'License')),ssT:str(g(r,'SE/SS'))})).filter(x=>x.oid);
  const outs=plan.filter(p=>p.S===S).map(p=>{
   const c=tie.filter(x=>x.oid===p.oid).map((x,i)=>[x,i]).sort((a,b)=>(a[0].t1||'9999')<(b[0].t1||'9999')?-1:(a[0].t1||'9999')>(b[0].t1||'9999')?1:a[1]-b[1]).map(a=>a[0]);
   const val=c.filter(x=>x.t0&&x.t1&&x.t0<=asOf&&x.t1>=asOf);let k=null,st;
   if(val.length){k=val[val.length-1];st=k.typ===p.need?'Đã ký đúng loại':'Ký khác loại';}
   else if(c.length){k=c[c.length-1];st=k.t1&&k.t1<asOf?'HĐ hết hạn':'HĐ chưa bắt đầu';}else st='Chưa có HĐ';
   const ok=st==='Đã ký đúng loại'||st==='Ký khác loại',good=st==='Đã ký đúng loại';
   /* 14/12 anh Thịnh: P4G là đã ký hay chưa, có HĐ còn hiệu lực (loại nào cũng được) là Pass; khác loại chỉ ghi chú */
   const miss=ok?(good?'–':'ký '+k.typ+', plan ghi '+p.need):'cần ký '+p.need;
   let note='Plan '+(p.need==='RS'?'TPO (RS)':'Non-TPO (SE)');
   if(k&&k.ct)note+=` · HĐ ${k.ct} ${k.typ} ${dmyS(k.t0)}–${dmyS(k.t1)}`+(k.money?` · ${vnI(k.money)} đ`:'');
   return {oid:p.oid,name:p.name,dist:'',eQ:1,eG:1,aQ:ok?1:0,aG:ok?1:0,met:ok,pay:ok?1:0,st,miss,note,ph:[]};});
  schemes.push(Object.assign({},SRC_META.P4G,{code:'P4G-'+S,S,file:fileName,asOf,errors:[],outlets:outs,
   objective:`Plan: file MKD "Danh sách outlets - Rural (HTT)" (${outs.length} outlet ${S}). Hợp đồng: Tracking Tie-up ngày ${dmyS(asOf)}, xét HĐ còn hiệu lực tại ${dmyS(asOf)}.`}));});
 return {schemes,errors};}
/* thay scheme nguồn ngoài (giữ scheme khác), thêm file nguồn, tên + 4A + loại */
function mergeSrc(old,schemes,files,by){const P=JSON.parse(JSON.stringify(old||{schemes:[],files:[],map:{}}));const codes=new Set(schemes.map(s=>s.code));
 P.schemes=(P.schemes||[]).filter(s=>!codes.has(s.code)).concat(schemes);
 const fn=new Set(files.map(f=>f.name));P.files=(P.files||[]).filter(f=>!fn.has(f.name)&&(f.keep||P.schemes.some(s=>s.file===f.name||s.phFile===f.name))).concat(files);
 P.map=Object.assign({},P.map||{});P.amap=Object.assign({},P.amap||{});P.names=Object.assign({},P.names||{});
 schemes.forEach(s=>{const k=s.code.split('-')[0];P.map[s.code]=s.fixType;P.amap[s.code]=s.fixA;P.names[s.code]=SRC_NAMES[k]||P.names[s.code]||s.code;});
 P.updated=new Date().toISOString();P.by=by||P.by||'';return P;}

const API={xlTime,SRC_META,SRC_NAMES,isBanquetApp,fromBanquetApp,isP4GPlan,p4gPlanFrom,isTieup,fromP4G,mergeSrc,isMass,EXCLUDE,carryPhotos,TYPES,DEFAULT_TYPE,AS,DEFAULT_A,aOf,suggestName,nameOf,shortKind,gapOf,snapshot,addSnapshot,num,qty,parseSheet,parseWorkbook,guessType,typeOf,compute,issues,merge,months,budgetOf,asOfFromName,
 computeAll:(promo)=>((promo&&promo.schemes)||[]).filter(s=>!EXCLUDE[s.code]).map(s=>compute(s,promo.map,promo.asOf))};
if(typeof module!=='undefined'&&module.exports)module.exports=API;
if(typeof window!=='undefined'){window.PromoCore=API;if(window.__wirStart){const f=window.__wirStart;window.__wirStart=null;f();}}
})();
