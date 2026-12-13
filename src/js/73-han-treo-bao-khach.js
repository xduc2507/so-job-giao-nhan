/* Vòng 2 (13/12/2026)
   ★1 Mang hàng về bảo quản: "Đã báo hàng đến kho", "Kết quả qua Một cửa", "Gia hạn" hạn nộp KTCN
   ★2 Hạn còn treo sau thông quan: nợ C/O (mặc định 1 năm từ ngày tờ khai), thuế bảo lãnh (mặc định 30 ngày); nhắc cả lô đã xong
   ★3 Tin báo khách theo mốc: chép sẵn để dán Zalo / email, chủ sổ sửa mẫu trong Cài đặt */

/* ---------- ★2 Hạn còn treo ---------- */
const TREO=[
  {k:"co",on:"noCO",han:"noCOHan",done:"noCODone",d:365,l:"Nợ C/O",cal:"Nộp C/O",task:"Nộp C/O bản gốc cho hải quan",ok:"Đã nộp C/O",nhap:1,
    tip:"Tờ khai nợ C/O: nộp C/O bản gốc trong 1 năm kể từ ngày đăng ký tờ khai để được thuế ưu đãi đặc biệt"},
  {k:"thue",on:"thueBL",han:"thueBLHan",done:"thueBLDone",d:30,l:"Thuế bảo lãnh",cal:"Nộp thuế",task:"Nộp thuế trước khi hết hạn bảo lãnh",ok:"Đã nộp thuế",
    tip:"Thuế được ngân hàng bảo lãnh: nộp trước khi thư bảo lãnh hết hạn (tối đa 30 ngày), trễ thì bị tính tiền chậm nộp"}];
const isYmd=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||"");
function treoAdd(s,n){const[y,m,d]=s.split("-").map(Number);return ymd(new Date(y,m-1,d+n))}
const treoHan=(j,t)=>isYmd(j[t.han])?j[t.han]:isYmd(j.tkDate)?treoAdd(j.tkDate,t.d):"";
const treoLeft=n=>n<0?"quá "+(-n)+" ngày":n===0?"hết hôm nay":"còn "+n+" ngày";
function treoAll(j){if(!j||j.kind==="vv"||j.status===FAIL)return [];
  return TREO.filter(t=>j[t.on]&&!j[t.done]&&!(t.nhap&&j.type==="Khai HQ xuất")).map(t=>{const d=treoHan(j,t),days=dayDiff(d);if(days===null)return null;
    return {t,k:t.k,d,days,cls:days<0?"bad":days<=7?"warn":"",short:t.l+" "+treoLeft(days)}}).filter(Boolean).sort((a,b)=>a.days-b.days)}
/* hiện ở Hôm nay: nợ C/O khi còn 30 ngày trở xuống, thuế bảo lãnh khi còn 7 ngày trở xuống */
const treoNear=j=>treoAll(j).filter(x=>x.days<=(x.k==="co"?30:7));
const treoWhy=j=>treoNear(j).map(x=>`${x.short} (${dmy(x.d)})`).join(" · ");
const isHQ=j=>/^Khai HQ/.test(j.type||"")||svcOf(j)!=="VC";
function treoRow(j){if(!isHQ(j)||j.status===FAIL||!(j.tkNo||j.noCO||j.thueBL))return "";
  const ed=canEdit(),id=esc(j.id);
  const L=TREO.filter(t=>!t.nhap||j.type!=="Khai HQ xuất").map(t=>{
    if(j[t.done])return `<span class="tr-c done">${svi("okc")}<span>${esc(t.ok)} ${esc(dmy(ymd(new Date(j[t.done]))))}</span>${ed?`<button type="button" class="ghost sm" data-treo="${t.k}" data-v="undo" data-id="${id}" title="Bỏ đánh dấu đã nộp">Bỏ</button>`:""}</span>`;
    if(j[t.on]){const d=treoHan(j,t),n=dayDiff(d);
      return `<span class="tr-c on ${n!==null&&n<0?"bad":n!==null&&n<=7?"warn":""}" title="${esc(t.tip)}">${svi("alarm")}<span><b>${esc(t.l)}</b> · ${d?"hạn "+esc(dmy(d))+" · "+treoLeft(n):"chưa có ngày tờ khai"}</span>${ed?`<button type="button" class="ghost sm" data-treo="${t.k}" data-v="edit" data-id="${id}" aria-label="Sửa hạn ${esc(t.l)}" title="Sửa hạn">${svi("pen")}</button><button type="button" class="primary sm" data-treo="${t.k}" data-v="done" data-id="${id}">✓ ${esc(t.ok)}</button>`:""}</span>`}
    return ed?`<button type="button" class="ghost sm tr-add" data-treo="${t.k}" data-v="on" data-id="${id}" title="${esc(t.tip)}">+ ${esc(t.l)}</button>`:""}).filter(Boolean);
  if(!L.length)return "";
  return `<div class="tkc-treo"><span class="tr-l">Còn treo sau thông quan</span>${L.join("")}</div>`}
async function treoSet(j,k,v){if(!canEdit()){viewWarn();return}const t=TREO.find(x=>x.k===k);if(!t)return;
  if(v==="done"){const ok=await ask({title:t.ok+"?",text:`${j.code}: xác nhận ${t.ok.toLowerCase()} cho hải quan. App thôi nhắc hạn ${dmy(treoHan(j,t))}.`,ok:t.ok});if(!ok)return;
    j[t.done]=Date.now();logH(j,{kind:"note",note:t.ok});toast(t.ok+" "+j.code,{kind:"ok"})}
  else if(v==="undo"){j[t.done]=0;logH(j,{kind:"note",note:"Bỏ đánh dấu "+t.ok.toLowerCase()})}
  else{const r=await ask({title:(v==="on"?"Theo dõi ":"Sửa hạn ")+t.l.toLowerCase(),text:t.tip+(v==="on"?(isYmd(j.tkDate)?". Hạn đã tính sẵn theo ngày tờ khai, sửa nếu khác.":". Lô chưa có ngày tờ khai: điền hạn."):". Xoá trống ngày để thôi theo dõi."),
      fields:[{id:"d",label:"Hạn",type:"date",value:treoHan(j,t),required:v==="on"}],ok:"Lưu"});if(!r)return;
    if(!r.d){j[t.on]=0;j[t.han]="";logH(j,{kind:"note",note:"Thôi theo dõi "+t.l.toLowerCase()})}
    else{j[t.on]=1;j[t.han]=r.d;logH(j,{kind:"note",note:`${t.l}: hạn ${dmy(r.d)}`});toast(`${t.l}: app nhắc trước hạn ${dmy(r.d)}`,{kind:"ok"})}}
  queueSave(j);renderAll(S.sel===j.id)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-treo]");if(!b)return;e.preventDefault();const j=S.all.find(x=>x.id===b.dataset.id);if(j)treoSet(j,b.dataset.treo,b.dataset.v)});

/* ---------- ★1 Mang hàng về bảo quản ---------- */
function ktcnBtns(j){if(!canEdit())return "";const id=esc(j.id);
  return `<span class="kt-acts">${j.bqDen?"":`<button type="button" class="primary sm" data-bqx="den" data-id="${id}" title="Đã báo hải quan hàng đã về tới nơi bảo quản">✓ Đã báo hàng đến kho</button>`}<button type="button" class="ghost sm${j.ktcnNsw?" on":""}" data-bqx="nsw" data-id="${id}" aria-pressed="${!!j.ktcnNsw}" title="Kết quả kiểm tra chuyên ngành gửi qua Cổng một cửa quốc gia">${j.ktcnNsw?svi("ok"):""}Qua Một cửa</button><button type="button" class="ghost sm" data-bqx="ext" data-id="${id}" title="Được gia hạn nộp kết quả: đổi ngày hạn">Gia hạn</button><button type="button" class="ghost sm" data-ktcndone="${id}">✓ Đã nộp KTCN</button></span>`}
function ktcnNote(j){const L=[];if(!j.bqDen)L.push("Việc trước: báo hải quan hàng đã đến nơi bảo quản.");else L.push("Đã báo hàng đến kho "+dmy(ymd(new Date(j.bqDen)))+".");
  if(j.ktcnNsw)L.push("Kết quả gửi qua Một cửa: theo dõi có kết quả trước hạn.");if(isYmd(j.ktcnExt))L.push("Đã gia hạn đến "+dmy(j.ktcnExt)+".");
  return `<small class="kt-note">${esc(L.join(" "))}</small>`}
async function bqAct(j,k){if(!canEdit()){viewWarn();return}
  if(k==="den"){j.bqDen=Date.now();logH(j,{kind:"note",note:"Đã báo hải quan hàng đã đến nơi bảo quản"});toast("Đã ghi báo hàng đến kho "+j.code,{kind:"ok"})}
  else if(k==="nsw"){j.ktcnNsw=j.ktcnNsw?0:Date.now();logH(j,{kind:"note",note:j.ktcnNsw?"Kết quả KTCN gửi qua Cổng một cửa":"Bỏ ghi kết quả KTCN qua Cổng một cửa"})}
  else if(k==="ext"){const r=await ask({title:"Gia hạn nộp kết quả KTCN",text:`${j.code}: hạn hiện tại ${dmy(ktcnDue(j))}. Điền ngày hạn mới hải quan cho. Xoá trống để về hạn mặc định.`,fields:[{id:"d",label:"Hạn mới",type:"date",value:isYmd(j.ktcnExt)?j.ktcnExt:""}],ok:"Lưu"});if(!r)return;
    j.ktcnExt=isYmd(r.d)?r.d:"";logH(j,{kind:"note",note:j.ktcnExt?"Gia hạn nộp kết quả KTCN đến "+dmy(j.ktcnExt):"Bỏ gia hạn nộp KTCN"});toast("Hạn nộp KTCN: "+dmy(ktcnDue(j)),{kind:"ok"})}
  queueSave(j);renderAll(S.sel===j.id)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-bqx]");if(!b)return;e.preventDefault();const j=S.all.find(x=>x.id===b.dataset.id);if(j)bqAct(j,b.dataset.bqx)});
/* Hôm nay: một nút làm việc kế tiếp của lô đang mang về bảo quản */
const ktcnStep=j=>!j.bqDen?{k:"bqden",lb:"✓ Đã báo hàng đến kho"}:{k:"ktcn",lb:"✓ Đã nộp KTCN"};
const ktcnWhy2=j=>(j.bqDen?"":"Chưa báo hàng đến nơi bảo quản · ")+ktcnWhy(j);
/* các nút ở Hôm nay / Cần xử lý ngay (bắt trước bộ bắt chung) */
document.addEventListener("click",e=>{const ta=e.target.closest("[data-tdact]");if(!ta||!["treo","bqden"].includes(ta.dataset.tdact))return;
  e.stopImmediatePropagation();e.preventDefault();const j=S.all.find(x=>x.id===ta.dataset.id);if(!j)return;
  if(ta.dataset.tdact==="bqden")bqAct(j,"den");else{const x=treoNear(j)[0];if(x)treoSet(j,x.k,"done")}},true);

/* ---------- ★3 Tin báo khách theo mốc ---------- */
const BK_STEPS=[
  ["tk","Đã truyền tờ khai","Dạ em báo {khach}: lô {bl} đã truyền tờ khai số {tk} ngày {ngaytk}{luong}. Em theo dõi và báo khi thông quan ạ."],
  ["tq","Đã thông quan","Dạ em báo {khach}: tờ khai {tk} (lô {bl}) đã thông quan{luong}. Em sắp xếp lấy hàng và báo giờ giao ạ."],
  ["bq","Mang hàng về bảo quản","Dạ em báo {khach}: tờ khai {tk} (lô {bl}) đã được mang hàng về bảo quản, chưa thông quan. Anh/chị chuẩn bị hồ sơ kiểm tra chuyên ngành, cần nộp kết quả {hanktcn} ạ."],
  ["xe","Đang giao hàng","Dạ em báo {khach}: xe {xe} đã lấy hàng lô {bl} ({cont}), đang chạy về {giao} ạ."],
  ["giao","Đã giao xong","Dạ em báo {khach}: lô {bl} đã giao xong{giaoxong}. Em gửi bảng kê sau ạ. Cảm ơn anh/chị."]];
S.msgTpl={};
const bkTpl=k=>String((S.msgTpl&&S.msgTpl[k])||(BK_STEPS.find(x=>x[0]===k)||[])[2]||"");
function bkStep(j){const c=j.tkCheck,k=c&&c.ok?tqKind(c.status):"",si=stIdx(j.status),hq=k==="tq"||k==="gp"||si>stIdx("Kiểm hóa")||j.status===DONE;
  if(j.bqAt&&!j.ktcnDone&&isOpen(j.status))return "bq";
  if(svcOf(j)==="HQ")return hq?"tq":"tk"; // chỉ khai hải quan: không có mốc xe
  if(j.status===DONE||si>=stIdx("Bảng kê / debit"))return "giao";
  if(j.status==="Đang vận chuyển")return "xe";
  return hq?"tq":"tk"}
function bkFill(j,k){const ln=(j.tkCheck&&j.tkCheck.ok&&j.tkCheck.lane)||j.lane||"",d=String(j.tkDate||"");
  const V={khach:custShort(j)?"anh/chị bên "+custShort(j):"anh/chị",ma:j.code||"",bl:j.bl||j.code||"",tk:j.tkNo||"",ngaytk:isYmd(d)?d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4):d,
    luong:ln?", luồng "+ln.toLowerCase():"",cont:String(j.cont||"").split(/\n/)[0].trim(),hang:j.cargo||"",xe:j.truck||"",giao:j.pod||"kho",giaoxong:j.pod?" tại "+j.pod:"",hanktcn:ktcnDue(j)?"trước "+dmy(ktcnDue(j)):"đúng hạn"};
  return bkTpl(k).replace(/\{(\w+)\}/g,(m,a)=>a in V?V[a]:m).replace(/\(\s*\)/g,"").replace(/\s+([,.)])/g,"$1").replace(/[ \t]{2,}/g," ").trim()}
function bkOpen(j){const d=document.createElement("div");d.className="modal ask bk";let k=bkStep(j);
  const draw=()=>{d.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="Tin báo khách" style="max-width:520px;margin-top:10vh"><h2>Tin báo khách · ${esc(j.code)}</h2>
    <div class="chips bk-ch" role="group" aria-label="Chọn mốc">${BK_STEPS.map(([s,l])=>`<button type="button" class="ghost sm${s===k?" on":""}" data-bks="${s}" aria-pressed="${s===k}">${esc(l)}</button>`).join("")}</div>
    <label class="fld"><span>Sửa lại nếu cần rồi bấm Chép</span><textarea id="bkTx" rows="5">${esc(bkFill(j,k))}</textarea></label>
    <p class="muted bk-n">App không tự gửi cho khách. Chép rồi dán vào Zalo hoặc email.${boss()?" Sửa mẫu ở Cài đặt → Mẫu tin báo khách.":""}</p>
    <div class="mrow"><span style="flex:1"></span><button type="button" data-bkx>Đóng</button><button type="button" class="primary" data-bkcp>${svi("copy")}Chép</button></div></div>`};
  draw();document.body.appendChild(d);
  const esck=e=>{if(e.key==="Escape"){e.stopPropagation();close()}};const close=()=>{d.remove();document.removeEventListener("keydown",esck,true)};document.addEventListener("keydown",esck,true);
  d.addEventListener("click",e=>{if(e.target===d||e.target.closest("[data-bkx]"))return close();
    const s=e.target.closest("[data-bks]");if(s){k=s.dataset.bks;draw();return}
    if(e.target.closest("[data-bkcp]")){const t=d.querySelector("#bkTx").value;copy(t);logH(j,{kind:"note",note:"Chép tin báo khách: "+(BK_STEPS.find(x=>x[0]===k)||[])[1]});queueSave(j);close()}});
  setTimeout(()=>d.querySelector("[data-bkcp]").focus(),20)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-act=\"custMsg\"]");if(!b)return;e.preventDefault();e.stopImmediatePropagation();const j=cur();if(j)bkOpen(j)},true);
/* Cài đặt → Mẫu tin báo khách (chủ sổ) */
window.sojobMsgTpl=el=>{if(!boss()||!S.loaded){el.textContent="Chỉ chủ sổ sửa được.";return}
  el.innerHTML=`<p>Nhân viên bấm <b>Báo khách</b> trong phiếu lô, app điền sẵn theo mẫu, chép rồi dán Zalo. Chữ trong ngoặc nhọn được thay bằng thông tin lô:
    <span class="mono">{khach} {bl} {tk} {ngaytk} {luong} {cont} {hang} {xe} {giao} {hanktcn}</span>.</p>`+
    BK_STEPS.map(([s,l,def])=>`<label class="fld bk-t"><span>${esc(l)}${S.msgTpl[s]?` <button type="button" class="ghost sm" data-bkdef="${s}">Về mẫu gốc</button>`:""}</span><textarea data-bkt="${s}" rows="3">${esc(bkTpl(s))}</textarea></label>`).join("");
  el.querySelectorAll("[data-bkt]").forEach(t=>t.addEventListener("change",()=>{const s=t.dataset.bkt,v=t.value.trim(),def=BK_STEPS.find(x=>x[0]===s)[2];
    if(!v||v===def)delete S.msgTpl[s];else S.msgTpl[s]=v.slice(0,600);saveTpl();toast("Đã lưu mẫu tin báo khách",{kind:"ok"});window.sojobMsgTpl(el)}));
  el.querySelectorAll("[data-bkdef]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();delete S.msgTpl[b.dataset.bkdef];saveTpl();window.sojobMsgTpl(el)}))};
