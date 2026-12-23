/* ===== Tab "Việc vặt" (12/2026): việc lẻ của khách, không phải lô đang làm =====
   Mỗi việc là 1 dòng: FWD / khách · Việc cần làm · Trả lời, tiến độ · Xong.
   Lưu chung kho jobs với kind:"vv" (dùng lại tách Sổ chung / Việc riêng, luật Firestore, nhắc hẹn máy chủ, sao lưu),
   nhưng lúc tải đã tách ra S.vvAll nên Quy trình, Báo cáo, Tổng hợp, Bản tin… không bao giờ thấy.
   Bấm Xong: việc rời danh sách, vào "Pool việc vặt" (tìm lại, mở lại được). */
Object.assign(SVI,{
  vv:`<path d="M5.5 6.5h13a1.5 1.5 0 0 1 1.5 1.5v8.5l-4.5 4.5h-10A1.5 1.5 0 0 1 4 19.5V8a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M20 16.5h-3a1.5 1.5 0 0 0-1.5 1.5v3"/><path d="M8 12h8M8 15.5h4.5"/><circle cx="12" cy="4.6" r="2"/><path d="M12 6.6v2.2"/>`, // giấy note có đinh ghim (cùng icon tab Việc vặt)
  vvct:`<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="m9.5 14 2 2 3.5-4"/>`,
  vvtt:`<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4"/><path d="M12 17h.01"/>`,
  vvtk:`<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="m13.5 7.5 3 3"/>`,
  vvgt:`<path d="M4 7h16v12H4z"/><path d="M4 7l3-3h10l3 3"/><path d="M10 12h4"/>`,
  vvkh:`<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>`,
  vvok:`<path d="m5 12.5 4.5 4.5L19 7.5"/>`});
const VVT={ct:"Check chứng từ",tt:"Hỏi thủ tục / HS",tk:"Sửa tờ khai",gt:"Xin giấy tờ",kh:"Khác"};
/* giấy note: mặc định màu theo loại việc, đổi được từng việc (j.vvColor) */
const VVC={y:"Vàng",b:"Xanh dương",p:"Hồng",g:"Xanh lá",o:"Cam",v:"Tím"},VVC_T={ct:"y",tt:"b",tk:"p",gt:"g",kh:"v"};
const vvCol=j=>VVC[j.vvColor]?j.vvColor:(VVC_T[j.vvType]||"y");
const vvDots=(name,cur,attr)=>`<span class="vv-dots" role="radiogroup" aria-label="Màu giấy">${Object.entries(VVC).map(([k,n])=>`<label class="vv-dot c-${k}" title="${n}"><input type="radio" name="${name}" value="${k}"${k===cur?" checked":""}${attr||""} aria-label="${n}"><i></i></label>`).join("")}</span>`;
const VVWAIT=["Khách","Hải quan","Cảng / hãng tàu","FWD"];
S.vvAll=[];S.vv=[];S.vvMine=false;S.vvPool=false;S.vvQ="";S.vvOpen=null;
const isVV=j=>j&&j.kind==="vv";
const vvOpenL=()=>S.vv.filter(j=>!j.done);
const vvName=j=>String(j.company||j.fwd||"").trim();

/* đoán loại việc theo chữ gõ */
function vvGuess(t){t=String(t||"").toLowerCase();
  if(/sửa\s*(tk|tờ khai)|khai bổ sung|kbs|huỷ\s*(tk|tờ khai)|hủy\s*(tk|tờ khai)|sửa tk/.test(t))return "tk";
  if(/check|kiểm tra|soát|đối chiếu|c\/o|co form|bộ ct|chứng từ/.test(t))return "ct";
  if(/xin lại|lấy lại|xin bản|mã vạch|biên lai|bản gốc|giấy/.test(t))return "gt";
  if(/hỏi|thủ tục|mã hs|\bhs\b|thuế|giấy phép|chính sách|cần gì|cần giấy/.test(t))return "tt";
  return "kh"}
/* đoán hạn: hôm nay / mai / thứ 2..7, CN / dd/mm; giờ 10h, 10h30, 10:30 */
function vvDue(t){t=String(t||"").toLowerCase();const now=new Date();let d=null;
  if(/\b(hôm nay|hnay|trong ngày)\b/.test(t))d=new Date(now);
  else if(/\b(ngày mai|mai)\b/.test(t)){d=new Date(now);d.setDate(d.getDate()+1)}
  else{const w=t.match(/\b(thứ|t)\s?([2-7])\b|\b(cn|chủ nhật)\b/);
    if(w){const want=w[3]?0:+w[2]-1;d=new Date(now);let k=(want-d.getDay()+7)%7;if(!k)k=7;d.setDate(d.getDate()+k)}
    else{const m=t.match(/\b(\d{1,2})\/(\d{1,2})\b/);if(m){d=new Date(now.getFullYear(),+m[2]-1,+m[1]);if(d<new Date(now.getFullYear(),now.getMonth(),now.getDate()-60))d.setFullYear(d.getFullYear()+1)}}}
  const h=t.match(/\b(\d{1,2})(?:h|:)(\d{2})?\b/);let tm="";if(h&&+h[1]<24)tm=pad(+h[1])+":"+pad(+(h[2]||0));
  if(!d&&tm)d=new Date(now);
  return {due:d?ymd(d):"",time:tm}}
/* việc lặp lại: gõ "hằng tháng" / "mỗi tuần"; tháng thì hiểu thêm "ngày 5" */
const VVREP={w:"Hằng tuần",m:"Hằng tháng"};
function vvRepGuess(t){t=String(t||"").toLowerCase();if(/(hằng|hàng|mỗi)\s*tháng/.test(t))return "m";if(/(hằng|hàng|mỗi)\s*tuần/.test(t))return "w";return ""}
function vvNextDue(d,rep){const x=dOf(d||TODAY());if(rep==="w")x.setDate(x.getDate()+7);
  else{const day=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+1);x.setDate(Math.min(day,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()))}return ymd(x)}
function vvMonthDay(t){const m=String(t||"").toLowerCase().match(/ngày\s+(\d{1,2})(?!\s*[\/\d])/);if(!m||+m[1]<1||+m[1]>31)return "";
  const n=new Date(),last=y=>new Date(y.getFullYear(),y.getMonth()+1,0).getDate();let d=new Date(n.getFullYear(),n.getMonth(),1);d.setDate(Math.min(+m[1],last(d)));
  if(ymd(d)<TODAY()){d=new Date(n.getFullYear(),n.getMonth()+1,1);d.setDate(Math.min(+m[1],last(d)))}return ymd(d)}
/* tự nhận số tờ khai và mã job có trong câu gõ */
function vvSpot(t){t=String(t||"");const r={tk:"",job:null};
  const m=t.match(/(?:\btk|tờ khai)\s*(?:số\s*)?(\d{5,12})\b/i)||t.match(/\b([13]\d{11})\b/);if(m)r.tk=m[1];
  for(const c of t.toUpperCase().match(/[A-Z0-9]{2,}-[A-Z0-9]{2,}/g)||[]){const j=S.jobs.find(x=>String(x.code||"").toUpperCase()===c);if(j){r.job=j;break}}
  return r}
function vvCopy(text,msg){const ok=()=>toast(msg||"Đã chép, dán vào Zalo hoặc email.",{kind:"ok"}),fb=()=>{try{prompt("Chép đoạn này:",text)}catch(e){}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(ok,fb);else fb()}
/* FWD hay khách: tên đã có trong sổ là FWD thì ghi vào FWD, còn lại là khách */
function vvWho(s){s=String(s||"").trim();if(!s)return {fwd:"",company:""};
  const k=slug(s),fw=new Set(S.jobs.concat(S.vv).map(j=>slug(j.fwd||"")).filter(Boolean));
  if(fw.has(k)){const f=S.jobs.concat(S.vv).find(j=>slug(j.fwd||"")===k);return {fwd:f.fwd,company:""}}
  const c=S.jobs.concat(S.vv).find(j=>slug(j.company||"")===k||(j.company&&slug(custShort(j))===k));
  return {fwd:"",company:c?c.company:s}}
function vvWhoList(){const L=new Set();S.jobs.concat(S.vv).forEach(j=>{if(j.fwd)L.add(String(j.fwd).trim());if(j.company)L.add(String(j.company).trim())});return [...L].filter(Boolean).sort((a,b)=>a.localeCompare(b,"vi")).slice(0,400)}
function vvCode(){const d=new Date(),p=`${mineOn()?"VR":"VV"}${String(d.getFullYear()).slice(2)}${pad(d.getMonth()+1)}${pad(d.getDate())}`;
  const tag=boss()?"":me().replace(/[^a-z]/g,"").slice(0,2).toUpperCase(),re=new RegExp("^"+p+"-"+tag+"(\\d+)$");let n=0;
  S.vvAll.forEach(j=>{const m=re.exec(String(j.code||"").toUpperCase());if(m)n=Math.max(n,+m[1])});return `${p}-${tag}${pad(n+1)}`}
function vvSave(j){j.updatedAt=Date.now();queueSave(j)}
function vvNew(who,text,color){if(!canEdit()){viewWarn();return null}
  text=String(text||"").trim();if(!text){toast("Gõ việc cần làm trước đã.");return null}
  const sp=vvSpot(text),rep=vvRepGuess(text),w=String(who||"").trim()||!sp.job?vvWho(who):{fwd:sp.job.fwd||"",company:sp.job.company||""},d=vvDue(text);
  const due=d.due||(rep==="m"?vvMonthDay(text):"")||(rep?TODAY():"");
  const j={kind:"vv",code:vvCode(),title:text.slice(0,300),fwd:w.fwd,company:w.company,vvType:vvGuess(text),deadline:due,dueTime:d.time,
    vvWait:"",pin:"",log:[],reminders:[],done:false,...(VVC[color]?{vvColor:color}:{}),...(sp.tk?{vvTk:sp.tk}:{}),...(sp.job?{refCode:sp.job.code}:{}),...(rep?{vvRep:rep}:{}),createdAt:Date.now(),updatedAt:Date.now(),history:[]};
  if(team()){j.createdBy=me();j.createdByName=window.SOJOB_USER||me();j.shared=!mineOn();j.assignee=me();j.assigneeName=window.SOJOB_USER||me()}
  logH(j,{kind:"create",note:"Tạo việc vặt"});
  j.id=newId();S.vvNewId=j.id;S.vvAll.unshift(j);applySpace();vvSave(j);vvBadge();
  return j}
/* việc lặp lại: xong kỳ này thì dán ngay note kỳ sau (giữ khách, loại, màu, lưu ý, phí, người giữ) */
function vvSpawnNext(j){let due=vvNextDue(j.deadline||TODAY(),j.vvRep);for(let i=0;due<TODAY()&&i<60;i++)due=vvNextDue(due,j.vvRep);
  const n={kind:"vv",code:vvCode(),title:j.title,fwd:j.fwd||"",company:j.company||"",vvType:j.vvType||"kh",deadline:due,dueTime:j.dueTime||"",vvWait:"",pin:j.pin||"",log:[],reminders:[],done:false,
    vvRep:j.vvRep,...(j.vvColor?{vvColor:j.vvColor}:{}),...(j.vvFee?{vvFee:j.vvFee}:{}),createdAt:Date.now(),updatedAt:Date.now(),history:[]};
  if("shared" in j)n.shared=j.shared;
  if(team()){n.createdBy=me();n.createdByName=window.SOJOB_USER||me();n.assignee=j.assignee||"";n.assigneeName=j.assigneeName||""}
  logH(n,{kind:"create",note:"Tự dán từ việc lặp "+(j.code||"")});n.id=newId();S.vvAll.unshift(n);applySpace();vvSave(n);return n}
function vvLogAdd(j,text){text=String(text||"").trim();if(!text)return;if(!canEdit()){viewWarn();return}
  (j.log=j.log||[]).push({at:Date.now(),by:me(),byName:window.SOJOB_USER||me()||"Tôi",text:text.slice(0,2000)});if(j.log.length>150)j.log=j.log.slice(-150);vvSave(j)}
function vvDone(j,on){if(!canEdit()){viewWarn();return}
  if(on){j.done=true;j.doneAt=Date.now();j.doneBy=window.SOJOB_USER||me();j.reminders=(j.reminders||[]).filter(r=>r.sent);delete j.vvXY;logH(j,{kind:"note",note:"Xong việc vặt, chuyển vào Pool"});
    if(VVREP[j.vvRep]&&!j.vvRepNext){const n=vvSpawnNext(j);if(n){j.vvRepNext=n.id;logH(j,{kind:"note",note:"Dán note kỳ sau "+n.code+", hạn "+dmShow(n.deadline)})}}}
  else{j.done=false;delete j.doneAt;delete j.doneBy;logH(j,{kind:"note",note:"Mở lại việc vặt"})}
  vvSave(j);vvBadge()}

/* ---------- hiển thị ---------- */
const vvAgo=at=>{if(!at)return "";const d=new Date(at),t=pad(d.getHours())+":"+pad(d.getMinutes()),k=ymd(d),td=TODAY();
  if(k===td)return t;const y=new Date();y.setDate(y.getDate()-1);if(k===ymd(y))return "hôm qua "+t;return dmShow(k)+" "+t};
function vvDuePill(j){if(j.done)return `<span class="vv-due ok">Xong ${esc(vvAgo(j.doneAt))}</span>`;
  const d=j.deadline;if(!d)return `<span class="vv-due">Chưa hạn</span>`;const td=TODAY(),diff=Math.round((dOf(d)-dOf(td))/864e5),tm=j.dueTime?" "+esc(j.dueTime):"";
  if(diff<0)return `<span class="vv-due bad">QUÁ ${-diff} NGÀY</span>`;
  if(diff===0)return `<span class="vv-due warn">HÔM NAY${tm}</span>`;
  if(diff===1)return `<span class="vv-due">Mai${tm}</span>`;
  if(diff<7)return `<span class="vv-due">${WDF[wdI(d)]}${tm}</span>`;
  return `<span class="vv-due">${dmShow(d)}${tm}</span>`}
const vvWaitDays=j=>j.vvWaitAt?Math.max(0,Math.round((dOf(TODAY())-dOf(ymd(new Date(j.vvWaitAt))))/864e5)):0;
const vvWaitWho=j=>j.vvWait==="FWD"?"FWD":String(j.vvWait||"").toLowerCase();
function vvWaitChip(j){const n=vvWaitDays(j);
  return `<span class="vv-wait${n>=2?" old":""}"${n>=2?` title="Chờ ${n} ngày rồi, nên hỏi lại"`:""}>Chờ ${esc(vvWaitWho(j))}${n?` · ${n} ngày`:""}${j.vvNudge?` · đã nhắc ${j.vvNudge}`:""}</span>`}
function vvNudgeText(j){const what=[j.title,j.vvTk&&!String(j.title).includes(j.vvTk)?"TK "+j.vvTk:"",j.refCode&&codeOut({code:j.refCode,shared:true})?"lô "+j.refCode:""].filter(Boolean).join(" · ");
  return ["Chào anh/chị,","Bên em vẫn đang chờ phản hồi về việc: "+what+(j.vvWaitAt?" (từ ngày "+dmShow(ymd(new Date(j.vvWaitAt)))+")":"")+".","Anh/chị xem giúp em và báo lại sớm nhé. Em cảm ơn!"].join(String.fromCharCode(10))}
function vvNudge(j){if(!canEdit()){viewWarn();return}vvCopy(vvNudgeText(j),"Đã chép tin nhắc lại, dán vào Zalo hoặc email.");
  j.vvNudge=(j.vvNudge||0)+1;j.vvNudgeAt=Date.now();logH(j,{kind:"note",note:"Nhắc lại "+vvWaitWho(j)+" lần "+j.vvNudge});vvSave(j);vvRe()}
const vvHot=j=>!j.done&&j.deadline&&j.deadline<=TODAY();
const vvAv=(n,m)=>{n=String(n||"").trim();if(!n)return `<span class="vv-av no" title="Chưa ai nhận">?</span>`;
  const c=["#0A84FF","#E0457B","#30A46C","#C26A00","#8E44C9","#0B6E7A"][[...String(m||n)].reduce((a,ch)=>a+ch.charCodeAt(0),0)%6];
  return `<span class="vv-av" style="background:${c}" title="${esc(n)}">${esc(n.slice(0,1).toUpperCase())}</span>`};
/* Chỗ note đã kéo trên bảng: lệch bao nhiêu so với ô xếp sẵn; đổi nhóm (quá hạn/chờ/đang làm) thì về chỗ mới */
const vvLane=j=>vvHot(j)?"hot":j.vvWait?"wait":"rest";
const vvXY=j=>{const p=j.vvXY;return p&&!j.done&&p.l===vvLane(j)&&(p.x||p.y)?p:null};
const vvRot=id=>{let h=0;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))|0;return ((Math.abs(h)%9)-4)*.35}; // nghiêng nhẹ, cố định theo việc
function vvNote(j){const L=j.log||[],last=L[L.length-1],t=j.vvType||"kh",od=!j.done&&j.deadline&&j.deadline<TODAY(),hot=vvHot(j),st=j.done?"done":hot?"hot":j.vvWait?"wait":"";
  const who=j.company?custShort(j)||j.company:"",isNew=S.vvNewId===j.id,xy=vvXY(j);
  return `<article class="vv-note c-${vvCol(j)}${st?" s-"+st:""}${isNew?" vv-land":""}${xy?" vv-moved":""}" style="--r:${vvRot(j.id)}deg${xy?`;--dx:${xy.x}px;--dy:${xy.y}px`:""}"data-vvo="${esc(j.id)}" data-vvid="${esc(j.id)}" tabindex="0" aria-label="${esc(j.title)}">
  <i class="vv-pin3" aria-hidden="true"></i>
  <div class="vv-paper">${od?`<span class="vv-stamp">QUÁ HẠN</span>`:""}
    <div class="vv-tags"><span class="vv-ty t-${t}">${svi("vv"+t)}${VVT[t]||"Khác"}</span>${VVREP[j.vvRep]?`<span class="vv-chip" title="Việc lặp lại">${svi("refresh")}${VVREP[j.vvRep]}</span>`:""}${j.vvFee?`<span class="vv-chip fee" title="Phí thu khách">${fmt(j.vvFee)} đ</span>`:""}</div>
    <div class="vv-nt">${esc(j.title)}</div>
    ${who||j.fwd?`<div class="vv-nw">${j.fwd?`${esc(j.fwd)}${who?" · ":""}`:""}${who?`<b>${esc(who)}</b>`:""}${j.refCode&&j.refCode!==j.toJob?` <span class="vv-ref">${svi("folder")}${esc(j.refCode)}</span>`:""}${vvJobOf(j)?` <span class="vv-ref vv-isjob" title="Đã chuyển qua Quy trình">${svi("right")}${esc(j.toJob)}</span>`:""}${j.vvTk?` <span class="vv-tkno">TK ${esc(j.vvTk)}</span>`:""}</div>`:""}
    ${j.pin?`<div class="vv-npin">${svi("pin")}${esc(j.pin)}</div>`:""}
    ${last?`<div class="vv-nl"><small>${esc(last.byName)} · ${esc(vvAgo(last.at))}${L.length>1?` · ${L.length} lần ghi`:""}</small>${esc(last.text)}</div>`:""}
    <div class="vv-nf">${vvDuePill(j)}${j.vvWait&&!j.done?vvWaitChip(j):""}<span class="vv-sp"></span>${vvAv(j.assigneeName,j.assignee)}
      ${j.done?`<button type="button" class="vv-reo" data-vvre="${esc(j.id)}" title="Mở lại, dán lại lên bảng">Mở lại</button>`:`<button type="button" class="vv-ok" data-vvdone="${esc(j.id)}" title="Xong: bóc note cất vào Pool" aria-label="Xong">${svi("vvok")}</button>`}</div>
  </div></article>`}
/* Bảng trắng cao kín màn hình laptop: kéo bảng dài ra đúng bằng phần màn hình còn trống, không sinh thanh cuộn */
function vvFit(){const b=document.querySelector(".vv-board");if(!b)return;b.style.minHeight="";
  if(!matchMedia("(min-width:781px)").matches)return;
  const app=b.closest(".app")||document.body,h=b.offsetHeight,free=Math.floor(innerHeight-app.getBoundingClientRect().bottom-(document.scrollingElement.scrollTop||0))-24;
  if(free>0)b.style.minHeight=(h+free)+"px";vvClampAll()}
/* ---------- kéo note đổi chỗ, chỉ trong khung bảng (laptop, chuột) ---------- */
const vvWide=()=>matchMedia("(min-width:781px)").matches;
const vvOff=n=>[parseFloat(n.style.getPropertyValue("--dx"))||0,parseFloat(n.style.getPropertyValue("--dy"))||0];
function vvBase(n){const r=n.getBoundingClientRect(),[dx,dy]=vvOff(n);return {l:r.left-dx,t:r.top-dy,r:r.right-dx,b:r.bottom-dy}}
function vvClamp(n,base,x,y){const b=n.closest(".vv-board");if(!b)return [x,y];const br=b.getBoundingClientRect(),cs=getComputedStyle(b),k=v=>parseFloat(cs[v])||0;
  const L=br.left+k("borderLeftWidth")+6,R=br.right-k("borderRightWidth")-6,T=br.top+k("borderTopWidth")+14,B=br.bottom-k("borderBottomWidth")-6;
  x=Math.min(Math.max(x,L-base.l),R-base.r);y=Math.min(Math.max(y,T-base.t),B-base.b);return [Math.round(x),Math.round(y)]}
function vvClampAll(){if(!vvWide())return;document.querySelectorAll(".vv-board .vv-note.vv-moved:not(.vv-drag)").forEach(n=>{const [dx,dy]=vvOff(n),[x,y]=vvClamp(n,vvBase(n),dx,dy);
  if(x!==dx||y!==dy){n.style.setProperty("--dx",x+"px");n.style.setProperty("--dy",y+"px")}})}
let vvDrag=null,vvDragEnd=0;
document.addEventListener("pointerdown",e=>{if(e.button!==0||e.pointerType==="touch"||!vvWide())return;
  const n=e.target.closest&&e.target.closest(".vv-board:not(.pool) .vv-note");if(!n||e.target.closest("button,a,input,select,textarea")||!canEdit())return;
  const [dx,dy]=vvOff(n);vvDrag={n,sx:e.clientX,sy:e.clientY,dx,dy,x:dx,y:dy,on:false,pid:e.pointerId}});
document.addEventListener("pointermove",e=>{const d=vvDrag;if(!d||e.pointerId!==d.pid)return;const mx=e.clientX-d.sx,my=e.clientY-d.sy;
  if(!d.on){if(Math.hypot(mx,my)<6)return;d.on=true;d.n.classList.add("vv-drag","vv-moved");d.base=vvBase(d.n);document.body.classList.add("vv-dragging");try{d.n.setPointerCapture(e.pointerId)}catch(_){}}
  e.preventDefault();[d.x,d.y]=vvClamp(d.n,d.base,d.dx+mx,d.dy+my);d.n.style.setProperty("--dx",d.x+"px");d.n.style.setProperty("--dy",d.y+"px")});
function vvDragStop(e){const d=vvDrag;if(!d||(e&&e.pointerId!==d.pid))return;vvDrag=null;if(!d.on)return;
  d.n.classList.remove("vv-drag");document.body.classList.remove("vv-dragging");vvDragEnd=Date.now();
  const j=vvGet(d.n.dataset.vvid);if(!j||(d.x===d.dx&&d.y===d.dy))return;
  if(d.x||d.y)j.vvXY={x:d.x,y:d.y,l:vvLane(j)};else{delete j.vvXY;d.n.classList.remove("vv-moved")}
  vvSave(j);const t=document.querySelector("[data-vvtidy]");if(t)t.hidden=false}
document.addEventListener("pointerup",vvDragStop);document.addEventListener("pointercancel",vvDragStop);
/* vừa kéo xong thì không tính là bấm mở phiếu */
document.addEventListener("click",e=>{if(Date.now()-vvDragEnd<250&&e.target.closest&&e.target.closest(".vv-note")){e.stopPropagation();e.preventDefault();vvDragEnd=0}},true);
function vvTidy(){if(!canEdit()){viewWarn();return}let n=0;S.vv.forEach(j=>{if(j.vvXY){delete j.vvXY;vvSave(j);n++}});renderMain();if(n)toast("Đã xếp gọn lại "+n+" note về chỗ cũ.")}
const vvFitSoon=()=>{clearTimeout(vvFit.t);vvFit.t=setTimeout(()=>requestAnimationFrame(vvFit),60)};
addEventListener("resize",vvFitSoon);
function renderVV(el){
  const open=vvOpenL().filter(j=>!S.vvMine||j.assignee===me()||!j.assignee),done=S.vv.filter(j=>j.done);
  const byDue=(a,b)=>String(a.deadline||"9999").localeCompare(String(b.deadline||"9999"))||String(a.dueTime||"").localeCompare(String(b.dueTime||""))||(a.createdAt||0)-(b.createdAt||0);
  const hot=open.filter(vvHot).sort(byDue),wait=open.filter(j=>!vvHot(j)&&j.vvWait).sort(byDue),rest=open.filter(j=>!vvHot(j)&&!j.vvWait).sort(byDue);
  const grp=(t,L,cls)=>L.length?`<section class="vv-lane ${cls||""}"><h3>${t} <em>${L.length}</em></h3><div class="vv-notes">${L.map(vvNote).join("")}</div></section>`:"";
  const nMine=vvOpenL().filter(j=>j.assignee===me()||!j.assignee).length;
  let body;
  if(S.vvPool){const q=String(S.vvQ||"").trim()?normName(S.vvQ):"",P=done.filter(j=>!q||normName([j.code,j.title,j.fwd,j.company,j.refCode,j.vvTk,j.pin,(j.log||[]).map(x=>x.text).join(" ")].join(" ")).includes(q)).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
    body=`<div class="vv-poolbar"><button type="button" class="vv-back" data-vvpool="0">${svi("left")}Việc đang làm</button><h2>Pool việc vặt <small>${done.length} việc đã xong</small></h2>
      <input type="search" id="vvQ" placeholder="Tìm theo khách, FWD, số tờ khai, nội dung…" value="${esc(S.vvQ||"")}" autocomplete="off"><button type="button" class="vv-feeb" data-vvfee>${svi("rcpt")}Phí việc vặt</button></div>
      <div class="vv-board pool">${P.length?`<div class="vv-notes">${P.slice(0,200).map(vvNote).join("")}</div>`:`<div class="vv-empty">${q?"Không thấy việc nào khớp.":"Chưa có việc vặt nào xong."}</div>`}</div>
      ${P.length>200?`<p class="muted" style="margin:10px 4px">Đang hiện 200 việc mới nhất, gõ tìm để thấy việc cũ hơn.</p>`:""}`}
  else body=`<div class="vv-board"><button type="button" class="vv-tidy" data-vvtidy ${open.some(vvXY)?"":"hidden"} title="Đưa các note đã kéo về chỗ xếp sẵn">${svi("back")}Xếp gọn lại</button>${open.length?grp("Quá hạn &amp; hôm nay",hot,"hot")+grp("Đang chờ người khác trả lời",wait)+grp("Đang làm · sắp tới",rest):
      `<div class="vv-empty"><b>Chưa có việc vặt nào${S.vvMine?" của bạn":""}.</b>Khách nhờ check chứng từ, hỏi thủ tục, sửa tờ khai lô đã xong, xin lại giấy tờ… gõ 1 dòng ở ô trên là xong.</div>`}</div>
    <button type="button" class="vv-pool" data-vvpool="1"><span class="vv-stack" aria-hidden="true"><i class="c-b"></i><i class="c-p"></i><i class="c-y"></i></span><span><b>Pool việc vặt · ${done.length} việc đã xong</b><small>Note bấm ✓ được bóc khỏi bảng, cất vào đây · tìm lại theo khách, FWD, số tờ khai</small></span>${svi("rgt")}</button>`;
  el.innerHTML=`<div class="vv">
    <div class="vv-top"><h1>Việc vặt</h1>
      ${S.vvPool?"":`<form class="vv-new" id="vvNew"><input name="w" list="vvWhoL" placeholder="FWD / khách" autocomplete="off" aria-label="FWD hoặc khách hàng"><input name="t" placeholder="Việc cần làm… (vd: sửa TK đơn giá dòng 2, mai 10h)" autocomplete="off" aria-label="Việc cần làm">${vvDots("c",S.vvPick||"")}<button type="submit" class="primary">${svi("plus")}Dán note</button><datalist id="vvWhoL">${vvWhoList().map(x=>`<option value="${esc(x)}">`).join("")}</datalist></form>`}
      ${team()&&!S.vvPool?`<div class="vv-seg" role="tablist"><button type="button" role="tab" class="${S.vvMine?"":"on"}" data-vvmine="0">Cả nhóm <em>${vvOpenL().length}</em></button><button type="button" role="tab" class="${S.vvMine?"on":""}" data-vvmine="1">Của tôi <em>${nMine}</em></button></div>`:""}</div>
    ${body}</div>`;
  S.vvNewId=null;vvFit();vvFitSoon();
  if(S.vvPool){const q=$("#vvQ");if(q){q.oninput=()=>{S.vvQ=q.value;const p=q.selectionStart;renderVV(el);const n=$("#vvQ");n.focus();try{n.setSelectionRange(p,p)}catch(e){}}}}
}
function vvBadge(){const b=document.getElementById("vvN");if(!b)return;const n=vvOpenL().filter(j=>vvHot(j)&&(j.assignee===me()||!j.assignee)).length;b.hidden=!n;b.textContent=n>99?"99+":n}
const vvRe=()=>{vvBadge();if(S.view==="vv"&&S.loaded&&!document.querySelector(".modal.ask"))renderMain();if(S.vvOpen)vvSheet(S.vvOpen,true)};

/* ---------- phiếu việc: lưu ý, người giữ, hạn, gắn job cũ, toàn bộ ghi chú ---------- */
function vvSheet(id,refresh){const j=S.vvAll.find(x=>x.id===id);let d=document.getElementById("vvSheet");
  if(!j){if(d)d.remove();S.vvOpen=null;return}
  if(refresh&&!d)return;if(refresh&&d&&d.contains(document.activeElement)&&document.activeElement.matches("input,textarea,select"))return; // đang gõ: không vẽ lại
  S.vvOpen=id;if(!d){d=document.createElement("div");d.id="vvSheet";d.className="modal vv-modal";document.body.appendChild(d)}
  const P=team()?peopleAll():[],jobsL=S.jobs.filter(x=>!vvName(j)||slug(x.company||"")===slug(j.company||"")||slug(x.fwd||"")===slug(j.fwd||"")).slice(0,60);
  const L=(j.log||[]).slice().reverse(),H=(j.history||[]).slice(-12).reverse();
  d.innerHTML=`<div class="sheet vv-s" role="dialog" aria-modal="true" aria-label="Việc vặt">
    <div class="vv-sh"><span class="vv-ty t-${j.vvType||"kh"}">${svi("vv"+(j.vvType||"kh"))}${VVT[j.vvType||"kh"]}</span>${vvDuePill(j)}<span class="muted vv-code">${esc(j.code||"")}</span><button type="button" class="vv-x" data-vvx aria-label="Đóng">✕</button></div>
    <textarea class="vv-title" data-vf="title" rows="3" aria-label="Việc cần làm">${esc(j.title)}</textarea>
    <div class="vv-steps">${["Đang làm",...VVWAIT.map(w=>"Chờ "+(w==="FWD"?w:w.toLowerCase()))].map((t,i)=>{const v=i?VVWAIT[i-1]:"";return `<button type="button" class="${(j.vvWait||"")===v&&!j.done?"on":""}" data-vvset="${esc(v)}">${esc(t)}</button>`}).join("")}</div>
    <label class="vv-l">Lưu ý (luôn hiện ở dòng việc)</label><textarea class="vv-pinbox" data-vf="pin" rows="2" placeholder="Vd: chỉ sửa đơn giá dòng 2, không sửa HS; phí 500.000 đ thu khách">${esc(j.pin||"")}</textarea>
    <div class="vv-grid">
      <div class="vv-cl"><span>Màu giấy</span>${vvDots("vvc",vvCol(j),' data-vf="vvColor"')}</div>
      <label><span>Loại việc</span><select data-vf="vvType">${Object.entries(VVT).map(([k,v])=>`<option value="${k}" ${k===(j.vvType||"kh")?"selected":""}>${v}</option>`).join("")}</select></label>
      <label><span>Hạn</span><span class="vv-dt"><input type="date" data-vf="deadline" value="${esc(j.deadline||"")}"><input type="time" data-vf="dueTime" value="${esc(j.dueTime||"")}"></span>${j.done?"":qdHtml('#vvSheet input[data-vf="deadline"]')}</label>
      <label><span>FWD</span><input data-vf="fwd" list="vvWhoL2" value="${esc(j.fwd||"")}" autocomplete="off"></label>
      <label><span>Khách hàng</span><input data-vf="company" list="vvWhoL2" value="${esc(j.company||"")}" autocomplete="off"></label>
      ${team()?`<label><span>Người giữ</span><select data-vf="assignee"><option value="">Chưa ai nhận</option>${P.map(([m,n])=>`<option value="${esc(m)}" ${m===j.assignee?"selected":""}>${esc(n)}</option>`).join("")}</select></label>`:""}
      <label><span>Job cũ (nếu có)</span><input data-vf="refCode" list="vvJobL" value="${esc(j.refCode||"")}" placeholder="Mã job, vd FDI-0416" autocomplete="off"></label>
      <label><span>Số tờ khai</span><input data-vf="vvTk" value="${esc(j.vvTk||"")}" inputmode="numeric" autocomplete="off"></label>
      <label><span>Lặp lại</span><select data-vf="vvRep"><option value="">Không lặp</option>${Object.entries(VVREP).map(([k,v])=>`<option value="${k}" ${k===j.vvRep?"selected":""}>${v}</option>`).join("")}</select></label>
      <label><span>Phí thu khách (đ)</span><input data-vf="vvFee" value="${j.vvFee?fmt(j.vvFee):""}" inputmode="numeric" placeholder="Để trống nếu không tính phí" autocomplete="off"></label>
    </div>
    ${VVREP[j.vvRep]&&!j.done?`<p class="vv-hint">${svi("refresh")}Bấm Xong thì app tự dán note kỳ sau, hạn ${dmShow(vvNextDue(j.deadline||TODAY(),j.vvRep))}.</p>`:""}
    <datalist id="vvWhoL2">${vvWhoList().map(x=>`<option value="${esc(x)}">`).join("")}</datalist><datalist id="vvJobL">${jobsL.map(x=>`<option value="${esc(x.code)}">${esc(custShort(x))} · ${esc(x.title||"")}</option>`).join("")}</datalist>
    <label class="vv-l">Trả lời · tiến độ</label>
    ${j.done?"":`<form class="vv-add big" data-vvadd="${esc(j.id)}"><input name="t" placeholder="Ghi tiến độ / khách trả lời… Enter để lưu" autocomplete="off"><button type="submit" class="primary sm">Ghi</button></form>`}
    <ul class="vv-tl">${L.map(x=>`<li>${vvAv(x.byName,x.by)}<div><div class="vv-lw"><b>${esc(x.byName)}</b> · ${esc(vvAgo(x.at))}</div><div class="vv-bub">${esc(x.text)}</div></div></li>`).join("")||`<li class="vv-none">Chưa có ghi chú.</li>`}
      ${H.length?`<li class="vv-hist">${H.map(h=>`<div>${esc(vvAgo(h.at))} · ${esc(h.by||"")}: ${esc(h.note||(h.kind==="create"?"Tạo việc":h.kind||""))}</div>`).join("")}</li>`:""}</ul>
    ${remList(Object.assign({},j,{status:"Đang khai báo"}))}
    <div class="vv-foot">${j.done?`<button type="button" class="primary" data-vvre="${esc(j.id)}">Mở lại việc này</button>`:`<button type="button" class="vv-done" data-vvdone="${esc(j.id)}">${svi("vvok")}Xong, vào Pool</button>${j.vvWait?`<button type="button" class="vv-nudge" data-vvnudge="${esc(j.id)}" title="Chép sẵn tin hỏi lại để dán vào Zalo / email">${svi("chat")}Nhắc lại ${esc(vvWaitWho(j))}</button>`:""}<button type="button" data-vvrem="${esc(j.id)}">${svi("alarm")}Nhắc tôi</button>`}
      ${(j.refCode&&j.refCode!==j.toJob&&S.jobs.find(x=>x.code===j.refCode))?`<button type="button" data-vvjob="${esc(j.refCode)}">${svi("folder")}Mở job ${esc(j.refCode)}</button>`:""}
      ${vvJobOf(j)?`<button type="button" class="vv-tojob is" data-vvjob="${esc(j.toJob)}">${svi("right")}Đã thành job ${esc(j.toJob)}</button>`:`<button type="button" class="vv-tojob" data-vvtojob="${esc(j.id)}" title="Tạo một lô ở cột Mới nhận của Quy trình, mang theo khách, FWD, số tờ khai và ghi chú">${svi("right")}Chuyển qua Quy trình</button>`}
      <span style="flex:1"></span>${boss()?`<button type="button" class="ghost bad" data-vvdel="${esc(j.id)}">Xoá</button>`:""}</div>
  </div>`}
function vvClose(){const d=document.getElementById("vvSheet");if(d)d.remove();S.vvOpen=null}

/* ---------- thao tác ---------- */
const vvGet=id=>S.vvAll.find(x=>x.id===id);
async function vvWaitAsk(j){const v=await ask({title:"Đang chờ ai trả lời?",fields:[{id:"w",label:"Chờ",type:"select",options:["Không chờ ai (đang làm)",...VVWAIT],value:j.vvWait||"Không chờ ai (đang làm)"}],ok:"Lưu"});
  if(!v)return;vvSetWait(j,v.w===""||/^Không/.test(v.w)?"":v.w)}
function vvSetWait(j,w){if(!canEdit()){viewWarn();return}if((j.vvWait||"")===w)return;j.vvWait=w;if(w)j.vvWaitAt=Date.now();else delete j.vvWaitAt;delete j.vvNudge;logH(j,{kind:"note",note:w?"Chờ "+w.toLowerCase():"Đang làm"});vvSave(j);vvRe()}
async function vvRem(j){const v=await ask({title:"⏰ Nhắc tôi – "+(custShort(j)||j.code),text:"Đến giờ, điện thoại sẽ báo kèm ghi chú (app đang mở thì hiện ngay trên màn hình).",ok:"Đặt nhắc",
    fields:[{id:"o",label:"Khi nào",type:"select",options:REM_OPT,value:REM_OPT[4]},{id:"c",label:"Giờ cụ thể (nếu chọn “Chọn giờ…”)",type:"datetime-local"},{id:"n",label:"Nhắc việc gì",value:j.title.slice(0,120)}]});
  if(!v)return;const at=remAt(v.o,v.c);if(!at||at<Date.now()-6e4)return toast("Giờ nhắc chưa đúng, chọn lại.");
  (j.reminders=j.reminders||[]).push({id:"r"+Date.now().toString(36),at,by:me(),byName:window.SOJOB_USER||me(),note:String(v.n||"").trim().slice(0,200),sent:false});
  j.reminders=j.reminders.filter(r=>!r.sent||Date.now()-r.at<7*864e5).slice(-20);
  const ts=new Date(at).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"});logH(j,{kind:"note",note:"Đặt nhắc lúc "+ts});vvSave(j);vvRe();toast("Đã đặt nhắc lúc "+ts+".")}
const vvJobOf=j=>j.toJob?S.jobs.find(x=>x.code===j.toJob)||null:null;
async function vvToJob(j){if(!canEdit()){viewWarn();return}
  const old=vvJobOf(j);if(old){vvClose();openJobAny(old.id);return}
  const v=await ask({title:"Chuyển qua Quy trình",text:"Tạo một lô mới ở cột Mới nhận, mang theo khách, FWD, số tờ khai và ghi chú của việc này. Việc vặt được cất vào Pool, bấm vào vẫn mở được sang job.",
    fields:[{id:"t",label:"Tên lô",value:String(j.title||"").slice(0,120)}],ok:"Tạo job"});
  if(!v)return;
  const L=(j.log||[]).map(x=>`${x.byName||""} ${dmy(ymd(new Date(x.at)))}: ${x.text}`);
  const raw=[`Từ việc vặt ${j.code}: ${j.title}`,j.pin?"Lưu ý: "+j.pin:"",...L].filter(Boolean).join(String.fromCharCode(10)).slice(0,8000);
  const data={title:String(v.t||j.title).trim().slice(0,120)||j.title,fwd:j.fwd||"",company:j.company||"",tkNo:j.vvTk||"",source:"Khác",summary:j.pin||"",raw,fromVV:j.code};
  if(team()&&j.assignee){data.assignee=j.assignee;data.assigneeName=j.assigneeName||j.assignee}
  vvClose();const nj=await createJob(data);if(!nj)return;
  j.toJob=nj.code;logH(j,{kind:"note",note:"Chuyển qua Quy trình thành job "+nj.code});
  if(!j.done)vvDone(j,true);else vvSave(j);
  vvBadge();S.view="board";renderAll(true);openJobAny(nj.id);
  toast("Đã tạo job "+nj.code+" ở cột Mới nhận. Việc vặt cất vào Pool.",{kind:"ok"})}
function vvDoneUi(j,row){const had=j.vvRepNext;vvDone(j,true);const nx=!had&&j.vvRepNext?vvGet(j.vvRepNext):null;const fin=()=>{vvRe();if(S.vvOpen===j.id)vvClose()};
  row=row||document.querySelector(`.vv-note[data-vvid="${CSS.escape(j.id)}"]`);
  if(row&&!matchMedia("(prefers-reduced-motion: reduce)").matches){row.classList.add("vv-peel");setTimeout(fin,520)}else fin();
  toast("Đã chuyển “"+String(j.title).slice(0,40)+"” vào Pool việc vặt"+(nx?". Đã dán note kỳ sau, hạn "+dmShow(nx.deadline):""),{kind:"ok",act:"Hoàn tác",fn:()=>{vvDone(j,false);vvRe()}})}
document.addEventListener("submit",e=>{const f=e.target;
  if(f.id==="vvNew"){e.preventDefault();const w=f.elements.w.value,t=f.elements.t.value,c=(f.querySelector('input[name="c"]:checked')||{}).value||"";S.vvPick=c;const j=vvNew(w,t,c);if(!j)return;renderMain();
    const n=$("#vvNew");if(n){n.elements.w.value=w;n.elements.t.focus()}
    toast("Đã thêm việc vặt"+(j.deadline?" · hạn "+dmShow(j.deadline)+(j.dueTime?" "+j.dueTime:""):"")+" · loại: "+VVT[j.vvType]+(j.vvTk?" · TK "+j.vvTk:"")+(j.refCode?" · gắn job "+j.refCode:"")+(j.vvRep?" · lặp "+VVREP[j.vvRep].toLowerCase():"")+". Bấm tên việc để sửa.");return}
  if(f.dataset&&f.dataset.vvadd){e.preventDefault();const j=vvGet(f.dataset.vvadd),i=f.elements.t;if(!j||!i.value.trim())return;vvLogAdd(j,i.value);i.value="";
    const inSheet=!!f.closest("#vvSheet");if(inSheet)vvSheet(j.id);if(S.view==="vv")renderMain();if(inSheet){const n=document.querySelector("#vvSheet .vv-add input");n&&n.focus()}}},true);
document.addEventListener("click",e=>{const t=e.target.closest("[data-vvo],[data-vvdone],[data-vvre],[data-vvwait],[data-vvrem],[data-vvpool],[data-vvmine],[data-vvx],[data-vvset],[data-vvdel],[data-vvjob],[data-vvtojob],[data-vvtidy],[data-vvnudge],[data-vvfee],[data-vvfeex],[data-vvfeecp]");
  if(!t){const d=e.target.closest("#vvSheet");if(d&&e.target===d)vvClose();return}
  const D=t.dataset;
  if(D.vvo){vvSheet(D.vvo);return}
  if(D.vvx!=null){vvClose();return}
  if(D.vvtidy!=null){vvTidy();return}
  if(D.vvfee!=null){vvFeeView();return}
  if(D.vvfeex!=null){vvFeeClose();return}
  if(D.vvfeecp!=null){vvFeeCopy();return}
  if(D.vvpool!=null){S.vvPool=D.vvpool==="1";renderMain();window.scrollTo&&window.scrollTo(0,0);return}
  if(D.vvmine!=null){S.vvMine=D.vvmine==="1";renderMain();return}
  if(D.vvjob){const x=S.jobs.find(y=>y.code===D.vvjob);if(x){vvClose();openJobAny(x.id)}return}
  if(D.vvset!=null){const j=vvGet(S.vvOpen);if(j){if(j.done)vvDone(j,false);vvSetWait(j,D.vvset)}return}
  const j=vvGet(D.vvdone||D.vvre||D.vvwait||D.vvrem||D.vvdel||D.vvtojob||D.vvnudge);if(!j)return;
  if(D.vvnudge){vvNudge(j);return}
  if(D.vvtojob){vvToJob(j);return}
  if(D.vvdone){vvDoneUi(j,t.closest(".vv-note"));return}
  if(D.vvre){vvDone(j,false);vvRe();toast("Đã mở lại, việc về danh sách đang làm.");return}
  if(D.vvwait){vvWaitAsk(j);return}
  if(D.vvrem){vvRem(j);return}
  if(D.vvdel){if(!confirm("Xoá hẳn việc vặt này? Không khôi phục được (muốn cất đi thì bấm Xong)."))return;
    const path="jobs/"+j.id;S.vvAll=S.vvAll.filter(x=>x.id!==j.id);applySpace();clearTimeout(timers[path]);delete timers[path];dirty.delete(path);
    (chains[path]||Promise.resolve()).then(()=>db&&db.doc(path).delete()).catch(()=>toast("Chưa xoá được, thử lại."));vvClose();vvRe();toast("Đã xoá việc vặt.")}});
document.addEventListener("change",e=>{const f=e.target.closest&&e.target.closest("#vvSheet [data-vf]");if(!f)return;const j=vvGet(S.vvOpen);if(!j)return;if(!canEdit()){viewWarn();vvSheet(j.id);return}
  const k=f.dataset.vf;let v=String(f.value||"").trim();if(k==="title"&&!v){f.value=j.title;return}
  if(k==="vvFee"){const n=+v.replace(/\D/g,"")||0;if((j.vvFee||0)!==n){if(n)j.vvFee=n;else delete j.vvFee;logH(j,{kind:"note",note:n?"Phí thu khách "+fmt(n)+" đ":"Bỏ phí thu khách"});vvSave(j);if(S.view==="vv")renderMain()}vvSheet(j.id);return}
  if(k==="vvRep"&&v&&!j.deadline){j.deadline=TODAY()}
  if(k==="vvTk")v=v.replace(/\D/g,"").slice(0,12);
  if((j[k]||"")===v)return;
  if(k==="assignee"){j.assignee=v;j.assigneeName=v?whoName(v):"";logH(j,{kind:"note",note:"Giao cho "+(j.assigneeName||"chưa ai")})}
  else{j[k]=v;if(k==="deadline")logH(j,{kind:"note",note:"Đổi hạn: "+(v?dmShow(v):"bỏ hạn")});if(k==="pin")logH(j,{kind:"note",note:"Sửa lưu ý"})}
  vvSave(j);vvBadge();if(S.view==="vv")renderMain();if(["vvType","deadline","dueTime","assignee","vvColor","vvRep"].includes(k))vvSheet(j.id)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.getElementById("vvFeeM")&&!document.querySelector(".modal.ask")){e.stopPropagation();vvFeeClose()}},true);
document.addEventListener("change",e=>{if(e.target&&e.target.id==="vvFeeMon")vvFeeView(e.target.value)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&S.vvOpen&&!document.querySelector(".modal.ask")){e.stopPropagation();vvClose()}},true);
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("vv-note")){e.preventDefault();vvSheet(e.target.dataset.vvid)}});

/* nhắc khi app đang mở (máy chủ cũng nhắc lên điện thoại qua nhacHen, cùng trường reminders) */
function vvRemTick(){if(!S.loaded)return;const now=Date.now();
  S.vvAll.forEach(j=>(j.reminders||[]).forEach(r=>{if(r.sent||r.by!==me()||r.at>now||!inSpace(j))return;r.sent=true;r.sentBy="app";vvSave(j);if(j.done)return;
    toast(`⏰ ${custShort(j)||j.code}: ${r.note||"đến giờ nhắc"}`);try{nBeep()}catch(e){}
    if(document.hidden&&window.Notification&&Notification.permission==="granted")try{const n=new Notification(`⏰ Việc vặt · ${custShort(j)||j.code}`,{body:r.note||j.title||"",tag:"rem-"+r.id,icon:"icon-192.png"});n.onclick=()=>{window.focus();vvOpenAny(j.id);n.close()}}catch(e){}}))}
setInterval(vvRemTick,30000);
async function vvOpenAny(id){const j=vvGet(id);if(!j)return false;const inTeam=!(boss()&&isMine(j));
  if(inTeam&&SPACE==="mine")await setSpace("team");if(!inTeam&&SPACE!=="mine")await setSpace("mine");
  S.vvPool=!!j.done;S.view="vv";renderMain();vvSheet(id);return true}
function vvFix(j){if(!Array.isArray(j.history))j.history=[];if(!Array.isArray(j.log))j.log=[];if(!VVT[j.vvType])j.vvType="kh";j.done=!!j.done;return j}
/* ---------- Phí việc vặt theo tháng: gom theo khách để đưa vào bảng kê phí ---------- */
function vvFeeRows(mon){return S.vv.filter(j=>j.vvFee&&j.done&&j.doneAt&&ymd(new Date(j.doneAt)).slice(0,7)===mon)
  .map(j=>({j,k:(j.company?custShort(j):"")||j.fwd||"(chưa ghi khách)",d:ymd(new Date(j.doneAt))}))
  .sort((a,b)=>a.k.localeCompare(b.k,"vi")||a.d.localeCompare(b.d))}
function vvFeeView(mon){mon=mon||S.vvFeeMon||TODAY().slice(0,7);S.vvFeeMon=mon;const R=vvFeeRows(mon),G={};R.forEach(r=>(G[r.k]=G[r.k]||[]).push(r));
  const sum=L=>L.reduce((a,r)=>a+(+r.j.vvFee||0),0),tot=sum(R);
  let d=document.getElementById("vvFeeM");if(!d){d=document.createElement("div");d.id="vvFeeM";d.className="modal vv-modal";d.addEventListener("click",e=>{if(e.target===d)vvFeeClose()});document.body.appendChild(d)}
  d.innerHTML=`<div class="sheet vv-s vv-fee" role="dialog" aria-modal="true" aria-label="Phí việc vặt">
    <div class="vv-sh"><h2>Phí việc vặt</h2><input type="month" id="vvFeeMon" value="${esc(mon)}" aria-label="Tháng"><button type="button" class="vv-x" data-vvfeex aria-label="Đóng">✕</button></div>
    <p class="muted">Các việc vặt đã xong có ghi phí thu khách, tính theo ngày bấm Xong. Bấm Chép bảng rồi dán vào Excel bảng kê.</p>
    ${R.length?Object.entries(G).map(([k,L])=>`<section class="vv-feeg"><h3><span>${esc(k)}</span><b>${fmt(sum(L))} đ</b></h3><table>${L.map(r=>`<tr data-vvo="${esc(r.j.id)}"><td>${dmShow(r.d)}</td><td>${esc(r.j.title)}${r.j.vvTk?` <span class="muted">· TK ${esc(r.j.vvTk)}</span>`:""}</td><td class="n">${fmt(r.j.vvFee)}</td></tr>`).join("")}</table></section>`).join("")
      :`<div class="vv-none">Tháng ${esc(mon.slice(5)+"/"+mon.slice(0,4))} chưa có việc vặt đã xong nào ghi phí. Mở việc, điền ô “Phí thu khách”, bấm Xong là hiện ở đây.</div>`}
    <div class="vv-foot"><b class="vv-feet">Tổng ${fmt(tot)} đ · ${R.length} việc</b><span style="flex:1"></span>${R.length?`<button type="button" class="primary" data-vvfeecp>${svi("copy")}Chép bảng</button>`:""}<button type="button" data-vvfeex>Đóng</button></div>
  </div>`}
function vvFeeClose(){const d=document.getElementById("vvFeeM");if(d)d.remove()}
function vvFeeCopy(){const T=String.fromCharCode(9),N=String.fromCharCode(10),R=vvFeeRows(S.vvFeeMon||TODAY().slice(0,7));
  const L=[["Khách","Ngày xong","Việc","Số tờ khai","Phí (đ)"].join(T),...R.map(r=>[r.k,dmy(r.d),String(r.j.title).replace(/\s+/g," "),r.j.vvTk||"",r.j.vvFee].join(T))];
  vvCopy(L.join(N),"Đã chép "+R.length+" dòng, dán vào Excel.")}
