/* ---------- Thông tin lô hàng: xem gọn (chỉ đọc) / sửa; ô còn thiếu cho bước đang làm; danh sách cont từng dòng ---------- */
var lotCore=j=>{const sv=svcOf(j);return !!(sv!=="VC"?String(j.tkNo||j.bl||"").trim():String(j.pol||j.pod||j.cont||"").trim())};
var lotViewOn=j=>!j.svcPending&&lotCore(j)&&!(S.lotEdit||{})[j.id];
/* số cont: 4 chữ + 7 số, số cuối là số kiểm tra (ISO 6346): gõ sai 1 ký tự là biết */
var CN_V=(()=>{const m={};let v=10;for(const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ"){if(v%11===0)v++;m[c]=v++}return m})();
var cnOk=n=>{n=String(n||"").toUpperCase();if(!/^[A-Z]{4}\d{7}$/.test(n))return null;let s=0;for(let i=0;i<10;i++)s+=(i<4?CN_V[n[i]]:+n[i])*2**i;return s%11%10===+n[10]};
var CN_RE=/\b[A-Za-z]{4}[\s-]?\d{6}[\s-]?\d\b/g,CN_ED={};
var cnParse=s=>{s=String(s||"");const nums=[...new Set((s.match(CN_RE)||[]).map(x=>x.replace(/[\s-]/g,"").toUpperCase()))];
  return {size:s.replace(CN_RE,"").replace(/\s*[,;·](\s*[,;·])+\s*/g,", ").replace(/^[\s,;·]+|[\s,;·]+$/g,"").replace(/\s+/g," "),nums}};
var cnGet=j=>{const c=CN_ED[j.id];if(c&&c.s===(j.cont||""))return c.P;const P=cnParse(j.cont);if(!P.nums.length)P.nums=[""];CN_ED[j.id]={P,s:j.cont||""};return P};
var cnSet=(j,P)=>{j.cont=[P.size.trim(),P.nums.filter(Boolean).join(", ")].filter(Boolean).join(" · ");CN_ED[j.id]={P,s:j.cont}};
var cnBadge=(ok,n)=>ok===true?svi("okc")+"Đúng":ok===false?svi("warn")+"Sai số, xem lại":n?"Chưa đủ 11 ký tự":"";
function contEd(j){const P=cnGet(j),imp=j.type!=="Khai HQ xuất",R=j.contRet||{};
  const rows=P.nums.map((n,i)=>{const ok=cnOk(n);return `<div class="cn-r"><input data-cn="${i}" value="${esc(n)}" placeholder="VD: TGHU1234567" autocomplete="off" spellcheck="false" aria-label="Số cont ${i+1}"><span class="cn-k ${ok===true?"ok":ok===false?"bad":""}" data-cnk="${i}">${cnBadge(ok,n)}</span>${imp?`<label class="cn-d"><span>Đã trả rỗng</span><input type="date" data-cr="${i}" value="${esc(R[n]||"")}"${n?"":" disabled"}></label>`:""}${P.nums.length>1||n?`<button type="button" class="ghost sm cn-x" data-cx="${i}" aria-label="Bỏ cont ${i+1}" title="Bỏ cont này">✕</button>`:""}</div>`}).join("");
  return `<div class="cn-box" id="f-cont-box"><div class="cn-h"><b>Container</b><label class="fld"><span>Loại / số lượng</span><input data-cs value="${esc(P.size)}" placeholder="VD: 2x40HC" autocomplete="off"></label></div>${rows}<button type="button" class="ghost sm cn-a" data-ca>+ Thêm số cont</button></div>`}
/* đủ ngày trả rỗng của mọi cont thì tự ghi “Đã trả rỗng ngày” (ngày muộn nhất) */
function cnEmpty(j){const ns=cnGet(j).nums.filter(Boolean),R=j.contRet||{},was=j.emptyAt||"";
  if(ns.length&&ns.every(n=>R[n])){j.emptyAt=ns.map(n=>R[n]).sort().pop();j.emptyAuto=1}else if(j.emptyAuto){j.emptyAt="";delete j.emptyAuto}
  return was!==(j.emptyAt||"")}
document.addEventListener("input",e=>{const t=e.target;if(!t.closest)return;
  if(t.dataset.f&&String(t.value||"").trim())t.closest(".need")?.classList.remove("need");
  if(!t.closest(".cn-box"))return;const j=cur();if(!j)return;const P=cnGet(j);
  if(t.hasAttribute("data-cs"))P.size=t.value;
  else if(t.dataset.cn!==undefined){const i=+t.dataset.cn,old=P.nums[i]||"",v=t.value.toUpperCase().replace(/[^A-Z0-9]/g,"");if(t.value!==v)t.value=v;
    P.nums[i]=v;const R=j.contRet;if(R&&old&&old!==v&&R[old]!==undefined){if(v)R[v]=R[old];delete R[old]}
    const ok=cnOk(v),k=t.parentElement.querySelector("[data-cnk]");if(k){k.className="cn-k "+(ok===true?"ok":ok===false?"bad":"");k.innerHTML=cnBadge(ok,v)}
    const d=t.parentElement.querySelector("[data-cr]");if(d)d.disabled=!v;if(v)t.closest(".need")?.classList.remove("need");
    cnSet(j,P);if(cnEmpty(j)){const ea=document.getElementById("f-emptyAt");if(ea)ea.value=j.emptyAt||""}}
  else if(t.dataset.cr!==undefined){const n=P.nums[+t.dataset.cr];if(!n)return;const R=j.contRet||(j.contRet={});if(t.value)R[n]=t.value;else delete R[n];
    if(cnEmpty(j)){queueSave(j);toast(j.emptyAt?`Đã trả rỗng đủ ${P.nums.filter(Boolean).length} cont: ghi ngày trả rỗng ${dmy(j.emptyAt)}.`:"Chưa trả rỗng đủ các cont: bỏ ngày trả rỗng chung.");renderDetail(true);return}}
  else return;
  cnSet(j,P);queueSave(j)},true);
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-ca],[data-cx],[data-lot],[data-lotneed],[data-copyv]");if(!b)return;
  if(b.dataset.copyv!==undefined){e.preventDefault();const v=b.dataset.copyv;const ok=()=>{toast("Đã chép: "+v);b.classList.add("ok");setTimeout(()=>b.classList.remove("ok"),1200)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(ok,()=>toast("Chưa chép được, giữ ngón tay lên chữ để chép."));return}
  const j=cur();if(!j)return;const L=S.lotEdit||(S.lotEdit={});
  if(b.dataset.lot){if(b.dataset.lot==="edit")L[j.id]=1;else delete L[j.id];renderDetail(true);document.querySelector("#detail .sec.lot")?.scrollIntoView({block:"start",behavior:"smooth"});return}
  if(b.dataset.lotneed){const f=b.dataset.lotneed;L[j.id]=1;renderDetail(true);
    const x=f==="cont"?document.querySelector("#f-cont-box [data-cn]"):document.getElementById("f-"+f);if(!x)return;
    let p=x.closest("details");while(p){p.open=true;p=p.parentElement.closest("details")}
    x.scrollIntoView({block:"center",behavior:"smooth"});setTimeout(()=>x.focus(),250);return}
  const P=cnGet(j);
  if(b.dataset.ca!==undefined){P.nums.push("");cnSet(j,P);renderDetail(true);const a=document.querySelectorAll("#f-cont-box [data-cn]");a[a.length-1]?.focus();return}
  if(b.dataset.cx!==undefined){const i=+b.dataset.cx,n=P.nums[i];P.nums.splice(i,1);if(!P.nums.length)P.nums.push("");if(n&&j.contRet)delete j.contRet[n];cnEmpty(j);cnSet(j,P);queueSave(j);renderDetail(true)}});
/* ô cần cho bước đang làm mà còn trống */
function needF(j){if(!isOpen(j.status)||j.svcPending)return [];const i=stIdx(j.status),sv=svcOf(j),hq=sv!=="VC",vc=sv!=="HQ",truck=isTruck(j),xk=j.type==="Khai HQ xuất",at=stIdx,N=[];
  const add=(f,l)=>{if(!String(j[f]||"").trim())N.push([f,l])};
  if(hq&&i>=at("Nhận & kiểm tra chứng từ")&&i<=at("Kiểm hóa")){add("mst","MST");add("bl",xk?"Số booking":"Số B/L")}
  if(hq&&i>=at("Đang khai báo")&&i<=at("Kiểm hóa")){add("tkNo","Số tờ khai");add("tkDate","Ngày tờ khai");add("hqCode","Mã HQ")}
  if(hq&&i>=at("Đã truyền tờ khai")&&i<=at("Kiểm hóa"))add("lane","Luồng");
  if(vc&&!truck&&i>=at("Nhận & kiểm tra chứng từ")&&i<=at("Đang vận chuyển")){if(!cnGet(j).nums.some(n=>cnOk(n)!==null))N.push(["cont","Số cont"]);add(xk?"cutoff":"lfd",xk?"Cut-off":"Hạn lưu bãi")}
  if(vc&&i>=at("Chờ điều xe")&&i<=at("Đang vận chuyển")){add("pol","Nơi lấy hàng");add("pod","Nơi giao hàng");add("carrier","Nhà xe");add("truck","Biển số xe");if(i<at("Đang vận chuyển"))add("pickAt","Giờ lấy hàng")}
  return N}
function needBar(j){const N=needF(j);if(!N.length)return "";
  return `<div class="need-bar">${svi("warn")}<span>Bước <b>${esc(SHORT[j.status]||j.status)}</b> còn thiếu:</span>${N.map(([f,l])=>`<button type="button" class="sm" data-lotneed="${f}">${esc(l)}</button>`).join("")}</div>`}
function lotMark(el,j){if(lotViewOn(j))return;needF(j).forEach(([f])=>{const x=f==="cont"?el.querySelector("#f-cont-box"):el.querySelector("#f-"+f)?.closest(".fld");x?.classList.add("need")})}
/* bản chỉ đọc: chữ to, ô trống không hiện, có nút chép cho số hay dùng */
function lotView(j){const sv=svcOf(j),hq=sv!=="VC",vc=sv!=="HQ",truck=isTruck(j),xk=j.type==="Khai HQ xuất",P=cnGet(j),R=j.contRet||{},rows=[];
  const r=(l,h,cp)=>{if(h)rows.push(`<dt>${l}</dt><dd><span class="lv-v">${h}</span>${cp?`<button type="button" class="cpb" data-copyv="${esc(cp)}" aria-label="Chép ${esc(l)}" title="Chép">${svi("copy")}</button>`:""}</dd>`)};
  r("Dịch vụ",esc([{HQ:"Hải quan",VC:"Vận chuyển","HQ+VC":"Hải quan + Vận chuyển"}[sv],hq?(xk?"Xuất khẩu":j.type==="Khai HQ nhập"?"Nhập khẩu":""):""].filter(Boolean).join(" · ")));
  if(hq){const m=String(j.mst||"").trim();
    r("MST",m?esc(m)+(j.custName&&j.custMst===m.replace(/[^\d-]/g,"")?`<small>${esc(j.custName)}</small>`:""):"",m);
    r("Tờ khai",j.tkNo?esc(j.tkNo)+`<small>${[j.tkDate?dmy(j.tkDate):"",j.hqCode,j.hqName].filter(Boolean).map(esc).join(" · ")}</small>`:"",j.tkNo);
    {const L=lnShow(j);r("Luồng",L?`<span class="lv-ln ln-${{Xanh:"g",Vàng:"y",Đỏ:"r"}[L]||"0"}">Luồng ${esc(String(L).toLowerCase())}</span>${tkX(j).length?`<small>${tkxSum(j).replace(/<[^>]+>/g,"")}</small>`:""}`:"")}
    r("Cán bộ HQ",esc(j.hqOfficer||""));r(xk?"Booking":"B/L",esc(j.bl||""),j.bl)}
  if(truck)r("Xe / tải trọng",esc(j.cont||""));
  else{const ns=P.nums.filter(Boolean);r("Cont",(P.size?`<span class="lv-sz">${esc(P.size)}</span>`:"")+ns.map(n=>{const ok=cnOk(n);return `<span class="cn-c${ok===false?" bad":""}"${ok===false?' title="Số cont sai số kiểm tra: bấm Sửa thông tin để xem lại"':""}>${ok===false?svi("warn"):""}${esc(n)}${R[n]?`<small>trả rỗng ${dmy(R[n])}</small>`:""}</span>`}).join(""),ns.join(", "))}
  r("Hàng hoá",esc(j.cargo||""));
  if(j.coNeed==="Có")r("C/O",esc([j.coForm&&"Form "+j.coForm,j.coNo,j.coStatus].filter(Boolean).join(" · ")||"Cần xin"));
  if(vc){r("Lấy hàng",esc(j.pol||""));r("Giao hàng",esc(j.pod||""));r("Xe",esc([j.carrier,j.truck].filter(Boolean).join(" · ")),j.truck);r("Lấy hàng lúc",j.pickAt?esc(j.pickAt.slice(11,16)+" · "+dmy(j.pickAt.slice(0,10))):"");
    if(!truck){r("Bãi hạ cont",esc(j.yard||""));r("Hoàn cược",esc(j.deposit||""))}}
  r("Hạn",dueAll(j).map(d=>`<span class="due-l ${d.cls}">${svi("alarm")}${esc(d.k==="ktcn"?d.text.replace(/:.*$/,""):d.text)}${d.fee?` · <b>ước ${esc(fmt(d.fee,"VND"))} đ phí lưu</b>`:""}</span>`).join(""));
  if(vc&&!truck&&!xk&&num(j.demRate))r("Phí lưu ước",esc(fmt(num(j.demRate),"VND"))+" đ / cont / ngày"+`<small>${contN(j)} cont · chỉ để ước khi quá hạn, không phải hoá đơn</small>`);
  if(j.emptyAt)r("Đã trả rỗng",esc(dmy(j.emptyAt)));
  return `<dl class="lv">${rows.join("")}</dl>${xeBtn(j)}`}
/* các khối ô gom lại theo bước: Mới nhận / Báo giá: hiện hết; chứng từ → kiểm hoá: Hải quan; xe: Vận chuyển + hạn cont; bảng kê / Ksmart: thu chi */
function stepFold(j){const i=stIdx(j.status),F=new Set();if(!isOpen(j.status)||i<=1||S.stpAll)return F;const dn=contDue(j),soon=dn&&dn.days<=3;
  if(i<=stIdx("Kiểm hóa")){F.add("vc");if(!soon)F.add("due")}
  else if(i<=stIdx("Đang vận chuyển")){if(!mvMissing(j))F.add("hq")}
  else{F.add("hq");F.add("vc");if(!soon)F.add("due")}
  return F}
/* mục Báo giá / Lịch sử trong phiếu: thu gọn khi chưa cần ở bước này, bấm tiêu đề để mở */
function secFold(el,j){const i=stIdx(j.status),K=S.secOpen||(S.secOpen={});
  el.querySelectorAll(":scope>.d>.sec>h3").forEach(h=>{const t=h.textContent.trim(),k=/^Báo giá/.test(t)?"bg":/^Lịch sử/.test(t)?"ls":"";if(!k)return;
    const st=K[j.id+k],fold=st===1?false:st===-1?true:(k==="ls"||(isOpen(j.status)&&i>=stIdx("Nhận & kiểm tra chứng từ")&&i<=stIdx("Đang vận chuyển")));
    const s=h.parentElement;s.classList.toggle("fold",fold);s.dataset.fk=k;secFoldLbl(h,fold)})}
function secFoldLbl(h,fold){h.querySelector(".fold-t")?.remove();h.insertAdjacentHTML("beforeend",fold?`<span class="fold-t">▸ bấm để mở</span>`:`<span class="fold-t up" role="button" tabindex="0" title="Thu gọn mục này">▾ Thu lại</span>`)}
/* bấm tiêu đề mục đang gọn để mở; bấm “Thu lại” để gọn lại (nhớ theo từng job trong lần mở app) */
document.addEventListener("click",e=>{const h=e.target.closest("#detail .sec[data-fk]>h3");if(!h||e.target.closest("button,a,input,select"))return;const s=h.parentElement,j=cur();if(!j)return;
  const K=S.secOpen||(S.secOpen={}),fold=s.classList.contains("fold");
  if(fold){K[j.id+s.dataset.fk]=1;s.classList.remove("fold");secFoldLbl(h,false);return}
  if(e.target.closest(".fold-t.up")){K[j.id+s.dataset.fk]=-1;s.classList.add("fold");secFoldLbl(h,true)}});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches("#detail .fold-t.up")){e.preventDefault();e.target.click()}});
document.addEventListener("toggle",e=>{const d=e.target;if(!d.matches||!d.matches("details.stp-more"))return;S.stpOpen=d.open?d.dataset.stp:null},true);
function setLotField(j,f,v){
  if(f==="type"&&["Khai HQ nhập","Khai HQ xuất"].includes(v))OPT_OPEN=OPT_OPEN===j.id&&j.type===v?"":j.id; // bấm NK / XK thì mở tuỳ chọn, bấm lại thì ẩn
  if(["lane","deposit","coForm","coStatus","coNeed","doer"].includes(f))v=j[f]===v?"":v; // bấm lại để bỏ chọn
  if(f==="coStatus"&&v==="Đã cấp"&&!j.coDate)j.coDate=TODAY();
  if(f==="service"){
    const was=j.svcPending;delete j.svcPending;j.service=v;
    if(v==="VC"){dropFee(j,FEE_HQ);CHECKS.forEach(c=>dropFee(j,c[3]));j.checks=[]}else addFee(j,FEE_HQ,"tờ khai",true);
    if(v==="HQ")dropFee(j,FEE_VC);else addFee(j,FEE_VC,isTruck(j)?"chuyến":"cont");
    if(v!=="HQ"&&!j.vehicle)j.vehicle="Xe cont";
    if(v==="VC"&&["Khác","Khai HQ nhập","Khai HQ xuất"].includes(j.type))j.type="Vận chuyển";
    if(v!=="VC"&&["Khác","Vận chuyển"].includes(j.type))j.type="Khai HQ nhập";
    if(was&&!(j.tasks||[]).length)j.tasks=tplTasks(j.type);
    logH(j,{kind:"note",note:"Chọn dịch vụ "+v});
  }else if(f==="chk"){const c=CHECKS.find(x=>x[0]===v);if(!c)return;const fee=c[3],has=(j.checks||[]).includes(v);
    j.checks=has?j.checks.filter(x=>x!==v):(j.checks||[]).concat(v);
    has?dropFee(j,fee):addFee(j,fee);
    logH(j,{kind:"note",note:(has?"Bỏ ":"Chọn ")+fee.slice(4)});
    if(!has)autoRule(j,"chk:"+v);
  }else j[f]=v;
  if(f==="vehicle"){const q=(j.quote||[]).find(q=>q.name===FEE_VC);if(q&&["cont","chuyến"].includes(q.unit))q.unit=v==="Xe tải"?"chuyến":"cont"}
  queueSave(j);renderAll(true);
}

/* ---------- Việc riêng: nhập / xuất file Excel theo dõi tờ khai ---------- */
const FEE_TUAN=50000;
const jobDate=j=>j.tkDate||ymd(new Date(j.createdAt||Date.now()));
let XLlib=null;
const loadXL=()=>XLlib||(XLlib=new Promise((res,rej)=>{if(window.ExcelJS)return res(window.ExcelJS);const sc=document.createElement("script");
  sc.src="https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js";sc.onload=()=>res(window.ExcelJS);sc.onerror=()=>{XLlib=null;rej(new Error("Không tải được bộ đọc Excel. Kiểm tra mạng."))};document.head.appendChild(sc)}));
const noAcc=x=>String(x||"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase().replace(/\s+/g," ").trim();
/* cột file Excel tờ khai của chủ sổ: [ô trong job, tên cột (bỏ dấu, chữ thường; nhận mọi tên trong danh sách), tiêu đề khi xuất, độ rộng].
   File 2026 ghi FWD (file cũ ghi CTY), có thêm CHI THÊM; CHUNG THÁNG chỉ có ở file cũ. */
const XCOLS=[["date",["ngay"],"NGÀY",12],["company",["cong ty"],"CÔNG TY",44],["mst",["ma so thue","mst"],"MÃ SỐ THUẾ",16],["tkNo",["so to khai"],"SỐ TỜ KHAI",16],["fwd",["fwd","cty"],"FWD",9],
  ["kind",["loai hang"],"LOẠI HÀNG",10],["qty",["so luong"],"SỐ LƯỢNG",9],["thu",["thu"],"THU",12],["chi",["chi"],"CHI",11],["hqOfficer",["hq"],"HQ",10],["state",["tinh trang"],"TÌNH TRẠNG",11],["doer",["thuc hien"],"THỰC HIỆN",13],["chiThem",["chi them"],"CHI THÊM",11],["monthly",["chung thang"],"CHUNG THÁNG",13],["note",["ghi chu"],"GHI CHÚ",24]];
const KIND2MODE={AIR:"Air",LCL:"Sea LCL",FCL:"Sea FCL",CPN:"Express"};
const LANE_RGB={Đỏ:"FFFF0000",Vàng:"FFFFFF00",Xanh:"FF00B050"};
function cellVal(c){let v=c&&c.value;if(v&&typeof v==="object"&&!(v instanceof Date)){if(v.result!==undefined)v=v.result;else if(v.richText)v=v.richText.map(r=>r.text).join("");else if(v.text!==undefined)v=v.text}return v}
function laneOf(c){const a=c&&c.fill&&c.fill.fgColor&&c.fill.fgColor.argb;if(!a||a.length<6)return "";const h=a.slice(-6),r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
  if(r>180&&g>180&&b<140)return "Vàng";if(r>180&&g<130)return "Đỏ";if(g>110&&r<130&&b<150)return "Xanh";return ""}
function xlDate(v){if(v instanceof Date)return `${v.getUTCFullYear()}-${String(v.getUTCMonth()+1).padStart(2,"0")}-${String(v.getUTCDate()).padStart(2,"0")}`;
  const m=/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/.exec(String(v||""));if(!m)return "";const y=m[3].length===2?"20"+m[3]:m[3];return `${y}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`}
const xlNum=v=>typeof v==="number"?v:num(String(v||"").replace(/[.,\s]/g,""));
function codeFor(d){const p=`R${d.slice(2,4)}${d.slice(5,7)}${d.slice(8,10)}`,re=new RegExp("^"+p+"-(\\d+)$");let n=0;S.all.forEach(j=>{const m=re.exec(String(j.code||""));if(m)n=Math.max(n,+m[1])});return `${p}-${pad(n+1)}`} // số lớn nhất + 1 (đếm số lô dễ trùng mã khi có lô đã xoá)
/* Nhập từ file Excel trên máy: chọn file rồi dùng chung hộp xem trước với nút Excel OneDrive (31-excel-onedrive.js) */
function xlImport(){
  if(!mineOn()){toast("Nhập Excel chỉ dùng trong Việc riêng.");return}
  const fi=document.createElement("input");fi.type="file";fi.accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  fi.onchange=()=>{const f=fi.files[0];if(f)xlOpen({file:f})};fi.click();
}

async function xlExport(){
  if(!mineOn()){toast("Xuất Excel chỉ dùng trong Việc riêng.");return}
  const ym=TODAY().slice(0,7);
  const v=await ask({title:"📤 Xuất Excel Việc riêng",text:"Xuất các job trong khoảng ngày (theo ngày tờ khai, không có thì theo ngày tạo).",ok:"Xuất file",
    fields:[{id:"from",label:"Từ ngày",type:"date",value:ym+"-01",required:true},{id:"to",label:"Đến ngày",type:"date",value:TODAY(),required:true}]});
  if(!v)return;
  const list=S.jobs.filter(j=>{const d=jobDate(j);return d>=v.from&&d<=v.to}).sort((a,b)=>jobDate(a).localeCompare(jobDate(b))||String(a.code||"").localeCompare(String(b.code||"")));
  if(!list.length){toast("Không có job nào trong khoảng ngày này.");return}
  try{
    const X=await loadXL(),wb=new X.Workbook(),ws=wb.addWorksheet("Việc riêng",{views:[{state:"frozen",ySplit:1}]});
    const XC=XCOLS.filter(c=>c[0]!=="monthly"||list.some(j=>j.monthly)),XL_=k=>String.fromCharCode(65+XC.findIndex(c=>c[0]===k)); // CHUNG THÁNG chỉ còn ở file cũ
    ws.columns=XC.map(([k,,h,w])=>({header:h,key:k,width:w}));
    const hd=ws.getRow(1);hd.font={bold:true,color:{argb:"FFFFFFFF"}};hd.alignment={horizontal:"center",vertical:"middle"};hd.height=22;
    hd.eachCell(c=>{c.fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF1F6E43"}};c.border={bottom:{style:"thin"}}});
    list.forEach(j=>{const d=jobDate(j);const tq=!isOpen(j.status)||stIdx(j.status)>stIdx("Kiểm hóa");
      const r=ws.addRow({date:new Date(d+"T00:00:00Z"),company:j.company||j.title,mst:j.mst||"",tkNo:tkAllNos(j).join(", ")+(tkX(j).length?` (${tkX(j).length+1} TK)`:""),fwd:j.fwd||"",kind:j.kind||Object.keys(KIND2MODE).find(k=>KIND2MODE[k]===j.mode)||"",
        qty:j.qty?(isNaN(+j.qty)?j.qty:+j.qty):"",thu:num(j.debitAmount)||0,chi:Math.max(0,num(j.cost)-num(j.costX))||0,chiThem:num(j.costX)||"",hqOfficer:j.hqOfficer||"",state:j.status===FAIL||j.failReason==="Huỷ tờ khai"?"HỦY":tq?"TQ":"Chưa TQ",doer:j.doer||"",monthly:j.monthly||"",note:j.summary||""});
      r.getCell("date").numFmt="dd/mm/yyyy";r.getCell("thu").numFmt="#,##0";r.getCell("chi").numFmt="#,##0";r.getCell("chiThem").numFmt="#,##0";
      r.getCell("tkNo").alignment={horizontal:"center"};r.getCell("state").alignment={horizontal:"center"};r.getCell("doer").alignment={horizontal:"center"};
      if(LANE_RGB[lnShow(j)])r.getCell("tkNo").fill={type:"pattern",pattern:"solid",fgColor:{argb:LANE_RGB[lnShow(j)]}}});
    const last=ws.rowCount;ws.autoFilter={from:"A1",to:{row:last,column:XC.length}};
    const [cT,cC,cX]=["thu","chi","chiThem"].map(XL_);
    const t=ws.addRow({company:`TỔNG (${list.length} tờ khai) · LÃI = THU − CHI − CHI THÊM`,thu:{formula:`SUM(${cT}2:${cT}${last})`},chi:{formula:`SUM(${cC}2:${cC}${last})`},chiThem:{formula:`SUM(${cX}2:${cX}${last})`},hqOfficer:{formula:`${cT}${last+1}-${cC}${last+1}-${cX}${last+1}`}});
    t.font={bold:true};["thu","chi","chiThem","hqOfficer"].forEach(k=>t.getCell(k).numFmt="#,##0");
    const buf=await wb.xlsx.writeBuffer(),blob=new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`Viec-rieng_${v.from}_${v.to}.xlsx`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    toast(`Đã xuất ${list.length} job ra Excel.`);
  }catch(e){toast("Chưa xuất được: "+(e.message||e))}
}

/* ---------- trao đổi trong job (bản dùng chung) ---------- */
const CHAT_LS="sojob.chatSeen";
let chatSeen=(()=>{try{return JSON.parse(localStorage.getItem(CHAT_LS)||"null")}catch(e){return null}})();
const chatSeenSave=()=>{try{localStorage.setItem(CHAT_LS,JSON.stringify(chatSeen))}catch(e){}};
S.chat={};S.chatDraft={};let chatSub={id:null,off:null};
const chatNew=j=>!!(chatSeen&&j.chatAt&&j.chatBy&&j.chatBy!==me()&&j.chatAt>(chatSeen[j.id]||0));
function chatMsgs(id){
  const ms=S.chat[id];if(!ms)return `<div class="none"><span class="spin"></span> Đang tải…</div>`;
  if(!ms.length)return `<div class="none">Chưa có trao đổi nào. Gõ tin bên dưới, mọi người thấy job này đều đọc được.</div>`;
  const sm=seenMap(id,ms);
  return ms.map((m,i)=>`<div class="m${m.by===me()?" me":""}${mnMine(m)?" tagme":""}" data-mid="${esc(m.id||"")}">${msgReply(m)}${msgHead(m,hm(m.at),msgRun(ms,i))}${msgImgs(m)}${mnText(m)}${msgActs(m,"job")}</div>`+seenRow(sm,m,i===ms.length-1)).join("");
}
function dlRow(j){const k=dayDiff(j.deadline),open=isOpen(j.status);
  const tag=!j.deadline?`<span class="dltag none">Chưa đặt hạn</span>`:!open?"":k<0?`<span class="dltag late">${svi("warn")}Quá hạn ${-k} ngày</span>`:k===0?`<span class="dltag today">Hôm nay</span>`:`<span class="dltag ${k<=2?"soon":""}">Còn ${k} ngày</span>`;
  return `<div class="sec dlrow"><label for="f-deadline">${svi("alarm")}Thời hạn xử lý</label><input id="f-deadline" data-f="deadline" type="date" value="${esc(j.deadline||"")}">${tag}${canEdit()?qdHtml("#f-deadline"):""}</div>`}
function chatSec(j){
  chatWatch(j);
  return `<div class="sec"><h3><span>Trao đổi <span class="mono">${(S.chat[j.id]||[]).length||""}</span></span>${mailOn()&&!(boss()&&isMine(j))?`<button class="ghost sm" data-act="mailJob" title="Email của job này (tìm theo mã job) và soạn thư mới có mã job trong tiêu đề">${svi("mail")}Email</button>`:""}${(S.chat[j.id]||[]).length>=3?`<button class="ghost sm ai" data-act="aiChatSum" title="AI tóm tắt khung trao đổi: lô đang vướng gì, ai đang làm, việc tiếp theo">${svi("spark")}Tóm tắt</button>`:""}</h3>
    <div class="chat" id="chatList">${chatMsgs(j.id)}</div>
    <div class="chatin"><textarea id="chatTxt" rows="1" placeholder="Nhắn cho nhóm…" title="Enter để gửi, Shift+Enter để xuống dòng">${esc(S.chatDraft[j.id]||"")}</textarea><button class="primary" data-act="chatSend">${ic("send")}Gửi</button></div></div>`;
}
function chatPaint(id){
  const el=$("#chatList");if(!el||cur()?.id!==id)return;
  const atB=!el.childElementCount||el.scrollHeight-el.scrollTop-el.clientHeight<80;
  msgKeep(el,()=>{el.innerHTML=chatMsgs(id)});if(atB)el.scrollTop=el.scrollHeight;if(S.reply&&S.reply.ctx==="job"&&!document.querySelector(".rbar"))replyBar();
  const h=el.closest(".sec")?.querySelector("h3 .mono");if(h)h.textContent=(S.chat[id]||[]).length||"";
}
function chatMarkSeen(j){if(j){const ms=S.chat[j.id];if(ms&&ms.length)seenPush(j.id,ms[ms.length-1].at||0)}if(!j||!chatSeen)return;if(seenN[j.id]!==(j.chatN||0)){seenN[j.id]=j.chatN||0;seenNSave()}const t=Math.max(j.chatAt||0,Date.now());if((chatSeen[j.id]||0)<t){chatSeen[j.id]=t;chatSeenSave()}}
function chatWatch(j){
  seenWatch(j.id);
  if(chatSub.id===j.id){setTimeout(()=>{chatPaint(j.id);chatMarkSeen(j)},0);return}
  if(chatSub.off)try{chatSub.off()}catch(e){}
  chatSub={id:j.id,off:null};
  if(!db)return;
  try{
    chatSub.off=db.collection("jobs/"+j.id+"/chat").onSnapshot(snap=>{
      S.chat[j.id]=snap.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,b)=>(a.at||0)-(b.at||0));
      chatPaint(j.id);if(cur()?.id===j.id){chatMarkSeen(cur());renderMain()}
    },e=>{S.chat[j.id]=S.chat[j.id]||[];const el=$("#chatList");if(el)el.innerHTML=`<div class="none">Chưa đọc được trao đổi: ${esc(e?.message||e?.code||"")}</div>`});
  }catch(e){S.chat[j.id]=[]}
}
async function chatSend(j){
  const t=$("#chatTxt");const text=(t&&t.value||"").trim();if(!text)return;
  if(text.length>4000){toast("Tin quá dài (tối đa 4000 ký tự).");return}
  if(!(await secretOk(text,"Trao đổi của lô")))return;
  const msg=Object.assign({text,by:me(),byName:window.SOJOB_USER||me(),at:Date.now()},mnTags("chatTxt",text),replyTake("job"));mnClose();
  t.value="";S.chatDraft[j.id]="";
  (S.chat[j.id]=S.chat[j.id]||[]).push(Object.assign({id:"tmp"+msg.at},msg));chatPaint(j.id);
  try{await db.collection("jobs/"+j.id+"/chat").add(msg)}
  catch(e){toast("Chưa gửi được: "+(e?.message||e?.code));S.chat[j.id]=S.chat[j.id].filter(m=>m.id!=="tmp"+msg.at);chatPaint(j.id);t.value=text;return}
  j.chatAt=msg.at;j.chatBy=me();j.chatByName=msg.byName;j.chatLast=text.slice(0,80);j.chatN=(j.chatN||0)+1;queueSave(j,true);chatMarkSeen(j);pushPing(j);teamMirror(j,msg);
}
/* tin đã hiện ô báo: nhớ trên máy (không chỉ trong lần mở này) để mở lại app không báo lại tin cũ; chấm chưa đọc vẫn giữ tới khi mở job */
const chatToasted=new Map();let chatToastedLd=false;
const chatToastKey=()=>"sojob.toasted."+(me()||"x");
function chatToastLoad(){if(chatToastedLd||!me())return;chatToastedLd=true;try{const o=JSON.parse(localStorage.getItem(chatToastKey())||"{}");for(const k in o)chatToasted.set(k,o[k])}catch(e){}}
function chatToastSave(){try{const E=[...chatToasted.entries()].sort((a,b)=>(b[1]||0)-(a[1]||0)).slice(0,400);localStorage.setItem(chatToastKey(),JSON.stringify(Object.fromEntries(E)))}catch(e){}}
const chatMuted=j=>false; // thông báo luôn bật, không cho tắt
const chatPool=()=>mineOn()?[]:S.all.filter(j=>!(boss()&&isMine(j))); // Việc riêng không báo; đang ở Việc riêng thì để dành tin Sổ chung, về Sổ chung mới báo
function chatNotify(){
  if(!team()||!S.loaded)return;
  openFromUrl();
  if(!chatSeen){chatSeen={};S.all.forEach(j=>{if(j.chatAt)chatSeen[j.id]=j.chatAt});chatSeenSave();return}
  chatToastLoad();
  const fresh=chatPool().filter(j=>chatNew(j)&&j.id!==cur()?.id&&!chatMuted(j)&&chatToasted.get(j.id)!==j.chatAt);
  fresh.forEach(j=>chatToasted.set(j.id,j.chatAt));
  if(!fresh.length)return;chatToastSave();
  fresh.sort((a,b)=>(b.chatAt||0)-(a.chatAt||0));chatPop(fresh[0]);if(!document.hidden)nBeep();
  if(fresh.length>1)toast(`💬 Còn ${fresh.length-1} job khác có tin nhắn mới — xem ở chuông.`);
  if(document.hidden&&!PUSH_ON&&window.Notification&&Notification.permission==="granted")
    fresh.slice(0,3).forEach(j=>{try{const n=new Notification(`💬 ${j.chatByName||j.chatBy} · ${j.code}`,{body:(j.title?String(j.title).slice(0,60)+"\n":"")+(j.chatLast||""),tag:"job-"+j.id,icon:"icon-192.png"});n.onclick=()=>{window.focus();openJobAny(j.id);n.close()}}catch(e){}});
}
/* banner thông báo kiểu iPhone: rơi từ trên xuống, xếp chồng, vuốt lên (hoặc ✕) để tắt, chỉ giữ 1 cái, tự kéo lên sau 6 giây */
function popOut(c){if(!c||c._out)return;c._out=1;if(!iosOn()||iosCalm()){c.remove();return}c.classList.add("out");setTimeout(()=>c.remove(),340)}
function popBanner(c,{title,sub,msg,go}){
  c.innerHTML=`<button class="cpop-x" aria-label="Đóng">✕</button><div class="ib"><img class="ib-ic" src="icon-192.png?v=3" alt=""><div class="ib-c"><div class="ib-t"><b>${esc(title)}</b><time>bây giờ</time></div>${sub?`<div class="ib-s">${esc(sub)}</div>`:""}<div class="ib-m">${emoIc(esc(msg||""))}</div></div>${go?`<span class="ib-go">${esc(go)}</span>`:""}</div>`;
  let y0=null,dy=0;
  c.addEventListener("pointerdown",e=>{if(e.target.closest(".cpop-x"))return;y0=e.clientY;dy=0;c.style.transition="none"});
  c.addEventListener("pointermove",e=>{if(y0==null)return;dy=e.clientY-y0;if(Math.abs(dy)>4){c.style.transform=`translateY(${dy<0?dy:dy*.25}px)`;c.style.opacity=dy<0?String(Math.max(0,1+dy/120)):""}});
  const up=()=>{if(y0==null)return;y0=null;c.style.transition="";if(dy<-40){c._swiped=1;c.style.transform="";c.style.opacity="";popOut(c)}else{c.style.transform="";c.style.opacity=""}};
  c.addEventListener("pointerup",up);c.addEventListener("pointercancel",up);
  c.addEventListener("click",e=>{if(c._swiped||Math.abs(dy)>6){e.stopImmediatePropagation();e.preventDefault()}},true)}
function chatPop(j){
  let box=$("#chatPops");if(!box){box=document.createElement("div");box.id="chatPops";document.body.appendChild(box)}
  box.querySelector(`[data-pop="${j.id}"]`)?.remove();
  const c=document.createElement("div");c.className="cpop";c.dataset.pop=j.id;c.setAttribute("role","status");
  popBanner(c,{title:nmClean(j.chatByName||j.chatBy)||"Tin nhắn",sub:`${j.code}${j.title?" · "+String(j.title).slice(0,50):""}`,msg:j.chatLast||"",go:"Mở"});
  c.onclick=e=>{popOut(c);if(!e.target.closest(".cpop-x"))notiOpen({job:j.id,go:"chat"})};
  [...box.children].forEach(popOut);box.prepend(c);
  setTimeout(()=>popOut(c),6000);
}
async function openJobAny(id){
  const j=S.all.find(x=>x.id===id);if(!j){vvOpenAny(id);return}
  const inTeam=!(boss()&&isMine(j));
  if(inTeam&&SPACE==="mine")await setSpace("team");
  if(!inTeam&&SPACE!=="mine")await setSpace("mine");
  if(!["list","board","team"].includes(S.view))S.view="board";
  if(S.view==="team"&&!inTeam)S.view="board";
  openJob(id);
}
let urlJobDone=false;
function openFromUrl(){
  if(urlJobDone)return;{const vw=new URLSearchParams(location.search).get("view");if(vw==="today"){urlJobDone=true;S.view0=true;S.view="today";try{history.replaceState(null,"",location.pathname)}catch(e){}setTimeout(renderMain,0);return}}if(new URLSearchParams(location.search).get("view")==="mail"){urlJobDone=true;S.view0=true;S.view="mail";S.mjFocus=new URLSearchParams(location.search).get("mj")||null;try{history.replaceState(null,"",location.pathname)}catch(e){}setTimeout(renderMain,0);return}if(new URLSearchParams(location.search).get("view")==="team"){urlJobDone=true;S.view0=true;S.view="team";try{history.replaceState(null,"",location.pathname)}catch(e){}setTimeout(renderMain,0);return}const id=new URLSearchParams(location.search).get("job");if(!id){urlJobDone=true;return}
  if(!S.all.some(x=>x.id===id)&&!S.vvAll.some(x=>x.id===id))return;urlJobDone=true;
  const go=new URLSearchParams(location.search).get("go");
  try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}
  setTimeout(()=>Promise.resolve(openJobAny(id)).then(()=>{if(go)notiGo(go)}),0)}
/* bấm thông báo: mở đúng chỗ trong phiếu lô. go=chat: khung Trao đổi (máy tính đặt sẵn con trỏ vào ô nhắn);
   go=step: nhấp nháy nút Chuyển bước (thông quan, luồng, đứng yên) */
function notiGo(go,tries){tries=tries||0;const d=document.querySelector("#detail");if(!d)return;
  const again=()=>{if(tries<25)setTimeout(()=>notiGo(go,tries+1),160)};
  if(go==="chat"){const t=d.querySelector("#chatTxt");if(!t)return again();
    const sec=t.closest(".sec")||t;sec.scrollIntoView({block:window.matchMedia("(min-width:781px)").matches?"start":"end",behavior:"smooth"});
    const L=sec.querySelector&&sec.querySelector(".chat");if(L)L.scrollTop=L.scrollHeight;
    if(window.matchMedia("(min-width:781px)").matches)setTimeout(()=>t.focus({preventScroll:true}),450);return}
  if(go==="step"){const b=d.querySelector('.det-bar [data-dbar="stpop"]')||d.querySelector('[data-act="stpop"]');if(!b)return again();
    d.scrollTo({top:0,behavior:"smooth"});b.classList.remove("noti-hl");void b.offsetWidth;b.classList.add("noti-hl");setTimeout(()=>b.classList.remove("noti-hl"),4600)}}
function notiOpen(D){D=D||{};
  if(D.job){Promise.resolve(openJobAny(D.job)).then(()=>{if(D.go)notiGo(D.go)});return}
  if(D.view&&["today","mail","team"].includes(D.view)){S.view0=true;S.view=D.view;if(D.view==="mail")S.mjFocus=D.mj||null;setTimeout(renderMain,0)}}
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener("message",e=>{const d=e.data||{};
  if(d.openJob||d.view){notiOpen({job:d.openJob,go:d.go,view:d.view,mj:d.mj});return}
  const fm=d.firebaseMessaging||(d.messageType==="notification-clicked"?{type:"notification-clicked",payload:d}:null);
  if(fm&&fm.type==="notification-clicked")notiOpen((fm.payload&&fm.payload.data)||{})});

