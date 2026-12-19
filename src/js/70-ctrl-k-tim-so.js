/* ---------- Ctrl+K: tìm số TK, B/L, MST, mã job, công ty → mở thẳng lô (chỉ sổ đang mở) ---------- */
let CK=null;
function ckFind(q){q=String(q||"").trim().toLowerCase();if(!q)return S.jobs.filter(j=>isOpen(j.status)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,8);
  const qd=q.replace(/\D/g,""),qa=q.replace(/[^a-z0-9]/g,""),hit=j=>{const t=[j.code,j.title,j.company,j.fwd,j.bl,j.cont,j.refs,j.mst,...tkAllNos(j)].map(x=>String(x||"").toLowerCase()).join(" \u0001 ");
    if(t.includes(q))return 3;if(qd.length>=3&&[...tkAllNos(j),j.mst,j.bl,j.code].some(x=>String(x||"").replace(/\D/g,"").includes(qd)))return 2;
    if(qa.length>=4&&[j.cont,j.bl].some(x=>String(x||"").toLowerCase().replace(/[^a-z0-9]/g,"").includes(qa)))return 2;
    const w=q.split(/\s+/).filter(Boolean);return w.length>1&&w.every(x=>t.includes(x))?1:0};
  return S.jobs.map(j=>[hit(j),j]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]||(isOpen(b[1].status)-isOpen(a[1].status))||((b[1].updatedAt||0)-(a[1].updatedAt||0))).slice(0,12).map(x=>x[1])}
/* tìm chung: lô (cả lưu trữ) + email chờ duyệt + tìm trong hộp thư; lô có số tờ khai mở được dòng Tổng hợp */
function ckItems(q){const L=(String(q||"").trim()?ckActs(q):ckTpls()).concat(ckFind(q).map(j=>({t:"job",j})));q=String(q||"").trim();if(!q)return L;
  const ql=q.toLowerCase(),qd=ql.replace(/\D/g,"");
  /* việc vặt của sổ đang mở (kể cả đã cất vào Pool) */
  if(typeof vvOpenAny==="function"){const qn=normName(q);(S.vv||[]).filter(j=>normName([j.code,j.title,j.company,j.fwd,j.vvTk,j.refCode,j.pin,(j.log||[]).map(x=>x.text).join(" ")].join(" ")).includes(qn))
    .sort((a,b)=>(a.done-b.done)||((b.updatedAt||0)-(a.updatedAt||0))).slice(0,5).forEach(j=>L.push({t:"vv",j}))}
  if(mailOn()){(S.mj||[]).filter(x=>{const a=x.ai||{},t=[x.s,x.from,x.fromN,a.tieuDe,a.congTy,a.fwd,a.bl,a.cont,a.tkNo,a.mst].join(" ").toLowerCase();return t.includes(ql)||(qd.length>=4&&[a.bl,a.tkNo,a.mst,a.cont].some(v=>String(v||"").replace(/\D/g,"").includes(qd)))}).slice(0,5).forEach(x=>L.push({t:"mj",x}));
    if(q.length>=3)L.push({t:"mail",q})}
  return L}
function ckGo(it){if(it.t==="tpl"){ckTpl(it);return}ckClose();if(it.t==="act"){it.run();return}
  if(it.t==="job"){if(!["list","board","team"].includes(S.view)){S.view="board";renderAll(true)}openJobAny(it.j.id);return}
  if(it.t==="vv"){vvOpenAny(it.j.id);return}
  if(it.t==="mj"){S.mjFocus=it.x.id;S.view="mail";renderMain();return}
  if(it.t==="mail"){S.mail.folder="inbox";S.mail.q=it.q;S.mail.list=null;S.view="mail";renderMain();try{mailLoad()}catch(e){}}}
function ckSum(j){ckClose();S.sumMode="";S.sumFwd="";S.sumMst="";S.sumMonth=String(jobDate(j)).slice(0,7);S.view="sum";renderMain();
  requestAnimationFrame(()=>{const b=document.querySelector(`#content [data-smopen="${CSS.escape(j.id)}"]`),tr=b&&b.closest("tr");if(tr){tr.scrollIntoView({block:"center",behavior:"smooth"});tr.classList.add("mj-flash");setTimeout(()=>tr.classList.remove("mj-flash"),2600)}})}
function ckOpen(){if(!S.jobs)return;peekHide(0);
  if(!CK){CK=document.createElement("div");CK.id="cmdk";CK.hidden=true;CK.innerHTML=`<div class="ck-b" role="dialog" aria-label="Tìm kiếm"><input type="search" placeholder="Số tờ khai, B/L, cont, MST, tên khách, mã job…" aria-label="Tìm"><ul role="listbox"></ul><div class="ck-h">↑ ↓ chọn · Enter mở · Esc đóng · lệnh: <b>1234 tiếp</b> <b>gấp 1234</b> <b>giao 1234 Lan</b> <b>vv …</b> <b>lô mới …</b></div></div>`;document.body.appendChild(CK);
    const inp=CK.querySelector("input"),ul=CK.querySelector("ul");
    const draw=()=>{const L=ckItems(inp.value);CK._L=L;CK._i=Math.min(CK._i||0,Math.max(0,L.length-1));let last="";
      ul.innerHTML=L.length?L.map((it,i)=>{const on=i===CK._i?"on":"",g=it.t==="act"?"Thao tác":it.t==="tpl"?"Lệnh nhanh":it.t==="job"?(inp.value.trim()?"Lô hàng":"Lô mới cập nhật"):it.t==="vv"?"Việc vặt":"Email",hd=g!==last?`<li class="ck-g" role="presentation">${g}</li>`:"";last=g;
        if(it.t==="act"||it.t==="tpl")return hd+`<li role="option" data-ck="${i}" class="${on} ck-act" aria-selected="${!!on}"><span class="ck-k">${svi(it.ic||"right")}</span><b>${esc(it.l)}</b><small>${esc(it.d||"")}</small></li>`;
        if(it.t==="job"){const j=it.j,sum=mineOn()&&String(j.tkNo||"").trim();return hd+`<li role="option" data-ck="${i}" class="${on}" aria-selected="${!!on}"><span class="mono">${esc(j.code||"")}</span><b>${esc(j.title||"(chưa có tiêu đề)")}</b><small>${esc(j.status)}${isArch(j)?" · lưu trữ":""}${j.tkNo?" · TK "+esc(j.tkNo)+(tkX(j).length?" +"+tkX(j).length:""):""}${j.bl?" · B/L "+esc(j.bl):""}${j.cont?" · "+esc(String(j.cont).slice(0,40)):""}${j.company?" · "+esc(j.company):""}</small>${sum?`<span class="ck-a"><button type="button" class="ghost" data-cksum="${esc(j.id)}">${svi("file")}Dòng Tổng hợp</button></span>`:""}</li>`}
        if(it.t==="vv"){const j=it.j;return hd+`<li role="option" data-ck="${i}" class="${on}" aria-selected="${!!on}"><span class="mono">${esc(j.code||"")}</span><b>${esc(j.title||"")}</b><small>${j.done?"Đã xong · trong Pool":j.vvWait?"Chờ "+esc(String(j.vvWait).toLowerCase()):"Đang làm"}${j.company||j.fwd?" · "+esc(j.company||j.fwd):""}${j.vvTk?" · TK "+esc(j.vvTk):""}</small></li>`}
        if(it.t==="mj"){const x=it.x,a=x.ai||{};return hd+`<li role="option" data-ck="${i}" class="${on}" aria-selected="${!!on}"><span class="ck-k">chờ duyệt</span><b>${esc(a.tieuDe||x.s||"(không tiêu đề)")}</b><small>${esc(x.fromN||x.from||"")}${a.bl?" · B/L "+esc(a.bl):""}${a.tkNo?" · TK "+esc(a.tkNo):""}</small></li>`}
        return hd+`<li role="option" data-ck="${i}" class="${on}" aria-selected="${!!on}"><b>${svi("mail")}Tìm “${esc(it.q)}” trong hộp thư</b><small>Mở tab Email với kết quả tìm</small></li>`}).join(""):`<div class="ck-e">Không thấy gì khớp “${esc(inp.value)}”.</div>`};
    CK._draw=draw;inp.addEventListener("input",()=>{CK._i=0;draw()});
    inp.addEventListener("keydown",e=>{const L=CK._L||[];if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();CK._i=(CK._i+(e.key==="ArrowDown"?1:-1)+L.length)%Math.max(1,L.length);draw();ul.querySelector("li.on")?.scrollIntoView({block:"nearest"})}
      else if(e.key==="Enter"){e.preventDefault();const it=L[CK._i];if(it)ckGo(it)}else if(e.key==="Escape"){e.preventDefault();ckClose()}});
    ul.addEventListener("click",e=>{const sb=e.target.closest("[data-cksum]");if(sb){const j=S.all.find(x=>x.id===sb.dataset.cksum);if(j)ckSum(j);return}const li=e.target.closest("[data-ck]");if(li){const it=(CK._L||[])[+li.dataset.ck];if(it)ckGo(it)}});
    CK.addEventListener("mousedown",e=>{if(e.target===CK)ckClose()})}
  CK._i=0;CK.querySelector("input").value="";CK._draw();CK.hidden=false;CK.querySelector("input").focus()}
function ckClose(){if(CK){CK.hidden=true;CK._L=[];CK.querySelector("ul").innerHTML=""}}
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.key==="k"||e.key==="K")){if(document.getElementById("sj-login")&&getComputedStyle(document.getElementById("sj-login")).display!=="none")return;e.preventDefault();CK&&!CK.hidden?ckClose():ckOpen()}});
/* kéo thả tệp tờ khai vào thẻ Tờ khai của phiếu */
document.addEventListener("dragover",e=>{const z=e.target.closest&&e.target.closest("#detail .tk-card");if(z&&e.dataTransfer&&[...e.dataTransfer.types].includes("Files")){e.preventDefault();z.classList.add("drop-on")}});
document.addEventListener("dragleave",e=>{const z=e.target.closest&&e.target.closest("#detail .tk-card");if(z&&!z.contains(e.relatedTarget))z.classList.remove("drop-on")});
document.addEventListener("drop",e=>{const z=e.target.closest&&e.target.closest("#detail .tk-card");if(!z||!e.dataTransfer||!e.dataTransfer.files.length)return;e.preventDefault();e.stopPropagation();z.classList.remove("drop-on");
  const f=[...e.dataTransfer.files].find(x=>TK_XL.test(x.name||""))||e.dataTransfer.files[0];const j=cur();if(j)tkFromFile(j,f)},true);
/* nội dung gửi Hải quan: ngày tờ khai, tên công ty, MST, số tờ khai, cán bộ Hải quan */
function hqText(j){const mst=String(j.mst||"").trim(),m=mst.replace(/[^\d-]/g,"");
  const ten=(j.custName&&j.custMst&&j.custMst===m)?j.custName:(j.company||"");
  const d=String(j.tkDate||""),nd=/^\d{4}-\d{2}-\d{2}$/.test(d)?d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4):d;
  const L=[["Ngày tờ khai",nd],["Tên công ty",ten],["Mã số thuế",mst],["Số tờ khai",String(j.tkNo||"").trim()],["Cán bộ Hải quan",String(j.hqOfficer||"").trim()]];
  return {text:L.map(([k,v])=>k+": "+v).join(String.fromCharCode(10)),thieu:L.filter(([,v])=>!v).map(([k])=>k.toLowerCase())}}
function tkCard(j,body){const c=j.tkCheck,busy=TK_BUSY===j.id,truck=isTruck(j),xk=j.type==="Khai HQ xuất";
  const tk0=c&&c.ok?tqKind(c.status):"",kd=ktcnDue(j);
  const st=c?c.ok?`<span class="tkc-st ${tk0==="tq"?"ok":tk0?"bq":""}"${tk0==="bq"||tk0==="gp"?` title="Chưa thông quan: hàng được mang đi nhưng còn thủ tục với hải quan"`:""}>${esc(c.status||"Có mã vạch")}</span>`:`<span class="tkc-st bad" title="${esc(c.msg||"")}">${esc(c.msg||"Chưa có kết quả")}</span>`:"";
  const when=c?`Tra lúc ${new Date(c.at).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})}${c.tkNo&&c.tkNo!==j.tkNo?" · TK "+c.tkNo:""}`:"";
  const lane=`<label class="fld"><span>Luồng</span><select id="f-lane" data-f="lane" class="lanesel ln-${{Xanh:"g",Vàng:"y",Đỏ:"r"}[j.lane]||"0"}"><option value="">Chọn</option>${["Xanh","Vàng","Đỏ"].map(v=>`<option value="${v}"${j.lane===v?" selected":""}>Luồng ${v.toLowerCase()}</option>`).join("")}</select></label>`;
  const ktRow=kd?`<div class="tkc-kt ${dayDiff(kd)<=3?"bad":""}">${svi("file")}<span>Chưa thông quan: nộp <b>kết quả kiểm tra chuyên ngành</b> cho hải quan trước <b>${esc(dmy(kd))}</b> (${esc(ktcnWhy(j).replace(/^Nộp KTCN /,"").replace(/ \(.*\)$/,""))}). Trễ thì khách có thể bị cấm mang hàng về bảo quản.${ktcnNote(j)}</span>${ktcnBtns(j)}</div>`:tk0==="gp"?`<div class="tkc-kt">${svi("file")}<span>Giải phóng hàng: chưa thông quan, hải quan còn xác định thuế. Hàng được đi.</span></div>`:"";
  return `<div class="tk-card"><div class="tkc-h"><span class="tkc-l">Tờ khai</span>${st}${when?`<small class="tkc-when">${esc(when)}</small>`:""}
    <span class="tkc-tools"><button type="button" class="ghost sm" data-tkcheck="${esc(j.id)}"${busy?" disabled":""} title="Tra tờ khai trên hệ thống Hải quan, lấy trạng thái và bản kê mã vạch. Tờ khai đã sửa thì ghi số TK bản sửa mới nhất (số cuối 0, 1, 2…).">${busy?svi("load","spin")+"Đang tra…":ic("barcode")+"Lấy mã vạch"}</button>${c&&c.ok&&c.url?`<button type="button" class="primary sm" data-mvopen="${esc(j.id)}">${MV_OPEN===j.id?ic("close")+"Đóng bản kê":ic("barcode")+"Xem bản kê"}</button>`:""}<span class="tkc-sec">${canEdit()?`<button type="button" class="ghost sm" data-act="tkFile" title="Chọn (hoặc kéo thả vào thẻ này) tệp ToKhaiHQ7N / ToKhaiHQ7X của ECUS: tự điền số tờ khai, ngày, luồng, mã HQ, MST, B/L">${svi("file")}Nhập thông tin từ tờ khai</button>`:""}<button type="button" class="ghost sm" data-act="mstFind" title="Lấy tên, địa chỉ đầy đủ theo đăng ký thuế (dùng khi ra debit)">${svi("search")}Tra MST</button></span><button type="button" class="ghost sm tkc-more" data-tkmore aria-label="Thêm thao tác tờ khai: nhập thông tin từ tờ khai, tra MST" aria-expanded="false">⋯</button></span></div>
    ${ktRow}${treoRow(j)}${body??`<div class="lg cg">${LC("mst","MST",j.mst,"10 hoặc 13 số")}${LC("tkNo","Số tờ khai",j.tkNo,"12 số")}${LF("tkDate","Ngày tờ khai",j.tkDate,"","","date")}
      ${lane}${LF("hqCode","Mã HQ",j.hqCode,"VD: 02CI")}${LF("hqOfficer","Cán bộ HQ",j.hqOfficer,"Tên cán bộ")}
      ${xk?LC("bl","Số booking",j.bl,"VD: BKG2411087"):LC("bl","Số B/L",j.bl,"VD: HPH123456789")}${truck?LC("cont","Số xe / tải trọng",j.cont,"VD: 1 xe 8 tấn"):""}${LF("cargo","Hàng hoá",j.cargo,"VD: Máy móc, 25 kiện","w2m")}</div>${truck||svcOf(j)!=="HQ"?"":contEd(j)}`}${tkXBox(j,body!=null)}
    ${MV_OPEN===j.id&&c&&c.url?`<div class="mvframe"><iframe src="${esc(c.url)}" title="Bản kê mã vạch"></iframe></div>`:""}${mvRow(j)}${tkTimeline(j)}</div>`}
function tkCheckRow(j){const c=j.tkCheck,busy=TK_BUSY===j.id;
  const line=!c?"":c.ok?`<span class="tkst ok">${/thông quan/i.test(c.status)?svi("okc"):svi("pkg")}<b>${esc(c.status||"Đã có mã vạch")}</b>${c.lane?` · ${c.lane==="Xanh"?'<i class="ldot g"></i>':c.lane==="Vàng"?'<i class="ldot y"></i>':c.lane==="Đỏ"?'<i class="ldot r"></i>':""}Luồng ${esc(c.lane)}`:""}${c.kind?` · ${esc(c.kind)}`:""}</span>`
    :`<span class="tkst bad">${/chưa được cấp phép/i.test(c.msg||"")?svi("hour"):svi("xc")}${esc(c.msg||"Chưa có kết quả")}</span>`;
  const when=c?`<small>Kiểm tra lúc ${new Date(c.at).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})}${c.tkNo&&c.tkNo!==j.tkNo?` · TK ${esc(c.tkNo)}`:""}</small>`:`<small>Tờ khai đã sửa thì ghi số TK bản sửa mới nhất (số cuối 0, 1, 2…).</small>`;
  return `<div class="mvrow"><button type="button" class="mvbtn tkbtn" data-tkcheck="${esc(j.id)}"${busy?" disabled":""}>${busy?svi("load","spin")+"Đang kiểm tra…":ic("search")+"Kiểm tra trạng thái tờ khai"}</button>
    ${c&&c.ok&&c.url?`<button type="button" class="primary mvbtn" data-mvopen="${esc(j.id)}">${MV_OPEN===j.id?ic("close")+"Đóng MV":ic("barcode")+"Lấy MV"}</button>`:""}
    <div class="tkinfo">${line}${when}</div></div>
    ${MV_OPEN===j.id&&c&&c.url?`<div class="mvframe"><iframe src="${esc(c.url)}" title="Bản kê mã vạch"></iframe></div>`:""}`}
function tkInputs(j){const g=f=>{const el=document.getElementById("f-"+f);return String((el&&el.value)||j[f]||"").trim()};
  const mst=g("mst").replace(/[^\d-]/g,""),hq=g("hqCode").toUpperCase();let tk=g("tkNo").replace(/\D/g,""),d=g("tkDate"); // tk thêm đuôi 0 ở dưới (trước 18/12 là hằng: số 11 chữ số báo lỗi)
  const m=d.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(m)d=`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
  const miss=[!mst&&"MST khách",!hq&&"Mã Hải quan",!tk&&"Số tờ khai",!d&&"Ngày tờ khai"].filter(Boolean);
  if(miss.length)throw new Error("Chưa kiểm tra được, còn thiếu: "+miss.join(", ")+".");
  if(tk.length===11)tk+="0"; // chưa ghi lần sửa: mặc định bản gốc (số cuối 0)
  if(tk.length!==12)throw new Error("Số tờ khai phải đủ 12 số (đang có "+tk.length+" số).");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d))throw new Error("Ngày tờ khai chưa đúng dạng ngày.");
  return{mst,hq,tk,date:d}}
/* Số tờ khai: 11 số đầu cố định, số cuối là lần sửa (0 = gốc, 1, 2…). Dò lên tới tờ "không tồn tại" thì dừng, bản trước đó là bản mới nhất.
 * Sửa 18/12/2026: chỉ câu trả lời cho thấy CÓ tờ khai số đó mới được dò tiếp / đổi số (có bảng kê, "chưa được cấp phép qua khu vực giám sát",
 * "đã được HQ giám sát xác nhận"). Câu khác (Thông tin chưa đúng, ngày không khớp, trang lỗi, lỗi mạng) là không rõ: dừng, giữ số đang ghi.
 * Trước đây mọi câu khác "không tồn tại" đều bị coi là có, nên lô sai MST hay trang lỗi bị dò lên tới đuôi 9. Máy chủ (tkCo_) đọc y như vậy. */
const TK_NONE=/không tồn tại/i,TK_HAS=/chưa được cấp phép|giám sát xác nhận/i;
const tkCo=o=>!o?"":o.ok?"co":TK_NONE.test(o.msg||"")?"khong":TK_HAS.test(o.msg||"")?"co":"";
const tkDoiDuoi=(cu,moi)=>{cu=String(cu||"").replace(/\D/g,"");return cu.length===12?cu!==moi:moi.slice(11)!=="0"}; // 11 số thêm đuôi 0 cho đủ: không tính là đổi
async function tkQuery(q){const api=tkApi(),r=await fetch(api+(api.includes("?")?"&":"?")+new URLSearchParams(q),{redirect:"follow"});if(!r.ok)throw new Error("HTTP "+r.status);return r.json()}
const tkHoi=q=>tkQuery(q).catch(()=>null); // dò thêm đuôi: lỗi mạng = không rõ, dừng dò
async function tkLatest(q){
  const base=q.tk.slice(0,11);let s=+q.tk.slice(11)||0,o=await tkQuery(q);const k=tkCo(o);
  if(k==="khong"){ // số đang ghi không có: lùi về bản có thật gần nhất
    for(let i=s-1;i>=0;i--){const x=await tkHoi({...q,tk:base+i}),kx=tkCo(x);if(kx==="co")return {tk:base+i,o:x};if(kx!=="khong")break}
    return {tk:q.tk,o}}
  if(k!=="co")return {tk:q.tk,o}; // không rõ: không dò, giữ số
  while(s<9){const x=await tkHoi({...q,tk:base+(s+1)});if(tkCo(x)!=="co")break;s++;o=x}
  return {tk:base+s,o}}
async function tkCheck(id){const j=S.all.find(x=>x.id===id);if(!j)return;
  let q;try{q=tkInputs(j)}catch(e){return toast(e.message)}
  if(!tkApi())return toast("Chưa cài máy chủ kiểm tra tờ khai (Apps Script).");
  TK_BUSY=id;renderAll(true);
  try{const L=await tkLatest(q),o=L.o;
    if(L.tk!==String(j.tkNo||"")&&tkCo(o)==="co"){const old=j.tkNo,doi=tkDoiDuoi(old,L.tk);j.tkNo=L.tk;q.tk=L.tk;
      if(doi)logH(j,{kind:"note",note:`Số tờ khai cập nhật theo lần sửa mới nhất: ${old||"(trống)"} → ${L.tk}`});
      const el=document.getElementById("f-tkNo");if(el)el.value=L.tk;if(doi)toast(`Tờ khai đã sửa ${L.tk.slice(-1)} lần: đã đổi số tờ khai thành ${L.tk}.`)}
    const _ck=j.tkCheck||{},_keep={};["laneBao","tqBao","bqBao","ketBao","probeAt"].forEach(k=>{if(_ck[k])_keep[k]=_ck[k]});if(!_keep.tqBao&&_ck.auto&&_ck.ok&&/thông quan|giải phóng|mang hàng về|bảo quản/i.test(_ck.status||""))_keep.tqBao=_ck.q; // giữ dấu "máy chủ đã báo" (luồng, thông quan…): bấm kiểm tra tay không làm máy chủ bỏ lỡ hay báo trùng
    j.tkCheck=Object.assign({at:Date.now(),q:q.tk},_keep,o.ok?{ok:true,mv:!!o.mv,status:o.status,lane:o.lane,kind:o.kind,tkNo:o.tkNo,url:o.url}:{ok:false,msg:o.msg});
    if(o.ok)tkLogAdd(j,o,q.tk);
    if(o.ok)bqMark(j,o.status);
    if(o.ok&&["Xanh","Vàng","Đỏ"].includes(o.lane)&&!j.lane){j.lane=o.lane;autoRule(j,"lane:"+o.lane)}
    logH(j,{kind:"note",note:"Kiểm tra tờ khai: "+(o.ok?`${o.status||"có mã vạch"}${o.lane?", luồng "+o.lane:""}`:o.msg)});
    if(!o.ok)MV_OPEN="";queueSave(j);
  }catch(e){toast("Không kiểm tra được: "+e.message+". Thử lại sau.")}
  finally{TK_BUSY="";renderAll(true)}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-tkcheck],[data-mvopen]");if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.tkcheck)tkCheck(b.dataset.tkcheck);else{MV_OPEN=MV_OPEN===b.dataset.mvopen?"":b.dataset.mvopen;renderAll(true)}},true);
/* ---------- Debit FDI: soạn, tính tiền, xuất Excel / in theo mẫu ---------- */
const DB_VAT=["8","10","5","0","KCT"];
const DB_BQ=[["Nâng cont","Cont"],["Thu bổ sung nâng cont","Cont"],["Hạ cont","Cont"],["Phí hạ tầng công nghệ","Cont"],["Phí lưu bãi","Cont"]];
const DB_BANK=["CN. Công Ty TNHH Thương Mại & Dịch Vụ Giao Nhận Hàng Hóa F.D.I tại Đà Nẵng","Số tài khoản : 004.100.1105079","Ngân Hàng Ngoại Thương Việt Nam- Chi nhánh Đà Nẵng (VCB- Đà Nẵng)"];
const DB_LOGO="fdi-logo.jpg";
const dbOn=j=>!(spaceOn()&&isMine(j)); // Việc riêng không dùng mẫu FDI
const dbConts=j=>[...new Set((String(j.cont||"").toUpperCase().match(/[A-Z]{4}\s?\d{7}/g)||[]).map(x=>x.replace(/\s/g,"")))].join(", ");
const dbQty=j=>{const m=String(j.cont||"").match(/\d+\s*[x×]\s*(?:20|40|45)(?:\s?(?:HC|GP|DC|RF|OT|FR|HQ)\b)?/gi);return m?m.map(x=>x.replace(/\s/g,"").replace("×","x")).join(", "):""};
function dbName(j,q){
  if(q.name===FEE_HQ)return `Phí dịch vụ hải quan tk số: ${j.tkNo||""}`.trim();
  if(q.name===FEE_VC)return `Cước vận chuyển nội địa ${j.pol||"[điểm đi]"} - ${j.pod||"[điểm đến]"}${j.carrier?", nhà xe "+j.carrier:""}${j.truck?", BKS "+j.truck:""}`;
  return q.name}
/* Tra MST: tên + địa chỉ đăng ký thuế (VietQR, dữ liệu Cục Thuế). masothue.com chặn tra tự động nên không dùng. */
const mstOk=m=>/^\d{10}(-?\d{3})?$/.test(m)&&!/^9{10}/.test(m); // 9999999999998 = cá nhân / không có MST
const MST_CACHE={};
async function mstLookup(mst){mst=String(mst||"").replace(/[^\d-]/g,"");if(!mstOk(mst))throw new Error("MST chưa đúng (10 hoặc 13 số).");
  if(MST_CACHE[mst])return MST_CACHE[mst];
  const r=await fetch("https://api.vietqr.io/v2/business/"+encodeURIComponent(mst.replace(/-/g,"")));const o=await r.json();
  if(o.code!=="00"||!o.data||!o.data.name)throw new Error(o.desc||"Không tìm thấy MST này.");
  return MST_CACHE[mst]={name:String(o.data.name).trim(),addr:String(o.data.address||"").trim(),status:o.data.status||""}}
/* Người nhận debit: "cust" = chủ hàng (công ty trên tờ khai), "fwd" = đại lý FWD. d.cust luôn là người nhận đang chọn (in / Excel dùng d.cust); d.rc giữ thông tin của bên kia. */
const dbFwdOk=j=>!!(j.fwd&&slug(j.fwd)!==slug(j.company||"")&&!/^fdi$/i.test(String(j.fwd).trim()));
function dbFwdInfo(j){ // thông tin xuất debit của FWD: hồ sơ FWD → debit gần nhất gửi FWD này → tên FWD
  const p=S.partners[slug(j.fwd)]||{};
  if(p.dbName||p.dbMst)return {name:p.dbName||j.fwd,addr:p.dbAddr||"",mst:p.dbMst||"",email:p.dbEmail||p.email||""};
  const prev=S.all.filter(x=>x.id!==j.id&&x.debit&&x.debit.to==="fwd"&&x.fwd&&slug(x.fwd)===slug(j.fwd)).sort((a,b)=>(b.debit.at||0)-(a.debit.at||0))[0];
  return prev?{...prev.debit.cust}:{name:j.fwd,addr:"",mst:"",email:p.email||""}}
function dbOwnerInfo(j){
  const prev=S.all.filter(x=>x.id!==j.id&&x.debit&&x.company&&x.company===j.company&&(x.debit.to||"cust")==="cust").sort((a,b)=>(b.debit.at||0)-(a.debit.at||0))[0];
  const c=prev?{...prev.debit.cust}:{name:j.company||"",addr:"",mst:j.mst||"",email:""};if(!c.mst&&j.mst)c.mst=j.mst;
  const m=String(j.mst||"").replace(/[^\d-]/g,"");if(j.custName&&j.custMst===m){c.name=j.custName;if(j.custAddr)c.addr=j.custAddr;c.mst=m}
  return c}
function dbDefaultTo(j){
  if(!dbFwdOk(j))return "cust";
  const prev=S.all.filter(x=>x.id!==j.id&&x.debit&&x.fwd&&slug(x.fwd)===slug(j.fwd)).sort((a,b)=>(b.debit.at||0)-(a.debit.at||0))[0];
  return prev?(prev.debit.to||"cust"):"fwd"}
function dbInit(j){
  if(j.debit){const d=j.debit;if(!d.to)d.to="cust";d.rc=d.rc||{};return d}
  const to=dbDefaultTo(j),cust=to==="fwd"?dbFwdInfo(j):dbOwnerInfo(j);
  const lines=(j.quote||[]).filter(q=>q.name).map((q,i)=>({src:q.name,sec:q.ch?"B":"A",name:dbName(j,q),unit:q.unit||"lô",price:num(q.price),qty:num(q.qty)||1,vat:"8",inv:i===0?"FDI":""}));
  return {to,cust,rc:{},info:{tk:j.tkNo||"",bl:j.bl||"",veh:j.vehicle||"",qty:dbQty(j),cargo:j.cargo||"",conts:dbConts(j)},lines,at:0}}
// Debit luôn theo Báo giá: dòng nào có trong báo giá thì có trong debit (giá, SL, ĐVT lấy từ báo giá),
// giữ lại mục A/B, thuế, số HĐ đã chọn; dòng báo giá đã xoá thì bỏ; dòng chi hộ / dòng tự thêm trong debit giữ nguyên.
function dbSync(j,d){
  const qs=(j.quote||[]).filter(q=>q.name),used=new Set(),out=[];
  qs.forEach(q=>{
    let k=d.lines.findIndex((x,i)=>!used.has(i)&&x.src===q.name);
    if(k<0)k=d.lines.findIndex((x,i)=>!used.has(i)&&!x.src&&(x.name===dbName(j,q)||x.name===q.name));
    let l;
    if(k>=0){used.add(k);l=d.lines[k];l.src=q.name;
      if(!l.numEdited){l.price=num(q.price);l.qty=num(q.qty)||1;l.unit=q.unit||l.unit}
      if(!l.nameEdited)l.name=dbName(j,q);if(q.ch)l.sec="B"}
    else l={src:q.name,sec:q.ch?"B":"A",name:dbName(j,q),unit:q.unit||"lô",price:num(q.price),qty:num(q.qty)||1,vat:"8",inv:""};
    out.push(l)});
  d.lines.forEach((x,i)=>{if(!used.has(i)&&!x.src)out.push(x)});
  if(out.length&&!out.some(l=>l.inv==="FDI")){const a=out.find(l=>l.sec!=="B");if(a&&!a.inv)a.inv="FDI"}
  d.lines=out;
  const inf={tk:j.tkNo||"",bl:j.bl||"",veh:j.vehicle||"",qty:dbQty(j),cargo:j.cargo||"",conts:dbConts(j)};
  d.info=d.info||{};Object.keys(inf).forEach(k=>{if(!String(d.info[k]||"").trim()&&inf[k])d.info[k]=inf[k]});
  return d}
const dbRate=v=>v==="KCT"?0:num(v)/100;
function dbCalc(d){const r={A:[],B:[],sumA:0,vatA:0,sumB:0};
  d.lines.forEach((l,i)=>{const amt=Math.round(num(l.price)*num(l.qty));
    if(l.sec==="B"){r.B.push({...l,i,amt});r.sumB+=amt}else{const v=Math.round(amt*dbRate(l.vat));r.A.push({...l,i,amt,v});r.sumA+=amt;r.vatA+=v}});
  r.totA=r.sumA+r.vatA;r.total=r.totA+r.sumB;return r}

function debitOpen(j){
  if(!dbOn(j))return toast("Việc riêng không dùng mẫu debit FDI.");
  const d=dbSync(j,JSON.parse(JSON.stringify(dbInit(j))));
  const box=document.createElement("div");box.className="modal ask dbbox";
  const save=()=>{d.at=Date.now();j.debit=JSON.parse(JSON.stringify(d));queueSave(j)};
  const esck=e=>{if(e.key==="Escape"){e.stopPropagation();close()}};
  const close=()=>{save();box.remove();document.removeEventListener("keydown",esck,true);renderAll(true)};
  const IN=(path,label,ph="",cls="")=>{const[a,b]=path.split(".");return `<label class="fld ${cls}"><span>${label}</span><input data-db="${path}" value="${esc(d[a][b]||"")}" placeholder="${esc(ph)}"></label>`};
  const tot=()=>{const r=dbCalc(d);return `<div class="dbtot"><span>Cộng A: <b class="mono">${fmt(r.sumA,"VND")}</b> + VAT <b class="mono">${fmt(r.vatA,"VND")}</b> = <b class="mono">${fmt(r.totA,"VND")}</b></span><span>Cộng B: <b class="mono">${fmt(r.sumB,"VND")}</b></span><span class="grand">Tổng cộng (A+B): <b class="mono">${fmt(r.total,"VND")}</b> VND</span></div>`};
  const row=(l,i)=>`<tr class="sec-${l.sec}"><td><div class="abtn"><button type="button" class="${l.sec!=="B"?"on":""}" data-sec="${i}:A" title="FDI xuất hoá đơn">A</button><button type="button" class="${l.sec==="B"?"on":""}" data-sec="${i}:B" title="Chi trả hộ – hoá đơn đứng tên khách">B</button></div></td>
    <td><input data-dl="${i}:name" value="${esc(l.name)}"></td><td><input data-dl="${i}:unit" value="${esc(l.unit)}"></td>
    <td><input class="num mono" data-dl="${i}:price" value="${esc(num(l.price)?fmt(l.price,"VND"):"")}" inputmode="numeric"></td><td><input class="num mono" data-dl="${i}:qty" value="${esc(l.qty)}" inputmode="decimal"></td>
    <td class="num mono" data-amt="${i}">${fmt(Math.round(num(l.price)*num(l.qty)),"VND")}</td>
    <td>${l.sec==="B"?`<span class="muted">đã gồm</span>`:`<select data-dl="${i}:vat">${DB_VAT.map(v=>`<option value="${v}"${String(l.vat)===v?" selected":""}>${v==="KCT"?"KCT":v+"%"}</option>`).join("")}</select>`}</td>
    <td><input data-dl="${i}:inv" value="${esc(l.inv||"")}" placeholder="${l.sec==="B"?"Số HĐ":"FDI / Xuất sau"}"></td><td><button class="x" data-dlx="${i}" aria-label="Xoá dòng">✕</button></td></tr>`;
  const draw=()=>{
    box.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><h2>${svi("rcpt")}Debit ${esc(j.code)}</h2>
      <div class="dbto"><span>Xuất debit cho:</span><button type="button" data-dbto="cust" class="${d.to!=="fwd"?"on":""}">${svi("fac")}Chủ hàng<small>${esc(j.company||"(chưa có tên)")}</small></button>${dbFwdOk(j)?`<button type="button" data-dbto="fwd" class="${d.to==="fwd"?"on":""}">${svi("vc")}FWD<small>${esc(j.fwd)}</small></button>`:`<span class="muted">Job chưa có FWD riêng</span>`}</div>
      <div class="dbgrid"><div><div class="sub">${d.to==="fwd"?"FWD nhận debit":"Khách hàng (chủ hàng)"}</div>${IN("cust.name",d.to==="fwd"?"Tên FWD (xuất hoá đơn)":"Tên công ty khách hàng","","full")}${IN("cust.addr","Địa chỉ")}<div class="dbmst">${IN("cust.mst","Mã số thuế")}<button type="button" class="ghost sm" data-dbmst title="Lấy tên, địa chỉ đăng ký thuế theo MST">${svi("search")}Tra MST</button></div>${IN("cust.email","Email nhận","nhiều email cách nhau dấu ;")}</div>
      <div><div class="sub">Thông tin lô</div><div class="g2">${IN("info.tk","TKHQ")}${IN("info.qty","Số lượng","VD: 1x20")}${IN("info.bl","Bill")}${IN("info.cargo","Tên hàng")}${IN("info.veh","Loại xe")}${IN("info.conts","Số container")}</div></div></div>
      <div class="sub">Bảng phí <small>A = FDI xuất hoá đơn (tính VAT) · B = chi trả hộ, hoá đơn đứng tên khách (đã gồm VAT)</small></div>
      <div class="qwrap" tabindex="0"><table class="q dbt"><thead><tr><th style="width:62px">Mục</th><th>Nội dung</th><th style="width:60px">ĐVT</th><th class="num" style="width:110px">Đơn giá</th><th class="num" style="width:50px">SL</th><th class="num" style="width:110px">Thành tiền</th><th style="width:72px">Thuế</th><th style="width:100px">Số HĐ</th><th style="width:28px"></th></tr></thead>
      <tbody>${d.lines.map(row).join("")||`<tr><td colspan="9" class="muted">Chưa có dòng. Thêm dòng A hoặc bấm các mục chi hộ bên dưới.</td></tr>`}</tbody></table></div>
      <div class="dbadd"><button type="button" class="ghost sm" data-dbadd="A">+ Dòng A</button><span class="muted">Chi hộ (B):</span>${DB_BQ.map(([n,u])=>`<button type="button" class="ghost sm" data-dbq="${esc(n)}|${u}">+ ${esc(n)}</button>`).join("")}<button type="button" class="ghost sm" data-dbadd="B">+ Dòng B khác</button></div>
      <div id="dbTot">${tot()}</div>
      <div class="ai-acts"><button class="primary" data-dbx="xlsx">${ic("xlsx")}Tải Excel</button><button data-dbx="print">${ic("print")}In / Lưu PDF</button><button data-dbx="close">Đóng</button></div></div>`};
  draw();
  /* điền tên, địa chỉ theo MST: tự chạy khi thiếu địa chỉ; nút Tra MST thì ghi đè */
  const mstFill=async(force,btn)=>{const m=String(d.cust.mst||"").replace(/[^\d-]/g,"");if(!mstOk(m)){if(force)toast("MST chưa đúng hoặc là cá nhân không có MST: nhập tay tên, địa chỉ.");return}
    if(btn){btn.disabled=true;btn.innerHTML=svi("load","spin")+"Đang tra…"}
    try{const x=await mstLookup(m),ch=[];
      if(force||!d.cust.name||d.cust.name===((d.to==="fwd"?j.fwd:j.company)||"")){if(d.cust.name!==x.name){d.cust.name=x.name;ch.push("tên")}}
      if(force||!d.cust.addr){if(x.addr&&d.cust.addr!==x.addr){d.cust.addr=x.addr;ch.push("địa chỉ")}}
      if(ch.length){save();fwdKeep();["name","addr"].forEach(k=>{const el=box.querySelector(`[data-db="cust.${k}"]`);if(el&&document.activeElement!==el)el.value=d.cust[k]})}
      if(force)toast(ch.length?`Đã điền ${ch.join(", ")} theo MST${/ngừng|đóng|giải thể/i.test(x.status)?" · ⚠ "+x.status:""}.`:"Tên, địa chỉ đã khớp với đăng ký thuế.");
      else if(/ngừng|đóng|giải thể/i.test(x.status))toast("⚠ MST "+m+": "+x.status)}
    catch(er){if(force)toast("Chưa tra được MST: "+(er.message||er))}
    finally{if(btn){btn.disabled=false;btn.innerHTML=svi("search")+"Tra MST"}}};
  /* debit gửi FWD: lưu tên, MST, địa chỉ, email vào hồ sơ FWD để lô sau tự điền */
  const fwdKeep=()=>{if(d.to!=="fwd"||!j.fwd||mineOn())return;const p=partnerOf(j.fwd);p.dbName=d.cust.name||"";p.dbAddr=d.cust.addr||"";p.dbMst=d.cust.mst||"";p.dbEmail=d.cust.email||"";savePartner(j.fwd)};
  if(!d.cust.addr)mstFill(false);
  box.addEventListener("input",e=>{const t=e.target;
    if(t.dataset.db){const[a,b]=t.dataset.db.split(".");d[a][b]=t.value;save();if(a==="cust")fwdKeep();return}
    if(t.dataset.dl){const[i,f]=t.dataset.dl.split(":"),l=d.lines[+i];
      l[f]=f==="price"?num(String(t.value).replace(/[.,\s]/g,"")):f==="qty"?String(t.value).replace(/[^\d.,]/g,"").replace(",","."):t.value;
      if(l.src&&(f==="price"||f==="qty"||f==="unit"))l.numEdited=true;if(l.src&&f==="name")l.nameEdited=true;
      const a=box.querySelector(`[data-amt="${i}"]`);if(a)a.textContent=num(l.price)*num(l.qty)?fmt(Math.round(num(l.price)*num(l.qty)),"VND"):"";
      box.querySelector("#dbTot").innerHTML=tot();save()}});
  box.addEventListener("focusout",e=>{const t=e.target;if(t.dataset.dl&&t.dataset.dl.endsWith(":price")){const l=d.lines[+t.dataset.dl.split(":")[0]];t.value=num(l.price)?fmt(l.price,"VND"):""}});
  box.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b){if(e.target===box)close();return}
    if(b.hasAttribute("data-dbmst")){mstFill(true,b);return}
    if(b.dataset.dbto){const to=b.dataset.dbto;if(to===d.to)return;d.rc=d.rc||{};d.rc[d.to]={...d.cust};
      d.cust=d.rc[to]?{...d.rc[to]}:to==="fwd"?dbFwdInfo(j):dbOwnerInfo(j);d.to=to;save();draw();if(!d.cust.addr)mstFill(false);return}
    if(b.dataset.sec){const[i,s]=b.dataset.sec.split(":");const l=d.lines[+i];l.sec=s;if(s==="B"&&l.inv==="FDI")l.inv="";save();draw();return}
    if(b.dataset.dlx){d.lines.splice(+b.dataset.dlx,1);save();draw();return}
    if(b.dataset.dbadd){d.lines.push({sec:b.dataset.dbadd,name:"",unit:b.dataset.dbadd==="B"?"Cont":"lô",price:0,qty:1,vat:"8",inv:""});save();draw();box.querySelector(`[data-dl="${d.lines.length-1}:name"]`)?.focus();return}
    if(b.dataset.dbq){const[n,u]=b.dataset.dbq.split("|");const q=num((d.info.qty.match(/^(\d+)/)||[])[1])||1;d.lines.push({sec:"B",name:n,unit:u,price:0,qty:q,vat:"8",inv:""});save();draw();box.querySelector(`[data-dl="${d.lines.length-1}:price"]`)?.focus();return}
    const x=b.dataset.dbx;if(!x)return;
    if(x==="close")return close();
    if(!d.lines.length)return toast("Chưa có dòng phí nào.");
    save();
    try{if(x==="xlsx"){b.disabled=true;await debitXlsx(j,d)}else debitPrint(j,d);debitSent(j,dbCalc(d).total)}
    catch(err){toast("Không xuất được: "+(err.message||err))}finally{b.disabled=false}});
  document.addEventListener("keydown",esck,true);
  document.body.appendChild(box);
}
function debitSent(j,total){
  j.debitAmount=total;j.debitCurrency="VND";const first=!j.debitDate;if(first)j.debitDate=TODAY();
  logH(j,{kind:"note",note:`Xuất debit ${fmt(total,"VND")} đ`});
  if(isOpen(j.status)&&stIdx(j.status)<stIdx("Nhập Ksmart")){setStatus(j,"Nhập Ksmart","auto","Xuất debit");syncStages(j)}
  queueSave(j)}
function debitPaid(j){
  if(!boss())return;j.paidDate=TODAY();logH(j,{kind:"note",note:"Đã thu tiền debit"});
  if(isOpen(j.status)){if(needDeposit(j)&&!["Đã hoàn","Không có cược"].includes(j.deposit))toast("Đã ghi đã thu tiền. Lô có vận chuyển chưa hoàn cược nên chưa chuyển Hoàn thành.");else setStatus(j,DONE,"auto","Đã thu tiền debit")}
  queueSave(j);renderAll(true)}

async function debitXlsx(j,d){
  const ExcelJS=await loadXL(),wb=new ExcelJS.Workbook(),ws=wb.addWorksheet("01",{pageSetup:{paperSize:9,orientation:"portrait",fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.47,right:.25,top:.4,bottom:.4,header:.2,footer:.2}}});
  const W=[9.6,13.7,19.3,8.7,11.7,8.4,12,11.3,12.3];ws.columns=W.map(w=>({width:w}));
  const F={name:"Times New Roman",size:11},NF='_(* #,##0_);_(* \\(#,##0\\);_(* "-"??_);_(@_)';
  const th={style:"thin"},hr={style:"hair"},md={style:"medium"};
  const put=(addr,v,o={})=>{const c=ws.getCell(addr);c.value=v;c.font={...F,...(o.font||{})};c.alignment={vertical:"middle",wrapText:!!o.wrap,horizontal:o.h||"left"};if(o.nf)c.numFmt=o.nf;if(o.border)c.border=o.border;return c};
  const box=(r,c1,c2,top=hr,bot=hr)=>{for(let c=c1;c<=c2;c++){const cl=ws.getRow(r).getCell(c);cl.border={top,bottom:bot,left:c===1?md:th,right:c===9?md:th}}};
  for(let i=1;i<=3;i++){ws.getCell("A"+i).font=F;ws.getRow(i).height=18}
  try{const buf=await (await fetch(DB_LOGO)).arrayBuffer();const id=wb.addImage({buffer:buf,extension:"jpeg"});ws.addImage(id,{tl:{col:0.05,row:0.1},ext:{width:740,height:69},editAs:"oneCell"})}catch(e){}
  ws.getCell("A4").font=F;ws.getRow(4).height=10;
  ws.mergeCells("A5:G5");put("A5","DEBIT NOTE",{font:{bold:true,size:20},h:"center"});ws.getRow(5).height=30;
  ws.mergeCells("H5:I5");put("H5",j.code,{font:{bold:true,size:14},h:"center"});
  ws.mergeCells("B7:I7");put("B7",d.cust.name||"",{font:{bold:true,size:12}});
  ws.mergeCells("B8:I8");put("B8","Địa chỉ: "+(d.cust.addr||""),{font:{size:12},wrap:true});ws.getRow(8).height=30;
  ws.mergeCells("B9:I9");put("B9","Mã số thuế: "+(d.cust.mst||""));
  if(d.cust.email){ws.mergeCells("B10:I10");put("B10","Email: "+d.cust.email,{wrap:true})}
  if(d.to==="fwd"&&j.company){ws.mergeCells("B11:I11");put("B11","Lô hàng của chủ hàng: "+j.company+(j.mst?" - MST "+j.mst:""),{font:{italic:true},wrap:true})}
  const info=[["TKHQ : ",d.info.tk,"Số lượng : ",d.info.qty],["Bill : ",d.info.bl,"Tên hàng : ",d.info.cargo],["Loại xe: ",d.info.veh,"Số container :",d.info.conts]];
  info.forEach((x,k)=>{const r=12+k;put("A"+r,x[0]);ws.mergeCells(`B${r}:C${r}`);put("B"+r,x[1]||"",{font:{bold:true}});ws.mergeCells(`D${r}:E${r}`);put("D"+r,x[2]);ws.mergeCells(`F${r}:I${r}`);put("F"+r,x[3]||"",{font:{bold:true},wrap:true});ws.getRow(r).height=20;
    for(let c=1;c<=9;c++){const cl=ws.getRow(r).getCell(c);cl.border={left:c===1?md:c===4?th:undefined,right:c===9?md:undefined,top:k===0?md:undefined,bottom:k===2?md:undefined}}});
  ws.getRow(14).height=Math.max(20,Math.ceil(String(d.info.conts||"").length/42)*16);ws.getRow(13).height=Math.max(20,Math.ceil(String(d.info.cargo||"").length/42)*16);
  let r=16;const HD=["STT","Nội dung","","Đơn vị tính","Đơn giá","Số lượng","Thành tiền","Thuế GTGT","Số hóa đơn"];
  ws.mergeCells(`B${r}:C${r}`);HD.forEach((h,i)=>{if(h)put(ws.getRow(r).getCell(i+1).address,h,{font:{bold:true},h:"center",wrap:true})});box(r,1,9,md,th);ws.getRow(r).height=34;
  const R=dbCalc(d),sec=(lab,title)=>{r++;ws.getRow(r).height=22;put("A"+r,lab,{font:{bold:true},h:"center"});ws.mergeCells(`B${r}:I${r}`);put("B"+r,title,{font:{bold:true}});box(r,1,9,th,hr)};
  const line=(l,n,isA)=>{r++;ws.mergeCells(`B${r}:C${r}`);put("A"+r,n,{h:"center"});put("B"+r,l.name,{wrap:true});put("D"+r,l.unit,{h:"center"});
    put("E"+r,num(l.price),{nf:NF,h:"right"});put("F"+r,num(l.qty),{h:"center"});put("G"+r,{formula:`E${r}*F${r}`,result:l.amt},{nf:NF,h:"right"});
    if(isA)put("H"+r,{formula:`ROUND(G${r}*${dbRate(l.vat)},0)`,result:l.v},{nf:NF,h:"right"});put("I"+r,l.inv||"",{h:"center"});box(r,1,9);
    ws.getRow(r).height=Math.max(22,Math.ceil(String(l.name).length/30)*16)};
  sec("A","Xuất hóa đơn trực tiếp");const a0=r+1;R.A.forEach((l,k)=>line(l,k+1,true));const a1=Math.max(r,a0);
  r++;ws.getRow(r).height=22;ws.mergeCells(`B${r}:F${r}`);put("B"+r,"Cộng A",{font:{bold:true},h:"center"});put("G"+r,{formula:`SUM(G${a0}:G${a1})`,result:R.sumA},{nf:NF,h:"right"});put("H"+r,{formula:`SUM(H${a0}:H${a1})`,result:R.vatA},{nf:NF,h:"right"});box(r,1,9,th,hr);
  const ra=r;r++;ws.mergeCells(`B${r}:F${r}`);ws.mergeCells(`G${r}:H${r}`);put("G"+r,{formula:`G${ra}+H${ra}`,result:R.totA},{nf:NF,h:"center",font:{bold:true}});box(r,1,9,hr,th);const rta=r;
  sec("B",d.to==="fwd"?"Chi trả hộ (hóa đơn đứng tên chủ hàng)":"Chi trả hộ");const b0=r+1;R.B.forEach((l,k)=>line(l,k+1,false));const b1=Math.max(r,b0);
  r++;ws.getRow(r).height=22;ws.mergeCells(`B${r}:F${r}`);put("B"+r,"Cộng B",{font:{bold:true},h:"center"});ws.mergeCells(`G${r}:H${r}`);put("G"+r,{formula:`SUM(G${b0}:G${b1})`,result:R.sumB},{nf:NF,h:"center",font:{bold:true}});box(r,1,9,th,md);const rb=r;
  r+=2;ws.mergeCells(`D${r}:F${r}`);put("D"+r,"Tổng cộng (A+B)",{font:{bold:true,size:12},h:"center"});ws.mergeCells(`G${r}:H${r}`);put("G"+r,{formula:`G${rta}+G${rb}`,result:R.total},{nf:NF,h:"center",font:{bold:true,size:12}});put("I"+r,"VND",{font:{bold:true},h:"center"});
  r+=3;put("H"+r,"FDI DANANG",{font:{bold:true},h:"center"});r++;put("B"+r,"Thông tin chuyển khoản",{font:{bold:true,underline:true}});
  DB_BANK.forEach(t=>{r++;ws.mergeCells(`A${r}:I${r}`);put("A"+r,t,{font:{bold:true}})});
  ws.pageSetup.printArea=`A1:I${r}`;
  const blob=new Blob([await wb.xlsx.writeBuffer()],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`DEBIT ${j.code} ${(d.cust.name||"").replace(/[\\/:*?"<>|]/g,"").slice(0,40)}.xlsx`.trim();document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast("Đã tải file debit "+j.code+".")}

function debitPrint(j,d){
  const R=dbCalc(d),f=v=>fmt(v,"VND"),logo=new URL(DB_LOGO,location.href).href;
  const ln=(l,n,isA)=>`<tr><td class="c">${n}</td><td>${esc(l.name)}</td><td class="c">${esc(l.unit)}</td><td class="r">${f(l.price)}</td><td class="c">${esc(l.qty)}</td><td class="r">${f(l.amt)}</td><td class="r">${isA?f(l.v):""}</td><td class="c">${esc(l.inv||"")}</td></tr>`;
  const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>DEBIT ${esc(j.code)}</title><style>
  @page{size:A4;margin:12mm 10mm}body{font:13px "Times New Roman",serif;color:#000;margin:0}img.logo{width:100%;display:block}
  h1{text-align:center;font-size:24px;margin:10px 0 4px}.no{text-align:right;font-weight:bold;font-size:18px;margin-top:-30px}
  .cust{margin:14px 0 10px 70px;line-height:1.5}.cust b{font-size:15px}
  table{border-collapse:collapse;width:100%}.info{border:2px solid #000;margin-bottom:12px}.info td{padding:3px 6px;vertical-align:top}.info td:nth-child(3){border-left:1px solid #000}
  .t th,.t td{border:1px solid #000;padding:4px 6px}.t th{text-align:center}.t{border:2px solid #000}.c{text-align:center}.r{text-align:right;white-space:nowrap}
  .sec td{font-weight:bold}.sum td{font-weight:bold}.grand{margin-top:12px;text-align:right;font-size:16px;font-weight:bold}
  .sign{text-align:right;margin:30px 60px 0 0;font-weight:bold}.bank{margin-top:30px;line-height:1.5;font-weight:bold}.bank u{display:block;margin-bottom:4px}
</style></head><body><img class="logo" src="${logo}" alt=""><h1>DEBIT NOTE</h1><div class="no">${esc(j.code)}</div>
  <div class="cust"><b>${esc(d.cust.name||"")}</b><br>Địa chỉ: ${esc(d.cust.addr||"")}<br>Mã số thuế: ${esc(d.cust.mst||"")}${d.cust.email?`<br>Email: ${esc(d.cust.email)}`:""}${d.to==="fwd"&&j.company?`<br><i>Lô hàng của chủ hàng: ${esc(j.company)}${j.mst?" - MST "+esc(j.mst):""}</i>`:""}</div>
  <table class="info"><tr><td>TKHQ :</td><td><b>${esc(d.info.tk)}</b></td><td>Số lượng :</td><td><b>${esc(d.info.qty)}</b></td></tr><tr><td>Bill :</td><td><b>${esc(d.info.bl)}</b></td><td>Tên hàng :</td><td><b>${esc(d.info.cargo)}</b></td></tr><tr><td>Loại xe:</td><td><b>${esc(d.info.veh)}</b></td><td>Số container :</td><td><b>${esc(d.info.conts)}</b></td></tr></table>
  <table class="t"><tr><th>STT</th><th>Nội dung</th><th>Đơn vị tính</th><th>Đơn giá</th><th>Số lượng</th><th>Thành tiền</th><th>Thuế GTGT</th><th>Số hóa đơn</th></tr>
  <tr class="sec"><td class="c">A</td><td colspan="7">Xuất hóa đơn trực tiếp</td></tr>${R.A.map((l,k)=>ln(l,k+1,true)).join("")}
  <tr class="sum"><td></td><td colspan="4" class="c">Cộng A</td><td class="r">${f(R.sumA)}</td><td class="r">${f(R.vatA)}</td><td></td></tr><tr class="sum"><td></td><td colspan="4"></td><td colspan="2" class="c">${f(R.totA)}</td><td></td></tr>
  <tr class="sec"><td class="c">B</td><td colspan="7">Chi trả hộ${d.to==="fwd"?" (hóa đơn đứng tên chủ hàng)":""}</td></tr>${R.B.map((l,k)=>ln(l,k+1,false)).join("")}
  <tr class="sum"><td></td><td colspan="4" class="c">Cộng B</td><td colspan="2" class="c">${f(R.sumB)}</td><td></td></tr></table>
  <div class="grand">Tổng cộng (A+B): ${f(R.total)} VND</div><div class="sign">FDI DANANG</div>
  <div class="bank"><u>Thông tin chuyển khoản</u>${DB_BANK.map(esc).join("<br>")}</div>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
  const w=window.open("","_blank");if(!w)throw new Error("Trình duyệt chặn cửa sổ in. Cho phép cửa sổ bật lên rồi thử lại.");
  w.document.open();w.document.write(html);w.document.close()}
let tt;function toast(t,o){o=o||{};const el=$("#toast");const k=o.kind||(/^⚠/.test(String(t))?"warn":"");el.className=k?"t-"+k:"";if(o.act){el.innerHTML=`<span class="tt-m">${esc(t)}</span><button type="button" class="tt-a">${esc(o.act)}</button><i class="tt-bar" aria-hidden="true"></i>`;el.querySelector(".tt-a").onclick=e=>{e.stopPropagation();iosHide(el,200);try{o.fn&&o.fn()}catch(x){}}}else el.textContent=t;clearTimeout(el._iosH);el.classList.remove("ios-out");if(!el.hidden&&iosOn()){el.hidden=true;void el.offsetWidth}el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>iosHide(el,320),o.act?8000:Math.min(12000,Math.max(3500,String(t).length*55)))}


/* ---------- Báo gõ sai số (12/2026): số tờ khai, MST. Chỉ nhắc (viền vàng + một dòng), không chặn lưu.
   Số cont đã có kiểm tra số cuối riêng (cnOk). MST: số thứ 10 là số kiểm tra, trọng số 31 29 23 19 17 13 7 5 3. ---------- */
const mstCk=m=>{const d=String(m||"").replace(/\D/g,"");if(d.length<10)return null;const w=[31,29,23,19,17,13,7,5,3];let s=0;for(let i=0;i<9;i++)s+=+d[i]*w[i];const c=10-s%11;return c>9?null:c===+d[9]};
function fldMsg(f,v,j){v=String(v||"").trim();if(!v)return "";
  if(f==="tkNo"){const d=v.replace(/\D/g,"");if(d.length!==12)return `Số tờ khai đủ 12 số (đang có ${d.length} số).`;
    const xk=j&&j.type==="Khai HQ xuất",nk=j&&j.type==="Khai HQ nhập";
    if(xk&&d[0]!=="3")return "Tờ khai xuất thường bắt đầu bằng 30…, kiểm tra lại.";if(nk&&d[0]!=="1")return "Tờ khai nhập thường bắt đầu bằng 10…, kiểm tra lại.";return ""}
  if(f==="mst"){const m=v.replace(/[\s.]/g,"");if(/^9{10}/.test(m.replace(/\D/g,"")))return "";
    if(!/^\d{10}(-?\d{3})?$/.test(m))return "MST gồm 10 số, chi nhánh thêm 3 số (VD: 0105107021-001).";
    return mstCk(m)===false?"MST sai số kiểm tra (số cuối không khớp), xem có gõ nhầm số không.":""}
  return ""}
function fldWarn(inp,typing){const f=inp&&inp.dataset.f;if(f!=="tkNo"&&f!=="mst")return;const lb=inp.closest(".fld");if(!lb)return;
  const msg=fldMsg(f,inp.value,cur());if(typing&&msg&&!lb.classList.contains("warn"))return; // đang gõ: chỉ xoá nhắc khi đã đúng, chưa nhắc vội
  lb.classList.toggle("warn",!!msg);let s=lb.querySelector(".fld-msg");
  if(!msg){if(s)s.remove();inp.removeAttribute("aria-invalid");return}
  if(!s){s=document.createElement("small");s.className="fld-msg";s.setAttribute("role","status");lb.appendChild(s)}s.textContent=msg;inp.setAttribute("aria-invalid","true")}
const fldWarnAll=()=>document.querySelectorAll('#detail input[data-f="tkNo"],#detail input[data-f="mst"]').forEach(x=>fldWarn(x));
D.addEventListener("input",e=>fldWarn(e.target,true));D.addEventListener("change",e=>fldWarn(e.target));
try{new MutationObserver(()=>requestAnimationFrame(fldWarnAll)).observe($("#detail"),{childList:true})}catch(e){}
