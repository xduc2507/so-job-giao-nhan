/* ---------- Lô nhiều tờ khai: tờ khai nhánh (lô trên 50 dòng hàng) hoặc tách theo loại hình (KTCN, miễn thuế, tạm nhập…) ----------
 * Tờ chính giữ nguyên ở j.tkNo / j.tkDate / j.hqCode / j.tkCheck. Tờ thêm ở j.tks = [{no, d, hq, nh, ck}]:
 *   d, hq trống = theo tờ chính; nh = ghi chú (VD "nhánh 2/3", "hàng KTCN"); ck = kết quả tra, cùng dạng tkCheck (máy chủ tra 15 phút/lần như tờ chính).
 * Cả lô: luồng là luồng nặng nhất; "được đi" khi mọi tờ đã thông quan / giải phóng / mang về bảo quản; đứng yên tính theo tờ chưa xong. */
const tkDig=s=>String(s||"").replace(/\D/g,"");
const tkX=j=>Array.isArray(j.tks)?j.tks.filter(t=>t&&tkDig(t.no).length>=11):[];
const LN_W={Xanh:1,Vàng:2,Đỏ:3};
const tkGo=c=>!!(c&&c.ok&&RE_TQ.test(c.status||""));
function tkAgg(j){const c=j.tkCheck,X=tkX(j);if(!X.length)return c;
  const all=[c,...X.map(t=>t.ck)],ok=all.filter(x=>x&&x.ok);if(!ok.length)return c;
  const n=all.length,nGo=all.filter(tkGo).length,nTq=all.filter(x=>x&&x.ok&&tqKind(x.status)==="tq").length;
  let st;
  if(nGo===n){const w=all.find(x=>tqKind(x.status)==="bq")||all.find(x=>tqKind(x.status)==="gp");st=(w||(c&&c.ok?c:ok[0])).status}
  else{const w=ok.find(x=>!tkGo(x));st=w?w.status:"Chờ tra tờ khai còn lại"}
  let lane="";[...ok.map(x=>x.lane),j.lane,...X.map(t=>t.lane)].forEach(l=>{if((LN_W[l]||0)>(LN_W[lane]||0))lane=l});
  const wait=ok.filter(x=>!tkGo(x)&&x.since),since=wait.length?Math.min(...wait.map(x=>x.since)):(c&&c.since);
  return Object.assign({},c&&c.ok?c:ok[0],{ok:true,status:st,lane,since,mv:all.every(x=>x&&x.ok&&(x.mv||RE_TQ.test(x.status||""))),n,nGo,nTq,multi:true})}
const tkC=j=>tkAgg(j);
/* luồng hiện trên thẻ lô: lô nhiều tờ lấy luồng nặng nhất */
const lnShow=j=>tkX(j).length?((tkAgg(j)||{}).lane||j.lane||""):(j.lane||"");
/* mọi số tờ khai của lô (tìm kiếm, Excel) */
const tkAllNos=j=>[j.tkNo,...tkX(j).map(t=>t.no)].map(x=>String(x||"").trim()).filter(Boolean);
/* tách chuỗi dán vào thành các số tờ khai 11–12 số (dán liền 24 số cũng tách được) */
function tkSplit(s){const out=[];String(s||"").split(/[^\d]+/).forEach(p=>{if(p.length===11||p.length===12)out.push(p.length===11?p+"0":p);else if(p.length>12&&p.length%12===0)for(let i=0;i<p.length;i+=12)out.push(p.slice(i,i+12))});return out}
const tkBase=s=>tkDig(s).slice(0,11);
/* thêm tờ khai vào lô; trùng (cùng 11 số đầu) thì bỏ qua. Trả số tờ đã thêm */
function tkxAddNos(j,nos,extra){const have=new Set([j.tkNo,...(j.tks||[]).map(t=>t.no)].map(tkBase).filter(Boolean));let n=0;
  if(!Array.isArray(j.tks))j.tks=[];
  nos.forEach(no=>{const b=tkBase(no);if(!b||have.has(b))return;have.add(b);
    if(!tkDig(j.tkNo)){j.tkNo=no;Object.assign(j,extra&&extra.tkDate?{tkDate:extra.tkDate}:{});n++;return} // lô chưa có tờ chính: tờ đầu làm tờ chính
    j.tks.push(Object.assign({no},extra&&extra.t||{}));n++});
  return n}
/* ---------- giao diện: hộp "Tờ khai của lô" trong thẻ Tờ khai ---------- */
let TKX_BUSY="";
const lnDot=l=>l&&LN_W[l]?`<i class="tkx-ln tl-${{Xanh:"g",Vàng:"y",Đỏ:"r"}[l]}" title="Luồng ${esc(l.toLowerCase())}" aria-label="Luồng ${esc(l.toLowerCase())}"></i>`:"";
function tkxSt(c){if(!c)return `<span class="tkx-st">Chưa tra</span>`;
  if(!c.ok)return `<span class="tkx-st bad" title="${esc(c.msg||"")}">${esc(String(c.msg||"Chưa có kết quả").slice(0,48))}</span>`;
  const k=tqKind(c.status);return `<span class="tkx-st ${k==="tq"?"ok":k?"bq":""}">${esc(c.status||"Có mã vạch")}</span>`}
function tkxSum(j){const A=tkAgg(j);const n=tkX(j).length+1;if(!A||!A.multi)return `<span class="tkx-sum">${n} tờ khai</span>`;
  return A.nTq===n?`<span class="tkx-sum ok">${svi("okc")}Đủ ${n}/${n} thông quan</span>`:A.nGo===n?`<span class="tkx-sum bq">${n}/${n} được đi, ${n-A.nTq} chưa thông quan</span>`:`<span class="tkx-sum">${A.nGo}/${n} được đi</span>`}
function tkXBox(j,ro){const X=Array.isArray(j.tks)?j.tks:[],can=canEdit(),ed=can&&!ro; // ro: màn xem lô (chỉ đọc) vẫn thêm, tra được
  if(!X.length)return can?`<div class="tkx tkx-0"><button type="button" class="ghost sm" data-tkxadd="${esc(j.id)}" title="Lô trên 50 dòng hàng phải tách tờ khai nhánh; hoặc lô có tờ khai riêng cho hàng KTCN, miễn thuế, tạm nhập… Thêm vào đây để Sổ tra và báo từng tờ.">+ Thêm tờ khai của lô (nhánh / loại hình khác)</button></div>`:"";
  const c=j.tkCheck,busyAll=TKX_BUSY===j.id+":*";
  const main=`<div class="tkx-r main"><span class="tkx-i">1</span><span class="tkx-no mono">${esc(j.tkNo||"(chưa có số)")}</span><span class="tkx-nh">Tờ chính${j.tkDate?" · "+esc(dmy(j.tkDate)):""}</span><span class="tkx-s ro">${lnDot((c&&c.ok&&c.lane)||j.lane)}${tkxSt(c)}</span></div>`;
  const rows=X.map((t,i)=>{const ck=t.ck,busy=TKX_BUSY===j.id+":"+i||busyAll,mk=j.id+":"+i;
    return `<div class="tkx-r" data-tkxi="${i}"><span class="tkx-i">${i+2}</span>
      ${ed?`<input class="tkx-no mono" data-tkx="no" value="${esc(t.no||"")}" placeholder="12 số" inputmode="numeric" aria-label="Số tờ khai ${i+2}">
      <input class="tkx-d" data-tkx="d" type="date" value="${esc(t.d||"")}" title="Ngày tờ khai: để trống = ngày tờ chính" aria-label="Ngày tờ khai ${i+2}">
      <input class="tkx-nh" data-tkx="nh" value="${esc(t.nh||"")}" placeholder="Ghi chú: nhánh 2/3, hàng KTCN…" list="tkx-nh-l" aria-label="Ghi chú tờ khai ${i+2}">`
      :`<span class="tkx-no mono">${esc(t.no||"")}</span><span class="tkx-nh">${esc([t.nh,t.d?dmy(t.d):""].filter(Boolean).join(" · "))}</span>`}
      <span class="tkx-s${ed?"":" ro"}">${lnDot(ck&&ck.ok&&ck.lane||t.lane)}${tkxSt(ck)}
      <span class="tkx-b"><button type="button" class="ghost sm" data-tkxck="${esc(j.id)}" data-i="${i}"${busy?" disabled":""} title="Tra tờ khai này trên hệ thống Hải quan">${busy?svi("load","spin"):ic("barcode")}${busy?"Đang tra":"Tra"}</button>${ck&&ck.ok&&ck.url?`<button type="button" class="${MV_OPEN===mk?"primary":"ghost"} sm" data-tkxmv="${esc(mk)}">${MV_OPEN===mk?"Đóng":"Bản kê"}</button>`:""}${ed?`<button type="button" class="ghost sm tkx-del" data-tkxdel="${esc(j.id)}" data-i="${i}" aria-label="Bỏ tờ khai ${i+2} khỏi lô" title="Bỏ tờ khai này khỏi lô">${svi("trash")}</button>`:""}</span></span></div>
      ${MV_OPEN===mk&&ck&&ck.url?`<div class="mvframe"><iframe src="${esc(ck.url)}" title="Bản kê mã vạch tờ khai ${i+2}"></iframe></div>`:""}`}).join("");
  return `<div class="tkx"><div class="tkx-h"><b>Tờ khai của lô</b>${tkxSum(j)}<span class="tkx-tools"><button type="button" class="ghost sm" data-tkxall="${esc(j.id)}"${busyAll?" disabled":""} title="Tra lần lượt mọi tờ khai của lô">${busyAll?svi("load","spin")+"Đang tra…":ic("search")+"Tra cả lô"}</button>${can?`<button type="button" class="ghost sm" data-tkxadd="${esc(j.id)}">+ Tờ khai</button>`:""}</span></div>
    ${main}${rows}<datalist id="tkx-nh-l"><option value="Nhánh ${2}/${X.length+1}"><option value="Hàng KTCN"><option value="Hàng miễn thuế"><option value="Tạm nhập tái xuất"><option value="Hàng mẫu"></datalist>
    <small class="muted">Lô chỉ tính là thông quan khi mọi tờ đã thông quan. Luồng của lô lấy theo tờ nặng nhất. Ngày để trống = ngày tờ chính.</small></div>`}
/* bản chỉ đọc (phiếu lô) */
function tkXView(j){const X=tkX(j);if(!X.length)return "";
  return X.map((t,i)=>`<span class="tkx-v"><b class="mono">${esc(t.no)}</b>${lnDot(t.ck&&t.ck.ok&&t.ck.lane)}<small>${esc([t.nh,t.ck&&t.ck.ok?t.ck.status:""].filter(Boolean).join(" · "))}</small></span>`).join("")}
/* tra một tờ thêm: dò lần sửa mới nhất như tờ chính */
async function tkCheckX(id,i,quiet){const j=S.all.find(x=>x.id===id),t=j&&Array.isArray(j.tks)&&j.tks[i];if(!t)return;
  const mst=String(j.mst||"").replace(/[^\d-]/g,""),hq=String(t.hq||j.hqCode||"").toUpperCase().trim();let tk=tkDig(t.no),d=String(t.d||j.tkDate||"");
  const m=d.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(m)d=`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
  const miss=[!mst&&"MST khách",!hq&&"Mã Hải quan",!tk&&"Số tờ khai",!/^\d{4}-\d{2}-\d{2}$/.test(d)&&"Ngày tờ khai"].filter(Boolean);
  if(miss.length){if(!quiet)toast(`Tờ khai ${i+2}: chưa tra được, còn thiếu ${miss.join(", ")}.`);return}
  if(tk.length===11)tk+="0";if(tk.length!==12){if(!quiet)toast(`Tờ khai ${i+2}: số tờ khai phải đủ 12 số.`);return}
  if(!tkApi()){if(!quiet)toast("Chưa cài máy chủ kiểm tra tờ khai (Apps Script).");return}
  if(!quiet){TKX_BUSY=id+":"+i;renderAll(true)}
  try{const L=await tkLatest({mst,hq,tk,date:d}),o=L.o;
    if(L.tk!==t.no&&tkCo(o)==="co"){if(tkDoiDuoi(t.no,L.tk))logH(j,{kind:"note",note:`Tờ khai ${i+2} cập nhật theo lần sửa mới nhất: ${t.no||"(trống)"} → ${L.tk}`});t.no=L.tk}
    const cu=t.ck||{},keep={};["laneBao","tqBao","bqBao","probeAt"].forEach(k=>{if(cu[k])keep[k]=cu[k]});
    t.ck=Object.assign({at:Date.now(),q:L.tk},keep,o.ok?{ok:true,mv:!!o.mv,status:o.status||"",lane:o.lane||"",kind:o.kind||"",tkNo:o.tkNo||"",url:o.url||"",since:cu.ok&&cu.status===(o.status||"")&&cu.since?cu.since:Date.now()}:{ok:false,msg:o.msg||""});
    if(o.ok&&LN_W[o.lane]&&!t.lane)t.lane=o.lane;
    logH(j,{kind:"note",note:`Kiểm tra tờ khai ${i+2} (${L.tk}): `+(o.ok?`${o.status||"có mã vạch"}${o.lane?", luồng "+o.lane:""}`:o.msg)});
    queueSave(j)}
  catch(e){if(!quiet)toast(`Không tra được tờ khai ${i+2}: ${e.message}. Thử lại sau.`)}
  finally{if(!quiet){TKX_BUSY="";renderAll(true)}}}
async function tkCheckAll(id){const j=S.all.find(x=>x.id===id);if(!j)return;TKX_BUSY=id+":*";renderAll(true);
  try{if(tkDig(j.tkNo))await tkCheck(id);TKX_BUSY=id+":*";for(let i=0;i<(j.tks||[]).length;i++)await tkCheckX(id,i,true)}
  finally{TKX_BUSY="";renderAll(true);const A=tkAgg(j);if(A&&A.multi)toast(`${j.code}: ${A.nGo}/${A.n} tờ khai được đi${A.lane?", luồng nặng nhất "+A.lane.toLowerCase():""}.`)}}
async function tkxAddAsk(j){if(!canEdit()){viewWarn();return}
  const v=await ask({title:"Thêm tờ khai của lô",text:"Dán một hoặc nhiều số tờ khai (cách nhau dấu phẩy, dấu cách hoặc xuống dòng). Ngày và mã Hải quan lấy theo tờ chính, sửa riêng sau nếu khác.",
    fields:[{id:"nos",label:"Số tờ khai",required:true},{id:"nh",label:"Ghi chú (không bắt buộc)",list:["Nhánh","Hàng KTCN","Hàng miễn thuế","Tạm nhập tái xuất","Hàng mẫu"]}],ok:"Thêm vào lô"});
  if(!v)return;const nos=tkSplit(v.nos);if(!nos.length){toast("Không thấy số tờ khai 11 hoặc 12 số trong ô vừa dán.");return}
  const before=(j.tks||[]).length,n=tkxAddNos(j,nos,{t:v.nh?{nh:v.nh}:{}});
  if(v.nh==="Nhánh"||/^nhánh$/i.test(v.nh||"")){const tot=tkX(j).length+1;j.tks.forEach((t,i)=>{if(/^nhánh$/i.test(t.nh||""))t.nh=`Nhánh ${i+2}/${tot}`})}
  if(!n){toast("Các số này đã có trong lô.");return}
  logH(j,{kind:"note",note:`Thêm ${n} tờ khai vào lô: ${(j.tks||[]).slice(before).map(t=>t.no).join(", ")}`});queueSave(j);renderAll(true);
  toast(`Đã thêm ${n} tờ khai. Sổ sẽ tự tra cùng tờ chính 15 phút/lần; bấm Tra cả lô để tra ngay.`)}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-tkxadd],[data-tkxck],[data-tkxmv],[data-tkxdel],[data-tkxall]");if(!b)return;e.preventDefault();e.stopPropagation();
  const id=b.dataset.tkxadd||b.dataset.tkxck||b.dataset.tkxdel||b.dataset.tkxall,j=id&&S.all.find(x=>x.id===id);
  if(b.dataset.tkxmv){MV_OPEN=MV_OPEN===b.dataset.tkxmv?"":b.dataset.tkxmv;renderAll(true);return}
  if(!j)return;
  if(b.dataset.tkxadd)return tkxAddAsk(j);
  if(b.dataset.tkxall)return tkCheckAll(j.id);
  if(b.dataset.tkxck)return tkCheckX(j.id,+b.dataset.i);
  if(b.dataset.tkxdel){if(!canEdit())return viewWarn();const i=+b.dataset.i,t=j.tks[i];if(!t)return;
    ask({title:"Bỏ tờ khai khỏi lô?",text:`Bỏ tờ khai ${t.no||"(trống)"} khỏi ${j.code}. Sổ thôi tra và báo tờ này.`,ok:"Bỏ tờ khai",danger:true}).then(v=>{if(!v)return;
      j.tks.splice(i,1);logH(j,{kind:"note",note:"Bỏ tờ khai "+(t.no||"")+" khỏi lô"});queueSave(j);renderAll(true)})}},true);
document.addEventListener("change",e=>{const t=e.target;if(!t.dataset||!t.dataset.tkx)return;const r=t.closest("[data-tkxi]"),j=cur();if(!r||!j||!Array.isArray(j.tks))return;
  const x=j.tks[+r.dataset.tkxi];if(!x)return;const k=t.dataset.tkx;let v=String(t.value||"").trim();
  if(k==="no"){v=tkDig(v);if(v.length===11)v+="0";if(v&&v.length!==12)toast("Số tờ khai phải đủ 12 số (đang có "+v.length+" số).");
    if(v!==x.no){x.no=v;delete x.ck}t.value=v}
  else x[k]=v;
  queueSave(j);renderAll(true)});
