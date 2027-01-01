/* ---------- đọc chữ miễn phí (không cần Claude): chép chữ trong ảnh + đoán vài trường ---------- */
function guessFromText(t){
  const text=String(t||""),up=text.toUpperCase(),low=normName(text);
  const m=(re,i=1)=>{const r=text.match(re);return r?String(r[i]).trim():""};
  const conts=[...new Set((up.match(/\b[A-Z]{3}U\s?\d{7}\b/g)||[]).map(x=>x.replace(/\s/g,"")))];
  const qty=m(/\b(\d{1,2}\s*[xX×]\s*(?:20|40|45)\s*(?:'|DC|GP|HC|HQ|RF|OT|FR)?)/);
  const cont=[qty.replace(/\s/g,"").replace("×","x"),conts.slice(0,6).join(", ")].filter(Boolean).join(" · ");
  const bl=m(/(?:\bM?H?B\/?L\b|\bBILL\b|\bBOOKING\b|\bBKG\b|vận đơn)\s*(?:NO\.?|NUMBER|số)?\s*[:#.]?\s*([A-Z0-9][A-Z0-9-]{5,})/i);
  const mst=m(/(?:\bMST\b|mã số thuế|tax\s*code)[^\d\n]{0,25}(\d{10}(?:-\d{3})?)/i);
  const tkNo=m(/(?:tờ khai|\bTK\b|số TK)[^\d\n]{0,20}(\d{12})/i)||m(/\b((?:10|30)\d{10})\b/);
  const known=[...new Set(S.jobs.flatMap(j=>[j.fwd,j.company]).filter(Boolean))].sort((a,b)=>b.length-a.length);
  const hit=known.find(n=>normName(n).length>=3&&low.includes(normName(n)));
  const isFwd=hit&&S.jobs.some(j=>j.fwd===hit);
  const vc=/van chuyen|trucking|keo cont|xe cont|xe tai|giao hang|dong hang|ha cont|nang ha|\btruck\b/.test(low);
  const hq=/khai|thong quan|hai quan|to khai|\bc\/o\b|kiem hoa|customs/.test(low);
  const service=vc&&hq?"HQ+VC":vc?"VC":"HQ";
  const cbm=m(/(\d+(?:[.,]\d+)?)\s*(?:cbm|m3|m³|khối)(?![a-z0-9])/i).replace(",",".");
  const yard=m(/(?:hạ cont|hạ rỗng|trả rỗng|depot|bãi hạ)\s*(?:tại|ở|về)?\s*[:：]?\s*([^\n,.;]{3,40})/i);
  const vehicle=service==="HQ"?"":(/xe tai|\btan\b|\btruck\b|hang le|\blcl\b/.test(low)&&!/xe cont|keo cont|\b(20|40|45)\s*(dc|gp|hc|hq|'|ft)/.test(low)?"Xe tải":"Xe cont");
  const type=/bao gia|hoi gia|xin gia|quotation|\brate\b/.test(low)?"Báo giá":service==="VC"?"Vận chuyển":/xuat khau|khai xuat|\bexport\b/.test(low)?"Khai HQ xuất":"Khai HQ nhập";
  const lines=text.split(/\n+/).map(s=>s.trim()).filter(s=>s.length>=6&&!/^(from|to|cc|sent|date|gửi|đến|ngày|re:|fw:)\b/i.test(s));
  const subj=m(/(?:subject|tiêu đề|chủ đề)\s*[:：]\s*(.+)/i);
  const title=(subj||lines[0]||"Job đọc từ ảnh").replace(/^(re|fw|fwd)\s*:\s*/i,"").slice(0,90);
  return{title,fwd:hit&&isFwd?hit:"",company:hit&&!isFwd?hit:"",service,vehicle,yard,cbm,type,bl,cont,mst,tkNo,
    summary:text.replace(/\s+/g," ").slice(0,400),source:"Khác",tasks:tplTasks(type),status:type==="Báo giá"?"Báo giá":STAGES[0]};
}
$("#btnOcr").hidden=!window.SOJOB_OCR;
$("#btnOcr").addEventListener("click",async()=>{
  const text=$("#rawtext").value.trim();
  if(!pending.length&&!text){note("Dán ảnh hoặc nội dung tin nhắn trước.",true);return}
  ctl=new AbortController();const btn=$("#btnOcr");btn.disabled=true;$("#btnAnalyze").disabled=true;$("#btnStop").hidden=false;
  const ST={"loading tesseract core":"Đang tải bộ đọc chữ","initializing tesseract":"Đang khởi động","loading language traineddata":"Đang tải dữ liệu tiếng Việt (lần đầu ~1,5 MB)","initializing api":"Đang khởi động","recognizing text":"Đang đọc chữ"};
  note('<span class="spin"></span>Đang tải bộ đọc chữ… (lần đầu mất vài giây)');
  try{
    let all=text;
    if(pending.length){
      const got=await window.SOJOB_OCR(pending.map(p=>p.file),(st,p)=>{if(ST[st])note(`<span class="spin"></span>${ST[st]}… ${Math.round(p*100)}%`)},ctl.signal);
      all=[got,text].filter(Boolean).join("\n\n");
    }
    if(!all.trim()){note("Không đọc được chữ nào trong ảnh. Thử ảnh rõ hơn, hoặc bấm “Tạo job trống”.",true);return}
    note('<span class="spin"></span>Đang lưu job…');
    const data=guessFromText(all);data.raw=all;data.images=await uploadPending();
    closeModal();await createJob(data);
    const found=[data.fwd||data.company,data.bl&&"B/L",data.cont&&"cont",data.mst&&"MST",data.tkNo&&"tờ khai"].filter(Boolean);
    toast(`Đã tạo ${cur()?.code} từ chữ đọc được${found.length?" (tự điền: "+found.join(", ")+")":""}. Kiểm tra và điền thêm ở phiếu job.`);
  }catch(e){if(e?.code==="cancelled"||ctl?.signal.aborted)note("Đã dừng.");else note("Không đọc được chữ: "+esc(e?.message||e),true)}
  finally{btn.disabled=false;$("#btnAnalyze").disabled=false;$("#btnStop").hidden=true;ctl=null}
});

/* ---------- toast ---------- */
/* ---------- Kiểm tra trạng thái tờ khai (KVGS qua máy chủ Apps Script) ---------- */
const TK_URL="https://script.google.com/macros/s/AKfycbwtQV7vcwRtQLjxpZde6wB59jGrjdrakSeUNznnYNtOKa6Wv5BaBJ2cBPcRl0DgIT_G/exec";const tkApi=()=>window.SOJOB_TKAPI||TK_URL;
let MV_OPEN="",TK_BUSY="";
/* ---------- tờ khai: dòng thời gian + gợi ý chuyển bước ---------- */
function tkLogAdd(j,o,tk){const L=Array.isArray(j.tkLog)?j.tkLog.slice(-29):[],la=L[L.length-1]||{};
  if(la.s!==(o.status||"")||la.l!==(o.lane||"")||la.q!==tk){L.push({at:Date.now(),s:o.status||"",l:o.lane||"",q:tk});j.tkLog=L}}
const tkT=t=>new Date(t).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"});
const tkDur=ms=>{const m=Math.round(ms/6e4),d=Math.floor(m/1440),h=Math.floor(m%1440/60),mm=m%60;return (d?d+" ngày ":"")+(h?h+" giờ ":"")+(!d&&mm?mm+" phút":"")||"dưới 1 phút"};
function tkTimeline(j,brief){const L=Array.isArray(j.tkLog)?j.tkLog:[];if(!L.length)return "";
  const ev=L.map((x,i)=>{const p=L[i-1]||{},t=[];
    if(!i)t.push("Có trên hệ thống");
    if(i&&x.q!==p.q)t.push("Sửa lần "+(+String(x.q).slice(-1)||0));
    if(x.l&&x.l!==p.l)t.push(`<span class="ln ln-${x.l==="Xanh"?"g":x.l==="Vàng"?"y":"r"}">Luồng ${esc(x.l)}</span>`);
    if(x.s&&x.s!==p.s)t.push(esc(x.s));
    return t.length?{at:x.at,h:t.join(" · "),tq:RE_TQ.test(x.s||"")}:null}).filter(Boolean);
  const tq=ev.find(e=>e.tq),dur=tq&&!RE_TQ.test(L[0].s||"")?tkDur(tq.at-L[0].at):""; // lần đầu tra đã thông quan: không biết mất bao lâu
  if(brief)return `<div class="tk-tl brief">${svi("hour")}<span>${ev.map(e=>`${e.h} <small>${tkT(e.at)}</small>`).join(" → ")}${dur?` <b>(${dur})</b>`:""}</span></div>`;
  return `<div class="tk-tl"><div class="tk-tl-h">${svi("hour")}<span>Dòng thời gian tờ khai${dur?` · <b>thông quan sau ${dur}</b>`:""}</span></div><ol>${ev.map(e=>`<li class="${e.tq?"ok":""}"><small>${tkT(e.at)}</small><span>${e.h}</span></li>`).join("")}</ol>
    <small class="muted">Giờ là lúc Sổ tra thấy (máy chủ tra 15 phút/lần, 7h–19h), có thể trễ hơn thực tế tới khoảng 15 phút.</small></div>`}
/* tờ khai đã đi tới đâu mà job còn đứng bước trước: gợi ý bước cần chuyển */
function tkNext(j){const c=tkC(j);if(!c||!c.ok||!isOpen(j.status))return null;const st=j.status;
  if(st!=="Đang khai báo"&&!HQWAIT.includes(st))return null;
  let t=null;
  if(RE_TQ.test(c.status||"")){const k=stIdx("Kiểm hóa"),route=(ROUTES[svcOf(j)]||STAGES.map((_,i)=>i)).map(i=>STAGES[i]);t=route.find(s=>stIdx(s)>k)||null}
  else if(c.lane==="Đỏ")t=stIdx(st)<stIdx("Trình tờ khai cho Hải quan")?"Trình tờ khai cho Hải quan":"Kiểm hóa";
  else if(c.lane==="Vàng")t="Trình tờ khai cho Hải quan";
  else if(st==="Đang khai báo")t="Đã truyền tờ khai";
  return t&&stIdx(t)>stIdx(st)?t:null}
function tkSugHtml(j){const t=tkNext(j);if(!t||!canEdit())return "";const c=tkC(j);
  const why=RE_TQ.test(c.status||"")?`Tờ khai đã ${esc(String(c.status).toLowerCase())}${c.lane?" (luồng "+esc(c.lane)+")":""}${tqKind(c.status)==="bq"?", chưa thông quan: còn nộp kết quả KTCN":tqKind(c.status)==="gp"?", chưa thông quan":""}`:c.lane?`Tờ khai đã phân luồng ${esc(c.lane.toLowerCase())}`:"Tờ khai đã có trên hệ thống hải quan";
  return `<div class="tk-sug">${svi("okc")}<span>${why}.</span><button type="button" class="primary sm" data-st="${esc(t)}">→ ${esc(t)}</button></div>`}
/* ---------- mã vạch: tờ khai thông quan / có mã vạch mà chưa lấy thì nhắc; lấy xong thì đánh dấu ---------- */
const mvTq=j=>{const c=tkC(j);return !!(c&&c.ok&&(c.mv||RE_TQ.test(c.status||"")))};
const mvMissing=j=>isOpen(j.status)&&svcOf(j)!=="VC"&&mvTq(j)&&!j.mvAt&&stIdx(j.status)<=stIdx("Chờ điều xe"); // xe đã chạy / đã sang bảng kê thì chắc chắn đã lấy mã vạch
const MV_FILE=/m[aã]\s*v[aạ]ch|mavach|^mv[\s_.-]/i;
function mvMark(j,on,file){if(on){j.mvAt=Date.now();j.mvBy=window.SOJOB_USER||me();if(file)j.mvFile=file;logH(j,{kind:"note",note:"Đã lấy mã vạch"+(file?": "+file.name:"")})}
  else{delete j.mvAt;delete j.mvBy;delete j.mvFile;logH(j,{kind:"note",note:"Bỏ đánh dấu đã lấy mã vạch"})}queueSave(j)}
/* ---------- đọc bản in tờ khai ECUS (ToKhaiHQ7N / ToKhaiHQ7X, .xlsx / .xls) ----------
 * Vào: lưới ô (mảng các dòng, mỗi dòng mảng chuỗi) của sheet đầu (TKN / TKX). Ra: các trường cho job, null nếu không phải tờ khai.
 * Bản in không ghi mã HQ, chỉ ghi tên viết tắt (CKCDANANG…): đổi sang mã theo danh mục SHAIQUAN của ECUS (TKP_HQ). */
var TKP_HQ = "GIALAMHN=01AC|HQNOIBAI=01B1|DCPNNBHN=01B2|DHHNNBHN=01B3|DHHXNBHN=01B4|HQNOIBAI=01B5|HQNOIBAI=01B6|HQYENBAI=01BT|MYDINHBDHN=01D1|FEDEXBDHN=01D2|UPSBDHN=01D3|HQCPN=01DD|HQBACHN=01E1|DHKBHNHN=01E2|DCPNBHNHN=01E3|HQGIATHUY=01IK|HQHOALAC=01M1|CNCHTHN=01M2|HQBACTL=01NV|HQVIETTRI=01PJ|HQHOALAC=01PL|HQHOABINH=01PQ|HQVINHPHUC=01PR|HQYENVIEN=01SI|GIALAMHN=01TE|HQTSNHAT=02B1|GHHTSNHCM=02B2|GHHTSNHCM=02B4|CSGONKVII=02CC|HQSGKV1=02CI|HQSGKV2=02CV|CTCANGHCM=02CX|HQCPN=02DS|HQLTRUNG=02F1|HQLTRUNG=02F2|HQCNC=02F3|HQSGKV3=02H1|HQSGKV3=02H2|HQSGKV3=02H3|HQSGKV4=02IK|TANASGKVIV=02K1|TRANSGKVIV=02K2|SOTRSGKVIV=02K3|HQCNC=02PG|HQTTHUAN=02PJ|HQTTHUAN=02XE|HQHPKV1=03CC|HQTHAIBINH=03CD|HQHPKV2=03CE|HQDINHVU=03EE|HQKCXKCNHP=03NK|HQKCXKCNHP=03PA|HQHAIDUONG=03PJ|HQHUNGYEN=03PL|HQHPKV3=03TG|TQTTHQKV3=03YY|HQTSNHAT=06B1|HQCPNHCM=06DS|HQTTHUY=10BB|HQXINMAN=10BC|HQSAMPUNPB=10BD|HQSAMPUN=10BF|HQTQUANG=10BI|HQTALUNG=11B1|HQTALUNG=11B2|HQTRALINH=11BE|HQSOCGIANG=11BF|HQPOPEO=11BH|HQLYVAN=11G1|HQLYVAN=11G2|HQBACKAN=11PK|HQTAYTRANG=12B1|HQTTRANGHP=12B2|TAYTRANGDB=12BB|HQLONGSAP=12BE|MALUTHANDB=12BH|HQSONLACK=12BI|HQSONLA=12F1|HQSONLANC=12F2|HQMLTHANG=12H1|HQMLTPT=12H2|SONLADB=12PF|HQQTLAOCAI=13BB|HQMKHUONG=13BC|HQBATXAT=13BD|HQYENBAI=13BT|HQDSLAOCAI=13G1|HQDSLCAIG2=13G2|DNVHNLSON=15B1|DNVCSLSON=15B2|DNVCSLSON=15B3|HQHUUNGHI=15BB|HQCHIMA=15BC|HQCOCNAM=15BD|HQTANTHANH=15BE|NHINHTTLS=15E1|NNUATTLS=15E2|BNGHITTLS=15E3|DNVTTLS=15E4|HQDONGDANG=15SI|DKCNYPBN=18A1|DKCNQVBN=18A2|HQBACNINH=18A3|HQTNGUYEN=18B1|HQTNGUYEN=18B2|HQBACGIANG=18BC|HQYENPHONG=18BE|HQTIENSON=18ID|HQBACKAN=18PK|BLUANMCQN=20B1|KLONGMCQN=20B2|ICDTHANHDAT=20B3|CKMONGCAI=20BB|CKHOANHMO=20BC|CKBPSINH=20BD|CAILANQN=20CD|CKVANGIA=20CE|CKHONGAI=20CF|CKCAMPHA=20CG|CKQTNAMEO=27B1|CKQTNAMEO=27B2|HQLONGSAP=27BE|HQSONLA=27BI|CKTHANHHOA=27F1|CKCNGHISON=27F2|HANAMTH=27NJ|NINHBINHTH=27PC|NAMDINHTH=27PE|HQTHAIBINH=28CD|HQHANAM=28NJ|HQNINHBINH=28PC|HQNAMDINH=28PE|HQHUNGYEN=28PL|HQHNN=28ZZ|CKNAMCAN=29BB|HQTTHUY=29BH|CCUALONA=29C1|CCUALONA=29C2|CKCCUALO=29CC|HQVINH=29PF|CKCAUTREO=30BB|HONGLINHHT=30BE|CKCAUTREO=30BI|CKXUANHAI=30CC|CKCVUNGANG=30F1|CKCVUNGANG=30F2|CKQTCHALO=31BB|CKCAROONG=31BF|CKCHONLA=31CD|CHONLAHLQB=31D1|DHOIHLQB=31D2|CGIANHHLQB=31D3|CKLAOBAO=32BB|CKQTLALAY=32BC|KTMAILBQT=32BD|CKCCUAVIET=32CD|KSOATHQQT=32VG|HQCKADOT=33BA|CKCCHANMAY=33CC|CKCCHANMAY=33CF|HQTHUYAN=33PD|CKSBDANANG=34AB|KCNDANANG=34CC|CKCDANANG=34CE|KCNDANANG=34NG|KCNDN=34NH|HQCKQTBOY=34PD|CKDUNGQUAT=35CB|HQKCNQNGAI=35NC|CKQUYNHON=37CB|HQPHUYEN=37TC|CKLETHANH=38B1|CKLETHANH=38B2|HQCKQTBOY=38BC|HQCKQTBOY=38PD|CKBUPRANG=40B1|DNVIIBRDL=40B2|HQBMTHUOT=40BC|HQDALAT=40D1|DNV2DLATDL=40D2|CKCAMRANH=41AB|CKBUPRANG=41B1|HQNTHUAN=41BH|CKNHATRANG=41CB|CKCCAMRANH=41CC|HQDALAT=41D1|BTHUANDN=41NM|CKVANPHONG=41PE|CTHOPBD=43CN|SONGTHANBD=43IH|DNVMPBD=43K1|DKLHCCMPBD=43K2|DTDCCMPBD=43K3|DBBHQMP=43K4|KCNSTHANBD=43ND|KCNVNSGBD=43NF|VHUONGBD=43NG|VHUONGBD=43PB|HQTDMOT=43PC|DNVMBAITN=45B1|KTMCNMBTN=45B2|PHUOCTANTN=45BD|KATUMTN=45BE|DNVXAMATTN=45C1|DCRXAMATTN=45C2|DNVTBANGTN=45F1|PDONGTBTN=45F2|HQCKCDNA=47D1|HQCKCDNA=47D2|HQCKCDNA=47D3|DNVLBTDN=47I1|DNV2LBTDN=47I2|BIENHOADN=47NB|TNHATDN=47NF|NTRACHDN=47NG|HQBTHUAN=47NM|KCXLBINHDN=47XE|MQTAYLA=48BC|BINHHIEPLA=48BD|HUNGDIENLA=48BE|BENTRELA=48BG|DUCHOALA=48BI|CKCLONGAN=48CF|MYTHOLA=48CG|LHAUBLLA=48F1|DTTBLLA=48F2|THPHUOCDT=49BB|SOTHUONGDT=49BE|THBINHDT=49BF|DINHBADT=49BG|CAOLANHCDT=49C1|SADECCDT=49C2|MYTHOLA=49CG|TINHBIENAG=50BB|HOIDONGAG=50BC|VXUONGAG=50BD|BACDAIAG=50BJ|KBINHAG=50BK|CMYTHOIAG=50CE|CATLOVT=51BE|NVPMYBRVT=51C1|PSAPMVTAU=51C2|CSANBAYVT=51CB|CONDAOVT=51CH|CAIMEPVT=51CI|HATIENKG=53BC|RACHGIAKG=53BE|GTHANHKG=53BK|CHCHONGKG=53CD|CKQTPHUQUOC=53CH|BENTRELA=54BG|CANGCANTHO=54CB|VINHLONGCT=54CD|HQHGCT=54CE|TRAVINHCT=54CF|TAYDOCT=54PH|SOCTRANGCT=54PK|HQCAMAU=59BD|BACLIEUCM=59BE|CNAMCANCM=59CB|CKNAMGIANG=60BD|CNQUANGNAM=60C1|CNQUANGNAM=60C2|HQCKCKYHA=60CB|DNVHOALUBP=61A1|LTHINHHLBP=61A2|DNV2CTBP=61A4|HOALUBP=61BA|HDIEUBP=61BB|CKLTHINH=61BC|CTHANHBP=61PA";
function tkpHqList(ten) {
  ten = String(ten || "").trim().toUpperCase(); if (!ten) return [];
  var out = [], re = new RegExp("(?:^|\|)" + ten.replace(/[^A-Z0-9]/g, "") + "=([0-9A-Z]{4})", "g"), m;
  while ((m = re.exec(TKP_HQ))) out.push(m[1]);
  return out;
}
/* nhap = true: nhận cả tờ in nháp chưa có số tờ khai (tkNo rỗng) */
function tkpDoc(G, nhap) {
  if (!G || !G.length) return null;
  var T = function (v) { if (v === null || v === undefined) return ""; if (typeof v === "number") return String(v); return String(v).replace(/\s+/g, " ").trim(); };
  var R = G.map(function (r) { return (r || []).map(T); });
  var kind = "", i, k;
  for (i = 0; i < Math.min(R.length, 6) && !kind; i++) R[i].forEach(function (v) { if (v === "<IMP>" || /nhập khẩu/i.test(v)) kind = kind || "N"; if (v === "<EXP>" || /xuất khẩu/i.test(v)) kind = kind || "X"; });
  var find = function (lab, from) { for (var r = from || 0; r < R.length; r++) for (var c = 0; c < R[r].length; c++) if (R[r][c] === lab) return [r, c]; return null; };
  var right = function (p) { if (!p) return ""; for (var c = p[1] + 1; c < R[p[0]].length; c++) if (R[p[0]][c]) return R[p[0]][c]; return ""; };
  var val = function (lab) { return right(find(lab)); };
  var tk = val("Số tờ khai").replace(/\.0+$/, "").replace(/\D/g, "");
  if (tk.length !== 12) { if (!nhap || !find("Số tờ khai") || !find("Mã loại hình")) return null; tk = ""; }
  if (!kind) return null;
  var d = (val("Ngày đăng ký").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/) || []);
  var o = { kind: kind, tkNo: tk, tkDate: d[3] ? d[3] + "-" + ("0" + d[2]).slice(-2) + "-" + ("0" + d[1]).slice(-2) : "" };
  o.lane = { "1": "Xanh", "2": "Vàng", "3": "Đỏ" }[val("Mã phân loại kiểm tra").replace(/\.0+$/, "")] || "";
  o.loaiHinh = val("Mã loại hình").split(" ")[0] || "";
  var dauP = find("Số tờ khai đầu tiên"); // tờ khai nhánh (lô trên 50 dòng hàng): số tờ khai đầu tiên + nhánh/tổng
  if (dauP) { var rt = R[dauP[0]].slice(dauP[1] + 1).join(" "), md = rt.match(/\d{12}/), mn = rt.replace(/\d{12}/, " ").match(/(\d{1,2})\s*\/\s*(\d{1,2})/);
    o.tkDau = md && md[0] !== tk ? md[0] : ""; o.nhanh = mn && +mn[2] > 1 ? mn[1] + "/" + mn[2] : ""; }
  o.hqName = val("Tên cơ quan Hải quan tiếp nhận tờ khai");
  o.kho = val("Địa điểm lưu kho").split(" ")[0] || "";
  var L = tkpHqList(o.hqName), kp = o.kho.slice(0, 4);
  o.hqCodes = L; o.hqCode = L.length === 1 ? L[0] : L.indexOf(kp) >= 0 ? kp : "";
  var ben = find(kind === "N" ? "Người nhập khẩu" : "Người xuất khẩu");
  if (ben) for (k = ben[0] + 1; k <= ben[0] + 4 && k < R.length; k++) {
    var c0 = R[k].indexOf("Mã"), c1 = R[k].indexOf("Tên");
    if (c0 >= 0 && !o.mst) o.mst = right([k, c0]).replace(/\s*-\s*/g, "-").replace(/[^\d-]/g, "");
    if (c1 >= 0 && !o.company) o.company = right([k, c1]);
  }
  o.mst = o.mst || ""; o.company = o.company || "";
  if (o.company && !/[a-z]/.test(o.company) && /[à-ỹ]/.test(o.company)) o.company = o.company.toUpperCase(); // ECUS in hoa lẫn chữ thường có dấu
  var vd = find("Số vận đơn"), bl = [];
  if (vd) {
    var v0 = right(vd); if (/^Địa điểm/.test(v0)) v0 = ""; if (v0) bl.push(v0);
    for (k = vd[0] + 1; k <= vd[0] + 5 && k < R.length && !v0; k++) {
      var ix = -1; for (var q = 0; q < R[k].length; q++) if (/^[1-5](\.0)?$/.test(R[k][q])) { ix = q; break; }
      if (ix >= 0) { var b = R[k][ix + 1] || ""; if (b && b !== "-" && !/^(Địa điểm|Phương tiện|Ngày)/.test(b)) bl.push(b); }
    }
  }
  o.bl = bl.map(function (x) { var m = x.match(/^(\d{2})(\d{2})\d{2}(.{5,})$/); return kind === "N" && m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12 ? m[3] : x; }).join(", "); // ECUS ghi ngày vận đơn (ddmmyy) liền trước số B/L
  o.contN = val("Số lượng container").replace(/\.0+$/, "");
  var right2 = function (p) { if (!p) return ""; var a = []; for (var c = p[1] + 1; c < R[p[0]].length && a.length < 2; c++) if (R[p[0]][c]) a.push(R[p[0]][c]); return a.join(" "); };
  o.pkg = right2(find("Số lượng"));
  o.gross = right2(find("Tổng trọng lượng hàng (Gross)"));
  var ds = [], p = 0, mt; while ((mt = find("Mô tả hàng hóa", p))) { var t = right(mt); if (t) ds.push(t); p = mt[0] + 1; }
  o.lines = ds.length; o.desc = ds[0] ? ds[0].split(/#&|\s\(/)[0].trim().slice(0, 80) : "";
  return o;
}
/* SheetJS (đọc cả .xls cũ của ECUS lẫn .xlsx) chỉ tải khi cần */
let SJlib=null;
const loadSJ=()=>SJlib||(SJlib=new Promise((res,rej)=>{if(window.XLSX)return res(window.XLSX);const sc=document.createElement("script");
  sc.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";sc.onload=()=>res(window.XLSX);sc.onerror=()=>{SJlib=null;rej(new Error("Không tải được bộ đọc Excel. Kiểm tra mạng."))};document.head.appendChild(sc)}));
const TK_XL=/\.xlsx?$/i;
async function tkRead(file,nhap){const X=await loadSJ(),wb=X.read(await file.arrayBuffer(),{type:"array"});
  for(const n of wb.SheetNames){const o=tkpDoc(X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:""}),nhap);if(o){o.file=file.name;return tkHqPick(o)}}return null}
/* tên HQ có nhiều mã (danh mục cũ / mới): chọn mã đã dùng nhiều nhất ở các job trước */
function tkHqPick(o){if(o.hqCode||!o.hqCodes.length)return o;const n={};S.all.forEach(j=>{const c=String(j.hqCode||"").toUpperCase();if(o.hqCodes.includes(c))n[c]=(n[c]||0)+(j.hqName===o.hqName?10:1)});
  const best=o.hqCodes.slice().sort((a,b)=>(n[b]||0)-(n[a]||0))[0];if(n[best]){o.hqCode=best}else o.hqGuess=true;return o}
function tkFields(o){const nc=+o.contN||0;
  return {tkNo:o.tkNo,tkDate:o.tkDate,lane:o.lane,hqCode:o.hqCode,mst:o.mst,company:o.company,bl:/^X+$/i.test(o.bl)?"":o.bl,cont:nc?nc+" cont":"",
    cargo:[o.desc+(o.lines>1?` (+${o.lines-1} dòng)`:""),o.pkg,o.gross].filter(Boolean).join(" · ")}}
const TK_LAB={tkNo:"Số tờ khai",tkDate:"Ngày tờ khai",lane:"Luồng",hqCode:"Mã Hải quan",mst:"MST",company:"Công ty / chủ hàng",bl:"Số B/L",cont:"Cont",cargo:"Hàng hoá"};
const TK_HARD=["tkNo","tkDate","lane","hqCode","mst","bl"]; // lấy theo tờ khai (số liệu đã truyền); các ô khác chỉ điền khi đang trống
/* hỏi rồi điền vào job có sẵn */
async function tkApply(j,o){if(!canEdit()){viewWarn();return}
  if(o.tkNo&&tkDig(j.tkNo)&&tkBase(o.tkNo)!==tkBase(j.tkNo)){ // tệp là tờ khai khác của lô (nhánh, loại hình khác)
    const ex=(j.tks||[]).find(t=>tkBase(t.no)===tkBase(o.tkNo)),nh=o.nhanh?"Nhánh "+o.nhanh:"";
    if(ex){ex.no=o.tkNo;if(o.tkDate&&o.tkDate!==j.tkDate)ex.d=o.tkDate;if(LN_W[o.lane])ex.lane=o.lane;if(nh&&!ex.nh)ex.nh=nh;queueSave(j);renderAll(true);toast(`${j.code}: đã cập nhật tờ khai ${o.tkNo} của lô.`);return}
    const br=o.tkDau&&tkBase(o.tkDau)===tkBase(j.tkNo);
    const v=await ask({title:br?"Tờ khai nhánh của lô":"Tờ khai khác số tờ chính",text:br?`${o.tkNo} là tờ khai nhánh ${o.nhanh||""} của ${j.tkNo}. Thêm vào lô ${j.code} để Sổ tra và báo cả tờ này?`
      :`${o.tkNo} khác số tờ chính ${j.tkNo}. Thêm thành tờ khai của lô ${j.code} (giữ tờ chính)? Bấm Huỷ bỏ nếu muốn điền đè lên tờ chính.`,ok:"Thêm vào lô"});
    if(v){tkxAddNos(j,[o.tkNo],{t:Object.assign(nh?{nh}:{},o.tkDate&&o.tkDate!==j.tkDate?{d:o.tkDate}:{},LN_W[o.lane]?{lane:o.lane}:{},o.hqCode&&o.hqCode!==j.hqCode?{hq:o.hqCode}:{})});
      logH(j,{kind:"note",note:`Thêm tờ khai ${o.tkNo}${nh?" ("+nh.toLowerCase()+")":""} vào lô từ tệp ${o.file||""}`});queueSave(j);renderAll(true);toast(`Đã thêm tờ khai ${o.tkNo} vào ${j.code}.`);return}
    if(br)return}
  const F=tkFields(o),rows=[];
  Object.keys(TK_LAB).forEach(k=>{const nv=String(F[k]||"").trim(),cv=String(j[k]||"").trim();if(!nv||nv===cv)return;
    if(k==="tkDate"&&cv&&dmy(cv)===dmy(nv))return;
    const on=!cv||TK_HARD.includes(k);rows.push({k,cv,nv,on})});
  const goStep=isOpen(j.status)&&stIdx(j.status)<stIdx("Đã truyền tờ khai")&&!!(F.tkNo&&F.tkDate&&F.hqCode);
  if(!rows.length&&!goStep){if(o.hqName&&j.hqName!==o.hqName){j.hqName=o.hqName;queueSave(j)}toast(`${j.code}: thông tin trong ${o.file||"tờ khai"} đã khớp với job.`);return}
  const sel=await new Promise(res=>{const d=document.createElement("div");d.className="modal ask";
    d.innerHTML=`<div class="sheet tkap" role="dialog" aria-modal="true"><h2>Điền từ tờ khai</h2>
      <p class="muted">${esc(o.file||"")} · ${o.kind==="X"?"xuất":"nhập"} khẩu ${esc(o.loaiHinh||"")}${o.hqName?" · "+esc(o.hqName):""}${o.hqGuess?` · <b class="warn">chưa rõ mã HQ (${esc(o.hqCodes.join(" / "))}), kiểm tra lại</b>`:""}</p>
      <div class="tkap-l">${rows.map((r,i)=>`<label class="tkap-r"><input type="checkbox" data-i="${i}"${r.on?" checked":""}><span class="tkap-k">${TK_LAB[r.k]}</span><span class="tkap-v">${r.cv?`<s>${esc(r.cv)}</s> → `:""}<b>${esc(r.k==="tkDate"?dmShow(r.nv):r.nv)}</b></span></label>`).join("")}
      ${goStep?`<label class="tkap-r"><input type="checkbox" data-step checked><span class="tkap-k">Chuyển bước</span><span class="tkap-v">${esc(j.status)} → <b>Đã truyền tờ khai</b> (Sổ tự tra tờ khai 15 phút/lần)</span></label>`:""}</div>
      <div class="mrow"><span></span><button type="button" data-c>Huỷ bỏ</button><button class="primary" type="button" data-ok>Điền vào ${esc(j.code)}</button></div></div>`;
    document.body.appendChild(d);const done=v=>{d.remove();res(v)};
    d.querySelector("[data-c]").onclick=()=>done(null);d.addEventListener("click",e=>{if(e.target===d)done(null)});
    d.querySelector("[data-ok]").onclick=()=>done({rows:[...d.querySelectorAll("[data-i]")].filter(x=>x.checked).map(x=>rows[+x.dataset.i]),step:!!d.querySelector("[data-step]:checked")})});
  if(!sel)return;
  sel.rows.forEach(r=>{j[r.k]=r.nv});if(o.hqName)j.hqName=o.hqName;
  if(sel.rows.length)logH(j,{kind:"note",note:`Điền từ tờ khai ${o.file||o.tkNo}: ${sel.rows.map(r=>TK_LAB[r.k].toLowerCase()).join(", ")}`});
  queueSave(j);
  if(sel.step){await moveAndRender(j,"Đã truyền tờ khai");return}
  toast(sel.rows.length?`${j.code}: đã điền ${sel.rows.length} ô từ tờ khai.`:"Không điền ô nào.");renderAll(true)}
async function tkFromFile(j,file){if(!file)return;if(!TK_XL.test(file.name||"")){toast("Chọn tệp tờ khai ECUS dạng Excel (ToKhaiHQ7N_… / ToKhaiHQ7X_… .xlsx / .xls).");return}
  let o=null;try{o=await tkRead(file,true)}catch(e){toast(e.message||String(e));return}
  if(!o&&!j)return thaAI(file);
  if(!o){toast(`${file.name} không phải bản in tờ khai ECUS (ToKhaiHQ7N / ToKhaiHQ7X).`);return}
  if(j)return tkApply(j,o);
  return tkNewJob(o)}
/* tạo job mới từ tờ khai (ô Tạo job) */
/* tên job tạo từ tờ khai (giống bot Zalo): Khai nhập [N cont] - hàng - công ty rút gọn */
function ctyNgan(s){return String(s||"").replace(/^\s*(CÔNG TY|CTY|CT)\.?\s+(TNHH|CỔ PHẦN|CP)?\s*(MỘT THÀNH VIÊN|MTV|HAI THÀNH VIÊN TRỞ LÊN)?\s*/i,"").replace(/\s+(VIỆT NAM|VIETNAM|VN)\.?\s*$/i,"").trim()||String(s||"").trim()}
function tkTitle(o,cont){const d=String(o.desc||"").replace(/\s+/g," ").trim();let h=d.slice(0,32);if(d.length>32)h=h.replace(/[\s,;.-]+\S*$/,"");h=h.trim();
  return `Khai ${o.kind==="X"?"xuất":"nhập"}${cont?" "+cont:""}${h?" "+h:""} - ${ctyNgan(o.company)||o.mst}`}
  /* tờ nháp ↔ tờ chính thức của cùng lô: một bên chưa có số, cùng MST và số B/L, lô còn đang làm */
const blK=s=>String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const tkCung=o=>/\d/.test(o.bl)&&blK(o.bl).length>5&&mstKey(o.mst)?S.all.find(x=>inSpace(x)&&isOpen(x.status)&&(!o.tkNo||!tkDig(x.tkNo))&&mstKey(x.mst)===mstKey(o.mst)&&blK(x.bl)===blK(o.bl)):null;
const tkDup=o=>{const same=x=>!!o.tkNo&&tkAllNos(x).some(n=>tkBase(n)===o.tkNo.slice(0,11));return S.all.find(x=>inSpace(x)&&same(x))||S.all.find(same)||null};
const tkGoc=o=>o.tkDau&&S.all.find(x=>inSpace(x)&&tkAllNos(x).some(n=>tkBase(n)===tkBase(o.tkDau)))||null; // lô chứa tờ đầu tiên của tờ nhánh
const tkNhanhVao=(j,o)=>{tkxAddNos(j,[o.tkNo],{t:Object.assign(o.nhanh?{nh:"Nhánh "+o.nhanh}:{},o.tkDate&&o.tkDate!==j.tkDate?{d:o.tkDate}:{},LN_W[o.lane]?{lane:o.lane}:{})});
  logH(j,{kind:"note",note:`Thêm tờ khai nhánh ${o.tkNo} từ tệp ${o.file||""}`});queueSave(j)};
const tenSo=j=>spaceOn()?(isMine(j)?" vào Việc riêng":" vào Sổ chung"):"";
async function tkNewJob(o){
  const cung=tkCung(o);
  if(cung){const v=await ask({title:"Lô này đã có job",text:`Cùng công ty và số B/L ${o.bl} với ${cung.code} (${cung.title||""}). Mở job đó để điền tiếp từ tờ khai này?`,ok:"Mở "+cung.code});
    if(v){await openJobAny(cung.id);if(S.sel===cung.id)setTimeout(()=>tkApply(cung,o),350)}return}
  const dup=tkDup(o),brOf=dup?null:tkGoc(o);
  if(brOf){const v=await ask({title:"Tờ khai nhánh của lô có sẵn",text:`${o.tkNo} là tờ khai nhánh ${o.nhanh||""} của ${o.tkDau}, đang ở ${brOf.code} (${brOf.title||""}). Thêm vào lô đó thay vì tạo lô mới?`,ok:"Thêm vào "+brOf.code});
    if(v){await openJobAny(brOf.id);const j2=S.all.find(x=>x.id===brOf.id)||brOf;tkNhanhVao(j2,o);renderAll(true);toast(`Đã thêm tờ khai nhánh ${o.tkNo} vào ${j2.code}.`)}return}
  if(dup){const v=await ask({title:"Tờ khai này đã có job",text:`Tờ khai ${o.tkNo} đã nằm ở ${dup.code} (${dup.title||""}). Mở job đó để điền thông tin mới?`,ok:"Mở "+dup.code});
    if(v){await openJobAny(dup.id);if(S.sel===dup.id)setTimeout(()=>tkApply(dup,o),350)}return}
  const j=await tkTao(o);
  toast(!o.tkNo?`Đã tạo ${j.code}${tenSo(j)} từ tờ khai nháp. Có số tờ khai thì thả tờ chính thức vào để điền tiếp.`:`Đã tạo ${j.code}${tenSo(j)} từ tờ khai ${o.tkNo}${j.status==="Đang khai báo"?". Chưa rõ mã Hải quan, điền mã HQ để Sổ tự tra tờ khai.":", Sổ sẽ tự tra trạng thái 15 phút/lần."}`)}
async function tkTao(o){
  const F=tkFields(o),step=F.tkNo&&F.hqCode&&F.tkDate?"Đã truyền tờ khai":"Đang khai báo"; // thiếu ngày TK thì máy chủ không tra được: chưa chuyển bước
  const j=await createJob(Object.assign(F,{title:tkTitle(o,F.cont),source:"Tờ khai ECUS",
    type:o.kind==="X"?"Khai HQ xuất":"Khai HQ nhập",hqName:o.hqName,status:step,summary:`Tạo từ tờ khai ${o.tkNo?"":"nháp "}${o.file||o.tkNo}${o.hqGuess?` (chưa rõ mã HQ: ${o.hqCodes.join(" / ")}, kiểm tra lại)`:""}`}));
  if(j.svcPending)setLotField(j,"service","HQ"); // tờ khai = dịch vụ Hải quan: thêm phí HQ, checklist như bấm chọn
  return j}
const tkPick=document.createElement("input");tkPick.type="file";tkPick.accept=".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";tkPick.hidden=true;document.body.appendChild(tkPick);
tkPick.addEventListener("change",()=>{const f=tkPick.files[0];tkPick.value="";const j=cur();if(f&&j)tkFromFile(j,f)});
/* thẻ Tờ khai trên điện thoại: "⋯" hiện các nút ECUS / Gửi HQ / Tra MST */
document.addEventListener("click",e=>{const tm=e.target.closest&&e.target.closest("[data-tkmore]");if(!tm)return;const t=tm.closest(".tkc-tools");if(t)t.classList.add("open");tm.setAttribute("aria-expanded","true")});
document.addEventListener("toggle",e=>{const d=e.target;if(d&&d.matches&&d.matches("details.lbox-d"))S.lateOpen=d.open?d.dataset.lbid:(S.lateOpen===d.dataset.lbid?null:S.lateOpen)},true);
/* ---------- Tổng hợp → Quét tờ khai: chọn nhiều tệp ECUS một lần (đọc bằng code, không tốn AI) ----------
 * Tờ khai chưa có job → tạo job Việc riêng (mã, công ty, MST, số / ngày TK, luồng, mã HQ) để tự vào Tổng hợp.
 * Tờ khai đã có job (cùng 11 số đầu) → điền ô còn trống; bản sửa mới hơn thì cập nhật số tờ khai. */
const tkScanPick=document.createElement("input");tkScanPick.type="file";tkScanPick.multiple=true;tkScanPick.accept=tkPick.accept;tkScanPick.hidden=true;document.body.appendChild(tkScanPick);
tkScanPick.addEventListener("change",()=>{const fs=[...tkScanPick.files];tkScanPick.value="";if(fs.length)tkScan(fs)});
async function tkScan(files){
  if(!boss()||!canEdit()){viewWarn();return}
  const fs=files.filter(f=>TK_XL.test(f.name||""));if(!fs.length)return toast("Chọn tệp tờ khai ECUS dạng Excel (ToKhaiHQ7N_… / ToKhaiHQ7X_… .xlsx / .xls).");
  toast(`Đang đọc ${fs.length} tệp…`);
  const R=[],bad=[];
  for(const f of fs){try{const o=await tkRead(f);if(o)R.push(o);else bad.push(f.name)}catch(e){bad.push(f.name)}}
  // cùng tờ khai (11 số đầu) nhiều bản sửa: giữ bản sửa mới nhất
  const by=new Map();R.forEach(o=>{const k=o.tkNo.slice(0,11),c=by.get(k);if(!c||o.tkNo>c.tkNo)by.set(k,o)});
  const L=[...by.values()].sort((a,b)=>String(a.tkDate).localeCompare(String(b.tkDate))||(a.tkDau?1:0)-(b.tkDau?1:0)); // tờ khai nhánh sau tờ đầu tiên: gắn vào lô của tờ đầu
  if(!L.length)return toast(`Không tệp nào là bản in tờ khai ECUS${bad.length?` (${bad.slice(0,3).join(", ")}${bad.length>3?"…":""})`:""}.`);
  const old=o=>{const d=dayDiff(o.tkDate);return d!=null&&d<-7};
  const rows=L.map(o=>{const b=o.tkNo.slice(0,11),j=S.all.find(x=>tkBase(x.tkNo)===b)||null,jx=j?null:S.all.find(x=>tkX(x).some(t=>tkBase(t.no)===b))||null;return {o,j,jx}});
  const nNew=rows.filter(r=>!r.j).length,nOld=rows.filter(r=>!r.j&&old(r.o)).length;
  const sel=await new Promise(res=>{const d=document.createElement("div");d.className="modal ask";
    d.innerHTML=`<div class="sheet tkap" role="dialog" aria-modal="true"><h2>Quét ${L.length} tờ khai</h2>
      <p class="muted">${nNew} tờ khai chưa có job sẽ tạo job Việc riêng · ${L.length-nNew} tờ khai đã có job sẽ điền ô còn trống${bad.length?` · bỏ qua ${bad.length} tệp không phải tờ khai`:""}</p>
      <div class="tkap-l">${rows.map((r,i)=>`<label class="tkap-r"><input type="checkbox" data-i="${i}" checked><span class="tkap-k mono">${esc(r.o.tkNo)}</span><span class="tkap-v">${esc(dmShow(r.o.tkDate)||"")} · ${esc(ctyNgan(r.o.company)||r.o.mst)}${r.o.lane?" · "+esc(r.o.lane.toLowerCase()):""} · <b>${r.j?"đã có "+esc(r.j.code):"tạo job mới"}</b>${r.o.hqGuess?' · <b class="warn">chưa rõ mã HQ</b>':""}</span></label>`).join("")}
      ${nOld?`<label class="tkap-r"><input type="checkbox" data-done checked><span class="tkap-k">Tờ khai cũ</span><span class="tkap-v">${nOld} tờ khai quá 7 ngày: tạo thẳng ở bước <b>Hoàn thành</b> (Sổ không tra lại)</span></label>`:""}</div>
      <div class="mrow"><span></span><button type="button" data-c>Huỷ bỏ</button><button class="primary" type="button" data-ok>Thực hiện</button></div></div>`;
    document.body.appendChild(d);const done=v=>{d.remove();res(v)};
    d.querySelector("[data-c]").onclick=()=>done(null);d.addEventListener("click",e=>{if(e.target===d)done(null)});
    d.querySelector("[data-ok]").onclick=()=>done({rows:[...d.querySelectorAll("[data-i]")].filter(x=>x.checked).map(x=>rows[+x.dataset.i]),oldDone:!!d.querySelector("[data-done]:checked")})});
  if(!sel||!sel.rows.length)return;
  if(SPACE!=="mine")await setSpace("mine");
  if(SPACE!=="mine"||!mineOn())return toast("Chưa mở được Việc riêng nên chưa tạo job. Mở Việc riêng rồi quét lại."); // không để job riêng rơi sang Sổ chung
  let mk=0,fill=0;S.bulk=true;S.bulkP=[];S.bulkErr=0;
  try{for(const {o,j,jx} of sel.rows){const F=tkFields(o);
    if(jx){const t=jx.tks.find(t=>tkBase(t.no)===o.tkNo.slice(0,11));if(t&&o.tkNo>tkDig(t.no)){t.no=o.tkNo;delete t.ck;queueSave(jx);fill++}continue} // tờ thêm của lô có sẵn
    const pj=!j&&o.tkDau&&S.all.find(x=>isMine(x)&&tkAllNos(x).some(n=>tkBase(n)===tkBase(o.tkDau)));
    if(pj){tkxAddNos(pj,[o.tkNo],{t:Object.assign(o.nhanh?{nh:"Nhánh "+o.nhanh}:{},o.tkDate&&o.tkDate!==pj.tkDate?{d:o.tkDate}:{},LN_W[o.lane]?{lane:o.lane}:{})});
      logH(pj,{kind:"note",note:`Quét tờ khai ${o.file}: thêm tờ khai nhánh ${o.tkNo}`});queueSave(pj);fill++;continue}
    if(j){const got=Object.keys(TK_LAB).filter(k=>F[k]&&!String(j[k]||"").trim());got.forEach(k=>j[k]=F[k]);
      const cur0=String(j.tkNo||"").replace(/\D/g,"");if(o.tkNo.length===12&&cur0.length===12&&o.tkNo>cur0){j.tkNo=o.tkNo;got.push("tkNo")}
      if(o.hqName&&!j.hqName)j.hqName=o.hqName;
      if(got.length){logH(j,{kind:"note",note:`Quét tờ khai ${o.file}: ${got.map(k=>TK_LAB[k].toLowerCase()).join(", ")}`});queueSave(j);fill++}continue}
    const xong=sel.oldDone&&old(o),step=xong?DONE:F.hqCode&&F.tkDate?"Đã truyền tờ khai":"Đang khai báo";
    const nj=await createJob(Object.assign(F,{title:tkTitle(o,F.cont),source:"Tờ khai ECUS",type:o.kind==="X"?"Khai HQ xuất":"Khai HQ nhập",hqName:o.hqName,status:step,service:"HQ",
      summary:`Tạo từ tờ khai ${o.file||o.tkNo} (Quét tờ khai)${o.hqGuess?` · chưa rõ mã HQ: ${o.hqCodes.join(" / ")}, kiểm tra lại`:""}`}));
    if(!xong){nj.tasks=tplTasks(nj.type);queueSave(nj)}mk++}
    await bulkCho()}
  finally{S.bulk=false;S.bulkP=null}
  renderAll(true);toast(`Quét xong: tạo ${mk} job, điền thêm ${fill} job${S.bulkErr?` · ${S.bulkErr} job chưa lưu được, thử lại`:""}${bad.length?` · bỏ qua ${bad.length} tệp`:""}.`)}
/* ---------- Xem nhanh thẻ job (máy tính): rê chuột 0,5 giây hoặc nhấn Space khi đang trỏ vào thẻ ---------- */
const PEEK={t:0,id:null,hov:null,el:null};
const canHover=()=>matchMedia("(hover:hover) and (pointer:fine)").matches;
function peekEl(){if(!PEEK.el){PEEK.el=document.createElement("div");PEEK.el.id="peek";PEEK.el.hidden=true;PEEK.el.setAttribute("role","dialog");PEEK.el.setAttribute("aria-label","Xem nhanh job");document.body.appendChild(PEEK.el);
  PEEK.el.addEventListener("mouseleave",()=>peekHide(250));PEEK.el.addEventListener("mouseenter",()=>clearTimeout(PEEK.t));
  PEEK.el.addEventListener("click",e=>{const b=e.target.closest("[data-pk]");if(!b)return;const j=S.jobs.find(x=>x.id===PEEK.id);peekHide(0);if(!j)return;
    if(b.dataset.pk==="open")openJob(j.id);else if(b.dataset.pk==="next"){const nx=nextStage(j);if(nx)moveAndRender(j,nx)}
    else if(b.dataset.pk==="copy"){const v=b.dataset.v;navigator.clipboard&&navigator.clipboard.writeText(v).then(()=>toast("Đã chép "+v),()=>{})}})}return PEEK.el}
function peekHTML(j){const dn=dueAll(j),ll=lateLine(j),nx=canEdit()?nextStage(j):null;
  const row=(k,v,cp)=>v?`<dt>${k}</dt><dd>${esc(v)}${cp?` <button type="button" class="ghost sm" data-pk="copy" data-v="${esc(v)}" aria-label="Chép ${k}">${svi("copy")}</button>`:""}</dd>`:"";
  return `<h4>${esc(j.title||"(chưa có tiêu đề)")}</h4><div class="pk-s">${esc(j.code||"")} · ${esc(j.status)}${j.company?" · "+esc(j.company):""}</div>${peekExtra(j)}
    <dl>${row("Tờ khai",j.tkNo,1)}${row("Luồng",j.lane)}${row("B/L",j.bl,1)}${row("Cont",j.cont)}${row("MST",j.mst,1)}${row("Mã HQ",j.hqCode)}${dn.map(d=>row(d.l,d.text.replace(d.l+" ",""))).join("")}${row("Người làm",team()?whoName(whoOf(j)):"")}</dl>
    ${j.blocker?`<p class="pk-w">⚠ ${esc(j.blocker)}</p>`:""}${ll?`<p class="pk-w">${esc(ll.text)}</p>`:""}
    <div class="pk-a"><button type="button" class="primary sm" data-pk="open">Mở job</button>${nx?`<button type="button" class="ghost sm" data-pk="next">→ ${esc(nx)}</button>`:""}</div>`}
/* 01/01/2027: lô đang mở phiếu thì không xem nhanh nữa; đang mở phiếu thì ô xem nhanh của thẻ khác nằm trọn trong phần bảng, hết chỗ thì thôi */
function peekShow(card){const j=S.jobs.find(x=>x.id===card.dataset.peek);if(!j||S.sel===j.id)return;const el=peekEl();PEEK.id=j.id;el.innerHTML=peekHTML(j);el.hidden=false;
  const r=card.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight,d=S.sel&&document.querySelector("#detail"),L=d&&d.offsetWidth?Math.min(innerWidth,d.getBoundingClientRect().left):innerWidth;
  let x=r.right+8,y=Math.min(Math.max(8,r.top),innerHeight-h-8);if(x+w>L-8)x=r.left-w-8;
  if(x<8){x=Math.max(8,Math.min(L-w-8,r.left));if(L<innerWidth){y=r.bottom+8;if(y+h>innerHeight-8)y=r.top-h-8;if(y<8||x+w>L-4){peekHide(0);return}}}
  el.style.left=x+"px";el.style.top=y+"px"}
function peekHide(ms){clearTimeout(PEEK.t);if(!ms){if(PEEK.el)PEEK.el.hidden=true;PEEK.id=null;return}PEEK.t=setTimeout(()=>{if(PEEK.el)PEEK.el.hidden=true;PEEK.id=null},ms)}
document.addEventListener("mouseover",e=>{if(!canHover()||S.view!=="board")return;const c=e.target.closest&&e.target.closest(".kc[data-peek]");
  if(!c){if(PEEK.hov&&!(e.target.closest&&e.target.closest("#peek"))){PEEK.hov=null;peekHide(250)}return}
  if(PEEK.hov===c)return;if(PEEK.bam&&Math.hypot(e.clientX-PEEK.bam[0],e.clientY-PEEK.bam[1])<4)return; // vừa bấm, chuột chưa nhúc nhích: bảng vẽ lại dưới con trỏ, không phải rê vào thẻ
  PEEK.bam=null;PEEK.hov=c;clearTimeout(PEEK.t);if(document.body.classList.contains("dragging"))return;
  PEEK.t=setTimeout(()=>{if(PEEK.hov===c&&document.contains(c))peekShow(c)},PEEK.id?150:550)});
["scroll","dragstart","mousedown"].forEach(ev=>document.addEventListener(ev,e=>{if(ev==="mousedown"){if(e.target.closest&&e.target.closest("#peek"))return;PEEK.bam=[e.clientX,e.clientY]}peekHide(0)},true));
document.addEventListener("keydown",e=>{if(e.key===" "&&PEEK.hov&&S.view==="board"&&!e.target.closest("input,textarea,select,[contenteditable]")&&document.contains(PEEK.hov)){e.preventDefault();PEEK.id?peekHide(0):peekShow(PEEK.hov)}
  else if(e.key==="Escape"&&PEEK.id)peekHide(0)});
