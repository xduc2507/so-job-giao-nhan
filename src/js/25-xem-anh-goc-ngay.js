/* ---------- xem ảnh gốc ngay trong app (trình duyệt chặn mở ảnh data: ở tab mới) ---------- */
function openLightbox(list,i){
  let k=i;const d=document.createElement("div");d.className="lb";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");
  d.innerHTML=`<div class="lb-bar"><span></span>${list.length>1?'<button data-lb="-1" aria-label="Ảnh trước">‹</button><button data-lb="1" aria-label="Ảnh sau">›</button>':""}<button data-lb="z">Phóng to</button><button data-lb="x" aria-label="Đóng">✕ Đóng</button></div><div class="lb-wrap"><img alt="Ảnh chụp gốc"></div>`;
  const img=d.querySelector("img"),cap=d.querySelector(".lb-bar span"),zb=d.querySelector('[data-lb="z"]');
  const show=()=>{img.src=list[k];cap.textContent=list.length>1?`Ảnh ${k+1}/${list.length}`:"Ảnh chụp gốc";d.classList.remove("zoom");zb.textContent="Phóng to"};
  const zoom=()=>{d.classList.toggle("zoom");zb.textContent=d.classList.contains("zoom")?"Vừa màn hình":"Phóng to"};
  const close=()=>{d.remove();document.removeEventListener("keydown",key,true)};
  const key=e=>{if(e.key==="Escape"){e.stopPropagation();close()}else if(e.key==="ArrowRight"&&list.length>1){k=(k+1)%list.length;show()}else if(e.key==="ArrowLeft"&&list.length>1){k=(k-1+list.length)%list.length;show()}};
  d.addEventListener("click",e=>{const b=e.target.closest("[data-lb]");
    if(b){const v=b.dataset.lb;if(v==="x")close();else if(v==="z")zoom();else{k=(k+Number(v)+list.length)%list.length;show()}return}
    if(e.target===img)zoom();else if(e.target.classList.contains("lb-wrap"))close()});
  document.addEventListener("keydown",key,true);document.body.appendChild(d);show();
}
D.addEventListener("click",e=>{
  const a=e.target.closest(".thumbs a");if(!a)return;
  e.preventDefault();e.stopPropagation();
  const all=[...a.closest(".thumbs").querySelectorAll("a")];openLightbox(all.map(x=>x.getAttribute("href")),all.indexOf(a));
},true);
D.addEventListener("click",e=>{
  const ss=e.target.closest("[data-set]");if(ss){const jj=cur();if(jj)setLotField(jj,ss.dataset.set,ss.dataset.v);return}
  const j=cur();
  const st=e.target.closest("[data-st]");
  if(st&&j){moveAndRender(j,st.dataset.st);return}
  const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act;
  if(a==="close"){detClose(false);return}
  if(a==="remind"){remAdd(j);return}
  if(a==="mvDone"||a==="mvUndo"){if(!canEdit()){viewWarn();return}mvMark(j,a==="mvDone");toast(a==="mvDone"?`${j.code}: đã lấy mã vạch.`:"Đã bỏ đánh dấu mã vạch.");renderAll(true);return}
  if(a==="remDel"){remDel(j,b.dataset.rid);return}
  if(a==="aiChatSum"){aiChatSum(cur());return}
  if(a==="mailJob"){mailForJob(cur());return}
  if(a==="stpop"){const p=D.querySelector("#stpop");if(p){p.hidden=!p.hidden;b.setAttribute("aria-expanded",String(!p.hidden));if(!p.hidden)p.querySelector(".stp-next,.stages button.now")?.focus()}return}
  if(!j)return;
  if(a==="tdel"){S.tEdit=null;j.tasks.splice(+b.dataset.i,1);queueSave(j);renderAll(true)}
  if(a==="applyTpl"){const have=new Set((j.tasks||[]).map(t=>normName(t.text)));const add=(S.tpl[j.type]||[]).filter(t=>!have.has(normName(t))).map(t=>({text:t,done:false}));j.tasks=add.concat(j.tasks||[]);queueSave(j);renderAll(true);toast(`Đã thêm ${add.length} bước mẫu.`)}
  if(a==="saveTpl"){S.tpl[j.type]=(j.tasks||[]).map(t=>t.text).filter(Boolean);saveTpl();renderAll(true);toast(`Đã lưu ${S.tpl[j.type].length} bước làm mẫu “${j.type}”.`)}
  if(a==="qadd"||a==="qaddch"){const k=a==="qadd"?"fee":"ch";QADD=QADD===k?null:k;renderDetail(true);return}
  if(a==="qpre"){qPresetAdd(j,b.dataset.v||"");return}
  if(a==="qdel"){j.quote.splice(+b.dataset.i,1);queueSave(j);renderDetail(true)}
  if(a==="useprice"){const q=j.quote[+b.dataset.i];const h=lastPrice(q.name,groupKey(j),j.id);if(h){q.price=h.price;q.currency=h.currency;if(!q.unit)q.unit=h.unit;queueSave(j);renderDetail(true)}}
  if(a==="fillPrices"){let n=0;(j.quote||[]).forEach(q=>{if(num(q.price)>0)return;const h=lastPrice(q.name,groupKey(j),j.id);if(h){q.price=h.price;q.currency=h.currency;if(!q.unit)q.unit=h.unit;n++}});
    if(n){queueSave(j);renderDetail(true)}toast(n?`Đã điền giá cũ cho ${n} dòng. Kiểm tra lại trước khi gửi.`:"Không có dòng nào (đơn giá = 0) tìm được giá cũ cùng tên.")}
  if(a==="mstFind"){mstFindJob(j,true,b);return}
  if(a==="mstFwd"){j.fwd=b.dataset.v;logH(j,{kind:"note",note:"Chọn FWD theo MST: "+j.fwd});queueSave(j);renderAll(true);return}
  if(a==="mstUseName"){if(j.custName){j.company=j.custName;queueSave(j);renderAll(true);toast("Đã đổi tên công ty theo đăng ký thuế.")}return}
  if(a==="copyQuote"){copy(quoteText(j));if(!j.quoteSentAt){j.quoteSentAt=TODAY();if(j.status===STAGES[0])setStatus(j,"Báo giá","auto","Copy báo giá");queueSave(j);renderSide();renderMain();syncStages(j)}}
  if(a==="copyBrief")copy(briefText(j));
  if(a==="tkFile"){tkPick.click();return}
  if(a==="copyHq"){const h=hqText(j);copy(h.text);if(h.thieu.length)setTimeout(()=>toast("Đã copy, nhưng còn thiếu: "+h.thieu.join(", ")+"."),1600);return}
  if(a==="draftDebit"){debitOpen(j);return}
  if(a==="chatMute"){const m=new Set(j.mute||[]);const off=!m.has(me());off?m.add(me()):m.delete(me());j.mute=[...m];queueSave(j);renderDetail(true);toast(off?"Đã tắt thông báo tin nhắn của "+j.code+".":"Đã bật lại thông báo cho "+j.code+".");return}
  if(a==="debitPaid"){debitPaid(j);return}
  if(a==="debitFromQuote"){const t=totals(j),vat=vatRate(j),c=t.VND!==undefined?"VND":Object.keys(t)[0];
    if(!c){toast("Báo giá chưa có dòng nào.");return}
    if(Object.keys(t).length>1)toast("Báo giá có nhiều loại tiền: chỉ lấy tổng "+c+".");j.debitAmount=grandOf(t[c],vat,c);j.debitCurrency=c;queueSave(j);renderAll(true)}
  if(a==="srcFile"){srcPick();return}
  if(a.startsWith("cloud")){odAct(a,j,b);return}
  if(a==="aiDocs"){aiDocs(j);return}
  if(a==="aiDocsView"){showDocCheck(j);return}
  if(a==="aiQuote"){aiQuote(j);return}
  if(a==="aiRemind"){aiRemind(j);return}
  if(a==="srcLink"){srcLink(j);return}
  if(a==="srcDel"){srcDel(j,b.dataset.k,+b.dataset.i);return}
  if(a==="urgent"){j.priority=j.priority==="Gấp"?"Thường":"Gấp";queueSave(j);renderAll(true);return}
  if(a==="lotFill"){lotFill(j);return}
  if(a==="chatSend"){chatSend(j);return}
  if(a==="lateChip"){const t=$("#lateTxt");if(t){t.value=b.dataset.r;t.focus()}b.parentElement.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));return}
  if(a==="lateSend"){lateSend(j,($("#lateTxt")||{}).value);return}
  if(a==="odChip"){const t=$("#odTxt");if(t){t.value=b.dataset.r==="Khác"?"":b.dataset.r;t.focus()}b.parentElement.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));return}
  if(a==="odSend"){odSend(j);return}
  if(a==="odOk"){odDecide(j,true);return}
  if(a==="odNo"){odDecide(j,false);return}
  if(a==="lateEdit"){S.lateEdit=j.id;renderDetail(true);setTimeout(()=>$("#lateTxt")&&$("#lateTxt").select(),0);return}
  if(a==="lateOk"){if(!boss()||!j.lateAck)return;Object.assign(j.lateAck,{approved:true,approvedAt:Date.now(),approvedByName:window.SOJOB_USER||me()||"chủ sổ"});
    logH(j,{kind:"note",note:"Duyệt lý do: "+j.lateAck.reason});queueSave(j);renderAll(true);toast("Đã duyệt, hết cảnh báo tới 00:00 hôm sau.");return}
  if(a==="lateNo"){if(!boss()||!j.lateAck)return;ask({title:"Không duyệt lý do",text:"Lý do: "+j.lateAck.reason,ok:"Trả về",fields:[{id:"n",label:"Ghi chú cho nhân viên (không bắt buộc)"}]}).then(v=>{if(!v||!j.lateAck)return;
    Object.assign(j.lateAck,{rejected:true,rejectNote:(v.n||"").trim()});logH(j,{kind:"note",note:"Không duyệt lý do: "+j.lateAck.reason+(v.n?" · "+v.n:"")});queueSave(j);renderAll(true)});return}
  if(a==="share"){if(!boss())return;
    /* Việc riêng → Sổ chung: hỏi lại trước (bấm nhầm là nhân viên thấy ngay), rồi cho Hoàn tác */
    const flip=()=>{j.shared=!j.shared;logH(j,{kind:"note",note:j.shared?"Chuyển sang Sổ chung":"Chuyển về Việc riêng"});queueSave(j);applySpace();renderAll(true)};
    if(j.shared){flip();toast("Đã chuyển "+j.code+" về Việc riêng: nhân viên không thấy nữa.");return}
    ask({title:"Chuyển sang Sổ chung?",text:"Job "+j.code+" sẽ hiện cho tất cả nhân viên (cả tin nhắn, báo giá, lịch sử).",ok:"Chuyển sang Sổ chung",danger:true}).then(v=>{if(!v||j.shared)return;flip();
      toast("Đã chuyển "+j.code+" sang Sổ chung.",{act:"Hoàn tác",fn:()=>{if(j.shared)flip()}})});return}
  if(a==="del"){if(!boss())return;
    if(!b.classList.contains("arm")){b.classList.add("arm");b.textContent="Bấm lần nữa để xoá vĩnh viễn";setTimeout(()=>{if(b.isConnected){b.classList.remove("arm");b.textContent="Xoá job"}},4000);return}
    const id=j.id,path="jobs/"+id;S.jobs=S.jobs.filter(x=>x.id!==id);S.all=S.all.filter(x=>x.id!==id);S.sel=null;clearTimeout(timers[path]);delete timers[path];dirty.delete(path);
    (chains[path]||Promise.resolve()).then(()=>db&&db.doc(path).delete()).then(()=>toast("Đã xoá job "+j.code+".")).catch(()=>toast("Chưa xoá được, thử lại."));
    renderAll(true);
  }
});

/* ---------- Lô hàng: dán chữ / ảnh → tự điền các ô ---------- */
const LOTF={mst:"MST khách",bl:"Số B/L / booking",cont:"Số cont / xe",tkNo:"Số tờ khai",hqCode:"Mã Hải quan",lane:"Luồng",vehicle:"Loại xe",truck:"Nhà xe / biển số",yard:"Bãi hạ cont",cbm:"Số khối (m³)",
  pol:"Nơi đi (POL)",pod:"Nơi đến (POD)",incoterm:"Incoterm",refs:"Số booking / invoice",cargo:"Hàng hoá / số lượng"};
function lotRegex(t){
  t=String(t||"").normalize("NFC");
  // bản không dấu, cùng độ dài, để dò nhãn tiếng Việt viết có / không dấu
  const A=t.split("").map(c=>{const d=c.normalize("NFD").replace(/[̀-ͯ]/g,"");return d.length===1?d:c}).join("").replace(/đ/g,"d").replace(/Đ/g,"D");
  const L=t.split("\n"),LA=A.split("\n"),U=A.toUpperCase();
  const m=(re,i=1,src=A)=>{const x=re.exec(src);return x?String(x[i]||"").trim():""};
  // lấy phần chữ sau nhãn trên cùng dòng (giữ dấu tiếng Việt)
  const after=re=>{for(let i=0;i<LA.length;i++){const x=re.exec(LA[i]);if(x){const v=L[i].slice(x.index+x[0].length).replace(/^[\s:.\-–=>]+/,"").split(/\s*[;|]\s*|\s{3,}|\t/)[0].trim();if(v)return v.slice(0,60)}}return ""};
  const hasDigit=v=>/\d/.test(v)?v:"";
  const o={};
  o.mst=m(/(?:\bmst\b|ma\s*so\s*thue|ma\s*so\s*dn|tax\s*(?:code|id|no)|vat\s*(?:code|no))\D{0,6}(\d{10}(?:\s*-?\s*\d{3})?)/i).replace(/\s/g,"");
  o.bl=hasDigit(m(/(?:\bh?b\/?l\b|\bmbl\b|\bhbl\b|bill(?:\s+of\s+lading)?|\bbl\s*no|van\s*don)\s*(?:no\.?|number|so|#)?\s*[:.#\-]?\s*([A-Z0-9][A-Z0-9\-\/]{5,24})/i));
  const conts=[...new Set([...U.matchAll(/\b([A-Z]{3}[UJZ])\s?-?(\d{6})\s?-?(\d)\b/g)].map(x=>x[1]+x[2]+x[3]))];
  let size="";const r1=/\b(\d{1,2})\s*(?:x|×|\*|cont(?:ainer)?s?|cnt?r?s?)\s*(20|40|45)\s*('|’|"|ft|feet|dc|gp|hc|hq|rf|ot|rh)?/i.exec(A),r2=/\b(20|40|45)\s*('|’|ft|dc|gp|hc|hq|rf|ot)?\s*(?:x|×|\*)\s*(\d{1,2})\b/i.exec(A);
  const ty=v=>{v=(v||"").toUpperCase();return /^['’"]|FT|FEET/.test(v)?"'":v};
  if(r1)size=`${+r1[1]}x${r1[2]}${ty(r1[3])}`;else if(r2)size=`${+r2[3]}x${r2[1]}${ty(r2[2])}`;
  o.cont=[size,conts.join(", ")].filter(Boolean).join(" · ");
  o.tkNo=m(/(?:to\s*khai|\bso\s*tk\b|\btk\b|declaration|\bcd\s*no)\D{0,8}(\d{12})/i)||m(/\b([13]\d{11})\b/);
  const ln=m(/(?:phan\s*)?luong\s*[:\-]?\s*(xanh|vang|do)\b/i).toLowerCase()||({green:"xanh",yellow:"vang",red:"do"})[m(/\b(green|yellow|red)\s*(?:channel|lane)/i).toLowerCase()]||"";
  o.lane=ln==="xanh"?"Xanh":ln==="vang"?"Vàng":ln==="do"?"Đỏ":"";
  const pl=/\b(\d{2}[A-Z]{1,2}\d?)\s?[-.]?\s?(\d{3})\.?(\d{2})\b/.exec(t.toUpperCase());
  const nhaxe=after(/(?:nha\s*xe|nha\s*van\s*chuyen|trucking|nhà xe)\s*/i);
  o.truck=[nhaxe.split(/\s*[,;]\s*/)[0],pl?`${pl[1]}-${pl[2]}.${pl[3]}`:""].filter(Boolean).join(" · ");
  if(!conts.length&&/\bxe\s*tai\b|\b\d+(?:[.,]\d+)?\s*tan\b|tai\s*trong/i.test(A))o.vehicle="Xe tải";else if(conts.length||size)o.vehicle="Xe cont";
  o.cbm=m(/(\d+(?:[.,]\d+)?)\s*(?:cbm|m3|m³|khoi)\b/i);
  o.hqCode=m(/(?:ma\s*(?:hq|hai\s*quan|chi\s*cuc)|chi\s*cuc(?:\s*hq)?)\s*[:\-]?\s*(\d{2}[A-Z0-9]{2})\b/i).toUpperCase();
  o.pol=after(/(?:\bpol\b|port\s+of\s+loading|loading\s+port|cang\s*(?:di|xep(?:\s*hang)?)|noi\s*di|\bfrom\s*:|ship\s*from)/i);
  o.pod=after(/(?:\bpod\b|port\s+of\s+discharge|discharge\s+port|cang\s*(?:den|do(?:\s*hang)?|dich)|noi\s*den|\bto\s*:|destination)/i);
  o.incoterm=m(/\b(EXW|FCA|FAS|FOB|CFR|CNF|CIF|CPT|CIP|DAP|DPU|DDP)\b/,1,U);if(o.incoterm==="CNF")o.incoterm="CFR";
  o.refs=hasDigit(m(/(?:invoice|\binv\b|booking|\bbkg\b|hoa\s*don)\s*(?:no\.?|number|so|#)?\s*[:.#\-]?\s*([A-Z0-9][A-Z0-9\/\-]{3,24})/i));
  o.cargo=after(/(?:hang\s*hoa|ten\s*hang|mat\s*hang|commodity|description(?:\s+of\s+goods)?|\bgoods)\s*(?=[:\-])/i);
  o.yard=after(/(?:ha\s*(?:cont\s*)?rong|tra\s*(?:cont\s*)?rong|bai\s*ha|depot|empty\s*return)\s*(?:tai|o|ve)?/i).replace(/[,.].*$/,"");
  Object.keys(o).forEach(x=>{if(!o[x])delete o[x]});
  return o;
}
async function lotFill(j){
  const useAI=!!sample&&(window.SOJOB_BLOB_BASE!==""||mineOn()); // Việc riêng: Claude qua máy chủ; Sổ chung: đọc chữ miễn phí
  const m=aiModal("Tự điền Lô hàng – "+j.code);
  const imgs=[];let drop;
  let lastText="";
  const draw=(pre,warn)=>{
    m.body.innerHTML=`${warn?`<div class="alert bad" style="margin-bottom:8px">${esc(warn)}</div>`:""}<p class="note" style="margin-top:0">Dán email, tin nhắn Zalo, arrival notice, D/O… vào ô dưới, hoặc dán / chọn ảnh chụp chứng từ. App tự tách số B/L, cont, tờ khai, MST, luồng, biển số… rồi cho bạn xem trước khi điền.</p>
      <div class="lf-drop" id="lfDrop"><textarea id="lfTxt" rows="6" placeholder="Dán chữ vào đây (Ctrl+V). Dán ảnh cũng được.">${esc(pre||"")}</textarea>
        <div class="lf-th" id="lfTh"></div>
        <div><button class="ghost sm" id="lfPick">+ Chọn ảnh</button> <span class="note">${useAI?"Có Claude: Claude đọc cả ảnh lẫn chữ. Không có key: app tự đọc chữ (ảnh đọc chậm hơn, kém chính xác hơn).":"Đọc bằng máy, không cần Claude."}</span></div></div>
      <label style="display:flex;gap:6px;align-items:center;margin-top:8px;font-size:13px"><input type="checkbox" id="lfKeep" checked> Lưu ảnh vào “Nguồn gốc & tài liệu” của job</label>`;
    drop=m.body.querySelector("#lfDrop");
    const fi=document.createElement("input");fi.type="file";fi.accept="image/*";fi.multiple=true;fi.hidden=true;m.body.appendChild(fi);
    m.body.querySelector("#lfPick").onclick=()=>fi.click();
    fi.onchange=()=>{addImgs([...fi.files]);fi.value=""};
    drop.addEventListener("dragover",e=>{e.preventDefault();drop.classList.add("on")});
    drop.addEventListener("dragleave",()=>drop.classList.remove("on"));
    drop.addEventListener("drop",e=>{e.preventDefault();drop.classList.remove("on");addImgs([...e.dataTransfer.files])});
    m.setActs([{label:"Phân tích",primary:true,fn:run}]);
    setTimeout(()=>m.body.querySelector("#lfTxt").focus(),0);
  };
  const addImgs=fs=>{fs.filter(f=>/^image\//.test(f.type)).slice(0,8-imgs.length).forEach(f=>{imgs.push(f);const im=document.createElement("img");im.src=URL.createObjectURL(f);m.body.querySelector("#lfTh").appendChild(im)})};
  // dán ảnh trong khung này: không để lọt ra màn hình chụp ảnh chung
  const box=m.body.closest(".modal");
  box.addEventListener("paste",e=>{e.stopPropagation();const fs=[...(e.clipboardData?.items||[])].filter(i=>i.kind==="file").map(i=>i.getAsFile()).filter(Boolean);if(fs.length){e.preventDefault();addImgs(fs)}});
  const run=async()=>{
    const text=(m.body.querySelector("#lfTxt")||{}).value||"",keep=(m.body.querySelector("#lfKeep")||{}).checked;
    if(!text.trim()&&!imgs.length){toast("Dán chữ hoặc ảnh trước.");return}
    const files=imgs.slice();let got=null,how="";
    if(useAI){
      m.busy("Claude đang đọc… (thường 10–30 giây)");
      try{
        const r=await sample.json(`Bạn là nhân viên chứng từ giao nhận / khai hải quan ở Việt Nam. Từ nội dung dán vào${files.length?" và các ảnh chụp kèm theo":""}, tách thông tin lô hàng. Chỉ lấy giá trị thấy rõ trong nội dung, không đoán; không thấy thì để chuỗi rỗng.
Trả về đúng JSON: {"mst":"MST chủ hàng Việt Nam (10 hoặc 13 số)","bl":"số B/L (ưu tiên HBL)","cont":"số lượng x loại cont và số cont, VD: 2x40HC · TGHU1234567, TCLU7654321; hàng xe tải thì ghi số xe / tải trọng","tkNo":"số tờ khai 12 số","lane":"Xanh|Vàng|Đỏ hoặc rỗng","vehicle":"Xe cont|Xe tải hoặc rỗng","truck":"nhà xe / biển số xe","yard":"bãi / depot hạ cont rỗng","cbm":"số khối m3, chỉ số","pol":"cảng / nơi đi","pod":"cảng / nơi đến","incoterm":"","refs":"số booking, invoice","cargo":"tên hàng và số lượng, ngắn gọn"}
Nội dung dán vào:
${text.slice(0,12000)||"(không có, chỉ có ảnh)"}`,{images:files,maxImages:8,signal:m.signal});
        got={};Object.keys(LOTF).forEach(k=>got[k]=String(r&&r[k]||"").trim());how="Claude";
      }catch(e){if(e&&e.code==="cancelled"){draw();return}if(!(e&&e.code==="sampling_disabled")){m.fail(e);return}}
    }
    if(!got){
      let all=text;
      if(files.length&&window.SOJOB_OCR){m.busy("Đang đọc chữ trong ảnh…");try{all+="\n"+await window.SOJOB_OCR(files,()=>{},m.signal)}catch(e){m.fail(e);return}}
      lastText=all.trim();imgs.length=0;got=lotRegex(all);how="đọc tự động";
    }
    if(got.lane&&!LANES.includes(got.lane))got.lane="";if(got.vehicle&&!VEHICLES.includes(got.vehicle))got.vehicle="";
    if(got.tkNo)got.tkNo=got.tkNo.replace(/\D/g,"").slice(0,12);if(got.mst)got.mst=got.mst.replace(/[^\d-]/g,"").slice(0,14);
    const rows=Object.keys(LOTF).filter(k=>got[k]&&String(got[k]).trim()!==String(j[k]||"").trim());
    if(!rows.length){
      const same=Object.keys(LOTF).some(k=>got[k]);
      if(same){m.body.innerHTML=`<p>Các thông tin tách được đều đã có sẵn trong job (${how}), không có gì mới để điền.</p>`;m.setActs([{label:"Dán lại",fn:()=>{imgs.length=0;draw()}}]);return}
      draw(lastText||text,`Chưa nhận ra ô nào (${how}). ${files.length&&!useAI?"Chữ đọc từ ảnh đã hiện bên dưới, sửa lại chỗ đọc sai rồi bấm Phân tích. ":""}Mẹo: ghi theo dạng “Nhãn: giá trị” trên từng dòng, ví dụ “B/L: ABC123”, “Cont: 2x40HC TGHU1234567”, “Tờ khai: 106…”, “Luồng: vàng”.${useAI?"":" Nhập API key Claude trong Cài đặt thì đọc được cả ảnh và câu văn tự do."}`);return}
    m.body.innerHTML=`<p class="note" style="margin-top:0">Tách được ${rows.length} ô (${how}). Sửa lại nếu cần, bỏ chọn ô không muốn điền. Ô đang có dữ liệu mặc định không ghi đè.</p>
      <table class="lf-t">${rows.map(k=>`<tr><td><input type="checkbox" data-k="${k}" ${String(j[k]||"").trim()?"":"checked"}></td><td><b>${esc(LOTF[k])}</b>${String(j[k]||"").trim()?`<div class="cur">Đang có: ${esc(j[k])}</div>`:""}</td><td><input type="text" data-v="${k}" value="${esc(got[k])}"></td></tr>`).join("")}</table>`;
    const fill=async b=>{
      const ks=[...m.body.querySelectorAll("input[data-k]:checked")].map(x=>x.dataset.k);
      if(!ks.length){toast("Chưa chọn ô nào.");return}
      ks.forEach(k=>{j[k]=m.body.querySelector(`input[data-v="${k}"]`).value.trim()});
      if(j.svcPending){const h=ks.some(k=>["tkNo","lane","bl","mst"].includes(k)),v=ks.some(k=>["truck","yard","vehicle","cbm"].includes(k));if(h||v){delete j.svcPending;j.service=h&&v?"HQ+VC":h?"HQ":"VC";if(j.service!=="HQ"&&!j.vehicle)j.vehicle="Xe cont";if(j.type==="Khác")j.type=j.service==="VC"?"Vận chuyển":"Khai HQ nhập";if(!(j.tasks||[]).length)j.tasks=tplTasks(j.type)}}
      logH(j,{kind:"note",note:"Tự điền "+ks.map(k=>LOTF[k]).join(", ")});
      if(ks.includes("mst")){const t=mstAuto(j);if(t)setTimeout(()=>toast("Tự điền theo MST: "+t+"."),600)}
      if(text.trim()&&!j.raw)j.raw=text.trim().slice(0,6000);
      queueSave(j);renderAll(true);b.disabled=true;b.textContent="Đã điền "+ks.length+" ô";
      if(keep&&files.length&&assets)srcAddFiles(j,files);
    };
    m.setActs([{label:"Điền vào job",primary:true,fn:fill},{label:"Dán lại",fn:()=>{imgs.length=0;draw()}}]);
  };
  draw();
}

/* ---------- Thông tin lô hàng: chọn dịch vụ rồi mới hiện ô tương ứng ---------- */
const chips2=(f,opts,val,labels,cls)=>`<div class="chips2" role="group">${opts.map((o,i)=>`<button type="button" class="${cls?cls[i]:""}${val===o?" on":""}" data-set="${f}" data-v="${esc(o)}" aria-pressed="${val===o}">${labels?labels[i]:esc(o)}</button>`).join("")}</div>`;
/* icon nét mảnh (Lucide, ISC) cho khung Thông tin lô hàng */
const SVI={bot:`<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>`,trash:`<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>`,cal:`<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>`,file:`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>`,phone:`<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>`,link:`<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>`,warn:`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,alarm:`<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/><path d="M6.38 18.7 4 21"/><path d="M17.64 18.67 20 21"/>`,zap:`<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>`,hour:`<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>`,okc:`<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>`,stop:`<path d="M12 16h.01"/><path d="M12 8v4"/><path d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z"/>`,back:`<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>`,rcpt:`<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>`,wallet:`<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>`,sun:`<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,party:`<path d="M5.8 11.3 2 22l10.7-3.79"/><path d="M4 3h.01"/><path d="M22 8h.01"/><path d="M15 2h.01"/><path d="M22 20h.01"/><path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10"/><path d="m22 13-.82-.33c-.86-.34-1.82.2-1.98 1.11c-.11.7-.72 1.22-1.43 1.22H17"/><path d="m11 2 .33.82c.34.86-.2 1.82-1.11 1.98C9.52 4.9 9 5.52 9 6.23V7"/><path d="M11 13c1.93 1.93 2.83 4.17 2 5-.83.83-3.07-.07-5-2-1.93-1.93-2.83-4.17-2-5 .83-.83 3.07.07 5 2Z"/>`,user:`<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>`,users:`<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`,folder:`<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>`,spark:`<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>`,sqchk:`<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>`,pen:`<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>`,gear:`<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>`,cam:`<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>`,penl:`<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/><path d="m15 5 3 3"/>`,mailp:`<path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/><path d="M19 16v6"/><path d="M16 19h6"/>`,mail:`<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>`,like:`<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>`,bell:`<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>`,belloff:`<path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5"/><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="m2 2 20 20"/>`,load:`<path d="M12 2v4"/><path d="m16.2 7.8 2.9-2.9"/><path d="M18 12h4"/><path d="m16.2 16.2 2.9 2.9"/><path d="M12 18v4"/><path d="m4.9 19.1 2.9-2.9"/><path d="M2 12h4"/><path d="m4.9 4.9 2.9 2.9"/>`,xc:`<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>`,pkg:`<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>`,fac:`<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M17 18h1"/><path d="M12 18h1"/><path d="M7 18h1"/>`,clip:`<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>`,chat:`<path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/>`,lock:`<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`,search:`<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,pin:`<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>`,copy:`<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>`,right:`<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>`,inbox:`<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>`,leaf:`<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>`,paw:`<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>`,food:`<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>`,flask:`<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>`,scan:`<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/><path d="m16 16-1.9-1.9"/>`,refresh:`<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>`,arch:`<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>`,co:`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>`,hq:`<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>`,vc:`<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>`,paste:`<path d="M15 2H9a1 1 0 0 0-1 1v2c0 .6.4 1 1 1h6c.6 0 1-.4 1-1V3c0-.6-.4-1-1-1Z"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2M16 4h2a2 2 0 0 1 2 2v2M11 14h10"/><path d="m17 10 4 4-4 4"/>`,imp:`<path d="M12 17V3"/><path d="m6 11 6 6 6-6"/><path d="M19 21H5"/>`,exp:`<path d="m18 9-6-6-6 6"/><path d="M12 3v14"/><path d="M5 21h14"/>`,kh:`<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/><path d="m16 16-1.9-1.9"/>`,tv:`<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>`,dv:`<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>`,attp:`<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>`,cl:`<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>`,ok:`<path d="M20 6 9 17l-5-5"/>`};
const EMO_IC={"📥":"inbox","📷":"cam","📸":"cam","🔁":"refresh","🔄":"refresh","📨":"mailp","🗑️":"trash","🗑":"trash","🤖":"bot","✉️":"mail","✉":"mail","📧":"mail","⏳":"hour","⌛":"hour","❌":"xc","☀️":"sun","☀":"sun","📦":"pkg","💰":"wallet","📝":"pen","✏️":"penl","✏":"penl","🔒":"lock","🔕":"belloff","👍":"like","🔎":"search","⛔":"stop","📄":"file","📃":"file","🏭":"fac","🎉":"party","📋":"paste","⚙️":"gear","⚙":"gear","👥":"users","📅":"cal","📆":"cal","📞":"phone","☎️":"phone","🔗":"link","📍":"pin","🗂️":"folder","🗂":"folder","📂":"folder","✔️":"ok","☑️":"sqchk","🆕":"spark","✨":"spark","💡":"spark","🚢":"vc","🛳️":"vc","🛃":"hq","🚛":"vc","🐢":"hour","⏱️":"alarm","🕐":"alarm","🚚":"vc","📁":"folder","⚠️":"warn","⚠":"warn","⏰":"alarm","✅":"okc","🔍":"scan","🌿":"leaf","🐄":"paw","🥫":"food","🧪":"flask","🧾":"rcpt","📌":"pin","⚡":"zap","💬":"chat","🔔":"bell","📎":"clip","👤":"user"};
const EMO_RE=new RegExp(Object.keys(EMO_IC).sort((a,b)=>b.length-a.length).join("|"),"g");
const emoIc=h=>String(h).replace(EMO_RE,e=>svi(EMO_IC[e],"in"))
  .replace(/🔴/g,'<i class="ldot r"></i>').replace(/🟡/g,'<i class="ldot y"></i>').replace(/🟢/g,'<i class="ldot g"></i>');
/* Giao diện ePort: icon Font Awesome 4.7 như ePort Cảng Đà Nẵng thay cho icon nét mảnh */
const SVI_FA={bot:"android",trash:"trash-o",cal:"calendar",file:"file-text-o",phone:"phone",link:"link",warn:"exclamation-triangle",alarm:"clock-o",zap:"bolt",hour:"hourglass-half",okc:"check-circle",stop:"ban",back:"reply",rcpt:"money",wallet:"credit-card",sun:"sun-o",party:"star",user:"user",users:"users",folder:"folder-open",spark:"magic",sqchk:"check-square-o",pen:"pencil",gear:"cog",cam:"camera",penl:"pencil-square-o",mailp:"envelope-o",mail:"envelope",like:"thumbs-up",bell:"bell",belloff:"bell-slash",load:"spinner fa-spin",xc:"times-circle",pkg:"cube",fac:"industry",clip:"paperclip",chat:"comments",lock:"lock",search:"search",pin:"thumb-tack",copy:"copy",right:"arrow-right",inbox:"inbox",leaf:"leaf",paw:"paw",food:"cutlery",flask:"flask",scan:"search-plus",refresh:"refresh",arch:"archive",co:"certificate",hq:"university",vc:"truck",paste:"clipboard",imp:"download",exp:"upload",kh:"search-plus",tv:"leaf",dv:"paw",attp:"cutlery",cl:"flask",ok:"check",shield:"shield",barcode:"barcode",plus:"plus",send:"paper-plane",print:"print",flag:"flag",note:"sticky-note-o",left:"arrow-left",rgt:"chevron-right",tk:"file-text-o",vv:"thumb-tack",vvct:"building",vvtt:"credit-card",vvtk:"file-text-o",vvgt:"truck",vvkh:"user",vvok:"check-square-o"};
const svi=(n,c)=>window.SJ_UI==="eport"&&SVI_FA[n]?`<i class="svi sfa fa fa-${SVI_FA[n]} si-${n}${c?" "+c:""}" aria-hidden="true"></i>`:SVI[n]?`<svg class="svi si-${n}${c?" "+c:""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVI[n]}</svg>`:"";
const SVC_LB=[svi("hq")+"Hải quan",svi("vc")+"Vận chuyển",`<span class="svi2">${svi("hq")}${svi("vc")}</span>HQ + VC`]; // nút thứ ba gọn như nhãn trên thẻ lô, để ba nút vừa một hàng trên điện thoại (19/12)
const CHECKS=[["kh","Kiểm hoá","kh","Phí kiểm hoá"],["tv","KDTV","tv","Phí kiểm dịch thực vật"],["dv","KDĐV","dv","Phí kiểm dịch động vật"],["attp","ATTP","attp","Phí kiểm tra ATTP"],["cl","KTCL","cl","Phí kiểm tra chất lượng"]];
let OPT_OPEN="";
const FEE_HQ="Phí khai báo hải quan",FEE_VC="Phí vận chuyển";
function addFee(j,name,unit="lô",first=false){j.quote=j.quote||[];if(j.quote.some(q=>q.name===name))return;const h=lastPrice(name,groupKey(j),j.id);
  const q={name,qty:1,unit:h&&h.unit||unit,price:h?h.price:0,currency:h?h.currency:"VND"};first?j.quote.unshift(q):j.quote.push(q)}
const FEE_PRESET=()=>[[FEE_HQ,"tờ khai"],["TTHQ","lô"],["Làm nhanh","lô"],[FEE_VC,"cont"],...CHECKS.map(c=>[c[3],"lô"]),["Phí xin C/O","bộ"],["Phí lấy lệnh D/O","lô"],["Phí xử lý chứng từ","bộ"],["Phí nâng hạ","cont"],["Phí bốc xếp","lô"],["Phí lưu kho","lô"]];
const CH_PRESET=[["Nâng cont","cont"],["Hạ cont","cont"],["Thu bổ sung nâng cont","cont"],["Phí hạ tầng công nghệ","cont"],["Phí lưu bãi","cont"],["Phí cược cont","cont"],["Local charge / D/O hãng tàu","lô"],["Thuế NK, VAT hàng nhập","lô"],["Lệ phí hải quan","tờ khai"],["Phí kiểm dịch / kiểm tra (nộp cơ quan)","lô"]];
let QADD=null; // "fee" | "ch" | null: đang mở bảng chọn phí
function qPresetBox(j){if(!QADD)return "";const ch=QADD==="ch",L=ch?CH_PRESET:FEE_PRESET(),have=new Set((j.quote||[]).map(q=>q.name));
  return `<div class="qpre ${ch?"ch":""}" role="menu" aria-label="${ch?"Chọn khoản chi hộ":"Chọn loại phí"}"><b>${ch?"Chọn khoản chi hộ":"Chọn loại phí"}</b><div class="qpre-l">${L.map(([n,u])=>`<button type="button" class="${have.has(n)?"on":""}" data-act="qpre" data-v="${esc(n)}|${esc(u)}"${have.has(n)?' disabled title="Đã có trong báo giá"':""}>${have.has(n)?"✓ ":"+ "}${esc(n)}</button>`).join("")}<button type="button" class="blank" data-act="qpre" data-v="|lô">+ Dòng trống</button></div></div>`}
function qPresetAdd(j,v){const [n,u]=v.split("|"),ch=QADD==="ch";QADD=null;j.quote=j.quote||[];
  if(n){if(j.quote.some(q=>q.name===n)){renderDetail(true);return}const h=lastPrice(n,groupKey(j),j.id);j.quote.push({name:n,qty:1,unit:h&&h.unit||u||"lô",price:h?h.price:0,currency:h?h.currency:"VND",...(ch?{ch:true}:{})})}
  else j.quote.push({name:"",qty:1,unit:u||"lô",price:0,currency:"VND",...(ch?{ch:true}:{})});
  queueSave(j);renderDetail(true);const i=j.quote.length-1;setTimeout(()=>{const el=document.querySelector(n?`#q-${i}-price`:`#q-${i}-name`);el?.focus();el?.select?.()},30)}
document.addEventListener("click",e=>{if(!QADD||e.target.closest(".qpre,[data-act=qadd],[data-act=qaddch]"))return;QADD=null;const b=document.querySelector(".qpre");if(b){b.remove();document.querySelectorAll("[data-act=qadd],[data-act=qaddch]").forEach(x=>{x.classList.remove("on");x.setAttribute("aria-expanded","false")})}},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&QADD){QADD=null;document.querySelector(".qpre")?.remove();document.querySelectorAll("[data-act=qadd],[data-act=qaddch]").forEach(x=>x.classList.remove("on"))}});
const dropFee=(j,name)=>{if(j.quote)j.quote=j.quote.filter(q=>q.name!==name)};
const CO_FORMS=["E","D","AK","AJ","VJ","RCEP","CPTPP","EUR.1","B","Khác"];
/* ô có nút chép (số tờ khai, B/L, cont, MST): chạm biểu tượng là chép ngay để dán vào ECUS / web hãng tàu / Zalo */
const LC=(f,label,val,ph="")=>`<label class="fld has-cp"><span>${label}</span><input id="f-${f}" data-f="${f}" type="text" value="${esc(val||"")}" placeholder="${esc(ph)}"><button type="button" class="cpb" data-copyf="${f}" aria-label="Chép ${esc(label)}" title="Chép">${svi("copy")}</button></label>`;
document.addEventListener("click",e=>{const b=e.target.closest("[data-copyf]");if(!b)return;e.preventDefault();e.stopPropagation();
  const el=document.getElementById("f-"+b.dataset.copyf),v=String(el&&el.value||"").trim();if(!v)return toast("Ô này đang trống.");
  const done=()=>{toast("Đã chép: "+v);b.classList.add("ok");setTimeout(()=>b.classList.remove("ok"),1200)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(done,()=>{el.focus();el.select();toast("Đã bôi đen, bấm Chép trên bàn phím.")});else{el.focus();el.select();toast("Đã bôi đen, bấm Chép trên bàn phím.")}},true);
const LF=(f,label,val,ph="",cls="",type="text")=>`<label class="fld ${cls}"><span>${label}</span><input id="f-${f}" data-f="${f}" type="${type}" value="${esc(val||"")}" placeholder="${esc(ph)}"></label>`;
const MORE=["pol","pod","incoterm","refs","contact","summary","questions"];
function lotSec(j){
  const core=lotCore(j),vw=lotViewOn(j);
  const head=`<h3>Thông tin lô hàng<span class="lv-tools">${core?(vw?`<button type="button" class="primary sm" data-lot="edit">${svi("pen")}Sửa thông tin</button>`:`<button type="button" class="ghost sm" data-lot="view">Xem gọn</button>`):""}<button class="ghost sm" data-act="lotFill">${svi("paste")}Dán chữ / ảnh để tự điền</button></span></h3>`;
  const vcOn=svcOf(j)!=="HQ";
  const filled=MORE.filter(f=>!(vcOn&&(f==="pol"||f==="pod"))&&String(j[f]||"").trim()).length;
  const more=`<details ${S.lotMore?"open":""} id="lotMore"><summary>Thêm chi tiết${filled?` (${filled} ô đã điền)`:" (cảng, incoterm, liên hệ…)"}</summary>
    <div class="g2">${LF("incoterm","Incoterm",j.incoterm,"FOB, CIF…")}
      ${vcOn?"":LF("pol","Nơi đi (POL)",j.pol,"Ningbo, Shanghai…")+LF("pod","Nơi đến (POD)",j.pod,"Cát Lái, Hải Phòng…")}
      ${LF("refs","Số booking / invoice",j.refs)}${LF("contact","Người liên hệ",j.contact,"Tên, số điện thoại")}
      <label class="fld full"><span>Tóm tắt yêu cầu</span><textarea id="f-summary" data-f="summary" rows="2">${esc(j.summary||"")}</textarea></label>
      <label class="fld full"><span>Cần hỏi lại khách</span><textarea id="f-questions" data-f="questions" rows="2">${esc(j.questions||"")}</textarea></label>
      <label class="fld full"><span>Loại việc (chọn mẫu checklist)</span><select id="f-type" data-f="type">${opt(TYPES,j.type)}</select></label></div></details>`;
  if(j.svcPending)return `<div class="sec lot">${head}
    <p style="margin:6px 0 0;font-size:15px">Job này làm gì?</p>
    <div class="svcpick"><button data-set="service" data-v="HQ"><span class="ics">${svi("hq")}</span>Hải quan</button><button data-set="service" data-v="VC"><span class="ics">${svi("vc")}</span>Vận chuyển</button><button data-set="service" data-v="HQ+VC"><span class="ics">${svi("hq")}${svi("vc")}</span>Hải quan + Vận chuyển</button></div>
    ${more}</div>`;
  const sv=svcOf(j),hq=sv!=="VC",vc=sv!=="HQ",truck=isTruck(j);
  const svcRow=`<div class="row1"><b>Dịch vụ</b>${chips2("service",SERVICES,sv,[svi("hq")+"Hải quan",svi("vc")+"Vận chuyển",`<span class="svi2">${svi("hq")}${svi("vc")}</span>Cả hai`])}</div>`;
  const hangRow=`<div class="row1"><b>Hàng</b>${chips2("type",["Khai HQ nhập","Khai HQ xuất"],j.type==="Khai HQ xuất"?"Khai HQ xuất":j.type==="Khai HQ nhập"?"Khai HQ nhập":"",[svi("imp")+"Nhập khẩu",svi("exp")+"Xuất khẩu"])}</div>`;
  const hqBlk=`
    ${OPT_OPEN===j.id&&["Khai HQ nhập","Khai HQ xuất"].includes(j.type)?`<div class="row1"><b>Tuỳ chọn</b><div class="chips2 chk" role="group">${CHECKS.map(([k,l,ic,fee])=>{const on=(j.checks||[]).includes(k);return `<button type="button" class="${on?"on":""}" title="${fee.slice(4)}" data-set="chk" data-v="${k}" aria-pressed="${on}">${on?svi("ok"):svi(ic)}${l}</button>`}).join("")}${j.type==="Khai HQ xuất"||j.coNeed==="Có"?`<button type="button" class="${j.coNeed==="Có"?"on":""}" title="Xin C/O" data-set="coNeed" data-v="Có" aria-pressed="${j.coNeed==="Có"}">${j.coNeed==="Có"?svi("ok"):svi("co")}C/O</button>`:""}</div></div>`:""}
    ${tkCard(j)}
    ${mstInfo(j)}${mstHint(j)}
    ${j.coNeed==="Có"?`<div class="sub">Xin C/O</div><div class="row1"><b>Form</b>${chips2("coForm",CO_FORMS,j.coForm||"")}</div>
    <div class="g2">${LF("coNo","Số C/O",j.coNo,"Số trên C/O")}${LF("coDate","Ngày cấp C/O",j.coDate,"","","date")}</div>
    <div class="row1"><b>Tình trạng</b>${chips2("coStatus",["Đang làm hồ sơ","Đã nộp","Đã cấp"],j.coStatus||"")}</div>`:""}`;
  const vcBlk=`${hq?`<div class="sub">Vận chuyển</div>`:""}
    <div class="lg cg">
      <div class="fld seg"><span>Loại xe</span>${chips2("vehicle",VEHICLES,j.vehicle||"Xe cont")}</div>${LF("carrier","Nhà xe",j.carrier,"VD: Tân Cảng")}${LF("truck","Biển số xe",j.truck,"VD: 51C-123.45")}${LF("pickAt","Lấy hàng lúc",j.pickAt,"","","datetime-local")}
      ${hq||!truck?"":LC("cont","Số xe / tải trọng",j.cont,"VD: 1 xe 8 tấn")}${LF("pol","Nơi lấy hàng",j.pol,"VD: Cảng Tiên Sa")}${LF("pod","Nơi giao hàng",j.pod,"VD: KCN Hoà Khánh")}
      ${truck?LF("cbm","Số khối (m³)",j.cbm,"VD: 12,5"):LF("yard","Bãi hạ cont",j.yard,"VD: Phước Long")}
      ${truck?"":`<div class="fld seg w2"><span>Hoàn cược</span>${chips2("deposit",["Chưa hoàn","Đã hoàn","Không có cược"],j.deposit||"",["Chưa hoàn","Đã hoàn","Không cược"])}</div>`}</div>${hq||truck?"":contEd(j)}${xeBtn(j)}`;
  const xk=j.type==="Khai HQ xuất",dn=dueNext(j);
  const cd=contDue(j);
  const dueBlk=truck?"":`<div class="sub due-h">Hạn cont${cd?` <span class="due-l ${cd.cls}">${svi("alarm")}${esc(cd.text)}</span>`:""}${cd&&cd.fee?` <span class="due-l bad due-fee2" title="${contN(j)} cont × ${fmt(num(j.demRate),"VND")} đ × ${-cd.days} ngày quá hạn. Chỉ là ước, không phải hoá đơn.">Ước phí lưu ${fmt(cd.fee,"VND")} đ</span>`:""}</div>
    <div class="lg cg">${xk?LF("cutoff","Cut-off",j.cutoff,"","","date"):LF("lfd","Hạn lưu bãi (miễn phí cuối)",j.lfd,"","","date")}${LF("det","Hạn trả rỗng",j.det,"","","date")}${LF("emptyAt","Đã trả rỗng ngày",j.emptyAt,"","","date")}${xk?"":LF("demRate","Phí lưu ước / cont / ngày (đ)",num(j.demRate)?fmt(num(j.demRate),"VND"):"",demHint(j))}</div>`;
  const mineBlk=spaceOn()&&isMine(j)?`<div class="sub">Việc riêng · thu chi</div>
    <div class="row1"><b>Thực hiện</b>${chips2("doer",["R","Tuấn","CHUNG THÁNG"],j.doer||"",["Tự trình HQ","Tuấn","CHUNG THÁNG"])}</div>
    <div class="g2">${LF("qty","Số lượng (cont / kiện)",j.qty,"VD: 2")}${LF("debitAmount","Thu (đ)",num(j.debitAmount)?fmt(j.debitAmount,"VND"):"","VD: 500.000")}${LF("cost","Chi (đ)",j.cost?fmt(j.cost,"VND"):"","VD: 300.000")}</div>
    <p style="margin:8px 0 0;font-size:14px">Lãi: <b>${fmt(num(j.debitAmount)-num(j.cost),"VND")}</b> đ${j.doer==="Tuấn"?` · trả Tuấn ${fmt(FEE_TUAN,"VND")} đ`:""}</p>`:"";
  if(vw)return `<div class="sec lot">${head}${needBar(j)}${hq?tkCard(j,lotView(j)):`<div class="tk-card">${lotView(j)}</div>`}${mineBlk}${more}</div>`;
  // phiếu theo bước: chỉ mở các ô của bước đang làm, ô của bước khác gom vào “Ô của bước khác”
  const fold=stepFold(j),B=[["hq","Hải quan",hq?hqBlk:""],["vc","Vận chuyển",vc?vcBlk:""],["due","Hạn cont",dueBlk],["mine","Thu chi",mineBlk]].filter(b=>b[2]);
  const shown=B.filter(b=>!fold.has(b[0])),hid=B.filter(b=>fold.has(b[0]));
  const hint=hid.length?`<div class="stp-now">Bước <b>${esc(SHORT[j.status]||j.status)}</b>: đang hiện ô cần cho bước này. Ô khác (${hid.map(b=>b[1]).join(", ")}) gom ở dưới, bấm để mở.</div>`:"";
  return `<div class="sec lot">${head}${needBar(j)}${hint}<div class="lot-top">${svcRow}${hq?hangRow:""}</div>${shown.map(b=>b[2]).join("")}${hq&&vc&&!truck?contEd(j):""}
    ${hq?"":`<div class="g2">${LF("cargo","Hàng hoá / số lượng",j.cargo,"VD: Máy móc, 25 kiện","full")}</div>`}
    ${hid.length?`<details class="stp-more" data-stp="${esc(j.id)}"${S.stpOpen===j.id?" open":""}><summary>Ô của bước khác: ${hid.map(b=>b[1]).join(", ")}</summary>${hid.map(b=>b[2]).join("")}</details>`:""}
    ${more}</div>`;
}
