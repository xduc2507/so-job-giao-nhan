/* ---------- Thả / Ctrl+V tờ khai Excel ở bất kỳ đâu trong sổ → tự đọc và tạo job (28/12/2026) ----------
   - Tệp .xls / .xlsx thả hoặc dán ở mọi màn; hoặc mở tờ khai trong Excel, chọn hết (Ctrl+A), Ctrl+C rồi Ctrl+V vào sổ.
   - Bản in ECUS: đọc bằng code (tkpDoc), không tốn AI, không đoán. Excel kiểu khác: chép chữ vào hộp Tạo job, chỉ gửi AI khi người dùng bấm.
   - Đang mở phiếu lô thì hỏi: tạo job mới hay điền vào lô đang mở. */
function thaTsv(t){ // chữ copy từ Excel: ô cách nhau bằng tab, ô có xuống dòng nằm trong "…"
  const R=[[]];let v="",q=false;t=String(t||"").replace(/\r\n?/g,"\n");
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){v+='"';i++}else q=false}else v+=c}
    else if(c==='"'&&!v)q=true;
    else if(c==="\t"){R[R.length-1].push(v);v=""}
    else if(c==="\n"){R[R.length-1].push(v);v="";R.push([])}
    else v+=c}
  R[R.length-1].push(v);return R}
function thaDan(cd){ // clipboard có phải các ô của bản in tờ khai không
  if(!cd)return null;const t=cd.getData("text/plain")||"";if(!/Số tờ khai/.test(t))return null;
  let o=tkpDoc(thaTsv(t),true);
  if(!o){const h=cd.getData("text/html")||"";if(h){const d=new DOMParser().parseFromString(h,"text/html");o=tkpDoc([...d.querySelectorAll("tr")].map(r=>[...r.cells].map(c=>c.textContent)),true)}}
  if(o){o.file="";return tkHqPick(o)}return null}
/* đóng hộp Tạo job đang mở (nếu có) trước khi làm tiếp */
function thaDongHop(){if(!M.hidden)closeModal();const b=[...document.querySelectorAll(".modal.ask")].find(x=>x.querySelector(".mj-img"));if(b)b.querySelector("[data-c]").click()}
function thaHoi(j,o){return new Promise(res=>{const d=document.createElement("div");d.className="modal ask";
  d.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="Tờ khai này làm gì" style="max-width:460px;margin-top:12vh"><h2>${o.tkNo?"Tờ khai "+esc(o.tkNo):"Tờ khai nháp"}</h2><p>${esc(ctyNgan(o.company)||o.mst)}${o.tkDate?" · "+esc(dmShow(o.tkDate)):""}. Đang mở lô <b>${esc(j.code)}</b>.</p>
    <div class="mrow"><button type="button" data-v="">Huỷ bỏ</button><button type="button" data-v="fill">Điền vào ${esc(j.code)}</button><button type="button" class="primary" data-v="new">Tạo job mới</button></div></div>`;
  const xong=v=>{d.remove();document.removeEventListener("keydown",k,true);res(v)},k=e=>{if(e.key==="Escape"){e.stopPropagation();xong("")}};
  document.addEventListener("keydown",k,true);d.onclick=e=>{const b=e.target.closest("[data-v]");if(b)xong(b.dataset.v);else if(e.target===d)xong("")};
  document.body.appendChild(d);d.querySelector(".primary").focus()})}
async function thaXong(o,j){
  if(!j||o.tkNo&&tkAllNos(j).some(n=>tkBase(n)===tkBase(o.tkNo)))return j?tkApply(j,o):tkNewJob(o);
  const v=await thaHoi(j,o);if(v==="fill")return tkApply(j,o);if(v==="new")return tkNewJob(o)}
let thaBan=false;
async function thaNhan(files,j){
  if(!canEdit()){viewWarn();return}if(thaBan){toast("Đang đọc tờ khai trước, chờ một chút.");return}
  thaBan=true;thaDongHop();toast(files.length>1?`Đang đọc ${files.length} tờ khai…`:"Đang đọc tờ khai…");
  try{
    if(files.length>1){await thaNhieu(files);return}
    const f=files[0];let o=null;try{o=await tkRead(f,true)}catch(e){toast(`Không đọc được ${f.name}: ${e.message||e}`);return}
    if(o)await thaXong(o,j);else if(j)await srcAddFiles(j,[f]);else await thaAI(f)}
  finally{thaBan=false}}
/* Thả từ 2 tờ: hiện danh sách chọn. Tờ đã có job: không tick sẵn, tick thì chỉ điền ô còn trống */
async function thaNhieu(files){
  const R=[],bad=[];for(const f of files){let o=null;try{o=await tkRead(f,true)}catch(e){}if(o)R.push(o);else bad.push(f.name)}
  const by=new Map();R.forEach((o,i)=>{const k=o.tkNo?tkBase(o.tkNo):"nhap"+i,c=by.get(k);if(!c||o.tkNo>c.tkNo)by.set(k,o)}); // nhiều lần sửa của một tờ: lấy lần mới nhất
  const L=[...by.values()].sort((a,b)=>(a.tkDau?1:0)-(b.tkDau?1:0));
  if(!L.length){toast("Không tệp nào là bản in tờ khai ECUS. Thả từng tệp một nếu muốn AI đọc.");return}
  const lo=o=>mstKey(o.mst)+"|"+blK(o.bl),coBL=o=>/\d/.test(o.bl)&&blK(o.bl).length>5;
  const rows=L.map(o=>{const co=tkDup(o)||tkCung(o),goc=co?null:tkGoc(o);
    const trung=!co&&!o.tkNo&&coBL(o)?L.find(x=>x.tkNo&&lo(x)===lo(o)):null; // tờ nháp của tờ chính thức cũng nằm trong lần thả này
    const dau=!co&&!goc&&o.tkDau?L.find(x=>x!==o&&x.tkNo&&tkBase(x.tkNo)===tkBase(o.tkDau)):null;
    return {o,co,goc,trung,dau,on:!co&&!trung}});
  const ghi=r=>r.co?`đã có ${esc(r.co.code)}, tick để điền ô còn trống`:r.goc?`thêm tờ nhánh vào ${esc(r.goc.code)}`:r.dau?"tờ nhánh, đi cùng tờ đầu":r.trung?"tờ nháp của "+esc(r.trung.tkNo):"tạo job mới";
  const nut=n=>n?`Thực hiện ${n} tờ`:"Chưa chọn tờ nào";
  const sel=await new Promise(res=>{const d=document.createElement("div");d.className="modal ask";
    d.innerHTML=`<div class="sheet tkap" role="dialog" aria-modal="true" aria-label="Chọn tờ khai"><h2>${L.length} tờ khai</h2>
      <p class="muted">${spaceOn()?`Job mới vào <b>${mineOn()?"Việc riêng":"Sổ chung"}</b>.`:"Bỏ tick tờ không cần."}${bad.length?` Bỏ qua ${bad.length} tệp không phải bản in ECUS: ${esc(bad.slice(0,3).join(", "))}${bad.length>3?"…":""}.`:""}</p>
      <div class="tkap-l tha-l">${rows.map((r,i)=>`<label class="tkap-r"><input type="checkbox" data-i="${i}"${r.on?" checked":""}><span class="tkap-v"><b>${r.o.tkNo?esc(r.o.tkNo):"Tờ nháp"}</b> · ${esc(ctyNgan(r.o.company)||r.o.mst)}<small>${[r.o.kind==="X"?"Xuất":"Nhập",r.o.tkDate&&dmShow(r.o.tkDate),r.o.lane&&"luồng "+r.o.lane.toLowerCase(),r.o.bl&&!/^X+$/i.test(r.o.bl)&&r.o.bl].filter(Boolean).map(esc).join(" · ")}</small><small class="${r.co||r.trung?"tha-co":"tha-moi"}">${ghi(r)}</small></span></label>`).join("")}</div>
      <div class="mrow"><button type="button" data-c>Huỷ bỏ</button><button class="primary" type="button" data-ok></button></div></div>`;
    const ok=d.querySelector("[data-ok]"),dem=()=>{const n=d.querySelectorAll("[data-i]:checked").length;ok.textContent=nut(n);ok.disabled=!n};
    const xong=v=>{d.remove();document.removeEventListener("keydown",k,true);res(v)},k=e=>{if(e.key==="Escape"){e.stopPropagation();xong(null)}};
    document.addEventListener("keydown",k,true);d.addEventListener("change",dem);
    d.onclick=e=>{if(e.target===d||e.target.closest("[data-c]"))xong(null)};
    ok.onclick=()=>xong([...d.querySelectorAll("[data-i]:checked")].map(x=>rows[+x.dataset.i]));
    dem();document.body.appendChild(d);ok.focus()});
  if(!sel||!sel.length)return;
  let mk=0,dien=0,nhanh=0,khong=0;S.bulk=true;S.bulkP=[];S.bulkErr=0;
  try{for(const {o} of sel){const co=tkDup(o)||tkCung(o),goc=co?null:tkGoc(o); // tìm lại: tờ trước trong danh sách có thể vừa tạo job
      if(co){if(thaDien(co,o))dien++;else khong++}else if(goc){tkNhanhVao(goc,o);nhanh++}else{await tkTao(o);mk++}}
    await bulkCho()}
  finally{S.bulk=false;S.bulkP=null}
  S.sel=null;renderAll(true);
  const so=spaceOn()?(mineOn()?" vào Việc riêng":" vào Sổ chung"):"";
  toast([mk&&`tạo ${mk} job${so}`,dien&&`điền thêm ${dien} job`,nhanh&&`thêm ${nhanh} tờ nhánh`,khong&&`${khong} job đã đủ, không đổi`,S.bulkErr&&`${S.bulkErr} job chưa lưu được, thử lại`].filter(Boolean).join(" · ").replace(/^./,c=>c.toUpperCase())+".")}
/* chỉ điền ô đang trống, không đè ô đã có, không đổi bước. Trả true nếu có điền */
function thaDien(j,o){const F=tkFields(o),phu=o.tkNo&&tkDig(j.tkNo)&&tkBase(j.tkNo)!==tkBase(o.tkNo)?tkX(j).find(t=>tkBase(t.no)===tkBase(o.tkNo)):null,got=[];
  if(phu){if(o.tkDate&&!phu.d&&o.tkDate!==j.tkDate){phu.d=o.tkDate;got.push("ngày tờ khai")}if(LN_W[o.lane]&&!phu.lane){phu.lane=o.lane;got.push("luồng")}} // tờ thứ hai trở đi của lô
  else{Object.keys(TK_LAB).forEach(k=>{if(F[k]&&!String(j[k]||"").trim()){j[k]=F[k];got.push(TK_LAB[k].toLowerCase())}});if(o.hqName&&!j.hqName){j.hqName=o.hqName;if(!got.length)got.push("tên Hải quan")}}
  if(!got.length)return false;
  logH(j,{kind:"note",note:`Điền từ tờ khai ${o.file||o.tkNo}: ${got.join(", ")}`});queueSave(j);return true}
/* Excel không phải bản in ECUS: lấy chữ trong các ô cho AI đọc */
async function thaAI(file){let t="";
  try{const X=await loadSJ(),wb=X.read(await file.arrayBuffer(),{type:"array"});
    t=wb.SheetNames.map(n=>X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:""}).map(r=>r.map(c=>String(c).trim()).filter(Boolean).join(" | ")).filter(Boolean).join("\n")).filter(Boolean).join("\n\n")}
  catch(e){toast(`Không đọc được ${file.name}: ${e.message||e}`);return false}
  if(!t.trim()){toast(`${file.name} không có chữ nào để đọc.`);return false}
  openModal();$("#rawtext").value=t.slice(0,12000);
  note(`${esc(file.name)} không phải bản in tờ khai ECUS. Bấm “${esc($("#btnAnalyze").textContent.trim())}” nếu muốn AI đọc.`);return true}
const thaMo=el=>{const j=cur();return j&&D.contains(el)?j:null};
document.addEventListener("paste",e=>{
  const cd=e.clipboardData;if(!cd)return;
  const xl=[...(cd.files||[])].filter(f=>TK_XL.test(f.name||""));
  const j=thaMo(e.target)||thaMo(document.activeElement);
  if(xl.length){e.preventDefault();e.stopImmediatePropagation();thaNhan(xl,j);return}
  if(e.target.closest&&e.target.closest("#tmTxt,#detail textarea"))return; // ô nhắn tin: dán chữ như thường
  const o=thaDan(cd);if(!o)return;
  e.preventDefault();e.stopImmediatePropagation();if(!canEdit()){viewWarn();return}
  thaDongHop();thaXong(o,j)},true);
/* kéo thả: khung nào đã tự nhận (hộp Tạo job, OneDrive, thẻ Tờ khai) thì để khung đó làm */
let thaT=0;const thaTat=()=>{clearTimeout(thaT);const el=$("#thatk");if(el)el.remove()};
document.addEventListener("dragover",e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes("Files"))return;
  if(e.defaultPrevented||document.querySelector(".modal:not([hidden])")){thaTat();return}
  e.preventDefault();if(!canEdit())return;
  if(!$("#thatk"))document.body.appendChild(Object.assign(document.createElement("div"),{id:"thatk",innerHTML:`<span>${svi("xls")}<b>Thả tờ khai Excel để tạo job</b></span>`}));
  clearTimeout(thaT);thaT=setTimeout(thaTat,600)});
document.addEventListener("drop",e=>{thaTat();if(e.defaultPrevented||!e.dataTransfer||!e.dataTransfer.files.length)return;
  e.preventDefault();const fs=[...e.dataTransfer.files],xl=fs.filter(f=>TK_XL.test(f.name||"")),j=thaMo(e.target);
  if(xl.length){thaNhan(xl,j);return}
  if(document.querySelector(".modal:not([hidden])"))return;
  if(j){if(assets&&canEdit())srcAddFiles(j,fs);return}
  const im=fs.filter(f=>/^image\//.test(f.type||""));if(im.length&&canEdit()){openModal();addFiles(im)}else toast("Thả tờ khai Excel hoặc ảnh để tạo job.")});
