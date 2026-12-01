/* upload.js · Nút "Cập nhật SIS" trên header.
   Luồng: chọn file SIS export (.xlsx) → đọc → bảng xem trước (gắn group → scheme, số đạt trước/sau)
   → Áp dụng: tính lại toàn bộ, lưu bản mới trên máy (IndexedDB) và, nếu máy có GitHub token, đẩy data.enc mới lên repo cho mọi người. */
(function(){
'use strict';
const W=window.WIR,C=window.WIRCORE;if(!W||!C)return;
const REPO='thinhnextgen2025/winning-in-rural',BR='main';
const $=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const vn=n=>n==null?'–':Number(n).toLocaleString('vi-VN');
const now=()=>new Date();
const two=n=>String(n).padStart(2,'0');
const stamp=d=>two(d.getDate())+'/'+two(d.getMonth()+1)+' '+two(d.getHours())+':'+two(d.getMinutes());

/* ---- header: phiên bản + nút ---- */
function header(){
 const M=W.B.data.meta||{};
 const ver=document.querySelector('.pp .hero .ver');
 if(ver&&M.updated)ver.textContent='SIS cập nhật '+M.updated+(M.by?' · '+M.by:'');
 const host=document.querySelector('.pp .hero-tt');if(!host||host.querySelector('.upbtn'))return;
 const b=$('button','upbtn','Cập nhật SIS');b.type='button';b.title='Tải file SIS export (Outlet Promotion Payment) để dashboard tự tính lại';
 b.prepend(icon());b.onclick=pick;host.appendChild(b);
 if(W.local){const n=$('span','uplocal','Đang xem bản cập nhật trên máy này, chưa lên web');host.appendChild(n);}
}
function icon(){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 16 16');s.setAttribute('aria-hidden','true');
 s.innerHTML='<path d="M8 11V2.5M4.5 6 8 2.5 11.5 6M2.5 10.5v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';return s;}

let XL=null;
function loadXLSX(){if(window.XLSX)return Promise.resolve(window.XLSX);if(XL)return XL;
 XL=new Promise((res,rej)=>{const s=document.createElement('script');s.src='xlsx.full.min.js';s.onload=()=>res(window.XLSX);s.onerror=()=>{XL=null;s.remove();rej(new Error('Không tải được bộ đọc Excel, kiểm tra mạng rồi thử lại'));};document.body.appendChild(s);});return XL;}

function pick(){const i=document.createElement('input');i.type='file';i.accept='.xlsx,.xls';
 i.onchange=async()=>{const f=i.files&&i.files[0];if(!f)return;const m=modal('Đang đọc file…');
  try{const X=await loadXLSX();const buf=await f.arrayBuffer();const wb=X.read(buf,{type:'array'});
   const sheets=wb.SheetNames.map(n=>({name:n,rows:X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null,blankrows:true})}));
   const G=C.parseSIS(sheets);
   if(!G.some(g=>!g.errors.length&&g.rows.length)){m.body.replaceChildren($('p','uperr','File không có sheet SIS nào (cần dạng "Outlet Promotion Payment": Group No, Timing, S/No, Outlet ID…).'));return;}
   preview(m,f,sheets,G);
  }catch(e){console.error(e);m.body.replaceChildren($('p','uperr','Không đọc được file: '+e.message));}};
 i.click();}

function modal(title){
 const bg=$('div','upbg');const box=$('div','upbox');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
 const hd=$('div','uphd');const h=$('h2',null,title);const x=$('button','upx','×');x.type='button';x.setAttribute('aria-label','Đóng');x.onclick=()=>bg.remove();
 hd.append(h,x);const body=$('div','upbd');box.append(hd,body);bg.appendChild(box);document.querySelector('.pp').appendChild(bg);
 bg.addEventListener('click',e=>{if(e.target===bg)bg.remove();});
 return {bg,box,h,body,close:()=>bg.remove()};}

/* các scheme có thể gắn */
function targets(){const D=W.B.data;const N=D.nodes.filter(n=>n.scope_type==='Toàn S27');const P=new Map(D.programs.map(p=>[p.id,p]));
 const sch=N.filter(n=>n.node.startsWith('S:')&&n.parent!=='NOLIST'&&isWR(N,n)).map(n=>({v:'S|'+n.node.slice(2),t:n.name+' ('+(P.get(n.node.slice(2))||{}).cat+')'}));
 const act=N.filter(n=>n.node.startsWith('J:')&&isWR(N,n)).map(n=>({v:'J|'+n.node,t:'+ Scheme mới trong '+n.node.split(':')[1]+' · '+n.name}));
 return {sch,act};}
function isWR(N,n){let p=n;const M=new Map(N.map(x=>[x.node,x]));for(let i=0;i<8&&p;i++){if(p.node==='WR')return true;p=M.get(p.parent);}return false;}

function preview(m,file,sheets,G){
 const D=W.B.data;const map=Object.assign({},C.DEFAULT_MAP,D.sis_map||{});
 const O=new Set(D.outlets.map(o=>o.oid));const P=new Map(D.programs.map(p=>[p.id,p]));
 m.h.textContent='Cập nhật SIS export · '+file.name;
 const T=targets();const choice={};
 const wrap=$('div','upwrap');
 const top=$('div','uptop');
 const dl=$('label','update');dl.append($('span',null,'Ngày số liệu'));const di=$('input');di.type='date';const d0=now();di.value=d0.getFullYear()+'-'+two(d0.getMonth()+1)+'-'+two(d0.getDate());dl.appendChild(di);
 top.append($('p','upnote','Mỗi sheet là 1 group SIS. Scheme có trong file sẽ được thay bằng số mới, scheme khác giữ nguyên. % thời gian và trạng thái tính theo ngày số liệu.'),dl);
 const tb=$('table','uptb');const th=$('thead');th.innerHTML='<tr><th>Group</th><th>Chương trình</th><th>Thời gian</th><th>Gắn vào scheme</th><th class="n">Outlet</th><th class="n">Có số</th></tr>';tb.appendChild(th);
 const body=$('tbody');
 G.forEach(g=>{const tr=$('tr');const known=map[g.group];
  tr.append($('td','mono',g.group));const kd=$('td','upk');kd.append($('b',null,shortKind(g.kind)));if(g.objective)kd.append($('small',null,g.objective));tr.appendChild(kd);
  tr.append($('td',null,g.timingText||'–'));
  const sc=$('td');
  if(g.errors.length){sc.append($('span','uperr',g.errors.join('; ')));}
  else{const s=$('select','upsel');s.setAttribute('aria-label','Gắn group '+g.group);
   const o0=$('option',null,'— Chọn scheme —');o0.value='';s.appendChild(o0);
   const g1=$('optgroup');g1.label='Scheme có sẵn';T.sch.forEach(x=>{const o=$('option',null,x.t);o.value=x.v;g1.appendChild(o);});
   const g2=$('optgroup');g2.label='Tạo scheme mới';T.act.forEach(x=>{const o=$('option',null,x.t);o.value=x.v;g2.appendChild(o);});
   const g3=$('optgroup');g3.label='Khác';const o3=$('option',null,'Bỏ qua group này');o3.value='skip';g3.appendChild(o3);
   s.append(g1,g2,g3);
   if(known){const v='S|'+known.prog;if(![...s.options].some(o=>o.value===v)){const o=$('option',null,(known.short||(P.get(known.prog)||{}).short||known.prog)+' (mới)');o.value=v;g1.appendChild(o);}s.value=v;}
   choice[g.group]=s.value;s.onchange=()=>{choice[g.group]=s.value;tr.classList.toggle('need',!s.value);chk();};tr.classList.toggle('need',!s.value);sc.appendChild(s);}
  tr.appendChild(sc);
  const miss=g.rows.filter(r=>!O.has(r.oid)).length;
  const oc=$('td','n',vn(g.rows.length));if(miss){oc.appendChild($('small','upwarn',miss+' ngoài danh sách'));}tr.appendChild(oc);
  tr.append($('td','n',vn(g.rows.filter(r=>r.actual!=null).length)));
  body.appendChild(tr);});
 tb.appendChild(body);
 const msg=$('p','upmsg');
 const act=$('div','upact');
 const tok=getTok();
 const bLocal=$('button','upb2','Chỉ áp dụng trên máy này');bLocal.type='button';
 const bAll=$('button','upb1',tok?'Áp dụng và lưu lên web':'Áp dụng và lưu lên web…');bAll.type='button';
 const bTok=$('button','uplink',tok?'Đổi GitHub token':'');bTok.type='button';bTok.hidden=!tok;bTok.onclick=()=>askTok().then(t=>{if(t){bAll.textContent='Áp dụng và lưu lên web';}});
 act.append(bTok,$('span','sp'),bLocal,bAll);
 function chk(){const bad=G.filter(g=>!g.errors.length&&!choice[g.group]).length;const use=G.filter(g=>!g.errors.length&&choice[g.group]&&choice[g.group]!=='skip').length;bLocal.disabled=bAll.disabled=!!bad||!use;msg.textContent=bad?'Còn '+bad+' group chưa gắn scheme.':!use?'Chưa có group nào để cập nhật.':'';}
 chk();
 const tw=$('div','uptw');tw.appendChild(tb);wrap.append(top,tw,msg,act);m.body.replaceChildren(wrap);
 const run=async push=>{
  bLocal.disabled=bAll.disabled=true;
  try{
   let token=null;if(push){token=getTok()||await askTok();if(!token){bLocal.disabled=bAll.disabled=false;return;}}
   msg.className='upmsg';msg.textContent='Đang tính lại…';await tick();
   const ad=di.value?new Date(di.value+'T12:00:00'):now();if(isNaN(ad))throw new Error('Ngày số liệu không hợp lệ');const res=build(file,sheets,G,choice,ad);
   msg.textContent='Đang mã hoá…';await tick();
   const plain=new TextEncoder().encode(JSON.stringify(res.B));
   const encData=await W.enc(plain);
   const encSrc=await W.enc(new TextEncoder().encode(JSON.stringify(res.src)));
   const pend=Object.entries(W.localFiles||{}).filter(([k])=>res.B.files[k]).map(([url,bin])=>({url,path:res.B.files[url],bin})).concat([{url:res.srcUrl,path:res.srcPath,bin:encSrc}]);
   await W.saveLocal({rev:res.B.data.meta.rev,data:encData,srcs:pend});
   if(push){msg.textContent='Đang lưu lên GitHub…';await tick();
    await pushGH(token,res,encData,pend);
    msg.textContent='Đã lưu. Web cập nhật cho mọi người sau khoảng 1 phút. Đang mở bản mới…';}
   else msg.textContent='Đã áp dụng trên máy này. Đang mở bản mới…';
   summary(res.report);await W.keepOnce();setTimeout(()=>location.reload(),push?1600:900);
  }catch(e){console.error(e);msg.className='upmsg uperr';msg.textContent=e.message||String(e);bLocal.disabled=bAll.disabled=false;}
 };
 bLocal.onclick=()=>run(false);bAll.onclick=()=>run(true);
}
const tick=()=>new Promise(r=>setTimeout(r,30));
function shortKind(k){return String(k||'').replace(/^VA\d+_/,'').replace(/^(LME|TME)[-_]S27[-_](LME[-_]|TME[-_])?/i,'').replace(/^S27[-_](LME|TME)[-_]/i,'').replace(/Win+ing Rural[-_ ]*/i,'');}
function summary(rep){try{sessionStorage.setItem('wir_uprep',JSON.stringify(rep));}catch(e){}}

/* ---- dựng bản dữ liệu mới ---- */
function build(file,sheets,G,choice,asOf){
 const B=JSON.parse(JSON.stringify(W.B));const D=B.data;
 D.sis_map=D.sis_map||{};const map={};
 const P=new Map(D.programs.map(p=>[p.id,p]));
 const use=G.filter(g=>!g.errors.length&&choice[g.group]&&choice[g.group]!=='skip');
 use.forEach(g=>{const v=choice[g.group];
  if(v.startsWith('S|')){const pid=v.slice(2);const known=C.DEFAULT_MAP[g.group]||D.sis_map[g.group];map[g.group]=known&&known.prog===pid?known:{prog:pid};}
  else if(v.startsWith('J|')){const par=v.slice(2);const cat=par.split(':')[1];map[g.group]={prog:'SIS_'+g.group,parent:par,cat,kind:'Sell-out',logic:'Sell-out',short:shortKind(g.kind).slice(0,60)};}
  D.sis_map[g.group]=map[g.group];});
 const res=C.applySIS(D,use,{asOf,map});
 if(res.error)throw new Error('Group chưa gắn scheme: '+res.unknown.join(', '));
 // nguồn: lưu chính file vừa upload để bấm "Truy xuất nguồn" tải lại được
 const id=rnd(16),path='f/'+rnd(8)+'.bin',url='/_blob/'+id;
 B.files[url]=path;
 const d=now();const ds=two(d.getDate())+'/'+two(d.getMonth()+1)+'/'+d.getFullYear()+' '+two(d.getHours())+':'+two(d.getMinutes());
 D.sources=D.sources.filter(s=>!(s.up&&res.changed.includes(s.key)));
 res.changed.forEach(k=>D.sources.unshift({key:k,file:'Nguồn - '+file.name,title:file.name,url,subject:'SIS export · cập nhật trên web',from:W.user||'—',to:'—',cc:'—',date:ds,parts:url,up:1}));
 D.meta={rev:Date.now(),updated:stamp(d),by:W.user||'',file:file.name,asOf:asOf.toISOString().slice(0,10),report:res.report};
 const src={sheets:sheets.map(s=>({n:s.name,r:s.rows.filter(r=>r&&r.some(c=>c!=null&&c!==''))}))};
 return {B,report:res.report,src,srcUrl:url,srcPath:path};
}
function rnd(n){const a=new Uint8Array(n);crypto.getRandomValues(a);return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('').slice(0,n*2>32?32:n*2);}

/* ---- GitHub ---- */
const TK='wir_gh_'+(W.user||'');let TOK=null; // token chỉ nằm trong biến kín của file này, lưu theo từng tài khoản
function getTok(){return TOK;}
async function loadTok(){try{const s=localStorage.getItem(TK);if(!s)return;TOK=new TextDecoder().decode(await W.dec(b64d(s)));}catch(e){TOK=null;}}
async function askTok(){
 return new Promise(res=>{const m=modal('GitHub token để lưu lên web');
  const p=$('div','uptok');
  p.innerHTML='<p>Cần nhập 1 lần trên mỗi máy. Token được mã hoá bằng khoá đăng nhập và chỉ nằm trên máy này.</p><ol><li>Mở <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com → Fine-grained token</a> (đăng nhập tài khoản chủ repo).</li><li>Repository access: <b>Only select repositories</b> → <b>winning-in-rural</b>.</li><li>Permissions → Repository → <b>Contents: Read and write</b>. Hạn dùng: tuỳ anh (ví dụ 1 năm).</li><li>Bấm Generate, copy token dán vào ô dưới.</li></ol>';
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
 // chống ghi đè: bản trên web lúc này phải đúng bản web mà trang đã mở (W.remoteRev, lấy trước khi áp bản trên máy)
 let remoteRev=0;try{const f=await gh(t,'/contents/rev.txt?ref='+head);remoteRev=+atob(f.content.replace(/\n/g,'')).trim()||0;}catch(e){if(e.status!==404)throw e;}
 if(remoteRev!==(W.remoteRev||0))throw new Error('Trên web đã có bản mới hơn (vừa có người cập nhật). Tải lại trang rồi upload lại để không ghi đè số của họ.');
 const cm=await gh(t,'/git/commits/'+head);
 const blob=async u8=>(await gh(t,'/git/blobs','POST',{content:b64e(u8),encoding:'base64'})).sha;
 const items=[{path:'data.enc',mode:'100644',type:'blob',sha:await blob(encData)},{path:'rev.txt',mode:'100644',type:'blob',sha:await blob(new TextEncoder().encode(String(res.B.data.meta.rev)+'\n'))}];
 for(const f of pend)items.push({path:f.path,mode:'100644',type:'blob',sha:await blob(f.bin)}); // cả file nguồn của lần "chỉ trên máy này" trước đó
 const tree=await gh(t,'/git/trees','POST',{base_tree:cm.tree.sha,tree:items});
 const msg='Cập nhật SIS export: '+res.report.map(r=>r.prog+' '+r.outlets+' outlet').join(', ')+' ('+(W.user||'web')+')';
 const nc=await gh(t,'/git/commits','POST',{message:msg,tree:tree.sha,parents:[head]});
 await gh(t,'/git/refs/heads/'+BR,'PATCH',{sha:nc.sha,force:false});
}
function b64e(u){let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}
function b64d(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}

/* ---- báo kết quả sau khi tải lại ---- */
function toast(){let rep=null;try{rep=JSON.parse(sessionStorage.getItem('wir_uprep')||'null');sessionStorage.removeItem('wir_uprep');}catch(e){}
 if(!rep)return;const m=modal('Đã cập nhật '+rep.length+' scheme');
 const tb=$('table','uptb');tb.innerHTML='<thead><tr><th>Scheme</th><th>Group</th><th>Thời gian</th><th class="n">Outlet trước → sau</th><th class="n">Đạt trước → sau</th><th class="n">Cash thực tế</th></tr></thead>';
 const b=$('tbody');rep.forEach(r=>{const tr=$('tr');tr.append($('td',null,r.name),$('td','mono',r.groups.join(' + ')),$('td',null,r.period||'–'),$('td','n',vn(r.before.outlets)+' → '+vn(r.outlets)+(r.miss?' (bỏ '+r.miss+' outlet ngoài danh sách)':'')),$('td','n',vn(r.before.pass)+' → '+vn(r.pass)+' / '+vn(r.meas)),$('td','n',r.cash?vn(r.cash)+' đ':'–'));b.appendChild(tr);});
 tb.appendChild(b);const w=$('div','uptw');w.appendChild(tb);m.body.append(w);}

loadTok().then(()=>{header();toast();});
})();
