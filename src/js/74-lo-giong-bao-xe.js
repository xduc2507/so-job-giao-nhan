/* ===== Việc nhỏ hằng ngày (18/12/2026, chủ sổ: "Làm cả 7 mục" sau bản chấm điểm 18/12) =====
   ★4 Tạo lô giống lô này: khách quen, hàng lặp lại. Chép khách, MST, FWD, loại hình, dịch vụ, cảng, hàng, nhà xe;
      bỏ trống mọi thứ của riêng chuyến đó (tờ khai, B/L, cont, ngày, hạn cont, tiền, ảnh, trao đổi).
   ★5 Chép tin cho nhà xe: một tin gọn dán Zalo tài xế / nhà xe (giờ lấy, nơi lấy, nơi giao, cont, hạn). Không có giá,
      không có mã lô Việc riêng. Tin ghim là lưu ý nội bộ: chỉ đi kèm khi người gửi tự tick (22/12).
   ★6 Báo cáo tháng: bấm "N job chưa nhập đủ NET" (hoặc "chưa có tiền debit" ở Việc riêng) ra danh sách, bấm dòng mở phiếu.
   ★7 Gửi tin có vẻ chứa mật khẩu / mã OTP / số CCCD: hỏi lại trước khi gửi. Không chặn số điện thoại, số tài khoản. */

/* ---------- ★4 Tạo lô giống lô này ---------- */
const CLONE_KEEP=["fwd","company","contact","mst","custName","source","type","service","mode","pol","pod","incoterm","cargo","vehicle","carrier","yard","demRate","coNeed","coForm"];
async function cloneJob(j){
  if(!j||j.kind==="vv")return;
  if(!canEdit()){viewWarn();return}
  if(spaceOn()&&isMine(j)!==mineOn()){toast("Lô này ở sổ khác. Mở đúng sổ rồi tạo lại.");return}
  const ok=await ask({title:"Tạo lô giống "+j.code,ok:"Tạo lô",
    text:"Chép sang lô mới: khách, MST, FWD, loại hình, dịch vụ, nơi lấy / giao, hàng, nhà xe. Để trống: số tờ khai, B/L, cont, ngày, hạn cont, tiền, ảnh, trao đổi."});
  if(!ok)return;
  const d={};CLONE_KEEP.forEach(k=>{const v=j[k];if(v!=null&&v!=="")d[k]=Array.isArray(v)?v.slice():v});
  d.title=String(j.title||"").replace(/^\s*\d{1,2}\/\d{1,2}\s*-\s*/,"").trim();
  d.cloneOf={id:j.id,code:j.code};
  const n=await createJob(d);
  logH(n,{kind:"note",note:"Tạo giống lô "+j.code});queueSave(n);
  renderAll(true);toast(`Đã tạo ${n.code} giống ${j.code}. Điền số tờ khai, B/L, cont cho chuyến này.`);
}

/* ---------- ★5 Chép tin cho nhà xe ---------- */
const xeWhen=p=>{if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(p||""))return "";const d=new Date(p.slice(0,10)+"T00:00:00"),th=["Chủ nhật","thứ Hai","thứ Ba","thứ Tư","thứ Năm","thứ Sáu","thứ Bảy"][d.getDay()];
  return `${p.slice(11,16)} ${th} ${dmShow(p.slice(0,10))}`};
function xeText(j){
  const xk=j.type==="Khai HQ xuất",truck=isTruck(j),L=[];
  let cn={size:"",nums:[]};try{cn=cnGet(j)}catch(e){}
  const nums=(cn.nums||[]).filter(Boolean),size=String(cn.size||"").trim();
  L.push(`Lô ${codeOut(j)||"hàng"}${custShort(j)?" · "+custShort(j):""}`);
  if(j.pickAt)L.push("Lấy hàng: "+xeWhen(j.pickAt));
  if(j.pol)L.push("Nơi lấy: "+j.pol);
  if(j.pod)L.push("Nơi giao: "+j.pod);
  if(truck){if(j.cont)L.push("Xe: "+String(j.cont).trim());if(j.cbm)L.push("Số khối: "+j.cbm+" m³")}
  else{if(size||nums.length)L.push("Cont: "+[size,nums.join(", ")].filter(Boolean).join(" · "));if(j.vehicle&&j.vehicle!=="Xe cont")L.push("Loại xe: "+j.vehicle)}
  if(j.bl)L.push((xk?"Booking / B/L: ":"B/L: ")+j.bl);
  if(j.cargo)L.push("Hàng: "+j.cargo);
  if(!truck){
    if(xk&&isYmd(j.cutoff))L.push("Cut-off: "+dmShow(j.cutoff));
    if(!xk&&isYmd(j.lfd))L.push("Hạn lưu bãi: "+dmShow(j.lfd));
    if(isYmd(j.det)&&!j.emptyAt)L.push("Trả rỗng trước "+dmShow(j.det)+(j.yard?" tại "+j.yard:""));
    else if(j.yard)L.push("Hạ rỗng: "+j.yard)}
  if(j.contact)L.push("Liên hệ: "+j.contact);
  if(j.truck)L.push("Xe đã báo: "+j.truck);
  return L.join("\n")}
const xePin=p=>"\nLưu ý: "+String(p.text||"").trim();
function xeOpen(j){if(!j)return;const d=document.createElement("div");d.className="modal ask bk";
  const miss=[!j.pickAt&&"giờ lấy",!j.pol&&"nơi lấy",!j.pod&&"nơi giao"].filter(Boolean),P=pinList(j);
  d.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="Tin cho nhà xe" style="max-width:520px;margin-top:10vh"><h2>Tin cho nhà xe · ${esc(j.code)}</h2>
    <label class="fld"><span>Sửa lại nếu cần rồi bấm Chép</span><textarea id="xeTx" rows="${Math.min(13,xeText(j).split("\n").length+(P.length||1))}">${esc(xeText(j))}</textarea></label>
    ${P.length?`<div class="xe-pins" role="group" aria-label="Thêm tin ghim vào tin nhà xe"><b>Thêm tin ghim (nhà xe sẽ đọc được)</b>${P.map((p,i)=>`<label><input type="checkbox" data-xep="${i}"><span>${esc(p.text)}</span></label>`).join("")}</div>`:""}
    <p class="muted bk-n">${miss.length?`Lô chưa có ${miss.join(", ")}: gõ thêm vào tin hoặc điền ở mục Vận chuyển. `:""}App không điền giá vào tin và không tự gửi: đọc lại, chép rồi dán vào Zalo nhà xe.</p>
    <div class="mrow"><span style="flex:1"></span><button type="button" data-xex>Đóng</button><button type="button" class="primary" data-xecp>${svi("copy")}Chép</button></div></div>`;
  document.body.appendChild(d);
  const esck=e=>{if(e.key==="Escape"){e.stopPropagation();close()}};const close=()=>{d.remove();document.removeEventListener("keydown",esck,true)};document.addEventListener("keydown",esck,true);
  d.addEventListener("change",e=>{const c=e.target.closest("[data-xep]");if(!c)return;const t=d.querySelector("#xeTx"),s=xePin(P[+c.dataset.xep]);
    if(c.checked)t.value=t.value.replace(/\s+$/,"")+s;else{const i=t.value.lastIndexOf(s);if(i>=0)t.value=t.value.slice(0,i)+t.value.slice(i+s.length)}
    t.scrollTop=t.scrollHeight});
  d.addEventListener("click",e=>{if(e.target===d||e.target.closest("[data-xex]"))return close();
    if(e.target.closest("[data-xecp]"))copyDlg(d.querySelector("#xeTx"),()=>{if(canEdit()){logH(j,{kind:"note",note:"Chép tin cho nhà xe"});queueSave(j)}close()})});
  setTimeout(()=>d.querySelector("[data-xecp]").focus(),20)}
const xeOn=j=>!!j&&j.kind!=="vv"&&svcOf(j)!=="HQ";
function xeBtn(j){return xeOn(j)?`<div class="acts xe-acts"><button type="button" class="ghost sm" data-act="xeMsg" title="Chép sẵn tin cho tài xế / nhà xe: giờ lấy, nơi lấy, nơi giao, cont, hạn. Dán Zalo">${svi("send")}Chép tin cho nhà xe</button></div>`:""}

/* nút trong phiếu (bắt trước bộ bắt chung, như nút Báo khách) */
document.addEventListener("click",e=>{const b=e.target.closest('[data-act="xeMsg"],[data-act="cloneJob"]');if(!b||!b.closest("#detail"))return;e.preventDefault();e.stopImmediatePropagation();
  const j=cur();if(!j)return;if(b.dataset.act==="xeMsg")xeOpen(j);else cloneJob(j)},true);

/* ---------- ★6 Báo cáo tháng: danh sách job còn thiếu ---------- */
S.rpMiss=false;
function rpMissHtml(r){if(!S.rpMiss)return "";
  const mine=SPACE==="mine",L=mine?r.R.filter(x=>!(num(x.j.debitAmount)>0)):r.R.filter(x=>x.noNet);
  const why=x=>{if(mine)return "chưa có tiền debit";const n=(x.j.quote||[]).filter(q=>!q.ch&&num(q.price)>0&&!(num(q.net)>0)).length;return n+" dòng phí chưa có NET"};
  return `<div class="rp-miss"><h3>${mine?"Job chưa có tiền debit":"Job chưa nhập đủ NET"} <span class="muted">(${L.length} job · bấm để mở phiếu)</span><button type="button" class="ghost sm" data-rpmiss>Thu gọn</button></h3>
    ${L.length?`<table class="rp-t"><tbody>${L.map(x=>`<tr><td><button type="button" class="sumlink" data-rpjob="${esc(x.j.id)}"><span class="mono">${esc(x.j.code)}</span> ${esc(String(x.j.title||"").slice(0,70))}</button></td><td>${esc(x.j.fwd||x.j.company||"")}</td><td class="muted">${esc(why(x))}</td></tr>`).join("")}</tbody></table>`:`<p class="muted">Không còn job nào thiếu.</p>`}</div>`}
document.addEventListener("click",e=>{if(S.view!=="report")return;
  const m=e.target.closest("[data-rpmiss]");if(m){e.preventDefault();S.rpMiss=!S.rpMiss;renderMain();return}
  const o=e.target.closest("[data-rpjob]");if(o){e.preventDefault();openJob(o.dataset.rpjob)}});

/* ---------- ★7 Tin có vẻ chứa mật khẩu ---------- */
/* Chỉ bắt khi có chữ báo hiệu ("mật khẩu:", "mk:", "pass:", "OTP 123456", "CCCD 0…"). Số điện thoại, số tài khoản, số tờ khai gửi bình thường. */
const SECRET_RE=[
  /(mật\s*khẩu|mat\s*khau|\bmk\b|\bpass(?:word|wd)?\b|\bpwd\b)(?:\s+[^\s:=]+){0,3}?\s*(?:[:=]|\s(?:là|la)(?=\s))\s*\S{3,}/i,
  /(mật\s*khẩu|mat\s*khau|password)(?:\s+\S+){0,2}?\s+(?:(?=\S*\d)(?=\S*[A-Za-z])\S{4,}|\d{4,})/i,
  /(\botp\b|mã\s*xác\s*(?:nhận|thực)|ma\s*xac\s*(?:nhan|thuc))\D{0,12}\d{4,8}\b/i,
  /(\bcccd\b|\bcmnd\b|căn\s*cước|can\s*cuoc)\D{0,15}\d{9,12}\b/i];
const secretLike=t=>SECRET_RE.some(r=>r.test(String(t||"")));
async function secretOk(text,where){if(!secretLike(text))return true;
  return !!(await ask({title:"Tin này có vẻ chứa mật khẩu hoặc mã bí mật",ok:"Vẫn gửi",danger:true,
    text:`${where} lưu lâu dài và ${where==="Chat chung"?"cả phòng":"mọi người xem lô"} đều đọc được. Mật khẩu, mã OTP, số CCCD nên nói trực tiếp hoặc nhắn riêng. Vẫn gửi?`}))}
