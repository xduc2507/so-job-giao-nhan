/* ===== Ba việc nhỏ hằng ngày (21/12/2026, chủ sổ: "Làm mục 1–3") =====
   ★1 Chứng từ còn thiếu: hàng ô bấm trong phiếu (bấm = khách còn thiếu, bấm lại = đã nhận), nút chép tin xin bổ sung,
      ghi lại lúc đã xin. Thẻ lô hiện "Thiếu C/O, D/O". Hôm nay: lô vào nhóm "Chờ khách / đang vướng" (kéo theo nút lọc Chờ khách trên bảng).
   ★2 Nhắc tôi từ một tin trong Trao đổi của lô: nội dung tin điền sẵn, chỉ chọn giờ (dùng remAdd sẵn có).
   ★3 Ghim tin lên đầu phiếu (tối đa 3 dòng): ai mở phiếu cũng thấy; có trong Copy tóm tắt và tin cho nhà xe.
   Dữ liệu nằm trong lô: j.ctMiss=[{k,at,by}], j.ctAsk={at,by,byName}, j.pins=[{id,text,from,mid,by,byName,at}].
   Lô Việc riêng: tin xin chứng từ không ghi mã lô (mã R), chỉ ghi số B/L / booking. */

/* ---------- ★1 Chứng từ còn thiếu ---------- */
const CT_LIST=[["Invoice","Hoá đơn thương mại"],["P/L","Phiếu đóng gói (packing list)"],["B/L","Vận đơn"],["C/O","Giấy chứng nhận xuất xứ"],["D/O","Lệnh giao hàng"],["Hợp đồng","Hợp đồng mua bán"],["KTCN","Giấy phép / hồ sơ kiểm tra chuyên ngành"]];
const CT_MORE=["Giấy phép nhập khẩu","MSDS","Catalogue","CQ","Giấy uỷ quyền","Chứng thư kiểm dịch","Tờ khai trị giá"];
const ctMiss=j=>j&&Array.isArray(j.ctMiss)?j.ctMiss.filter(x=>x&&x.k):[];
const ctOn=j=>!!j&&j.kind!=="vv"&&isOpen(j.status);
const ctHas=j=>ctOn(j)&&ctMiss(j).length>0;
const ctNames=j=>ctMiss(j).map(x=>x.k);
const ctSince=j=>{const a=ctMiss(j).map(x=>Number(x.at)||0).filter(Boolean);return a.length?Math.min(...a):0};
const ctShort=j=>{const n=ctNames(j);return n.length<=2?"Thiếu "+n.join(", "):"Thiếu "+n.length+" chứng từ"};
/* giờ ngắn: hôm nay thì "14:20 hôm nay", ngày khác thì "14:20 20/12" */
const ctWhen=t=>{const d=new Date(t),hm=d.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"});
  return d.toDateString()===new Date().toDateString()?hm+" hôm nay":hm+" "+String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")};
/* ô trống chỉ hiện tới bước Chờ điều xe; đã đánh dấu thiếu thì hiện ở mọi bước đang làm */
const ctShow=j=>ctOn(j)&&(ctHas(j)||stIdx(j.status)<=stIdx("Chờ điều xe"));
function ctBox(j){if(!ctShow(j))return "";
  const L=ctMiss(j),on=new Set(L.map(x=>x.k)),ed=canEdit();
  const chip=(k,t)=>{const o=on.has(k);
    return `<button type="button" class="ct-c${o?" on":""}" data-ct="${esc(k)}" aria-pressed="${o}" title="${esc(t)}: ${o?"khách còn thiếu, bấm khi đã nhận":"bấm nếu khách chưa gửi"}"${ed?"":" disabled"}>${o?svi("warn"):""}${esc(k)}</button>`};
  const extra=L.filter(x=>!CT_LIST.some(c=>c[0]===x.k));
  const asked=L.length&&j.ctAsk&&j.ctAsk.at?`<span class="ct-ask">${svi("okc")}Đã xin lúc ${esc(ctWhen(j.ctAsk.at))}${j.ctAsk.by&&j.ctAsk.by!==me()?" · "+esc(nmClean(j.ctAsk.byName||j.ctAsk.by)):""}</span>`
    :L.length?`<span class="ct-ask no">Chưa xin khách</span>`:"";
  return `<div class="ct-box${L.length?" has":""}" role="group" aria-label="Chứng từ khách còn thiếu">
    <div class="ct-h">${svi("file")}<b>Chứng từ còn thiếu</b>${L.length?`<span class="ct-n">${L.length}</span>`:`<span class="ct-hint">Bấm vào chứng từ khách chưa gửi</span>`}</div>
    <div class="ct-cs">${CT_LIST.map(([k,t])=>chip(k,t)).join("")}${extra.map(x=>chip(x.k,x.k)).join("")}${ed?`<button type="button" class="ct-c ct-add" data-ct="+" title="Thêm chứng từ khác khách còn thiếu">+ Khác</button>`:""}</div>
    ${L.length?`<div class="ct-f">${asked}<button type="button" class="ghost sm ct-cp" data-ctcp title="Chép sẵn tin nhờ khách gửi bổ sung, dán Zalo hoặc email">${svi("copy")}Chép tin xin bổ sung</button></div>`:""}
  </div>`}
async function ctToggle(j,k){
  if(!canEdit()){viewWarn();return}
  if(k==="+"){const v=await ask({title:"Chứng từ khác khách còn thiếu",ok:"Thêm",fields:[{id:"t",label:"Tên chứng từ",value:"",list:CT_MORE}]});
    if(!v)return;k=String(v.t||"").replace(/\s+/g," ").trim().slice(0,40);if(!k)return;
    if(ctNames(j).includes(k)){toast("Đã có "+k+" trong danh sách thiếu.");return}}
  const L=ctMiss(j).map(x=>Object.assign({},x)),i=L.findIndex(x=>x.k===k);
  if(i>=0){L.splice(i,1);logH(j,{kind:"note",note:"Đã nhận "+k});if(!L.length)delete j.ctAsk}
  else{L.push({k,at:Date.now(),by:me()});logH(j,{kind:"note",note:"Khách còn thiếu "+k})}
  j.ctMiss=L;queueSave(j);renderAll(true);
  if(i>=0&&!L.length)toast("Đã nhận đủ chứng từ.")}
function ctText(j){const n=ctNames(j),c=custShort(j),xk=j.type==="Khai HQ xuất";
  const ref=j.bl?(xk?"booking ":"B/L ")+j.bl:j.cargo?String(j.cargo).slice(0,60):isMine(j)?"":j.code||"";
  return `Dạ em nhờ ${c?"anh/chị bên "+c:"anh/chị"} gửi bổ sung chứng từ ${ref?"lô "+ref:"lô hàng"}: ${n.join(", ")} ạ. Em cảm ơn.`}
function ctCopy(j){if(!ctHas(j))return;const d=document.createElement("div");d.className="modal ask bk";
  d.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="Tin xin bổ sung chứng từ" style="max-width:520px;margin-top:10vh"><h2>Tin xin bổ sung chứng từ</h2>
    <label class="fld"><span>Sửa lại nếu cần rồi bấm Chép</span><textarea id="ctTx" rows="4">${esc(ctText(j))}</textarea></label>
    <p class="muted bk-n">App không tự gửi cho khách. Chép rồi dán vào Zalo hoặc email. Bấm Chép là phiếu ghi lại giờ đã xin.</p>
    <div class="mrow"><span style="flex:1"></span><button type="button" data-ctx>Đóng</button><button type="button" class="primary" data-ctok>${svi("copy")}Chép</button></div></div>`;
  document.body.appendChild(d);
  const esck=e=>{if(e.key==="Escape"){e.stopPropagation();close()}};const close=()=>{d.remove();document.removeEventListener("keydown",esck,true)};document.addEventListener("keydown",esck,true);
  d.addEventListener("click",e=>{if(e.target===d||e.target.closest("[data-ctx]"))return close();
    if(e.target.closest("[data-ctok]")){copy(d.querySelector("#ctTx").value);
      if(canEdit()){j.ctAsk={at:Date.now(),by:me(),byName:window.SOJOB_USER||me()};logH(j,{kind:"note",note:"Chép tin xin bổ sung: "+ctNames(j).join(", ")});queueSave(j);renderAll(true)}
      close()}});
  setTimeout(()=>d.querySelector("[data-ctok]").focus(),20)}
/* dòng cho Hôm nay (nhóm Chờ khách / đang vướng) */
const ctWaitText=j=>ctShort(j)+(j.ctAsk&&j.ctAsk.at?" · đã xin "+ctWhen(j.ctAsk.at).replace(" hôm nay",""):" · chưa xin khách");

/* ---------- ★2 Nhắc tôi từ một tin trong Trao đổi ---------- */
function msgNote(m){const t=String(m.text||"").replace(/\s+/g," ").trim()||(Array.isArray(m.imgs)&&m.imgs.length?"(ảnh trong Trao đổi)":"");
  return ((m.by&&m.by!==me()?nmClean(m.byName||m.by)+": ":"")+t).slice(0,200)}
function msgRem(m){const j=cur();if(!j)return;remAdd(j,msgNote(m))}

/* ---------- ★3 Ghim tin lên đầu phiếu ---------- */
const PIN_MAX=3;
const pinList=j=>j&&Array.isArray(j.pins)?j.pins.filter(p=>p&&p.text):[];
const pinOf=(j,m)=>pinList(j).find(p=>p.mid&&p.mid===m.id);
function pinBox(j){const P=pinList(j);if(!P.length||!j||j.kind==="vv")return "";const ed=canEdit();
  return `<div class="pin-box" role="note" aria-label="Lưu ý đã ghim">${P.map(p=>`<div class="pin-r">${svi("pin")}<span class="pin-t">${esc(p.text)}${p.from?`<small>${esc(nmClean(p.from))}</small>`:""}</span><span class="pin-a">${p.mid?`<button type="button" class="pin-go" data-pinto="${esc(p.mid)}" title="Xem tin gốc trong Trao đổi">Xem tin</button>`:""}${ed?`<button type="button" class="pin-x" data-pinx="${esc(p.id)}" aria-label="Bỏ ghim" title="Bỏ ghim">✕</button>`:""}</span></div>`).join("")}</div>`}
function pinMsg(m){const j=cur();if(!j)return;if(!canEdit()){viewWarn();return}
  const old=pinOf(j,m);if(old)return pinDel(j,old.id);
  const t=String(m.text||"").replace(/[ \t]+/g," ").trim();if(!t){toast("Tin này không có chữ để ghim.");return}
  const P=pinList(j);if(P.length>=PIN_MAX){toast(`Đã ghim đủ ${PIN_MAX} dòng. Bỏ bớt một dòng ở đầu phiếu rồi ghim lại.`);return}
  P.push({id:"p"+Date.now().toString(36),text:t.slice(0,300),from:m.by&&m.by!==me()?(m.byName||m.by):"",mid:m.id||"",by:me(),byName:window.SOJOB_USER||me(),at:Date.now()});
  j.pins=P;logH(j,{kind:"note",note:"Ghim lên đầu phiếu: "+t.slice(0,80)});queueSave(j);renderAll(true);toast("Đã ghim lên đầu phiếu.")}
function pinDel(j,id){if(!canEdit()){viewWarn();return}const p=pinList(j).find(x=>x.id===id);if(!p)return;
  j.pins=pinList(j).filter(x=>x.id!==id);logH(j,{kind:"note",note:"Bỏ ghim: "+String(p.text).slice(0,80)});queueSave(j);renderAll(true)}
function pinGo(mid){const t=document.querySelector(`#chatList [data-mid="${CSS.escape(mid)}"]`);
  if(!t){toast("Tin gốc đã bị xoá hoặc chưa tải xong.");return}
  t.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});t.classList.add("flash");setTimeout(()=>t.classList.remove("flash"),1400)}
/* nút trong tin Trao đổi của lô (msgActs gọi) */
function msgActsJob(m){const j=cur();if(!j||j.kind==="vv")return "";
  const pin=pinOf(j,m);
  return `${remOn(j)?`<button type="button" class="ghost sm" data-mact="rem" title="Đặt nhắc kèm nội dung tin này">${svi("alarm")}Nhắc tôi</button>`:""}${canEdit()&&(pin||String(m.text||"").trim())?`<button type="button" class="ghost sm" data-mact="pin" title="${pin?"Bỏ ghim tin này khỏi đầu phiếu":"Ghim tin này lên đầu phiếu cho cả nhóm thấy"}">${svi("pin")}${pin?"Bỏ ghim":"Ghim"}</button>`:""}`}

/* nút trong phiếu (bắt trước bộ bắt chung) */
document.addEventListener("click",e=>{const b=e.target.closest("[data-ct],[data-ctcp],[data-pinx],[data-pinto]");if(!b||!b.closest("#detail"))return;
  e.preventDefault();e.stopImmediatePropagation();const j=cur();if(!j)return;
  if(b.hasAttribute("data-ctcp"))return ctCopy(j);
  if(b.dataset.ct)return ctToggle(j,b.dataset.ct);
  if(b.dataset.pinx)return pinDel(j,b.dataset.pinx);
  if(b.dataset.pinto)return pinGo(b.dataset.pinto)},true);
