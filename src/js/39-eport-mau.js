/* ===== Học cách làm của ePort Cảng Đà Nẵng (17/12/2026), giữ màu / chữ / bo góc kiểu macOS:
   1. hàng icon mốc trên thẻ lô (xám = chưa, xanh = xong, đỏ / cam = có vấn đề), rê chuột ra chú thích
   5. báo lỗi ngay dưới ô (chữ đỏ + ✕)
   6. bảng Báo cáo / Tổng hợp: cột số thứ tự, dòng đang chọn tô nền, thanh Tìm trong bảng + Làm mới ===== */

/* ---------- 1. hàng icon mốc ---------- */
function msList(j){const svc=svcOf(j),hq=svc!=="VC",vc=svc!=="HQ",L=[];
  if(hq){const tk=!!String(j.tkNo||"").trim(),tq=tqOk(j),ln=lnShow(j);
    L.push([tk?"ok":"",svi("file"),tk?"Đã có số tờ khai "+j.tkNo:"Chưa có số tờ khai","Tờ khai"]);
    L.push(tq?["ok",svi("shield"),"Đã thông quan"+(ln?" (luồng "+ln.toLowerCase()+")":""),"Thông quan"]:ln==="Đỏ"?["bad",svi("shield"),"Luồng đỏ, chưa thông quan","Luồng đỏ"]:ln==="Vàng"?["wa",svi("shield"),"Luồng vàng, chưa thông quan","Luồng vàng"]:["",svi("shield"),ln?"Luồng "+ln.toLowerCase()+", chưa thông quan":"Chưa thông quan",ln?"Luồng "+ln.toLowerCase():"Thông quan"]);
    L.push(j.mvAt?["ok",svi("barcode"),"Đã lấy mã vạch","Mã vạch"]:mvMissing(j)?["bad",svi("barcode"),"Đã thông quan, chưa lấy mã vạch","Chưa mã vạch"]:["",svi("barcode"),"Chưa lấy mã vạch","Mã vạch"])}
  if(vc){const ran=isOpen(j.status)?stIdx(j.status)>=stIdx("Đang vận chuyển"):true,cd=contDue(j),late=!ran&&cd&&cd.days<=0;
    L.push(ran?["ok",svi("vc"),"Xe đã chạy","Xe"]:late?["bad",svi("vc"),"Chưa có xe, "+cd.text,"Chưa có xe"]:["",svi("vc"),"Chưa điều xe","Xe"])}
  L.push(j.debitDate?["ok",svi("rcpt"),"Đã gửi debit "+dmShow(j.debitDate),"Debit"]:["",svi("rcpt"),"Chưa gửi debit","Debit"]);
  return L}
/* ---------- 5. báo lỗi ngay dưới ô ---------- */
function fErr(inp,msg){if(!inp)return;const lb=inp.closest(".fld")||inp.parentElement;if(!lb)return;let s=lb.querySelector(".fld-err");
  lb.classList.toggle("bad",!!msg);if(!msg){if(s)s.remove();inp.removeAttribute("aria-invalid");return}
  if(!s){s=document.createElement("small");s.className="fld-err";s.setAttribute("role","alert");lb.appendChild(s)}
  s.innerHTML=svi("xc")+esc(msg);inp.setAttribute("aria-invalid","true");inp.focus()}
/* ô Số tờ khai / MST trong hộp Tạo lô: kiểm tra như trong phiếu lô */
document.addEventListener("change",e=>{const t=e.target;if(!t.closest||!t.closest(".modal.ask"))return;
  if(t.name==="tkNo"||t.name==="mst"){const m=t.value.trim()?fldMsg(t.name,t.value,null):"";const lb=t.closest(".fld");if(!lb)return;
    lb.classList.toggle("bad",!!m);let s=lb.querySelector(".fld-err");if(!m){if(s)s.remove();return}
    if(!s){s=document.createElement("small");s.className="fld-err";s.setAttribute("role","status");lb.appendChild(s)}s.innerHTML=svi("xc")+esc(m)}
  else if(t.closest(".fld.bad")&&t.value.trim())fErr(t,"")},true);
document.addEventListener("input",e=>{const t=e.target;if(t.closest&&t.closest(".modal.ask")&&t.closest(".fld.bad")&&t.name!=="tkNo"&&t.name!=="mst"&&t.value.trim())fErr(t,"")},true);

/* ---------- 6. bảng: số thứ tự, dòng đang chọn, tìm trong bảng ---------- */
function rpEnhance(root){if(!root)return;root.querySelectorAll("table.rp-t:not([data-enh])").forEach(t=>{t.dataset.enh="1";
  const body=[...t.tBodies].flatMap(b=>[...b.rows]);if(!body.length)return;
  t.classList.add("rp-stt");
  if(t.tHead)[...t.tHead.rows].forEach((r,k)=>{const th=document.createElement("th");th.className="stt";th.textContent=k?"":"#";r.insertBefore(th,r.firstChild)});
  let n=0;body.forEach(r=>{const td=document.createElement("td");td.className="stt";if(r.cells.length>1||!r.cells[0]||!r.cells[0].colSpan||r.cells[0].colSpan<2){n++;td.textContent=n}r.insertBefore(td,r.firstChild)});
  if(t.tFoot)[...t.tFoot.rows].forEach(r=>{const td=document.createElement("td");td.className="stt";r.insertBefore(td,r.firstChild)});
  if(n>=6&&!t.closest(".rp-wrap")){const w=t.closest(".qwrap")||t;const bar=document.createElement("div");bar.className="rp-find";
    bar.innerHTML=`<span class="rp-q">${svi("search")}<input type="search" placeholder="Tìm trong bảng…" aria-label="Tìm trong bảng"></span><button type="button" class="ghost sm" data-rpref title="Tải lại số liệu">${svi("refresh")}Làm mới</button><span class="muted rp-n">${n} dòng</span>`;
    w.parentNode.insertBefore(bar,w);const q=bar.querySelector("input"),cnt=bar.querySelector(".rp-n");
    q.addEventListener("input",()=>{const v=normName(q.value);let k=0;body.forEach(r=>{const hit=!v||normName(r.textContent).includes(v);r.hidden=!hit;if(hit&&r.cells.length>1)k++});cnt.textContent=v?`${k} / ${n} dòng`:`${n} dòng`})}})}
document.addEventListener("click",e=>{const b=e.target.closest("[data-rpref]");if(b){renderAll(true);toast("Đã tải lại số liệu");return}
  const tr=e.target.closest("table.rp-stt tbody tr");if(!tr||e.target.closest("button,a,input,select"))return;
  const was=tr.classList.contains("sel");tr.closest("table").querySelectorAll("tr.sel").forEach(x=>x.classList.remove("sel"));if(!was)tr.classList.add("sel")});
try{new MutationObserver(()=>requestAnimationFrame(()=>rpEnhance(document.getElementById("content")))).observe(document.getElementById("content"),{childList:true,subtree:true})}catch(e){}
