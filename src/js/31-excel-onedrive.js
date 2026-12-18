/* ===== Nối file Excel tờ khai trên OneDrive với Việc riêng (18/12) =====
   Chủ sổ ghi tờ khai vào file Excel trên OneDrive trước (sheet "TK 2026": NGÀY, CÔNG TY, MST, SỐ TỜ KHAI, FWD, THU, CHI, TÌNH TRẠNG…).
   - Dán link chia sẻ một lần (Cài đặt, hoặc nút Excel trên Quy trình Việc riêng). Link lưu ở mypartners/_excel: chỉ chủ sổ đọc được.
   - App tải thẳng bản mới nhất từ OneDrive trong trình duyệt (không đăng nhập Microsoft, không qua máy chủ), chỉ đọc, không sửa file.
   - Đối chiếu theo 11 số đầu của số tờ khai (tờ khai đã sửa lần vẫn khớp lô cũ):
       dòng FWD = FDI, hoặc tờ khai đã có lô ở Sổ chung: để nguyên bên Sổ chung, không chép gì sang Việc riêng;
       dòng khớp lô Việc riêng: chỉ ghi các ô khác đi (thu, chi, luồng, tình trạng…), bước chỉ đi tới, số tờ khai chỉ lên lần sửa cao hơn;
       dòng chưa có lô: tạo lô Việc riêng; dòng cũ hơn 30 ngày để riêng, tick mới tạo.
   - Xem trước rồi bấm mới ghi. Đang ở Việc riêng thì app tự đọc lại file 15 phút một lần, nút Excel hiện số dòng cần cập nhật.
   - Chỉ chạy cho chủ sổ (spaceOn): nhân viên không có nút, không đọc file, không thấy link. */
SVI.xls=`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>`;SVI_FA.xls="file-excel-o";
const XL_OLD=30,XL_GAP=15*60e3,XL_TQ_LS="sojob.xlTq",XL_DOC="mypartners/_excel";
S.xlCfg=null;S.xlRes=null;let xlT=0,xlBusy=null;
const xlOn=()=>spaceOn()&&boss(); // chỉ chủ sổ
const xlS=v=>v instanceof Date?xlDate(v):String(v??"").trim();
const xlTq=()=>{try{return localStorage.getItem(XL_TQ_LS)===DONE?DONE:"Nhập Ksmart"}catch(e){return "Nhập Ksmart"}};
const xlBase=n=>{const d=tkDig(n);return d.length>=11?d.slice(0,11):""};
const xlFdi=x=>/^fdi$/i.test(x.fwd);

/* link chia sẻ OneDrive cá nhân → link tải file (đã thử: trả file .xlsx, cho trang khác đọc, không cần đăng nhập) */
function xlDl(u){u=String(u||"").trim();
  let m=/^https:\/\/1drv\.ms\/[a-z]\/c\/([0-9a-f]{8,20})\/([A-Za-z0-9_-]{20,})/i.exec(u)||/^https:\/\/onedrive\.live\.com\/:[a-z]:\/g\/personal\/([0-9a-f]{8,20})\/([A-Za-z0-9_-]{20,})/i.exec(u);
  if(m)return `https://my.microsoftpersonalcontent.com/personal/${m[1]}/_layouts/15/download.aspx?share=${m[2]}`;
  return /^https:\/\/my\.microsoftpersonalcontent\.com\/personal\/[0-9a-f]{8,20}\/_layouts\/15\/download\.aspx\?share=[A-Za-z0-9_-]{20,}$/i.test(u)?u:""}
async function xlFetch(url){const dl=xlDl(url);
  if(!dl)throw new Error("Link chưa đúng dạng. Trên OneDrive: mở file → Chia sẻ → Sao chép liên kết, rồi dán lại.");
  let r;try{r=await fetch(dl,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"})}catch(e){throw new Error("Không tải được file từ OneDrive. Kiểm tra mạng rồi thử lại.")}
  if(!r.ok)throw new Error(r.status===401||r.status===403?"OneDrive không cho đọc file: link đã tắt hoặc đổi quyền. Tạo lại link chia sẻ rồi dán vào ô link."
    :r.status===404?"OneDrive báo không thấy file: file đã xoá hoặc link đã đổi.":"OneDrive báo lỗi "+r.status+". Thử lại sau.");
  const buf=await r.arrayBuffer(),b=new Uint8Array(buf.slice(0,2));
  if(buf.byteLength<100||b[0]!==0x50||b[1]!==0x4b)throw new Error("Link không trỏ tới file Excel (.xlsx).");
  const cd=r.headers.get("content-disposition")||"",m1=/filename\*=UTF-8''([^;]+)/i.exec(cd),m2=/filename="?([^";]+)"?/i.exec(cd);let name="";
  try{name=m1?decodeURIComponent(m1[1]):m2?decodeURIComponent(m2[1]):""}catch(e){name=m2?m2[1]:""}
  return {buf,name}}

/* đọc file: tìm sheet có cột SỐ TỜ KHAI + CÔNG TY; mặc định sheet "TK <năm>" mới nhất */
async function xlRead(buf){const X=await loadXL(),wb=new X.Workbook();
  try{await wb.xlsx.load(buf)}catch(e){throw new Error("Không đọc được file Excel này (file hỏng hoặc không phải .xlsx).")}
  const cands=[];
  for(const sh of wb.worksheets){for(let r=1;r<=Math.min(15,sh.rowCount);r++){const map={};
    sh.getRow(r).eachCell((c,ci)=>{const t=noAcc(cellVal(c));XCOLS.forEach(([k,keys])=>{if(keys.includes(t)&&!map[k])map[k]=ci})});
    if(map.tkNo&&map.company){cands.push({ws:sh,hr:r,cols:map});break}}}
  if(!cands.length)throw new Error("Không thấy sheet nào có cột “SỐ TỜ KHAI” và “CÔNG TY”.");
  return cands}
function xlPick(c){let bi=0,by=-1;c.forEach((x,i)=>{const m=/^\s*tk\s*(\d{4})\s*$/i.exec(x.ws.name);if(m&&+m[1]>by){by=+m[1];bi=i}});return bi}
function xlRows({ws,hr,cols}){const rows=[];
  for(let r=hr+1;r<=ws.rowCount;r++){const row=ws.getRow(r),g=k=>cols[k]?cellVal(row.getCell(cols[k])):"";
    const tkS=xlS(g("tkNo")),tk=(tkS.match(/\d{11,12}/)||[tkS.replace(/\D/g,"")])[0]||"",company=xlS(g("company"));
    if(!tk&&!company)continue; // ô có nhiều số (lô nhiều tờ khai): lấy tờ đầu
    const mv=g("mst");
    rows.push({r,tk,company,date:xlDate(g("date")),mst:typeof mv==="number"?String(mv).padStart(10,"0"):xlS(mv),note:xlS(g("note")),fwd:xlS(g("fwd")),kind:xlS(g("kind")).toUpperCase(),
      qty:xlS(g("qty")),thu:xlNum(g("thu")),chi:xlNum(g("chi")),chiThem:xlNum(g("chiThem")),hqOfficer:xlS(g("hqOfficer")),state:noAcc(g("state")),stateRaw:xlS(g("state")),
      doer:xlS(g("doer")),monthly:xlS(g("monthly")),lane:laneOf(row.getCell(cols.tkNo))})}
  return rows}
/* TÌNH TRẠNG → bước: HỦY → xong (ghi lý do huỷ), Chưa TQ / BQ → Đã truyền tờ khai, TQ → bước chủ sổ chọn */
// GPH = giải phóng hàng, BQ = mang về bảo quản: chưa thông quan (file thật của chủ sổ 18/12 có cả hai)
const xlStage=(x,tq)=>/^huy/.test(x.state)?"huy":/^chua|^bq|^gph|^giai phong|^mang/.test(x.state)?"Đã truyền tờ khai":/^tq/.test(x.state)?tq:"";

/* các ô khác nhau giữa dòng Excel và lô Việc riêng; Excel là nơi chủ sổ ghi trước nên Excel thắng, trừ vài ô app biết chắc hơn */
function xlChanges(j,x,tq){const C=[],add=(lb,a,b,fn)=>C.push({lb,a,b,fn}),cur=k=>xlS(j[k]);
  const over=(k,lb,v)=>{if(v&&v!==cur(k))add(lb,cur(k),v,()=>{j[k]=v})};
  const fill=(k,lb,v,show)=>{if(v&&!cur(k))add(lb,"",show||v,()=>{j[k]=v})};
  fill("company","Công ty",x.company);fill("mst","MST",x.mst);fill("tkDate","Ngày TK",x.date,dmy(x.date));
  {const a=tkDig(j.tkNo),e=tkDig(x.tk);if(e.length===12&&a.slice(0,11)===e.slice(0,11)&&+e[11]>+(a[11]||0))add("Số tờ khai",a,e,()=>{j.tkNo=e})} // chỉ lên lần sửa cao hơn
  over("fwd","FWD",x.fwd);
  if(x.kind&&x.kind!==cur("kind"))add("Loại hàng",cur("kind"),x.kind,()=>{j.kind=x.kind;if(KIND2MODE[x.kind])j.mode=KIND2MODE[x.kind]});
  over("qty","Số lượng",x.qty);over("hqOfficer","HQ",x.hqOfficer);over("doer","Thực hiện",x.doer);over("monthly","Chung tháng",x.monthly);
  if(x.thu>0&&x.thu!==num(j.debitAmount)&&(!j.debitCurrency||j.debitCurrency==="VND"))add("Thu",num(j.debitAmount)?fmt(j.debitAmount,"VND"):"",fmt(x.thu,"VND"),()=>{j.debitAmount=x.thu;j.debitCurrency="VND"});
  {const c=x.chi+x.chiThem;if(c>0&&(c!==num(j.cost)||x.chiThem!==num(j.costX)))add("Chi",num(j.cost)?fmt(j.cost,"VND"):"",fmt(c,"VND")+(x.chiThem?` (gồm chi thêm ${fmt(x.chiThem,"VND")})`:""),()=>{j.cost=c;if(x.chiThem)j.costX=x.chiThem;else delete j.costX})}
  if(x.lane&&x.lane!==j.lane&&!tkX(j).length)add("Luồng",j.lane||"",x.lane,()=>{j.lane=x.lane});
  if(x.note&&x.note!==cur("summary")&&(j.source==="Excel"||!cur("summary")))add("Ghi chú",cur("summary"),x.note,()=>{j.summary=x.note}); // ghi chú gõ trong app thì giữ
  let stg=xlStage(x,tq);
  if(stg==="huy"){if(!isOpen(j.status))stg=""}else if(stg&&(!isOpen(j.status)||stIdx(stg)<=stIdx(j.status)))stg=""; // bước chỉ đi tới
  if(stg)add("Bước",SHORT[j.status]||j.status,stg==="huy"?"Huỷ tờ khai":SHORT[stg]||stg,null);
  return {ch:C,stg}}

/* phân loại từng dòng */
function xlPlan(rows,tq){const old=ymd(new Date(Date.now()-XL_OLD*864e5));
  const mine=new Map(),mineX=new Map(),team=new Map();
  S.all.forEach(j=>{tkAllNos(j).forEach((n,i)=>{const b=xlBase(n);if(!b)return;
    if(!isMine(j)){if(!team.has(b))team.set(b,j)}else if(i===0){if(!mine.has(b))mine.set(b,j)}else if(!mineX.has(b))mineX.set(b,j)})});
  const P={upd:[],nw:[],old:[],team:[],same:[],skip:[],dup:[],old0:old},used=new Set(),dupS=new Set();
  rows.forEach(x=>{const b=xlBase(x.tk);x.ch=null;x.job=null;
    if(!b){x.why="Thiếu số tờ khai";P.skip.push(x);return}
    const jm=mine.get(b)||mineX.get(b);
    if(xlFdi(x)||team.has(b)){x.job=team.get(b)||null;P.team.push(x);if(jm&&!dupS.has(jm.id)){dupS.add(jm.id);P.dup.push(jm)}return} // để nguyên bên Sổ chung
    if(jm&&mine.get(b)!==jm){x.job=jm;x.why="Tờ khai thêm của "+jm.code;P.same.push(x);return} // lô nhiều tờ khai: dòng của tờ phụ không sửa lô
    if(jm){if(used.has(jm.id)){x.job=jm;x.why="Dòng trùng số tờ khai";P.skip.push(x);return}
      used.add(jm.id);x.job=jm;const r=xlChanges(jm,x,tq);x.ch=r.ch;x.stg=r.stg;(r.ch.length?P.upd:P.same).push(x);return}
    (x.date&&x.date<old?P.old:P.nw).push(x)});
  return P}

async function xlCreate(x,tq){const st=xlStage(x,tq),huy=st==="huy",stage=huy?DONE:st||"Đã truyền tờ khai";
  const d=x.date||TODAY(),at=new Date(d+"T08:00:00").getTime(),cost=x.chi+x.chiThem;
  const f={title:`${dmShow(d)} - ${x.kind?x.kind+" · ":""}${x.company}`.slice(0,90),summary:x.note,failReason:huy?"Huỷ tờ khai":"",company:x.company,mst:x.mst,fwd:x.fwd,kind:x.kind,mode:KIND2MODE[x.kind]||"",
    qty:x.qty,hqOfficer:x.hqOfficer,doer:x.doer,monthly:x.monthly,tkDate:x.date,tkNo:x.tk,debitAmount:x.thu,debitCurrency:"VND",cost,service:"HQ",type:x.tk.startsWith("3")?"Khai HQ xuất":"Khai HQ nhập",
    status:stage,code:codeFor(d),createdAt:at,stageAt:/^chua/.test(x.state)?at:Date.now(),source:"Excel",tasks:[]};
  if(x.chiThem)f.costX=x.chiThem;if(x.lane)f.lane=x.lane;
  return createJob(f)}
async function xlApply(P,withOld,tq){
  if(!mineOn())throw new Error("Đang ở Sổ chung: chuyển sang Việc riêng rồi bấm lại."); // createJob tạo lô theo sổ đang mở: không bao giờ tạo vào Sổ chung
  let nU=0,nN=0;S.bulk=true;
  try{for(const x of P.upd){const j=x.job;x.ch.forEach(c=>c.fn&&c.fn());const note="Cập nhật từ Excel: "+x.ch.map(c=>c.lb).join(", ");
      if(x.stg==="huy"){j.failReason="Huỷ tờ khai";setStatus(j,DONE,"auto",note)}else if(x.stg)setStatus(j,x.stg,"auto",note);else{logH(j,{kind:"note",note});queueSave(j)}nU++}
    for(const x of P.nw.concat(withOld?P.old:[])){await xlCreate(x,tq);nN++}}
  finally{S.bulk=false}
  await Promise.all(S.bulkP||[]);S.bulkP=[];const err=S.bulkErr||0;S.bulkErr=0;
  return {nU,nN,err}}

/* ---------- hộp xem trước ---------- */
function xlBox(title){const d=document.createElement("div");d.className="modal ask xl-box";
  d.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${svi("xls")}<span class="xl-h">${esc(title)}</span></h2><div class="xl-b"></div><div class="mrow xl-acts"></div></div>`;
  document.body.appendChild(d);const body=d.querySelector(".xl-b"),acts=d.querySelector(".xl-acts");
  const esck=e=>{if(e.key==="Escape"){e.stopPropagation();close()}};const close=()=>{d.remove();document.removeEventListener("keydown",esck,true)};document.addEventListener("keydown",esck,true);
  d.addEventListener("click",e=>{if(e.target===d)close()});
  const setActs=L=>{acts.innerHTML='<span style="flex:1"></span>';L.concat([{label:"Đóng",fn:close}]).forEach(a=>{const b=document.createElement("button");b.type="button";b.innerHTML=a.html||esc(a.label);if(a.primary)b.className="primary";if(a.ghost)b.className="ghost";b.disabled=!!a.off;b.onclick=()=>a.fn(b);acts.appendChild(b)})};
  const o={d,body,setActs,close,title:t=>{d.querySelector(".xl-h").textContent=t},
    busy:t=>{body.innerHTML=`<p class="note xl-busy">${svi("load","spin")}<span>${esc(t)}</span></p>`;setActs([])},
    err:(t,relink)=>{body.innerHTML=`<p class="note err">${esc(t)}</p>`;setActs(relink?[{label:"Đổi link",ghost:true,fn:()=>xlLinkForm(body,()=>xlRun(o),o)}]:[])}};
  return o}
function xlOpen(src){
  if(!xlOn()||!mineOn()){toast("Nối Excel chỉ dùng trong Việc riêng.");return}
  const B=xlBox(src&&src.file?"Nhập từ file Excel":"Lấy từ Excel OneDrive");
  if(!src&&!(S.xlCfg&&S.xlCfg.url)){xlLinkForm(B.body,()=>xlRun(B),B);return}
  xlRun(B,src)}
async function xlRun(B,src){
  B.busy(src?"Đang đọc file…":"Đang tải bản mới nhất từ OneDrive…");
  try{for(let i=0;i<40&&db&&!S.jobsServer;i++)await new Promise(r=>setTimeout(r,250)); // đợi sổ tải xong từ máy chủ, tránh báo nhầm "lô mới"
    const f=src?{buf:await src.file.arrayBuffer(),name:src.file.name}:await xlFetch(S.xlCfg.url);
    B.busy("Đang đọc file…");const cands=await xlRead(f.buf);
    if(f.name)B.title((src?"Nhập từ file ":"Lấy từ Excel · ")+f.name);
    xlDraw(B,{cands,name:f.name,src:!!src,ci:xlPick(cands),at:Date.now(),withOld:false})}
  catch(e){B.err(e.message||String(e),!src)}}
function xlDraw(B,V){const c=V.cands[V.ci],rows=V.rows&&V.rowsCi===V.ci?V.rows:(V.rows=xlRows(c)),tq=xlTq();V.rowsCi=V.ci;
  const P=xlPlan(rows,tq);V.P=P;
  if(!V.src&&V.ci===xlPick(V.cands)){S.xlRes={at:V.at,name:V.name||(S.xlCfg&&S.xlCfg.name)||"",sheet:c.ws.name,n:P.upd.length+P.nw.length};xlBadge()}
  const dot=l=>l&&LANE_RGB[l]?`<span class="xl-dot" style="background:#${LANE_RGB[l].slice(2)}"></span>${l}`:"";
  const co=x=>esc(String(x.company||"").slice(0,46));
  const cap=(L,f,n=150)=>L.slice(0,n).map(f).join("")+(L.length>n?`<tr><td colspan="9" class="muted">… và ${L.length-n} dòng nữa</td></tr>`:"");
  const nwT=L=>`<div class="xl-tw"><table class="lf-t xl-t"><tr class="xl-th"><td>Ngày</td><td>Công ty</td><td>Số tờ khai</td><td>Luồng</td><td>Thu</td><td>Tình trạng</td></tr>${cap(L,x=>`<tr><td>${esc(x.date?dmy(x.date):"")}</td><td class="xl-co">${co(x)}<small>${esc(x.fwd)}</small></td><td class="mono">${esc(x.tk)}</td><td>${dot(x.lane)}</td><td class="mono">${x.thu?fmt(x.thu,"VND"):""}</td><td>${esc(x.stateRaw)}</td></tr>`)}</table></div>`;
  const chg=c=>`<span class="xl-c"><b>${esc(c.lb)}</b> ${c.a?`<s>${esc(c.a)}</s> → `:""}${esc(c.b)}</span>`;
  const upT=`<div class="xl-tw"><table class="lf-t xl-t"><tr class="xl-th"><td>Lô</td><td>Số tờ khai</td><td>Thay đổi</td></tr>${cap(P.upd,x=>`<tr><td class="xl-co"><b class="mono">${esc(x.job.code||"")}</b><small>${co(x)}</small></td><td class="mono">${esc(x.tk)}</td><td class="xl-chs">${x.ch.map(chg).join("")}</td></tr>`)}</table></div>`;
  const tmT=`<div class="xl-tw"><table class="lf-t xl-t">${cap(P.team,x=>`<tr><td>${esc(x.date?dmy(x.date):"")}</td><td class="xl-co">${co(x)}<small>${esc(x.fwd)}</small></td><td class="mono">${esc(x.tk)}</td><td>${x.job?`<b class="mono">${esc(x.job.code||"")}</b>`:`<span class="muted">chưa có lô ở Sổ chung</span>`}</td></tr>`)}</table></div>`;
  const nOld=V.withOld?P.old.length:0,total=P.upd.length+P.nw.length+nOld,noTeam=P.team.filter(x=>!x.job).length;
  const sel=V.cands.length>1?`<label class="fld xl-sh"><span>Sheet</span><select data-xlsh>${V.cands.map((x,i)=>`<option value="${i}"${i===V.ci?" selected":""}>${esc(x.ws.name)}</option>`).join("")}</select></label>`:"";
  B.body.innerHTML=`<div class="xl-top">${sel}<p class="note">Sheet <b>${esc(c.ws.name)}</b> · ${rows.length} dòng${V.src?"":` · đọc lúc ${esc(hm(V.at))}`}. Đối chiếu theo 11 số đầu của số tờ khai.</p></div>
    <div class="xl-sum">${[[P.upd.length,"lô thay đổi","up"],[P.nw.length,"lô mới","nw"],[P.old.length,"dòng cũ chưa có","old"],[P.team.length,"dòng FDI · Sổ chung","tm"],[P.same.length,"dòng đã khớp","ok"],[P.skip.length,"dòng bỏ qua","sk"]].filter(z=>z[0]||z[2]==="up"||z[2]==="nw").map(([n,t,k])=>`<span class="xl-k k-${k}"><b>${n}</b> ${t}</span>`).join("")}</div>
    ${P.dup.length?`<p class="note xl-warn">${svi("warn")}<span>${P.dup.length} lô Việc riêng trùng số tờ khai với dòng FDI / Sổ chung (có thể do lần nhập Excel trước): ${P.dup.slice(0,12).map(j=>`<b class="mono">${esc(j.code||"")}</b>`).join(", ")}${P.dup.length>12?"…":""}. App không tự xoá, xem rồi xoá tay nếu thừa.</span></p>`:""}
    ${P.upd.length?`<h3 class="xl-s">Lô thay đổi <span class="mono">${P.upd.length}</span></h3>${upT}`:""}
    ${P.nw.length?`<h3 class="xl-s">Lô mới <span class="mono">${P.nw.length}</span></h3>${nwT(P.nw)}`:""}
    ${P.old.length?`<details class="xl-d"><summary>Dòng cũ chưa có trong app <span class="mono">${P.old.length}</span> <small>trước ${dmy(P.old0)}</small></summary><label class="chk xl-chk"><input type="checkbox" data-xlold${V.withOld?" checked":""}> Tạo luôn ${P.old.length} lô cũ (tờ khai TQ cũ vào bước Hoàn thành nếu chọn bên dưới)</label>${nwT(P.old)}</details>`:""}
    ${P.team.length?`<details class="xl-d"><summary>Dòng FDI · để ở Sổ chung <span class="mono">${P.team.length}</span>${noTeam?` <small>${noTeam} dòng chưa có lô ở Sổ chung</small>`:""}</summary><p class="note">Không chép gì sang Việc riêng, không đổi lô Sổ chung.</p>${tmT}</details>`:""}
    ${P.skip.length?`<details class="xl-d"><summary>Dòng bỏ qua <span class="mono">${P.skip.length}</span></summary><div class="xl-tw"><table class="lf-t xl-t">${cap(P.skip,x=>`<tr><td>Dòng ${x.r}</td><td class="xl-co">${co(x)}</td><td class="mono">${esc(x.tk)}</td><td>${esc(x.why||"")}</td></tr>`)}</table></div></details>`:""}
    ${total?"":`<p class="note xl-none">${svi("okc")}<span>Việc riêng đã khớp với file Excel, không có gì cần cập nhật.</span></p>`}
    <label class="fld xl-tq"><span>Dòng TQ (đã thông quan) đưa vào bước</span><select data-xltq><option${tq!==DONE?" selected":""}>Nhập Ksmart</option><option${tq===DONE?" selected":""}>${DONE}</option></select></label>`;
  const shS=B.body.querySelector("[data-xlsh]");if(shS)shS.onchange=()=>{V.ci=+shS.value;xlDraw(B,V)};
  B.body.querySelector("[data-xltq]").onchange=e=>{try{localStorage.setItem(XL_TQ_LS,e.target.value)}catch(x){}xlDraw(B,V)};
  const oc=B.body.querySelector("[data-xlold]");if(oc)oc.onchange=()=>{V.withOld=oc.checked;xlDraw(B,V)};
  const acts=[];if(!V.src)acts.push({label:"Đọc lại",ghost:true,fn:()=>xlRun(B)});
  if(total)acts.push({label:`Cập nhật ${total} lô`,primary:true,fn:async b=>{b.disabled=true;b.textContent="Đang lưu…";
    try{const r=await xlApply(P,V.withOld,xlTq());S.sel=null;renderAll(true);
      toast(`Đã cập nhật Việc riêng từ Excel: ${r.nU} lô thay đổi, ${r.nN} lô mới.${r.err?` ${r.err} lô chưa lưu được, bấm cập nhật lại.`:""}`);
      if(!V.src&&S.xlRes)S.xlRes.n=0;xlBadge();B.close()}
    catch(e){b.disabled=false;b.textContent=`Cập nhật ${total} lô`;toast(e.message||String(e))}}});
  B.setActs(acts)}

/* ---------- ô dán link (Cài đặt, và trong hộp khi chưa nối: B = hộp, nút nằm ở hàng nút của hộp) ---------- */
function xlLinkForm(el,onDone,B){const c=S.xlCfg||{},has=!!c.url;
  el.innerHTML=`${has?`<p class="xl-cur">${svi("okc")}<span>Đã nối file <b>${esc(c.name||"Excel")}</b>${S.xlRes&&!S.xlRes.err?` · đọc lúc ${esc(hm(S.xlRes.at))}`:""}${S.xlRes&&S.xlRes.err?` · <span class="err">${esc(S.xlRes.err)}</span>`:""}</span></p>`:""}
    <p class="note">Cứ ghi tờ khai vào file Excel trên OneDrive như cũ: app tự đọc file (không sửa file) và đưa vào <b>Việc riêng</b>. Dòng FWD là FDI để nguyên bên Sổ chung. Chỉ chủ sổ thấy link này.</p>
    <label class="fld"><span>Link chia sẻ của file (OneDrive → Chia sẻ → Sao chép liên kết; nên chọn Chỉ xem)</span><input type="url" data-xlu autocomplete="off" spellcheck="false" placeholder="https://1drv.ms/x/c/…" value="${esc(has?c.url:"")}"></label>
    <p class="note err" data-xlm hidden></p>
    ${B?"":`<div class="mrow"><span style="flex:1"></span>${has?`<button type="button" class="ghost" data-xlrm>Bỏ nối</button>`:""}<button type="button" class="primary" data-xlsv>${has?"Lưu link":"Nối file"}</button></div>`}`;
  const inp=el.querySelector("[data-xlu]"),msg=el.querySelector("[data-xlm]"),say=t=>{msg.textContent=t;msg.hidden=!t};
  const save=async b=>{const u=inp.value.trim();say("");
    if(!xlDl(u)){say("Link chưa đúng dạng. Trên OneDrive: mở file → Chia sẻ → Sao chép liên kết, rồi dán vào đây.");inp.focus();return}
    b.disabled=true;b.textContent="Đang thử đọc file…";
    try{const f=await xlFetch(u),cfg={url:u,name:f.name||"",at:Date.now()};if(db)await db.doc(XL_DOC).set(cfg);
      S.xlCfg=cfg;S.xlRes=null;xlT=0;xlBadge();toast(`Đã nối file ${cfg.name||"Excel"} với Việc riêng.`);
      if(onDone)onDone();else{xlLinkForm(el);xlAutoSoon(true)}}
    catch(er){b.disabled=false;b.textContent=has?"Lưu link":"Nối file";say(er.message||String(er))}};
  if(B)B.setActs([{label:has?"Lưu link":"Nối file",primary:true,fn:save}]);else el.querySelector("[data-xlsv]").onclick=e=>save(e.currentTarget);
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();const b=B?[...B.d.querySelectorAll(".xl-acts button.primary")][0]:el.querySelector("[data-xlsv]");if(b&&!b.disabled)save(b)}});
  const rm=el.querySelector("[data-xlrm]");if(rm)rm.onclick=async()=>{if(!confirm("Bỏ nối file Excel? File trên OneDrive vẫn giữ nguyên, lô đã cập nhật vẫn giữ."))return;
    try{if(db)await db.doc(XL_DOC).delete();S.xlCfg=null;S.xlRes=null;xlBadge();xlLinkForm(el)}catch(er){say("Chưa bỏ được: "+(er.message||er.code))}};
  setTimeout(()=>{if(!has)inp.focus()},30)}
window.sojobXl=el=>{if(!xlOn()){el.remove();return}xlLinkForm(el)}; // Cài đặt → "File Excel tờ khai (Việc riêng)" (static-shim.js)

/* ---------- nút Excel trên dải Hôm nay của Quy trình (chỉ Việc riêng) + tự đọc lại ----------
   data-tdgo="xl": Liquid Glass (glass/src/app/Board.tsx, Tdb) vẽ lại các nút .tdb-t thành nút kính và bấm hộ nút gốc theo data-tdgo. */
function xlStripBtn(){if(!xlOn()||!mineOn())return "";const r=S.xlRes,has=!!(S.xlCfg&&S.xlCfg.url),n=r&&!r.err?r.n:0,bad=has&&r&&r.err;
  const t=!has?"Nối file Excel tờ khai trên OneDrive với Việc riêng":bad?"Chưa đọc được file Excel: "+r.err:r?`File ${r.name||"Excel"} · đọc lúc ${hm(r.at)} · ${n?n+" lô cần cập nhật":"đã khớp hết"}`:"Lấy tờ khai từ file Excel trên OneDrive";
  return `<button type="button" class="ghost tdb-t xl-tb${n?" has":""}${bad?" bad":""}" data-xlod data-tdgo="xl" title="${esc(t)}" aria-label="${esc(t)}">${svi("xls")}Excel${n?` <b>${n}</b>`:bad?" <b>!</b>":""}</button>`}
function xlBadge(){document.querySelectorAll("[data-xlod]").forEach(b=>{const h=xlStripBtn();if(h)b.outerHTML=h;else b.remove()})}
function xlCheck(){if(xlBusy||!xlOn()||!S.xlCfg||!S.xlCfg.url)return xlBusy;xlT=Date.now();
  return xlBusy=(async()=>{try{const f=await xlFetch(S.xlCfg.url),c=await xlRead(f.buf),i=xlPick(c),P=xlPlan(xlRows(c[i]),xlTq());
      S.xlRes={at:Date.now(),name:f.name||S.xlCfg.name||"",sheet:c[i].ws.name,n:P.upd.length+P.nw.length}}
    catch(e){S.xlRes={at:Date.now(),err:e.message||String(e)}}
    finally{xlBusy=null;xlBadge()}})()}
/* vào Việc riêng: đọc nếu lần trước đã quá 2 phút; đang mở Việc riêng: 15 phút một lần */
function xlAutoSoon(enter){if(!xlOn()||!mineOn()||!S.loaded||(db&&!S.jobsServer)||!S.xlCfg||!S.xlCfg.url)return;if(Date.now()-xlT<(enter?2*60e3:XL_GAP))return;xlCheck()}
setInterval(()=>{if(document.visibilityState==="visible")xlAutoSoon(false)},60e3);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")xlAutoSoon(true)});
document.addEventListener("click",e=>{const b=e.target.closest("[data-xlod]");if(!b)return;e.preventDefault();e.stopImmediatePropagation();xlOpen()},true);
