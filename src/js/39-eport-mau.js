/* ===== Học cách làm của ePort Cảng Đà Nẵng (17/12/2026), giữ màu / chữ / bo góc kiểu macOS:
   1. hàng icon mốc trên thẻ lô (xám = chưa, xanh = xong, đỏ / cam = có vấn đề), rê chuột ra chú thích
   2. thanh bước hình mũi tên ở đầu phiếu lô
   5. báo lỗi ngay dưới ô (chữ đỏ + ✕)
   6. bảng Báo cáo / Tổng hợp: cột số thứ tự, dòng đang chọn tô nền, thanh Tìm trong bảng + Làm mới ===== */
Object.assign(SVI,{
  shield:`<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>`,
  barcode:`<path d="M3 5v14"/><path d="M8 5v14"/><path d="M12 5v14"/><path d="M17 5v14"/><path d="M21 5v14"/>`,
  plus:`<path d="M5 12h14"/><path d="M12 5v14"/>`,
  send:`<path d="M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.64l-19 6.5a.5.5 0 0 0-.03.94l7.93 3.18a2 2 0 0 1 1.11 1.11z"/><path d="m21.85 2.15-10.94 10.94"/>`,
  print:`<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>`
});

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
function msRow(j,big){return `<span class="ms${big?" ms-big":""}" role="list" aria-label="Các mốc của lô">${msList(j).map(([c,ic,t,sh])=>`<i class="ms-i${c?" "+c:""}" role="listitem" title="${esc(t)}" aria-label="${esc(t)}">${ic}${big?`<em>${esc(sh)}</em>`:""}</i>`).join("")}</span>`}

/* ---------- 2. thanh bước hình mũi tên ---------- */
function stepBar(j){const [r,i]=jStepIdx(j),bad=j.status===FAIL;
  return `<div class="dsteps${bad?" bad":""}" role="list" aria-label="Các bước của lô: đang ở bước ${i+1} trên ${r.length}">${r.map((s,k)=>{const c=k<i?"past":k===i?"cur":"";
    return `<span class="dst ${c}" role="listitem" title="Bước ${k+1}: ${esc(s)}${k===i?" (đang làm)":k<i?" (đã qua)":""}"${k===i?' aria-current="step"':""}><b>${k<i?"✓":k+1}</b>${k===i?`<em>${esc(SHORT[s]||s)}</em>`:""}</span>`}).join("")}</div>`}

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

/* Giao diện ePort (Cài đặt → Giao diện): đổi nốt icon nét mảnh viết sẵn trong khung trang sang Font Awesome */
if(window.SJ_UI==="eport")[["#btnFind svg.svi","search"],["#fMine svg.svi","user"],["#btnSettings svg.svi","gear"]].forEach(([s,n])=>{const e=document.querySelector(s);if(e)e.outerHTML=svi(n)});

// ePort: icon Font Awesome đứng ngay trước chữ trần (vd. <i> Nhắc tôi) — CSS không phân biệt được với nút chỉ có icon,
// nên đánh dấu .sfa-t cho icon có chữ theo sau để chừa khoảng (luật trong tools/eport-goc.css).
(function(){
  if(!document.documentElement.classList.contains("th-eport")||typeof MutationObserver!=="function")return;
  let q=0;
  const pass=()=>{q=0;for(const i of document.querySelectorAll("i.sfa:not(.sfa-t):not(.sfa-n)")){let n=i.nextSibling;while(n&&n.nodeType===3&&!n.textContent.trim())n=n.nextSibling;
    i.classList.add(n&&(n.nodeType===3||n.nodeType===1&&n.tagName!=="I")&&(n.textContent||"").trim()?"sfa-t":"sfa-n")}};
  new MutationObserver(()=>{if(!q)q=requestAnimationFrame(pass)}).observe(document.documentElement,{childList:true,subtree:true});
  pass();
})();
