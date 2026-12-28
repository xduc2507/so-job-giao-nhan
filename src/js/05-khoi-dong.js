const TYPES=["Báo giá","Khai HQ nhập","Khai HQ xuất","Vận chuyển","Chứng từ / C/O","Kiểm tra chuyên ngành","Khác"];
const MODES=["","Sea FCL","Sea LCL","Air","Road","Express"];
/* Quy trình lô hàng: 1 bảng, mỗi loại dịch vụ đi một đường (bỏ qua cột không liên quan) */
const STAGES=["Mới nhận","Báo giá","Nhận & kiểm tra chứng từ","Đang khai báo","Đã truyền tờ khai","Trình tờ khai cho Hải quan","Kiểm hóa","Chờ điều xe","Đang vận chuyển","Bảng kê / debit","Nhập Ksmart","Hoàn thành"];
const HQWAIT=["Đã truyền tờ khai","Trình tờ khai cho Hải quan","Kiểm hóa"]; // các bước chờ hải quan xử lý (máy chủ theo dõi tờ khai ở các bước này)
const DONE="Hoàn thành",FAIL="Thất bại";
const SERVICES=["HQ","VC","HQ+VC"];
const SERVICE_NAME={"HQ":"Thủ tục hải quan","VC":"Vận chuyển","HQ+VC":"Hải quan + vận chuyển"};
const ROUTES={"HQ":[0,1,2,3,4,5,6,9,10,11],"VC":[0,1,7,8,9,10,11],"HQ+VC":[0,1,2,3,4,5,6,7,8,9,10,11]};
const LANES=["","Xanh","Vàng","Đỏ"];
const DEPOSIT=["","Chưa hoàn","Đã hoàn","Không có cược"];
const FAIL_REASONS=["Khách không chốt giá","Khách huỷ lô","Hàng không về / đổi lịch","Khách dùng đơn vị khác","Khác"];
const DEFAULT_STALL={"Mới nhận":1,"Báo giá":2,"Nhận & kiểm tra chứng từ":1,"Đang khai báo":1,"Đã truyền tờ khai":1,"Trình tờ khai cho Hải quan":1,"Kiểm hóa":1,"Chờ điều xe":1,"Đang vận chuyển":2,"Bảng kê / debit":2,"Nhập Ksmart":1};
/* trường bắt buộc khi đi vào bước */
const REQ={"Đã truyền tờ khai":[["tkNo","Số tờ khai"],["tkDate","Ngày tờ khai","date"],["hqCode","Mã Hải quan (VD: 02CI)"]],"Đang vận chuyển":[["truck","Biển số xe"]],"Nhập Ksmart":[["debitAmount","Số tiền debit"]],"Hoàn thành":[["paidDate","Ngày khách trả","date"]]};
const LEGACY={"Đang làm":"Làm hàng","Chờ phản hồi":"Báo giá","Đã báo giá":"Báo giá","Hoàn tất":"Đã thu"};
const PRIOS=["Gấp","Thường","Thấp"];
const SOURCES=["Email","Zalo","Điện thoại","Khác"];
const CURS=["VND","USD"];
const NOGROUP="Chưa rõ FWD / cty";
const BLOB=window.SOJOB_BLOB_BASE??"/_blob/";
const DEFAULT_TPL={
  "Báo giá":["Xác nhận thông tin lô: hàng, số lượng, tuyến, incoterm","Tra mã HS, thuế suất, chính sách mặt hàng","Hỏi giá vận chuyển / nâng hạ / local charge","Lập báo giá và gửi khách","Theo dõi phản hồi báo giá"],
  "Khai HQ nhập":["Nhận bộ chứng từ: invoice, packing list, B/L, C/O","Kiểm tra chứng từ, đối chiếu C/O","Tra mã HS, kiểm tra KTCN / giấy phép","Lấy lệnh giao hàng (D/O)","Truyền tờ khai ECUS","Nộp thuế, theo dõi phân luồng","Thông quan, lấy mã vạch, thanh lý","Giao hàng về kho","Lập debit gửi khách"],
  "Khai HQ xuất":["Nhận invoice, packing list, booking","Truyền tờ khai xuất ECUS","Theo dõi phân luồng, thông quan","Hạ cont / thanh lý, vào sổ tàu","Xin C/O (nếu có)","Lập debit gửi khách"],
  "Vận chuyển":["Xác nhận địa chỉ đóng / giao hàng, thời gian","Đặt xe / cont","Theo dõi giao nhận, lấy biên bản giao hàng","Lập debit gửi khách"],
  "Chứng từ / C/O":["Nhận chứng từ từ khách","Kiểm tra, khai C/O trên hệ thống","Nộp hồ sơ, nhận C/O","Gửi bản scan / bản gốc cho khách"],
  "Kiểm tra chuyên ngành":["Xác định thủ tục KTCN theo mã HS","Chuẩn bị hồ sơ đăng ký","Nộp đăng ký, lấy mẫu","Nhận kết quả, bổ sung vào tờ khai"],
  "Khác":[]
};
const stIdx=s=>Math.max(0,STAGES.indexOf(s));
const isOpen=s=>s!==DONE&&s!==FAIL;
const ymOf=t=>{const d=new Date(t||0);return d.getFullYear()*100+d.getMonth()+1};
const isArch=j=>!isOpen(j.status)&&ymOf(j.stageAt||j.updatedAt||j.createdAt)<ymOf(Date.now());
const svcOf=j=>SERVICES.includes(j.service)?j.service:j.svcPending?"HQ+VC":(j.type==="Vận chuyển"?"VC":"HQ");
const svcTag=j=>j.svcPending?"?":svcOf(j);
const VEHICLES=["Xe cont","Xe tải"];
const isTruck=j=>j.vehicle==="Xe tải";
const route=j=>ROUTES[svcOf(j)].filter(i=>!(i===7&&isTruck(j))).map(i=>STAGES[i]);
const hasVC=j=>svcOf(j)!=="HQ";
const needDeposit=j=>hasVC(j)&&!isTruck(j);
function nextStage(j){const r=route(j),i=r.indexOf(j.status);if(i>=0)return r[i+1]||null;const si=stIdx(j.status);return r.find(s=>stIdx(s)>si)||null}
function prevStage(j){const r=route(j),i=r.indexOf(j.status);if(i>=0)return i>0?r[i-1]:null;const si=stIdx(j.status);return [...r].reverse().find(s=>stIdx(s)<si)||null}
const depositPending=j=>needDeposit(j)&&isOpen(j.status)&&stIdx(j.status)>=stIdx("Bảng kê / debit")&&!["Đã hoàn","Không có cược"].includes(j.deposit);

const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const TODAY=()=>ymd(new Date());
const dmy=s=>s?s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(2,4):"";
/* Hạn cont: lưu bãi, hạn lệnh D/O (hàng nhập, tới khi xe lấy hàng), trả rỗng (tới khi ghi ngày trả), cut-off (hàng xuất, tới khi giao hàng). Trả về hạn gần nhất còn hiệu lực. */
const DUE_KS=[["lfd","Lưu bãi"],["doExp","Hạn lệnh"],["det","Trả rỗng"],["cutoff","Cut-off"]];
function dueAll(j){if(!j||!isOpen(j.status))return [];const xk=j.type==="Khai HQ xuất",si=stIdx(j.status),T=Date.parse(TODAY()+"T00:00:00"),out=[];
  DUE_KS.forEach(([k,l])=>{const d=j[k];if(!/^\d{4}-\d{2}-\d{2}$/.test(d||""))return;
    if((k==="lfd"||k==="doExp")&&(xk||si>=stIdx("Đang vận chuyển")))return;
    if(k==="det"&&j.emptyAt)return;
    if(k==="cutoff"&&(!xk||si>=stIdx("Bảng kê / debit")))return;
    const days=Math.round((Date.parse(d+"T00:00:00")-T)/864e5);
    const short=`${l} ${days<0?`quá ${-days} ngày`:days===0?"hết hôm nay":`còn ${days} ngày`}`;out.push({k,l,d,days,cls:days<0?"bad":days<=2?"warn":"",short,text:`${short} (${dmy(d)})`,fee:k==="lfd"||k==="det"?demFee(j,days):0})});
  const kd=ktcnDue(j);if(kd){const days=Math.round((Date.parse(kd+"T00:00:00")-T)/864e5),short=`Nộp KTCN ${days<0?`quá ${-days} ngày`:days===0?"hết hôm nay":`còn ${days} ngày`}`;
    out.push({k:"ktcn",l:"Nộp KTCN",d:kd,days,cls:days<0?"bad":days<=7?"warn":"",short,text:`${short} (${dmy(kd)}): hàng mang về bảo quản, nộp kết quả kiểm tra chuyên ngành cho hải quan`,fee:0})}
  return out.sort((a,b)=>a.days-b.days)}
const dueNext=j=>dueAll(j)[0]||null;
/* Phí lưu cont tạm tính (12/12/2026): quá hạn lưu bãi / trả rỗng × số cont × giá một cont một ngày (ô "Phí lưu ước" trong lô). Chỉ là ước, không phải hoá đơn. */
function contN(j){try{const n=cnGet(j).nums.filter(Boolean).length;if(n)return n}catch(e){}const m=String(j.cont||"").match(/(\d+)\s*[x×]\s*(20|40|45)/gi);return m?m.reduce((a,x)=>a+(+x.match(/\d+/)[0]||0),0)||1:1}
const demFee=(j,days)=>days<0&&num(j.demRate)>0?contN(j)*(-days)*num(j.demRate):0;
const demHint=j=>{const o=S.jobs.filter(x=>x.id!==j.id&&num(x.demRate)>0&&((j.company&&x.company===j.company)||(j.fwd&&x.fwd===j.fwd))).sort((a,b)=>(b.stageAt||0)-(a.stageAt||0))[0];return o?"Lần trước "+fmt(num(o.demRate),"VND"):"VD: 600.000"};
const feeShort=v=>v>=1e6?(Math.round(v/1e5)/10).toLocaleString("vi-VN")+" triệu":Math.round(v/1e3).toLocaleString("vi-VN")+" nghìn";
const num=v=>{if(typeof v==="number")return isFinite(v)?v:0;let t=String(v??"").replace(/[^\d.\-]/g,"");if((t.match(/\./g)||[]).length>1||/^\-?\d{1,3}\.\d{3}$/.test(t))t=t.replace(/\./g,"");const n=Number(t);return isFinite(n)?n:0};
/* Tiền: VND làm tròn đồng chẵn, ngoại tệ 2 số lẻ; VAT làm tròn riêng rồi mới cộng (khớp hoá đơn) */
const roundMoney=(v,c)=>(c||"VND")==="VND"?Math.round(Number(v)||0):Math.round((Number(v)||0)*100)/100;
const vatOf=(sub,vat,c)=>roundMoney(roundMoney(sub,c)*(Number(vat)||0)/100,c);
const grandOf=(sub,vat,c)=>roundMoney(roundMoney(sub,c)+vatOf(sub,vat,c),c);
const fmt=(n,c)=>(Number(n)||0).toLocaleString("vi-VN",{maximumFractionDigits:c==="USD"?2:0});
const normName=s=>String(s||"").replace(/[đĐ]/g,"d").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();
const slug=s=>normName(s).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80)||"u"+[...String(s)].reduce((h,c)=>(h*31+c.codePointAt(0))>>>0,7).toString(36);
function dayDiff(s){if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const[y,m,d]=s.split("-").map(Number);const t=new Date(y,m-1,d);const n=new Date();n.setHours(0,0,0,0);return Math.round((t-n)/864e5)}
function dlPill(s,open=true){const k=dayDiff(s);if(k===null)return"";let cls="",txt;
  if(open&&k<0){cls="dl-over";txt=`Quá hạn ${-k} ngày`}else if(open&&k===0){cls="dl-today";txt="Hạn hôm nay"}else if(open&&k===1){txt="Hạn mai"}else txt="Hạn "+s.slice(8)+"/"+s.slice(5,7);
  return `<span class="pill ${cls}">${txt}</span>`}
const groupKey=j=>(j.fwd||"").trim()||(j.company||"").trim()||NOGROUP;
const stPill=s=>`<span class="pill st${stIdx(s)}">${esc(s)}</span>`;

const S={all:[],pMine:{},jobs:[],sel:null,group:"__all",svc:"",view:"board",q:"",fStatus:"open",loaded:false,tpl:JSON.parse(JSON.stringify(DEFAULT_TPL)),stall:{...DEFAULT_STALL},ktcnDays:30,partners:{},todos:[]};
const stageDays=j=>j.stageAt?Math.floor((Date.now()-j.stageAt)/864e5):null;
const isOverdue=j=>isOpen(j.status)&&(dayDiff(j.deadline)??0)<0;
const isStalled=j=>{if(!isOpen(j.status))return false;if(STRICT.includes(j.status))return isStrictLate(j);const n=num(S.stall[j.status]),d=stageDays(j);return n>0&&d!==null&&d>=n};
/* 3 bước hải quan: tính quá hạn theo giờ, không tính Chủ nhật; phải ghi lý do, chủ sổ duyệt mới hết cảnh báo */
const STRICT=["Nhận & kiểm tra chứng từ","Đang khai báo",...HQWAIT];
const LATE_REASONS={
  "Nhận & kiểm tra chứng từ":["Khách chưa gửi đủ chứng từ","Chứng từ sai / lệch, chờ sửa","Chờ C/O","Chờ khách chốt mã HS / giá"],
  "Đang khai báo":["Chờ khách duyệt tờ khai nháp","Chờ giấy phép / kiểm tra chuyên ngành","Lỗi hệ thống VNACCS / ECUS","Chờ nộp thuế"],
  "Đã truyền tờ khai":["Chờ hệ thống phân luồng","Chờ nộp thuế / bảo lãnh","Hải quan yêu cầu bổ sung","Lỗi hệ thống VNACCS / ECUS"],
  "Trình tờ khai cho Hải quan":["Luồng vàng, chờ duyệt hồ sơ","Hải quan yêu cầu bổ sung","Chờ nộp thuế / bảo lãnh","Chờ kết quả kiểm tra chuyên ngành"],
  "Kiểm hóa":["Luồng đỏ, chờ lịch kiểm hoá","Chờ kết quả kiểm tra chuyên ngành","Hải quan yêu cầu bổ sung","Chờ nộp thuế / bảo lãnh"]};
/* Ngày nghỉ (12/12/2026): Chủ nhật + ngày nghỉ lễ, Tết của hải quan (chủ sổ sửa ở Cài đặt → Mẫu việc). Đếm trễ bỏ qua các ngày này.
   Hạn lưu bãi / trả rỗng KHÔNG bỏ: hãng tàu tính phí theo ngày lịch, cả ngày lễ. */
const DEFAULT_HOLI=["2027-01-01","2027-02-04","2027-02-05","2027-02-06","2027-02-07","2027-02-08","2027-02-09","2027-02-10","2027-04-16","2027-04-30","2027-05-01","2027-05-03","2027-09-02","2027-09-03"];
let HOLI=new Set(DEFAULT_HOLI);
const holiSet=L=>{HOLI=new Set((L||[]).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)))};
const isHoli=t=>HOLI.has(ymd(new Date(t)));
const offDay=t=>new Date(t).getDay()===0||isHoli(t);
/* hiện / đọc danh sách ngày nghỉ: mỗi dòng một ngày (dd/mm/yyyy) hoặc một khoảng "04/02/2027 - 10/02/2027" */
const dmyF=s=>s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(0,4);
function holiText(){const L=[...HOLI].sort(),out=[];let a=null,b=null;
  const nx=s=>{const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+1);return ymd(d)};
  L.forEach(s=>{if(b&&nx(b)===s){b=s;return}if(a)out.push(a===b?dmyF(a):dmyF(a)+" - "+dmyF(b));a=b=s});if(a)out.push(a===b?dmyF(a):dmyF(a)+" - "+dmyF(b));return out.join("\n")}
function holiParse(t){const R=[],bad=[],one=x=>{const m=String(x).trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(!m)return null;const d=new Date(+m[3],+m[2]-1,+m[1],12);return d.getDate()===+m[1]?d:null};
  String(t||"").split(/\n|;/).map(x=>x.replace(/\(.*?\)|#.*$/g,"").trim()).filter(Boolean).forEach(line=>{const P=line.split(/\s+-\s+|\s*–\s*|\s+đến\s+/i),a=one(P[0]),b=P[1]?one(P[1]):a;
    if(!a||!b||b<a||(b-a)>40*864e5){bad.push(line);return}for(const d=new Date(a);d<=b;d.setDate(d.getDate()+1))R.push(ymd(d))});
  return {L:[...new Set(R)].sort(),bad}}
function workMs(a,b){let t=0,x=a;while(x<b){const d=new Date(x),e=Math.min(b,new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime());if(!offDay(x))t+=e-x;x=e}return t}
/* Cảnh báo bật lúc 00:00: nửa đêm đầu tiên sau khi đủ mốc (không tính Chủ nhật), lặp lại mỗi 00:00 cho tới khi chuyển bước */
const midnight=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime()};
const skipSun=t=>{let x=t,k=0;while(offDay(x)&&k++<60)x=midnight(x);return x};
function addWork(t,ms){let x=t;while(ms>0){const e=midnight(x);if(offDay(x)){x=e;continue}const k=Math.min(ms,e-x);x+=k;ms-=k}return x}
function warnStart(j){const n=num(S.stall[j.status]);if(!(n>0&&j.stageAt))return null;const x=addWork(j.stageAt,n*864e5),d=new Date(x);return skipSun(d.getHours()||d.getMinutes()||d.getSeconds()||d.getMilliseconds()?midnight(x):x)}
function lateDays(j){const w=warnStart(j);let c=0;for(let x=w;x<=Date.now();x=midnight(x))if(!offDay(x))c++;return c}
const nextAsk=t=>skipSun(midnight(t)); // lý do đã duyệt có hiệu lực tới 00:00 hôm sau
const isStrictLate=j=>{if(!isOpen(j.status)||!STRICT.includes(j.status))return false;const w=warnStart(j);return w!==null&&Date.now()>=w};
// "none": chưa có lý do (hoặc lý do đã hết hạn / bị trả về) · "pend": chờ chủ sổ duyệt · "ok": đã duyệt
function lateState(j){
  if(!isStrictLate(j))return null;
  const a=j.lateAck;
  if(!a||a.stage!==j.status||a.stageAt!==j.stageAt||a.rejected)return "none";
  if(!a.approved)return "pend";
  return Date.now()<nextAsk(a.approvedAt||0)?"ok":"none";
}
const hm=t=>{if(!t)return "";const d=new Date(t),p2=n=>String(n).padStart(2,"0");return `${p2(d.getHours())}:${p2(d.getMinutes())} ${p2(d.getDate())}/${p2(d.getMonth()+1)}`};
function lateLine(j){
  const st=lateState(j);if(!st)return null;const a=j.lateAck||{};
  const head=`⚠ Trễ ${lateDays(j)} ngày ở ${j.status}`;
  const stale=a.stage===j.status&&a.stageAt===j.stageAt;
  if(st==="ok")return {cls:"ok",text:`${head} · Đã duyệt: ${a.reason}`};
  if(st==="pend")return {cls:"pend",text:`${head} · Chờ duyệt: ${a.reason} (${a.byName||""} ${hm(a.at)})`};
  return {cls:"",text:`${head} · ${stale&&a.rejected?"Lý do bị trả về: "+(a.rejectNote||a.reason):stale&&a.approved?"Lý do cũ đã hết hạn, ghi lại":"Chưa ghi lý do"}`};
}
const isLate=j=>{const st=lateState(j);if(st)return st!=="ok"||isOverdue(j);return isOverdue(j)||(isStalled(j)&&!STRICT.includes(j.status))};
let db=null,sample=null,assets=null;
const team=()=>!!window.SOJOB_ROLE,boss=()=>(window.SOJOB_ROLE||"owner")==="owner",me=()=>(window.SOJOB_EMAIL||"").toLowerCase();
/* Quyền nhân viên: "edit" = Sửa (mặc định), "view" = Chỉ xem (xem + nhắn tin, không sửa) */
const canEdit=()=>boss()||window.SOJOB_PERM!=="view";
let viewWarnAt=0;function viewWarn(){if(Date.now()-viewWarnAt>3500){viewWarnAt=Date.now();toast("Bạn đang ở quyền Chỉ xem nên không sửa được. Nhắn trong Trao đổi để người phụ trách sửa giúp.")}}
/* Chủ sổ có 2 sổ: "Sổ chung" (làm cùng nhân viên) và "Việc riêng" (chỉ mình chủ sổ) */
const SPACE_LS="sojob.space";
/* Việc riêng: không còn mật khẩu (Đức bỏ 2026-12-03) — chỉ tài khoản chủ sổ thấy, do quy tắc Firestore giữ */
let SPACE=(()=>{try{return localStorage.getItem(SPACE_LS)==="mine"?"mine":"team"}catch(e){return "team"}})();
const spaceOn=()=>team()&&boss(),mineOn=()=>spaceOn()&&SPACE==="mine";
window.sojobRieng=()=>mineOn(); // shim gửi cờ này để máy chủ dùng Claude API trả phí cho Việc riêng
const isMine=j=>!j.shared&&(!j.createdBy||j.createdBy===me());
const inSpace=j=>!spaceOn()||(SPACE==="mine"?isMine(j):!isMine(j));
function applySpace(){S.jobs=S.all.filter(inSpace);S.vv=(S.vvAll||[]).filter(inSpace);if(S.sel&&!cur())S.sel=null;if(S.group!=="__all"&&!S.jobs.some(j=>groupKey(j)===S.group))S.group="__all";document.body.classList.toggle("space-mine",mineOn());logoSo()}
/* Sổ chung: logo FDI. Việc riêng: logo riêng của chủ sổ (thanh trên, tab trình duyệt, banner trong app) */
const logoIc=()=>mineOn()?"icon-192.png?v=4":"icon-fdi.png";
function logoSo(){const m=mineOn(),i=document.querySelector(".brand .blogo img"),f=document.querySelector("#fav"),dat=(e,k,v)=>{if(e&&e.getAttribute(k)!==v)e.setAttribute(k,v)};dat(i,"width",m?"30":"46");dat(i,"src",m?"logo.svg?v=4":"fdi-logo.png");dat(f,"href",m?"favicon.png?v=4":"favicon-fdi.png")}
async function setSpace(v){ckClose();peekHide(0);SPACE=v==="mine"?"mine":"team";try{localStorage.setItem(SPACE_LS,SPACE)}catch(e){}S.fLate=false;applySpace();renderAll(true);notifySoon();xlAutoSoon(true)}
function renderSpace(){
  const el=$("#space");if(!el)return;el.hidden=!spaceOn();if(!spaceOn())return;
  const alert=v=>S.all.filter(j=>(v==="mine")===isMine(j)&&((lateState(j)&&lateState(j)!=="ok")||chatNew(j))).length;
  const b=(v,t)=>{const n=SPACE===v?0:alert(v);return `<button role="tab" aria-selected="${SPACE===v}" class="${SPACE===v?"on":""}" data-space="${v}">${t}${n?`<span class="n" title="Có ${n} job cần xem">${n}</span>`:""}</button>`};
  el.innerHTML=b("team",ic("team"))+b("mine",ic("lock"));[["team","Sổ chung"],["mine","Việc riêng"]].forEach(([v,t])=>{const k=el.querySelector(`[data-space="${v}"]`);if(k){k.title=t;k.setAttribute("aria-label",t);k.classList.add("sp-lock")}});iosInd(el);
}
const dirty=new Set(),timers={};

/* ---------- persistence ---------- */
function cur(){return S.jobs.find(j=>j.id===S.sel)||null}
function body(j){const b={...j};delete b.id;return b}
/* Lưu khi mất mạng (28/12/2026). Mỗi lần sửa giao NGAY cho Firebase: nó cất trên máy và tự gửi đúng thứ tự khi có mạng, kể cả sau khi tắt app.
   Không chờ lần trước được máy chủ xác nhận rồi mới giao lần sau (cách cũ: mất mạng thì các lần sau chỉ nằm trong bộ nhớ, tắt app là mất).
   PEND: đường dẫn → các ô đã giao mà máy chủ chưa xác nhận; chép ra localStorage để mở lại app vẫn đếm được. */
const PEND=new Map(),SEQ={},runs={},GUI={}; // GUI: ô đã giao nhưng chưa vọng về BASE
let pendCu={},pendLoi=false,pendHien=false,pendT=0;
const pendLS=()=>"sojob.chuagui."+me();
const pendAll=()=>{const o={};Object.entries(pendCu).forEach(([p,k])=>o[p]=new Set(k));PEND.forEach((x,p)=>{o[p]=o[p]||new Set();x.k.forEach(k=>o[p].add(k))});return o};
function pendLuu(){const o=pendAll(),r={};Object.keys(o).forEach(p=>r[p]=[...o[p]]);try{Object.keys(r).length?localStorage.setItem(pendLS(),JSON.stringify(r)):localStorage.removeItem(pendLS())}catch(e){}pendVe()}
const PEND_BO=["updatedAt","history","stageAt","stSig"]; // ô app tự ghi kèm, không đếm là chỗ sửa
function pendGhi(path,keys,pr){
  let x=PEND.get(path);if(!x){x={n:0,k:new Set()};PEND.set(path,x)}
  x.n++;const k=keys.filter(k=>!PEND_BO.includes(k));(k.length?k:x.k.size?[]:["khác"]).forEach(v=>x.k.add(v));pendLuu();
  const xong=()=>{x.n--;if(x.n<=0&&PEND.get(path)===x){PEND.delete(path);delete GUI[path]}pendLuu()};
  return pr.then(v=>{xong();return v},e=>{pendLoi=true;xong();throw e})}
/* Có mạng thì báo "đang gửi" sau 5 giây chưa xong; mất mạng thì hiện ngay */
function pendVe(){
  clearTimeout(pendT);const o=pendAll(),P=Object.keys(o),off=navigator.onLine===false,el=$("#chuagui");
  if(!P.length){if(el)el.remove();if(pendHien&&!pendLoi)toast("Đã gửi hết các chỗ sửa lên máy chủ.");pendHien=false;pendLoi=false;document.body.classList.remove("co-chuagui");return}
  if(!off&&!pendHien){pendT=setTimeout(()=>{pendHien=true;pendVe()},5000);return}
  pendHien=true;const n=P.reduce((a,p)=>a+o[p].size,0),b=el||document.body.appendChild(Object.assign(document.createElement("button"),{id:"chuagui",type:"button"}));
  b.setAttribute("role","status");document.body.classList.add("co-chuagui");b.classList.toggle("off",off);
  const t=n+" chỗ chưa gửi";if(b.textContent!==t)b.textContent=t;b.title=off?"Đang mất mạng. Bấm xem lô nào":"Đang chờ máy chủ. Bấm xem lô nào";
  b.onclick=()=>pendXem()}
function pendXem(){
  const o=pendAll(),ten=p=>{const [c,id]=p.split("/");if(c!=="jobs")return {todos:"Việc cần làm",partners:"Danh bạ",mypartners:"Danh bạ",meta:"Cài đặt"}[c]||"Mục khác";const j=S.all.concat(S.vvAll||[]).find(x=>x.id===id);return j?(j.kind==="vv"?"Việc vặt: ":"")+(j.code||j.title||"Lô"):"Lô đã xoá"};
  const d=document.createElement("div");d.className="modal ask";
  d.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="Chỗ chưa gửi" style="max-width:420px;margin-top:12vh"><h2>${navigator.onLine===false?"Đang mất mạng":"Đang chờ máy chủ"}</h2><p>${window.SOJOB_CATMAY===false?"Máy này không cất được dữ liệu, <b>đừng đóng app</b> cho tới khi gửi xong.":"Các chỗ sửa này đã cất trên máy. Có mạng là tự gửi; nếu đã tắt app thì mở lại app khi có mạng."}</p><ul class="cg-ds">${Object.keys(o).map(p=>`<li><b>${esc(ten(p))}</b><span>${o[p].size} chỗ</span></li>`).join("")}</ul><div class="mrow"><button type="button" class="primary" data-c>Đóng</button></div></div>`;
  const dong=()=>{d.remove();document.removeEventListener("keydown",esk,true)},esk=e=>{if(e.key==="Escape"){e.stopPropagation();dong()}};
  document.addEventListener("keydown",esk,true);d.onclick=e=>{if(e.target===d||e.target.closest("[data-c]"))dong()};document.body.appendChild(d);d.querySelector("[data-c]").focus()}
/* Mở app: chỗ sửa còn treo từ lần trước. waitForPendingWrites xong nghĩa là máy chủ đã nhận hết */
function pendMo(){try{pendCu=JSON.parse(localStorage.getItem(pendLS())||"{}")||{}}catch(e){pendCu={}}
  if(!Object.keys(pendCu).length)return;const het=()=>{pendCu={};pendLuu()};
  if(db&&db.waitForPendingWrites)db.waitForPendingWrites().then(het,()=>{});else het();pendVe()}
/* Đang chờ 0,5 giây gom chữ mà app bị ẩn / đóng: giao luôn */
let dangAn=false;const cuoiLS=()=>"sojob.cuoi."+me();
const flushSaves=()=>{dangAn=true;try{Object.keys(runs).forEach(p=>{clearTimeout(timers[p]);runs[p]()})}finally{dangAn=false}};
/* Đóng app ngay sau khi gõ: kho của Firebase có khi chưa ghi kịp, nên chép thêm các ô vừa sửa vào localStorage (ghi tức thì) */
function cuoiGhi(id,up){try{const o=JSON.parse(localStorage.getItem(cuoiLS())||"{}");o[id]=up;localStorage.setItem(cuoiLS(),JSON.stringify(o))}catch(e){}}
/* Mở lại: bản trên máy chủ cũ hơn thì bù vào; bằng (đã gửi) hoặc mới hơn (người khác sửa sau) thì bỏ */
let cuoiXong=false;
function cuoiBu(){if(cuoiXong)return;cuoiXong=true;let o={};try{o=JSON.parse(localStorage.getItem(cuoiLS())||"{}");localStorage.removeItem(cuoiLS())}catch(e){}
  Object.entries(o).forEach(([id,up])=>{const j=S.all.concat(S.vvAll||[]).find(x=>x.id===id),t=up&&up.updatedAt;
    if(!j||!t||!(num(j.updatedAt)<t)||Date.now()-t>7*864e5||!canEdit())return;Object.assign(j,up);saveJob("jobs/"+id,id,()=>body(j),0)})}
document.addEventListener("visibilitychange",()=>{if(document.hidden)flushSaves();else if(cuoiXong)try{localStorage.removeItem(cuoiLS())}catch(e){}});addEventListener("pagehide",flushSaves);
addEventListener("online",pendVe);addEventListener("offline",pendVe);
addEventListener("beforeunload",e=>{flushSaves();if(window.SOJOB_CATMAY===false&&PEND.size)e.preventDefault()});
const luuLoi=e=>toast(e?.code==="quota_exceeded"?"Hết dung lượng lưu trữ, hãy xoá bớt job cũ.":"Chưa lưu được: "+(e?.message||e?.code||"lỗi"));
function luuSau(path,delay,fn){
  dirty.add(path);clearTimeout(timers[path]);
  runs[path]=()=>{delete timers[path];delete runs[path];const xong=()=>{if(!timers[path]&&!PEND.has(path))dirty.delete(path)};
    let p=null;try{p=db&&fn()}catch(e){luuLoi(e)}
    p?p.catch(luuLoi).finally(xong):xong()};
  timers[path]=setTimeout(runs[path],delay)}
/* Xoá: bỏ lần lưu đang chờ rồi giao lệnh xoá ngay (sau các lần sửa đã giao, đúng thứ tự) */
function xoaDoc(path){clearTimeout(timers[path]);delete timers[path];delete runs[path];dirty.delete(path);SEQ[path]=(SEQ[path]||0)+1;return db?pendGhi(path,["xoá"],db.doc(path).delete()):Promise.resolve()}
function saveDoc(path,getBody,delay=500){if(!canEdit()&&/^(partners|meta)\//.test(path)){viewWarn();return}
  luuSau(path,delay,()=>pendGhi(path,["khác"],db.doc(path).set(JSON.parse(JSON.stringify(getBody())))))}
/* Bản máy chủ của từng job (lần đọc / lưu gần nhất). Lưu job chỉ gửi các ô khác bản này,
   nên bot hay máy khác sửa ô khác cùng lúc (tra tờ khai, chuyển bước, tin nhắn) không bị ghi đè. */
const BASE=new Map();
const stab=v=>JSON.stringify(v,(k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,k2)=>(o[k2]=x[k2],o),{}):x);
function jobDiff(base,b){const up={},del=[];
  new Set([...Object.keys(base),...Object.keys(b)]).forEach(k=>{if(b[k]===undefined){if(base[k]!==undefined)del.push(k)}else if(stab(b[k])!==stab(base[k]))up[k]=b[k]});
  return {up,del}}
function saveJob(path,id,getBody,delay=500){
  luuSau(path,delay,()=>{
    const snap=JSON.parse(JSON.stringify(getBody())),bs=BASE.get(id),g=GUI[path],base=bs&&g?{...bs,...g}:bs,ref=db.doc(path),seq=SEQ[path]=(SEQ[path]||0)+1;
    const caLo=()=>ref.set(snap).then(()=>{if(SEQ[path]===seq)BASE.set(id,snap)});
    if(!base||Object.keys(snap).some(k=>/[.~*\/\[\]`]/.test(k)))return pendGhi(path,base?Object.keys(jobDiff(base,snap).up):["lô mới"],caLo()); // job mới (chưa có trên máy chủ): ghi cả job
    const {up,del}=jobDiff(base,snap);if(!Object.keys(up).length&&!del.length)return null;if(dangAn)cuoiGhi(id,up);
    const FV=window.firebase&&firebase.firestore&&firebase.firestore.FieldValue,w={...up};
    del.forEach(k=>w[k]=FV?FV.delete():null);
    GUI[path]={...g,...up};del.forEach(k=>GUI[path][k]=undefined); // đổi A→B rồi B→A thật nhanh vẫn gửi đủ hai lần
    return pendGhi(path,[...Object.keys(up),...del],ref.update(w).then(()=>{
      if(SEQ[path]!==seq)return; // đã có lần sửa mới hơn: bản máy chủ do onSnapshot cập nhật
      const nb={...(BASE.get(id)||base),...up};del.forEach(k=>delete nb[k]);BASE.set(id,nb)}, // chỉ cập nhật các ô vừa gửi, giữ nguyên ô máy chủ đổi trong lúc chờ
      e=>{if(!/not.?found|không tồn tại/i.test((e?.code||"")+" "+(e?.message||"")))throw e;
        if(SEQ[path]===seq&&S.all.concat(S.vvAll||[]).some(x=>x.id===id))return caLo()})) // job đã bị xoá trên máy chủ mà máy này còn đang sửa: ghi lại cả job
  });
}
function queueSave(j,chatOnly){if(!canEdit()&&!chatOnly){viewWarn();return}j.updatedAt=Date.now();saveJob("jobs/"+j.id,j.id,()=>body(j));if(!chatOnly&&S.view==="sum")sumLive()}
function saveTpl(){saveDoc("meta/templates",()=>({byType:S.tpl,stall:S.stall,stallV2:true,holidays:[...HOLI].sort(),ktcnDays:S.ktcnDays,custMsg:S.msgTpl||{}}),700)}
function partnerOf(name){const k=slug(name);
  if(mineOn())return S.pMine[k]||(S.pMine[k]=Object.assign({name,phone:"",email:"",note:""},JSON.parse(JSON.stringify(S.partners[k]||{}))));
  return S.partners[k]||(S.partners[k]={name,phone:"",email:"",note:""})}
function savePartner(name){const k=slug(name);if(mineOn()){const o=S.pMine[k];saveDoc("mypartners/"+k,()=>o,700)}else saveDoc("partners/"+k,()=>S.partners[k],700)}
/* Đối tác chỉ có trong việc riêng: chuyển khỏi danh bạ chung để nhân viên không thấy */
let splitDone=false;
async function splitPartners(){
  if(splitDone||!spaceOn()||!db||!S.partnersLoaded||!S.jobsServer)return;splitDone=true;
  const teamKeys=new Set(S.all.filter(j=>!isMine(j)).map(j=>slug(groupKey(j))));
  const mineKeys=new Set(S.all.filter(isMine).map(j=>slug(groupKey(j))));
  for(const [k,v] of Object.entries(S.partners)){
    if(teamKeys.has(k)||!mineKeys.has(k))continue;
    try{if(!S.pMine[k])await db.doc("mypartners/"+k).set(JSON.parse(JSON.stringify(v)));await db.doc("partners/"+k).delete();S.pMine[k]=S.pMine[k]||v;delete S.partners[k]}catch(e){}
  }
}

function nextCode(){
  const d=new Date();const p=`${mineOn()?"R":"FDI"}${String(d.getFullYear()).slice(2)}${pad(d.getMonth()+1)}${pad(d.getDate())}`;
  const tag=boss()?"":me().replace(/[^a-z]/g,"").slice(0,2).toUpperCase();
  const re=new RegExp("^"+p+"-"+tag+"(\\d+)$");let n=0;(S.all.length?S.all:S.jobs).forEach(j=>{const m=re.exec(String(j.code||"").toUpperCase());if(m)n=Math.max(n,+m[1])});
  return `${p}-${tag}${pad(n+1)}`;
}
function newId(){try{if(db)return db.collection("jobs").doc().id}catch(e){}return "j"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function tplTasks(type){return []} // Việc cần làm để trống, nhân viên tự gõ (không tự thêm checklist mẫu)
/* tự nhận theo MST: học từ lô cũ cùng MST trong cùng sổ (gồm dòng nhập từ Excel tổng hợp tờ khai); chỉ điền ô đang trống */
const mstKey=m=>{const d=String(m||"").replace(/\D/g,"");return d.length===10||d.length===13?d:""};
function mstPast(j){const k=mstKey(j.mst);if(!k)return [];const mine=isMine(j);
  return S.all.filter(x=>x.id!==j.id&&isMine(x)===mine&&mstKey(x.mst)===k).sort((a,b)=>String(jobDate(b)).localeCompare(String(jobDate(a)))||(b.createdAt||0)-(a.createdAt||0))}
function mstFwds(P){const c={};P.forEach(x=>{const f=String(x.fwd||"").trim();if(f)c[f]=(c[f]||0)+1});return Object.entries(c).sort((a,b)=>b[1]-a[1])}
function mstAuto(j){const P=mstPast(j);if(!P.length)return "";const did=[];
  if(!String(j.fwd||"").trim()){const F=mstFwds(P);if(F.length===1){j.fwd=F[0][0];did.push("FWD "+j.fwd)}}
  if(isMine(j)&&!(num(j.debitAmount)>0)&&!(num(j.cost)>0)){const k=kindOf(j),has=x=>num(x.debitAmount)>0||num(x.cost)>0;
    const src=P.find(x=>has(x)&&(!k||kindOf(x)===k))||P.find(has);
    if(src){if(num(src.debitAmount)>0){j.debitAmount=num(src.debitAmount);j.debitCurrency=src.debitCurrency||"VND";did.push("thu "+fmt(j.debitAmount,j.debitCurrency))}
      if(num(src.cost)>0){j.cost=num(src.cost);did.push("chi "+fmt(j.cost,"VND"))}
      if(num(src.debitAmount)>0||num(src.cost)>0)did.push("theo lô "+(src.code||dmy(jobDate(src))))}}
  if(did.length){j.mstAuto={at:Date.now(),t:did.join(", ")};logH(j,{kind:"note",note:"Tự điền theo MST: "+j.mstAuto.t})}
  return did.join(", ")}
function mstAutoNow(j){const t=mstAuto(j);if(!t)return;queueSave(j);renderAll(true);toast("Tự điền theo MST: "+t+".")}
function mstHint(j){const P=mstPast(j);if(!P.length)return "";const F=mstFwds(P);
  const pick=!String(j.fwd||"").trim()&&F.length>1?`<div class="mh-r"><span>Khách này từng đi:</span>${F.slice(0,4).map(([f,n])=>`<button type="button" class="sm" data-act="mstFwd" data-v="${esc(f)}">${esc(f)} <small>${n} lô</small></button>`).join("")}</div>`:"";
  const done=j.mstAuto&&j.mstAuto.t?`<div class="mh-r muted">${svi("okc")}Đã tự điền theo MST: ${esc(j.mstAuto.t)}. Sai thì sửa lại ô đó.</div>`:"";
  return pick||done?`<div class="msthint">${pick}${done}</div>`:""}
/* chờ các lần lưu khi tạo hàng loạt; mất mạng thì đã cất trên máy, không chờ */
const bulkCho=()=>Promise.race([Promise.all(S.bulkP||[]),new Promise(r=>setTimeout(r,navigator.onLine===false?0:20000))]);
async function createJob(data){
  const j=Object.assign({
    code:nextCode(),title:"",fwd:"",company:"",contact:"",source:"Email",type:"Khác",mode:"",pol:"",pod:"",
    cargo:"",incoterm:"",refs:"",deadline:"",priority:"Thường",status:"Mới nhận",summary:"",questions:"",
    service:"",vehicle:"",yard:"",cbm:"",mst:"",bl:"",cont:"",tkNo:"",lane:"",truck:"",deposit:"",blocker:"",returnNote:"",
    tasks:[],quote:[],vat:8,quoteNote:"",quoteSentAt:"",debitAmount:0,debitCurrency:"VND",debitDate:"",paidDate:"",
    raw:"",images:[],createdAt:Date.now(),updatedAt:Date.now(),stageAt:Date.now(),history:[]
  },data);
  {const t=String(j.title||"").trim();if(!/^\d{1,2}\/\d{1,2}(\D|$)/.test(t))j.title=dmShow(TODAY())+" - "+t} // quy định: tên job bắt đầu bằng ngày/tháng tạo (job từ ảnh, dán chữ, tạo trống…)
  if(!SERVICES.includes(j.service)){j.service="";j.svcPending=true}
  if(team()){j.createdBy=me();j.createdByName=window.SOJOB_USER||me();j.shared=!mineOn();if(!j.assignee){j.assignee=me();j.assigneeName=window.SOJOB_USER||me()}}
  logH(j,{kind:"create",to:j.status});
  if(j.source!=="Excel")try{const t=mstAuto(j);if(t)setTimeout(()=>toast("Tự điền theo MST: "+t+"."),900)}catch(e){} // nhập Excel cũ: giữ nguyên thu/chi của từng dòng
  let cut=0;while((j.images||[]).length&&jobBytes(j)>JOB_MAX){j.images.pop();cut++}
  if(cut)setTimeout(()=>toast(`Bỏ bớt ${cut} ảnh cuối vì job vượt giới hạn 1 MB. Ảnh nhiều nên để OneDrive rồi gắn link.`),600);
  j.id=newId();
  S.all.unshift(j);S.jobs.unshift(j);S.sel=j.id;
  if(db){const pr=pendGhi("jobs/"+j.id,["lô mới"],db.doc("jobs/"+j.id).set(body(j)));if(S.bulk)(S.bulkP=S.bulkP||[]).push(pr.catch(()=>{S.bulkErr=(S.bulkErr||0)+1}));else{const cho=pr.catch(e=>toast("Chưa lưu được job: "+(e?.message||e?.code)));await Promise.race([cho,new Promise(r=>setTimeout(r,navigator.onLine===false?0:2500))])}} // mất mạng: đã cất trên máy, mở lô luôn
  else toast("Đang ở chế độ tạm: job sẽ mất khi tải lại trang.");
  if(!S.bulk)renderAll(true);
  return j;
}
/* Firebase giới hạn 1 MB / job; ảnh và tệp lưu ngay trong job nên phải canh trước */
const JOB_MAX=950*1024;
const jobBytes=j=>{try{return new Blob([JSON.stringify(body(j))]).size}catch(e){return 0}};
const kb=n=>n>=1048576?(n/1048576).toFixed(2)+" MB":Math.round(n/1024)+" KB";
function sizeBar(j){const n=jobBytes(j),p=Math.min(100,n/JOB_MAX*100);if(n<60*1024)return "";return `<div class="jsize ${p>=97?"full":p>=80?"hi":""}" title="Firebase cho mỗi job tối đa 1 MB, ảnh và tệp lưu ngay trong job"><span>Dung lượng job: ${kb(n)} / 1 MB</span><i><b style="width:${p}%"></b></i>${p>=80?"<span>Tài liệu nặng nên để OneDrive rồi gắn link</span>":""}</div>`}
let VAT_OPEN=false;
document.addEventListener("click",e=>{const b=e.target.closest("[data-vat]");if(!b)return;e.preventDefault();e.stopPropagation();const j=cur();if(!j)return;
  if(b.dataset.vat==="open")VAT_OPEN=true;else{VAT_OPEN=false;j.vat=+b.dataset.vat;queueSave(j)}renderDetail(true)},true);
const vatRate=j=>num(j.vat)===10?10:8; // mặc định 8%, chọn được 10%
function totals(j){const t={};(j.quote||[]).filter(q=>!q.ch).forEach(q=>{const c=q.currency||"VND";t[c]=(t[c]||0)+num(q.qty)*num(q.price)});return t}
function chTotals(j){const t={};(j.quote||[]).filter(q=>q.ch).forEach(q=>{const c=q.currency||"VND";t[c]=(t[c]||0)+num(q.qty)*num(q.price)});return t}
function logH(j,o){(j.history=j.history||[]).push(Object.assign({at:Date.now(),by:window.SOJOB_USER||""},o));if(j.history.length>200)j.history=j.history.slice(-200)}
function setStatus(j,st,kind="move",note=""){
  const from=j.status;
  if(from!==st){j.stageAt=Date.now();logH(j,{kind,from,to:st,note});if(j.lateAck){if(j.blocker===j.lateAck.reason)j.blocker="";delete j.lateAck}}
  j.status=st;
  if(kind!=="return")j.returnNote="";
  if(from!==st&&kind!=="return"&&kind!=="create")try{autoRule(j,"st:"+st)}catch(e){}
  if(st==="Báo giá"&&!j.quoteSentAt&&(j.quote||[]).length)j.quoteSentAt=TODAY();
  if(st==="Nhập Ksmart"&&!j.debitDate)j.debitDate=TODAY();
  if(st===DONE&&!j.paidDate)j.paidDate=TODAY();
  if(!isOpen(st))j.blocker="";
  queueSave(j);
}
/* Ba thao tác kiểu Base: đi tới (kiểm tra trường bắt buộc), trả về (bắt buộc lý do), thất bại (chọn lý do) */
async function moveJob(j,target){if(!canEdit()){viewWarn();return false}
  if(!j||!target||j.status===target)return false;
  const from=j.status,fi=stIdx(from),ti=stIdx(target),r=route(j);
  if(target===FAIL){
    const v=await ask({title:`Đánh dấu thất bại: ${j.code}`,text:"Chọn lý do để sau này thống kê vì sao mất lô.",ok:"Đánh dấu thất bại",danger:true,
      fields:[{id:"r",label:"Lý do",type:"select",options:FAIL_REASONS,required:true},{id:"n",label:"Ghi chú thêm (không bắt buộc)"}]});
    if(!v)return false;j.failReason=v.r;j.failNote=v.n;setStatus(j,FAIL,"fail",[v.r,v.n].filter(Boolean).join(": "));return true}
  if(!isOpen(from)){setStatus(j,target,"reopen");return true}
  if(ti>fi&&odState(j)==="none"){toast("Lô quá hạn: ghi lý do (hoặc gia hạn) ở khung đỏ trong phiếu job trước khi chuyển tiếp.");if(cur()?.id!==j.id)openJob(j.id);setTimeout(()=>phReveal("#odTxt")?.focus(),150);return false}
  if(ti<fi){
    const v=await ask({title:`Trả về “${target}”`,text:`${j.code} đang ở “${from}”. Ghi lý do trả về (thiếu gì, sai gì) để người làm biết cần sửa gì.`,ok:"Trả về",
      fields:[{id:"n",label:"Lý do trả về",required:true}]});
    if(!v)return false;j.returnNote=v.n;setStatus(j,target,"return",v.n);return true}
  const passed=STAGES.slice(fi+1,ti+1).filter(s=>r.includes(s)||s===target),need=[];
  passed.forEach(s=>(REQ[s]||[]).forEach(q=>{if(!(q[0]==="debitAmount"?num(j.debitAmount):String(j[q[0]]||"").trim()))need.push(q)}));
  if(target===DONE&&needDeposit(j)&&!["Đã hoàn","Không có cược"].includes(j.deposit))need.push(["deposit","Hoàn cược cont","select",DEPOSIT.slice(2)]);
  const undone=(j.tasks||[]).filter(t=>!t.done).length,off=!r.includes(target),warnTasks=ti>=7&&undone>0;
  // job đang trễ bước mà chưa có lý do: hỏi luôn trong hộp chuyển (bấm 1 lý do gợi ý), bỏ trống vẫn chuyển nhưng lịch sử ghi rõ
  const late=lateState(j)==="none",lateN=late?lateDays(j):0,kt=target===DONE&&ktcnDue(j);
  let moveNote="";
  if(need.length||off||warnTasks||late||kt){
    const msg=[kt?`⚠ Hàng mới mang về bảo quản, chưa nộp kết quả kiểm tra chuyên ngành (hạn ${dmy(kt)}). Đóng lô thì app thôi nhắc hạn này.`:"",off?`“${target}” không nằm trong quy trình ${svcOf(j)}.`:"",warnTasks?`Còn ${undone} việc chưa đánh dấu xong.`:"",need.length?"Điền các mục dưới đây để chuyển:":late?"Job đang trễ bước. Bấm một lý do để báo cáo trễ được đủ.":"Vẫn chuyển?"].filter(Boolean).join(" ");
    const fields=need.map(([id,label,type,opts])=>({id,label,type:type||"text",options:opts,required:true,value:preVal(j,id)}));
    if(late)fields.push({id:"__late",label:`Trễ ${lateN} ngày ở “${SHORT[from]||from}”: vì sao? (có thể bỏ trống)`,chips:LATE_REASONS[from]||[]});
    const v=await ask({title:`Chuyển sang “${target}”`,text:msg,ok:"Chuyển",fields});
    if(!v)return false;
    need.forEach(([id])=>{j[id]=id==="debitAmount"?num(v[id]):v[id]});
    if(late){const lr=v.__late||"";moveNote=lr?`Trễ ${lateN} ngày, lý do: ${lr}`:`Trễ ${lateN} ngày, không ghi lý do`}
  }
  setStatus(j,target,"move",moveNote);return true;
}
/* Giá trị điền sẵn trong hộp chuyển bước: ngày = hôm nay, số tiền debit = tổng thanh toán của báo giá (phí + VAT + chi hộ), còn lại lấy từ job */
function preVal(j,id){
  if(id==="debitAmount"){if(num(j.debitAmount))return String(num(j.debitAmount));const c=j.debitCurrency||"VND",fee=totals(j)[c]||0,chs=chTotals(j)[c]||0,g=(fee?grandOf(fee,vatRate(j),c):0)+chs;return g?String(g):""}
  if(id==="paidDate"||id==="tkDate")return j[id]||TODAY();
  return j[id]||"";
}
async function moveAndRender(j,target,opt={}){const r0=opt.drop?null:kcRect(j.id),snap=JSON.parse(JSON.stringify(j)),from=j.status;const ok=await moveJob(j,target);
  if(ok)toast(`${j.code}: ${SHORT[from]||from} → ${j.status}`,{kind:"ok",act:"Hoàn tác",fn:()=>{if(j.status!==target)return;Object.keys(j).forEach(k=>{if(!(k in snap))delete j[k]});const r1=kcRect(j.id);Object.assign(j,snap);queueSave(j);renderAll(S.sel===j.id);kcFlip(j.id,r1);toast(`Đã đưa ${j.code} về “${from}”.`)}});
  if(ok){const m=$("#toast .tt-m");if(m)m.insertAdjacentHTML("afterbegin",svi("ok","tk-ok sym-draw"))} // ✓ vẽ nét khi chuyển xong
  renderAll(S.sel===j.id);if(ok)kcFlip(j.id,r0);
  if(ok&&S.view==="board")requestAnimationFrame(()=>{const c=document.querySelector(`.kb [data-drag="${CSS.escape(j.id)}"],.kb [data-open="${CSS.escape(j.id)}"]`);if(!c)return; /* thẻ vừa thả: nháy viền một lần ở chỗ mới, số đếm cột nhún nhẹ */
    thuLand(c);
    const h=c.closest(".col")?.querySelector(".col-h .n,.col-h .cnt,.col-h i,.col-h b");if(h){h.classList.remove("n-bump");void h.offsetWidth;h.classList.add("n-bump")}})}
function ask({title,text,fields=[],ok,danger}){
  return new Promise(res=>{
    const d=document.createElement("div");d.className="modal ask";
    d.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" style="max-width:460px;margin-top:12vh"><h2>${esc(title)}</h2>${text?`<p>${esc(text)}</p>`:""}
      <form style="display:flex;flex-direction:column;gap:10px">${fields.map(f=>`<label class="fld"><span>${esc(f.label)}</span>${f.type==="select"
        ?`<select name="${f.id}"><option value="">— Chọn —</option>${f.options.map(o=>`<option ${o===f.value?"selected":""}>${esc(o)}</option>`).join("")}</select>`
        :`<input name="${f.id}" type="${f.type||"text"}" value="${esc(f.value||"")}" autocomplete="off" ${f.id==="debitAmount"?'inputmode="decimal"':""} ${f.list?`list="ask-${f.id}"`:""}>${f.list?`<datalist id="ask-${f.id}">${f.list.map(o=>`<option value="${esc(o)}">`).join("")}</datalist>`:""}`}${f.chips&&f.chips.length?`<span class="chips ask-chips">${f.chips.map(c=>`<button type="button" class="ghost sm" data-chip="${f.id}">${esc(c)}</button>`).join("")}</span>`:""}</label>`).join("")}
      <div class="mrow"><span class="note err" data-e></span><button type="button" data-c>Huỷ bỏ</button><button class="primary${danger?" bad":""}" type="submit">${esc(ok||"OK")}</button></div></form></div>`;
    document.body.appendChild(d);
    const esck=e=>{if(e.key==="Escape"){e.stopPropagation();done(null)}};
    const done=v=>{d.remove();document.removeEventListener("keydown",esck,true);res(v)};
    document.addEventListener("keydown",esck,true);
    d.querySelector("[data-c]").onclick=()=>done(null);
    d.addEventListener("click",e=>{if(e.target===d)return done(null);const c=e.target.closest("[data-chip]");if(!c)return;e.preventDefault();
      const inp=d.querySelector(`[name="${c.dataset.chip}"]`);inp.value=c.textContent;c.parentNode.querySelectorAll("[data-chip]").forEach(b=>b.classList.toggle("on",b===c));inp.focus()});
    d.querySelector("form").onsubmit=e=>{e.preventDefault();const v={};fields.forEach(f=>v[f.id]=String(d.querySelector(`[name="${f.id}"]`).value).trim());
      const miss=fields.find(f=>f.required&&!v[f.id]);if(miss){d.querySelector("[data-e]").textContent="Chưa điền: "+miss.label;d.querySelector(`[name="${miss.id}"]`).focus();return}done(v)};
    setTimeout(()=>(d.querySelector("input,select")||d.querySelector("button.primary")).focus(),20);
  });
}

