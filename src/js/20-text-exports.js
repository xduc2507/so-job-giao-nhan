/* ---------- text exports ---------- */
function quoteText(j){
  const L=[`BÁO GIÁ${j.title?" – "+j.title:""}`];
  const to=j.fwd||j.company;if(to)L.push(`Kính gửi: ${to}${j.contact?" (Attn: "+j.contact+")":""}`);
  const route=[j.pol||j.pod?`${j.pol||"?"} → ${j.pod||"?"}`:"",j.mode,j.incoterm].filter(Boolean).join(" | ");if(route)L.push(`Tuyến: ${route}`);
  if(j.cargo)L.push(`Hàng: ${j.cargo}`);L.push("");
  const ln=(q,i)=>`${i+1}. ${q.name}: ${fmt(q.qty)} ${q.unit||""} × ${fmt(q.price,q.currency)} = ${fmt(num(q.qty)*num(q.price),q.currency)} ${q.currency||"VND"}`;
  const QA=(j.quote||[]).filter(q=>!q.ch),QB=(j.quote||[]).filter(q=>q.ch);
  if(QB.length&&QA.length)L.push("PHÍ DỊCH VỤ");
  QA.forEach((q,i)=>L.push(ln(q,i)));
  const t=totals(j),ct=chTotals(j),vat=vatRate(j);L.push("");
  Object.keys(t).forEach(c=>{L.push(`Cộng${QB.length?" phí dịch vụ":""}: ${fmt(t[c],c)} ${c}`);if(vat){L.push(`VAT ${vat}%: ${fmt(vatOf(t[c],vat,c),c)} ${c}`);L.push(`Tổng${QB.length?" phí dịch vụ":" cộng"}: ${fmt(grandOf(t[c],vat,c),c)} ${c}`)}});
  if(QB.length){L.push("","CHI HỘ (thu theo hoá đơn thực tế)");QB.forEach((q,i)=>L.push(ln(q,i)));
    Object.keys(ct).forEach(c=>{L.push(`Cộng chi hộ: ${fmt(ct[c],c)} ${c}`);L.push(`TỔNG THANH TOÁN: ${fmt(grandOf(t[c]||0,vat,c)+ct[c],c)} ${c}`)})}
  if(j.quoteNote)L.push("","Ghi chú: "+j.quoteNote);
  return L.join("\n").replace(/\n{3,}/g,"\n\n").trim();
}
/* Mã lô cho tin gửi ra ngoài: lô Việc riêng (mã R) không bao giờ ghi mã */
const codeOut=j=>{const c=String((j&&j.code)||"").trim();return !c||/^R[-\s]?\d/i.test(c)||isMine(j)?"":c};
function briefText(j){
  const L=[`${codeOut(j)?`[${codeOut(j)}] `:""}${j.title}`,`FWD/Cty: ${[j.fwd,j.company].filter(Boolean).join(" / ")||"—"}`,`Dịch vụ: ${svcOf(j)} · Giai đoạn: ${j.status}${j.blocker?" (vướng: "+j.blocker+")":""}`,`Loại: ${j.type}${j.mode?" · "+j.mode:""}${j.pol||j.pod?` · ${j.pol||"?"} → ${j.pod||"?"}`:""}`];
  if(j.cargo)L.push("Hàng: "+j.cargo);const ids=[j.mst&&"MST "+j.mst,j.bl&&"B/L "+j.bl,j.cont&&"Cont "+j.cont,j.tkNo&&"TK "+j.tkNo,j.lane&&"Luồng "+j.lane,j.carrier&&"Nhà xe "+j.carrier,j.truck&&"BKS "+j.truck,(j.driver||j.driverTel)&&"Tài xế "+[j.driver,j.driverTel].filter(Boolean).join(" "),j.yard&&"Bãi hạ "+j.yard,j.cbm&&j.cbm+" m³"].filter(Boolean);if(ids.length)L.push(ids.join(" · "));if(j.refs)L.push("Số tham chiếu: "+j.refs);if(j.deadline)L.push("Hạn: "+j.deadline.split("-").reverse().join("/"));
  if(j.summary)L.push("Yêu cầu: "+j.summary);
  pinList(j).forEach(p=>L.push("Lưu ý: "+p.text));
  if(ctHas(j))L.push("Khách còn thiếu chứng từ: "+ctNames(j).join(", ")+" ("+ctAskTxt(j)+")");
  if((j.tasks||[]).length){L.push("Việc cần làm:");j.tasks.forEach(t=>L.push(`${t.done?"[x]":"[ ]"} ${t.text}`))}
  if(j.questions)L.push("Cần hỏi lại: "+j.questions);
  return L.join("\n");
}
async function copy(text){
  try{await navigator.clipboard.writeText(text);toast("Đã copy, dán vào Zalo hoặc email.");const cf=$("#copyFallback");if(cf)cf.innerHTML=""}
  catch(e){$("#copyFallback").innerHTML=`<textarea class="copybox" id="copybox" readonly>${esc(text)}</textarea>`;const b=$("#copybox");b.focus();b.select();toast("Trình xem chặn copy tự động: đã bôi đen sẵn, nhấn Ctrl+C.")}
}
/* Chép từ ô chữ trong hộp thoại (tin nhà xe, báo khách, xin chứng từ). done chỉ chạy khi chữ đã thật sự được chép:
   máy chặn chép tự động thì hộp vẫn mở, chữ bôi đen sẵn, người dùng tự chép xong mới tính (22/12). */
async function copyDlg(ta,done){
  let xong=false;const ok=()=>{if(xong)return;xong=true;toast("Đã chép, dán vào Zalo hoặc email.",{kind:"ok"});done()};
  try{await navigator.clipboard.writeText(ta.value);return ok()}catch(e){}
  if(!ta.isConnected)return;
  ta.focus();ta.select();let r=false;try{r=document.execCommand("copy")}catch(e){}
  if(r)return ok();
  ta.setSelectionRange(0,ta.value.length);
  const f=ta.closest(".fld")||ta;let p=f.parentElement.querySelector(".bk-err");
  if(!p){p=document.createElement("p");p.className="bk-err";p.setAttribute("role","alert");f.after(p)}
  p.textContent="Chưa chép được: máy chặn chép tự động. Chữ đã bôi đen sẵn, "+(matchMedia("(pointer:coarse)").matches?"giữ ngón tay lên chữ rồi chọn Sao chép.":"bấm Ctrl+C để chép.");
  if(!ta._cp){ta._cp=1;ta.addEventListener("copy",()=>setTimeout(ok,60))}
}

/* ---------- events: main ---------- */
/* Tab Quy trình: bấm ra vùng trống bên ngoài phiếu job thì thu phiếu lại */
/* Chỉ thu phiếu khi NHẤN và THẢ đều ở vùng trống bên ngoài. Bôi chọn chữ trong phiếu rồi kéo chuột ra ngoài (để copy) thì không đóng. */
const OUTSIDE_SEL="#detail,.kc,.modal,.kmenu,[data-kmenu],.top,#toast,.lb,input,select,textarea,button,a,label,#chatPops,.npanel,.tmenu";
let downOutside=false;
document.addEventListener("pointerdown",e=>{const t=e.target;downOutside=!!(t&&t.isConnected&&!t.closest(OUTSIDE_SEL));
  document.body.classList.toggle("sel-in-detail",!!(t&&t.closest&&t.closest("#detail")&&!t.closest("input,textarea,select,button")))},true);
document.addEventListener("pointerup",()=>setTimeout(()=>document.body.classList.remove("sel-in-detail"),0),true);
document.addEventListener("click",e=>{
  if(!["board","archive"].includes(S.view)||!S.sel||!document.body.classList.contains("has-detail"))return;
  const t=e.target;if(!t.isConnected)return;
  if(!downOutside)return;downOutside=false;                       // nhấn chuột bắt đầu trong phiếu (vd đang bôi chữ) → bỏ qua
  if(t.closest(OUTSIDE_SEL))return;
  const sel=window.getSelection&&String(window.getSelection()||"");if(sel.trim())return; // đang có chữ được bôi chọn → không đóng
  detClose(false);
});
$("#space").addEventListener("click",e=>{const b=e.target.closest("[data-space]");if(b&&b.dataset.space!==SPACE)setSpace(b.dataset.space)});
$("#content").addEventListener("click",e=>{if(!e.target.closest(".kb-bar [data-late]"))return;S.fLate=true;renderAll(false)});
$("#latebar").addEventListener("click",e=>{const x=e.target.closest("[data-xl]");if(x){x.dataset.xl==="in"?xlImport():xlExport();return}const b=e.target.closest("[data-late]");if(!b)return;S.fLate=b.dataset.late==="on";if(S.fLate&&S.view!=="board")S.view="board";renderAll(false);
  if(S.fLate){const f=S.jobs.find(j=>lateState(j)==="none")||S.jobs.find(j=>lateState(j));if(f)openJob(f.id)}}); // "Xem" mở thẳng phiếu job trễ đầu tiên
$("#q").addEventListener("input",e=>{S.q=e.target.value;
  if(S.q&&S.view!=="board"&&S.view!=="list"&&S.view!=="archive"){S.qBack=S.view;S.view="board"}else if(!S.q&&S.qBack){S.view=S.qBack;S.qBack=null}
  renderMain()});
$("#fStatus").addEventListener("change",e=>{S.fStatus=e.target.value;renderMain()});
document.querySelectorAll(".tabs button[data-view]").forEach(b=>b.addEventListener("click",()=>{tmenuClose();const v=b.dataset.view;if(v===S.view){renderMain();return}iosGo(()=>{S.view=v;renderMain()},iosTabDir(v));try{b.scrollIntoView({block:"nearest",inline:"nearest"})}catch(e){}}));
/* cột trống thu thành dải dọc (giao diện macOS, màn từ 1024px): bấm dải để mở, bấm tên cột trống đang mở để thu lại; kéo thẻ qua thì tự mở (lớp .over) */
S.kbOpen=new Set();
document.addEventListener("click",e=>{const c=e.target.closest&&e.target.closest("#content .kb .col.cempty");if(!c||e.target.closest("button,a,input,select"))return;const st=c.dataset.col;
  if(!c.classList.contains("open")){S.kbOpen.add(st);c.classList.add("open");c.removeAttribute("title")}
  else if(e.target.closest(".col-h")){S.kbOpen.delete(st);c.classList.remove("open")}});
/* macOS: trên màn từ 1024px, đưa dãy tab lên thanh trên cùng (giữa logo và ô tìm); màn nhỏ trả về chỗ cũ */
function macTabs(){const H=document.documentElement;const t=document.querySelector(".tabs"),hd=document.querySelector("header.top"),bar=document.querySelector(".bar");if(!t||!hd||!bar)return;
  const up=H.classList.contains("mac")&&H.classList.contains("ios")&&matchMedia("(min-width:1024px)").matches;
  if(up&&t.parentElement!==hd)hd.insertBefore(t,hd.querySelector("#space")||hd.querySelector("#q"));
  else if(!up&&t.parentElement!==bar)bar.insertBefore(t,bar.firstChild);
  try{iosIndAll()}catch(e){}}
macTabs();try{matchMedia("(min-width:1024px)").addEventListener("change",macTabs)}catch(e){}
/* Điện thoại: thanh tab ở đáy; Danh sách / Báo cáo nằm trong nút Thêm */
function tmenuClose(){document.getElementById("tmenu")?.remove();document.querySelector(".tmore")?.setAttribute("aria-expanded","false")}
var TMORE={list:["list","Danh sách"],report:["bar-chart","Báo cáo"],sum:["table","Tổng hợp"],od:["cloud","OneDrive"]};
function tmoreSync(){const m=document.querySelector(".tmore");if(!m)return;const tb=document.querySelector(`.tabs [data-view="${S.view}"]`),on=!!TMORE[S.view]&&!(tb&&tb.offsetParent);m.classList.toggle("on",on);
  m.innerHTML=on?`<i class="fa fa-${TMORE[S.view][0]} ic-fa" aria-hidden="true"></i>${TMORE[S.view][1]}`:`<i class="fa fa-ellipsis-h ic-fa" aria-hidden="true"></i>Thêm`}
document.addEventListener("click",e=>{
  const m=e.target.closest("[data-more]");
  if(m){if(document.getElementById("tmenu")){tmenuClose();return}
    const d=document.createElement("div");d.id="tmenu";d.className="tmenu";d.setAttribute("role","menu");
    d.innerHTML=[...document.querySelectorAll('.tabs button[data-view]')].filter(b=>!b.hidden&&!b.offsetParent).map(b=>`<button type="button" role="menuitem" data-tv="${b.dataset.view}" class="${S.view===b.dataset.view?"on":""}">${b.innerHTML}</button>`).join("")+
      `<button type="button" role="menuitem" data-tfind="1"><i class="fa fa-search ic-fa" aria-hidden="true"></i>Tìm kiếm</button><button type="button" role="menuitem" data-tset="1"><i class="fa fa-cog ic-fa" aria-hidden="true"></i>Cài đặt</button>`;
    document.body.appendChild(d);m.setAttribute("aria-expanded","true");return}
  const t=e.target.closest("#tmenu [data-tv]");if(t){tmenuClose();S.view=t.dataset.tv;renderMain();return}
  if(e.target.closest("#tmenu [data-tfind]")){tmenuClose();ckOpen();return}
  if(e.target.closest("#tmenu [data-tset]")){tmenuClose();document.getElementById("btnSettings")?.click();return}
  if(e.target.closest("#btnFind")){ckOpen();return}
  if(document.getElementById("tmenu")&&!e.target.closest("#tmenu"))tmenuClose();
});
const sideOpen=o=>{document.body.classList.toggle("side-open",o);$("#sideBtn")?.setAttribute("aria-expanded",o?"true":"false")};
$("#sideBtn")?.addEventListener("click",()=>sideOpen(!document.body.classList.contains("side-open")));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("side-open"))sideOpen(false)});
$("#side").addEventListener("click",e=>{if(e.target.closest("[data-sidex]")){sideOpen(false);return}const g=e.target.closest("[data-g]");if(!g)return;sideOpen(false);S.group=g.dataset.g;renderSide();renderProfile(true);renderMain()});
function openJob(id){S.sel=id;renderMain();renderDetail(true);if(window.matchMedia("(min-width:781px)").matches)$("#detail").scrollTop=0}
function onOpenClick(e){
  if(e.target.closest("button,input,select,textarea,label"))return;
  const o=e.target.closest("[data-open]");if(o){e.preventDefault();openJob(o.dataset.open)}
}
$("#content").addEventListener("click",e=>{
  if(e.target.closest("#pa-add")){addPlanItem();return}
  const del=e.target.closest("[data-todel]");
  if(del){const id=del.dataset.todel,path="todos/"+id;S.todos=S.todos.filter(x=>x.id!==id);clearTimeout(timers[path]);delete timers[path];dirty.delete(path);
    (chains[path]||Promise.resolve()).then(()=>db&&db.doc(path).delete()).catch(()=>toast("Chưa xoá được, thử lại."));renderPlan($("#content"));return}
  const ac=e.target.closest("[data-addcol]");if(ac){manualJob(ac.dataset.addcol);return}
  const kn=e.target.closest("[data-knext]");if(kn){e.stopPropagation();const j=S.jobs.find(x=>x.id===kn.dataset.knext),nx=j&&isOpen(j.status)?nextStage(j):null;
    if(nx&&canEdit())ask({title:"Chuyển bước",text:`Chuyển ${j.code} sang bước “${nx}”?`,ok:"Chuyển"}).then(v=>{if(v)moveAndRender(j,nx)});return}
  const kg=e.target.closest("[data-kgon]");if(kg){S.kgon=kg.dataset.kgon==="1";try{localStorage.setItem(KG_LS,S.kgon?"1":"0")}catch(x){}renderMain();return}
  const km=e.target.closest("[data-kmenu]");
  if(km){e.stopPropagation();kmenu&&kmenu.dataset.id===km.dataset.kmenu?closeKmenu():openKmenu(km);return}
  const rs=e.target.closest("[data-reset]");
  if(rs){const t=rs.dataset.reset;S.tpl[t]=[...(DEFAULT_TPL[t]||[])];saveTpl();$("#content").dataset.v="";renderMain();toast("Đã khôi phục mẫu “"+t+"”.");return}
  onOpenClick(e);
});
$("#prof").addEventListener("click",onOpenClick);
$("#content").addEventListener("keydown",e=>{
  if(e.key==="Enter"&&(e.target.id==="pa-text"||e.target.id==="pa-due")&&!e.isComposing){e.preventDefault();addPlanItem();return}
  if(e.key==="Enter"&&e.target.matches(".row")){openJob(e.target.dataset.open)}});
/* Ô ngày gõ tay dạng dd/mm (2 số), năm tự lấy năm nay; có nút lịch để chọn */
function dmParse(t){t=String(t||"").trim();if(!t)return "";
  const m=t.match(/^(\d{1,2})\D?(\d{1,2})(?:\D?(\d{2}|\d{4}))?$/)||(/^\d{4}$/.test(t)?[t,t.slice(0,2),t.slice(2)]:null);if(!m)return null;
  const dd=+m[1],mm=+m[2],now=new Date();let y=m[3]?(m[3].length===2?2000+ +m[3]:+m[3]):now.getFullYear();
  if(mm<1||mm>12||dd<1||dd>new Date(y,mm,0).getDate())return null;
  if(!m[3]&&new Date(y,mm-1,dd)<new Date(now.getFullYear(),now.getMonth()-2,now.getDate()))y++; // đã qua lâu thì hiểu là năm sau
  return `${y}-${String(mm).padStart(2,"0")}-${String(dd).padStart(2,"0")}`}
const dmShow=v=>v?v.slice(8,10)+"/"+v.slice(5,7):"";
function dmWire(root){root.querySelectorAll(".dmbox").forEach(b=>{const t=b.querySelector("input:not(.dmpick)"),p=b.querySelector(".dmpick");
  t.addEventListener("input",e=>{if(e.inputType&&e.inputType.startsWith("delete"))return;let v=t.value.replace(/[^\d/]/g,"");if(/^\d{2}$/.test(v))v+="/";if(/^\d{3}$/.test(v))v=v.slice(0,2)+"/"+v[2];t.value=v});
  t.addEventListener("blur",()=>{const r=dmParse(t.value);if(r)t.value=dmShow(r)+(r.slice(0,4)!==String(new Date().getFullYear())?"/"+r.slice(2,4):"")});
  b.querySelector(".dmcal").onclick=()=>{const r=dmParse(t.value);p.value=r||TODAY();try{p.showPicker()}catch(e){p.focus();p.click()}};
  p.onchange=()=>{if(p.value){t.value=dmShow(p.value)+(p.value.slice(0,4)!==String(new Date().getFullYear())?"/"+p.value.slice(2,4):"");t.focus()}}})}
/* Tạo job nhập tay: khi không có ảnh / email (khách gọi điện, dặn miệng…) */
async function manualJob(status,qa){if(!canEdit()){viewWarn();return}
  const known=[...new Set(S.jobs.flatMap(x=>[x.fwd,x.company]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
  const st={service:"",hang:"Nhập khẩu",vehicle:"Xe cont"};
  const d=document.createElement("div");d.className="modal ask";
  const pre=S.group!=="__all"&&S.group!==NOGROUP?S.group:"";
  const IN=(id,label,ph="",type="text",cls="",hint="")=>`<label class="fld ${cls}"><span>${label.replace(/ \*$/,"").replace(/^/,label.endsWith(" *")?'<i class="req" aria-label="bắt buộc">*</i>':"")}</span><input name="${id}" type="${type}" placeholder="${esc(ph)}" autocomplete="off" ${id==="fwd"||id==="company"?'list="mj-names"':""}>${hint?`<small class="fld-hint">${hint}</small>`:""}</label>`;
  d.innerHTML=`<div class="sheet lot" role="dialog" aria-modal="true" style="max-width:560px;margin-top:6vh"><h2>Tạo job</h2>
    <div class="mj-img"><span>${svi("cam")}Có ảnh chụp email / Zalo / chứng từ, hoặc tệp tờ khai? <b>Dán / kéo thả vào đây</b> hoặc</span>
      <span class="mj-acts"><button type="button" class="primary" data-mj="img">Chọn ảnh</button><button type="button" class="ghost" data-mj="text">Dán chữ</button><button type="button" class="ghost" data-mj="tk" title="Chọn tệp ToKhaiHQ7N / ToKhaiHQ7X (.xlsx, .xls), có thể chọn nhiều tệp: tự đọc số tờ khai, ngày, luồng, mã HQ, MST, công ty, B/L, cont, hàng hoá rồi tạo job">${svi("file")}Tờ khai ECUS</button></span>
      <input type="file" accept="image/*" multiple hidden data-mj="file"><input type="file" accept=".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" multiple hidden data-mj="tkf"></div>
    <p class="note" style="margin:0">Hoặc gõ tay: chỉ cần tiêu đề. Ô nào biết thì điền, còn lại điền sau trong phiếu job.${status&&status!==STAGES[0]?` Job sẽ nằm ở cột “${esc(status)}”.`:""}</p>
    <form><div class="g2">${IN("title","Tiêu đề *","VD: Khai nhập 2x40 máy móc cho Cty A","text","full","Ngày nhận - tên khách - hàng, ví dụ: 17/12 - MẪU AN máy ép")}
      ${IN("fwd","FWD / đại lý")}${IN("company","Công ty / chủ hàng")}</div>
      <datalist id="mj-names">${known.map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
      <div id="mj-chips"></div>
      <div class="g2">${IN("bl","Số B/L / booking","","text","","Ví dụ: HPH2440 hoặc số booking")}${IN("cont","Số cont / xe","VD: 2x40HC","text","","Số lượng x loại, ví dụ: 2x40HC, 1x20DC")}
        ${IN("tkNo","Số tờ khai","12 số","text","","Nhập 10…, xuất 30…, ví dụ: 108872272940")}${IN("mst","MST khách","10 hoặc 13 số","text","","Ví dụ: 0105107021 hoặc 0105107021-001")}
        <label class="fld"><span>Hạn xử lý (ngày/tháng)</span><span class="dmbox"><input name="deadline" placeholder="dd/mm" inputmode="numeric" maxlength="8" autocomplete="off" aria-label="Hạn xử lý, ngày/tháng"><button type="button" class="dmcal" aria-label="Chọn ngày trên lịch"><i class="fa fa-calendar" aria-hidden="true"></i></button><input type="date" class="dmpick" tabindex="-1" aria-hidden="true"></span>${qdHtml('input[name="deadline"]')}</label>${IN("contact","Người liên hệ","Tên, số điện thoại")}
        ${IN("cargo","Hàng hoá / số lượng","VD: Máy móc, 25 kiện","text","full")}
        <label class="fld full"><span>Ghi chú / yêu cầu của khách</span><textarea name="summary" rows="2"></textarea></label></div>
      <div class="mrow"><span class="note err" data-e></span><button type="button" data-c>Huỷ bỏ</button><button class="primary" type="submit">Tạo job</button></div></form></div>`;
  document.body.appendChild(d);
  const f=d.querySelector("form");
  if(pre){const known1=S.jobs.some(j=>j.fwd===pre);f.querySelector(`[name="${known1?"fwd":"company"}"]`).value=pre}
  f.querySelector("[name=mst]").addEventListener("input",e=>{const fi=f.querySelector("[name=fwd]");if(fi.value.trim()&&!fi.dataset.auto)return;
    const F=mstFwds(mstPast({id:"",mst:e.target.value,shared:!mineOn(),createdBy:me()}));
    if(F.length===1){fi.value=F[0][0];fi.dataset.auto="1";fi.title="Tự nhận theo MST ("+F[0][1]+" lô cũ)"}else if(fi.dataset.auto){fi.value="";delete fi.dataset.auto;fi.title=""}});
  const chips=()=>{const hq=st.service&&st.service!=="VC",vc=st.service&&st.service!=="HQ";
    d.querySelector("#mj-chips").innerHTML=`<div class="row1"><b>Dịch vụ</b>${chips2("service",SERVICES,st.service,SVC_LB)}</div>
      ${hq?`<div class="row1"><b>Hàng</b>${chips2("hang",["Nhập khẩu","Xuất khẩu"],st.hang)}</div>`:""}
      ${vc?`<div class="row1"><b>Loại xe</b>${chips2("vehicle",VEHICLES,st.vehicle)}</div>`:""}`};
  chips();dmWire(d);
  {const ti=f.querySelector("[name=title]");ti.value=dmShow(TODAY())+" - ";if(qa)qaFill(f,st,qa,ti);if(qa)chips();setTimeout(()=>{ti.focus();ti.setSelectionRange(ti.value.length,ti.value.length)},30)}
  d.querySelector("#mj-chips").addEventListener("click",e=>{const b=e.target.closest("[data-set]");if(!b)return;e.preventDefault();e.stopPropagation();
    const k=b.dataset.set,v=b.dataset.v;st[k]=k==="service"&&st[k]===v?"":v;chips()});
  return new Promise(res=>{
    const esck=e=>{if(e.key==="Escape"){e.stopPropagation();done()}};
    const done=()=>{d.remove();document.removeEventListener("keydown",esck,true);res()};
    document.addEventListener("keydown",esck,true);
    d.querySelector("[data-c]").onclick=done;
    const toImg=(files,text)=>{done();openModal();if(files&&files.length)addFiles(files);if(text)setTimeout(()=>$("#rawtext")?.focus(),60)};
    const fin=d.querySelector('[data-mj="file"]');
    d.querySelector('[data-mj="img"]').onclick=()=>fin.click();
    fin.onchange=()=>{const fs=[...fin.files];if(fs.length)toImg(fs)};
    d.querySelector('[data-mj="text"]').onclick=()=>toImg(null,true);
    const tkf=d.querySelector('[data-mj="tkf"]'),toTk=fs=>{const ok=fs.filter(x=>TK_XL.test(x.name||""));if(!ok.length){toast("Chọn tệp tờ khai ECUS dạng Excel (ToKhaiHQ7N_… / ToKhaiHQ7X_… .xlsx / .xls).");return}done();(async()=>{for(const x of ok)await tkFromFile(null,x)})()};
    d.querySelector('[data-mj="tk"]').onclick=()=>tkf.click();
    tkf.onchange=()=>{const fs=[...tkf.files];tkf.value="";if(fs.length)toTk(fs)};
    d.addEventListener("dragover",e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes("Files"))e.preventDefault()});
    d.addEventListener("drop",e=>{const fs=[...(e.dataTransfer?.files||[])];if(!fs.length)return;e.preventDefault();e.stopPropagation();if(fs.some(x=>TK_XL.test(x.name||"")))toTk(fs);else toImg(fs.filter(x=>x.type&&x.type.startsWith("image/")))});
    d.addEventListener("paste",e=>{const fs=[...(e.clipboardData?.items||[])].filter(i=>i.kind==="file").map(i=>i.getAsFile()).filter(Boolean);if(fs.length){e.preventDefault();e.stopPropagation();toImg(fs)}});d.addEventListener("click",e=>{if(e.target===d)done()});
    f.onsubmit=async e=>{e.preventDefault();const v={};new FormData(f).forEach((x,k)=>v[k]=String(x).trim());
      if(!v.title.replace(/^\d{1,2}\/\d{1,2}\s*-?\s*/,"").trim()){fErr(f.querySelector("[name=title]"),"Chưa điền tiêu đề.");return}
      {const dl=dmParse(v.deadline);if(dl===null){fErr(f.querySelector("[name=deadline]"),"Hạn xử lý ghi dạng ngày/tháng, ví dụ 25/11.");return}v.deadline=dl}
      const sv=st.service,type=!sv?"Khác":sv==="VC"?"Vận chuyển":st.hang==="Xuất khẩu"?"Khai HQ xuất":"Khai HQ nhập";
      const data={title:v.title,fwd:v.fwd,company:v.company,type,source:"Điện thoại",tasks:sv?tplTasks(type):[],
        status:status||STAGES[0],bl:v.bl,cont:v.cont,tkNo:v.tkNo.replace(/\D/g,"").slice(0,12),mst:v.mst,deadline:v.deadline,contact:v.contact,cargo:v.cargo,summary:v.summary};
      if(sv){data.service=sv;if(sv!=="HQ")data.vehicle=st.vehicle}
      done();await createJob(data);{const nj=cur();if(nj&&sv){if(sv!=="VC")addFee(nj,FEE_HQ,"tờ khai",true);if(sv!=="HQ")addFee(nj,FEE_VC,isTruck(nj)?"chuyến":"cont");queueSave(nj);renderAll(true)}}toast(`Đã tạo ${cur()?.code}.${sv?"":" Chọn dịch vụ trong phiếu job."}`);
    };
    setTimeout(()=>f.querySelector("[name=title]").focus(),20);
  });
}
$("#btnManual").addEventListener("click",()=>manualJob());
$("#content").addEventListener("change",e=>{
  if(e.target.id==="kbGroup"){S.group=e.target.value;S.sel=null;renderAll(true);return}
  if(e.target.id==="kbSvc"){S.svc=e.target.value;S.sel=null;renderAll(true);return} /* 23/12/2026: ô này trước đây chọn xong không có tác dụng */
  const td=e.target.dataset.ptodo;
  /* tích xong: ô tô xanh, chữ gạch ngang, giữ 1,2 giây cho thấy "đã xong" rồi mới bớt khỏi danh sách; bấm nhầm thì Hoàn tác */
  const row=e.target.closest(".plan-task");if(row&&(td||e.target.dataset.ptask))row.classList.add("pdone");
  const later=fn=>setTimeout(fn,matchMedia("(prefers-reduced-motion: reduce)").matches?300:1200);
  if(td){const t=S.todos.find(x=>x.id===td);if(!t)return;const save=()=>saveDoc("todos/"+td,()=>{const b={...t};delete b.id;return b},0);t.done=true;t.doneAt=Date.now();save();later(()=>renderPlan($("#content")));
    toast("Đã xong: "+String(t.text||t.title||"việc").slice(0,60),{kind:"ok",act:"Hoàn tác",fn:()=>{t.done=false;delete t.doneAt;save();renderPlan($("#content"))}});return}
  const p=e.target.dataset.ptask;if(!p)return;const[id,i]=p.split(":");const j=S.jobs.find(x=>x.id===id);if(!j)return;const tk=j.tasks[+i];
  tk.done=true;queueSave(j);later(()=>{renderAll(S.sel===id)});
  toast("Đã xong: "+String(tk.text||tk.t||"việc").slice(0,60)+" · "+j.code,{kind:"ok",act:"Hoàn tác",fn:()=>{tk.done=false;queueSave(j);renderAll(S.sel===id)}});
});
$("#content").addEventListener("input",e=>{
  const sl=e.target.dataset.stall;if(sl){S.stall[sl]=Math.max(0,Math.round(num(e.target.value)));saveTpl();return}
  const t=e.target.dataset.tpl;if(!t)return;
  S.tpl[t]=e.target.value.split("\n").map(s=>s.trim()).filter((s,i,a)=>s&&a.findIndex(x=>normName(x)===normName(s))===i);saveTpl();renderDetail();
});
$("#prof").addEventListener("input",e=>{
  const f=e.target.dataset.p;if(!f||S.group==="__all")return;
  const p=partnerOf(S.group);p.name=S.group;p[f]=e.target.value;savePartner(S.group);
});
/* drag & drop on board */
let dragId=null;
$("#content").addEventListener("dragstart",e=>{const c=e.target.closest?.("[data-drag]");if(!c)return;if(!canEdit()){e.preventDefault();viewWarn();return}dragId=c.dataset.drag;c.classList.add("dragging");try{e.dataTransfer.setData("text/plain",dragId);e.dataTransfer.effectAllowed="move"}catch(_){}});
$("#content").addEventListener("dragend",e=>{dragId=null;e.target.closest?.("[data-drag]")?.classList.remove("dragging");document.querySelectorAll(".col.over").forEach(c=>c.classList.remove("over"))});
$("#content").addEventListener("dragover",e=>{const c=e.target.closest("[data-col]");if(!c||!dragId)return;e.preventDefault();document.querySelectorAll(".col.over").forEach(x=>x!==c&&x.classList.remove("over"));c.classList.add("over")});
$("#content").addEventListener("drop",e=>{const c=e.target.closest("[data-col]");if(!c||!dragId)return;e.preventDefault();
  const j=S.jobs.find(x=>x.id===dragId);dragId=null;if(!j||j.status===c.dataset.col){renderMain();return}
  moveAndRender(j,c.dataset.col,{drop:1})});

/* Quy trình trên điện thoại: giữ ngón tay lên thẻ ~0,4 giây (máy rung nhẹ) rồi kéo sang cột khác để chuyển bước */
(function(){let tm=0,drag=null,sx=0,sy=0,ghost=null,gw=null,lastCol=null,ox=0,oy=0,r0=null,edge=0,ex=0,ey=0,noClick=0;
  const kb=()=>document.querySelector(".kb");
  const start=(c)=>{if(!c.isConnected)return;const id=c.dataset.drag||c.dataset.open,j=S.jobs.find(x=>x.id===id);if(!j)return;
    drag={id,c,j};try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}
    r0=c.getBoundingClientRect();ox=sx-r0.left;oy=sy-r0.top;ghost=c.cloneNode(true);ghost.classList.add("kc-ghost");
    /* màu nền, viền của thẻ chỉ có trong .kb: bọc bản sao bằng một khung .kb để thẻ đang kéo giữ nguyên hình (23/12/2026) */
    gw=document.createElement("div");gw.className="kb kc-flyw";gw.setAttribute("aria-hidden","true");["data-drag","data-open","data-peek","draggable"].forEach(a=>ghost.removeAttribute(a));
    ghost.style.cssText=`position:fixed;left:${r0.left}px;top:${r0.top}px;width:${r0.width}px;margin:0;z-index:90;pointer-events:none;transform:scale(1.05) rotate(1.5deg)`;
    gw.appendChild(ghost);document.body.appendChild(gw);c.classList.add("dragging");document.body.classList.add("kb-touchdrag");const k=kb();if(k)k.style.scrollSnapType="none"};
  const loop=()=>{if(!drag)return;const k=kb();if(k&&edge)k.scrollLeft+=edge;if(edge)hover(ex,ey);requestAnimationFrame(loop)};
  const hover=(x,y)=>{const col=document.elementFromPoint(x,y)?.closest(".kb .col")||[...document.querySelectorAll(".kb .col")].find(c=>{const r=c.getBoundingClientRect();return x>=r.left-10&&x<=r.right+10&&r.right>0&&r.left<innerWidth});if(col!==lastCol){lastCol?.classList.remove("over");col?.classList.add("over");lastCol=col}};
  const move=(x,y)=>{ex=x;ey=y;ghost.style.transform=`translate(${x-ox-r0.left}px,${y-oy-r0.top}px) scale(1.05) rotate(1.5deg)`;
    const W=innerWidth;edge=x<44?-14:x>W-44?14:0;hover(x,y)};
  const clean=()=>{clearTimeout(tm);tm=0;if(!drag)return;gw?.remove();gw=null;ghost=null;drag.c.classList.remove("dragging");lastCol?.classList.remove("over");
    document.body.classList.remove("kb-touchdrag");const k=kb();if(k)k.style.scrollSnapType="";edge=0;noClick=Date.now()};
  document.addEventListener("touchstart",e=>{if(S.view!=="board"||e.touches.length!==1||drag||!canEdit())return;const c=e.target.closest(".kb .kc");
    if(!c||e.target.closest("button,a,input,select,textarea"))return;const t=e.touches[0];sx=t.clientX;sy=t.clientY;clearTimeout(tm);
    tm=setTimeout(()=>{tm=0;start(c);if(drag){move(sx,sy);requestAnimationFrame(loop)}},420)},{passive:true});
  document.addEventListener("touchmove",e=>{if(!drag){if(tm){const t=e.touches[0];if(Math.hypot(t.clientX-sx,t.clientY-sy)>8){clearTimeout(tm);tm=0}}return}
    e.preventDefault();const t=e.touches[0];move(t.clientX,t.clientY)},{passive:false});
  document.addEventListener("touchend",()=>{if(!drag){clearTimeout(tm);tm=0;return}const col=lastCol,j=drag.j;clean();drag=null;lastCol=null;
    if(col&&col.dataset.col&&col.dataset.col!==j.status)moveAndRender(j,col.dataset.col,{drop:1})},{passive:true});
  document.addEventListener("touchcancel",()=>{clean();drag=null;lastCol=null},{passive:true});
  document.addEventListener("contextmenu",e=>{if(drag||tm)e.preventDefault()});
  document.addEventListener("click",e=>{if(Date.now()-noClick<450&&e.target.closest(".kb")){e.preventDefault();e.stopPropagation()}},true)})();
/* ---------- events: detail ---------- */
const D=$("#detail");
/* Khách theo MST trên tờ khai: tên + địa chỉ đầy đủ theo đăng ký thuế (VietQR), lưu vào job để ra debit đúng tên */
function mstInfo(j){const ok=j.custName&&j.custMst&&j.custMst===String(j.mst||"").replace(/[^\d-]/g,"");if(!ok)return "";
  const bad=/ngừng|đóng|giải thể/i.test(j.custStatus||"");
  return `<div class="mstinfo${bad?" bad":""}">${svi("fac")}<div><b>${esc(j.custName)}</b>${j.custAddr?`<span>${esc(j.custAddr)}</span>`:""}${bad?`<span class="warn">${svi("warn")}${esc(j.custStatus)}</span>`:""}</div>
    ${slug(j.company||"")!==slug(j.custName)?`<button type="button" class="ghost sm" data-act="mstUseName" title="Đổi ô Công ty / chủ hàng thành tên đầy đủ này">Dùng làm tên công ty</button>`:""}</div>`}
async function mstFindJob(j,force,btn){const m=String(j.mst||"").replace(/[^\d-]/g,"");
  if(!mstOk(m)){if(force)toast("MST chưa đúng (10 hoặc 13 số) hoặc là cá nhân không có MST.");return}
  if(!force&&j.custMst===m&&j.custName)return;
  if(btn){btn.disabled=true;btn.innerHTML=svi("load","spin")+"Đang tra…"}
  try{const x=await mstLookup(m);const ch=j.custName!==x.name||j.custAddr!==x.addr||j.custMst!==m;
    j.custName=x.name;j.custAddr=x.addr;j.custStatus=x.status||"";j.custMst=m;if(ch)queueSave(j);
    if(cur()===j)renderDetail(true);
    if(force)toast(`Đã lấy theo MST ${m}: ${x.name}${/ngừng|đóng|giải thể/i.test(x.status||"")?" · ⚠ "+x.status:""}`)}
  catch(er){if(force)toast("Chưa tra được MST: "+(er.message||er))}
  finally{if(btn&&btn.isConnected){btn.disabled=false;btn.innerHTML=svi("search")+"Tra MST"}}}
D.addEventListener("change",e=>{if(e.target.dataset.f!=="mst")return;const j=cur();if(j)setTimeout(()=>{mstAutoNow(j);mstFindJob(j,false)},300)});
D.addEventListener("change",e=>{const t=e.target;if(t.dataset.f!=="tkNo")return;const j=cur();if(!j)return;
  const v=String(t.value).replace(/\D/g,"");if(/^\d{11}$/.test(v)){t.value=v+"0";j.tkNo=v+"0";queueSave(j);toast("Số tờ khai 11 số: đã thêm số 0 ở cuối (bản gốc). Bấm Kiểm tra trạng thái để dò lần sửa mới nhất.")}});
const LISTF=["vehicle","yard","cbm","title","fwd","company","deadline","priority","type","mode","pol","pod","debitAmount","debitCurrency","service","blocker","bl","cont","lane","deposit","tkNo","truck","carrier","cargo","demRate","lfd","doExp","det","emptyAt","cutoff"];
function syncStages(j){const b=D.querySelector("#stagebar");if(b)b.innerHTML=stagesHtml(j)}
D.addEventListener("input",e=>{
  if(e.target.id==="chatTxt"){const j=cur();if(j)S.chatDraft[j.id]=e.target.value;return}
  const j=cur();if(!j)return;const t=e.target,f=t.dataset.f;
  if(f){
    let v=t.type==="checkbox"?t.checked:t.value;
    if(f==="vat")v=num(v);
    if(f==="cost")v=roundMoney(num(String(v).replace(/[.,\s]/g,"")),"VND");
    if(f==="debitAmount")v=roundMoney(num(String(v).replace(/[.,\s]/g,"")),"VND");
    if(f==="demRate")v=roundMoney(num(String(v).replace(/[.,\s]/g,"")),"VND")||"";
    j[f]=v;
    if(f==="debitDate"&&v&&isOpen(j.status)&&stIdx(j.status)<stIdx("Nhập Ksmart")){setStatus(j,"Nhập Ksmart","auto","Điền ngày gửi debit");syncStages(j)}
    if(f==="paidDate"&&v&&isOpen(j.status)){if(needDeposit(j)&&!["Đã hoàn","Không có cược"].includes(j.deposit))toast("Đã ghi ngày trả. Lô có vận chuyển chưa hoàn cược nên chưa chuyển Hoàn thành.");else{setStatus(j,DONE,"auto","Điền ngày khách trả");renderDetail(true)}}
    if(f==="blocker"&&!t.dataset.logged){t.dataset.logged="1";t.addEventListener("change",()=>{logH(j,{kind:"blocker",note:j.blocker||"(đã gỡ)"});queueSave(j)},{once:true})}
    queueSave(j);
    if(LISTF.includes(f)||f==="debitDate"||f==="paidDate"){renderSide();renderMain()}
    if(f==="vat")renderTotals(j);
    if(f==="lane"&&j.lane)autoRule(j,"lane:"+j.lane);if(f==="type"||f==="service"||f==="vehicle"||f==="lane"||f==="deadline"){renderDetail(true)}
  }
  else if(t.dataset.t!==undefined){j.tasks[+t.dataset.t].text=t.value;queueSave(j)}
  else if(t.dataset.q){const[i,fl]=t.dataset.q.split(":");const q=j.quote[+i];
    q[fl]=(fl==="qty"||fl==="price"||fl==="net")?t.value.replace(/[^\d.,\-]/g,"").replace(/,(?=\d{1,2}$)/,".").replace(/,/g,""):t.value;
    queueSave(j);const a=D.querySelector(`[data-amt="${i}"]`);if(a)a.textContent=num(q.qty)*num(q.price)?fmt(num(q.qty)*num(q.price),q.currency):"";const na=D.querySelector(`[data-namt="${i}"]`);if(na)na.textContent=num(q.net)?fmt(num(q.qty)*num(q.net),q.currency):"";
    if(fl==="name"){const h=D.querySelector(`[data-hint="${i}"]`);if(h)h.innerHTML=hintHtml(q,j,+i)}
    renderTotals(j)}
});
D.addEventListener("toggle",e=>{if(e.target.id==="lotMore")S.lotMore=e.target.open},true);
D.addEventListener("change",e=>{
  const j=cur();if(!j)return;const t=e.target;
  if(t.dataset.tdone!==undefined){j.tasks[+t.dataset.tdone].done=t.checked;
    if(j.tasks.length&&j.tasks.every(x=>x.done)&&isOpen(j.status))toast("Xong hết việc. Chuyển giai đoạn tiếp theo nếu đã chốt.");
    queueSave(j);renderAll(true)}
});
D.addEventListener("keydown",e=>{
  if(e.target.id==="chatTxt"&&e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();const j=cur();if(j)chatSend(j);return}
  if(e.target.id==="t-new"&&e.key==="Enter"&&e.target.value.trim()){const j=cur();(j.tasks=j.tasks||[]).push({text:e.target.value.trim(),done:false});queueSave(j);renderAll(true);$("#t-new")?.focus()}
});
/* sửa một việc: bấm bút → ô nhập; Enter / bấm ra ngoài là xong; xoá hết chữ là bỏ việc */
function tEditEnd(){const k=S.tEdit;if(!k)return;S.tEdit=null;const [id,i]=k.split(":"),j=S.all.find(x=>x.id===id);
  if(j&&j.tasks&&j.tasks[+i]&&!String(j.tasks[+i].text||"").trim()){j.tasks.splice(+i,1);queueSave(j)}if(cur()===j)renderAll(true)}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-tedit]");if(!b)return;const j=cur();if(!j)return;
  S.tEdit=j.id+":"+b.dataset.tedit;renderDetail(true);const x=document.getElementById("t-"+b.dataset.tedit);if(x){x.focus();x.setSelectionRange(x.value.length,x.value.length)}});
D.addEventListener("keydown",e=>{if(e.target.dataset&&e.target.dataset.t!==undefined&&(e.key==="Enter"||e.key==="Escape")&&!e.isComposing){e.preventDefault();e.target.blur()}});
D.addEventListener("focusout",e=>{if(!(e.target.dataset&&e.target.dataset.t!==undefined))return;const k=S.tEdit;setTimeout(()=>{if(S.tEdit===k&&!document.activeElement?.closest(".task.ed"))tEditEnd()},180)});
/* ngày nghỉ lễ: đọc khi rời ô (không đọc giữa lúc đang gõ) */
/* Ngày nghỉ lễ, Tết + hạn nộp KTCN (12/12/2026): chủ sổ sửa trong Cài đặt (static-shim gọi sojobHoli vào ô #sj-holi) */
window.sojobHoli=el=>{if(!boss()||!S.loaded){el.textContent="Chỉ chủ sổ sửa được.";return}
  el.innerHTML=`<p>Những ngày này không tính vào số ngày trễ (giống Chủ nhật), và không gửi nhắc 8 giờ sáng. Mỗi dòng một ngày, hoặc một khoảng như <code>04/02/2027 - 10/02/2027</code>. Hạn lưu bãi, trả rỗng vẫn đếm đủ ngày vì hãng tàu tính phí cả ngày lễ.</p>
  <textarea id="holiTxt" rows="${Math.max(5,holiText().split("\n").length+1)}" placeholder="01/01/2027" aria-label="Ngày nghỉ lễ, Tết">${esc(holiText())}</textarea>
  <label class="fld ktcn-d"><span>Hạn nộp kết quả kiểm tra chuyên ngành sau khi mang hàng về bảo quản (ngày)</span><input id="ktcnD" type="number" min="1" max="120" step="1" inputmode="numeric" value="${esc(S.ktcnDays||30)}"></label>`;
  const t=el.querySelector("#holiTxt"),k=el.querySelector("#ktcnD");
  t.addEventListener("change",()=>{const o=holiParse(t.value);holiSet(o.L);saveTpl();t.value=holiText();renderAll();
    toast(o.bad.length?"Không hiểu dòng: "+o.bad.slice(0,3).join(", ")+". Các dòng khác đã lưu.":"Đã lưu "+o.L.length+" ngày nghỉ.",o.bad.length?{kind:"warn"}:{kind:"ok"})});
  k.addEventListener("change",()=>{const n=Math.round(num(k.value));if(n>=1&&n<=120){S.ktcnDays=n;saveTpl();renderAll();toast("Hạn nộp KTCN: "+n+" ngày",{kind:"ok"})}else k.value=S.ktcnDays||30})};
