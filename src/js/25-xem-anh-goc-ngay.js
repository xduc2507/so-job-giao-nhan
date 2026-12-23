/* ---------- xem ảnh gốc ngay trong app (trình duyệt chặn mở ảnh data: ở tab mới) ---------- */
function openLightbox(list,i){
  let k=i;const d=document.createElement("div");d.className="lb";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");
  d.innerHTML=`<div class="lb-bar"><span></span>${list.length>1?'<button data-lb="-1" aria-label="Ảnh trước">'+gl("left")+'</button><button data-lb="1" aria-label="Ảnh sau">'+gl("chev")+'</button>':""}<button data-lb="z">Phóng to</button><button data-lb="x" aria-label="Đóng">${gl("x")} Đóng</button></div><div class="lb-wrap"><img alt="Ảnh chụp gốc"></div>`;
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
/* icon: SVI và svi() nằm ở 24-icon.js (sinh từ tools/icon-sinh.py) */
const EMO_IC={"📥":"inbox","📷":"cam","📸":"cam","🔁":"refresh","🔄":"refresh","📨":"mailp","🗑️":"trash","🗑":"trash","🤖":"bot","✉️":"mail","✉":"mail","📧":"mail","⏳":"hour","⌛":"hour","❌":"xc","☀️":"sun","☀":"sun","📦":"pkg","💰":"wallet","📝":"pen","✏️":"penl","✏":"penl","🔒":"lock","🔕":"belloff","👍":"like","🔎":"search","⛔":"stop","📄":"file","📃":"file","🏭":"fac","🎉":"party","📋":"paste","⚙️":"gear","⚙":"gear","👥":"users","📅":"cal","📆":"cal","📞":"phone","☎️":"phone","🔗":"link","📍":"pin","🗂️":"folder","🗂":"folder","📂":"folder","✔️":"ok","☑️":"sqchk","🆕":"spark","✨":"spark","💡":"spark","🚢":"vc","🛳️":"vc","🛃":"hq","🚛":"vc","🐢":"hour","⏱️":"alarm","🕐":"alarm","🚚":"vc","📁":"folder","⚠️":"warn","⚠":"warn","⏰":"alarm","✅":"okc","🔍":"scan","🌿":"leaf","🐄":"paw","🥫":"food","🧪":"flask","🧾":"rcpt","📌":"pin","⚡":"zap","💬":"chat","🔔":"bell","📎":"clip","👤":"user"};
const EMO_RE=new RegExp(Object.keys(EMO_IC).sort((a,b)=>b.length-a.length).join("|"),"g");
const emoIc=h=>String(h).replace(EMO_RE,e=>svi(EMO_IC[e],"in"))
  .replace(/🔴/g,'<i class="ldot r"></i>').replace(/🟡/g,'<i class="ldot y"></i>').replace(/🟢/g,'<i class="ldot g"></i>');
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
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&QADD){e.preventDefault();e.stopImmediatePropagation();const k=QADD;QADD=null;document.querySelector(".qpre")?.remove();document.querySelectorAll("[data-act=qadd],[data-act=qaddch]").forEach(x=>{x.classList.remove("on");x.setAttribute("aria-expanded","false")});document.querySelector(k==="ch"?"[data-act=qaddch]":"[data-act=qadd]")?.focus()}},true); // Esc chỉ đóng bảng chọn, không đóng cả phiếu
const dropFee=(j,name)=>{if(j.quote)j.quote=j.quote.filter(q=>q.name!==name)};
const CO_FORMS=["E","D","AK","AJ","VJ","RCEP","CPTPP","EUR.1","B","Khác"];
/* ô có nút chép (số tờ khai, B/L, cont, MST): chạm biểu tượng là chép ngay để dán vào ECUS / web hãng tàu / Zalo */
const LC=(f,label,val,ph="")=>`<label class="fld has-cp"><span>${label}</span><input id="f-${f}" data-f="${f}" type="text" value="${esc(val||"")}" placeholder="${esc(ph)}"><button type="button" class="cpb" data-copyf="${f}" aria-label="Chép ${esc(label)}" title="Chép">${svi("copy")}</button></label>`;
document.addEventListener("click",e=>{const b=e.target.closest("[data-copyf]");if(!b)return;e.preventDefault();e.stopPropagation();
  const el=document.getElementById("f-"+b.dataset.copyf),v=String(el&&el.value||"").trim();if(!v)return toast("Ô này đang trống.");
  const done=()=>{toast("Đã chép: "+v);b.classList.add("ok");setTimeout(()=>b.classList.remove("ok"),1200)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(done,()=>{el.focus();el.select();toast("Đã bôi đen, bấm Chép trên bàn phím.")});else{el.focus();el.select();toast("Đã bôi đen, bấm Chép trên bàn phím.")}},true);
const LF=(f,label,val,ph="",cls="",type="text")=>`<label class="fld ${cls}"><span>${label}</span><input id="f-${f}" data-f="${f}" type="${type}" value="${esc(val||"")}" placeholder="${esc(ph)}"></label>`;
/* Việc riêng: thu, chi, lãi (ô sửa thẳng trong phiếu) */
function thuChi(j){return spaceOn()&&isMine(j)?`<div class="row1"><b>Thực hiện</b>${chips2("doer",["R","Tuấn","CHUNG THÁNG"],j.doer||"",["Tự trình HQ","Tuấn","CHUNG THÁNG"])}</div>
    <div class="g2">${LF("qty","Số lượng (cont / kiện)",j.qty,"VD: 2")}${LF("debitAmount","Thu (đ)",num(j.debitAmount)?fmt(j.debitAmount,"VND"):"","VD: 500.000")}${LF("cost","Chi (đ)",j.cost?fmt(j.cost,"VND"):"","VD: 300.000")}</div>
    <p style="margin:8px 0 0;font-size:14px">Lãi: <b>${fmt(num(j.debitAmount)-num(j.cost),"VND")}</b> đ${j.doer==="Tuấn"?` · trả Tuấn ${fmt(FEE_TUAN,"VND")} đ`:""}</p>`:""}
const MORE=["pol","pod","incoterm","refs","summary","questions"];
function lotSec(j){
  const mo=lotCore(j)||!isOpen(j.status); // đã có số tờ khai / B/L thì đang ở chế độ Sửa, có nút Xong để về bản đọc
  const head=`<h3>${mo?"Sửa thông tin lô":"Thông tin lô"}<span class="lv-tools"><button type="button" class="ph-b" data-act="lotFill">${svi("paste")}Dán chữ / ảnh để tự điền</button>${mo?`<button type="button" class="ph-b on" data-lot="view">Xong</button>`:""}</span></h3>`;
  const ten=`<div class="lg cg"><label class="fld"><span>Công ty / chủ hàng</span><input id="f-company" data-f="company" list="names" value="${esc(j.company)}"></label><label class="fld"><span>FWD / đại lý</span><input id="f-fwd" data-f="fwd" list="names" value="${esc(j.fwd)}"></label>${LF("contact","Người liên hệ",j.contact,"Tên, số điện thoại")}</div>`;
  const vcOn=svcOf(j)!=="HQ";
  const filled=MORE.filter(f=>!(vcOn&&(f==="pol"||f==="pod"))&&String(j[f]||"").trim()).length;
  const more=`<details ${S.lotMore?"open":""} id="lotMore"><summary>Thêm chi tiết${filled?` (${filled} ô đã điền)`:" (cảng, incoterm, invoice, ghi chú…)"}</summary>
    <div class="g2">${LF("incoterm","Incoterm",j.incoterm,"FOB, CIF…")}
      ${vcOn?"":LF("pol","Nơi đi (POL)",j.pol,"Ningbo, Shanghai…")+LF("pod","Nơi đến (POD)",j.pod,"Cát Lái, Hải Phòng…")}
      ${LF("refs","Số booking / invoice",j.refs)}
      <label class="fld full"><span>Tóm tắt yêu cầu</span><textarea id="f-summary" data-f="summary" rows="2">${esc(j.summary||"")}</textarea></label>
      <label class="fld full"><span>Cần hỏi lại khách</span><textarea id="f-questions" data-f="questions" rows="2">${esc(j.questions||"")}</textarea></label>
      <label class="fld full"><span>Loại việc (chọn mẫu checklist)</span><select id="f-type" data-f="type">${opt(TYPES,j.type)}</select></label></div></details>`;
  if(j.svcPending)return `<div class="sec lot">${head}
    <p style="margin:6px 0 0;font-size:15px">Lô này làm gì?</p>
    <div class="svcpick"><button data-set="service" data-v="HQ"><span class="ics">${svi("hq")}</span>Hải quan</button><button data-set="service" data-v="VC"><span class="ics">${svi("vc")}</span>Vận chuyển</button><button data-set="service" data-v="HQ+VC"><span class="ics">${svi("hq")}${svi("vc")}</span>Hải quan + Vận chuyển</button></div>
    ${ten}${more}</div>`;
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
      <div class="fld seg"><span>Loại xe</span>${chips2("vehicle",VEHICLES,j.vehicle||"Xe cont")}</div>${LF("carrier","Nhà xe",j.carrier,"VD: Tân Cảng")}${LF("truck","Biển số xe",j.truck,"VD: 51C-123.45")}${LF("driver","Tài xế",j.driver,"VD: Anh Tâm")}${LF("driverTel","Số điện thoại tài xế",j.driverTel,"VD: 0900 000 000","","tel")}${LF("pickAt","Lấy hàng lúc",j.pickAt,"","dt","datetime-local")}
      ${hq||!truck?"":LC("cont","Số xe / tải trọng",j.cont,"VD: 1 xe 8 tấn")}${LF("pol","Nơi lấy hàng",j.pol,"VD: Cảng Tiên Sa")}${LF("pod","Nơi giao hàng",j.pod,"VD: KCN Hoà Khánh")}
      ${truck?LF("cbm","Số khối (m³)",j.cbm,"VD: 12,5"):LF("yard","Bãi hạ cont",j.yard,"VD: Phước Long")}
      ${truck?"":`<div class="fld seg w2"><span>Hoàn cược</span>${chips2("deposit",["Chưa hoàn","Đã hoàn","Không có cược"],j.deposit||"",["Chưa hoàn","Đã hoàn","Không cược"])}</div>`}</div>${hq||truck?"":contEd(j)}`;
  const xk=j.type==="Khai HQ xuất",dn=dueNext(j);
  const cd=contDue(j);
  const dueBlk=truck?"":`<div class="sub due-h">Hạn cont${cd?` <span class="due-l ${cd.cls}">${svi("alarm")}${esc(cd.text)}</span>`:""}${cd&&cd.fee?` <span class="due-l bad due-fee2" title="${contN(j)} cont × ${fmt(num(j.demRate),"VND")} đ × ${-cd.days} ngày quá hạn. Chỉ là ước, không phải hoá đơn.">Ước phí lưu ${fmt(cd.fee,"VND")} đ</span>`:""}</div>
    <div class="lg cg">${xk?LF("cutoff","Cut-off",j.cutoff,"","","date"):LF("lfd","Hạn lưu bãi",j.lfd,"","","date")+LF("doExp","Hạn lệnh D/O",j.doExp,"","","date")}${LF("det","Hạn trả rỗng",j.det,"","","date")}${LF("emptyAt","Đã trả rỗng ngày",j.emptyAt,"","","date")}${xk?"":LF("demRate","Phí lưu / cont / ngày",num(j.demRate)?fmt(num(j.demRate),"VND"):"",demHint(j))}</div>`;
  // phiếu theo bước: chỉ mở các ô của bước đang làm, ô của bước khác gom vào “Ô của bước khác”
  const fold=stepFold(j),B=[["hq","Hải quan",hq?hqBlk:""],["vc","Vận chuyển",vc?vcBlk:""],["due","Hạn cont",dueBlk]].filter(b=>b[2]);
  const shown=B.filter(b=>!fold.has(b[0])),hid=B.filter(b=>fold.has(b[0]));
  const hint=hid.length?`<div class="stp-now">Bước <b>${esc(SHORT[j.status]||j.status)}</b>: đang hiện ô cần cho bước này. Ô khác (${hid.map(b=>b[1]).join(", ")}) gom ở dưới, bấm để mở.</div>`:"";
  return `<div class="sec lot">${head}${ten}${hint}<div class="lot-top">${svcRow}${hq?hangRow:""}</div>${shown.map(b=>b[2]).join("")}${hq&&vc&&!truck?contEd(j):""}
    ${hq?"":`<div class="g2">${LF("cargo","Hàng hoá / số lượng",j.cargo,"VD: Máy móc, 25 kiện","full")}</div>`}
    ${hid.length?`<details class="stp-more" data-stp="${esc(j.id)}"${S.stpOpen===j.id?" open":""}><summary>Ô của bước khác: ${hid.map(b=>b[1]).join(", ")}</summary>${hid.map(b=>b[2]).join("")}</details>`:""}
    ${more}</div>`;
}
