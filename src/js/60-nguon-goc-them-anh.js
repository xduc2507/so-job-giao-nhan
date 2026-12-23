/* ---------- nguồn gốc: thêm ảnh, tệp, link OneDrive / Drive ---------- */
const extOf=n=>((/\.([a-z0-9]{1,5})$/i.exec(n||"")||[])[1]||"tệp").toUpperCase();
const linkKind=u=>/1drv\.ms|onedrive|sharepoint/i.test(u)?"ONEDRIVE":/drive\.google|docs\.google/i.test(u)?"DRIVE":/dropbox/i.test(u)?"DROPBOX":"LINK";
const FILE_MAX=300*1024; // tệp không phải ảnh lưu thẳng trong job: giữ nhỏ (kho online giới hạn 1 MB / job)
const srcInput=document.createElement("input");srcInput.type="file";srcInput.multiple=true;srcInput.hidden=true;
srcInput.accept="image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.txt";document.body.appendChild(srcInput);
function srcPick(){if(!assets){toast("Bản này chưa lưu được ảnh / tệp.");return}srcInput.click()}
srcInput.addEventListener("change",()=>{const j=cur();const fs=[...srcInput.files];srcInput.value="";if(j&&fs.length)srcAddFiles(j,fs)});
async function srcAddFiles(j,fs){
  let nImg=0,nFile=0;const big=[],bad=[],full=[];
  for(const f of fs){
    const isImg=/^image\//.test(f.type);
    if(isImg&&(j.images||[]).length>=12){bad.push(f.name+" (đã đủ 12 ảnh)");continue}
    if(!isImg&&f.size>FILE_MAX){big.push(f.name);continue}
    try{const r=await assets.upload(f);
      if(jobBytes(j)+String(r.id).length+200>JOB_MAX){full.push(f.name||"ảnh");continue}
      if(isImg){(j.images=j.images||[]).push(r.id);nImg++}
      else{(j.files=j.files||[]).push({id:r.id,name:f.name||"tep",size:f.size,at:Date.now()});nFile++}
    }catch(e){bad.push(f.name)}
  }
  if(nImg||nFile){logH(j,{kind:"note",note:`Thêm ${[nImg&&nImg+" ảnh",nFile&&nFile+" tệp"].filter(Boolean).join(", ")}`});queueSave(j);renderDetail(true)}
  const msg=[nImg||nFile?`Đã thêm ${[nImg&&nImg+" ảnh",nFile&&nFile+" tệp"].filter(Boolean).join(", ")}.`:"",
    big.length?`${big.join(", ")} lớn hơn 300 KB: tải lên OneDrive rồi bấm “+ Link OneDrive” để gắn link.`:"",
    bad.length?`Không thêm được: ${bad.join(", ")}.`:"",
    full.length?`Job đã gần đầy 1 MB (${kb(jobBytes(j))}), không thêm được: ${full.join(", ")}. Tải lên OneDrive rồi bấm “+ Link OneDrive”, hoặc bỏ bớt ảnh cũ.`:""].filter(Boolean).join(" ");
  if(msg)toast(msg);
}
async function srcLink(j){
  const v=await ask({title:"Gắn link tài liệu",text:"Trên OneDrive: chọn tệp hoặc thư mục → Chia sẻ → Sao chép liên kết, rồi dán vào đây. Google Drive, Dropbox cũng được.",ok:"Gắn link",
    fields:[{id:"url",label:"Link (https://…)",required:true},{id:"name",label:"Tên hiển thị (VD: Bộ chứng từ, Tờ khai, Invoice)"}]});
  if(!v)return;
  let u=(v.url||"").trim();if(!/^https?:\/\//i.test(u))u="https://"+u;
  try{u=new URL(u).href}catch(e){toast("Link không hợp lệ.");return}
  (j.links=j.links||[]).push({url:u,name:(v.name||"").trim(),at:Date.now()});
  logH(j,{kind:"note",note:"Gắn link "+((v.name||"").trim()||linkKind(u).toLowerCase())});queueSave(j);renderDetail(true);
}
async function srcDel(j,k,i){
  const it=(j[k]||[])[i];if(it===undefined)return;
  const label=k==="images"?`ảnh ${i+1}`:k==="files"?`tệp “${it.name}”`:`link “${it.name||it.url}”`;
  const v=await ask({title:"Bỏ khỏi job?",text:`Bỏ ${label} khỏi ${j.code}.${k==="links"?" Tệp gốc trên OneDrive / Drive không bị xoá.":""}`,ok:"Bỏ",danger:true});
  if(!v)return;j[k].splice(i,1);queueSave(j);renderDetail(true);
}

/* ---------- modal: capture & analyze ---------- */
let pending=[],ctl=null;
const M=$("#modal");
function openModal(){if(!canEdit()){viewWarn();return}M.hidden=false;if(thuOk()){const sh=M.querySelector(".sheet");M.classList.add("thu-on");requestAnimationFrame(()=>thuTo(sh,$("#btnManual"),"in",()=>M.classList.remove("thu-on")))}note("");renderPending();setTimeout(()=>$("#drop").focus(),30)}
function closeModal(){if(ctl)ctl.abort();if(thuOk()&&!M.hidden){const sh=M.querySelector(".sheet");M.classList.add("thu-on");thuTo(sh,$("#btnManual"),"out",()=>{sh.getAnimations().forEach(a=>a.cancel());M.classList.remove("thu-on");M.hidden=true})}else iosHide(M,300);pending.forEach(p=>URL.revokeObjectURL(p.url));pending=[];$("#rawtext").value=""}
function addFiles(files){
  const xl=[...files].filter(f=>f&&TK_XL.test(f.name||""));
  if(xl.length){closeModal();(async()=>{for(const f of xl)await tkFromFile(null,f)})();return}
  [...files].filter(f=>f&&f.type&&f.type.startsWith("image/")).forEach(f=>pending.push({file:f,url:URL.createObjectURL(f)}));
  if(pending.length>5){pending.slice(5).forEach(p=>URL.revokeObjectURL(p.url));pending=pending.slice(0,5);note("Tối đa 5 ảnh mỗi job.",true)}
  renderPending();
}
function renderPending(){$("#pthumbs").innerHTML=pending.map((p,i)=>`<div class="pthumb"><img src="${p.url}" alt="Ảnh ${i+1}"><button data-rm="${i}" aria-label="Bỏ ảnh">${gl("x")}</button></div>`).join("")}
function note(t,err){const n=$("#mNote");n.innerHTML=t;n.className="note"+(err?" err":"")}
$("#pthumbs").addEventListener("click",e=>{const b=e.target.closest("[data-rm]");if(!b)return;URL.revokeObjectURL(pending[+b.dataset.rm].url);pending.splice(+b.dataset.rm,1);renderPending()});
$("#btnNew").addEventListener("click",openModal);
$("#btnClose").addEventListener("click",closeModal);
/* 21/12/2026: máy cảm ứng không có Ctrl+V / kéo thả, chạm vào cả khung là mở chọn ảnh */
$("#drop").addEventListener("click",e=>{if(e.target.closest("label,input"))return;if(matchMedia("(pointer:coarse)").matches)$("#file").click()});
M.addEventListener("click",e=>{if(e.target===M)closeModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!M.hidden)closeModal()});
$("#file").addEventListener("change",e=>{addFiles(e.target.files);e.target.value=""});
$("#btnTk").insertAdjacentHTML("afterbegin",svi("file"));$("#btnTk").addEventListener("click",()=>$("#tkfile").click());
$("#tkfile").addEventListener("change",e=>{const f=[...e.target.files];e.target.value="";if(!f.length)return;
  const bad=f.filter(x=>!TK_XL.test(x.name||""));if(bad.length)toast("Bỏ qua tệp không phải Excel tờ khai: "+bad.map(x=>x.name).join(", "));
  addFiles(f.filter(x=>TK_XL.test(x.name||"")))});
const drop=$("#drop");
["dragenter","dragover"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add("over")}));
["dragleave","drop"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove("over")}));
drop.addEventListener("drop",e=>addFiles(e.dataTransfer.files));
document.addEventListener("paste",e=>{
  const files=[...(e.clipboardData?.items||[])].filter(i=>i.kind==="file").map(i=>i.getAsFile()).filter(Boolean);
  if(!files.length)return;
  if(D.contains(document.activeElement)){if(M.hidden&&cur()&&assets){e.preventDefault();srcAddFiles(cur(),files)}return}
  e.preventDefault();if(M.hidden)openModal();addFiles(files);
});
async function uploadPending(){
  const ids=[];if(!assets||!pending.length)return ids;
  for(const p of pending){try{const r=await assets.upload(p.file);ids.push(r.id)}catch(e){}}
  return ids;
}
$("#btnBlank").addEventListener("click",async()=>{const raw=$("#rawtext").value.trim();const imgs=await uploadPending();closeModal();await createJob({raw,images:imgs,title:raw?raw.split("\n")[0].slice(0,70):""});$("#f-title")?.focus()});

function prompt(text,known){
  const today=new Date();
  const tpl=TYPES.map(t=>`- ${t}: ${(S.tpl[t]||[]).join("; ")||"(không có)"}`).join("\n");
  return `Bạn là trợ lý cho một nhân viên giao nhận / khai báo hải quan ở Việt Nam. Ảnh (và/hoặc văn bản) dưới đây là ảnh chụp email hoặc tin nhắn Zalo giao việc hoặc hỏi giá.
Hôm nay là ${["Chủ nhật","Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7"][today.getDay()]}, ${ymd(today)}.
FWD / công ty đã có trong sổ: ${known.length?known.join("; "):"(chưa có)"}. Nếu người gửi trùng với một tên trên (kể cả viết tắt, viết hoa khác), dùng ĐÚNG tên đã có.

"service": HQ = chỉ làm thủ tục hải quan (khai báo, C/O, kiểm tra chuyên ngành); VC = chỉ vận chuyển (xe cont, xe tải, kéo cont, giao hàng); HQ+VC = làm cả thủ tục và vận chuyển. Nếu chỉ hỏi giá thì đoán theo dịch vụ được hỏi.

Phân biệt: "fwd" là forwarder / đại lý / logistics giao việc hoặc hỏi giá cho mình; "company" là công ty chủ hàng (người nhập/xuất khẩu). Nếu chỉ có một bên, điền bên đó, bên kia để "".

Checklist mẫu đã có sẵn theo loại việc (app tự thêm, KHÔNG lặp lại trong tasks):
${tpl}

Trả lời DUY NHẤT một JSON object, không thêm chữ nào khác:
{"fwd":"","company":"","contact":"tên, SĐT/email nếu thấy","service":"HQ|VC|HQ+VC","vehicle":"Xe cont|Xe tải|\"\" (chỉ khi có vận chuyển: xe đầu kéo / cont là Xe cont; xe tải thùng, hàng lẻ, tính theo tấn là Xe tải)","mst":"mã số thuế chủ hàng nếu thấy","bl":"số B/L hoặc booking chính","cont":"số lượng và loại cont, VD 3x40HC, hoặc số cont; với xe tải ghi số xe / tải trọng","yard":"bãi / depot hạ cont nếu có","cbm":"số khối (m³) nếu có, chỉ ghi số","tkNo":"số tờ khai hải quan nếu có","source":"Email|Zalo|Khác","title":"tiêu đề ngắn ≤ 70 ký tự, nêu việc + hàng/tuyến","type":"${TYPES.join("|")}","mode":"${MODES.filter(Boolean).join("|")}| (rỗng nếu không rõ)","pol":"","pod":"","cargo":"mô tả hàng, số kiện, trọng lượng, số cont nếu có","incoterm":"","refs":"số booking, B/L, invoice, tờ khai nếu có","deadline":"YYYY-MM-DD hoặc \\"\\" (quy đổi 'mai', 'thứ 6', 'trước 15h' theo ngày hôm nay)","priority":"Gấp|Thường|Thấp","summary":"1-3 câu tóm tắt khách cần gì","tasks":["CHỈ những việc riêng của lô này mà checklist mẫu của loại việc chưa có, bắt đầu bằng động từ, 0-5 việc"],"quote":[{"name":"hạng mục phí","qty":1,"unit":"lô|cont|tờ khai|kg|cbm|bộ","price":0,"currency":"VND|USD"}],"questions":["thông tin còn thiếu cần hỏi lại khách"]}

Quy tắc: không bịa số liệu; giá nào tin nhắn không ghi thì để price 0. Nếu là yêu cầu báo giá, liệt kê các hạng mục phí thường gặp cho đúng loại dịch vụ đó (VD khai HQ: phí khai báo hải quan, phí nâng hạ, phí vận chuyển nội địa, phí kiểm hoá nếu có…), đặt tên hạng mục ngắn gọn và nhất quán. Viết tiếng Việt có dấu.${text?`\n\nNội dung chữ người dùng dán thêm:\n"""\n${text.slice(0,12000)}\n"""`:""}`;
}
function normalize(r){
  r=(r&&typeof r==="object"&&!Array.isArray(r))?r:{};
  const s=v=>typeof v==="string"?v.trim():(v==null?"":String(v));
  const pick=(v,arr,d)=>arr.includes(s(v))?s(v):d;
  const dl=/^\d{4}-\d{2}-\d{2}$/.test(s(r.deadline))?s(r.deadline):"";
  const list=v=>Array.isArray(v)?v:(v?[v]:[]);
  const type=pick(r.type,TYPES,"Khác");
  const tasks=[];
  const quote=list(r.quote).filter(q=>q&&typeof q==="object").map(q=>({name:s(q.name),qty:num(q.qty)||1,unit:s(q.unit),price:num(q.price),currency:CURS.includes(s(q.currency))?s(q.currency):"VND"})).filter(q=>q.name).slice(0,25);
  const fwd=s(r.fwd),company=s(r.company),key=fwd||company||NOGROUP;
  quote.forEach(q=>{if(!q.price){const h=lastPrice(q.name,key,null);if(h){q.price=h.price;q.currency=h.currency;if(!q.unit)q.unit=h.unit}}});
  return{fwd,company,contact:s(r.contact),source:pick(r.source,SOURCES,"Khác"),title:s(r.title).slice(0,120),
    type,mode:pick(r.mode,MODES,""),pol:s(r.pol),pod:s(r.pod),cargo:s(r.cargo),incoterm:s(r.incoterm),refs:s(r.refs),
    deadline:dl,priority:pick(r.priority,PRIOS,"Thường"),summary:s(r.summary),tasks,quote,
    status:type==="Báo giá"?"Báo giá":STAGES[0],
    service:SERVICES.includes(s(r.service).toUpperCase().replace(/\s/g,""))?s(r.service).toUpperCase().replace(/\s/g,""):(type==="Vận chuyển"?"VC":"HQ"),
    mst:s(r.mst).replace(/[^\d-]/g,"").slice(0,14),vehicle:VEHICLES.includes(s(r.vehicle))?s(r.vehicle):"",yard:s(r.yard),cbm:s(r.cbm).replace(/[^\d.,]/g,""),bl:s(r.bl),cont:s(r.cont),tkNo:s(r.tkNo).replace(/[^\d]/g,"").slice(0,12),
    questions:list(r.questions).map(s).filter(Boolean).join("\n")};
}
const ERR={not_granted:"Bạn chưa cho phép trang dùng Claude. Dùng “Tạo job trống” để nhập tay.",sampling_disabled:"Tài khoản này không dùng được Claude ở đây.",
  rate_limited:"Claude đang bận hoặc bạn đã chạm giới hạn sử dụng. Thử lại sau ít phút.",images_unavailable:"Chế độ xem này không gửi được ảnh cho Claude. Dán nội dung chữ thay cho ảnh.",
  image_rejected:"Ảnh không đọc được hoặc quá lớn. Chụp lại ảnh nhỏ hơn.",invalid_json:"Claude trả kết quả không đúng định dạng. Bấm thử lại.",
  refused:"Claude không xử lý được nội dung này.",session_expired:"Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.",prompt_too_large:"Nội dung quá dài, hãy cắt bớt."};
$("#btnStop").addEventListener("click",()=>ctl?.abort());
$("#btnAnalyze").addEventListener("click",async()=>{
  const text=$("#rawtext").value.trim();
  if(!pending.length&&!text){note("Dán ảnh hoặc nội dung tin nhắn trước.",true);return}
  if(!sample){note("Không gọi được Claude ở chế độ xem này. Dùng “Tạo job trống” để nhập tay.",true);return}
  ctl=new AbortController();const btn=$("#btnAnalyze");btn.disabled=true;$("#btnStop").hidden=false;
  note('<span class="spin"></span>Claude đang đọc '+(pending.length?pending.length+" ảnh":"nội dung")+"… (thường 10–40 giây)");
  const known=[...new Set(S.jobs.flatMap(j=>[j.fwd,j.company]).filter(Boolean))].slice(0,120);
  const opts={signal:ctl.signal,cache:false};if(pending.length)opts.images=pending.map(p=>p.file);
  try{
    const r=await sample.json(prompt(text,known),opts);
    note('<span class="spin"></span>Đang lưu job…');
    const data=normalize(r);data.raw=text;data.images=await uploadPending();
    closeModal();await createJob(data);
    toast(`Đã tạo ${cur()?.code}: ${data.fwd||data.company||"chưa rõ FWD"}. Kiểm tra lại thông tin bên phải.`);
  }catch(e){if(e?.code==="cancelled")note("Đã dừng.");else note((window.SOJOB_BLOB_BASE!=null&&e?.message)?esc(e.message):ERR[e?.code]||"Có lỗi khi gọi Claude ("+esc(e?.code||"không rõ")+"). Thử lại.",true)}
  finally{btn.disabled=false;$("#btnStop").hidden=true;ctl=null}
});

/* ---------- Claude trợ lý: đối chiếu chứng từ, soạn báo giá, soạn tin nhắc ---------- */
function aiErr(e){
  if(e?.code==="cancelled")return "Đã dừng.";
  if(e?.code==="sampling_disabled")return e?.message&&!/API key Claude/.test(e.message)?e.message:"Chưa dùng được AI: chủ sổ cần cài key Gemini miễn phí vào máy chủ (hoặc nhập key Claude trong “Cài đặt”).";
  return (window.SOJOB_BLOB_BASE!=null&&e?.message)?e.message:ERR[e?.code]||"Có lỗi khi gọi Claude ("+(e?.code||"không rõ")+"). Thử lại.";
}
function aiModal(title){
  const d=document.createElement("div");d.className="modal ask aibox";
  d.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><h2>${svi("spark")}${esc(title)}</h2><div class="ai-body"></div><div class="ai-acts"></div></div>`;
  const ctl=new AbortController(),body=d.querySelector(".ai-body"),acts=d.querySelector(".ai-acts");
  const esck=e=>{if(e.key==="Escape"){e.stopPropagation();close()}};
  const close=()=>{ctl.abort();d.remove();document.removeEventListener("keydown",esck,true)};
  document.addEventListener("keydown",esck,true);d.addEventListener("click",e=>{if(e.target===d)close()});
  const setActs=list=>{acts.innerHTML="";list.concat([{label:"Đóng",fn:close}]).forEach(a=>{const b=document.createElement("button");b.textContent=a.label;if(a.primary)b.className="primary";b.onclick=()=>a.fn(b);acts.appendChild(b)})};
  const busy=t=>{body.innerHTML=`<p class="note"><span class="spin"></span>${esc(t)}</p>`;setActs([{label:"Dừng",fn:()=>ctl.abort()}])};
  document.body.appendChild(d);
  return {body,busy,setActs,close,signal:ctl.signal,fail:e=>{body.innerHTML=`<p class="note err">${esc(aiErr(e))}</p>`;setActs([])}};
}
const toBlobOf=async id=>(await fetch(BLOB+id)).blob();
const jobFacts=j=>briefText(j)+(j.raw?"\nNội dung gốc (email / tin nhắn):\n"+String(j.raw).slice(0,2500):"");
const vnd=(v,c)=>fmt(v,c)+" "+(c||"VND");

/* 1. Đối chiếu bộ chứng từ */
async function aiDocs(j){
  if(!sample){toast("Chế độ xem này không gọi được Claude.");return}
  const imgs=j.images||[],pdfs=(j.files||[]).filter(f=>/\.pdf$/i.test(f.name)||/^data:application\/pdf/.test(f.id));
  if(!imgs.length&&!pdfs.length){toast("Chưa có ảnh / PDF chứng từ. Bấm “+ Ảnh / tệp” để thêm trước.");return}
  const m=aiModal("Claude đối chiếu chứng từ – "+j.code);
  m.busy(`Claude đang đọc ${imgs.length?imgs.length+" ảnh":""}${imgs.length&&pdfs.length?" và ":""}${pdfs.length?pdfs.length+" PDF":""}… (thường 20–60 giây)`);
  try{
    const images=await Promise.all(imgs.slice(0,12).map(toBlobOf)),documents=await Promise.all(pdfs.slice(0,5).map(f=>toBlobOf(f.id)));
    const p=`Bạn là nhân viên chứng từ giao nhận / khai hải quan ở Việt Nam, rất cẩn thận. Kèm theo là bộ chứng từ của một lô hàng (ảnh chụp và/hoặc PDF): có thể gồm Invoice, Packing list, B/L, Arrival notice, C/O, D/O, hợp đồng, tờ khai, ảnh tin nhắn…
Thông tin job đã có trong sổ:
${jobFacts(j)}

Việc cần làm:
1. Nhận diện từng chứng từ (loại, số, ngày).
2. Đối chiếu chéo: shipper / consignee / notify, tên hàng, số lượng và đơn vị, số kiện, trọng lượng (GW/NW), thể tích, đơn giá, trị giá, tiền tệ, incoterm, số B/L, số cont / seal, cảng đi / đến, tàu / chuyến, ngày tháng, số và ngày invoice ghi trên C/O, tiêu chí xuất xứ, mô tả hàng trên C/O so với invoice.
3. Nêu mọi chỗ lệch, kể cả nhỏ (sai chính tả tên công ty, số làm tròn khác nhau). Chỉ dựa vào những gì đọc được; chỗ nào mờ / không đọc được thì nói rõ, không đoán.
4. Liệt kê chứng từ thường cần cho loại job này mà chưa thấy trong bộ.
Viết tiếng Việt, ngắn gọn.
Trả về DUY NHẤT một JSON:
{"verdict":"Khớp|Có chỗ lệch|Chưa đủ để kết luận",
"docs":[{"type":"loại chứng từ","no":"số","date":"ngày"}],
"issues":[{"level":"Lệch|Cần xem lại","field":"trường","detail":"chứng từ A ghi …, chứng từ B ghi …"}],
"missing":["chứng từ còn thiếu"],
"notes":"lưu ý khác (nếu có)",
"fields":{"bl":"","cont":"số lượng và loại cont hoặc số cont","cargo":"tên hàng ngắn gọn","pol":"","pod":"","incoterm":"","mst":"MST người nhập khẩu VN nếu thấy"}}`;
    const own=window.SOJOB_BLOB_BASE==="";// bản github.io: gửi được PDF và tới 12 ảnh; bản khác: 5 ảnh
    const r=await sample.json(p,own?{signal:m.signal,cache:false,images,documents,maxImages:12}:{signal:m.signal,cache:false,images:images.slice(0,5)});
    const res={at:Date.now(),verdict:String(r.verdict||"Chưa đủ để kết luận"),docs:Array.isArray(r.docs)?r.docs.slice(0,20):[],issues:Array.isArray(r.issues)?r.issues.slice(0,40):[],missing:Array.isArray(r.missing)?r.missing.slice(0,20).map(String):[],notes:String(r.notes||""),fields:r.fields&&typeof r.fields==="object"?r.fields:{}};
    j.docCheck=res;logH(j,{kind:"note",note:`Claude đối chiếu chứng từ: ${res.verdict}${res.issues.length?" ("+res.issues.length+" điểm)":""}`});queueSave(j);
    showDocCheck(j,m);renderDetail(true);
  }catch(e){m.fail(e)}
}
function docCheckHtml(c){
  const cls=/^khớp/i.test(c.verdict)?"vd-ok":/lệch/i.test(c.verdict)?"vd-bad":"vd-warn";
  return `<div><span class="vd ${cls}">${esc(c.verdict)}</span> <span class="muted">Claude đối chiếu lúc ${new Date(c.at).toLocaleString("vi-VN",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}. Kết quả do máy đọc: kiểm tra lại trước khi khai.</span></div>
  ${c.docs.length?`<div><b>Chứng từ đã đọc</b><ul>${c.docs.map(x=>`<li>${esc(x.type||"?")}${x.no?" – số "+esc(x.no):""}${x.date?" – "+esc(x.date):""}</li>`).join("")}</ul></div>`:""}
  ${c.issues.length?`<div><b>Điểm cần xem</b><table><thead><tr><th>Mức</th><th>Trường</th><th>Chi tiết</th></tr></thead><tbody>${c.issues.map(x=>`<tr><td class="${/lệch/i.test(x.level)?"lv-bad":"lv-warn"}">${esc(x.level||"")}</td><td>${esc(x.field||"")}</td><td>${esc(x.detail||"")}</td></tr>`).join("")}</tbody></table></div>`:`<div>Không thấy chỗ lệch.</div>`}
  ${c.missing.length?`<div><b>Có thể còn thiếu</b><ul>${c.missing.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}
  ${c.notes?`<div><b>Lưu ý</b><br>${esc(c.notes)}</div>`:""}`;
}
const DOCF={bl:"Số B/L",cont:"Cont",cargo:"Tên hàng",pol:"Cảng đi",pod:"Cảng đến",incoterm:"Incoterm",mst:"MST"};
function showDocCheck(j,m){
  m=m||aiModal("Kết quả đối chiếu – "+j.code);const c=j.docCheck;if(!c){m.close();return}
  m.body.innerHTML=docCheckHtml(c);
  const fill=Object.entries(c.fields||{}).filter(([k,v])=>DOCF[k]&&v&&String(v).trim()&&!String(j[k]||"").trim());
  const text=()=>[`Đối chiếu chứng từ ${codeOut(j)||custShort(j)||"lô hàng"}: ${c.verdict}`,...c.issues.map((x,i)=>`${i+1}. [${x.level}] ${x.field}: ${x.detail}`),...(c.missing.length?["Còn thiếu: "+c.missing.join(", ")]:[]),...(c.notes?["Lưu ý: "+c.notes]:[])].join("\n");
  m.setActs([...(fill.length?[{label:`Điền ${fill.length} ô còn trống vào job`,primary:true,fn:b=>{fill.forEach(([k,v])=>j[k]=String(v).trim());queueSave(j);renderAll(true);b.disabled=true;b.textContent="Đã điền: "+fill.map(([k])=>DOCF[k]).join(", ")}}]:[]),
    {label:"Copy kết quả",fn:()=>copy(text())},{label:"Đối chiếu lại",fn:()=>{m.close();aiDocs(j)}}]);
}

/* 2. Soạn báo giá */
async function aiQuote(j){
  if(!sample){toast("Chế độ xem này không gọi được Claude.");return}
  const key=groupKey(j),seen=new Set(),hist=[];
  for(const x of [...priceLines(key),...priceLines()]){if(x.id===j.id)continue;const k=x.n+"|"+x.key;if(seen.has(k))continue;seen.add(k);hist.push(x);if(hist.length>=80)break}
  const m=aiModal("Claude soạn báo giá – "+j.code);m.busy("Claude đang lập báo giá từ yêu cầu và giá đã báo trước đây… (thường 15–40 giây)");
  const p=`Bạn giúp một nhân viên giao nhận / khai hải quan ở Việt Nam lập báo giá dịch vụ.
Job cần báo giá:
${jobFacts(j)}

Giá đã báo trước đây (mới nhất trước; "cùng FWD" là giá đã báo cho chính khách này):
${hist.length?hist.map(x=>`- ${x.name} | ${x.unit||"?"} | ${x.price} ${x.currency} | ${x.key===key?"cùng FWD":"FWD khác: "+x.key} | ${x.date} | ${x.code}${x.route?" | "+x.route:""}`).join("\n"):"(chưa có)"}
${(j.quote||[]).length?"\nBáo giá đang có trong job:\n"+j.quote.map(q=>`- ${q.name} | ${q.qty} ${q.unit} | ${q.price} ${q.currency}`).join("\n"):""}

Yêu cầu:
- Lập các hạng mục phù hợp với dịch vụ (HQ = thủ tục hải quan; VC = vận chuyển; HQ+VC = cả hai) và đúng yêu cầu khách. Dùng ĐÚNG tên hạng mục đã dùng trước đây nếu cùng ý nghĩa.
- Đơn giá: ưu tiên giá cũ "cùng FWD"; nếu chỉ có giá FWD khác thì dùng và ghi rõ trong "basis"; nếu không có giá cũ thì để 0 và basis = "cần hỏi giá". KHÔNG tự bịa giá.
- qty theo số cont / số tờ khai / số chuyến nếu biết, không rõ thì 1.
- Soạn "message": lời nhắn gửi khách để dán Zalo / email, ngắn gọn, lịch sự, liệt kê từng khoản và giá; dùng tiếng Anh nếu yêu cầu gốc viết bằng tiếng Anh, còn lại tiếng Việt. Không đưa khoản giá 0 vào message mà ghi "sẽ báo sau".
Trả về DUY NHẤT JSON:
{"items":[{"name":"","qty":1,"unit":"","price":0,"currency":"VND|USD","basis":"giá cũ cùng FWD (mã job) | giá FWD khác | cần hỏi giá"}],"note":"ghi chú báo giá: chưa gồm gì, hiệu lực…","message":"","questions":["thông tin cần hỏi lại khách để báo chính xác"]}`;
  try{
    const r=await sample.json(p,{signal:m.signal,cache:false});
    const items=(Array.isArray(r.items)?r.items:[]).slice(0,30).map(x=>({name:String(x.name||"").trim(),qty:num(x.qty)||1,unit:String(x.unit||"").trim(),price:num(x.price),currency:CURS.includes(String(x.currency).toUpperCase())?String(x.currency).toUpperCase():"VND",basis:String(x.basis||"")})).filter(x=>x.name);
    const qs=(Array.isArray(r.questions)?r.questions:[]).map(String).filter(Boolean);
    m.body.innerHTML=`<table><thead><tr><th>Hạng mục</th><th class="num">SL</th><th>ĐVT</th><th class="num">Đơn giá</th><th>Căn cứ</th></tr></thead><tbody>${items.map(x=>`<tr><td>${esc(x.name)}</td><td class="num">${esc(x.qty)}</td><td>${esc(x.unit)}</td><td class="num">${x.price?vnd(x.price,x.currency):"—"}</td><td class="muted">${esc(x.basis)}</td></tr>`).join("")}</tbody></table>
      ${r.note?`<div><b>Ghi chú</b><br>${esc(r.note)}</div>`:""}
      ${qs.length?`<div><b>Nên hỏi lại khách</b><ul>${qs.map(q=>`<li>${esc(q)}</li>`).join("")}</ul></div>`:""}
      <label class="fld"><span>Lời nhắn gửi khách (sửa được)</span><textarea id="aiMsg">${esc(r.message||"")}</textarea></label>`;
    const apply=(b,mode)=>{const q=items.map(({basis,...x})=>x);j.quote=mode==="add"?(j.quote||[]).concat(q):q;if(r.note&&!j.quoteNote)j.quoteNote=String(r.note);
      logH(j,{kind:"note",note:`Claude soạn báo giá (${q.length} dòng)`});queueSave(j);renderDetail(true);b.disabled=true;b.textContent="Đã đưa vào báo giá"};
    m.setActs([...(items.length?(j.quote||[]).length?[{label:"Thay báo giá hiện tại",primary:true,fn:b=>apply(b,"set")},{label:"Thêm vào cuối",fn:b=>apply(b,"add")}]:[{label:"Đưa vào báo giá",primary:true,fn:b=>apply(b,"set")}]:[]),
      {label:"Copy lời nhắn",fn:()=>copy(m.body.querySelector("#aiMsg").value)}]);
  }catch(e){m.fail(e)}
}

/* 3. Soạn tin nhắc thanh toán / trả rỗng – hoàn cược (gộp các lô của cùng FWD) */
const owing=j=>isOpen(j.status)&&!j.paidDate&&(j.status==="Nhập Ksmart"||(num(j.debitAmount)>0&&stIdx(j.status)>=stIdx("Bảng kê / debit")));
async function aiRemind(j){
  if(!sample){toast("Chế độ xem này không gọi được Claude.");return}
  const KINDS=["Nhắc thanh toán","Nhắc trả rỗng / hoàn cược cont"];
  const v=await ask({title:"Soạn tin nhắc – "+groupKey(j),text:"Claude gộp các lô đang chờ của cùng FWD / công ty này vào một tin.",ok:"Soạn tin",
    fields:[{id:"k",label:"Loại tin",type:"select",options:KINDS,value:depositPending(j)&&!owing(j)?KINDS[1]:KINDS[0],required:true},
      {id:"l",label:"Ngôn ngữ",type:"select",options:["Tiếng Việt","English"],value:"Tiếng Việt",required:true},
      {id:"t",label:"Giọng",type:"select",options:["Lịch sự, nhẹ nhàng","Thân mật","Dứt khoát (đã nhắc nhiều lần)"],value:"Lịch sự, nhẹ nhàng",required:true}]});
  if(!v)return;
  const pay=v.k===KINDS[0],key=groupKey(j),test=pay?owing:depositPending;
  const list=S.jobs.filter(x=>groupKey(x)===key&&(x.id===j.id||test(x)));
  const days=d=>d?Math.max(0,Math.round((Date.now()-new Date(d).getTime())/864e5)):"";
  const rows=list.map(x=>pay?`- ${codeOut(x)?codeOut(x)+" | ":""}${x.title} | ${[x.bl&&"B/L "+x.bl,x.cont&&"Cont "+x.cont,x.tkNo&&"TK "+x.tkNo].filter(Boolean).join(", ")} | debit ${num(x.debitAmount)?vnd(x.debitAmount,x.debitCurrency):"chưa ghi số tiền"} | gửi debit ${x.debitDate||"?"}${x.debitDate?" ("+days(x.debitDate)+" ngày trước)":""}`
    :`- ${codeOut(x)?codeOut(x)+" | ":""}${x.title} | ${[x.cont&&"Cont "+x.cont,x.bl&&"B/L "+x.bl,x.yard&&"bãi hạ "+x.yard].filter(Boolean).join(", ")} | trạng thái cược: ${x.deposit||"chưa hoàn"} | đang ở bước "${x.status}" ${stageDays(x)} ngày`).join("\n");
  const m=aiModal(v.k+" – "+key);m.busy(`Claude đang soạn tin cho ${list.length} lô…`);
  const p=`Soạn MỘT tin nhắn (dán Zalo hoặc email) của nhân viên giao nhận gửi ${key}${pay?" để nhắc thanh toán các khoản debit dưới đây":" để nhắc trả rỗng container và làm thủ tục hoàn cược cont cho các lô dưới đây"}.
Ngôn ngữ: ${v.l}. Giọng: ${v.t}.
Các lô:
${rows}
${pay?"Nêu từng lô với số tiền; nếu nhiều lô cùng loại tiền thì có dòng tổng cộng. ":"Nêu từng lô với số cont. "}Ngắn gọn, rõ ràng, có lời chào và cảm ơn, không bịa thêm số tài khoản, hạn hay khoản phí không có ở trên. Chỉ trả về nội dung tin nhắn, không giải thích gì thêm.`;
  try{
    const r=await sample(p,{signal:m.signal,cache:false});
    m.body.innerHTML=`<p class="muted">${list.length} lô của ${esc(key)}: ${list.map(x=>esc(x.code)).join(", ")}. Sửa lại nếu cần rồi copy.</p><textarea id="aiMsg">${esc(String(r.text||"").trim())}</textarea>`;
    logH(j,{kind:"note",note:`Claude soạn tin ${v.k.toLowerCase()} (${list.length} lô)`});queueSave(j);
    m.setActs([{label:"Copy tin nhắn",primary:true,fn:()=>copy(m.body.querySelector("#aiMsg").value)}]);
  }catch(e){m.fail(e)}
}

