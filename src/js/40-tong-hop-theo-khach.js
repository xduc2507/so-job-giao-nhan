/* ---------- Tổng hợp · Theo khách: mỗi khách (MST) 1 dòng, nhóm theo FWD, kỳ chọn được, lọc Thực hiện (R / Tuấn / Chung tháng) để biết trả tiền cho ai ---------- */
S.sumMode="tk";S.custRange="t06";S.custDoer="";S.custClosed=new Set();S.sumMst="";
/* Tên viết tắt gom về tên đủ. Mã nguồn công khai nên chỉ ghi dấu băm, không ghi tên FWD; tên đủ lấy từ chính các lô trong sổ, chưa có lô nào thì giữ chữ đang ghi */
const fwdH=k=>{let h=2166136261;for(const c of k)h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return h.toString(36)};
const fwdN=f=>String(f||"").trim().toUpperCase().replace(/\s+/g," ");
const FWD_ALIAS={"15xvva2":"2cisaj","1hwfbze":"2cisaj","n2v67u":"1mz89ka"},FWD_DU=new Map();
const fwdKey=f=>{const k=fwdN(f),h=k&&FWD_ALIAS[fwdH(k)];if(!h)return k;if(!FWD_DU.has(h)){const j=S.all.find(x=>fwdH(fwdN(x.fwd))===h);if(!j)return k;FWD_DU.set(h,fwdN(j.fwd))}return FWD_DU.get(h)};
const custMst=j=>String(j.mst||"").replace(/\s/g,"");
const CUST_RANGES=[["m","Tháng này"],["3m","3 tháng"],["t06","Từ T06"],["y","Cả năm"]];
function custFrom(r){const t=TODAY(),y=+t.slice(0,4),m=+t.slice(5,7);
  if(r==="m")return t.slice(0,7);if(r==="3m"){const d=new Date(y,m-3,1);return d.getFullYear()+"-"+pad(d.getMonth()+1)}
  if(r==="y")return y+"-01";return y+"-06"}
function custData(){
  const from=custFrom(S.custRange),D=S.custDoer,first={};
  sumPool().forEach(j=>{const k=custMst(j)||String(j.company||"").trim().toUpperCase();if(!k)return;const d=String(jobDate(j));if(!first[k]||d<first[k])first[k]=d});
  const by={};
  sumPool().forEach(j=>{const mst=custMst(j),k=mst||String(j.company||"").trim().toUpperCase();if(!k)return;
    const d=String(jobDate(j));if(d.slice(0,7)<from)return;if(D&&(j.doer||"")!==D)return;
    const fw=fwdKey(j.fwd)||"(chưa ghi FWD)",key=fw+"|"+k,huy=tkState(j)==="HỦY",raw=String(j.tkNo||"").trim(),ntk=huy||!raw?0:((raw.match(/\d{12}/g)||[raw]).length);
    const c=by[key]=by[key]||{fw,k,mst,company:"",last:"",n:0,tk:0,thu:0,chi:0,r:0,tuan:0,monthly:0,kinds:{}};
    c.n++;c.tk+=ntk;c.thu+=num(j.debitAmount);c.chi+=num(j.cost);c.monthly+=huy?0:monthlyOf(j);
    if(!huy&&j.doer==="Tuấn")c.tuan+=Math.max(ntk,1);if(!huy&&j.doer==="R")c.r+=Math.max(ntk,1);
    const kd=kindOf(j);if(kd)c.kinds[kd]=(c.kinds[kd]||0)+1;
    if(d>=c.last){c.last=d;c.company=j.company||j.title||c.company}});
  const C=Object.values(by);
  const lastK={};C.forEach(c=>{if(!lastK[c.k]||c.last>lastK[c.k])lastK[c.k]=c.last});
  const fws={};C.forEach(c=>{c.lai=c.thu-c.chi;c.kind=Object.entries(c.kinds).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]||"";c.isNew=first[c.k]>=from;
    c.other=C.some(o=>o!==c&&o.k===c.k);
    const g=fws[c.fw]=fws[c.fw]||{fw:c.fw,C:[],n:0,tk:0,thu:0,chi:0,tuan:0,r:0,monthly:0};g.C.push(c);["n","tk","thu","chi","tuan","r","monthly"].forEach(x=>g[x]+=c[x])});
  const G=Object.values(fws).map(g=>{g.lai=g.thu-g.chi;g.C.sort((a,b)=>b.tk-a.tk||b.n-a.n||a.company.localeCompare(b.company));return g})
    .sort((a,b)=>(a.fw==="(chưa ghi FWD)")-(b.fw==="(chưa ghi FWD)")||b.tk-a.tk||b.n-a.n);
  const T={kh:new Set(C.map(c=>c.k)).size,n:0,tk:0,thu:0,chi:0,tuan:0,r:0,monthly:0};G.forEach(g=>["n","tk","thu","chi","tuan","r","monthly"].forEach(x=>T[x]+=g[x]));T.lai=T.thu-T.chi;
  const lim=new Date(Date.now()-60*864e5).toISOString().slice(0,10);
  T.moi=new Set(C.filter(c=>c.isNew).map(c=>c.k)).size;T.cu=new Set(C.filter(c=>lastK[c.k]<lim).map(c=>c.k)).size;
  C.forEach(c=>c.old=lastK[c.k]<lim);return {from,G,T,lim}}
const sumPool=()=>S.all.filter(j=>S.sumBook==="team"?!isMine(j):S.sumBook==="mine"?isMine(j):true); // Tổng hợp: cả Sổ chung và Việc riêng (tab chỉ hiện ở Việc riêng, chủ sổ)
function sumModeHtml(){return `<div class="sm-mode sm-book" role="group" aria-label="Sổ"><button class="${!S.sumBook||S.sumBook==="all"?"on":""}" data-smb="all">Cả hai</button><button class="${S.sumBook==="team"?"on":""}" data-smb="team">Chung</button><button class="${S.sumBook==="mine"?"on":""}" data-smb="mine">Riêng</button></div><div class="sm-mode" role="group" aria-label="Kiểu xem"><button class="${S.sumMode==="kh"?"":"on"}" data-smode="tk">Theo tờ khai</button><button class="${S.sumMode==="kh"?"on":""}" data-smode="kh">Theo khách</button></div>`}
function renderCust(el){
  const {from,G,T,lim}=custData(),v=x=>x?fmt(x,"VND"):"",ml=m=>m.slice(5)+"/"+m.slice(0,4);
  const sw0=el.querySelector(".sm-w"),scr=sw0&&el.dataset.v==="kh"?[sw0.scrollTop,sw0.scrollLeft]:null;el.dataset.v="kh";
  const doer=[["","Tất cả"],["R","Tự trình HQ"],["Tuấn","Tuấn"],["CHUNG THÁNG","CHUNG THÁNG"]];
  el.innerHTML=`<div class="rp sm"><div class="rp-h sm-h">${sumModeHtml()}
      <div class="sm-fw" role="group" aria-label="Kỳ">${CUST_RANGES.map(([k,l])=>`<button class="${S.custRange===k?"on":""}" data-crange="${k}">${l}</button>`).join("")}</div>
      <button class="primary" id="custXlsx">${ic("xlsx")}Xuất Excel</button>
      <span class="muted">${S.sumBook==="team"?"Sổ chung":S.sumBook==="mine"?"Việc riêng":"Chung + Riêng"} · từ ${ml(from)} · mỗi khách 1 dòng, nhóm theo FWD</span></div>
    <div class="sm-fw" role="group" aria-label="Thực hiện — trả tiền cho ai">${doer.map(([k,l])=>`<button class="${S.custDoer===k?"on":""}" data-cdoer="${k}">${l}</button>`).join("")}</div>
    <div class="rp-k sm-k">
      <div><b>${T.kh}</b><span>khách</span><small>${T.moi} khách mới · ${T.cu} khách quá 60 ngày chưa có lô</small></div>
      <div><b>${T.tk}</b><span>tờ khai</span><small>${T.n} lô (job)</small></div>
      <div><b>${fmt(T.thu,"VND")}</b><span>tổng thu</span><small>chi ${fmt(T.chi,"VND")}</small></div>
      <div><b>${fmt(T.lai,"VND")}</b><span>lãi (thu − chi)</span><small>R tự trình ${T.r} tk</small></div>
      <div><b>${fmt(T.tuan*FEE_TUAN,"VND")}</b><span>trả Tuấn</span><small>${T.tuan} tk × ${fmt(FEE_TUAN,"VND")}</small></div>
      <div><b>${fmt(T.monthly,"VND")}</b><span>chung tháng</span><small>500k × số cont, LCL tính 1</small></div></div>
    <div class="qwrap sm-w" tabindex="0"><table class="rp-t sm-t kh-t"><thead><tr><th>Công ty</th><th>MST</th><th class="num">Tờ khai</th><th class="num">Lô</th><th class="num">Thu</th><th class="num">Chi</th><th class="num">Lãi</th><th class="num">R</th><th class="num">Tuấn</th><th class="num">Trả Tuấn</th><th class="num">Chung tháng</th><th>Lô gần nhất</th><th>Loại</th></tr></thead><tbody>
      ${G.map(g=>{const cl=S.custClosed.has(g.fw);return `<tr class="kh-g" data-cfw="${esc(g.fw)}"><td colspan="2"><span class="kh-car">${gl("chev",cl?"":"d")}</span>${esc(g.fw)} <small class="muted">${g.C.length} khách</small></td><td class="num">${g.tk}</td><td class="num">${g.n}</td><td class="num">${v(g.thu)}</td><td class="num">${v(g.chi)}</td><td class="num">${v(g.lai)}</td><td class="num">${g.r||""}</td><td class="num">${g.tuan||""}</td><td class="num">${v(g.tuan*FEE_TUAN)}</td><td class="num">${v(g.monthly)}</td><td colspan="2"></td></tr>`+
        (cl?"":g.C.map(c=>`<tr class="${c.old?"kh-old":""}"><td class="co" title="${esc(c.company)}"><button class="kh-n" data-cmst="${esc(c.k)}" data-cfw2="${esc(c.fw)}" title="Xem các tờ khai của khách này">${esc(c.company||c.k)}</button>${c.isNew?`<span class="kh-b new">mới</span>`:""}${c.other?`<span class="kh-b">+ FWD khác</span>`:""}</td>
          <td class="mono nw">${esc(c.mst)}</td><td class="num">${c.tk}</td><td class="num">${c.n}</td><td class="num">${v(c.thu)}</td><td class="num">${v(c.chi)}</td><td class="num">${v(c.lai)}</td><td class="num">${c.r||""}</td><td class="num">${c.tuan||""}</td><td class="num">${v(c.tuan*FEE_TUAN)}</td><td class="num">${v(c.monthly)}</td><td class="nw">${esc(dmy(c.last))}</td><td>${esc(c.kind)}</td></tr>`).join(""))}).join("")||`<tr><td colspan="13" class="muted">Chưa có job nào có MST trong kỳ này.</td></tr>`}
      </tbody>${G.length?`<tfoot><tr><td colspan="2">TỔNG · ${T.kh} khách</td><td class="num">${T.tk}</td><td class="num">${T.n}</td><td class="num">${fmt(T.thu,"VND")}</td><td class="num">${fmt(T.chi,"VND")}</td><td class="num">${fmt(T.lai,"VND")}</td><td class="num">${T.r||""}</td><td class="num">${T.tuan||""}</td><td class="num">${v(T.tuan*FEE_TUAN)}</td><td class="num">${v(T.monthly)}</td><td colspan="2"></td></tr></tfoot>`:""}</table></div></div>`;
  el.querySelector("#custXlsx").onclick=()=>custXlsx();
  if(scr){const sw=el.querySelector(".sm-w");if(sw){sw.scrollTop=scr[0];sw.scrollLeft=scr[1]}}
}
document.addEventListener("click",e=>{if(S.view!=="sum")return;const el=$("#content");
  const m=e.target.closest("[data-smode]");if(m){S.sumMode=m.dataset.smode;renderSum(el);return}
  const bk=e.target.closest("[data-smb]");if(bk){S.sumBook=bk.dataset.smb;S.sumFwd="";renderSum(el);return}
  const r=e.target.closest("[data-crange]");if(r){S.custRange=r.dataset.crange;renderSum(el);return}
  const d=e.target.closest("[data-cdoer]");if(d){S.custDoer=d.dataset.cdoer;renderSum(el);return}
  const g=e.target.closest("tr.kh-g[data-cfw]");if(g){const k=g.dataset.cfw;S.custClosed.has(k)?S.custClosed.delete(k):S.custClosed.add(k);renderSum(el);return}
  const n=e.target.closest("[data-cmst]");if(n){const k=n.dataset.cmst,js=sumPool().filter(j=>(custMst(j)||String(j.company||"").trim().toUpperCase())===k&&String(j.tkNo||"").trim()).map(j=>String(jobDate(j)).slice(0,7)).sort();
    S.sumMst=k;S.sumFwd="";if(js.length)S.sumMonth=js[js.length-1];S.sumMode="tk";renderSum(el);return}
  if(e.target.closest("[data-smst-x]")){S.sumMst="";renderSum(el)}});
async function custXlsx(){
  const {from,G,T}=custData();if(!G.length){toast("Kỳ này chưa có khách nào.");return}
  let X;try{X=await loadXL()}catch(e){return toast(e.message)}
  const wb=new X.Workbook(),ml=from.slice(5)+"/"+from.slice(0,4),money="#,##0",dl=S.custDoer?" · thực hiện "+S.custDoer:"";
  const head=(ws,cols)=>{const h=ws.getRow(4);cols.forEach((x,k)=>{const c=h.getCell(k+1);c.value=x;c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF1F4E79"}};c.alignment={horizontal:"center",vertical:"middle",wrapText:true}});h.height=30;ws.views=[{state:"frozen",ySplit:4}]};
  const title=(ws,t)=>{ws.getCell("A1").value=t;ws.getCell("A1").font={bold:true,size:14,color:{argb:"FF1F4E79"}};ws.getCell("A2").value=`Kỳ: từ ${ml} đến ${dmy(TODAY())}${dl} · ${T.kh} khách · ${T.tk} tờ khai`;ws.getCell("A2").font={italic:true,color:{argb:"FF595959"}}};
  // sheet 1: khách theo FWD
  const a=wb.addWorksheet("Khách theo FWD");a.columns=[{width:46},{width:16},{width:9},{width:7},{width:14},{width:14},{width:14},{width:7},{width:7},{width:13},{width:14},{width:12},{width:8}];
  title(a,"BÁO CÁO KHÁCH HÀNG THEO FWD");head(a,["CÔNG TY","MÃ SỐ THUẾ","TỜ KHAI","LÔ","THU","CHI","LÃI","R","TUẤN","TRẢ TUẤN","CHUNG THÁNG","LÔ GẦN NHẤT","LOẠI"]);
  const L="CDEFGHIJK".split(""),subs=[];let r=5;
  G.forEach(g=>{const gr=a.getRow(r);gr.getCell(1).value=g.fw+` (${g.C.length} khách)`;gr.font={bold:true};gr.eachCell?0:0;
    for(let k=1;k<=13;k++)gr.getCell(k).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FFDDEBF7"}};
    const f=r+1,e=r+g.C.length;L.forEach(c=>{const x=a.getCell(c+r);x.value={formula:`SUM(${c}${f}:${c}${e})`};x.numFmt=money});subs.push(r);r++;
    g.C.forEach(c=>{const row=a.getRow(r);row.values=[c.company||c.k,c.mst,c.tk,c.n,c.thu||null,c.chi||null,null,c.r||null,c.tuan||null,null,c.monthly||null,c.last?new Date(c.last+"T00:00:00Z"):null,c.kind];
      row.getCell(7).value={formula:`E${r}-F${r}`};row.getCell(10).value={formula:`I${r}*${FEE_TUAN}`};[5,6,7,10,11].forEach(k=>row.getCell(k).numFmt=money);row.getCell(12).numFmt="dd/mm/yyyy";row.getCell(1).alignment={indent:1};r++})});
  const t=a.getRow(r);t.getCell(1).value=`TỔNG CỘNG (${T.kh} khách)`;t.font={bold:true};L.forEach(c=>{const x=a.getCell(c+r);x.value={formula:subs.map(s=>c+s).join("+")};x.numFmt=money});
  for(let k=1;k<=13;k++)t.getCell(k).border={top:{style:"medium"}};
  // sheet 2: tóm tắt mỗi FWD 1 dòng
  const b=wb.addWorksheet("Tóm tắt FWD");b.columns=[{width:22},{width:9},{width:9},{width:7},{width:15},{width:15},{width:15},{width:7},{width:7},{width:13},{width:14}];
  title(b,"TÓM TẮT THEO FWD");head(b,["FWD","KHÁCH","TỜ KHAI","LÔ","THU","CHI","LÃI","R","TUẤN","TRẢ TUẤN","CHUNG THÁNG"]);
  G.forEach((g,k)=>{const rr=5+k,row=b.getRow(rr);row.values=[g.fw,g.C.length,g.tk,g.n,g.thu||null,g.chi||null,null,g.r||null,g.tuan||null,null,g.monthly||null];row.getCell(7).value={formula:`E${rr}-F${rr}`};row.getCell(10).value={formula:`I${rr}*${FEE_TUAN}`};[5,6,7,10,11].forEach(c=>row.getCell(c).numFmt=money)});
  const e2=4+G.length,tb=b.getRow(e2+1);tb.getCell(1).value="TỔNG CỘNG";tb.font={bold:true};"BCDEFGHIJK".split("").forEach(c=>{const x=b.getCell(c+(e2+1));x.value={formula:`SUM(${c}5:${c}${e2})`};x.numFmt=money});
  const buf=await wb.xlsx.writeBuffer(),u=URL.createObjectURL(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
  const l=document.createElement("a");l.href=u;l.download=`Khach-theo-FWD-tu-${from}${S.custDoer?"-"+S.custDoer.replace(/\s/g,""):""}.xlsx`;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast("Đã xuất báo cáo khách theo FWD.")}
/* ---------- Người phụ trách ---------- */
const nmClean=n=>String(n||"").replace(/^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+/u,"");
const msgWho=m=>{const p=S.people&&S.people[String(m.by||"").toLowerCase()];return nmClean((p&&p.n)||m.byName||m.by||"")};
const msgBot=m=>m.by==="tu-dong"||(m.auto&&!(S.people&&S.people[String(m.by||"").toLowerCase()]));
const whoOf=j=>String(j.assignee||j.createdBy||"").toLowerCase();
function whoName(m){m=String(m||"").toLowerCase();if(!m)return "";const p=S.people&&S.people[m];if(p&&p.n)return p.n;if(m===me())return window.SOJOB_USER||"Tôi";return m.split("@")[0]}
function asgChip(j,short){if(!team()||(boss()&&isMine(j)))return "";const w=whoOf(j);if(!w)return "";const n=whoName(w);
  return `<span class="asgchip${w===me()?" me":""}" title="Phụ trách: ${esc(n)}">${svi("user")}${esc(n)}</span>`}
function asgSel(j){if(!team()||(boss()&&isMine(j)))return "";const w=whoOf(j),L=[[me(),window.SOJOB_USER||"Tôi"]].concat(Object.entries(S.people||{}).filter(([m,v])=>m!==me()&&v&&v.n).map(([m,v])=>[m,v.n]));
  if(w&&!L.some(x=>x[0]===w))L.push([w,j.assigneeName||whoName(w)]);
  const nw=w?whoName(w):"Chưa giao";
  return `<label class="asgsel${w?"":" no"}" title="Người phụ trách lô. Bấm để đổi">${w?`<i class="av" style="background:${avColor(w)}" aria-hidden="true">${esc((nmClean(nw)||"?").slice(0,1).toUpperCase())}</i>`:svi("user")}<span aria-hidden="true">${esc(nw)}</span><select data-asg="1" aria-label="Người phụ trách"><option value="">Chưa giao</option>${L.map(([m,n])=>`<option value="${esc(m)}"${m===w?" selected":""}>${esc(n)}${m===me()?" (tôi)":""}</option>`).join("")}</select></label>`}
document.addEventListener("change",e=>{const sel=e.target.closest("[data-asg]");if(!sel)return;const j=cur();if(!j)return;
  const m=sel.value,old=whoOf(j),n=m?whoName(m):"";if(m===old)return;
  j.assignee=m;j.assigneeName=n;logH(j,{kind:"note",note:m?"Giao cho "+n:"Bỏ người phụ trách"});queueSave(j);renderAll(true);
  if(m&&m!==me())postJobMsg(j,`📌 Giao job này cho @${n}`,{tags:[m],tagN:[n]});toast(m?"Đã giao cho "+n+".":"Đã bỏ người phụ trách.")});
S.who=(()=>{try{return localStorage.getItem("sojob.who")||""}catch(e){return ""}})();
function whoSet(v){S.who=v||"";try{localStorage.setItem("sojob.who",S.who)}catch(x){}renderAll(true)}
function peopleAll(){const L=[[me(),whoName(me())]];Object.entries(S.people||{}).forEach(([m,v])=>{if(m!==me()&&v&&v.n)L.push([m,v.n])});return L}
let WHO_EL=null; // nút Việc của tôi / Mọi người: giữ tham chiếu vì vẽ lại dòng tóm tắt có thể gỡ chỗ chứa ra khỏi trang
function fMinePaint(){const b=WHO_EL?WHO_EL[0]:document.getElementById("fMine"),sel=WHO_EL?WHO_EL[1]:document.getElementById("fWho");const show=team()&&["list","board"].includes(S.view)&&SPACE!=="mine";
  if(b){b.hidden=!show;b.classList.toggle("on",S.who===me());b.setAttribute("aria-pressed",S.who===me()?"true":"false")}
  if(sel){sel.hidden=!show;if(document.activeElement!==sel){const L=peopleAll();if(S.who&&!L.some(x=>x[0]===S.who))L.push([S.who,whoName(S.who)]);
    sel.innerHTML=`<option value="">Mọi người</option>`+L.map(([m,n])=>`<option value="${esc(m)}"${m===S.who?" selected":""}>${esc(n)}${m===me()?" (tôi)":""}</option>`).join("")}}}
document.addEventListener("click",e=>{if(!e.target.closest("#fMine"))return;whoSet(S.who===me()?"":me())});
/* Quy trình: "Việc của tôi" + "Mọi người" nằm cuối dòng tóm tắt, thanh lọc trống phía trên bỏ đi */
function whoSeat(){const b=document.querySelector(".app>.bar,#main>.bar");WHO_EL=WHO_EL||[document.getElementById("fMine"),document.getElementById("fWho")];const [f,w]=WHO_EL;if(!b||!f||!w)return;
  const slot=S.view==="board"?document.querySelector("#content .kb-who"):null,to=slot||b;
  if(f.parentElement!==to)to.appendChild(f);if(w.parentElement!==to)to.appendChild(w);
  b.classList.toggle("bar-empty",!b.querySelector(".tabs")&&![...b.children].some(x=>!x.hidden&&!x.classList.contains("sp")))}
document.addEventListener("change",e=>{if(e.target.id==="fWho")whoSet(e.target.value)});
/* đổi tab chỉ gọi renderMain: đặt lại "Việc của tôi / Mọi người" vào dòng tóm tắt mỗi lần vẽ, không thì nó rơi ra thanh trống phía trên */
{const _rm=renderMain;renderMain=function(){const r=_rm.apply(this,arguments);try{whoSeat()}catch(e){}return r}}
/* ---------- Hôm nay: việc cần làm trước, gom ở một chỗ ---------- */
S.todayAll=null; // null = mặc định (chủ sổ: cả nhóm; nhân viên: của tôi)
const RE_TQ=/thông quan|giải phóng|mang hàng về|bảo quản/i; // hàng được đi (lấy mã vạch, điều xe)
/* 12/12/2026: tách loại. "bq" mang hàng về bảo quản: CHƯA thông quan, còn phải nộp kết quả kiểm tra chuyên ngành (KTCN);
   "gp" giải phóng hàng: chưa thông quan, chờ xác định thuế; "tq" thông quan thật. */
const tqKind=s=>{s=String(s||"");return /bảo quản|mang hàng về/i.test(s)?"bq":/giải phóng/i.test(s)?"gp":/thông quan/i.test(s)?"tq":""};
/* hạn nộp kết quả KTCN: tính theo ngày lịch từ lúc thấy "mang hàng về bảo quản" (số ngày chủ sổ đặt, mặc định 30) */
const ktcnDue=j=>j&&j.bqAt&&!j.ktcnDone?(/^\d{4}-\d{2}-\d{2}$/.test(j.ktcnExt||"")?j.ktcnExt:ymd(new Date(j.bqAt+(S.ktcnDays||30)*864e5))):""; // ktcnExt: hải quan cho gia hạn
const contDue=j=>dueAll(j).find(x=>x.k!=="ktcn")||null;
const tqWhy=j=>{const k=tqKind(tkC(j)&&tkC(j).status);return k==="bq"?"Mang về bảo quản (chưa thông quan)"+(ktcnDue(j)?", nộp KTCN trước "+dmy(ktcnDue(j)):""):k==="gp"?"Giải phóng hàng (chưa thông quan)":"Đã thông quan, chờ chuyển bước"};
const ktcnWhy=j=>{const d=ktcnDue(j),n=dayDiff(d);return `Nộp KTCN ${n<0?"quá hạn "+(-n)+" ngày":n===0?"hạn hôm nay":"còn "+n+" ngày"} (${dmy(d)})`};
async function ktcnMark(j){if(!canEdit()){viewWarn();return}
  const ok=await ask({title:"Đã nộp kết quả kiểm tra chuyên ngành?",text:`${j.code}: xác nhận đã nộp kết quả KTCN cho hải quan. App thôi nhắc hạn ${dmy(ktcnDue(j))}.`,ok:"Đã nộp"});if(!ok)return;
  j.ktcnDone=Date.now();logH(j,{kind:"note",note:"Đã nộp kết quả kiểm tra chuyên ngành"});queueSave(j);renderAll(S.sel===j.id);toast("Đã ghi nộp KTCN "+j.code,{kind:"ok"})}
function bqMark(j,status){const k=tqKind(status);
  if(k==="bq"&&!j.bqAt&&!j.ktcnDone){j.bqAt=Date.now();logH(j,{kind:"note",note:`Mang hàng về bảo quản: hạn nộp kết quả kiểm tra chuyên ngành ${dmy(ktcnDue(j))}`});return true}
  if(k==="tq"&&j.bqAt&&!j.ktcnDone){j.ktcnDone=Date.now();logH(j,{kind:"note",note:"Tờ khai đã thông quan: xong phần kết quả kiểm tra chuyên ngành"});return true}
  return false}
function todayData(){
  const all=S.todayAll??boss(),T=TODAY();
  const pool=S.jobs.filter(j=>isOpen(j.status)&&(all||!team()||whoOf(j)===me()));
  const tqDone=j=>(HQWAIT.includes(j.status)||j.status==="Đang khai báo")&&tkC(j)&&tkC(j).ok&&RE_TQ.test(tkC(j).status||"");
  const G=[
    {k:"tq",ic:svi("okc"),t:"Hàng đã được đi, chờ chuyển bước",d:"Thông quan, giải phóng hàng hoặc mang về bảo quản: lấy mã vạch, điều xe hoặc làm bảng kê",js:pool.filter(tqDone),cls:"ok",why:j=>tqWhy(j)},
    {k:"ktcn",ic:svi("file"),t:"Hạn nộp kết quả kiểm tra chuyên ngành",d:"Hàng đã mang về bảo quản, chưa thông quan. Nộp kết quả KTCN cho hải quan trước hạn, trễ thì khách có thể bị cấm mang hàng về bảo quản",js:pool.filter(j=>{const d=ktcnDue(j);return d&&(dayDiff(d)<=7||!j.bqDen)}).sort((a,b)=>dayDiff(ktcnDue(a))-dayDiff(ktcnDue(b))),cls:"bad",why:j=>ktcnWhy2(j),act:j=>canEdit()?ktcnStep(j):null},
    {k:"treo",ic:svi("file"),t:"Hạn còn treo sau thông quan",d:"Nợ C/O còn 30 ngày trở xuống, thuế bảo lãnh còn 7 ngày trở xuống. Tính cả lô đã xong",js:S.jobs.filter(j=>(all||!team()||whoOf(j)===me())&&treoNear(j).length).sort((a,b)=>treoNear(a)[0].days-treoNear(b)[0].days),cls:"warn",why:j=>treoWhy(j),act:j=>canEdit()?{k:"treo",lb:"✓ "+treoNear(j)[0].t.ok}:null},
    {k:"ln",ic:svi("stop"),t:"Luồng đỏ / vàng: chưa thông quan",d:"Đỏ: hẹn lịch kiểm hoá, báo khách chuẩn bị hàng. Vàng: nộp bộ chứng từ giấy cho hải quan",js:pool.filter(j=>laneOfJ(j)&&(HQWAIT.includes(j.status)||j.status==="Đang khai báo")&&!tqDone(j)&&!(tkC(j)&&RE_TQ.test(tkC(j).status||""))).sort((a,b)=>(laneOfJ(a)==="Đỏ"?0:1)-(laneOfJ(b)==="Đỏ"?0:1)),cls:"bad",why:j=>"Luồng "+laneOfJ(j).toLowerCase(),act:j=>canEdit()&&remOn(j)?{k:"hen",lb:laneOfJ(j)==="Đỏ"?"⏰ Hẹn kiểm hoá":"⏰ Nhắc nộp chứng từ"}:null},
    {k:"kt",ic:svi("hour"),t:"Tờ khai đứng yên quá 24 giờ",d:"Cùng một trạng thái hải quan hơn 24 giờ: hỏi hải quan hoặc kho bãi xem vướng gì",js:pool.filter(j=>tkStuck(j)),cls:"warn",why:j=>`${tkC(j).status} · ${Math.round((Date.now()-tkC(j).since)/3600e3)} giờ`},
    {k:"mv",ic:svi("pkg"),t:"Thông quan, chưa lấy mã vạch",d:"Lấy mã vạch rồi bấm “Đã lấy mã vạch”",js:pool.filter(j=>mvMissing(j)&&!tqDone(j)),cls:"warn",act:j=>canEdit()?{k:"mv",lb:"✓ Đã lấy mã vạch"}:null},
    {k:"dem",ic:svi("alarm"),t:"Sắp hết hạn lưu bãi / trả rỗng / cut-off",d:"Còn 2 ngày trở xuống hoặc đã quá: điều xe, trả rỗng hoặc báo khách",js:pool.filter(j=>{const d=contDue(j);return d&&d.days<=2}).sort((a,b)=>contDue(a).days-contDue(b).days),cls:"bad",why:j=>{const x=contDue(j);return x.text+(x.fee?" · ước "+feeShort(x.fee)+" phí lưu":"")}},
    {k:"od",ic:svi("warn"),t:"Trễ hạn xử lý",d:"Đã qua hạn xử lý: ghi lý do hoặc gia hạn",js:pool.filter(j=>isOverdue(j)),cls:"bad",why:j=>{const s=odState(j),a=j.odAck||{};return s==="pend"?"Lý do chờ duyệt: "+a.reason:s==="ok"?"Lý do đã duyệt: "+a.reason:""},act:j=>{const s=odState(j);return s==="pend"&&boss()?{k:"open",lb:"Duyệt lý do"}:s==="none"&&canEdit()?{k:"lydo",lb:"✎ Ghi lý do"}:null}},
    {k:"due",ic:svi("alarm"),t:"Đến hạn hôm nay",d:"",js:pool.filter(j=>j.deadline===T)},
    {k:"st",ic:svi("hour"),t:"Trễ bước",d:"Nằm ở một bước quá số ngày cho phép",js:pool.filter(j=>!isOverdue(j)&&isLate(j)),cls:"warn"},
    {k:"urg",ic:svi("zap"),t:"Lô gấp",d:"",js:pool.filter(j=>j.priority==="Gấp"&&!isOverdue(j)&&j.deadline!==T)},
    {k:"blk",ic:svi("stop"),t:"Đang vướng mắc",d:"",js:pool.filter(j=>!!j.blocker),cls:"warn",why:j=>j.blocker},
    {k:"ret",ic:svi("back"),t:"Bị trả về",d:"",js:pool.filter(j=>!!j.returnNote),cls:"bad",why:j=>j.returnNote},
    {k:"dep",ic:svi("rcpt"),t:"Chưa hoàn cược cont",d:"",js:pool.filter(depositPending),why:j=>j.deposit||"chưa ghi"},
    {k:"ks",ic:svi("inbox"),t:"Nhập Ksmart",d:"",js:pool.filter(j=>j.status==="Nhập Ksmart"),why:j=>`${num(j.debitAmount)?fmt(j.debitAmount,j.debitCurrency)+" "+(j.debitCurrency||"VND"):"chưa ghi số tiền"}${j.debitDate?" · gửi debit "+dmy(j.debitDate):""}`},
  ];
  if(boss())G.push({k:"pay",ic:svi("wallet"),t:"Chờ thu tiền",d:"Đã gửi debit, chưa thu",js:S.jobs.filter(j=>j.debitDate&&!j.paidDate).sort((a,b)=>String(a.debitDate).localeCompare(String(b.debitDate)))});
  const tags=typeof mnUnread==="function"?mnUnread():[];
  return {all,G,tags,n:G.filter(g=>!["pay","urg","dep","ks","kt"].includes(g.k)).reduce((a,g)=>a+g.js.length,0)+tags.length}}
var laneOfJ=j=>{const c=tkC(j),l=(c&&c.ok&&c.lane)||j.lane||"";return l==="Đỏ"||l==="Vàng"?l:""};
var tkStuck=j=>{const c=tkC(j);return !!(c&&c.ok&&c.since&&!RE_TQ.test(c.status||"")&&Date.now()-c.since>864e5&&(HQWAIT.includes(j.status)||j.status==="Đang khai báo"))};
async function tdReason(j){ // Hôm nay → Ghi lý do quá hạn: dùng chung luồng lý do quá hạn của phiếu (chủ sổ duyệt)
  const v=await ask({title:"Lý do quá hạn – "+j.code,text:`Hạn ${dmy(j.deadline)}. Ghi vì sao lô chưa xong; ${boss()?"lưu là xong":"chủ sổ duyệt xong là hết cảnh báo"}.`,ok:"Gửi lý do",
    fields:[{id:"r",label:"Lý do",value:"",list:OD_REASONS},{id:"d",label:"Gia hạn đến (nếu cần)",type:"date",value:""}]});
  if(!v)return;odAckSave(j,String(v.r||"").trim().slice(0,200),String(v.d||"").trim())}
document.addEventListener("click",e=>{if(S.view!=="today")return;
  const ta=e.target.closest("[data-tdact]");if(ta){const j=S.all.find(x=>x.id===ta.dataset.id);if(!j)return;if(!canEdit()){viewWarn();return}const k=ta.dataset.tdact;
    if(k==="ktcn"){ktcnMark(j);return}
    if(k==="lydo")tdReason(j);else if(k==="open"){S.view="board";openJobAny(j.id)}else if(k==="mv"){mvMark(j,true);renderAll(true);toast("Đã đánh dấu lấy mã vạch "+j.code)}else if(k==="hen")remAdd(j,laneOfJ(j)==="Đỏ"?"Kiểm hoá tờ khai "+(j.tkNo||"")+": báo khách chuẩn bị hàng":"Nộp bộ chứng từ giấy tờ khai "+(j.tkNo||""));return}
  const nx=e.target.closest("[data-tdnx]");if(nx){const j=S.all.find(x=>x.id===nx.dataset.tdnx);if(j&&tkNext(j)===nx.dataset.to){nx.disabled=true;moveAndRender(j,nx.dataset.to)}return}
  const o=e.target.closest("[data-tdopen]");if(o){S.view="board";openJobAny(o.dataset.tdopen);return}
  if(e.target.closest("[data-tdteam]")){S.view="team";renderAll(true);return}
  if(e.target.closest("[data-hlopen]")){document.getElementById("btnSettings")?.click();setTimeout(()=>document.getElementById("sj-health")?.scrollIntoView({block:"start",behavior:"smooth"}),300);return}
  const a=e.target.closest("[data-tdall]");if(a){S.todayAll=a.dataset.tdall==="1";renderMain();return}
  const k=e.target.closest("[data-tdk]");if(k){S.todayK=k.dataset.tdk&&S.todayK!==k.dataset.tdk?k.dataset.tdk:"";renderMain();return}});
/* AI tóm tắt khung Trao đổi của job */
async function aiChatSum(j){
  if(!j)return;if(!sample){toast("Chế độ xem này không gọi được AI.");return}
  const ms=(S.chat[j.id]||[]).slice(-120);if(ms.length<2)return toast("Chưa có đủ tin để tóm tắt.");
  const m=aiModal("Tóm tắt trao đổi – "+j.code);m.busy(`AI đang đọc ${ms.length} tin…`);
  const lines=ms.map(x=>`[${new Date(x.at||0).toLocaleString("vi-VN",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}] ${x.byName||x.by}: ${String(x.text||"").replace(/\s+/g," ").slice(0,400)}`).join("\n");
  const p=`Bạn là trợ lý của công ty giao nhận hải quan FDI. Đây là khung trao đổi nội bộ của lô ${j.code} (${j.title||""}), đang ở bước "${j.status}"${j.deadline?", hạn "+dmy(j.deadline):""}.
Tóm tắt bằng tiếng Việt, ngắn gọn, đúng 3 mục, mỗi mục 1–3 gạch đầu dòng:
1. Tình hình hiện tại
2. Đang vướng gì / chờ ai
3. Việc tiếp theo nên làm (ghi rõ ai làm nếu biết)
Chỉ dùng thông tin trong tin nhắn, không bịa số liệu.

Tin nhắn:
${lines}`;
  try{const r=await sample(p,{signal:m.signal,cache:false});
    m.body.innerHTML=`<div class="aisum">${esc(String(r.text||"").trim()).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>")}</div><p class="muted" style="font-size:12px">AI tóm tắt từ ${ms.length} tin gần nhất, có thể sai, nên đọc lại tin gốc khi cần.</p>`;
  }catch(e){m.body.innerHTML=`<p>${esc(aiErr(e))}</p>`}}
/* ---------- Quy tắc tự động "khi… thì…" (đăng nhắc vào Trao đổi, tag người phụ trách) ---------- */
const RULE_MSG={
  "chk:kh":"🔍 Lô có kiểm hoá: nhớ hẹn lịch kiểm hoá với hải quan và báo khách chuẩn bị hàng.",
  "chk:tv":"🌿 Lô có kiểm dịch thực vật: nộp hồ sơ đăng ký kiểm dịch, hẹn lịch lấy mẫu.",
  "chk:dv":"🐄 Lô có kiểm dịch động vật: nộp hồ sơ đăng ký kiểm dịch, hẹn lịch lấy mẫu.",
  "chk:attp":"🥫 Lô có kiểm tra ATTP: đăng ký kiểm tra và chuẩn bị hồ sơ an toàn thực phẩm.",
  "chk:cl":"🧪 Lô có kiểm tra chất lượng: đăng ký kiểm tra chất lượng, xin kết quả trước khi thông quan.",
  "lane:Đỏ":"🔴 Tờ khai luồng đỏ: chuẩn bị kiểm hoá, hẹn lịch với hải quan.",
  "lane:Vàng":"🟡 Tờ khai luồng vàng: chuẩn bị bộ chứng từ giấy để hải quan kiểm tra.",
  "st:Chờ điều xe":"🚚 Lô chuyển sang Chờ điều xe: đặt xe, báo nhà xe giờ lấy hàng và nơi giao.",
  "st:Nhập Ksmart":"🧾 Lô cần nhập Ksmart: nhập xong thì chuyển bước, để quá 1 ngày sẽ báo đỏ."};
function autoRule(j,key){
  if(!team()||(boss()&&isMine(j))||!RULE_MSG[key])return;
  j.ruleDone=j.ruleDone||{};if(j.ruleDone[key])return;j.ruleDone[key]=Date.now();queueSave(j);
  const w=whoOf(j),n=w?whoName(w):"";
  postJobMsg(j,RULE_MSG[key]+(w?` @${n}`:""),Object.assign({auto:true},w&&w!==me()?{tags:[w],tagN:[n]}:{}));
}
/* ---------- Quy trình: chỉnh độ rộng cột (thanh kéo, nút +/−, kéo mép cột, vừa màn hình); nhớ trên từng máy ---------- */
function kbColW(){const d=document.documentElement.classList.contains("mac")?232:196;try{const v=+localStorage.getItem("sojob.kbColW");return v>=150&&v<=360?v:d}catch(e){return d}} /* macOS: cột mặc định rộng hơn */
function kbSetW(v,save=true){v=Math.max(150,Math.min(360,Math.round(v)));const kb=document.querySelector(".kb");if(kb)kb.style.setProperty("--colw",v+"px");const r=document.getElementById("kbW");if(r)r.value=v;if(save)try{localStorage.setItem("sojob.kbColW",String(v))}catch(e){}}
function kbFit(){const kb=document.querySelector(".kb");if(!kb)return;kbColWsSave({});kb.querySelectorAll(".col").forEach(c=>{c.style.removeProperty("--cw");c.classList.remove("cw-own")});const n=kb.querySelectorAll(".col").length||1,gap=parseFloat(getComputedStyle(kb).columnGap)||6;kbSetW((kb.clientWidth-gap*(n-1)-4)/n)}
document.addEventListener("input",e=>{if(e.target.id==="kbW")kbSetW(+e.target.value)});
document.addEventListener("click",e=>{const b=e.target.closest("[data-kbw]");if(!b)return;const v=kbColW();if(b.dataset.kbw==="fit")kbFit();else kbSetW(v+(b.dataset.kbw==="+"?20:-20))});
/* độ rộng riêng từng cột (theo tên bước), nhớ trên máy */
const KBW_LS="sojob.kbColWs";
function kbColWs(){try{const o=JSON.parse(localStorage.getItem(KBW_LS)||"{}");return o&&typeof o==="object"?o:{}}catch(e){return {}}}
function kbColWsSave(o){try{localStorage.setItem(KBW_LS,JSON.stringify(o))}catch(e){}}
function kbColSet(col,v,save){const st=col.dataset.col;
  if(v==null){col.style.removeProperty("--cw");col.classList.remove("cw-own");if(save){const o=kbColWs();delete o[st];kbColWsSave(o)}return}
  v=Math.max(150,Math.min(520,Math.round(v)));col.style.setProperty("--cw",v+"px");col.classList.add("cw-own");
  if(save){const o=kbColWs();o[st]=v;kbColWsSave(o)}}
// kéo mép phải của một cột: chỉ cột đó đổi độ rộng
document.addEventListener("pointerdown",e=>{const h=e.target.closest(".col-rz");if(!h)return;e.preventDefault();const col=h.closest(".col"),x0=e.clientX,w0=col.getBoundingClientRect().width;h.setPointerCapture?.(e.pointerId);document.body.classList.add("kb-resizing");
  const mv=ev=>kbColSet(col,w0+(ev.clientX-x0),false),up=ev=>{h.removeEventListener("pointermove",mv);h.removeEventListener("pointerup",up);document.body.classList.remove("kb-resizing");if(Math.abs(ev.clientX-x0)>2)kbColSet(col,w0+(ev.clientX-x0),true)};
  h.addEventListener("pointermove",mv);h.addEventListener("pointerup",up)});
// bấm đúp mép cột: cột đó về độ rộng chung
document.addEventListener("dblclick",e=>{const h=e.target.closest(".col-rz");if(h)kbColSet(h.closest(".col"),null,true)});
/* Quy trình: bấm "job trễ" hoặc "có vướng mắc" để xem danh sách job */
function kbSumPop(btn){
  document.getElementById("kbsumpop")?.remove();
  const k=btn.dataset.kbsum,open=visibleJobs(true).filter(j=>isOpen(j.status));
  const js=k==="late"?open.filter(isLate):open.filter(j=>j.blocker);
  const why=j=>{if(k==="blk")return "⚠ "+j.blocker;const ll=lateLine(j);return ll?ll.text:(isOverdue(j)?"Quá hạn "+(-dayDiff(j.deadline))+" ngày":"")};
  const p=document.createElement("div");p.id="kbsumpop";p.className="kbsumpop";p.setAttribute("role","dialog");p.setAttribute("aria-label",btn.textContent);
  p.innerHTML=`<div class="ksp-h"><b>${k==="late"?"Job trễ (trễ hạn hoặc trễ bước)":"Có vướng mắc"} (${js.length})</b><button type="button" class="ghost sm" data-ksp-x aria-label="Đóng">${gl("x")}</button></div>`+
    js.map(j=>`<button type="button" class="ksp-i" data-ksp="${esc(j.id)}"><span class="mono">${esc(j.code)}</span><b>${esc(j.title||"(chưa có tiêu đề)")}</b><small>${esc(j.status)}${team()?` · ${svi("user")}${esc(whoName(whoOf(j)))}`:""}</small><small class="why">${esc(why(j))}</small></button>`).join("");
  document.body.appendChild(p);
  const r=btn.getBoundingClientRect();p.style.top=Math.min(r.bottom+6,innerHeight-80)+"px";p.style.left=Math.max(8,Math.min(r.left,innerWidth-p.offsetWidth-8))+"px";
}
document.addEventListener("click",e=>{
  const kp=e.target.closest("[data-kpi]");if(kp){S.kbTd=S.kbTd==="now"?"":"now";renderMain();return}
  const b=e.target.closest("[data-kbsum]");if(b){e.preventDefault();const o=document.getElementById("kbsumpop");if(o&&o.dataset.k===b.dataset.kbsum){o.remove();return}kbSumPop(b);document.getElementById("kbsumpop").dataset.k=b.dataset.kbsum;return}
  const i=e.target.closest("[data-ksp]");if(i){document.getElementById("kbsumpop")?.remove();openJob(i.dataset.ksp);return}
  if(e.target.closest("[data-ksp-x]")||(document.getElementById("kbsumpop")&&!e.target.closest("#kbsumpop")))document.getElementById("kbsumpop")?.remove()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.getElementById("kbsumpop")?.remove()});
/* Báo cáo: tải việc hiện tại theo người phụ trách (job đang mở) */
function rpLoad(){
  const open=S.jobs.filter(j=>isOpen(j.status)),by={};
  open.forEach(j=>{const w=whoOf(j)||"";const g=by[w]=by[w]||{m:w,n:0,od:0,st:0,urg:0,blk:0};g.n++;if(isOverdue(j))g.od++;else if(isLate(j))g.st++;if(j.priority==="Gấp")g.urg++;if(j.blocker)g.blk++});
  const R=Object.values(by).sort((a,b)=>b.n-a.n),mx=Math.max(1,...R.map(r=>r.n));
  return `<div class="rp-load"><h3>Tải việc hiện tại <span class="muted">(${open.length} job đang mở · bấm tên để xem job của người đó)</span></h3>
    <table class="rp-t"><thead><tr><th>Người phụ trách</th><th class="num">Đang giữ</th><th></th><th class="num">Quá hạn</th><th class="num">Đứng yên</th><th class="num">Gấp</th><th class="num">Vướng mắc</th></tr></thead><tbody>
    ${R.map(r=>`<tr><td><button type="button" class="sumlink" data-rpwho="${esc(r.m)}">${svi("user")}${esc(r.m?whoName(r.m):"Chưa giao")}</button></td><td class="num"><b>${r.n}</b></td><td style="width:30%"><span class="ldbar"><i style="width:${Math.round(r.n/mx*100)}%"></i></span></td><td class="num${r.od?" bad":""}">${r.od||""}</td><td class="num${r.st?" warn":""}">${r.st||""}</td><td class="num">${r.urg||""}</td><td class="num">${r.blk||""}</td></tr>`).join("")}
    </tbody></table></div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-rpwho]");if(!b)return;S.view="board";whoSet(b.dataset.rpwho)});
document.addEventListener("click",e=>{const b=e.target.closest("[data-ktcndone]");if(!b)return;e.preventDefault();const j=S.all.find(x=>x.id===b.dataset.ktcndone);if(j)ktcnMark(j)});
