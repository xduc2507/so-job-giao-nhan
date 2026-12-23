/* ---------- Lưu trữ: job xong từ các tháng trước (tự chuyển vào ngày 1 hằng tháng), xem theo tháng, tìm, mở lại ---------- */
function archJobs(){return visibleJobs(true).filter(isArch).sort((a,b)=>(b.stageAt||0)-(a.stageAt||0))}
function archBtn(){const all=S.jobs.filter(isArch).length;if(!all)return "";const q=S.q?S.view==="board"&&(()=>{const v=S.view;S.view="archive";const n=archJobs().length;S.view=v;return n})():0;
  return `<button type="button" class="ghost sm archbtn" data-arch="1" title="Job hoàn thành / thất bại từ các tháng trước">${svi("arch")}Lưu trữ <b>${all}</b>${S.q&&q?` · <span class="bad">${q} khớp tìm kiếm</span>`:""}</button>`}
function renderArchive(el){
  const js=archJobs(),m=new Map();
  js.forEach(j=>{const k=ymOf(j.stageAt||j.updatedAt||j.createdAt);(m.get(k)||m.set(k,[]).get(k)).push(j)});
  const lb=k=>`Tháng ${String(k%100).padStart(2,"0")}/${Math.floor(k/100)}`;
  const grp=[...m.entries()].map(([k,arr],i)=>{const ok=arr.filter(j=>j.status===DONE).length,fl=arr.length-ok;
    return `<details class="arch-m"${i===0||S.q?" open":""}><summary><b>${lb(k)}</b><span class="muted">${arr.length} job${fl?` · ${ok} hoàn thành · ${fl} thất bại`:""}</span></summary><div class="list">${arr.map(jobRow).join("")}</div></details>`}).join("");
  el.innerHTML=`<div class="arch"><div class="arch-h"><div><h2>${svi("arch")}Lưu trữ</h2><span class="muted">Job hoàn thành hoặc thất bại từ tháng trước tự chuyển vào đây ngày 1 hằng tháng. Muốn làm tiếp lô nào thì mở ra và chuyển lại bước.</span></div>
    <button type="button" class="sm" data-arch="0">← Quy trình</button></div>
    ${grp||`<div class="empty"><b>${S.q?"Không có job lưu trữ khớp tìm kiếm":"Chưa có job lưu trữ"}</b>${S.q?"Thử từ khoá khác.":"Job xong trong tháng này vẫn nằm ở cột Hoàn thành đến hết tháng."}</div>`}</div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-arch]");if(!b)return;e.preventDefault();e.stopPropagation();
  const go=b.dataset.arch==="1"?"archive":"board";if(S.sel){S.sel=null}iosGo(()=>{S.view=go;S.qBack=null;renderAll(true)},go==="archive"?"r":"l")},true);
/* Rà sáng: những lô dễ sót, không cần đặt hạn */
const rvOpen=()=>{try{return localStorage.getItem("sojob.rvOpen")!=="0"}catch(e){return true}};
document.addEventListener("toggle",e=>{if(e.target.id==="rvBox")try{localStorage.setItem("sojob.rvOpen",e.target.open?"1":"0")}catch(x){}},true);
function reviewHtml(){
  const open=visibleJobs(true).filter(j=>isOpen(j.status));
  const G=[["Đứng yên quá ngưỡng / quá hạn",j=>isLate(j),j=>isOverdue(j)?`quá hạn ${-dayDiff(j.deadline)} ngày`:`đứng yên ${stageDays(j)} ngày (ngưỡng ${num(S.stall[j.status])})`],
    ["Đang vướng mắc",j=>!!j.blocker,j=>j.blocker],
    ["Bị trả về",j=>!!j.returnNote,j=>j.returnNote],
    ["Chưa hoàn cược cont",depositPending,j=>j.deposit||"chưa ghi"],
    ["Nhập Ksmart",j=>j.status==="Nhập Ksmart",j=>`${num(j.debitAmount)?fmt(j.debitAmount,j.debitCurrency)+" "+(j.debitCurrency||"VND"):"chưa ghi số tiền"}${j.debitDate?" · gửi debit "+dmy(j.debitDate):""}`]];
  const parts=G.map(([name,f,why])=>{const arr=open.filter(f);if(!arr.length)return"";
    return `<div class="rv-g"><span class="rv-h">${name}<span class="mono">${arr.length}</span></span>${arr.map(j=>`<div class="rv" data-open="${j.id}" tabindex="0"><span class="mono">${esc(j.code)}</span><span class="t">${esc(j.title||"(chưa có tiêu đề)")}<small>${esc(groupKey(j))} · ${esc(j.status)} · ${esc(why(j))}</small></span><span class="pill svc">${svcTag(j)}</span></div>`).join("")}</div>`}).filter(Boolean);
  const stall=boss()?`<details class="rv-set"><summary>${svi("gear")}Ngưỡng tô đỏ: lô đứng yên quá bao nhiêu ngày ở mỗi bước (0 = tắt)</summary><div class="stall-grid">${STAGES.filter(isOpen).map(st=>`<label class="fld"><span>${esc(st)}</span><input type="number" min="0" step="1" inputmode="numeric" data-stall="${esc(st)}" value="${esc(S.stall[st]??"")}"></label>`).join("")}</div></details>`:"";
  return `<details class="review" id="rvBox"${rvOpen()?" open":""}><summary>Rà sáng: lô dễ sót <span class="mono">${parts.length?open.filter(j=>G.some(g=>g[1](j))).length:0}</span></summary>${parts.join("")||'<p class="rv-ok">Không có lô nào đứng yên, vướng mắc hay chờ thu tiền. Tốt!</p>'}${stall}</details>`;
}
function renderPlan(el){
  if(el.dataset.v!=="plan"||!$("#pa-text")){
    el.dataset.v="plan";
    el.innerHTML=`<div class="plan-add">
      <input id="pa-text" placeholder="Gõ việc cần làm rồi nhấn Enter" aria-label="Việc cần làm">
      <select id="pa-job" aria-label="Thuộc job"></select>
      <input id="pa-due" type="date" aria-label="Hạn">
      <button id="pa-add" class="primary">Thêm</button></div><div id="planList"></div>`;
  }
  const sel=$("#pa-job");
  if(document.activeElement!==sel){
    const v=sel.value,opts=S.jobs.filter(j=>isOpen(j.status)).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
    sel.innerHTML=`<option value="">Việc riêng (không thuộc job)</option>`+opts.map(j=>`<option value="${esc(j.id)}">${esc(j.code)} · ${esc(groupKey(j))} · ${esc((j.title||"").slice(0,40))}</option>`).join("");
    if(opts.some(j=>j.id===v))sel.value=v;
  }
  const q=S.q.toLowerCase(),items=[];
  visibleJobs(true).filter(j=>isOpen(j.status)).forEach(j=>(j.tasks||[]).forEach((t,i)=>{if(!t.done)items.push({j,t,i,due:t.due||j.deadline||""})}));
  if(S.group==="__all")S.todos.filter(t=>!t.done&&(!q||String(t.text).toLowerCase().includes(q))).forEach(t=>items.push({todo:t,due:t.due||""}));
  const L=$("#planList");
  const rv=reviewHtml();
  if(!items.length){L.innerHTML=rv+`<div class="empty"><b>Chưa có việc nào đang chờ</b>Gõ việc vào ô phía trên, chọn job (hoặc để “Việc riêng”) và ngày hạn rồi nhấn Enter.</div>`;return}
  const B=[["Quá hạn",k=>k!==null&&k<0],["Hôm nay",k=>k===0],["7 ngày tới",k=>k!==null&&k>0&&k<=7],["Sau đó",k=>k!==null&&k>7],["Chưa có hạn",k=>k===null]];
  L.innerHTML=rv+B.map(([name,f])=>{
    const arr=items.filter(x=>f(dayDiff(x.due))).sort((a,b)=>(a.due||"").localeCompare(b.due||""));if(!arr.length)return"";
    return `<div class="grp-h"><span>${name}</span><span class="mono">${arr.length}</span></div>`+arr.map(x=>{
      if(x.todo){const t=x.todo;return `<div class="plan-task"><input type="checkbox" data-ptodo="${esc(t.id)}" id="pd-${esc(t.id)}" aria-label="Đánh dấu xong">
        <label for="pd-${esc(t.id)}">${esc(t.text)}</label>
        <span class="sub2">Việc riêng${t.due?" · hạn "+dmy(t.due):""}<button class="x" data-todel="${esc(t.id)}" aria-label="Xoá việc">✕</button></span></div>`}
      const{j,t,i}=x;return `<div class="plan-task"><input type="checkbox" data-ptask="${j.id}:${i}" id="pt-${j.id}-${i}" aria-label="Đánh dấu xong">
        <label for="pt-${j.id}-${i}">${j.priority==="Gấp"?'<span class="urgent">GẤP · </span>':""}${esc(t.text)}</label>
        <span class="sub" data-open="${j.id}">${esc(j.code)} · ${esc(j.title)} · ${esc(groupKey(j))} · ${esc(j.status)}${x.due?" · hạn "+dmy(x.due):""}${t.due?" (riêng việc này)":""}</span></div>`}).join("");
  }).join("");
}
function addPlanItem(){
  const ti=$("#pa-text"),text=ti.value.trim();if(!text){ti.focus();return}
  const jid=$("#pa-job").value,due=$("#pa-due").value;
  if(jid){const j=S.jobs.find(x=>x.id===jid);if(!j)return;(j.tasks=j.tasks||[]).push(due?{text,done:false,due}:{text,done:false});queueSave(j);if(S.sel===jid)renderDetail(true);toast("Đã thêm vào "+j.code+".")}
  else{let id;try{id=db?db.collection("todos").doc().id:null}catch(e){}id=id||"t"+Date.now().toString(36);
    const t={id,text,due,done:false,createdAt:Date.now()};if(team())t.createdBy=me();S.todos.push(t);saveDoc("todos/"+id,()=>{const b={...t};delete b.id;return b},0);toast("Đã thêm việc riêng.")}
  ti.value="";renderPlan($("#content"));ti.focus();
}

/* ---------- render: detail ---------- */
const opt=(arr,v)=>arr.map(o=>`<option ${o===v?"selected":""} value="${esc(o)}">${esc(o||"—")}</option>`).join("");
const F=(f,label,val,cls="",type="text")=>`<label class="fld ${cls}"><span>${label}</span><input id="f-${f}" data-f="${f}" type="${type}" value="${esc(val)}"></label>`;
const SEL=(f,label,arr,val,cls="")=>`<label class="fld ${cls}"><span>${label}</span><select id="f-${f}" data-f="${f}">${opt(arr,val)}</select></label>`;
const SHORT={"Mới nhận":"Mới nhận","Nhận & kiểm tra chứng từ":"Kiểm tra chứng từ","Đang khai báo":"Đang khai báo","Đã truyền tờ khai":"Đã truyền TK","Trình tờ khai cho Hải quan":"Trình TK","Kiểm hóa":"Kiểm hóa","Chờ điều xe":"Chờ điều xe","Đang vận chuyển":"Đang vận chuyển","Bảng kê / debit":"Bảng kê / debit","Nhập Ksmart":"Nhập Ksmart","Hoàn thành":"Hoàn thành"};
function stagesHtml(j){
  const r=route(j),list=r.includes(j.status)||!isOpen(j.status)?r:[...r,j.status].sort((a,b)=>stIdx(a)-stIdx(b));
  const si=stIdx(j.status),fail=j.status===FAIL;
  return `<div class="stages${list.length<=8?" few":""}" style="--n:${list.length};--h:${Math.ceil(list.length/2)}" role="group" aria-label="Giai đoạn (quy trình ${svcOf(j)})">${list.map(s=>{const i=stIdx(s);
    return `<button data-st="${esc(s)}" title="${esc(s)}" class="${fail?"":i<si?"past":i===si?"now":""}">${esc(SHORT[s]||s)}</button>`}).join("")}</div>`;
}
const HK={create:"Tạo job",move:"Chuyển",return:"Trả về",fail:"Thất bại",reopen:"Mở lại",auto:"Tự chuyển",blocker:"Vướng mắc"};
function histText(h){
  const who=h.by?` <b>${esc(h.by)}</b>`:"";
  if(h.kind==="create")return `${HK.create} ở “${esc(h.to||"")}”${who}`;
  if(h.kind==="blocker")return `${HK.blocker}: ${esc(h.note||"")}${who}`;
  if(h.kind==="note")return `${esc(h.note||"")}${who}`;
  return `<span class="hk hk-${esc(h.kind)}">${HK[h.kind]||esc(h.kind)}</span> ${esc(h.from||"")} → ${esc(h.to||"")}${h.note?`: <i>${esc(h.note)}</i>`:""}${who}`;
}
function renderDetail(force){
  const el=$("#detail"),j=cur();
  if(!force&&j&&el.dataset.id===j.id&&el.contains(document.activeElement))return;
  if(j&&!el.dataset.id&&thuOk()&&(S.view==="board"||S.view==="archive")){const card=thuCard(j.id);el.classList.remove("ios-in");
    requestAnimationFrame(()=>{if(!detOverlay()||S.sel!==j.id)return;thuTo(el,card,"in")})}
  else if(j&&el.dataset.id!==j.id&&iosOn()&&!iosCalm()){el.classList.remove("ios-in");void el.offsetWidth;el.classList.add("ios-in");clearTimeout(el._iosT);el._iosT=setTimeout(()=>el.classList.remove("ios-in"),600)}
  el.dataset.id=j?j.id:"";
  document.body.classList.toggle("has-detail",!!j);detNav(!!j);
  if(!j){el.style.visibility="";if(document.body.classList.contains("ios-snap")||detKids().some(k=>k.style.transform))detKidsClear();el.innerHTML=`<div class="empty-detail">Chọn một job để xem thông tin, trao đổi và báo giá.</div>`;return}
  if(j.status===DONE&&!S.detFull.has(j.id)){el.innerHTML=doneSumHtml(j);return}
  const tasks=j.tasks||[],done=tasks.filter(t=>t.done).length,si=stIdx(j.status);
  const knownNames=[...new Set(S.jobs.flatMap(x=>[x.fwd,x.company]).filter(Boolean))];
  const itemNames=[...new Set(S.jobs.flatMap(x=>(x.quote||[]).map(q=>q.name)).filter(Boolean))];
  const tpl=S.tpl[j.type]||[],have=new Set(tasks.map(t=>normName(t.text))),missing=tpl.filter(t=>!have.has(normName(t))).length;
  el.innerHTML=`<div class="d dc${si}">
  <div class="d-head">
    <div class="l1"><button class="back" data-act="close">← ${S.view==="team"?"Chat chung":S.view==="today"?"Hôm nay":S.view==="archive"?"Lưu trữ":"Quy trình"}</button>${isArch(j)?`<span class="pill archpill" title="Mở lại: chuyển lô về một bước đang làm">${svi("arch")}Đã lưu trữ</span>`:""}<span class="acts">${isOpen(j.status)?`<span class="sjg-slot sjg-root" data-sjg="dgo"></span><button class="primary go" data-act="stpop" aria-haspopup="true" aria-expanded="false" aria-controls="stpop">Chuyển tiếp ▾</button>`:`<button class="sm" data-st="${esc(STAGES[0])}">Mở lại</button>`}</span></div>
    <input class="title" id="f-title" data-f="title" value="${esc(j.title)}" placeholder="Tiêu đề job" aria-label="Tiêu đề job" title="${esc(j.title)}">
    <div class="l2"><span class="mono jcode">${esc(j.code)}${j.example?' <span class="ex">VÍ DỤ</span>':""}</span>${asgSel(j)}<span class="sjg-slot sjg-root" data-sjg="dacts"></span><button class="ghost sm" data-act="remind" title="Hẹn giờ nhắc lô này lên điện thoại">${svi("alarm")}Nhắc tôi</button><button class="ghost sm" data-act="custMsg" title="Chép sẵn tin báo khách theo mốc (truyền tờ khai, thông quan, giao hàng) để dán Zalo">${svi("send")}Báo khách</button><button class="ghost sm urg${j.priority==="Gấp"?" on":""}" data-act="urgent" title="Bật / tắt job gấp">${svi("zap")}Gấp</button>${spaceOn()&&isMine(j)?`<button class="ghost sm shr" data-act="share" title="Đưa job này sang Sổ chung: nhân viên thấy và làm cùng">→ Chuyển sang Sổ chung</button>`:""}</div>
    <div class="d-prog">${stepBar(j)}${msRow(j,true)}</div>
    ${pinBox(j)}${sumBox(j)}${ctBox(j)}
    ${remList(j)}
    <div id="stpop" class="stpop" hidden role="dialog" aria-label="Chọn bước"><div class="stp-h">${nextStage(j)&&isOpen(j.status)?`<button class="primary go stp-next" data-st="${esc(nextStage(j))}">→ Sang bước tiếp: ${esc(nextStage(j))}</button>`:""}<span class="muted">hoặc chọn bước khác</span></div><div id="stagebar">${stagesHtml(j)}</div></div>
    ${lateBox(j)}${tkSugHtml(j)}
    ${j.status===FAIL?`<div class="alert bad">Thất bại: ${esc(j.failReason||"chưa ghi lý do")}${j.failNote?" · "+esc(j.failNote):""}</div>`:""}
    ${j.returnNote&&isOpen(j.status)?`<div class="alert bad">↩ Bị trả về: ${esc(j.returnNote)}</div>`:""}
    ${isOpen(j.status)?`<label class="fld blk"><span>Vướng mắc (vì sao job đang đứng; để trống nếu không vướng)</span><input id="f-blocker" data-f="blocker" value="${esc(j.blocker||"")}" placeholder="VD: Chờ khách gửi C/O bản sửa"></label>`:""}
    <div class="grid2">
      <label class="fld"><span>FWD / đại lý</span><input id="f-fwd" data-f="fwd" list="names" value="${esc(j.fwd)}"></label>
      <label class="fld"><span>Công ty / chủ hàng</span><input id="f-company" data-f="company" list="names" value="${esc(j.company)}"></label>
    </div>
    <datalist id="names">${knownNames.map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
    <datalist id="items">${[...new Set(FEE_PRESET().map(x=>x[0]).concat(itemNames.filter(n=>!CH_PRESET.some(c=>c[0]===n))))].map(n=>`<option value="${esc(n)}">`).join("")}</datalist><datalist id="chitems">${CH_PRESET.map(c=>`<option value="${esc(c[0])}">`).join("")}</datalist>
  </div>
  ${dlRow(j)}
  ${odBox(j)}
  ${team()?chatSec(j):`<div class="sec"><h3>Việc cần làm <span class="mono">${done}/${tasks.length}</span></h3>
    ${tasks.length?`<div class="prog"><i style="width:${done/tasks.length*100}%"></i></div>`:""}
    ${tasks.map((t,i)=>`<div class="task ${t.done?"done":""}${S.tEdit===j.id+":"+i?" ed":""}"><input type="checkbox" id="t-c-${i}" data-tdone="${i}" ${t.done?"checked":""} aria-label="Xong">${S.tEdit===j.id+":"+i
      ?`<input type="text" id="t-${i}" data-t="${i}" value="${esc(t.text)}" placeholder="Xoá hết chữ để bỏ việc này"><button class="x" data-act="tdel" data-i="${i}" aria-label="Xoá việc" title="Xoá việc">✕</button>`
      :`<label class="t-tx" for="t-c-${i}">${esc(t.text)}</label><button type="button" class="ghost sm t-ed" data-tedit="${i}" aria-label="Sửa việc" title="Sửa">${svi("pen")}</button>`}</div>`).join("")}
    <div class="task"><span></span><input type="text" id="t-new" placeholder="+ Thêm việc, Enter để lưu"><span></span></div>

  </div>`}
  ${lotSec(j)}
  <div class="sec"><h3>Báo giá <span class="acts"><button class="ghost sm" data-act="fillPrices">Điền giá lần trước</button><button class="ghost sm${QADD==="fee"?" on":""}" data-act="qadd" aria-expanded="${QADD==="fee"}">+ Thêm phí ▾</button><button class="ghost sm${QADD==="ch"?" on":""}" data-act="qaddch" aria-expanded="${QADD==="ch"}">+ Chi hộ ▾</button></span></h3>
    ${qPresetBox(j)}
    ${(j.quote||[]).length?`<div class="qwrap" tabindex="0"><table class="q"><colgroup><col class="c-n"><col class="c-q"><col class="c-u"><col class="c-p"><col class="c-a"><col class="c-np"><col class="c-na"><col class="c-h"><col class="c-x"></colgroup><thead><tr><th>Hạng mục</th><th class="num">SL</th><th>ĐVT</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th><th class="num net" title="Giá vốn / giá nhập hệ thống công ty – không gửi khách">Giá NET</th><th class="num net" title="Thành tiền NET – nội bộ">TT NET</th><th title="Giá báo lần trước cho cùng FWD">Lần trước</th><th></th></tr></thead><tbody>
    ${(()=>{const R=(q,i)=>`<tr class="${q.ch?"chrow":""}"><td>${q.ch?'<span class="chtag">Chi hộ</span>':""}<input id="q-${i}-name" data-q="${i}:name" list="${q.ch?"chitems":"items"}" placeholder="Chọn hoặc gõ" value="${esc(q.name)}"></td><td><input class="num mono" id="q-${i}-qty" data-q="${i}:qty" value="${esc(q.qty)}" inputmode="decimal"></td><td><input id="q-${i}-unit" data-q="${i}:unit" value="${esc(q.unit)}"></td><td><input class="num mono" id="q-${i}-price" data-q="${i}:price" value="${num(q.price)?esc(q.price):""}" placeholder="Nhập giá" inputmode="decimal"></td><td class="num mono" data-amt="${i}">${num(q.qty)*num(q.price)?fmt(num(q.qty)*num(q.price),q.currency):""}</td><td><input class="num mono net" id="q-${i}-net" data-q="${i}:net" value="${esc(q.net||"")}" inputmode="decimal" placeholder="NET"></td><td class="num mono netamt" data-namt="${i}">${num(q.net)?fmt(num(q.qty)*num(q.net),q.currency):""}</td><td data-hint="${i}">${hintHtml(q,j,i)}</td><td><button class="x" data-act="qdel" data-i="${i}" aria-label="Xoá dòng">✕</button></td></tr>`;const A=[],B=[];j.quote.forEach((q,i)=>(q.ch?B:A).push(R(q,i)));
      return (A.length&&B.length?`<tr class="chhead fvhead"><td colspan="9">Phí dịch vụ <span>– tính VAT ${vatRate(j)}%</span></td></tr>`:"")+A.join("")+(B.length?`<tr class="chhead"><td colspan="9">Chi hộ <span>– thu theo hoá đơn thực tế, không cộng VAT dịch vụ</span></td></tr>`+B.join(""):"")})()}
    </tbody></table></div><span class="qnote">Lần trước: giá đã báo cho cùng FWD (dấu * là giá báo FWD khác). Cột NET là giá vốn nội bộ, không gửi khách.</span>`:`<p style="margin:0;color:var(--muted);font-size:13px">Chưa có hạng mục. Bấm “+ Thêm phí” hoặc “+ Chi hộ”.</p>`}
    <div class="qsum" id="qtot"></div>
    <label class="fld"><span>Ghi chú báo giá</span><textarea id="f-quoteNote" data-f="quoteNote" rows="2" placeholder="VD: Giá chưa gồm local charge, kiểm hoá, lưu kho…">${esc(j.quoteNote)}</textarea></label>
    <div class="acts"><button data-act="copyQuote" class="primary">${ic("copy")}Copy báo giá</button>${dbOn(j)?`<button data-act="draftDebit" class="debitbtn">${ic("doc")}${j.debit?"Mở debit":"Soạn debit"}</button>${boss()&&j.debitDate&&!j.paidDate?`<button data-act="debitPaid" class="ghost">${svi("okc")}Đã thu tiền</button>`:""}`:""}<button data-act="copyBrief">${ic("copy")}Copy tóm tắt job</button>${j.quoteSentAt?`<span style="font-size:12px;color:var(--muted)">Đã gửi báo giá ${dmy(j.quoteSentAt)}</span>`:""}</div>
    ${j.debitDate&&dbOn(j)?`<p class="dbstat">${svi("rcpt")}Debit <b>${fmt(j.debitAmount,"VND")}</b> đ · gửi ${dmy(j.debitDate)}${j.paidDate?` · <span class="ok">${svi("okc")}đã thu ${dmy(j.paidDate)}</span>`:` · <span class="wait">chờ thu tiền</span>`}</p>`:""}
    <div id="copyFallback"></div>
  </div>
  <div class="sec"><h3>Lịch sử hoạt động <span class="mono">${(j.history||[]).length}</span></h3>
    ${(j.history||[]).length?`<ol class="hist">${[...j.history].reverse().slice(0,40).map(h=>`<li><span class="mono">${new Date(h.at).toLocaleString("vi-VN",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}</span><span>${histText(h)}</span></li>`).join("")}</ol>`:`<p style="margin:0;color:var(--muted);font-size:13px">Chưa có. Mỗi lần chuyển bước, trả về, ghi vướng mắc sẽ được ghi lại ở đây.</p>`}
  </div>
  ${odJob(j)?odSecHtml(j):""}
  <div class="sec"><h3 style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">Nguồn gốc & tài liệu<span class="srcadd">${(j.images||[]).length||(j.files||[]).length?`<button class="ghost sm ai" data-act="aiDocs" title="Claude đọc ảnh / PDF chứng từ và tìm chỗ lệch">${svi("spark")}Claude đối chiếu</button>`:""}<button class="ghost sm" data-act="srcFile">+ Ảnh / tệp</button><button class="ghost sm" data-act="srcLink">+ Link OneDrive</button></span></h3>
    ${(j.images||[]).length?`<div class="thumbs">${j.images.map((id,i)=>`<div class="ti"><a href="${BLOB}${esc(id)}" target="_blank" rel="noopener"><img src="${BLOB}${esc(id)}" alt="Ảnh ${i+1}"></a><button class="x" data-act="srcDel" data-k="images" data-i="${i}" aria-label="Bỏ ảnh ${i+1}">✕</button></div>`).join("")}</div>`:""}
    ${(j.files||[]).length||(j.links||[]).length?`<div class="docs">${(j.files||[]).map((f,i)=>`<div class="doc"><b>${esc(extOf(f.name))}</b><a href="${BLOB}${esc(f.id)}" download="${esc(f.name)}" target="_blank" rel="noopener" title="${esc(f.name)}">${esc(f.name)}</a><button class="x" data-act="srcDel" data-k="files" data-i="${i}" aria-label="Bỏ tệp">✕</button></div>`).join("")}${(j.links||[]).map((l,i)=>`<div class="doc"><b>${esc(linkKind(l.url))}</b><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" title="${esc(l.url)}">${esc(l.name||l.url)}</a><button class="x" data-act="srcDel" data-k="links" data-i="${i}" aria-label="Bỏ link">✕</button></div>`).join("")}</div>`:""}
    ${!(j.images||[]).length&&!(j.files||[]).length&&!(j.links||[]).length?`<p style="margin:0;color:var(--muted);font-size:13px">Chưa có ảnh hay tài liệu. Bấm “+ Ảnh / tệp” (hoặc dán ảnh Ctrl+V khi đang mở job), hoặc “+ Link OneDrive” để gắn thư mục / tệp trên OneDrive, Google Drive.</p>`:""}
    ${j.docCheck?`<div class="dchk"><span class="vd ${/^khớp/i.test(j.docCheck.verdict)?"vd-ok":/lệch/i.test(j.docCheck.verdict)?"vd-bad":"vd-warn"}">${svi("spark")}${esc(j.docCheck.verdict)}</span><span style="color:var(--muted)">${(j.docCheck.issues||[]).length} điểm cần xem · ${new Date(j.docCheck.at).toLocaleDateString("vi-VN")}</span><button class="ghost sm" data-act="aiDocsView">Xem kết quả</button></div>`:""}
    ${j.raw?`<textarea id="f-raw" data-f="raw" rows="3">${esc(j.raw)}</textarea>`:""}${sizeBar(j)}</div>
  <div class="sec"><div class="acts" style="justify-content:space-between"><span style="color:var(--muted);font-size:12px">Tạo ${new Date(j.createdAt||Date.now()).toLocaleString("vi-VN")}${j.createdByName?" · bởi "+esc(j.createdByName):""}</span><span class="end-acts">${canEdit()&&j.kind!=="vv"?`<button type="button" class="ghost" data-act="cloneJob" title="Lô mới cùng khách, MST, FWD, loại hình, cảng, hàng, nhà xe; để trống tờ khai, cont, ngày, tiền">${svi("plus")}Tạo lô giống lô này</button>`:""}${boss()?`<button class="danger" data-act="del">${ic("del")}Xoá job</button>`:""}</span></div></div>
  </div>`;
  renderTotals(j);secFold(el,j);lotMark(el,j);dnavBuild(el);viewLock(el);odFill(el,j);detBar(el,j);pinTune();msgKb(el.querySelector("#chatList"));
}
/* Mục lục dính trong phiếu job: bấm để nhảy tới mục, mục đang xem được tô sáng */
const DNAV=[[/^Trao đổi/,"Trao đổi"],[/^Thông tin lô hàng/,"Lô hàng"],[/^Báo giá/,"Báo giá"],[/^(Checklist|Việc cần làm|Các bước)/,"Việc cần làm"],[/^Lịch sử/,"Lịch sử"],[/^Nguồn gốc/,"Tài liệu"],[/^Thư mục OneDrive/,"OneDrive"]];
function dnavBuild(el){const d=el.querySelector(":scope>.d");if(!d)return;d.querySelector(":scope>.dnav")?.remove();
  const secs=[];[...d.children].forEach(c=>{if(!c.classList.contains("sec"))return;const h=c.querySelector(":scope>h3");if(!h)return;
    const tx=(h.childNodes[0]&&h.childNodes[0].textContent||h.textContent).trim();const m=DNAV.find(([re])=>re.test(tx));if(m)secs.push([c,m[1]])});
  if(secs.length<3)return;
  const head=d.querySelector(":scope>.d-head");const nav=document.createElement("nav");nav.className="dnav";nav.setAttribute("aria-label","Mục trong phiếu");
  nav.innerHTML=`<button type="button" data-dn="-1" class="on">Tổng quan</button>`+secs.map(([c,l],i)=>`<button type="button" data-dn="${i}">${l}</button>`).join("")+`<span class="sjg-slot sjg-root" data-sjg="dnav"></span>`; // dải mục kính (Liquid Glass) bấm hộ các nút này
  (head?head.nextSibling:d.firstChild)?d.insertBefore(nav,head?head.nextSibling:d.firstChild):d.appendChild(nav);
  const sc=el,navH=()=>nav.offsetHeight+6;
  let clicked=null;
  nav.onclick=e=>{const b=e.target.closest("[data-dn]");if(!b)return;const i=+b.dataset.dn;clicked=i;if(i>=0&&secs[i][0].classList.contains("fold")){const s0=secs[i][0],j0=cur();if(j0){(S.secOpen||(S.secOpen={}))[j0.id+s0.dataset.fk]=1;s0.classList.remove("fold");const h0=s0.querySelector(":scope>h3");if(h0)secFoldLbl(h0,false)}}const top=i<0?0:secs[i][0].offsetTop-navH();sc.scrollTo({top,behavior:iosCalm&&!iosCalm()?"smooth":"auto"})};
  let raf=0;const mark=()=>{raf=0;const y=sc.scrollTop+navH()+4;let k=-1;secs.forEach(([c],i)=>{if(c.offsetTop<=y)k=i});if(clicked!=null&&sc.scrollTop+sc.clientHeight>=sc.scrollHeight-6&&clicked>k)k=clicked;
    nav.querySelectorAll("button").forEach(b=>{const on=+b.dataset.dn===k;if(on!==b.classList.contains("on")){b.classList.toggle("on",on);if(on){const L=b.offsetLeft,R=L+b.offsetWidth;if(L<nav.scrollLeft+8)nav.scrollLeft=L-8;else if(R>nav.scrollLeft+nav.clientWidth-8)nav.scrollLeft=R-nav.clientWidth+8}}})};
  if(sc._dnavOn)sc.removeEventListener("scroll",sc._dnavOn);sc._dnavOn=()=>{if(!raf)raf=requestAnimationFrame(mark)};sc.addEventListener("scroll",sc._dnavOn,{passive:true});mark()}
/* Chỉ xem: khoá ô nhập và nút sửa trong phiếu; vẫn cho đọc, nhắn tin, copy, chuyển mục */
const VIEW_OK=["close","copyQuote","copyBrief","chatSend","aiSum","mailJob","xeMsg"];
function viewLock(el){document.body.classList.toggle("perm-view",!canEdit());if(canEdit())return;
  el.querySelectorAll("input,select,textarea").forEach(x=>{if(x.id!=="chatTxt")x.disabled=true});
  el.querySelectorAll("button").forEach(b=>{if(b.closest(".dnav,.chatin,.chat,.mreply,.pin-m")||VIEW_OK.includes(b.dataset.act)||b.dataset.mact)return;b.disabled=true});
  const d=el.querySelector(":scope>.d");if(d&&!d.querySelector(".viewban"))d.insertAdjacentHTML("afterbegin",`<div class="viewban">${svi("lock")}Quyền <b>Chỉ xem</b>: xem và nhắn tin, không sửa được.</div>`)}
function renderTotals(j){
  const t=totals(j),vat=vatRate(j),el=$("#qtot");if(!el)return;
  const ct=chTotals(j),cs=[...new Set(Object.keys(t).concat(Object.keys(ct)))];if(!cs.length){el.innerHTML="";return}
  const nt={};(j.quote||[]).forEach(q=>{const n=q.ch?(num(q.net)||num(q.price)):num(q.net);if(n>0){const c=q.currency||"VND";nt[c]=(nt[c]||0)+num(q.qty)*n}});
  const vatChips=`<span class="chips2 qs-vat">${VAT_OPEN?[8,10].map(v=>`<button type="button" class="${vat===v?"on":""}" data-vat="${v}">${v}%</button>`).join(""):`<button type="button" class="on" data-vat="open" title="Bấm để đổi VAT">${vat}% ▾</button>`}</span>`;
  let vDone=false;
  el.innerHTML=cs.map(c=>{const fee=t[c]||0,chs=ct[c]||0,v=fee&&vat?vatOf(fee,vat,c):0,grand=(fee?grandOf(fee,vat,c):0)+chs,n=nt[c]||0,gain=fee+chs-n;
    const vr=fee?`<div class="qs-r"><span>VAT ${vDone?vat+"%":vatChips}</span><b class="mono">${fmt(v,c)}</b></div>`:"";if(fee)vDone=true;
    return `<div class="qs-cur">${cs.length>1?`<div class="qs-h">${esc(c)}</div>`:""}
      ${fee?`<div class="qs-r"><span>Phí dịch vụ</span><b class="mono">${fmt(fee,c)}</b></div>`:""}${vr}
      ${chs?`<div class="qs-r ch"><span>Chi hộ</span><b class="mono">${fmt(chs,c)}</b></div>`:""}
      <div class="qs-r qs-tot"><span>Tổng thanh toán</span><b class="mono">${fmt(grand,c)} <small>${esc(c)}</small></b></div>
      ${n?`<div class="qs-net"><div class="qs-r"><span>Giá NET (nội bộ)</span><b class="mono">${fmt(n,c)}</b></div><div class="qs-r qs-gain${gain<0?" neg":""}"><span>Lãi gộp</span><b class="mono">${fmt(gain,c)}${fee+chs?` <small>${Math.round(gain/(fee+chs)*100)}%</small>`:""}</b></div></div>`:""}</div>`}).join("");
}
function lateBox(j){const st0=lateState(j);if(!st0)return "";const inner=lateBox0(j);if(!inner)return "";
  const open=S.lateOpen===j.id||(S.lateEdit===j.id),cls=st0==="ok"?"ok":st0==="pend"?"pend":"";
  const sm=st0==="ok"?"Đã duyệt lý do":st0==="pend"?(boss()?"Lý do chờ anh duyệt":"Lý do chờ duyệt"):"Chưa ghi lý do · bấm để ghi";
  return `<details class="lbox-d ${cls}" data-lbid="${esc(j.id)}"${open?" open":""}><summary>${svi("warn")}Trễ ${lateDays(j)} ngày ở “${esc(j.status)}”<span class="lb-m">${esc(sm)}</span></summary>${inner}</details>`}
function lateBox0(j){
  let st=lateState(j);if(!st)return "";const a=j.lateAck||{},nx=nextStage(j)||"bước sau";const editing=S.lateEdit===j.id&&st==="pend";if(editing)st="none";
  const head=`Trễ ${lateDays(j)} ngày ở “${esc(j.status)}” (vào bước ${hm(j.stageAt)}, mốc ${num(S.stall[j.status])} ngày, báo lúc 00:00 mỗi ngày, không tính Chủ nhật và ngày nghỉ lễ)`;
  if(st==="ok")return `<div class="lbox ok"><h4>${head}</h4><div>Đã duyệt lý do: <b>${esc(a.reason)}</b> · ${esc(a.byName||"")} ghi ${hm(a.at)}, ${esc(a.approvedByName||"chủ sổ")} duyệt ${hm(a.approvedAt)}. Hỏi lại lúc ${hm(nextAsk(a.approvedAt||0))} nếu chưa chuyển bước.</div></div>`;
  if(st==="pend")return `<div class="lbox pend"><h4>${head} · lý do chờ duyệt</h4><div>Lý do: <b>${esc(a.reason)}</b> · ${esc(a.byName||"")} ghi ${hm(a.at)}</div>
    <div class="lrow">${boss()?`<button class="sm primary" data-act="lateOk">Duyệt</button><button class="sm ghost danger" data-act="lateNo">Không duyệt</button>`:`<span style="color:var(--muted)">Cảnh báo hết khi chủ sổ duyệt.</span>`}<button class="sm ghost" data-act="lateEdit">Sửa lý do</button></div></div>`;
  const stale=a.stage===j.status&&a.stageAt===j.stageAt;
  return `<div class="lbox"><h4>${head}</h4>
    ${stale&&a.rejected&&!editing?`<div>Lý do “${esc(a.reason)}” bị trả về${a.rejectNote?": <b>"+esc(a.rejectNote)+"</b>":""}. Ghi lại lý do.</div>`:""}
    <div>Vì sao chưa chuyển sang <b>${esc(nx)}</b>?</div>
    <div class="chips">${(LATE_REASONS[j.status]||[]).map(r=>`<button class="ghost" data-act="lateChip" data-r="${esc(r)}">${esc(r)}</button>`).join("")}</div>
    <div class="lrow"><input id="lateTxt" aria-label="Lý do trễ bước" placeholder="Chọn ở trên hoặc gõ lý do, thêm chi tiết nếu cần" value="${esc(stale&&(a.rejected||editing)?a.reason:"")}"><button class="sm primary" data-act="lateSend" aria-label="${boss()?"Lưu lý do":"Gửi lý do"}">${boss()?"Lưu lý do":"Gửi lý do"}</button></div></div>`;
}
function lateSend(j,reason){
  reason=(reason||"").trim();if(!reason){toast("Chọn hoặc gõ lý do trước.");$("#lateTxt")&&$("#lateTxt").focus();return}
  const who=window.SOJOB_USER||me()||"";const now=Date.now();
  S.lateEdit=null;j.lateAck={stage:j.status,stageAt:j.stageAt,reason,at:now,by:me(),byName:who,approved:boss(),approvedAt:boss()?now:0,approvedByName:boss()?who:""};
  j.blocker=reason;
  logH(j,{kind:"note",note:`Lý do chưa chuyển bước (${SHORT[j.status]||j.status}): ${reason}${boss()?"":" · chờ duyệt"}`});
  queueSave(j);renderAll(true);toast(boss()?"Đã lưu lý do.":"Đã gửi lý do, chờ chủ sổ duyệt.");
}
function mineSummary(){
  if(!mineOn()||!S.loaded)return "";
  const ym=TODAY().slice(0,7),add=(o,v,c)=>{c=c||"VND";o[c]=(o[c]||0)+num(v)};
  const owe={},paid={};let run=0;
  S.jobs.forEach(j=>{if(isOpen(j.status))run++;if(owing(j))add(owe,j.debitAmount,j.debitCurrency);if(j.paidDate&&String(j.paidDate).startsWith(ym))add(paid,j.debitAmount,j.debitCurrency)});
  const show=o=>Object.keys(o).length?Object.entries(o).map(([c,v])=>`<b>${fmt(v,c)}</b> ${esc(c)}`).join(" + "):"<b>0</b>";
  const inM=S.jobs.filter(j=>jobDate(j).startsWith(ym)),lai=inM.reduce((a,j)=>a+num(j.debitAmount)-num(j.cost),0),nT=inM.filter(j=>j.doer==="Tuấn").length;
  return `<div class="msum"><span>${svi("lock")}Việc riêng · đang chạy <b>${run}</b> job</span><span>Công nợ chưa thu: ${show(owe)}</span><span>Đã thu tháng ${ym.slice(5)}: ${show(paid)}</span>
    <span>Lãi tháng ${ym.slice(5)}: <b>${fmt(lai,"VND")}</b> VND</span>${nT?`<span>Trả Tuấn: ${nT} tk × 50k = <b>${fmt(nT*FEE_TUAN,"VND")}</b></span>`:""}
    <span style="margin-left:auto;display:flex;gap:6px"><button class="sm" data-xl="in">${ic("xlsx")}Nhập từ Excel</button><button class="sm" data-xl="out">${ic("xlsx")}Xuất Excel</button></span></div>`;
}
function lateCounts(){let none=0,pend=0;S.jobs.forEach(j=>{const st=lateState(j);if(st==="none")none++;else if(st==="pend")pend++});return {none,pend}}
function renderLateBar(){
  const el=$("#latebar");if(!el)return;
  renderSpace();
  if(!S.loaded){el.innerHTML="";return}
  const sum=""; // dải tóm tắt Việc riêng đã chuyển vào Báo cáo (mineRpHtml)
  const {none,pend}=lateCounts();
  if(S.fLate){el.innerHTML=sum+`<div class="latebar f">Đang lọc job trễ bước ở các bước hải quan (${none+pend} job)<button class="ghost sm" data-late="off">Bỏ lọc</button></div>`;return}
  if(!none&&!pend||true){el.innerHTML=sum;return} // 12/2026: báo trễ chỉ còn ở hàng tóm tắt Quy trình, các tab khác không hiện dải // Quy trình: báo trễ nằm gọn trong dòng tóm tắt
  const parts=[none?`<b>${none} job trễ bước chưa ghi lý do</b>`:"",pend?(boss()?`<b>${pend} lý do chờ bạn duyệt</b>`:`${pend} lý do chờ chủ sổ duyệt`):""].filter(Boolean).join(" · ");
  el.innerHTML=sum+`<div class="latebar">${svi("warn")}${parts}<button class="sm" data-late="on">Xem</button></div>`;
}
const lateSeen=new Set();let lateFirst=true;
function lateNotify(){
  if(!S.loaded)return;
  const now=S.jobs.filter(j=>{const st=lateState(j);return st==="none"||(st==="pend"&&boss())});
  const fresh=now.filter(j=>!lateSeen.has(j.id+"|"+lateState(j)));
  now.forEach(j=>lateSeen.add(j.id+"|"+lateState(j)));
  if(!fresh.length)return;
  if(lateFirst){lateFirst=false;const dk="sojob.lateDay."+(me()||"x");try{if(localStorage.getItem(dk)===TODAY())return;localStorage.setItem(dk,TODAY())}catch(e){}toast(`⚠ ${now.length} job trễ bước hải quan cần ghi lý do.`);return}
  toast(fresh.length===1?`⚠ ${fresh[0].code} vừa ${lateState(fresh[0])==="pend"?"có lý do chờ duyệt":"quá hạn ở “"+fresh[0].status+"”"}.`:`⚠ ${fresh.length} job vừa quá hạn / chờ duyệt.`);
}
setInterval(()=>{if(S.loaded){renderAll(false);notifySoon()}},5*60*1000); // cập nhật đồng hồ quá hạn
/* thông báo trễ / tin nhắn: chỉ chạy khi dữ liệu job đổi (Firestore), đổi sổ, hoặc mỗi 5 phút — không chạy theo mỗi lần vẽ lại màn hình */
let ntfT=0;function notifySoon(){clearTimeout(ntfT);ntfT=setTimeout(()=>{try{lateNotify()}catch(e){}try{chatNotify()}catch(e){}},60)}
/* chiều cao thanh trên cùng → thanh tab ghim ngay bên dưới; đổ bóng khi đã ghim */
(function(){
  /* máy tính (không phải app cài): chuyển thanh tab ra hàng riêng đầu .app; điện thoại / app cài: để trong #main như cũ */
  const place=()=>{const b=document.querySelector(".bar"),app=document.querySelector(".app"),m=$("#main"),pf=$("#prof");if(!b||!app||!m)return;
    const top=matchMedia("(min-width:781px)").matches&&!document.documentElement.classList.contains("desk");
    if(top&&b.parentNode!==app)app.insertBefore(b,app.firstChild);
    else if(!top&&b.parentNode!==m)m.insertBefore(b,pf||m.firstChild)};
  const set=()=>{place();const t=document.querySelector(".top"),b=document.querySelector(".bar"),r=document.documentElement.style;
    if(t)r.setProperty("--topH",t.offsetHeight+"px");if(b&&b.offsetHeight)r.setProperty("--barH",b.offsetHeight+"px")};
  addEventListener("resize",set);addEventListener("load",()=>{set();try{iosIndAll()}catch(e){}});setTimeout(set,0);try{document.fonts&&document.fonts.ready.then(()=>{try{iosIndAll()}catch(e){}})}catch(e){}
  addEventListener("scroll",()=>{const b=document.querySelector(".bar");if(!b)return;const top=parseFloat(getComputedStyle(b).top)||0;b.classList.toggle("stuck",getComputedStyle(b).position==="sticky"&&b.getBoundingClientRect().top<=top+1&&scrollY>0)},{passive:true})})();
function renderAll(forceDetail){document.body.classList.toggle("perm-view",!canEdit());
  const T=(f,w)=>{try{f()}catch(e){try{sjErr(e&&e.message||e,w,e&&e.stack)}catch(x){}if(w==="phiếu lô")try{toast("Phiếu lô gặp lỗi khi hiện, đã ghi lại để sửa.")}catch(x){}}}; // một phần lỗi không kéo cả app trắng
  T(renderLateBar,"dải trễ");T(renderSide,"cột bên");renderMain();T(whoSeat,"ghế");T(()=>renderDetail(forceDetail),"phiếu lô");T(nbellPaint,"chuông");try{todayBadge()}catch(e){}}

