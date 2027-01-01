/* ---------- price memory ---------- */
function priceLines(filterKey){
  const out=[];
  S.jobs.forEach(j=>{if(filterKey&&groupKey(j)!==filterKey)return;
    const date=j.quoteSentAt||ymd(new Date(j.createdAt||Date.now()));
    (j.quote||[]).forEach(q=>{if(num(q.price)>0&&q.name)out.push({name:q.name,n:normName(q.name),price:num(q.price),currency:q.currency||"VND",unit:q.unit||"",date,code:j.code,id:j.id,key:groupKey(j),route:[j.pol,j.pod].filter(Boolean).join(" → "),mode:j.mode})})});
  return out.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
}
function lastPrice(name,key,exceptId){
  const n=normName(name);if(!n)return null;
  const all=priceLines().filter(x=>x.id!==exceptId&&x.n===n);
  return all.find(x=>x.key===key)||all[0]||null;
}
function hintHtml(q,j,i){
  const h=lastPrice(q.name,groupKey(j),j.id);
  if(!h)return `<span class="hint none">—</span>`;
  const same=h.key===groupKey(j);
  return `<button class="hint" data-act="useprice" data-i="${i}" title="${esc(h.key)} · ${esc(h.code)} · ${dmy(h.date)}">${fmt(h.price,h.currency)} ${h.currency}${same?"":" *"}</button>`;
}

/* ---------- render: side ---------- */
function visibleJobs(ignoreStatus){
  const q=normName(S.q);
  return S.jobs.filter(j=>{
    if(S.view!=="archive"&&S.view!=="list"&&isArch(j))return false;
    if(!ignoreStatus&&!S.fLate){if(S.fStatus==="open"&&!isOpen(j.status))return false;if(S.fStatus==="done"&&isOpen(j.status))return false}
    if(S.fLate){const st=lateState(j);if(!st||st==="ok")return false}
    if(S.group!=="__all"&&groupKey(j)!==S.group)return false;
    if(S.svc&&svcOf(j)!==S.svc)return false;
    if(S.who&&team()&&SPACE!=="mine"&&whoOf(j)!==S.who)return false;
    if(q){const h=normName([j.code,j.title,j.fwd,j.company,j.contact,j.refs,j.cargo,j.pol,j.pod,j.summary,j.mst,j.bl,j.cont,j.tkNo,j.truck,j.carrier,j.yard,j.blocker].join(" "));if(!h.includes(q))return false}
    return true;
  }).sort((a,b)=>{
    const pa=a.priority==="Gấp"?0:1,pb=b.priority==="Gấp"?0:1;
    const da=a.deadline||"9999",dbb=b.deadline||"9999";
    return (isOpen(b.status)-isOpen(a.status))||(da<dbb?-1:da>dbb?1:0)||(pa-pb)||(b.createdAt||0)-(a.createdAt||0);
  });
}
function renderSide(){
  const m=new Map();
  S.jobs.forEach(j=>{const k=groupKey(j);const o=m.get(k)||{open:0,all:0,companies:new Set()};o.all++;if(isOpen(j.status))o.open++;if(j.company&&j.fwd)o.companies.add(j.company);m.set(k,o)});
  const keys=[...m.keys()].sort((a,b)=>a===NOGROUP?1:b===NOGROUP?-1:m.get(b).open-m.get(a).open||a.localeCompare(b,"vi"));
  if(S.group!=="__all"&&!m.has(S.group))S.group="__all";
  const sb=$("#sideBtn");if(sb){const nm=S.group==="__all"?"Tất cả FWD / công ty":S.group;sb.innerHTML=`<span class="sb-l">FWD</span><b>${esc(nm)}</b><span class="sb-c">${gl("chev","d")}</span>`}
  $("#side").innerHTML=`<div class="side-h">FWD / Công ty<button class="side-x" data-sidex aria-label="Đóng">${gl("x")}</button></div>
    <button class="g ${S.group==="__all"?"on":""}" data-g="__all"><span>Tất cả</span><span class="n">${S.jobs.filter(j=>isOpen(j.status)).length}</span></button>`+
    keys.map(k=>`<button class="g ${S.group===k?"on":""}" data-g="${esc(k)}" title="${esc([...m.get(k).companies].join(", "))}"><span>${esc(k)}</span><span class="n">${m.get(k).open}</span></button>`).join("");
}

/* ---------- render: partner profile ---------- */
function renderProfile(force){
  const el=$("#prof");
  const show=S.group!=="__all"&&S.group!==NOGROUP&&(S.view==="list"||S.view==="board");
  el.hidden=!show;if(!show){el.dataset.k="";return}
  if(!force&&el.dataset.k===S.group&&el.contains(document.activeElement))return;
  el.dataset.k=S.group;
  const key=S.group,jobs=S.jobs.filter(j=>groupKey(j)===key),p=partnerOf(key);
  const open=jobs.filter(j=>isOpen(j.status)).length;
  const last=jobs.reduce((a,j)=>Math.max(a,j.createdAt||0),0);
  const debt={},paid={},yr=String(new Date().getFullYear());
  jobs.forEach(j=>{const c=j.debitCurrency||"VND",a=num(j.debitAmount);if(!a)return;
    if(j.status==="Nhập Ksmart")debt[c]=(debt[c]||0)+a;
    if(j.status===DONE&&(j.paidDate||"").startsWith(yr))paid[c]=(paid[c]||0)+a});
  const fails={};jobs.filter(j=>j.status===FAIL).forEach(j=>{const r=j.failReason||"Chưa ghi lý do";fails[r]=(fails[r]||0)+1});
  const money=o=>Object.keys(o).length?Object.entries(o).map(([c,v])=>`${fmt(v,c)} ${c}`).join("<br>"):"0";
  const quotes=jobs.filter(j=>j.quoteSentAt).length;
  const contacts=[...new Set(jobs.map(j=>j.contact).filter(Boolean))];
  const companies=[...new Set(jobs.map(j=>j.company).filter(c=>c&&c!==key))];
  const hist=priceLines(key);
  el.innerHTML=`<div class="prof">
    <div class="prof-h"><h2>${esc(key)}</h2><span>${jobs.length} job · lần gần nhất ${last?new Date(last).toLocaleDateString("vi-VN"):"—"}</span></div>
    <div class="stats">
      <div class="stat"><span>Job đang mở</span><b>${open}</b></div>
      <div class="stat${Object.keys(debt).length?" debt":""}"><span>Công nợ chờ thu</span><b>${money(debt)}</b></div>
      <div class="stat"><span>Đã thu năm ${yr}</span><b>${money(paid)}</b></div>
      <div class="stat"><span>Báo giá đã gửi</span><b>${quotes}</b></div>
    </div>
    <div class="grid3">
      <label class="fld"><span>Điện thoại / Zalo</span><input id="p-phone" data-p="phone" value="${esc(p.phone)}"></label>
      <label class="fld"><span>Email</span><input id="p-email" data-p="email" value="${esc(p.email)}"></label>
      <label class="fld"><span>Ghi chú (điều khoản, hạn thanh toán…)</span><input id="p-note" data-p="note" value="${esc(p.note)}"></label>
    </div>
    ${mineOn()?"":`<details class="pdb"${p.dbMst||p.dbName?" open":""}><summary>${svi("rcpt")}Thông tin xuất debit cho FWD này${p.dbMst?` · MST ${esc(p.dbMst)}`:""}</summary><div class="grid3">
      <label class="fld"><span>Tên xuất hoá đơn</span><input data-p="dbName" value="${esc(p.dbName||"")}" placeholder="Tên đầy đủ theo đăng ký thuế"></label>
      <label class="fld"><span>Mã số thuế</span><input data-p="dbMst" value="${esc(p.dbMst||"")}"></label>
      <label class="fld"><span>Email nhận debit</span><input data-p="dbEmail" value="${esc(p.dbEmail||"")}"></label>
      <label class="fld" style="grid-column:1/-1"><span>Địa chỉ</span><input data-p="dbAddr" value="${esc(p.dbAddr||"")}"></label></div>
      <p class="note" style="margin:6px 0 0">Tự lưu khi xuất debit cho FWD (bấm Tra MST trong khung Debit để lấy tên, địa chỉ theo đăng ký thuế).</p></details>`}
    ${Object.keys(fails).length?`<div class="chips"><span style="color:var(--muted)">Lô thất bại:</span>${Object.entries(fails).map(([r,n])=>`<span class="pill">${esc(r)}: ${n}</span>`).join("")}</div>`:""}
    ${contacts.length||companies.length?`<div class="chips">${contacts.length?`<span style="color:var(--muted)">Liên hệ:</span>${contacts.map(c=>`<span class="pill">${esc(c)}</span>`).join("")}`:""}${companies.length?`<span style="color:var(--muted)">Chủ hàng:</span>${companies.map(c=>`<span class="pill">${esc(c)}</span>`).join("")}`:""}</div>`:""}
    <details ${hist.length&&hist.length<=8?"open":""}><summary>Lịch sử giá đã báo (${hist.length})</summary>
      ${hist.length?`<div class="hwrap"><table class="h"><thead><tr><th>Ngày</th><th>Job</th><th>Hạng mục</th><th class="num">Đơn giá</th><th>Tuyến</th></tr></thead><tbody>
      ${hist.slice(0,40).map(h=>`<tr><td class="mono">${dmy(h.date)}</td><td class="mono"><a href="#" data-open="${h.id}">${esc(h.code)}</a></td><td>${esc(h.name)}</td><td class="num mono">${fmt(h.price,h.currency)} ${h.currency}${h.unit?"/"+esc(h.unit):""}</td><td>${esc([h.route,h.mode].filter(Boolean).join(" · "))}</td></tr>`).join("")}
      </tbody></table></div>`:`<p style="margin:6px 0 0;color:var(--muted);font-size:13px">Chưa có giá nào. Giá sẽ được ghi nhớ khi bạn điền đơn giá vào báo giá của job.</p>`}
    </details>
  </div>`;
}

/* ---------- render: main views ---------- */
const cDate=j=>{const d=new Date(j.createdAt||Date.now()),y=d.getFullYear()!==new Date().getFullYear();return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+(y?"/"+String(d.getFullYear()).slice(2):"")};
const cDateFull=j=>"Tạo "+new Date(j.createdAt||Date.now()).toLocaleString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
function jobRow(j){
  const done=(j.tasks||[]).filter(t=>t.done).length,all=(j.tasks||[]).length;
  const who=[j.fwd,j.company].filter(Boolean);
  const ll=lateLine(j);
  return `<div class="row ${S.sel===j.id?"on":""}${ll&&ll.cls!=="ok"?" late":""}" data-open="${j.id}" tabindex="0">
    <span class="code">${esc(j.code)}</span>
    <span class="t">${j.priority==="Gấp"?'<span class="urgent">GẤP · </span>':""}${esc(j.title||"(chưa có tiêu đề)")}</span>
    <span class="right">${cbadge(j)}${odState(j)==="none"?`<span class="pill odmiss">${svi("warn")}Quá hạn – thiếu lý do</span>`:odState(j)==="pend"?`<span class="pill wait">Lý do quá hạn chờ duyệt</span>`:""}${j.example?'<span class="ex">VÍ DỤ</span>':""}${j.coNeed==="Có"&&j.coStatus!=="Đã cấp"&&isOpen(j.status)?`<span class="pill wait">C/O ${esc(j.coStatus||"chưa xin")}</span>`:""}${j.blocker?`<span class="pill wait" title="${esc(j.blocker)}">Vướng: ${esc(j.blocker.slice(0,28))}</span>`:""}${isStalled(j)&&!isOverdue(j)&&!STRICT.includes(j.status)?`<span class="pill dl-over">Đứng yên ${stageDays(j)} ngày</span>`:""}<span class="pill svc">${svcTag(j)}</span>${dlPill(j.deadline,isOpen(j.status))}${stPill(j.status)}</span>
    <span class="meta">${who.map((w,i)=>`<span class="pill ${i===0?"fwd":""}">${esc(w)}</span>`).join("")}<span>${esc(j.type)}</span>${j.mode?`<span>· ${esc(j.mode)}</span>`:""}${j.pol||j.pod?`<span>· ${esc(j.pol||"?")} → ${esc(j.pod||"?")}</span>`:""}${all&&!team()?`<span>· việc ${done}/${all}</span>`:""}<span class="cd" title="${esc(cDateFull(j))}">· tạo ${cDate(j)}</span>${asgChip(j)}</span>
    ${ll?`<span class="lr ${ll.cls}" title="${esc(ll.text)}">${ll.cls?"":"<b>"}${esc(ll.text)}${ll.cls?"":"</b>"}</span>`:""}
  </div>`;
}
/* ---------- board (kiểu Base Workflow) ---------- */
const initials=s=>{const w=normName(s).replace(/[^a-z0-9 ]/g,"").split(" ").filter(x=>x&&!["cong","ty","cty","tnhh","co","ltd","jsc"].includes(x));return((w[0]||"?")[0]+((w[1]||"")[0]||"")).toUpperCase()};
const AV_H=[252,278,305,335,155,178,205,232],avColor=s=>`oklch(.5 .125 ${AV_H[[...String(s)].reduce((h,c)=>(h*31+c.codePointAt(0))>>>0,7)%8]})`; /* 23/12/2026: tám màu cùng độ sáng, chữ trắng trên nền đạt 5:1; không có đỏ, vàng để khỏi lẫn với thẻ trễ */
function timeTag(j){
  const k=dayDiff(j.deadline),open=isOpen(j.status);
  if(j.status===DONE)return j.paidDate?`<span class="tm">Thu ${dmy(j.paidDate)}</span>`:"";
  if(j.status===FAIL)return `<span class="tm">${esc(j.failReason||"Thất bại")}</span>`;
  if(open&&k!==null&&k<0)return `<span class="tm">Quá hạn ${-k} ngày</span>`;
  const d=stageDays(j);
  if(lateState(j))return `<span class="tm">Trễ ${lateDays(j)} ngày</span>`;
  if(isStalled(j))return `<span class="tm" title="Ngưỡng của bước này: ${num(S.stall[j.status])} ngày">Đứng yên ${d} ngày</span>`;
  if(open&&k===0)return `<span class="tm td">Hạn hôm nay</span>`;
  if(open&&k!==null)return `<span class="tm ok">Còn ${k} ngày</span>`;
  return d!==null?`<span class="tm" title="Số ngày nằm ở bước này">${d?d+" ngày ở bước này":"Mới chuyển"}</span>`:"";
}
/* thanh nổi ở đáy phiếu (phBar trong 74t-phieu-lo.js) */
document.addEventListener("click",e=>{const b=e.target.closest("[data-dbar]");if(!b)return;const a=b.dataset.dbar;
  if(a==="chat"){const t=phReveal("#chatTxt");if(t){phTo(t.closest(".ph-it"));setTimeout(()=>t.focus({preventScroll:true}),350)}return}
  if(a==="next"){const j=S.jobs.find(x=>x.id===b.dataset.nxId),nx=j&&isOpen(j.status)?nextStage(j):null;
    if(nx&&canEdit())ask({title:"Chuyển bước",text:`Chuyển ${j.code} sang bước “${nx}”?`,ok:"Chuyển"}).then(v=>{if(v)moveAndRender(j,nx)})}});
/* job đã Hoàn thành: chỉ giữ thông tin để tìm lại sau này; bấm "Xem đầy đủ" để mở phiếu như cũ */
S.detFull=new Set();
function doneSumHtml(j){
  const back=S.view==="team"?"Chat chung":S.view==="today"?"Hôm nay":S.view==="archive"?"Lưu trữ":"Quy trình";
  const doneAt=j.stageAt?new Date(j.stageAt).toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric"}):"";
  const money=num(j.debitAmount)?`${fmt(j.debitAmount,j.debitCurrency)} ${esc(j.debitCurrency||"VND")}`:"";
  const R=[["FWD / đại lý",j.fwd],["Khách hàng",j.company],["Dịch vụ",[svcTag(j),j.type].filter(Boolean).join(" · ")],["Số B/L",j.bl],["Số tờ khai",[j.tkNo,j.tkDate?"ngày "+(String(j.tkDate).includes("-")?dmy(j.tkDate):j.tkDate):""].filter(Boolean).join(" · ")],
    ["Cont / xe",j.cont],["Hàng hoá",j.cargo],["MST",j.mst],["Mã vạch",j.mvAt?"Đã lấy "+tkT(j.mvAt):""],["Debit",money?money+(j.debitDate?" · gửi "+dmy(j.debitDate):""):""],
    ["Thu tiền",j.paidDate?"Đã thu "+dmy(j.paidDate):money?`<b class="bad">Chưa thu</b>`:""]].filter(r=>r[1]);
  return `<div class="d dsum"><div class="d-head">
    <div class="l1"><button class="back" data-act="close">← ${back}</button></div>
    <div class="ds-top"><span class="mono jcode">${esc(j.code||"")}</span><span class="pill ds-ok">${svi("okc")}Hoàn thành${doneAt?" "+doneAt:""}</span></div>
    <h2 class="ds-title">${esc(j.title||"(chưa có tiêu đề)")}</h2></div>
    <dl class="ds-grid">${R.map(([k,v])=>`<div><dt>${k}</dt><dd>${k==="Thu tiền"?v:esc(v)}</dd></div>`).join("")}</dl>
    ${treoRow(j)}${tkTimeline(j,true)}
    ${odOn()&&j.od&&j.od.id?`<a class="ds-od" href="${esc(j.od.url||"#")}" target="_blank" rel="noopener">${svi("folder")}<span>${esc(j.od.path||j.od.name||"Thư mục OneDrive")}</span></a>`:""}
    <div class="ds-acts"><button class="ghost" data-dfull="${esc(j.id)}">Xem đầy đủ</button><button class="ghost" data-act="copyBrief">Copy tóm tắt</button><button class="ghost" data-act="custMsg">${svi("send")}Báo khách</button></div>
    <p class="muted ds-note">Job đã xong nên chỉ hiện thông tin chính để tra lại. Bấm “Xem đầy đủ” để xem trao đổi, báo giá, lịch sử hoặc mở lại job.</p></div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-dfull]");if(!b)return;S.detFull.add(b.dataset.dfull);renderDetail(true)});
const KG_LS="sojob.kgon";
S.kgon=(()=>{try{return localStorage.getItem(KG_LS)!=="0"}catch(e){return true}})(); // mặc định thẻ gọn
/* tên khách trên thẻ gọn: bỏ "Công ty TNHH…", chữ in hoa đổi thành chữ thường viết hoa đầu từ; tiêu đề đã có tên khách thì không ghi lại */
function cardCo(j){const c=String(j.company||"").trim();if(!c||c===groupKey(j))return "";
  let s=c.replace(/^\s*(công ty|cty)\s+((tnhh|cổ phần|cp)\s+)?((mtv|một thành viên)\s+)?/i,"").replace(/\s+(co\.?,?\s*ltd\.?|jsc|corp\.?|company limited)$/i,"").trim()||c;
  if(s===s.toUpperCase()&&/[A-ZĐ]/.test(s))s=s.toLowerCase().replace(/(^|[\s\-(\/])(\S)/g,(m,a,b)=>a+b.toUpperCase());
  const n=x=>normName(x).replace(/[^a-z0-9]/g,"");if(n(s).length>=3&&n(j.title||"").includes(n(s)))return "";return s}
/* 23/12/2026 (bản 23b): thẻ Gọn xếp lại. Dòng đầu: GẤP, dịch vụ, FWD, số ngày ở bước; rồi tên lô; số cont và tờ khai; dòng cảnh báo (trễ, vướng mắc);
   chứng từ còn thiếu; mốc đã xong hoặc cần để ý (mốc chưa tới thì không vẽ nữa); cuối thẻ: người phụ trách, hạn cont, nút Sang bước kế */
function kgMs(j,ok){const L=msList(j).filter(m=>ok?m[0]==="ok"&&m[3]!=="Tờ khai":m[0]&&m[0]!=="ok");if(!L.length)return "";
  return `<span class="${ok?"kg-ok":"kg-ms"}" role="list" aria-label="${ok?"Mốc đã xong":"Mốc cần để ý"}">${L.map(([c,ic,t,sh])=>`<i class="kg-m ${c}" role="listitem" title="${esc(t)}" aria-label="${esc(t)}">${ic}${ok?"":`<em>${esc(sh)}</em>`}</i>`).join("")}</span>`}
function kgWho(j){if(!asgChip(j,true))return "";const w=whoOf(j),n=whoName(w);
  return `<span class="kg-who${w===me()?" me":""}" title="Phụ trách: ${esc(n)}"><i style="background:${avColor(w)}" aria-hidden="true">${esc((nmClean(n)||"?").slice(0,1).toUpperCase())}</i><span>${esc(nmClean(n)||n)}</span></span>`}
/* thẻ đỏ (Gọn và Đủ như nhau): trễ bước, quá hạn, hoặc hạn cont gần nhất đã quá */
const jDo=j=>isLate(j)||isOverdue(j)||(dueNext(j)||{}).cls==="bad";
function kanbanCardG(j){
  const svc=svcOf(j),ll=lateLine(j),dn=dueNext(j),late=isLate(j),nx=canEdit()?nextStage(j):null,who=groupKey(j);
  const lv=lnShow(j),ln=lv==="Xanh"?"g":lv==="Vàng"?"y":lv==="Đỏ"?"r":"0",nx2=tkX(j).length,A2=nx2?tkAgg(j):null;
  const l2=[j.cont?`<span title="${isTruck(j)?"Xe / tải trọng":"Số cont"}">${esc(j.cont)}</span>`:"",
    j.tkNo?`<span class="kg-tk"><span class="mono" title="${nx2?esc(tkAllNos(j).join(", ")):"Số tờ khai"}">TK ${esc(j.tkNo)}</span>${nx2?`<b class="kg-tkn${A2&&A2.nGo===A2.n?" ok":""}" title="Lô ${nx2+1} tờ khai: ${A2?A2.nGo:0} tờ được đi">${A2?A2.nGo:0}/${nx2+1} TK</b>`:""}${kgMs(j,true)}</span>`:kgMs(j,true)].filter(Boolean).join("");
  /* thời gian: đang trễ / quá hạn thì nói ở dòng cảnh báo, bình thường thì đứng ở góc phải dòng đầu */
  const tt=timeTag(j).replace(/<[^>]*>/g,"").replace(/^Mới chuyển$/,"").replace(/ ngày ở bước này$/," ngày"),hot=/^(Trễ|Quá hạn|Đứng yên|Hạn hôm nay)/.test(tt),own=!hot&&/^\d/.test(tt);
  const w0=j.returnNote&&isOpen(j.status)?"↩ "+j.returnNote:j.blocker&&isOpen(j.status)?j.blocker:ll&&!ll.cls?"chưa ghi lý do":"",warn=[hot?tt:"",w0].filter(Boolean).join(hot&&w0==="chưa ghi lý do"?", ":" · ");
  const red=jDo(j),coS=cardCo(j);
  return `<div class="kc kg ln-${ln}${j.priority==="Gấp"?" gp":""}${late?" lt":""}${red?" rd":""}${S.sel===j.id?" on":""}${S.bulkOn&&S.bulk.has(j.id)?" bsel":""}" draggable="true" data-drag="${j.id}" data-open="${j.id}" data-peek="${j.id}">${cbadge(j,"corner")}
    <button class="mn" data-kmenu="${j.id}" aria-label="Thao tác với job ${esc(j.code)}">${gl("more")}</button>
    <span class="kg-1">${j.priority==="Gấp"?'<em class="kg-u">GẤP</em>':""}<b class="sv">${svcTag(j)}</b><span class="who" title="${esc([j.fwd,j.company].filter(Boolean).join(" · ")||who)}">${esc(who)}${coS?`<i class="co"> · ${esc(coS)}</i>`:""}</span>${tt&&!hot?`<span class="tm"${own?' title="Số ngày nằm ở bước này"':""}>${tt}</span>`:""}</span>
    <span class="t" title="${esc(j.title||"")}">${esc(j.title||"(chưa có tiêu đề)")}</span>
    ${l2?`<span class="kg-2">${l2}</span>`:""}
    ${warn?`<span class="kg-wr" title="${esc([warn,ll&&ll.cls?ll.text:""].filter(Boolean).join(" · "))}">${svi("warn")}<span>${esc(warn)}</span></span>`:""}
    ${ctHas(j)?`<span class="kg-ct" title="Khách còn thiếu: ${esc(ctNames(j).join(", "))}${ctDays(j)?`, đã chờ ${ctDays(j)} ngày`:""}">${svi("file")}<span>${esc(ctShort(j))}${ctDays(j)?` · ${ctDays(j)} ngày`:""}</span></span>`:""}
    ${kgMs(j)}
    <span class="kg-3"><span class="kg-l">${kgWho(j)}${dn?`<span class="due-l ${dn.cls}" title="${dn.k==="ktcn"?"":"Hạn cont gần nhất: "}${esc(dn.text)}${dn.fee?" · ước "+feeShort(dn.fee)+" phí lưu ("+contN(j)+" cont × "+fmt(num(j.demRate),"VND")+" đ/ngày)":""}">${svi("alarm")}${esc(dn.short.replace(/^(Lưu bãi|Trả rỗng|Cut-off|Hạn lệnh) /,(m,a)=>({"Lưu bãi":"LB ","Trả rỗng":"TR ","Cut-off":"CO ","Hạn lệnh":"HL "})[a]))}${dn.fee?` <b class="due-fee">≈${esc(feeShort(dn.fee).replace(" triệu","tr").replace(" nghìn","k"))}</b>`:""}</span>`:""}</span>${nx?`<button type="button" class="kn" data-knext="${esc(j.id)}" title="Chuyển sang ${esc(nx)}" aria-label="Chuyển ${esc(j.code)} sang bước ${esc(nx)}"><i class="kn-d kd${stIdx(nx)}" aria-hidden="true"></i>Sang ${esc(SHORT[nx]||nx)} ${svi("right")}</button>`:""}</span>
  </div>`}
function kanbanCard(j){
  if(S.kgon&&j.status!==DONE)return kanbanCardG(j);
  if(j.status===DONE)return `<div class="kc kc-done${S.sel===j.id?" on":""}${S.bulkOn&&S.bulk.has(j.id)?" bsel":""}" draggable="true" data-drag="${j.id}" data-open="${j.id}">${cbadge(j,"corner")}
    <button class="mn" data-kmenu="${j.id}" aria-label="Thao tác với job ${esc(j.code)}">${gl("more")}</button>
    <span class="t" title="${esc(j.title||"")}">${esc(j.title||"(chưa có tiêu đề)")}</span>
    <span class="kd-l">${[esc(j.code||""),j.company?esc(j.company):"",j.bl?"B/L "+esc(j.bl):"",j.tkNo?"TK "+esc(j.tkNo):""].filter(Boolean).join(" · ")}</span></div>`;
  const done=(j.tasks||[]).filter(t=>t.done).length,all=(j.tasks||[]).length,who=groupKey(j),svc=svcOf(j),coS=cardCo(j);
  const desc=j.pol||j.pod?`${j.pol||"?"} → ${j.pod||"?"}`:""; // chỉ giữ tuyến: thẻ gọn, xem được nhiều job
  const tags=[j.code?`<span class="kcode mono" title="Mã job">${esc(j.code)}</span>`:"",odState(j)==="none"?'<span class="odm">Thiếu lý do</span>':"",`<span class="sv sv-${svc==="HQ"?"hq":svc==="VC"?"vc":"both"}">${svcTag(j)}</span>`,j.priority==="Gấp"?'<span class="u">GẤP</span>':"",
    j.bl?`<span title="Số B/L">${esc(j.bl)}</span>`:"",j.tkNo?`<span class="mono" title="${esc(tkAllNos(j).join(", "))}">TK ${esc(j.tkNo)}${tkX(j).length?" +"+tkX(j).length:""}</span>`:"",hasVC(j)&&isTruck(j)?'<span>Xe tải</span>':"",hasVC(j)&&isTruck(j)&&j.cbm?`<span title="Số khối">${esc(j.cbm)} m³</span>`:"",hasVC(j)&&!isTruck(j)&&j.yard?`<span title="Bãi hạ cont">Hạ: ${esc(j.yard)}</span>`:"",j.cont?`<span title="${isTruck(j)?"Xe / tải trọng":"Số cont"}">${esc(j.cont)}</span>`:"",
    lnShow(j)?`<span class="ln ln-${lnShow(j)==="Xanh"?"g":lnShow(j)==="Vàng"?"y":"r"}">Luồng ${esc(lnShow(j))}</span>`:"",
    depositPending(j)?'<span class="w">Chưa hoàn cược</span>':"",mvMissing(j)?'<span class="w" title="Tờ khai đã thông quan, chưa lấy mã vạch">Chưa lấy MV</span>':"",ctHas(j)?`<span class="w" title="Khách còn thiếu: ${esc(ctNames(j).join(", "))}">${esc(ctShort(j))}</span>`:"",j.coNeed==="Có"&&j.coStatus!=="Đã cấp"&&isOpen(j.status)?`<span class="w" title="C/O form ${esc(j.coForm||"?")}">C/O ${esc(j.coStatus||"chưa xin")}</span>`:"",
    num(j.debitAmount)&&stIdx(j.status)>=stIdx("Bảng kê / debit")?`<span class="mono">${fmt(j.debitAmount,j.debitCurrency)} ${esc(j.debitCurrency||"VND")}</span>`:"",j.example?'<span>VÍ DỤ</span>':"",`<span class="cd" title="${esc(cDateFull(j))}">${cDate(j)}</span>`].join("");
  return `<div class="kc${S.sel===j.id?" on":""}${S.bulkOn&&S.bulk.has(j.id)?" bsel":""}${jDo(j)?" over":""}${j.priority==="Gấp"?" urg":""}" draggable="true" data-drag="${j.id}" data-open="${j.id}">${cbadge(j,"corner")}
    <button class="mn" data-kmenu="${j.id}" aria-label="Thao tác với job ${esc(j.code)}">${gl("more")}</button>
    <span class="t" title="${esc(j.title||"")}">${esc(j.title||"(chưa có tiêu đề)")}</span>
    ${desc?`<span class="ds">${esc(desc)}</span>`:""}
    <span class="tg">${tags}</span>
    ${j.returnNote&&isOpen(j.status)?`<span class="note-r" title="${esc(j.returnNote)}">↩ Trả về: ${esc(j.returnNote)}</span>`:""}
    ${(ll=>ll?`<span class="note-l ${ll.cls}" title="${esc(ll.text)}">${esc(ll.text)}</span>`:"")(lateLine(j))}
    ${(dn=>dn?`<span class="due-l ${dn.cls}" title="Hạn cont gần nhất: ${esc(dn.text)}">${svi("alarm")}${esc(dn.short)}</span>`:"")(dueNext(j))}
    ${j.blocker&&isOpen(j.status)&&!(lateState(j)&&j.lateAck&&j.blocker===j.lateAck.reason)?`<span class="note-b" title="${esc(j.blocker)}">${svi("warn")}${esc(j.blocker)}</span>`:""}
    ${all&&!team()?`<span class="pg" title="Việc xong ${done}/${all}"><i style="width:${Math.round(done/all*100)}%"></i></span>`:""}
    <span class="ft"><span class="av" style="background:${avColor(who)}" aria-hidden="true">${esc(initials(who))}</span><span class="who" title="${esc([j.fwd,j.company].filter(Boolean).join(" · ")||who)}">${esc(who)}${coS?`<i class="co"> · ${esc(coS)}</i>`:""}</span></span>
    <span class="asgl">${asgChip(j,true)}${timeTag(j)}${canEdit()&&nextStage(j)?`<button type="button" class="kn" data-knext="${esc(j.id)}" title="Chuyển sang ${esc(nextStage(j))}" aria-label="Chuyển ${esc(j.code)} sang bước ${esc(nextStage(j))}"><i class="kn-d kd${stIdx(nextStage(j))}" aria-hidden="true"></i>Sang ${esc(SHORT[nextStage(j)]||nextStage(j))} ${svi("right")}</button>`:""}</span>
  </div>`;
}
const COLNAME={[DONE]:"Hoàn thành (Done)"};
/* Vẽ lại từng phần: so cây DOM mới với cây đang hiện, chỉ thay chỗ khác nhau (giữ vị trí cuộn trong cột, ô đang gõ, nút đang focus) */
const mKey=n=>n.nodeType===1?(n.id||n.getAttribute("data-id")||n.getAttribute("data-col")||n.getAttribute("data-drag")||""):"";
function morphKids(from,to){
  let a=from.firstChild,b=to.firstChild;
  while(b){const nb=b.nextSibling;
    if(!a){from.appendChild(b);b=nb;continue}
    if(a.nodeType===b.nodeType&&a.nodeName===b.nodeName&&mKey(a)===mKey(b)){
      if(a.nodeType===1)morphEl(a,b);else if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;
      a=a.nextSibling}
    else{const na=a.nextSibling;from.replaceChild(b,a);a=na}
    b=nb}
  while(a){const na=a.nextSibling;from.removeChild(a);a=na}}
function morphEl(a,b){
  if(a.isEqualNode(b))return;
  for(const at of [...a.attributes])if(!b.hasAttribute(at.name))a.removeAttribute(at.name);
  for(const at of b.attributes)if(a.getAttribute(at.name)!==at.value)a.setAttribute(at.name,at.value);
  if(a.hasAttribute("data-keep"))return; // chỗ giữ nút có sẵn (Việc của tôi / Mọi người): không vẽ lại ruột
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(a.nodeName)&&document.activeElement!==a){
    if(a.nodeName==="SELECT"){morphKids(a,b);const o=b.querySelector("option[selected]");a.value=o?o.value:(b.options[0]?.value??"")}
    else if(a.type==="checkbox"||a.type==="radio")a.checked=b.hasAttribute("checked");
    else a.value=b.nodeName==="TEXTAREA"?b.textContent:(b.getAttribute("value")??"");
    if(a.nodeName==="SELECT")return}
  morphKids(a,b)}
function morphHTML(el,html){const t=document.createElement(el.nodeName);t.innerHTML=html;morphKids(el,t)}
function renderBoard(el){
  const all=visibleJobs(true);
  const groups=[...new Set(S.jobs.map(groupKey))].sort((a,b)=>a.localeCompare(b,"vi"));
  const open=all.filter(j=>isOpen(j.status)),late=open.filter(isLate).length,blk=open.filter(j=>j.blocker).length;
  const shown=S.svc?ROUTES[S.svc].map(i=>STAGES[i]):STAGES;
  const nf=(S.group!=="__all"?1:0)+(S.svc?1:0);
  const cols=shown.map((st,si)=>{
    const ci=stIdx(st),cz=shown[si+1]?" to"+stIdx(shown[si+1]):" tz"; /* toN = màu của bước kế, để vạch tuyến ở đầu cột chuyển màu dần sang cột sau */
    let arr=all.filter(j=>j.status===st);
    const n=arr.length;
    if(!isOpen(st))arr=arr.sort((a,b)=>(b.stageAt||0)-(a.stageAt||0)).slice(0,20);
    else arr.sort((a,b)=>(isLate(b)-isLate(a))||((b.priority==="Gấp")-(a.priority==="Gấp"))||(a.stageAt||0)-(b.stageAt||0));
    const lt=arr.filter(isLate).length,qh=!lt&&isOpen(st)?arr.filter(j=>(dueNext(j)||{}).cls==="bad").length:0,lim=num(S.stall[st]);
    const sub=!isOpen(st)&&n>arr.length?`<span class="col-het">Đang hiện ${arr.length} lô mới nhất trong ${n} lô</span>`:"";
    const cwn=kbColWs()[st];
    const thin=!n&&isOpen(st)&&!kbMob()?(S.kbOpen&&S.kbOpen.has(st)?" cempty open":" cempty"):"";
    return `<div class="col c${ci}${cz}${cwn?" cw-own":""}${thin}" data-col="${esc(st)}"${thin?` title="${esc(COLNAME[st]||st)}: chưa có job · bấm để mở"`:""}${cwn?` style="--cw:${cwn}px"`:""}><div class="col-h"${lim&&isOpen(st)?` title="${n} job · quá ${lim} ngày ở bước này là trễ"`:""}><span class="nm"><span class="nm-t">${esc(COLNAME[st]||st)}</span><span class="nm-p">Bước ${si+1}/${shown.length}</span><span class="nm-s">${esc(SHORT[st]||st)}</span> <span class="nr">${isOpen(st)?`<span class="sjg-slot sjg-root" data-sjg="addcol" data-st="${esc(st)}" data-keep></span><button class="add" data-addcol="${esc(st)}" title="Tạo job ở cột “${esc(st)}”" aria-label="Tạo job ở cột ${esc(st)}">+</button>`:""}<span class="n">${n}</span>${isOpen(st)&&lt?`<span class="n-lt">${lt}<i>\u00a0trễ</i></span>`:qh?`<span class="n-lt" title="${qh} lô có hạn cont đã quá, xem nhãn trắng trên thẻ">${qh}<i>\u00a0quá hạn</i></span>`:""}</span></span>${st===DONE?archBtn():""}</div>
      <div class="col-b">${arr.map(kanbanCard).join("")||`<span class="none">${!kbMob()?"Kéo thẻ vào đây":S.fLate||S.q||nf?"Không có lô khớp bộ lọc ở bước này":"Chưa có lô ở bước này"}</span>`}${sub}</div><span class="col-rz" title="Kéo để đổi độ rộng riêng cột này · bấm đúp: về độ rộng chung" aria-hidden="true"></span></div>`;
  }).join("");
  const lc=S.fLate?{none:0,pend:0}:lateCounts(),kst=(n,t,x)=>`<${x?"button type=\"button\"":"span"} class="kst${x&&x.c?" "+x.c:""}"${x&&x.a?" "+x.a:""}><b>${n}</b>${t}</${x?"button":"span"}>`;
  const kpi=`<span class="ksts" role="group" aria-label="Tóm tắt">${kst(open.length,"lô đang làm")}${late?kst(late,"trễ "+gl("chev","d"),{c:"bad"+(S.latePrev!=null&&S.latePrevK===S.group+"|"+S.svc+"|"+SPACE&&late>S.latePrev?" sym-wiggle":""),a:'data-kbsum="late" aria-haspopup="true"'}):""}${blk?kst(blk,"có vướng mắc "+gl("chev","d"),{a:'data-kbsum="blk" aria-haspopup="true"'}):""}</span>${lc.none||lc.pend?`<button type="button" class="kst-late" data-late="on" title="Xem các job trễ bước">${svi("warn")}${[lc.none?`${lc.none} trễ bước chưa ghi lý do`:"",lc.pend?(boss()?`${lc.pend} lý do chờ duyệt`:`${lc.pend} lý do chờ chủ sổ duyệt`):""].filter(Boolean).join(" · ")}</button>`:""}`;
  S.latePrev=late;S.latePrevK=S.group+"|"+S.svc+"|"+SPACE; // ô Job trễ lắc icon khi số trễ tăng (cùng bộ lọc)
  const _ph=innerWidth<=780,_bh=`${_ph?"":'<div class="kb-head">'+tdBoardStrip()}<div class="kb-bar${_ph?" kb-bar-td":""}">${_ph?tdBoardStrip(true):""}<span class="sjg-slot sjg-root" data-sjg="kbtools" data-keep></span><button type="button" class="sm kb-fbtn${nf?" on":""}" data-kbf aria-expanded="${!!S.kbF}"><i class="fa fa-filter" aria-hidden="true"></i> Lọc${nf?` (${nf})`:""} ${gl("chev",S.kbF?"u":"d")}</button><span class="chips2 kg-sw" role="group" aria-label="Kiểu thẻ"><button type="button" data-kgon="1" class="${S.kgon?"on":""}" aria-pressed="${S.kgon}" title="Thẻ gọn: thấy nhiều lô hơn">Gọn</button><button type="button" data-kgon="0" class="${S.kgon?"":"on"}" aria-pressed="${!S.kgon}" title="Thẻ đủ: hiện mọi nhãn">Đủ</button></span>
    ${kpi}<span class="sjg-slot sjg-root" data-sjg="who" data-keep></span><span class="kb-who" data-keep></span>
    <div class="kb-f"${S.kbF?"":" hidden"}><select id="kbGroup" aria-label="Lọc theo FWD / công ty"><option value="__all">Tất cả FWD / cty (${S.jobs.length})</option>${groups.map(g=>`<option value="${esc(g)}" ${S.group===g?"selected":""}>${esc(g)}</option>`).join("")}</select>
    <select id="kbSvc" aria-label="Lọc theo loại dịch vụ"><option value="">Mọi dịch vụ</option>${SERVICES.map(s=>`<option value="${s}" ${S.svc===s?"selected":""}>${s} · ${SERVICE_NAME[s]}</option>`).join("")}</select>
    <button type="button" class="sm${S.bulkOn?" on":""}" data-bulk="toggle" title="Chọn nhiều thẻ để chuyển bước / giao việc cùng lúc">${svi("sqchk")}Chọn nhiều</button>
    <span class="kbw" title="Độ rộng chung các cột (kéo thanh). Kéo mép phải một cột để đổi riêng cột đó, bấm đúp mép để trả về độ rộng chung"><button type="button" class="sm ghost" data-kbw="-" aria-label="Thu hẹp cột">−</button><input type="range" id="kbW" min="150" max="360" step="10" value="${kbColW()}" aria-label="Độ rộng cột"><button type="button" class="sm ghost" data-kbw="+" aria-label="Nới rộng cột">+</button><button type="button" class="sm" data-kbw="fit" title="Chia đều cho vừa màn hình">Vừa màn hình</button></span>${nf?`<button type="button" class="sm ghost" data-kbfx>${gl("x")} Bỏ lọc</button>`:""}</div></div>${_ph?"":"</div>"}
    <div class="kb-pg" role="group" aria-label="Các bước quy trình"><span class="sjg-slot sjg-root" data-sjg="kbpg" data-keep></span>${shown.map((st,i)=>`<button type="button" data-kbpg="${i}" aria-pressed="false">${esc(COLNAME[st]||st)}<i>${all.filter(j=>j.status===st).length}</i></button>`).join("")}</div>
    <div class="kb" style="--colw:${kbColW()}px">${cols}</div>`;
  if(el.dataset.v==="board"&&el.querySelector(":scope>.kb"))morphHTML(el,_bh);else el.innerHTML=_bh;el.dataset.v="board";tdBoardApply(el);
  kbPager(el);
}
/* điện thoại: Quy trình cố định như app thật — phần đầu đứng yên, bảng vừa khít tới thanh tab dưới, trang không cuộn, chỉ danh sách thẻ trong cột cuộn dọc */
const kbMob=()=>innerWidth<=780;
/* 21/12/2026 (PC, chấm bằng UI Design Review): bảng vừa khít phần còn lại của màn hình nên thanh cuộn ngang luôn trong tầm mắt,
   kể cả khi có dải thông báo ở trên; hai nút ‹ › ở mép bảng để chuột thường cũng sang được các bước bị khuất; đầu cột cao bằng nhau */
function kbLock(){kbLock1();try{kbPcTune()}catch(e){}}
const kbPc=()=>S.view==="board"&&innerWidth>=1024;
function kbPcTune(){const kb=document.querySelector("#content .kb"),pc=!!kb&&kbPc();
  if(pc){const hs=[...kb.querySelectorAll(":scope>.col:not(.cempty)>.col-h")];kb.style.setProperty("--kbh","0px");let m=0;hs.forEach(h=>{m=Math.max(m,h.offsetHeight)});if(m)kb.style.setProperty("--kbh",m+"px");else kb.style.removeProperty("--kbh");
    const c=document.querySelector("#content"),r=kb.getBoundingClientRect(),cr=c?c.getBoundingClientRect():r,gap=Math.max(0,cr.bottom-r.bottom)+(c?parseFloat(getComputedStyle(c).marginBottom)||0:0)+4;
    const h=Math.max(360,Math.floor(innerHeight-(r.top+scrollY)-gap));if(kb.style.height!==h+"px")kb.style.height=h+"px"}
  kbArr(pc?kb:null)}
let KBA=null;
function kbVisW(k){const r=k.getBoundingClientRect(),d=document.querySelector("#detail");let right=r.right;if(d&&S.sel){const dr=d.getBoundingClientRect();if(dr.width&&dr.left>r.left&&dr.left<right)right=dr.left}return right-r.left}
function kbArr(kb){
  if(!KBA){if(!kb)return;KBA=["l","r"].map(s=>{const b=document.createElement("button"),t=s==="l"?"Xem các bước trước":"Xem các bước sau";b.type="button";b.className="kb-arr kb-arr-"+s;b.title=t;b.setAttribute("aria-label",t);b.hidden=true;
      b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s==="l"?"M14.5 5.5 8 12l6.5 6.5":"M9.5 5.5 16 12l-6.5 6.5"}"/></svg>`;
      b.onclick=()=>{const k=document.querySelector("#content .kb");if(!k)return;const c=k.querySelector(":scope>.col:not(.cempty)"),cw=c?c.offsetWidth+12:240,v=kbVisW(k);
        k.scrollBy({left:(s==="l"?-1:1)*Math.max(cw,v-cw),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})};
      document.body.appendChild(b);return b});
    addEventListener("scroll",kbArrPos,{passive:true});new MutationObserver(kbArrPos).observe(document.body,{attributes:true,attributeFilter:["class","hidden"],subtree:false})}
  if(kb&&!kb._arr){kb._arr=1;kb.addEventListener("scroll",kbArrPos,{passive:true})}
  kbArrPos()}
function kbArrPos(){if(!KBA)return;const k=document.querySelector("#content .kb"),on=!!k&&kbPc()&&!document.querySelector("body>.modal:not([hidden])");
  if(!on){KBA.forEach(b=>{b.hidden=true});return}
  const r=k.getBoundingClientRect(),v=kbVisW(k),y=Math.round(Math.min(r.bottom,innerHeight)-84)/* 23/12/2026: xuống gần đáy cột, khỏi che thẻ */,x=k.scrollLeft,max=k.scrollWidth-k.clientWidth;
  const [L,R]=KBA;L.hidden=!(x>4);R.hidden=!(max-x>4);L.style.top=R.style.top=y+"px";L.style.left=Math.round(r.left+10)+"px";R.style.left=Math.round(r.left+v-50)+"px"}
function kbLock1(){const kb=document.querySelector("#content .kb"),on=S.view==="board"&&kbMob()&&!!kb;
  document.documentElement.classList.toggle("kb-lock",on);if(!kb)return;if(!on){kb.style.height="";return}
  if(scrollY)scrollTo(0,0);
  const gb=document.querySelector("#sjg-bar"),tb=gb&&gb.offsetHeight?gb:document.querySelector(".tabs"),vh=window.visualViewport?visualViewport.height:innerHeight; // thanh tab kính (Liquid Glass) nếu có
  const fx=tb&&tb.offsetHeight&&getComputedStyle(tb).position==="fixed",glass=fx&&tb===gb;
  /* 19/12/2026: thanh tab kính nổi (Apple) — bảng chạy tới đáy màn, thẻ luồn dưới thanh; cuối danh sách chừa đúng chiều cao thanh (--kbpad) */
  const bot=glass?vh:fx?Math.min(vh,tb.getBoundingClientRect().top):vh,pad=glass?Math.max(0,Math.round(vh-tb.getBoundingClientRect().top))+"px":"0px";
  if(kb.style.getPropertyValue("--kbpad")!==pad)kb.style.setProperty("--kbpad",pad);
  const h=Math.max(240,Math.floor(bot-kb.getBoundingClientRect().top-(glass?0:8)));if(kb.style.height!==h+"px")kb.style.height=h+"px"}
addEventListener("resize",()=>requestAnimationFrame(kbLock));addEventListener("orientationchange",()=>setTimeout(kbLock,300));
if(window.visualViewport)visualViewport.addEventListener("resize",()=>requestAnimationFrame(kbLock));
/* điện thoại: mỗi lần thấy 1 cột, lướt ngang sang bước sau; dải tên bước ở trên để biết đang ở đâu và bấm nhảy cột */
function kbPager(el){const kb=el.querySelector(".kb"),pg=el.querySelector(".kb-pg");if(!kb||!pg)return;
  const cols=[...kb.querySelectorAll(":scope>.col")],bs=[...pg.querySelectorAll(":scope>button")];
  bs.forEach((b,i)=>{const c=cols[i];if(c){const v=getComputedStyle(c).getPropertyValue("--c").trim();if(v)b.style.setProperty("--c",v)}});
  const step=()=>cols.length>1?cols[1].offsetLeft-cols[0].offsetLeft:kb.clientWidth||1;
  const mark=()=>{const x=kb.scrollLeft,o0=cols.length?cols[0].offsetLeft:0;let i=0,d=1e9;cols.forEach((c,k)=>{const e=Math.abs(c.offsetLeft-o0-x);if(e<d){d=e;i=k}}); /* cột rộng khác nhau (cột trống hẹp): lấy cột gần nhất, không chia đều */if(kb.clientWidth)S.kbCol=i;
    bs.forEach((b,k)=>{const on=k===i;if(b.classList.contains("on")!==on){b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);if(on)pg.scrollTo({left:b.offsetLeft-(pg.clientWidth-b.offsetWidth)/2,behavior:"smooth"})}})};
  kb._mark=mark;if(!kb._pg){kb._pg=1;let raf=0;kb.addEventListener("scroll",()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>kb._mark())},{passive:true})}
  pg.onclick=e=>{const b=e.target.closest("[data-kbpg]");if(!b)return;const c=cols[+b.dataset.kbpg];if(c)kb.scrollTo({left:c.offsetLeft-cols[0].offsetLeft,behavior:"smooth"})};
  /* Điện thoại: mỗi sổ nhớ riêng bước đang xem; vừa đổi sổ / đổi bộ lọc mà bước đang đứng không có lô thì tới bước đầu tiên có lô (01/01/2027) */
  const loc=[SPACE,S.fLate,S.group,S.svc,S.q].join("|"),moi=S.kbLoc!==loc,doi=S.kbO!==SPACE;S.kbLoc=loc;
  if(doi){const B=S.kbB||(S.kbB={});if(S.kbO){B[S.kbO]=S.kbCol;S.kbCol=B[SPACE]||0}S.kbO=SPACE}
  kbLock();requestAnimationFrame(()=>{kbLock();const hien=getComputedStyle(pg).display!=="none",den=i=>{kb.scrollLeft=cols[i].offsetLeft-cols[0].offsetLeft},ci=S.kbCol||0;
    if(hien&&cols[ci]&&(doi||!kb.scrollLeft&&ci))den(ci);mark();
    if(moi&&hien&&kbMob()&&!cols[S.kbCol||0]?.querySelector(".kc")){const i=cols.findIndex(c=>c.querySelector(".kc"));if(i>=0){den(i);mark()}else S.kbLoc=null /* lô chưa tải về: lần vẽ sau tìm lại */}});
}
let kmenu=null;
document.addEventListener("click",e=>{
  if(e.target.closest("[data-kbf]")){S.kbF=!S.kbF;renderMain();return}
  if(e.target.closest("[data-kbfx]")){S.group="__all";S.svc="";renderAll();return}
});
function closeKmenu(){if(kmenu){kmenu.remove();kmenu=null}}
function openKmenu(btn){
  closeKmenu();
  const j=S.jobs.find(x=>x.id===btn.dataset.kmenu);if(!j)return;
  const open=isOpen(j.status),nx=open?nextStage(j):null,pv=open?prevStage(j):null;
  kmenu=document.createElement("div");kmenu.className="kmenu";kmenu.setAttribute("role","menu");
  kmenu.innerHTML=`<button data-ka="open" role="menuitem"><i>${svi("pen")}</i>Mở / sửa job</button>
    <button data-ka="next" class="hi" role="menuitem" ${nx?"":"disabled"}><i>${svi("right")}</i>Chuyển tiếp${nx?`: ${esc(nx)}`:""}</button>
    <button data-ka="prev" role="menuitem" ${pv?"":"disabled"}><i>${svi("back")}</i>Trả về${pv?`: ${esc(pv)}`:""}</button>
    <button data-ka="blk" role="menuitem" ${open?"":"disabled"}><i>${svi("warn")}</i>${j.blocker?"Sửa / bỏ vướng mắc":"Ghi vướng mắc"}</button>
    <button data-ka="copy" role="menuitem"><i>${svi("copy")}</i>Copy tóm tắt job</button>${xeOn(j)?`<button data-ka="xe" role="menuitem"><i>${svi("send")}</i>Chép tin cho nhà xe</button>`:""}${canEdit()?`<button data-ka="clone" role="menuitem"><i>${svi("plus")}</i>Tạo lô giống lô này</button>`:""}<hr>
    ${open?"":`<button data-ka="reopen" role="menuitem"><i>${svi("refresh")}</i>Mở lại job</button>`}`;
  kmenu.dataset.id=j.id;
  document.body.appendChild(kmenu);
  const r=btn.getBoundingClientRect(),w=kmenu.offsetWidth,h=kmenu.offsetHeight;
  kmenu.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+"px";
  kmenu.style.top=(r.bottom+h+8>innerHeight?Math.max(8,r.top-h-4):r.bottom+4)+"px";
  kmenu.querySelector("button:not(:disabled)")?.focus();
}
async function editBlocker(j){
  const v=await ask({title:`Vướng mắc: ${j.code}`,text:"Ghi vì sao job đang đứng (chờ khách gửi C/O, chờ kiểm hoá…). Để trống rồi bấm Lưu để bỏ.",ok:"Lưu",
    fields:[{id:"b",label:"Vướng mắc",value:j.blocker||""}]});
  if(!v)return;if((j.blocker||"")!==v.b){j.blocker=v.b;logH(j,{kind:"blocker",note:v.b||"(đã gỡ)"});queueSave(j)}renderAll(S.sel===j.id);
}
document.addEventListener("click",e=>{
  if(!kmenu)return;
  const b=e.target.closest(".kmenu button");
  if(!b){if(!e.target.closest("[data-kmenu]"))closeKmenu();return}
  const j=S.jobs.find(x=>x.id===kmenu.dataset.id),a=b.dataset.ka;closeKmenu();if(!j)return;
  if(a==="open")openJob(j.id);
  else if(a==="next")moveAndRender(j,nextStage(j));
  else if(a==="prev")moveAndRender(j,prevStage(j));
  else if(a==="blk")editBlocker(j);
  else if(a==="reopen")moveAndRender(j,STAGES[0]);
  else if(a==="copy"){openJob(j.id);copy(briefText(j))}
  else if(a==="xe")xeOpen(j);
  else if(a==="clone")cloneJob(j);
});
/* iPhone: bàn phím bật lên có thể che ô đang gõ (ô chat ở đáy phiếu) → cuộn ô đó vào giữa vùng còn thấy */
(function(){if(!/iPhone|iPad|iPod/i.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)))return;
  document.addEventListener("focusin",e=>{const t=e.target;if(!t.matches||!t.matches("input:not([type=checkbox]):not([type=radio]),textarea,select"))return;
    setTimeout(()=>{const vv=window.visualViewport,r=t.getBoundingClientRect(),h=vv?vv.height:innerHeight;if(r.bottom>h-12||r.top<60)try{t.scrollIntoView({block:"center",behavior:"smooth"})}catch(_){}},350)})})();
/* Quay lại từ phiếu job: nút Back / vuốt quay lại của trình duyệt (iPhone Safari, Android) và vuốt từ trái qua phải trên phiếu (cả khi mở bằng app cài trên màn hình chính) */
let detSkip=false,detLui=0;
/* Mỗi lần đóng phiếu chỉ lùi lịch sử MỘT lần: history.back() chạy trễ, gọi hai lần liền là trình duyệt lùi luôn ra khỏi sổ (trang trắng) */
function detBack(){if(Date.now()-detLui<1500)return false;detLui=Date.now();history.back();return true}
const detOverlay=()=>{const d=$("#detail");return !!d&&getComputedStyle(d).position==="fixed"};
function detNav(open){try{const st=history.state&&history.state.sj;
  if(open&&!st&&detOverlay())history.pushState({...(history.state||{}),sj:1},"");
  else if(!open&&st&&detBack())detSkip=true}catch(e){}}
addEventListener("popstate",()=>{detLui=0;if(detSkip){detSkip=false;if(S.sel)detNav(true);return} // vừa đóng đã mở phiếu khác: ghi lại một nấc để nút Back vẫn đóng phiếu
  if(S.sel&&!(history.state&&history.state.sj)){document.body.classList.add("ios-snap");window.__detDragCancel&&window.__detDragCancel();detReset();S.sel=null;renderAll(true)}});
/* ===== Thu về thẻ — máy tính, giao diện iOS =====
   Mở phiếu: phiếu nở ra từ đúng thẻ vừa bấm (280ms). Đóng: phiếu thu nhỏ, bay về chỗ thẻ (240ms), rồi thẻ nháy viền một lần.
   Chỉ transform + opacity: không chụp ảnh phiếu, không WebGL. Không thấy thẻ trên màn hình: mờ tại chỗ. Máy bật giảm chuyển động: không bay. */
const thuOk=()=>iosOn()&&!iosCalm()&&matchMedia("(min-width:781px)").matches&&!!Element.prototype.animate;
const thuCard=id=>id?[...document.querySelectorAll(`[data-open="${CSS.escape(id)}"]`)].find(e=>e.offsetParent)||null:null;
function thuLand(c){if(!c)return;c.classList.remove("kc-land");void c.offsetWidth;c.classList.add("kc-land");setTimeout(()=>c.classList.remove("kc-land"),900)}
function thuTo(el,target,dir,done){const out=dir==="out",r=el.getBoundingClientRect(),t=target&&target.getBoundingClientRect?target.getBoundingClientRect():null;
  const seen=!!(t&&r.width&&r.height&&t.width&&t.height&&t.bottom>0&&t.top<innerHeight&&t.right>0&&t.left<innerWidth);
  let A,B,ms,ease;
  if(seen){const sx=t.width/r.width,sy=t.height/r.height,rc=parseFloat(getComputedStyle(target).borderTopLeftRadius)||12;
    A={transform:"none",opacity:1,borderRadius:getComputedStyle(el).borderRadius||"0px"};
    B={transform:`translate(${(t.left-r.left).toFixed(1)}px,${(t.top-r.top).toFixed(1)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`,opacity:out?.25:.4,borderRadius:`${(rc/sx).toFixed(1)}px / ${(rc/sy).toFixed(1)}px`};
    ms=out?240:280;ease=out?"cubic-bezier(.4,0,.2,1)":"cubic-bezier(.2,.8,.2,1)";target.style.opacity="0"}
  else{A={transform:"none",opacity:1};B={transform:"scale(.97)",opacity:0};ms=out?180:200;ease=out?"cubic-bezier(.4,0,1,1)":"cubic-bezier(.2,.8,.2,1)"}
  el.style.transformOrigin="0 0";
  const an=el.animate(out?[A,B]:[B,A],{duration:ms,easing:ease,fill:out?"forwards":"none"});
  an.finished.catch(()=>{}).then(()=>{el.style.transformOrigin="";if(seen)target.style.opacity="";done&&done()});return an}
/* đóng phiếu: bay về thẻ, đóng, rồi thẻ (vẽ lại) nháy viền */
function thuClose(el,id,after){thuTo(el,thuCard(id),"out",()=>{el.getAnimations().forEach(a=>a.cancel());
  const land=()=>requestAnimationFrame(()=>thuLand(thuCard(id)));addEventListener("popstate",land,{once:true});setTimeout(()=>removeEventListener("popstate",land),400); // đóng bằng history.back: bảng vẽ lại sau popstate
  after();land()})}
function iosHide(el,ms){if(!el||el.hidden)return;if(!iosOn()||iosCalm()){el.hidden=true;return}clearTimeout(el._iosH);el.classList.toggle("ios-yen",!!el.querySelector(".sheet[style*=\"hidden\"]"));el.classList.add("ios-out");el._iosH=setTimeout(()=>{el.classList.remove("ios-out","ios-yen");el.hidden=true},ms||300)}
const detKids=()=>[...document.querySelectorAll("#main>:not(.bar)")];
function detReset(){const d=$("#detail");d.style.transition=d.style.transform=d.style.boxShadow=d.style.willChange="";document.body.classList.remove("ios-drag")}
function detKidsClear(){detKids().forEach(k=>{k.style.transition=k.style.transform=""});requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove("ios-snap")))}
function detDone(){document.body.classList.add("ios-snap");detKids().forEach(k=>{k.style.transition="none";k.style.transform="none"});detReset();if(!(history.state&&history.state.sj&&detBack())){S.sel=null;renderAll(true)}}
/* đóng phiếu: trượt ra phải, trang dưới trôi về chỗ cũ (lò xo mượt), rồi mới đóng */
function detClose(fromSwipe,v){const d=$("#detail");
  if(!fromSwipe&&thuOk()&&detOverlay()&&S.sel){if(d._closing)return;d._closing=1;thuClose(d,S.sel,()=>{d._closing=0;detDone()});return}
  if(!iosOn()||iosCalm()||!detOverlay()){detDone();return}
  const w=d.getBoundingClientRect().width||innerWidth,left=fromSwipe?Math.max(0,w-(parseFloat((d.style.transform.match(/-?[\d.]+/)||[0])[0])||0)):w;
  const dur=Math.max(.28,Math.min(.5,left/Math.max(.6,(v||0))/1000*1.6||.45));
  document.body.classList.remove("ios-drag");const tr=`transform ${dur}s var(--sp-smooth),box-shadow ${dur}s ease`;
  d.style.transition=tr;d.style.transform="translateX(100%)";d.style.boxShadow="-1px 0 0 rgba(0,0,0,.04),0 0 0 100vmax rgba(0,0,0,0)";
  if(matchMedia("(max-width:780px)").matches)detKids().forEach(k=>{k.style.transition=`transform ${dur}s var(--sp-smooth)`;k.style.transform="translateX(0)"});
  setTimeout(detDone,dur*1000-40)}
(function(){let x0=0,y0=0,on=0,dx=0,dragging=false,hist=[];const EDGE=110;
  const d=()=>$("#detail"),mob=()=>matchMedia("(max-width:780px)").matches;
  const paint=()=>{const el=d(),w=el.getBoundingClientRect().width||innerWidth,p=Math.min(1,dx/w);
    el.style.transform=`translateX(${dx}px)`;el.style.boxShadow=`-1px 0 0 rgba(0,0,0,.05),0 0 0 100vmax rgba(0,0,0,${(.12*(1-p)).toFixed(3)})`;
    if(mob())detKids().forEach(k=>k.style.transform=`translateX(${(-30*(1-p)).toFixed(2)}%)`)};
  document.addEventListener("touchstart",e=>{const el=d();if(!el||!S.sel||e.touches.length!==1||!el.contains(e.target)||!detOverlay())return;
    const t=e.touches[0],r=el.getBoundingClientRect();if(t.clientX-r.left>EDGE)return;
    if(t.clientX<28&&!(typeof isStandalone!=="undefined"&&isStandalone))return;
    if(e.target.closest("input,textarea,select,[contenteditable]"))return;
    x0=t.clientX;y0=t.clientY;on=1;dx=0;dragging=false;hist=[[Date.now(),0]]},{passive:true});
  document.addEventListener("touchmove",e=>{if(!on)return;const t=e.touches[0],mx=t.clientX-x0,my=t.clientY-y0;
    if(!dragging){if(Math.abs(my)>12&&Math.abs(my)>Math.abs(mx)){on=0;return}
      if(mx>8&&mx>Math.abs(my)*1.1){dragging=true;x0+=8;document.body.classList.add("ios-drag");d().classList.remove("ios-in");d().style.willChange="transform"}else return}
    e.preventDefault();dx=Math.max(0,t.clientX-x0);hist.push([Date.now(),dx]);if(hist.length>6)hist.shift();requestAnimationFrame(paint)},{passive:false});
  const end=()=>{if(!on)return;on=0;if(!dragging)return;const el=d(),w=el.getBoundingClientRect().width||innerWidth;
    const a=hist[0],z=hist[hist.length-1],v=(z[1]-a[1])/Math.max(1,z[0]-a[0]); // px/ms
    if(dx+v*180>w*.4&&v>-.2){detClose(true,v);return}
    // bật về: lò xo nảy nhẹ
    document.body.classList.remove("ios-drag");const tr="transform .5s var(--sp-gentle),box-shadow .4s ease";
    el.style.transition=tr;el.style.transform="translateX(0)";el.style.boxShadow="";
    if(mob())detKids().forEach(k=>{k.style.transition="transform .5s var(--sp-gentle)";k.style.transform=""});
    setTimeout(()=>{el.style.transition=el.style.transform=el.style.willChange="";detKids().forEach(k=>k.style.transition="")},520)};
  const cancel=()=>{if(!on)return;on=0;if(!dragging)return;dragging=false;const el=d();el.style.transition=el.style.transform=el.style.boxShadow=el.style.willChange="";detKids().forEach(k=>{k.style.transition="";k.style.transform=""});document.body.classList.remove("ios-drag")};
  window.__detDragCancel=cancel;
  document.addEventListener("touchend",end,{passive:true});document.addEventListener("touchcancel",cancel,{passive:true})})();
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(kmenu){closeKmenu();return}if(S.view==="board"&&S.sel&&!document.querySelector(".modal:not([hidden])")){detClose(false)}}});
addEventListener("resize",closeKmenu);
document.addEventListener("scroll",closeKmenu,true);
/* chuyển động kiểu iOS: viên trượt của công tắc phân đoạn, đổi tab trượt ngang, mở job trượt vào */
const iosOn=()=>document.documentElement.classList.contains("ios");
const iosCalm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function iosInd(box){if(!box)return;let ind=box.querySelector(":scope>.ios-ind");const on=box.querySelector(":scope>button.on");
  if(!iosOn()||!on||!on.offsetWidth){if(ind)ind.remove();return}
  if(!ind){ind=document.createElement("span");ind.className="ios-ind";box.prepend(ind);if(box._ix){ind.style.cssText=box._ix;ind.getBoundingClientRect()}}
  const css=`left:${on.offsetLeft}px;top:${on.offsetTop}px;width:${on.offsetWidth}px;height:${on.offsetHeight}px`;ind.style.cssText=css;box._ix=css}
let iosRO;
function iosIndAll(){try{const tb=document.querySelector(".bar .tabs"),sp=$("#space");iosInd(tb);iosInd(sp);
  if(!iosRO&&iosOn()&&window.ResizeObserver){iosRO=new ResizeObserver(()=>{iosInd(tb);iosInd(sp)});tb.querySelectorAll(":scope>button").forEach(x=>iosRO.observe(x));iosRO.observe(tb);if(sp)iosRO.observe(sp)}}catch(e){}}
addEventListener("resize",()=>iosIndAll());
/* Safari (mọi trình duyệt trên iPhone, iPad): từ trang khoá theo màn (Quy trình, Chat chung) sang trang dài hơn màn (Việc vặt, Báo cáo)
   thì startViewTransition làm sập cả trang (dò trên WebKit 01/01/2027) → đổi ngay rồi cho nội dung hiện dần, không chụp ảnh màn hình */
const laSafari=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome\//.test(navigator.userAgent);
function iosGo(fn,dir){if(!iosOn()||iosCalm()||!document.startViewTransition&&!laSafari){fn();return}
  if(document.hidden){fn();return}
  if(laSafari){fn();try{$("#content").animate([{opacity:0},{opacity:1}],{duration:180,easing:"ease-out"})}catch(e){}return}document.documentElement.dataset.vt=dir||"";try{const t=document.startViewTransition(fn);t.ready.catch(()=>{});t.updateCallbackDone.catch(()=>{});t.finished.catch(()=>{}).finally(()=>{delete document.documentElement.dataset.vt})}catch(e){delete document.documentElement.dataset.vt;fn()}}
function iosTabDir(v){const bs=[...document.querySelectorAll(".bar .tabs button[data-view]")].filter(b=>b.offsetWidth),i=bs.findIndex(b=>b.dataset.view===v),k=bs.findIndex(b=>b.dataset.view===S.view);return i>k?"r":"l"}
function renderMain(){try{renderMain0()}catch(e){viewFail(e)}} // tab vẽ lỗi: hiện khung báo lỗi, không để màn trắng (72-so-ghi-loi.js)
function renderMain0(){
  document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.view===S.view));iosIndAll();
  document.body.classList.toggle("view-board",S.view==="board");document.documentElement.dataset.view=S.view;requestAnimationFrame(kbLock);document.body.classList.toggle("view-archive",S.view==="archive");document.body.classList.toggle("view-report",S.view==="report"||S.view==="sum"||S.view==="today"||S.view==="mail"||S.view==="vv");if(S.view!=="board")closeKmenu();
  $("#fStatus").hidden=S.view!=="list";
  renderProfile();
  const el=$("#content");
  if(!S.loaded)return;
  if(!S.view0){S.view0=true;if(teamOn())S.view="team"} // mở sổ: vào Chat chung
  if(S.view==="team"&&!teamOn())S.view="today";
  teamWatch();peopleWatch();teamBadge();
  document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.view===S.view));$("#fStatus").hidden=S.view!=="list";iosIndAll();
  document.body.classList.toggle("view-team",S.view==="team");tmoreSync();
  {const rb=document.querySelector('.tabs [data-view="report"]');if(rb)rb.hidden=!boss()}
  if(S.view==="report"&&!boss())S.view="today";
  {const sb=document.querySelector('.tabs [data-view="sum"]');if(sb)sb.hidden=!mineOn()}
  if(S.view==="sum"&&!mineOn())S.view="today";tmoreSync();
  fMinePaint();try{bulkBar()}catch(e){}
  {const mb=document.querySelector('.tabs [data-view="mail"]');if(mb)mb.hidden=!mailOn()}
  {const ob=document.querySelector('.tabs [data-view="od"]');if(ob)ob.hidden=!odOn()}
  if(S.view==="od"&&!odOn())S.view="today";
  document.body.classList.toggle("view-report",S.view==="report"||S.view==="sum"||S.view==="today"||S.view==="mail"||S.view==="od"||S.view==="vv");
  if(S.view==="od"){renderOd(el);return}
  if(S.view==="mail"&&!mailOn())S.view="today";
  if(S.view==="team"){renderTeam(el);return}
  if(S.view==="vv"){renderVV(el);vvBadge();return}
  mjWatch();mlWatch();
  if(S.view==="mail"){renderMail(el);mjPaint();return}
  if(S.view==="report"){renderReport(el);return}
  if(S.view==="sum"){renderSum(el);return}
  if(S.view==="today"){if(S.tdMode!=="lich"){S.view="board";renderMain();return}renderToday(el);mjPaint();return}
  if(S.view==="archive"){renderArchive(el);return}
  if(S.view==="tpl"){
    if(el.dataset.v==="tpl"&&el.contains(document.activeElement))return;
    el.dataset.v="tpl";
    el.innerHTML=`<div class="tpl"><div class="stall"><b>Nhắc việc: thẻ đứng yên quá bao nhiêu ngày thì tô đỏ</b><p>Không cần đặt hạn cho từng job. Thẻ nằm ở một bước lâu hơn số ngày dưới đây sẽ chuyển đỏ trên bảng và hiện trong “Rà sáng”. Điền 0 để tắt.</p>
      <div class="stall-grid">${STAGES.filter(isOpen).map(st=>`<label class="fld"><span>${esc(st)}</span><input type="number" min="0" step="1" inputmode="numeric" data-stall="${esc(st)}" value="${esc(S.stall[st]??"")}"></label>`).join("")}</div></div>
      <p>Mỗi dòng là một bước. Khi tạo job, app tự thêm các bước của đúng loại việc, Claude chỉ bổ sung việc riêng của lô. Thay đổi được lưu tự động.</p>
      <div class="tpl-grid">${TYPES.map(t=>`<div class="tpl-item"><span class="h">${esc(t)}<button class="ghost sm" data-reset="${esc(t)}">Khôi phục mặc định</button></span>
      <textarea id="tpl-${slug(t)}" data-tpl="${esc(t)}" rows="${Math.max(4,(S.tpl[t]||[]).length+1)}" placeholder="Chưa có bước nào">${esc((S.tpl[t]||[]).join("\n"))}</textarea></div>`).join("")}</div></div>`;
    return;
  }
  if(S.view==="plan"){renderPlan(el);return}
  el.dataset.v=S.view;
  if(!S.jobs.length&&S.view==="list"){el.innerHTML=`<div class="empty"><b>Chưa có job nào</b>Bấm “+ Tạo job” để gõ tay, hoặc “+ Từ ảnh” rồi dán ảnh chụp email / Zalo (Ctrl+V). Bạn cũng có thể dán ảnh thẳng vào trang này.</div>`;return}
  if(S.view==="list"){
    if(document.activeElement?.dataset?.stall&&el.contains(document.activeElement))return;
    const jobs=visibleJobs();
    if(!jobs.length){el.innerHTML=`<div class="empty"><b>Không có job khớp bộ lọc</b>Đổi bộ lọc trạng thái hoặc chọn “Tất cả”.</div>`;return}
    if(S.group==="__all"){
      const m=new Map();jobs.forEach(j=>{const k=groupKey(j);(m.get(k)||m.set(k,[]).get(k)).push(j)});
      el.innerHTML=`<div class="list">`+reviewHtml()+[...m.entries()].map(([k,arr])=>`<div class="grp-h"><span>${esc(k)}</span><span class="mono">${arr.length}</span></div>`+arr.map(jobRow).join("")).join("")+`</div>`;
    }else el.innerHTML=`<div class="list">${reviewHtml()}${jobs.map(jobRow).join("")}</div>`;
  }else if(S.view==="board"){
    const sx=[...el.querySelectorAll(".kb,.col-b")].map(x=>[x.scrollLeft,x.scrollTop]);
    renderBoard(el);
    [...el.querySelectorAll(".kb,.col-b")].forEach((x,i)=>{if(sx[i]){x.scrollLeft=sx[i][0];x.scrollTop=sx[i][1]}});
  }
}
