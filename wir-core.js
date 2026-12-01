/* wir-core.js · Lõi tính số cho nút "Cập nhật SIS export".
   Dùng được cả trong trình duyệt (window.WIRCORE) và Node (để kiểm số).
   - parseSIS(sheets): đọc file "Outlet Promotion Payment" (mỗi sheet = 1 group SIS).
   - applySIS(data, groups, opt): thay dòng tracking/detail của các scheme có trong file, giữ nguyên scheme khác.
   - rebuildNodes(data): tính lại toàn bộ cây số (scheme × ASM/SS/SR), đã kiểm khớp 100% với số cũ. */
(function(root){
'use strict';
const MEAS=['Đã đạt','Không đạt','Rất chậm','Đúng tiến độ','Chậm'];
const POT=o=>o.tier==='Gold'||o.tier==='Platinum'||(o.tier==='Silver'&&(+o.vol3m||0)>=50);
const KINDS=['Sell-in','Sell-out','Display'];
const KINDS_GAP=['Sell-in','Sell-out','Display','Distribution'];
const r1=x=>{const v=x*10,f=Math.floor(v),d=v-f;return (Math.abs(d-0.5)<1e-9?(f%2===0?f:f+1):Math.round(v))/10;}; // làm tròn kiểu Python (half-even) cho khớp số cũ

/* Group SIS → scheme. Group lạ: người upload chọn, lưu vào data.sis_map (dùng chung cho mọi người). */
const DEFAULT_MAP={
 '136471':{prog:'SIS_136471'},
 '136473':{prog:'SIS_136473'},
 '137167':{prog:'TIP48'},
 '137169':{prog:'TIP48'},
 '137481':{prog:'SIS_137481'},
 '137465':{prog:'SIS_137465',parent:'J:A4:Break SGL / grass beer default',cat:'A4',kind:'Sell-out',logic:'Sell-out',short:'Sell-out Bivina 1 két BIP + 2 lon'},
 '137466':{prog:'SIS_137466',parent:'J:A4:Break SGL / grass beer default',cat:'A4',kind:'Sell-out',logic:'Sell-out',short:'Sampling Bivina 5 chai + 1 lon'},
 '137540':{prog:'BIX_LY',parent:'J:A4:Break SGL / grass beer default',cat:'A4',kind:'Sell-out',logic:'Sell-out',short:'Mua 1 thùng BIX tặng 1 ly'}
};

/* ---------- Đọc file ---------- */
const S=v=>v==null?'':String(v).trim();
function qty(v){ // "0Bix + 1,180BXB" → 1180 ; số → số ; trống → null
 if(v==null||v==='')return null;
 if(typeof v==='number')return v;
 const s=String(v).trim();if(!s)return null;
 let t=0,hit=false;
 s.split('+').forEach(p=>{const m=p.trim().match(/^(-?[\d.,]+)/);if(m){const n=parseFloat(m[1].replace(/,/g,''));if(!isNaN(n)){t+=n;hit=true;}}});
 return hit?t:null;
}
function dmy(d,m,y){y=+y;if(y<100)y+=2000;return new Date(Date.UTC(y,+m-1,+d));}
function parseTiming(s){const m=S(s).match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s*(?:to|-|–|đến)\s*(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i);
 return m?{start:dmy(m[1],m[2],m[3]),end:dmy(m[4],m[5],m[6])}:null;}
const fmtD=d=>String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+'/'+d.getUTCFullYear();

function parseSheet(name,rows){
 const out={sheet:name,group:'',brand:'',timing:null,timingText:'',kind:'',objective:'',rows:[],errors:[],total:null};
 const lab=(r,re)=>{for(let i=0;i<Math.min(r.length,6);i++){if(re.test(S(r[i]))){for(let j=i+1;j<r.length;j++){if(S(r[j]))return r[j];}return '';}}return null;};
 let h=-1;
 for(let i=0;i<rows.length;i++){const r=rows[i]||[];
  let v;
  if((v=lab(r,/^Group No/i))!=null)out.group=S(v).replace(/\.0$/,'');
  else if((v=lab(r,/^Brand/i))!=null)out.brand=S(v);
  else if((v=lab(r,/^Timing/i))!=null){out.timingText=S(v);out.timing=parseTiming(v);}
  else if((v=lab(r,/^Promotion kind/i))!=null)out.kind=S(v);
  else if((v=lab(r,/^Objective/i))!=null)out.objective=S(v);
  if(r.some(c=>S(c)==='S/No')){h=i;break;}
 }
 if(!out.group)out.group=S(name);
 if(h<0){out.errors.push('Không thấy dòng tiêu đề (S/No)');return out;}
 const H=(rows[h+1]||[]).map(S);
 const idx=(lbl,k=0)=>{let c=-1;for(let i=0;i<H.length;i++){if(H[i]===lbl){if(k===0)return i;k--;}}return c;};
 const C={id:idx('ID'),name:idx('Name'),addr:idx('Address'),req:idx('Req. ID'),dist:idx('Distributor'),
  est:idx('Total Sales',0),estc:idx('Cash',0),act:idx('Total Sales',1),actc:idx('Cash',1),grat:idx('Gratis Req.'),pdoc:idx('Payment Doc.'),pdate:idx('Payment Date')};
 const miss=['id','est','act'].filter(k=>C[k]<0);
 if(miss.length){out.errors.push('Thiếu cột: '+miss.join(', '));return out;}
 for(let i=h+2;i<rows.length;i++){const r=rows[i]||[];
  if(S(r[C.dist])==='Total'||S(r[C.dist-1])==='Total'||r.some(c=>S(c)==='Total')){out.total={est:S(r[C.est]),estc:r[C.estc],act:S(r[C.act]),actc:r[C.actc]};break;}
  const id=S(r[C.id]).replace(/\.0$/,'');if(!/^\d{5,}$/.test(id))continue;
  out.rows.push({oid:id,name:S(r[C.name]),dist:S(r[C.dist]),estT:S(r[C.est]),target:qty(r[C.est]),actT:S(r[C.act]),actual:qty(r[C.act]),
   cash:typeof r[C.actc]==='number'?r[C.actc]:null,estCash:typeof r[C.estc]==='number'?r[C.estc]:null,grat:C.grat>=0?S(r[C.grat]):'',pdoc:C.pdoc>=0?S(r[C.pdoc]):''});
 }
 return out;
}
function parseSIS(sheets){return sheets.map(s=>parseSheet(s.name,s.rows)).filter(g=>g.rows.length||g.errors.length);}

/* ---------- Tính trạng thái 1 dòng ---------- */
function timePct(tm,asOf){if(!tm)return null;const T=tm.end-tm.start+864e5;const e=Math.min(Math.max(asOf-tm.start+864e5,0),T);return Math.round(100*e/T);}
function daysLeft(tm,asOf){return tm?Math.max(0,Math.round((tm.end-asOf)/864e5)):0;}
function evalRow(target,actual,tp,left){
 const a=actual==null?0:actual;
 if(!(target>0))return {pct:null,gap:null,status:actual==null?'Chưa có số':'Không có target',need_day:null};
 const pct=r1(100*a/target),gap=Math.max(0,target-a);
 if(a>=target)return {pct,gap:0,status:'Đã đạt',need_day:null};
 if(tp!=null&&tp>=100)return {pct,gap,status:'Không đạt',need_day:null};
 const rt=tp>0?pct/tp:0;const st=tp==null?'Rất chậm':rt>=0.9?'Đúng tiến độ':rt>=0.6?'Chậm':'Rất chậm'; // cùng ngưỡng web đang ghi: ≥90% đúng tiến độ, 60–89% chậm, <60% rất chậm
 return {pct,gap,status:st,need_day:left>0?r1(gap/left):null};
}

/* ---------- Áp file vào dữ liệu ---------- */
function applySIS(data,groups,opt){
 opt=opt||{};const asOf=opt.asOf||new Date();const map=Object.assign({},DEFAULT_MAP,data.sis_map||{},opt.map||{});
 const O=new Map(data.outlets.map(o=>[o.oid,o]));
 const PR=new Map(data.programs.map(p=>[p.id,p]));
 const byProg=new Map();const report=[];const unknown=[];
 groups.forEach(g=>{const m=map[g.group];if(!m||!m.prog){unknown.push(g.group);return;}
  if(!byProg.has(m.prog))byProg.set(m.prog,{m,groups:[]});byProg.get(m.prog).groups.push(g);});
 if(unknown.length&&!opt.allowUnknown)return {error:'unknown',unknown};
 const nodesByKey=new Map(data.nodes.filter(n=>n.scope_type==='Toàn S27').map(n=>[n.node,n]));
 const changed=new Set();
 byProg.forEach(({m,groups:G},pid)=>{
  let p=PR.get(pid);
  const parent=m.parent||(nodesByKey.get('S:'+pid)||{}).parent;
  const pnode=nodesByKey.get(parent);
  const actv=pnode&&parent.startsWith('J:')?parent.split(':').slice(2).join(':'):(p&&p.activity)||'';
  if(!p){p={id:pid,name:G[0].kind||pid,project:'Winning Rural',logic:m.logic||'Sell-out',skus:'',period:'',status:'Đang chạy',mechanic:G[0].kind,outlets:0,n_result:0,n_pass:0,pass_pct:null,cash_vnd:null,budget_use_pct:null,cost_per_case:null,sources:'',cat:m.cat||'',activity:actv,grp:'Trade BAU (MK1/S27)',mk1:true,active:true,has_target:true,short:m.short||G[0].kind,kind:m.kind||'Sell-out',codes:[]};
   data.programs.push(p);PR.set(pid,p);}
  if(m.parent){p.cat=m.cat||p.cat;p.activity=actv;p.project='Winning Rural';p.kind=m.kind||p.kind;if(m.logic&&(!p.logic||p.logic==='—'))p.logic=m.logic;p.has_target=true;p.active=true;if(m.short&&(!p.short||p.short===p.name))p.short=m.short;}
  // thời gian chương trình = gộp các group
  const tms=G.map(g=>g.timing).filter(Boolean);
  const tm=tms.length?{start:new Date(Math.min(...tms.map(t=>+t.start))),end:new Date(Math.max(...tms.map(t=>+t.end)))}:null;
  if(tm){p.period=fmtD(tm.start).slice(0,5)+'–'+fmtD(tm.end);p.status=tm.end<asOf-864e5?'Đã kết thúc':'Đang chạy';p.end_m=tm.end.getUTCMonth()+1;}
  p.codes=p.codes||[];G.forEach(g=>{if(!p.codes.some(c=>String(c.code)===g.group))p.codes.push({code:g.group,name:g.kind,time:g.timingText,desc:g.kind+(g.objective?' · Objective: '+g.objective:''),src:'SIS export (upload)'});});
  // gộp theo outlet (TIP48 = 2 group)
  const per=new Map();
  G.forEach(g=>{const tp=timePct(g.timing,asOf),left=daysLeft(g.timing,asOf);
   g.rows.forEach(r=>{if(!per.has(r.oid))per.set(r.oid,[]);per.get(r.oid).push(Object.assign({tp,left,grp:g.group,ev:evalRow(r.target,r.actual,tp,left)},r));});});
  const old=data.tracking.filter(t=>t.prog===pid);
  const rows=[],det=[];let miss=0;
  per.forEach((L,oid)=>{const o=O.get(oid);if(!o){miss++;return;}
   const tgt=L.reduce((s,x)=>s+(x.target||0),0);const hasA=L.some(x=>x.actual!=null);const act=hasA?L.reduce((s,x)=>s+(x.actual||0),0):null;
   const tp=Math.max(...L.map(x=>x.tp==null?-1:x.tp));const left=Math.max(...L.map(x=>x.left));
   let ev=evalRow(tgt,act,tp<0?null:tp,left);
   if(L.length>1){const T=L.filter(x=>x.target>0); // nhiều group (vd TIP48 = 4K + 8K): đạt khi đạt mọi group có target; chưa đạt thì lấy trạng thái tệ nhất
    if(T.length&&T.every(x=>x.ev.status==='Đã đạt'))ev=Object.assign({},ev,{status:'Đã đạt',gap:0,need_day:null});
    else if(T.length){const RK=['Đúng tiến độ','Chậm','Rất chậm','Không đạt'];const w=T.filter(x=>x.ev.status!=='Đã đạt').map(x=>x.ev.status).sort((a,b)=>RK.indexOf(b)-RK.indexOf(a))[0];
     const gp=T.reduce((s,x)=>s+(x.ev.gap||0),0);ev=Object.assign({},ev,{status:w,gap:gp,need_day:w!=='Không đạt'&&left>0?r1(gp/left):null});}}
   const cs=L.filter(x=>x.cash!=null);const cash=cs.length?cs.reduce((s,x)=>s+x.cash,0):null;
   rows.push({oid,outlet:o.outlet,sr:o.sr,ss:o.ss,tier:o.tier,prog:pid,prog_name:p.short||p.name,cat:p.cat||'',project:p.project||'Winning Rural',
    target:tgt,actual:act,pct:ev.pct,gap:ev.gap,time_pct:tp<0?null:tp,need_day:ev.need_day,status:ev.status,cash:(p.id==='TIP48'||cs.some(x=>x.estCash>1000))?cash:null,
    activity:p.activity||'',mk1:p.mk1!==false,active:true,asm:o.asm,
    sis:L.map(x=>x.grp+': '+(x.actT||'–')).join(' | ')});
   det.push({oid,prog:pid,prog_name:p.name,logic:p.logic,outlet:o.outlet,sr:o.sr,ss:o.ss,target:tgt,actual:act,
    result:ev.status==='Đã đạt'?'Đạt':MEAS.includes(ev.status)?'Không đạt':'',asm:o.asm});
  });
  data.tracking=data.tracking.filter(t=>t.prog!==pid).concat(rows);
  data.detail=data.detail.filter(t=>t.prog!==pid).concat(det);
  const meas=rows.filter(r=>MEAS.includes(r.status));const pass=rows.filter(r=>r.status==='Đã đạt');
  const cashSum=rows.reduce((s,r)=>s+(r.cash||0),0);
  const before={outlets:old.length,pass:old.filter(t=>t.status==='Đã đạt').length};
  p.outlets=rows.length;p.n_result=meas.length;p.n_pass=pass.length;p.pass_pct=meas.length?r1(100*pass.length/meas.length):null;p.cash_vnd=cashSum?cashSum:null;
  changed.add(pid);
  // node cây: đưa scheme vào hạng mục
  if(parent){const k='S:'+pid;data.nodes.forEach(n=>{if(n.node===k){n.parent=parent;n.level=(nodesByKey.get(parent)||{level:3}).level+1;n.name=p.short||p.name;}});
   if(!nodesByKey.has(k)){const pl=nodesByKey.get(parent)||{level:3};const proto={node:k,level:pl.level+1,name:p.short||p.name,parent};
    // chèn ngay sau anh em cuối cùng cùng parent (giữ thứ tự cây)
    const scopes=data.nodes.filter(n=>n.node==='ROOT');scopes.forEach(sc=>data.nodes.push(Object.assign({},proto,{scope_type:sc.scope_type,scope:sc.scope})));nodesByKey.set(k,proto);}}
  report.push({prog:pid,name:p.short||p.name,groups:G.map(g=>g.group),outlets:rows.length,miss,pass:pass.length,meas:meas.length,cash:cashSum||null,before,period:p.period});
 });
 // n_prog của outlet
 const cnt=new Map();data.tracking.forEach(t=>{if(!cnt.has(t.oid))cnt.set(t.oid,new Set());cnt.get(t.oid).add(t.prog);});
 data.outlets.forEach(o=>{o.n_prog=cnt.has(o.oid)?cnt.get(o.oid).size:0;});
 // danh sách potential chưa có promotion: bỏ outlet nay đã có, thêm outlet vừa rơi ra
 const PR2=new Map(data.programs.map(p=>[p.id,p]));
 const cov=new Set(data.tracking.filter(t=>KINDS_GAP.includes((PR2.get(t.prog)||{}).kind)).map(t=>t.oid));
 const had=new Map((data.gap||[]).map(g=>[g.oid,g]));
 data.gap=data.outlets.filter(o=>POT(o)&&!cov.has(o.oid)).map(o=>had.get(o.oid)||{oid:o.oid,outlet:o.outlet,sr:o.sr,ss:o.ss,tier:o.tier,segment:o.segment,rural:o.demo,vol3m:o.vol3m,kenh:'',hien_co:'—',de_xuat:'',asm:o.asm});
 rebuildNodes(data);
 return {report,unknown,changed:[...changed]};
}

/* ---------- Cây số ---------- */
function rebuildNodes(data){
 const N=data.nodes;const struct=[];const seen=new Set();
 N.forEach(n=>{if(n.scope_type==='Toàn S27'&&!seen.has(n.node)){seen.add(n.node);struct.push(n);}});
 const kids=new Map();struct.forEach(n=>{if(n.parent){if(!kids.has(n.parent))kids.set(n.parent,[]);kids.get(n.parent).push(n.node);}});
 const memo=new Map();
 const progs=node=>{if(memo.has(node))return memo.get(node);let s;
  if(node==='ROOT')s=new Set([...progs('WR'),...progs('LME')]);
  else if(node.startsWith('S:'))s=new Set([node.slice(2)]);
  else{s=new Set();(kids.get(node)||[]).forEach(k=>progs(k).forEach(x=>s.add(x)));}
  memo.set(node,s);return s;};
 const nsch=node=>node.startsWith('S:')?1:(kids.get(node)||[]).reduce((a,k)=>a+nsch(k),0);
 const PR=new Map(data.programs.map(p=>[p.id,p]));
 const T=data.tracking;
 const MP=new Set(T.filter(t=>MEAS.includes(t.status)).map(t=>t.prog));
 const X=new Set(T.filter(t=>KINDS.includes((PR.get(t.prog)||{}).kind)).map(t=>t.oid));
 const F={'ASM':'asm','SS':'ss','SR/DSM':'sr'};
 const scopeOids=new Map();
 const oidsOf=(st,sv)=>{const k=st+'|'+sv;if(!scopeOids.has(k)){const L=st==='Toàn S27'?data.outlets:data.outlets.filter(o=>o[F[st]]===sv);
  scopeOids.set(k,{all:new Set(L.map(o=>o.oid)),pt:new Set(L.filter(POT).map(o=>o.oid)),base:new Set(L.filter(o=>POT(o)&&!X.has(o.oid)).map(o=>o.oid))});}return scopeOids.get(k);};
 const byProg=new Map();T.forEach(t=>{if(!byProg.has(t.prog))byProg.set(t.prog,[]);byProg.get(t.prog).push(t);});
 const scopes=N.filter(n=>n.node==='ROOT').map(n=>[n.scope_type,n.scope]);
 const out=[];
 struct.forEach(s=>{
  const P=progs(s.node);const R=[];P.forEach(p=>(byProg.get(p)||[]).forEach(t=>R.push(t)));
  scopes.forEach(([st,sv])=>{const sc=oidsOf(st,sv);
   const by=new Map();
   R.forEach(t=>{if(!sc.all.has(t.oid))return;const tag=t.status==='Không có target'?'_none':MP.has(t.prog)?t.status:'_wait';if(!by.has(t.oid))by.set(t.oid,[]);by.get(t.oid).push(tag);});
   let meas=0,dat=0,wait=0;
   by.forEach(L=>{const m=L.some(x=>x!=='_wait'&&x!=='_none');if(m){meas++;if(L.includes('Đã đạt'))dat++;}else if(L.includes('_wait'))wait++;});
   let pn=0;sc.base.forEach(o=>{if(!by.has(o))pn++;});
   const total=sc.all.size,tg=by.size,pt=sc.pt.size;
   const nolist=s.parent==='NOLIST';
   out.push({node:s.node,level:s.level,name:s.name,parent:s.parent,n_schemes:nsch(s.node),scope_type:st,scope:sv,total,tg,tg_pct:total?r1(100*tg/total):0,
    n_measured:meas,n_wait:wait,dat:meas?dat:null,dat_pct:meas?r1(100*dat/meas):null,gap:meas?meas-dat:null,gap_pct:meas?r1(100*(meas-dat)/meas):null,
    pot_total:pt,pot_none:nolist?null:pn,pot_pct:nolist?null:(pt?r1(100*pn/pt):0)});
  });
 });
 data.nodes=out;return out;
}

const API={parseSIS,applySIS,rebuildNodes,qty,parseTiming,evalRow,DEFAULT_MAP,POT};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.WIRCORE=API;
})(typeof window!=='undefined'?window:globalThis);
