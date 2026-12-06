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
  const q=S.q.toLowerCase();
  return S.jobs.filter(j=>{
    if(S.view!=="archive"&&S.view!=="list"&&isArch(j))return false;
    if(!ignoreStatus&&!S.fLate){if(S.fStatus==="open"&&!isOpen(j.status))return false;if(S.fStatus==="done"&&isOpen(j.status))return false}
    if(S.fLate){const st=lateState(j);if(!st||st==="ok")return false}
    if(S.group!=="__all"&&groupKey(j)!==S.group)return false;
    if(S.svc&&svcOf(j)!==S.svc)return false;
    if(S.who&&team()&&SPACE!=="mine"&&whoOf(j)!==S.who)return false;
    if(q){const h=[j.code,j.title,j.fwd,j.company,j.contact,j.refs,j.cargo,j.pol,j.pod,j.summary,j.mst,j.bl,j.cont,j.tkNo,j.truck,j.carrier,j.yard,j.blocker].join(" ").toLowerCase();if(!h.includes(q))return false}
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
  const sb=$("#sideBtn");if(sb){const nm=S.group==="__all"?"Tất cả FWD / công ty":S.group;sb.innerHTML=`<span class="sb-l">FWD</span><b>${esc(nm)}</b><span class="sb-c">▾</span>`}
  $("#side").innerHTML=`<div class="side-h">FWD / Công ty<button class="side-x" data-sidex aria-label="Đóng">✕</button></div>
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
const avColor=s=>`hsl(${[...String(s)].reduce((h,c)=>(h*31+c.codePointAt(0))>>>0,7)%360} 45% 42%)`;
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
/* điện thoại: thanh nút cố định ở đáy phiếu job (ngón cái bấm tới) — mượn đúng nút có sẵn trong phiếu */
function detBar(el){if(!el||el.querySelector(".det-bar"))return;
  const has=s=>!!el.querySelector(s),B=[];
  if(canEdit()&&has('[data-act="stpop"]'))B.push(`<button type="button" class="go" data-dbar="stpop">${svi("right")}<span>Chuyển bước</span></button>`);
  if(has("#chatTxt"))B.push(`<button type="button" data-dbar="chat">${svi("chat")}<span>Nhắn</span></button>`);
  if(has('[data-act="srcFile"]'))B.push(`<button type="button" data-dbar="srcFile">${svi("clip")}<span>Tệp</span></button>`);
  if(has('[data-act="mailJob"]'))B.push(`<button type="button" data-dbar="mailJob">${svi("mail")}<span>Email</span></button>`);
  if(B.length<2)return;
  el.insertAdjacentHTML("beforeend",`<div class="det-bar" role="toolbar" aria-label="Thao tác nhanh">${B.join("")}</div>`)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-dbar]");if(!b)return;const el=b.closest("#detail")||document;const a=b.dataset.dbar,sc=document.querySelector("#detail");
  if(a==="chat"){const t=el.querySelector("#chatTxt");if(t){t.scrollIntoView({block:"center",behavior:"smooth"});setTimeout(()=>t.focus({preventScroll:true}),350)}return}
  const real=el.querySelector(`[data-act="${a}"]`);if(!real)return;
  if(a==="stpop"){if(sc)sc.scrollTo({top:0,behavior:"smooth"});setTimeout(()=>real.click(),280);return}
  real.click()});
/* job đã Hoàn thành: chỉ giữ thông tin để tìm lại sau này; bấm "Xem đầy đủ" để mở phiếu như cũ */
S.detFull=new Set();
function doneSumHtml(j){
  const back=S.view==="team"?"Chat chung":S.view==="today"?"Hôm nay":S.view==="archive"?"Lưu trữ":"Quy trình";
  const doneAt=j.stageAt?new Date(j.stageAt).toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric"}):"";
  const money=num(j.debitAmount)?`${fmt(j.debitAmount,j.debitCurrency)} ${esc(j.debitCurrency||"VND")}`:"";
  const R=[["Khách hàng",j.company],["FWD / đại lý",j.fwd],["Dịch vụ",[svcTag(j),j.type].filter(Boolean).join(" · ")],["Số B/L",j.bl],["Số tờ khai",[j.tkNo,j.tkDate?"ngày "+(String(j.tkDate).includes("-")?dmy(j.tkDate):j.tkDate):""].filter(Boolean).join(" · ")],
    ["Cont / xe",j.cont],["Hàng hoá",j.cargo],["MST",j.mst],["Mã vạch",j.mvAt?"Đã lấy "+tkT(j.mvAt):""],["Debit",money?money+(j.debitDate?" · gửi "+dmy(j.debitDate):""):""],
    ["Thu tiền",j.paidDate?"Đã thu "+dmy(j.paidDate):money?`<b class="bad">Chưa thu</b>`:""]].filter(r=>r[1]);
  return `<div class="d dsum"><div class="d-head">
    <div class="l1"><button class="back" data-act="close">← ${back}</button></div>
    <div class="ds-top"><span class="mono jcode">${esc(j.code||"")}</span><span class="pill ds-ok">${svi("okc")}Hoàn thành${doneAt?" "+doneAt:""}</span></div>
    <h2 class="ds-title">${esc(j.title||"(chưa có tiêu đề)")}</h2></div>
    <dl class="ds-grid">${R.map(([k,v])=>`<div><dt>${k}</dt><dd>${k==="Thu tiền"?v:esc(v)}</dd></div>`).join("")}</dl>
    ${tkTimeline(j,true)}
    ${j.od&&j.od.id?`<a class="ds-od" href="${esc(j.od.url||"#")}" target="_blank" rel="noopener">${svi("folder")}<span>${esc(j.od.path||j.od.name||"Thư mục OneDrive")}</span></a>`:""}
    <div class="ds-acts"><button class="ghost" data-dfull="${esc(j.id)}">Xem đầy đủ</button><button class="ghost" data-act="copyBrief">Copy tóm tắt</button></div>
    <p class="muted ds-note">Job đã xong nên chỉ hiện thông tin chính để tra lại. Bấm “Xem đầy đủ” để xem trao đổi, báo giá, lịch sử hoặc mở lại job.</p></div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-dfull]");if(!b)return;S.detFull.add(b.dataset.dfull);renderDetail(true)});
const KG_LS="sojob.kgon";
S.kgon=(()=>{try{return localStorage.getItem(KG_LS)!=="0"}catch(e){return true}})(); // mặc định thẻ gọn
/* Giao diện Rượu vang: số trong ô số chạy kiểu công-tơ-mét (mỗi chữ số trượt tới đúng số); lần đầu chạy từ 0, sau đó chỉ chạy khi số đổi */
const ODO={};
function odoKpi(root){
  if(!document.documentElement.classList.contains("v63"))return;
  root.querySelectorAll(".kpis .kpi b").forEach(b=>{
    const k=(b.parentNode.querySelector("small")||{}).textContent||"",v=b.textContent.trim();
    if(!/^\d+$/.test(v)||b.dataset.odo===v)return;
    const prev=ODO[k]!=null?ODO[k]:"0";ODO[k]=v;b.dataset.odo=v;b.setAttribute("aria-label",v);
    if(prev===v){return}
    const p=prev.padStart(v.length,"0").slice(-v.length),col=d=>`<i style="transform:translateY(-${d*1.1}em)">${[0,1,2,3,4,5,6,7,8,9].map(n=>`<span>${n}</span>`).join("")}</i>`;
    b.innerHTML=`<span class="odo" aria-hidden="true">${[...p].map(d=>col(+d)).join("")}</span>`;
    requestAnimationFrame(()=>requestAnimationFrame(()=>b.querySelectorAll(".odo i").forEach((c,i)=>{c.style.transitionDelay=(i*70)+"ms";c.style.transform=`translateY(-${(+v[i])*1.1}em)`})));
  })}
function kanbanCardG(j){
  const svc=svcOf(j),ll=lateLine(j),dn=dueNext(j),late=isLate(j),nx=canEdit()?nextStage(j):null,who=groupKey(j);
  const ln=j.lane==="Xanh"?"g":j.lane==="Vàng"?"y":j.lane==="Đỏ"?"r":"0";
  const l2=[`<b class="sv sv-${svc==="HQ"?"hq":svc==="VC"?"vc":"both"}">${svcTag(j)}</b>`,j.tkNo?`<span class="mono" title="Số tờ khai">TK ${esc(j.tkNo)}</span>`:"",j.cont?`<span title="${isTruck(j)?"Xe / tải trọng":"Số cont"}">${esc(j.cont)}</span>`:"",
    j.lane?`<span class="kg-ln ln-${ln}" title="Luồng ${esc(j.lane)}">● ${esc(j.lane.toLowerCase())}</span>`:"",mvMissing(j)?'<span class="kg-w" title="Tờ khai đã thông quan, chưa lấy mã vạch">chưa MV</span>':""].filter(Boolean).join('<i class="kg-dot">·</i>');
  const warn=j.returnNote&&isOpen(j.status)?"↩ "+j.returnNote:j.blocker&&isOpen(j.status)?j.blocker:ll&&!ll.cls?"Trễ, chưa ghi lý do":"";
  return `<div class="kc kg ln-${ln}${late?" late":""}${S.sel===j.id?" on":""}${S.bulkOn&&S.bulk.has(j.id)?" bsel":""}" draggable="true" data-drag="${j.id}" data-open="${j.id}" data-peek="${j.id}">${cbadge(j,"corner")}
    <button class="mn" data-kmenu="${j.id}" aria-label="Thao tác với job ${esc(j.code)}">⋯</button>
    <span class="t" title="${esc(j.title||"")}">${j.priority==="Gấp"?'<em class="kg-u">GẤP</em> ':""}${esc(j.title||"(chưa có tiêu đề)")}</span>
    ${l2?`<span class="kg-2">${l2}</span>`:""}
    ${warn?`<span class="kg-wr" title="${esc(warn)}">${svi("warn")}${esc(warn)}</span>`:""}
    <span class="kg-pg" title="Bước ${stIdx(j.status)+1}/${STAGES.length}: ${esc(j.status)}" aria-hidden="true"><i style="width:${Math.max(6,Math.round((stIdx(j.status)+1)/STAGES.length*100))}%"></i></span>
    <span class="ft"><span class="av" style="background:${avColor(who)}" aria-hidden="true">${esc(initials(who))}</span><span class="who" title="${esc([j.fwd,j.company].filter(Boolean).join(" · ")||who)}">${esc(who)}${j.company&&j.company!==who?`<i class="co"> · ${esc(j.company)}</i>`:""}</span></span>
    <span class="kg-3">${asgChip(j,true)}${timeTag(j)}${dn?`<span class="due-l ${dn.cls}" title="Hạn cont gần nhất: ${esc(dn.text)}">${svi("alarm")}${esc(dn.short.replace(/^(Lưu bãi|Trả rỗng|Cut-off) /,(m,a)=>({"Lưu bãi":"LB ","Trả rỗng":"TR ","Cut-off":"CO "})[a]))}</span>`:""}${nx?`<button type="button" class="kn" data-knext="${esc(j.id)}" title="Chuyển sang ${esc(nx)}" aria-label="Chuyển ${esc(j.code)} sang bước ${esc(nx)}">Tiếp ${svi("right")}</button>`:""}</span>
  </div>`}
function kanbanCard(j){
  if(S.kgon&&j.status!==DONE)return kanbanCardG(j);
  if(j.status===DONE)return `<div class="kc kc-done${S.sel===j.id?" on":""}${S.bulkOn&&S.bulk.has(j.id)?" bsel":""}" draggable="true" data-drag="${j.id}" data-open="${j.id}">${cbadge(j,"corner")}
    <button class="mn" data-kmenu="${j.id}" aria-label="Thao tác với job ${esc(j.code)}">⋯</button>
    <span class="t" title="${esc(j.title||"")}">${esc(j.title||"(chưa có tiêu đề)")}</span>
    <span class="kd-l">${[esc(j.code||""),j.company?esc(j.company):"",j.bl?"B/L "+esc(j.bl):"",j.tkNo?"TK "+esc(j.tkNo):""].filter(Boolean).join(" · ")}</span></div>`;
  const done=(j.tasks||[]).filter(t=>t.done).length,all=(j.tasks||[]).length,who=groupKey(j),svc=svcOf(j);
  const desc=j.pol||j.pod?`${j.pol||"?"} → ${j.pod||"?"}`:""; // chỉ giữ tuyến: thẻ gọn, xem được nhiều job
  const tags=[j.code?`<span class="kcode mono" title="Mã job">${esc(j.code)}</span>`:"",odState(j)==="none"?'<span class="odm">Thiếu lý do</span>':"",`<span class="sv sv-${svc==="HQ"?"hq":svc==="VC"?"vc":"both"}">${svcTag(j)}</span>`,j.priority==="Gấp"?'<span class="u">GẤP</span>':"",
    j.bl?`<span title="Số B/L">${esc(j.bl)}</span>`:"",j.tkNo?`<span class="mono" title="Số tờ khai">TK ${esc(j.tkNo)}</span>`:"",hasVC(j)&&isTruck(j)?'<span>Xe tải</span>':"",hasVC(j)&&isTruck(j)&&j.cbm?`<span title="Số khối">${esc(j.cbm)} m³</span>`:"",hasVC(j)&&!isTruck(j)&&j.yard?`<span title="Bãi hạ cont">Hạ: ${esc(j.yard)}</span>`:"",j.cont?`<span title="${isTruck(j)?"Xe / tải trọng":"Số cont"}">${esc(j.cont)}</span>`:"",
    j.lane?`<span class="ln ln-${j.lane==="Xanh"?"g":j.lane==="Vàng"?"y":"r"}">Luồng ${esc(j.lane)}</span>`:"",
    depositPending(j)?'<span class="w">Chưa hoàn cược</span>':"",mvMissing(j)?'<span class="w" title="Tờ khai đã thông quan, chưa lấy mã vạch">Chưa lấy MV</span>':"",j.coNeed==="Có"&&j.coStatus!=="Đã cấp"&&isOpen(j.status)?`<span class="w" title="C/O form ${esc(j.coForm||"?")}">C/O ${esc(j.coStatus||"chưa xin")}</span>`:"",
    num(j.debitAmount)&&stIdx(j.status)>=stIdx("Bảng kê / debit")?`<span class="mono">${fmt(j.debitAmount,j.debitCurrency)} ${esc(j.debitCurrency||"VND")}</span>`:"",j.example?'<span>VÍ DỤ</span>':"",`<span class="cd" title="${esc(cDateFull(j))}">${cDate(j)}</span>`].join("");
  return `<div class="kc${S.sel===j.id?" on":""}${S.bulkOn&&S.bulk.has(j.id)?" bsel":""}${isLate(j)?" over":""}${j.priority==="Gấp"?" urg":""}" draggable="true" data-drag="${j.id}" data-open="${j.id}">${cbadge(j,"corner")}
    <button class="mn" data-kmenu="${j.id}" aria-label="Thao tác với job ${esc(j.code)}">⋯</button>
    <span class="t" title="${esc(j.title||"")}">${esc(j.title||"(chưa có tiêu đề)")}</span>
    ${desc?`<span class="ds">${esc(desc)}</span>`:""}
    <span class="tg">${tags}</span>
    ${j.returnNote&&isOpen(j.status)?`<span class="note-r" title="${esc(j.returnNote)}">↩ Trả về: ${esc(j.returnNote)}</span>`:""}
    ${(ll=>ll?`<span class="note-l ${ll.cls}" title="${esc(ll.text)}">${esc(ll.text)}</span>`:"")(lateLine(j))}
    ${(dn=>dn?`<span class="due-l ${dn.cls}" title="Hạn cont gần nhất: ${esc(dn.text)}">${svi("alarm")}${esc(dn.short)}</span>`:"")(dueNext(j))}
    ${j.blocker&&isOpen(j.status)&&!(lateState(j)&&j.lateAck&&j.blocker===j.lateAck.reason)?`<span class="note-b" title="${esc(j.blocker)}">${svi("warn")}${esc(j.blocker)}</span>`:""}
    ${all&&!team()?`<span class="pg" title="Việc xong ${done}/${all}"><i style="width:${Math.round(done/all*100)}%"></i></span>`:""}
    <span class="ft"><span class="av" style="background:${avColor(who)}" aria-hidden="true">${esc(initials(who))}</span><span class="who" title="${esc([j.fwd,j.company].filter(Boolean).join(" · ")||who)}">${esc(who)}${j.company&&j.company!==who?`<i class="co"> · ${esc(j.company)}</i>`:""}</span></span>
    <span class="asgl">${asgChip(j,true)}${timeTag(j)}${canEdit()&&nextStage(j)?`<button type="button" class="kn" data-knext="${esc(j.id)}" title="Chuyển sang ${esc(nextStage(j))}" aria-label="Chuyển ${esc(j.code)} sang bước ${esc(nextStage(j))}">Tiếp ${svi("right")}</button>`:""}</span>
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
  const cols=shown.map(st=>{
    const ci=stIdx(st);
    let arr=all.filter(j=>j.status===st);
    const n=arr.length;
    if(!isOpen(st))arr=arr.sort((a,b)=>(b.stageAt||0)-(a.stageAt||0)).slice(0,20);
    else arr.sort((a,b)=>(isLate(b)-isLate(a))||((b.priority==="Gấp")-(a.priority==="Gấp"))||(a.stageAt||0)-(b.stageAt||0));
    const lt=arr.filter(isLate).length,lim=num(S.stall[st]);
    const sub=!isOpen(st)?(n>arr.length?`${arr.length} gần nhất / ${n}`:`${n} job`):`${n} job${lt?` · <span class="bad">${lt} trễ</span>`:""}${lim?` · ngưỡng ${lim} ngày`:""}`;
    const cwn=kbColWs()[st];
    const thin=!n&&isOpen(st)?(S.kbOpen&&S.kbOpen.has(st)?" cempty open":" cempty"):"";
    return `<div class="col c${ci}${cwn?" cw-own":""}${thin}" data-col="${esc(st)}"${thin?` title="${esc(COLNAME[st]||st)}: chưa có job · bấm để mở"`:""}${cwn?` style="--cw:${cwn}px"`:""}><div class="col-h"><span class="nm">${esc(COLNAME[st]||st)}<span class="nr">${isOpen(st)?`<button class="add" data-addcol="${esc(st)}" title="Tạo job ở cột “${esc(st)}”" aria-label="Tạo job ở cột ${esc(st)}">+</button>`:""}<span class="n">${n}</span></span></span><span class="sub">${sub}</span>${st===DONE?archBtn():""}</div>
      <div class="col-b">${arr.map(kanbanCard).join("")||'<span class="none">Kéo thẻ vào đây</span>'}</div><span class="col-rz" title="Kéo để đổi độ rộng riêng cột này · bấm đúp: về độ rộng chung" aria-hidden="true"></span></div>`;
  }).join("");
  const nf=(S.group!=="__all"?1:0)+(S.svc?1:0);
  const tdn=S.loaded?todayData().n:0,dmn=open.filter(j=>{const d=dueNext(j);return d&&d.days<=2}).length;
  const kpi=`<div class="kpis" role="group" aria-label="Tóm tắt">
    <div class="kpi"><span class="ki ki-a">${svi("pkg")}</span><span><b>${open.length}</b><small>Lô đang làm</small></span></div>
    <button type="button" class="kpi" data-kpi="today"><span class="ki ki-g">${svi("okc")}</span><span><b>${tdn}</b><small>Cần làm hôm nay</small></span></button>
    ${late?`<button type="button" class="kpi" data-kbsum="late" aria-haspopup="true"><span class="ki ki-r${S.latePrev!=null&&S.latePrevK===S.group+"|"+S.svc+"|"+SPACE&&late>S.latePrev?" sym-wiggle":""}">${svi("warn")}</span><span><b>${late}</b><small>Job trễ</small></span></button>`:`<div class="kpi"><span class="ki ki-r">${svi("warn")}</span><span><b>0</b><small>Job trễ</small></span></div>`}
    <button type="button" class="kpi" data-kpi="today"><span class="ki ki-y">${svi("alarm")}</span><span><b>${dmn}</b><small>Sắp hết hạn cont</small></span></button></div>`;
  S.latePrev=late;S.latePrevK=S.group+"|"+S.svc+"|"+SPACE; // ô Job trễ lắc icon khi số trễ tăng (cùng bộ lọc)
  const _bh=kpi+`<div class="kb-bar"><button type="button" class="sm kb-fbtn${nf?" on":""}" data-kbf aria-expanded="${!!S.kbF}"><i class="fa fa-filter" aria-hidden="true"></i> Lọc${nf?` (${nf})`:""} ${S.kbF?"▴":"▾"}</button><span class="chips2 kg-sw" role="group" aria-label="Kiểu thẻ"><button type="button" data-kgon="1" class="${S.kgon?"on":""}" aria-pressed="${S.kgon}" title="Thẻ gọn: thấy nhiều lô hơn">Gọn</button><button type="button" data-kgon="0" class="${S.kgon?"":"on"}" aria-pressed="${!S.kgon}" title="Thẻ đủ: hiện mọi nhãn">Đủ</button></span>
    <span class="sum">${open.length} job đang mở${late?` · <button type="button" class="sumlink bad" data-kbsum="late" aria-haspopup="true">${late} job trễ ▾</button>`:""}${blk?` · <button type="button" class="sumlink" data-kbsum="blk" aria-haspopup="true">${blk} có vướng mắc ▾</button>`:""}</span>
    <div class="kb-f"${S.kbF?"":" hidden"}><select id="kbGroup" aria-label="Lọc theo FWD / công ty"><option value="__all">Tất cả FWD / cty (${S.jobs.length})</option>${groups.map(g=>`<option value="${esc(g)}" ${S.group===g?"selected":""}>${esc(g)}</option>`).join("")}</select>
    <select id="kbSvc" aria-label="Lọc theo loại dịch vụ"><option value="">Mọi dịch vụ</option>${SERVICES.map(s=>`<option value="${s}" ${S.svc===s?"selected":""}>${s} · ${SERVICE_NAME[s]}</option>`).join("")}</select>
    <button type="button" class="sm${S.bulkOn?" on":""}" data-bulk="toggle" title="Chọn nhiều thẻ để chuyển bước / giao việc cùng lúc">${svi("sqchk")}Chọn nhiều</button>
    <span class="kbw" title="Độ rộng chung các cột (kéo thanh). Kéo mép phải một cột để đổi riêng cột đó, bấm đúp mép để trả về độ rộng chung"><button type="button" class="sm ghost" data-kbw="-" aria-label="Thu hẹp cột">−</button><input type="range" id="kbW" min="150" max="360" step="10" value="${kbColW()}" aria-label="Độ rộng cột"><button type="button" class="sm ghost" data-kbw="+" aria-label="Nới rộng cột">+</button><button type="button" class="sm" data-kbw="fit" title="Chia đều cho vừa màn hình">Vừa màn hình</button></span>${nf?`<button type="button" class="sm ghost" data-kbfx>✕ Bỏ lọc</button>`:""}</div></div>
    <div class="kb-pg" role="tablist" aria-label="Các bước quy trình">${shown.map((st,i)=>`<button type="button" role="tab" data-kbpg="${i}">${esc(COLNAME[st]||st)}<i>${all.filter(j=>j.status===st).length}</i></button>`).join("")}</div>
    <div class="kb" style="--colw:${kbColW()}px">${cols}</div>`;
  if(el.dataset.v==="board"&&el.querySelector(":scope>.kb"))morphHTML(el,_bh);else el.innerHTML=_bh;el.dataset.v="board";odoKpi(el);
  kbPager(el);
}
/* điện thoại: Quy trình cố định như app thật — phần đầu đứng yên, bảng vừa khít tới thanh tab dưới, trang không cuộn, chỉ danh sách thẻ trong cột cuộn dọc */
const kbMob=()=>innerWidth<=780;
function kbLock(){const kb=document.querySelector("#content .kb"),on=S.view==="board"&&kbMob()&&!!kb;
  document.documentElement.classList.toggle("kb-lock",on);if(!kb)return;if(!on){kb.style.height="";return}
  if(scrollY)scrollTo(0,0);
  const tb=document.querySelector(".tabs"),vh=window.visualViewport?visualViewport.height:innerHeight;
  const bot=tb&&tb.offsetHeight&&getComputedStyle(tb).position==="fixed"?Math.min(vh,tb.getBoundingClientRect().top):vh;
  const h=Math.max(240,Math.floor(bot-kb.getBoundingClientRect().top-8));if(kb.style.height!==h+"px")kb.style.height=h+"px"}
addEventListener("resize",()=>requestAnimationFrame(kbLock));addEventListener("orientationchange",()=>setTimeout(kbLock,300));
if(window.visualViewport)visualViewport.addEventListener("resize",()=>requestAnimationFrame(kbLock));
/* điện thoại: mỗi lần thấy 1 cột, lướt ngang sang bước sau; dải tên bước ở trên để biết đang ở đâu và bấm nhảy cột */
function kbPager(el){const kb=el.querySelector(".kb"),pg=el.querySelector(".kb-pg");if(!kb||!pg)return;
  const cols=[...kb.querySelectorAll(":scope>.col")],bs=[...pg.querySelectorAll("button")];
  bs.forEach((b,i)=>{const c=cols[i];if(c){const v=getComputedStyle(c).getPropertyValue("--c").trim();if(v)b.style.setProperty("--c",v)}});
  const step=()=>cols.length>1?cols[1].offsetLeft-cols[0].offsetLeft:kb.clientWidth||1;
  const mark=()=>{const i=Math.max(0,Math.min(cols.length-1,Math.round(kb.scrollLeft/step())));if(kb.clientWidth)S.kbCol=i;
    bs.forEach((b,k)=>{const on=k===i;if(b.classList.contains("on")!==on){b.classList.toggle("on",on);b.setAttribute("aria-selected",on);if(on)pg.scrollTo({left:b.offsetLeft-(pg.clientWidth-b.offsetWidth)/2,behavior:"smooth"})}})};
  kb._mark=mark;if(!kb._pg){kb._pg=1;let raf=0;kb.addEventListener("scroll",()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>kb._mark())},{passive:true})}
  pg.onclick=e=>{const b=e.target.closest("[data-kbpg]");if(!b)return;const c=cols[+b.dataset.kbpg];if(c)kb.scrollTo({left:c.offsetLeft-cols[0].offsetLeft,behavior:"smooth"})};
  kbLock();requestAnimationFrame(()=>{kbLock();if(!kb.scrollLeft&&S.kbCol&&getComputedStyle(pg).display!=="none"&&cols[S.kbCol])kb.scrollLeft=cols[S.kbCol].offsetLeft-cols[0].offsetLeft;mark()});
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
    <button data-ka="copy" role="menuitem"><i>${svi("copy")}</i>Copy tóm tắt job</button><hr>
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
});
/* iPhone: bàn phím bật lên có thể che ô đang gõ (ô chat ở đáy phiếu) → cuộn ô đó vào giữa vùng còn thấy */
(function(){if(!/iPhone|iPad|iPod/i.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)))return;
  document.addEventListener("focusin",e=>{const t=e.target;if(!t.matches||!t.matches("input:not([type=checkbox]):not([type=radio]),textarea,select"))return;
    setTimeout(()=>{const vv=window.visualViewport,r=t.getBoundingClientRect(),h=vv?vv.height:innerHeight;if(r.bottom>h-12||r.top<60)try{t.scrollIntoView({block:"center",behavior:"smooth"})}catch(_){}},350)})})();
/* Quay lại từ phiếu job: nút Back / vuốt quay lại của trình duyệt (iPhone Safari, Android) và vuốt từ trái qua phải trên phiếu (cả khi mở bằng app cài trên màn hình chính) */
let detSkip=false;
const detOverlay=()=>{const d=$("#detail");return !!d&&getComputedStyle(d).position==="fixed"};
function detNav(open){try{const st=history.state&&history.state.sj;
  if(open&&!st&&detOverlay())history.pushState({...(history.state||{}),sj:1},"");
  else if(!open&&st){detSkip=true;history.back()}}catch(e){}}
addEventListener("popstate",()=>{if(detSkip){detSkip=false;return}
  if(S.sel&&!(history.state&&history.state.sj)){document.body.classList.add("ios-snap");window.__detDragCancel&&window.__detDragCancel();detReset();S.sel=null;renderAll(true)}});
/* ===== Hiệu ứng thần đèn (Genie, như macOS) — máy tính, giao diện iOS =====
   Một bản sao duy nhất của phiếu; mỗi khung hình: co dọc trục chính + co trục phụ, và cắt theo đường viền phễu cong (clip-path 2×61 điểm)
   → mép cong liền, không răng cưa, không khựng (trước đây 44 lát nhân bản làm khựng 200ms và lộ bậc). Đích: thẻ job; không thấy thẻ thì đáy màn hình. */
const genieOk=()=>iosOn()&&!iosCalm()&&matchMedia("(min-width:781px)").matches&&!!Element.prototype.animate;
function genie(src,target,dir,done){
  const r=src.getBoundingClientRect();if(!r.width||!r.height){done&&done();return}
  let t=target&&target.getBoundingClientRect?target.getBoundingClientRect():null;
  if(!t||!t.width||t.bottom<0||t.top>innerHeight||t.right<0||t.left>innerWidth)t={left:innerWidth/2-28,top:innerHeight-10,width:56,height:10};
  const tc={x:t.left+t.width/2,y:t.top+t.height/2},rc={x:r.left+r.width/2,y:r.top+r.height/2};
  const X=Math.abs(tc.x-rc.x)>Math.abs(tc.y-rc.y),near=X?tc.x<rc.x:tc.y<rc.y;
  const rS=X?r.left:r.top,rLen=X?r.width:r.height,rC=X?r.top:r.left,rCs=X?r.height:r.width;
  const tLen=Math.max(10,X?t.width:t.height),tCs=Math.max(10,X?t.height:t.width),tCc=X?tc.y:tc.x,tS=X?t.left:t.top;
  const edge=near?tS+tLen:tS,gap=near?rS-edge:edge-(rS+rLen),Lf=Math.max(140,Math.abs(gap)+rLen*.6);
  const cl=x=>x<0?0:x>1?1:x,Lp=(a,b,k)=>a+(b-a)*k,COS=x=>(1-Math.cos(Math.PI*x))/2;
  const SOFT=x=>{x=cl(x);return x<.5?8*x*x*x*x:1-Math.pow(-2*x+2,4)/2},EIN=x=>Math.pow(cl(x),2.2);
  const st=src.scrollTop||0,cs=getComputedStyle(src);
  const c=src.cloneNode(true);c.removeAttribute("id");c.querySelectorAll("[id]").forEach(e=>e.removeAttribute("id"));c.classList.remove("ios-in");
  c.style.cssText=`position:absolute;left:0;top:${-st}px;width:${r.width}px;min-height:${r.height+st}px;height:auto;margin:0;max-height:none;overflow:visible;transform:none;animation:none;transition:none;box-shadow:none;border-radius:0;visibility:visible;background:${cs.backgroundColor==="rgba(0, 0, 0, 0)"?"var(--surface)":cs.backgroundColor}`;
  const w=document.createElement("div");w.className="genie";w.setAttribute("aria-hidden","true");
  w.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:70;pointer-events:none;overflow:hidden;background:var(--surface);transform-origin:0 0;will-change:transform,clip-path,opacity;contain:layout paint`;
  w.appendChild(c);
  const P=60,K=44,DUR=dir==="out"?720:640,fr=[];
  for(let k=0;k<=K;k++){const p=k/K,bend=SOFT(p/.55),sl=dir==="out"?EIN((p-.16)/.84):SOFT((p-.16)/.84);
    const ms=near?Lp(rS,edge-tLen,sl):Lp(rS,edge,sl),km=Lp(1,tLen/rLen,sl);
    const top=[],bot=[];let mn=1e9,mx=-1e9;
    for(let j=0;j<=P;j++){const aa=j/P*rLen,m=ms+aa*km,u=near?m-edge:edge-m,g=COS(cl(u/Lf));
      const fs=Lp(tCs,rCs,g),fc=Lp(tCc,rC+rCs/2,g),w2=Lp(rCs,fs,bend),cc=Lp(rC+rCs/2,fc,bend);
      top.push([aa,cc-w2/2]);bot.push([aa,cc+w2/2]);mn=Math.min(mn,cc-w2/2);mx=Math.max(mx,cc+w2/2)}
    const sc=Math.max(.02,(mx-mn)/rCs),c0=mn;
    const loc=v=>(v-c0)/sc; // toạ độ trục phụ trong bản sao (trước khi co)
    const pts=top.concat(bot.reverse()).map(([aa,v])=>X?`${aa.toFixed(1)}px ${loc(v).toFixed(1)}px`:`${loc(v).toFixed(1)}px ${aa.toFixed(1)}px`);
    const tr=X?`translate3d(${(ms-r.left).toFixed(2)}px,${(c0-r.top).toFixed(2)}px,0) scale(${km.toFixed(4)},${sc.toFixed(4)})`
              :`translate3d(${(c0-r.left).toFixed(2)}px,${(ms-r.top).toFixed(2)}px,0) scale(${sc.toFixed(4)},${km.toFixed(4)})`;
    fr.push({transform:tr,clipPath:`polygon(${pts.join(",")})`,opacity:p>.9?(1-COS((p-.9)/.1)).toFixed(3):1})}
  if(dir!=="out")fr.reverse();
  document.body.appendChild(w);
  const an=w.animate(fr,{duration:DUR,easing:"linear",fill:"forwards"});
  an.finished.catch(()=>{}).then(()=>{w.remove();done&&done()})}
const genieCard=id=>[...document.querySelectorAll(`[data-open="${CSS.escape(id)}"]`)].find(e=>e.offsetParent)||null;
/* ===== Thần đèn thật (WebGL) — máy tính, giao diện iOS =====
   1) Lúc máy rảnh sau khi mở phiếu: chụp phiếu thành ảnh (html-to-image, MIT); nội dung đổi thì chụp lại.
   2) Đóng phiếu: card đồ hoạ uốn lưới 64×4 ô theo phễu → nội dung bị bẻ cong thật như macOS, mượt 60 khung/giây.
   3) Không có WebGL / chụp lỗi: thu nhỏ bay vào thẻ (chỉ dùng transform, luôn mượt). Mở phiếu: phóng ra từ thẻ. */
let H2I=null;
function h2iLoad(){return H2I||(H2I=new Promise((res,rej)=>{if(window.htmlToImage)return res(window.htmlToImage);const sc=document.createElement("script");sc.src="html-to-image.js?v=1.11.11";sc.onload=()=>window.htmlToImage?res(window.htmlToImage):rej(new Error("h2i"));sc.onerror=()=>{H2I=null;rej(new Error("h2i"))};document.head.appendChild(sc)}))}
const GS={ver:0,snap:null,busy:null,t:0,mo:null,fontCSS:""}; // không nhúng font web (stylesheet khác tên miền không đọc được): ảnh chụp dùng font hệ thống, đủ cho 0,6 giây hiệu ứng
const gsEl=()=>$("#detail");
async function gsCapture(){const el=gsEl();if(!el||!S.sel||!genieOk()||!detOverlay())return null;
  const lib=await h2iLoad(),ver=GS.ver,id=S.sel,w=el.clientWidth,h=el.scrollHeight,dpr=Math.min(1.5,devicePixelRatio||1);
  if(GS.fontCSS==null){try{GS.fontCSS=await lib.getFontEmbedCSS(el)}catch(e){GS.fontCSS=""}}
  const bg=getComputedStyle(el).backgroundColor;
  const cv=await lib.toCanvas(el,{pixelRatio:dpr,width:w,height:h,cacheBust:false,fontEmbedCSS:GS.fontCSS||undefined,skipFonts:!GS.fontCSS,
    backgroundColor:bg==="rgba(0, 0, 0, 0)"?getComputedStyle(document.documentElement).getPropertyValue("--surface").trim()||"#fff":bg,
    imagePlaceholder:"data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
    filter:n=>!(n.classList&&(n.classList.contains("genie")||n.classList.contains("cbadge"))),
    style:{transform:"none",animation:"none",transition:"none",position:"static",inset:"auto",top:"auto",left:"auto",right:"auto",bottom:"auto",margin:"0",width:w+"px",height:h+"px",maxHeight:"none",overflow:"visible",visibility:"visible",boxShadow:"none",borderRadius:"0"}});
  if(S.sel!==id)return null;
  GS.snap={id,ver,cv,w,h,dpr};return GS.snap}
function gsSchedule(ms){clearTimeout(GS.t);if(!genieOk())return;GS.t=setTimeout(()=>{const go=()=>{if(GS.busy)return gsSchedule(800);GS.busy=gsCapture().catch(()=>null).finally(()=>{GS.busy=null})};window.requestIdleCallback?requestIdleCallback(go,{timeout:600}):go()},ms||700)}
function gsWatch(){const el=gsEl();if(!el||GS.mo)return;
  const noise=m=>{const n=m.target.nodeType===1?m.target:m.target.parentElement;return !n||(m.type==="attributes"&&(n===el||!!n.closest(".dnav")))};
  GS.mo=new MutationObserver(ms=>{if(ms.every(noise))return;GS.ver++});GS.mo.observe(el,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["value","class","open","checked"]});
  /* không chụp lại khi sửa / gõ: mỗi lần chụp chiếm máy ~0,6–1 giây; ảnh hơi cũ vẫn đủ cho 0,6 giây hiệu ứng */}
/* --- WebGL --- */
let GLX=null;
function glx(){if(GLX!==null)return GLX;try{const c=document.createElement("canvas");const g=c.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:true})||c.getContext("experimental-webgl");if(!g)return GLX=false;
  const sh=(t,src)=>{const o=g.createShader(t);g.shaderSource(o,src);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o};
  const pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,"attribute vec2 p;attribute vec2 t;uniform vec2 R;varying vec2 v;void main(){v=t;gl_Position=vec4(p.x/R.x*2.0-1.0,1.0-p.y/R.y*2.0,0.0,1.0);}"));
  g.attachShader(pr,sh(g.FRAGMENT_SHADER,"precision mediump float;uniform sampler2D s;uniform float op;varying vec2 v;void main(){gl_FragColor=texture2D(s,v)*op;}"));
  g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))return GLX=false;
  c.className="genie";c.setAttribute("aria-hidden","true");c.style.cssText="position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:70;pointer-events:none";
  return GLX={c,g,pr,pb:g.createBuffer(),tb:g.createBuffer(),ib:g.createBuffer(),tex:g.createTexture(),uR:g.getUniformLocation(pr,"R"),uO:g.getUniformLocation(pr,"op"),aP:g.getAttribLocation(pr,"p"),aT:g.getAttribLocation(pr,"t")}}catch(e){return GLX=false}}
/* vẽ thần đèn: src = toạ độ khung phiếu trên màn hình, img = ảnh phiếu đã cắt đúng phần đang nhìn */
function glGenie(rect,img,target,dir,done){const X0=glx();if(!X0){done&&done(false);return false}
  const {c,g,pr}=X0,dpr=Math.min(2,devicePixelRatio||1),VW=innerWidth,VH=innerHeight;
  c.width=Math.round(VW*dpr);c.height=Math.round(VH*dpr);g.viewport(0,0,c.width,c.height);
  let t=target&&target.getBoundingClientRect?target.getBoundingClientRect():null;
  if(!t||!t.width||t.bottom<0||t.top>VH||t.right<0||t.left>VW)t={left:VW/2-28,top:VH-10,width:56,height:10};
  const r=rect,tc={x:t.left+t.width/2,y:t.top+t.height/2},rc={x:r.left+r.width/2,y:r.top+r.height/2};
  const X=Math.abs(tc.x-rc.x)>Math.abs(tc.y-rc.y),near=X?tc.x<rc.x:tc.y<rc.y;
  const rS=X?r.left:r.top,rLen=X?r.width:r.height,rC=X?r.top:r.left,rCs=X?r.height:r.width;
  const tLen=Math.max(10,X?t.width:t.height),tCs=Math.max(10,X?t.height:t.width),tCc=X?tc.y:tc.x,tS=X?t.left:t.top;
  const edge=near?tS+tLen:tS,gap=near?rS-edge:edge-(rS+rLen),Lf=Math.max(140,Math.abs(gap)+rLen*.6);
  const cl=x=>x<0?0:x>1?1:x,Lp=(a,b,k)=>a+(b-a)*k,COS=x=>(1-Math.cos(Math.PI*x))/2;
  const SOFT=x=>{x=cl(x);return x<.5?8*x*x*x*x:1-Math.pow(-2*x+2,4)/2},EIN=x=>Math.pow(cl(x),2.2);
  const NM=72,NC=4,nv=(NM+1)*(NC+1),pos=new Float32Array(nv*2),tex=new Float32Array(nv*2),idx=new Uint16Array(NM*NC*6);
  for(let i=0;i<=NM;i++)for(let j=0;j<=NC;j++){const k=(i*(NC+1)+j)*2,a=i/NM,b=j/NC;if(X){tex[k]=a;tex[k+1]=b}else{tex[k]=b;tex[k+1]=a}}
  let q=0;for(let i=0;i<NM;i++)for(let j=0;j<NC;j++){const A=i*(NC+1)+j,B=A+1,C=A+NC+1,D=C+1;idx.set([A,C,B,B,C,D],q);q+=6}
  g.useProgram(pr);
  g.bindTexture(g.TEXTURE_2D,X0.tex);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.bindBuffer(g.ARRAY_BUFFER,X0.tb);g.bufferData(g.ARRAY_BUFFER,tex,g.STATIC_DRAW);g.enableVertexAttribArray(X0.aT);g.vertexAttribPointer(X0.aT,2,g.FLOAT,false,0,0);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,X0.ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,idx,g.STATIC_DRAW);
  g.uniform2f(X0.uR,VW,VH);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  const frame=p=>{const bend=SOFT(p/.55),sl=dir==="out"?EIN((p-.16)/.84):SOFT((p-.16)/.84);
    const ms=near?Lp(rS,edge-tLen,sl):Lp(rS,edge,sl),km=Lp(1,tLen/rLen,sl);
    for(let i=0;i<=NM;i++){const aa=i/NM*rLen,m=ms+aa*km,u=near?m-edge:edge-m,gg=COS(cl(u/Lf));
      const fs=Lp(tCs,rCs,gg),fc=Lp(tCc,rC+rCs/2,gg),w2=Lp(rCs,fs,bend),cc=Lp(rC+rCs/2,fc,bend),c0=cc-w2/2;
      for(let j=0;j<=NC;j++){const k=(i*(NC+1)+j)*2,cv=c0+w2*j/NC;if(X){pos[k]=m;pos[k+1]=cv}else{pos[k]=cv;pos[k+1]=m}}}
    g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
    g.bindBuffer(g.ARRAY_BUFFER,X0.pb);g.bufferData(g.ARRAY_BUFFER,pos,g.DYNAMIC_DRAW);g.enableVertexAttribArray(X0.aP);g.vertexAttribPointer(X0.aP,2,g.FLOAT,false,0,0);
    g.uniform1f(X0.uO,p>.88?1-COS((p-.88)/.12):1);g.drawElements(g.TRIANGLES,idx.length,g.UNSIGNED_SHORT,0)};
  const DUR=dir==="out"?640:560;document.body.appendChild(c);
  const t0=performance.now();frame(dir==="out"?0:1);
  const tick=now=>{let p=(now-t0)/DUR;if(p>=1){g.clear(g.COLOR_BUFFER_BIT);c.remove();done&&done(true);return}frame(dir==="out"?p:1-p);requestAnimationFrame(tick)};
  requestAnimationFrame(tick);return true}
/* dự phòng: thu nhỏ bay vào thẻ / phóng ra từ thẻ (chỉ transform + opacity) */
function zoomTo(el,target,dir,done){const r=el.getBoundingClientRect();let t=target&&target.getBoundingClientRect?target.getBoundingClientRect():null;
  if(!t||!t.width||t.bottom<0||t.top>innerHeight)t={left:innerWidth/2-28,top:innerHeight-10,width:56,height:10};
  const sx=t.width/r.width,sy=t.height/r.height,tx=t.left-r.left,ty=t.top-r.top;
  const A={transform:"none",opacity:1,borderRadius:"0px"},B={transform:`translate(${tx}px,${ty}px) scale(${sx},${sy})`,opacity:0,borderRadius:`${Math.round(14/Math.min(sx,sy))}px`};
  const an=el.animate(dir==="out"?[A,{opacity:1,offset:.7},B]:[B,{opacity:1,offset:.3},A],{duration:dir==="out"?420:460,easing:dir==="out"?"cubic-bezier(.4,0,.2,1)":"cubic-bezier(.2,.8,.2,1)",fill:dir==="out"?"forwards":"none"});
  el.style.transformOrigin="0 0";an.finished.catch(()=>{}).then(()=>{el.style.transformOrigin="";done&&done()});return an}
/* mở phiếu: thẻ nở thành phiếu — phóng đều 2 chiều (chữ không méo) + khung bo góc lớn dần từ đúng kích thước thẻ */
function zoomIn(el,target){const r=el.getBoundingClientRect();let t=target&&target.getBoundingClientRect?target.getBoundingClientRect():null;
  if(!t||!t.width||!r.width||t.bottom<0||t.top>innerHeight)return zoomTo(el,target,"in");
  const s=Math.max(.12,Math.min(1,t.width/r.width)),tx=t.left-r.left,ty=t.top-r.top,hb=Math.max(0,r.height-t.height/s),rad=(12/s).toFixed(1);
  el.style.transformOrigin="0 0";
  const an=el.animate([{transform:`translate(${tx}px,${ty}px) scale(${s})`,clipPath:`inset(0px 0px ${hb}px 0px round ${rad}px)`,opacity:.5},{opacity:1,offset:.3},{transform:"translate(0px,0px) scale(1)",clipPath:"inset(0px 0px 0px 0px round 0px)",opacity:1}],{duration:500,easing:"cubic-bezier(.22,.9,.24,1)"});
  an.finished.catch(()=>{}).then(()=>{el.style.transformOrigin=""});return an}
/* cắt ảnh chụp đúng phần đang nhìn (theo vị trí cuộn) */
function gsCrop(sn,el){const st=el.scrollTop||0,w=el.clientWidth,h=el.clientHeight,d=sn.dpr,c=document.createElement("canvas");
  c.width=Math.round(w*d);c.height=Math.round(h*d);c.getContext("2d").drawImage(sn.cv,0,Math.round(st*d),Math.round(w*d),Math.round(h*d),0,0,c.width,c.height);return c}
/* đóng phiếu có thần đèn: ảnh sẵn → chạy ngay; ảnh cũ → chụp nhanh (tối đa 260ms); không được → thu nhỏ bay vào thẻ */
async function genieClose(el,card,after){
  const box=el.getBoundingClientRect(),rect={left:box.left+el.clientLeft,top:box.top+el.clientTop,width:el.clientWidth,height:el.clientHeight};
  const okSn=x=>x&&x.id===S.sel&&x.w===el.clientWidth?x:null;
  let sn=okSn(GS.snap);
  if(!sn&&glx()){clearTimeout(GS.t);try{sn=okSn(await Promise.race([GS.busy||gsCapture(),new Promise(r=>setTimeout(()=>r(null),900))]))}catch(e){sn=null}}
  let ok=false;if(sn){try{ok=glGenie(rect,gsCrop(sn,el),card,"out")}catch(e){ok=false;try{GLX&&GLX.c.remove()}catch(_){}}}
  if(ok){el.style.visibility="hidden";after();return}
  zoomTo(el,card,"out",()=>{el.getAnimations().forEach(a=>a.cancel());after()})}
function iosHide(el,ms){if(!el||el.hidden)return;if(!iosOn()||iosCalm()){el.hidden=true;return}clearTimeout(el._iosH);el.classList.add("ios-out");el._iosH=setTimeout(()=>{el.classList.remove("ios-out");el.hidden=true},ms||300)}
const detKids=()=>[...document.querySelectorAll("#main>:not(.bar)")];
function detReset(){const d=$("#detail");d.style.transition=d.style.transform=d.style.boxShadow=d.style.willChange="";document.body.classList.remove("ios-drag")}
function detKidsClear(){detKids().forEach(k=>{k.style.transition=k.style.transform=""});requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove("ios-snap")))}
function detDone(){document.body.classList.add("ios-snap");detKids().forEach(k=>{k.style.transition="none";k.style.transform="none"});detReset();if(history.state&&history.state.sj){history.back()}else{S.sel=null;renderAll(true)}}
/* đóng phiếu: trượt ra phải, trang dưới trôi về chỗ cũ (lò xo mượt), rồi mới đóng */
function detClose(fromSwipe,v){const d=$("#detail");
  if(!fromSwipe&&genieOk()&&detOverlay()&&S.sel){if(d._closing)return;d._closing=1;genieClose(d,genieCard(S.sel),()=>{d._closing=0;detDone()});return}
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
function iosGo(fn,dir){if(!iosOn()||iosCalm()||!document.startViewTransition){fn();return}
  if(document.hidden){fn();return}document.documentElement.dataset.vt=dir||"";try{const t=document.startViewTransition(fn);t.ready.catch(()=>{});t.updateCallbackDone.catch(()=>{});t.finished.catch(()=>{}).finally(()=>{delete document.documentElement.dataset.vt})}catch(e){delete document.documentElement.dataset.vt;fn()}}
function iosTabDir(v){const bs=[...document.querySelectorAll(".bar .tabs button[data-view]")].filter(b=>b.offsetWidth),i=bs.findIndex(b=>b.dataset.view===v),k=bs.findIndex(b=>b.dataset.view===S.view);return i>k?"r":"l"}
function renderMain(){
  document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.view===S.view));iosIndAll();
  document.body.classList.toggle("view-board",S.view==="board");document.documentElement.dataset.view=S.view;requestAnimationFrame(kbLock);document.body.classList.toggle("view-archive",S.view==="archive");document.body.classList.toggle("view-report",S.view==="report"||S.view==="sum"||S.view==="today"||S.view==="mail");if(S.view!=="board")closeKmenu();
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
  document.body.classList.toggle("view-report",S.view==="report"||S.view==="sum"||S.view==="today"||S.view==="mail"||S.view==="od");
  if(S.view==="od"){renderOd(el);return}
  if(S.view==="mail"&&!mailOn())S.view="today";
  if(S.view==="team"){renderTeam(el);return}
  mjWatch();mlWatch();
  if(S.view==="mail"){renderMail(el);mjPaint();return}
  if(S.view==="report"){renderReport(el);return}
  if(S.view==="sum"){renderSum(el);return}
  if(S.view==="today"){renderToday(el);mjPaint();return}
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
