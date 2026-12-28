/* ---------- Hẹn giờ nhắc từng job: máy chủ gửi lên điện thoại đúng giờ; app đang mở thì hiện ngay ---------- */
const REM_OPT=["30 phút nữa","1 giờ nữa","2 giờ nữa","Chiều nay 14h","8h sáng mai","Chọn giờ…"];
function remAt(o,custom){const d=new Date(),h=(x,m=0)=>{const t=new Date();t.setHours(x,m,0,0);return t};
  if(o===REM_OPT[0])return Date.now()+30*6e4;if(o===REM_OPT[1])return Date.now()+60*6e4;if(o===REM_OPT[2])return Date.now()+120*6e4;
  if(o===REM_OPT[3]){const t=h(14);return t>d?+t:+t+864e5}if(o===REM_OPT[4]){const t=h(8);t.setDate(t.getDate()+1);return +t}
  const c=custom?new Date(custom):null;return c&&!isNaN(c)?+c:0}
async function remAdd(j,note){
  if(!canEdit()){viewWarn();return} // Chỉ xem: không lưu được nên không cho đặt (trước đây vẫn báo "Đã đặt nhắc")
  if(!remOn(j))return toast(j.status==="Mới nhận"?"Job còn ở Mới nhận nên Sổ chưa nhắc. Chuyển sang bước sau rồi đặt nhắc.":"Job đã xong nên không đặt nhắc nữa.");
  const v=await ask({title:"⏰ Nhắc tôi – "+j.code,text:"Đến giờ, điện thoại sẽ báo kèm ghi chú (app đang mở thì hiện ngay trên màn hình).",ok:"Đặt nhắc",
    fields:[{id:"o",label:"Khi nào",type:"select",options:REM_OPT,value:REM_OPT[1]},{id:"c",label:"Giờ cụ thể (nếu chọn “Chọn giờ…”)",type:"datetime-local"},{id:"n",label:"Nhắc việc gì",value:note||"",list:["Gọi hãng tàu lấy D/O","Hỏi khách chứng từ còn thiếu","Kiểm tra tờ khai đã thông quan chưa","Đặt xe","Gửi debit cho khách","Gọi khách thanh toán"]}]});
  if(!v)return;const at=remAt(v.o,v.c);if(!at||at<Date.now()-6e4)return toast("Giờ nhắc chưa đúng, chọn lại.");
  (j.reminders=j.reminders||[]).push({id:"r"+Date.now().toString(36),at,by:me(),byName:window.SOJOB_USER||me(),note:String(v.n||"").trim().slice(0,200),sent:false});
  j.reminders=j.reminders.filter(r=>!r.sent||Date.now()-r.at<7*864e5).slice(-20);
  logH(j,{kind:"note",note:"Đặt nhắc lúc "+new Date(at).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})+(v.n?": "+v.n:"")});
  queueSave(j);renderAll(true);toast("Đã đặt nhắc lúc "+new Date(at).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})+".")}
function remDel(j,id){j.reminders=(j.reminders||[]).filter(r=>r.id!==id);queueSave(j);renderAll(true)}
const remOn=j=>isOpen(j.status)&&j.status!=="Mới nhận"; // chỉ nhắc job đang làm
function remList(j){const L=(j.reminders||[]).filter(r=>!r.sent&&r.by===me());if(!L.length||!remOn(j))return "";
  return `<div class="remlist">${L.sort((a,b)=>a.at-b.at).map(r=>`<span class="rem">${svi("alarm")}${esc(new Date(r.at).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"}))}${r.note?" · "+esc(r.note):""}<button type="button" class="x" data-act="remDel" data-rid="${esc(r.id)}" aria-label="Bỏ nhắc">${gl("x")}</button></span>`).join("")}</div>`}
function remTick(){if(!S.loaded)return;const now=Date.now();
  S.all.forEach(j=>(j.reminders||[]).forEach(r=>{if(r.sent||r.by!==me()||r.at>now||!inSpace(j))return;r.sent=true;r.sentBy="app";queueSave(j);
    if(!remOn(j)){r.sentBy="bo-qua-job-xong";return} // job Mới nhận / Hoàn thành / Thất bại: không nhắc
    toast(`⏰ ${j.code}: ${r.note||"đến giờ nhắc"}`);nBeep();try{const pj={id:j.id,code:j.code,title:j.title,chatByName:"⏰ Nhắc việc",chatLast:r.note||"Đến giờ nhắc"};chatPop(pj)}catch(e){}
    if(document.hidden&&window.Notification&&Notification.permission==="granted")try{const n=new Notification(`⏰ ${j.code} · nhắc việc`,{body:r.note||j.title||"",tag:"rem-"+r.id,icon:"icon-192.png"});n.onclick=()=>{window.focus();openJobAny(j.id);n.close()}}catch(e){}}))}
setInterval(remTick,30000);
/* ---------- Quy trình: chọn nhiều thẻ để chuyển bước / giao người / đánh dấu gấp một lần ---------- */
S.bulkOn=false;S.bulk=new Set();
function bulkBar(){let b=document.getElementById("bulkbar");if(!S.bulkOn||S.view!=="board"){b?.remove();return}
  if(!b){b=document.createElement("div");b.id="bulkbar";b.className="bulkbar";document.body.appendChild(b)}
  const n=S.bulk.size,P=peopleAll();
  b.innerHTML=`<b>${n} thẻ đã chọn</b>${n?`<select data-bulk="move" aria-label="Chuyển sang bước"><option value="">→ Chuyển sang bước…</option>${STAGES.map(st=>`<option value="${esc(st)}">${esc(st)}</option>`).join("")}</select>
    ${team()&&SPACE!=="mine"?`<select data-bulk="asg" aria-label="Giao cho"><option value="">Giao cho…</option>${P.map(([m,nm])=>`<option value="${esc(m)}">${esc(nm)}</option>`).join("")}</select>`:""}
    <button type="button" class="sm" data-bulk="urg">${svi("zap")}Đánh dấu gấp</button>`:`<span class="muted">Bấm vào các thẻ để chọn</span>`}
    <button type="button" class="sm ghost" data-bulk="clear">Bỏ chọn</button><button type="button" class="sm" data-bulk="toggle">Xong</button>`}
document.addEventListener("click",async e=>{
  const t=e.target.closest("[data-bulk]");
  if(t&&t.tagName==="BUTTON"){e.preventDefault();const k=t.dataset.bulk;
    if(k==="toggle"){S.bulkOn=!S.bulkOn;S.bulk.clear();renderAll(false);bulkBar();return}
    if(k==="clear"){S.bulk.clear();renderMain();bulkBar();return}
    if(k==="urg"){const js=[...S.bulk].map(id=>S.all.find(x=>x.id===id)).filter(Boolean);js.forEach(j=>{j.priority="Gấp";logH(j,{kind:"note",note:"Đánh dấu gấp"});queueSave(j)});toast(`Đã đánh dấu gấp ${js.length} lô.`);S.bulk.clear();renderAll(false);bulkBar();return}}
  if(S.bulkOn&&S.view==="board"){const c=e.target.closest(".kc[data-open]");if(c&&!e.target.closest(".mn")){e.preventDefault();e.stopPropagation();const id=c.dataset.open;S.bulk.has(id)?S.bulk.delete(id):S.bulk.add(id);c.classList.toggle("bsel",S.bulk.has(id));bulkBar()}}
},true);
document.addEventListener("change",async e=>{const t=e.target.closest("select[data-bulk]");if(!t||!t.value)return;const v=t.value,js=[...S.bulk].map(id=>S.all.find(x=>x.id===id)).filter(Boolean);
  if(t.dataset.bulk==="move"){let ok=0,no=0;for(const j of js){try{(await moveJob(j,v))?ok++:no++}catch(x){no++}}toast(`Đã chuyển ${ok} lô sang “${v}”${no?`, ${no} lô chưa chuyển được (thiếu thông tin hoặc quá hạn chưa ghi lý do)`:""}.`)}
  if(t.dataset.bulk==="asg"){const n=whoName(v);js.forEach(j=>{if(whoOf(j)===v)return;j.assignee=v;j.assigneeName=n;logH(j,{kind:"note",note:"Giao cho "+n});queueSave(j);if(v!==me())postJobMsg(j,`📌 Giao job này cho @${n}`,{tags:[v],tagN:[n]})});toast(`Đã giao ${js.length} lô cho ${n}.`)}
  S.bulk.clear();renderAll(false);bulkBar()});
/* Thử thông báo: máy chủ gửi 1 tin tới mọi máy của chính mình, báo lại số máy nhận */
async function pushTest(){
  if(!PUSH_URL||!window.firebase)return toast("Bản này chưa nối máy chủ thông báo.");
  if(window.Notification&&Notification.permission!=="granted"){try{await pushSetup()}catch(e){}if(Notification.permission!=="granted")return toast("Máy này chưa cho phép thông báo. Bấm Cho phép khi trình duyệt hỏi, rồi thử lại.")}
  try{await pushSetup()}catch(e){}
  toast("Đang gửi thông báo thử…");
  try{const token=await firebase.auth().currentUser.getIdToken();
    const r=await fetch(PUSH_URL,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({test:true,token})});const o=await r.json();
    if(!o.ok)return toast("Chưa gửi được: "+(o.msg||"lỗi máy chủ"));
    toast(o.sent?`Đã gửi tới ${o.sent} máy của bạn${o.xoa?` (đã dọn ${o.xoa} máy cũ không còn dùng)`:""}. Chờ vài giây để thông báo hiện.`:`Không máy nào nhận được (đang đăng ký ${o.may||0} máy${o.xoa?`, vừa dọn ${o.xoa} máy hỏng`:""}). Mở app trên điện thoại, cho phép thông báo rồi thử lại.`)}
  catch(e){toast("Không kết nối được máy chủ thông báo. Thử lại sau.")}}
try{localStorage.removeItem("sojob.ui")}catch(e){}
/* ---------- Đã xem (kiểu Zalo / Teams): mỗi người ghi mốc đã đọc tới tin nào; hiện avatar dưới tin mới nhất họ đã xem ---------- */
S.seen={};let seenSub={id:null,off:null},teamSeenSub=null;const seenSent={};
const seenCol=key=>key==="team"?"teamseen":"jobs/"+key+"/seen";
function seenPush(key,at){
  if(!team()||!db||document.hidden||!at||(seenSent[key]||0)>=at)return;
  if(key!=="team"){const j=S.all.find(x=>x.id===key);if(!j||(boss()&&isMine(j)))return} // Việc riêng: không ghi
  seenSent[key]=at;
  db.collection(seenCol(key)).doc(me()).set({at,name:window.SOJOB_USER||"",ts:Date.now()}).catch(()=>{seenSent[key]=0});
}
function seenWatch(key){
  if(!team()||!db)return;
  if(key==="team"){if(teamSeenSub)return;try{teamSeenSub=db.collection("teamseen").onSnapshot(s=>{S.seen.team=s.docs.map(d=>Object.assign({mail:d.id},d.data()));teamPaint()},()=>{})}catch(e){}return}
  const j=S.all.find(x=>x.id===key);if(j&&boss()&&isMine(j))return;
  if(seenSub.id===key)return;if(seenSub.off)try{seenSub.off()}catch(e){}
  seenSub={id:key,off:null};
  try{seenSub.off=db.collection(seenCol(key)).onSnapshot(s=>{S.seen[key]=s.docs.map(d=>Object.assign({mail:d.id},d.data()));chatPaint(key)},()=>{})}catch(e){}
}
const avIni=n=>{const w=String(n||"?").trim().split(/\s+/);return (w[w.length-1]||"?").charAt(0).toUpperCase()};
const avHue=x=>{let h=0;for(const c of String(x))h=(h*31+c.charCodeAt(0))%360;return h};
const seenTime=t=>{if(!t)return "";const d=new Date(t);return d.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"})+(d.toDateString()===new Date().toDateString()?"":" "+d.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"}))};
/* msgId → danh sách người có tin mới nhất đã đọc là tin đó (bỏ qua mình, và người mà tin đó do chính họ gửi) */
function seenMap(key,ms){
  const out={};if(!ms||!ms.length)return out;
  (S.seen[key]||[]).forEach(r=>{const mail=String(r.mail||"").toLowerCase();if(!mail||mail===me())return;
    let m=null;for(let i=ms.length-1;i>=0;i--)if((ms[i].at||0)<=(r.at||0)){m=ms[i];break}
    if(!m||String(m.by||"").toLowerCase()===mail)return;
    (out[m.id]=out[m.id]||[]).push({mail,name:(S.people&&S.people[mail]&&S.people[mail].n)||r.name||whoName(mail),ts:r.ts||r.at});});
  return out;
}
function seenRow(sm,m,last){
  const L=(sm[m.id]||[]).sort((a,b)=>(a.ts||0)-(b.ts||0));
  if(!L.length)return last&&m.by===me()&&!String(m.id||"").startsWith("tmp")?`<div class="seen"><span class="seen-l">✓ Đã gửi</span></div>`:"";
  const tip=L.map(p=>p.name+" · xem lúc "+seenTime(p.ts)).join("\n");
  const av=L.slice(0,6).map(p=>`<i class="av" style="--h:${avHue(p.mail)}">${esc(avIni(p.name))}</i>`).join("")+(L.length>6?`<i class="av more">+${L.length-6}</i>`:"");
  const lab=last?`<span class="seen-l">✓✓ Đã xem: ${esc(L.slice(0,3).map(p=>p.name).join(", "))}${L.length>3?` và ${L.length-3} người`:""}</span>`:"";
  return `<div class="seen${last?" last":""}" data-seen="${esc(tip)}" title="${esc(tip)}" role="button" tabindex="0">${av}${lab}</div>`;
}
document.addEventListener("click",e=>{const r=e.target.closest(".chat .seen[data-seen]");if(r)toast("👁 Đã xem\n"+r.dataset.seen)});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&cur()&&$("#chatList")&&phOn(cur(),"chat"))chatMarkSeen(cur())});
/* ---------- Email: hộp thư chung giaonhan@opsdad.net (Zoho Mail qua máy chủ Sổ) ---------- */
const MAIL_ADDR="giaonhan@opsdad.net";
const MAIL_FOLDERS=[["inbox","Hộp thư đến","fa-inbox"],["sent","Đã gửi","fa-paper-plane-o"],["archive","Lưu trữ","fa-archive"],["spam","Thư rác","fa-ban"],["trash","Thùng rác","fa-trash-o"]];
S.mail={folder:"inbox",list:null,q:"",sel:null,msg:null,err:"",busy:false,compose:null,job:null,unread:0};
const mailOn=()=>team()&&!!PUSH_URL&&SPACE!=="mine";
async function mailCall(op,x){
  if(window.SOJOB_MAILMOCK)return window.SOJOB_MAILMOCK(op,x||{});
  const u=window.firebase&&firebase.auth().currentUser;if(!u)return {ok:false,msg:"Chưa đăng nhập."};
  const token=await u.getIdToken();
  const r=await fetch(PUSH_URL,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({mail:Object.assign({op},x||{}),token})});
  return r.json();
}
/* ---------- Dung lượng: hộp thư (Zoho 5 GB) cả nhóm xem ở tab Email; dữ liệu Sổ (Firebase 1 GB, ước tính) chủ sổ xem ở Cài đặt ---------- */
S.dung=null;let dungAt=0,dungBusy=null;
function dungLoad(force){
  if(!PUSH_URL&&!window.SOJOB_MAILMOCK)return Promise.resolve(null);
  if(!force&&S.dung&&Date.now()-dungAt<1800000)return Promise.resolve(S.dung);
  if(dungBusy)return dungBusy;
  dungBusy=mailCall("dung",{}).then(o=>{if(o&&o.ok){S.dung=o;dungAt=Date.now()}return S.dung}).catch(()=>S.dung).finally(()=>{dungBusy=null});return dungBusy}
const fmtSize=b=>b>=1073741824?(b/1073741824).toFixed(2).replace(".",",")+" GB":b>=1048576?(b/1048576).toFixed(1).replace(".",",")+" MB":Math.max(0,Math.round(b/1024))+" KB";
function dungBar(label,used,total,note){
  const p=total?used/total*100:0,pc=used>0&&p<0.1?"dưới 0,1":p.toFixed(p<10?1:0).replace(".",","),cls=p>=90?" bad":p>=70?" warn":"";
  const warn=p>=90?"Sắp đầy, cần dọn bớt.":p>=70?"Đã dùng nhiều, nên dọn dần.":"";
  return `<div class="dung${cls}"><div class="dg-h"><span>${label}</span><b>${pc}%</b></div><div class="dg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}"><i style="width:${Math.min(100,Math.max(p,used?1.5:0))}%"></i></div><small>${fmtSize(used)} / ${fmtSize(total)}${note?" · "+note:""}${warn?`<br><b>${warn}</b>`:""}</small></div>`}
function dungMailHtml(){const m=S.dung&&S.dung.mail;return m&&m.total?dungBar("Hộp thư",m.used*1024,m.total*1024):""}
function dungMailPaint(){const e=$("#mbDung");if(e)e.innerHTML=dungMailHtml()}
/* Cài đặt → Zalo: lấy mã 6 số để nối Zalo với tài khoản Sổ (gửi tin cho Bot opsdad, nhắn "tạo job") */
window.sojobZalo=el=>{
  el.innerHTML=`<p style="margin:0 0 8px">Gửi hoặc chuyển tiếp thông tin, ảnh của lô cho <b>Bot opsdad</b> trên Zalo. Xong nhắn <b>tạo job</b> là có job ở cột Mới nhận, bạn là người phụ trách. Nhắn <b>gắn FDI…</b> để ghi vào job có sẵn.</p><button type="button" class="primary" data-zbma>Lấy mã nối Zalo</button><div class="zb-ma"></div>`;
  el.querySelector("[data-zbma]").onclick=async e=>{const b=e.currentTarget,out=el.querySelector(".zb-ma");b.disabled=true;out.innerHTML=`<span class="spin"></span> Đang lấy mã…`;
    try{const u=window.firebase&&firebase.auth().currentUser;if(!u)throw new Error("Chưa đăng nhập.");
      const r=await fetch(PUSH_URL,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({zbcode:true,token:await u.getIdToken()})});const o=await r.json();
      if(!o.ok)throw new Error(o.msg||"Máy chủ chưa trả mã.");
      out.innerHTML=`<p style="margin:10px 0 4px">Trong Zalo, tìm <b>${esc(o.bot||"Bot opsdad")}</b>, nhắn đúng dòng này:</p><p class="zb-code">nối ${esc(o.ma)}</p>${o.noi?'<p style="margin:4px 0 0;color:var(--ok)">✓ Zalo của bạn đã nối với Sổ.</p>':""}`}
    catch(er){out.innerHTML=`<p style="color:var(--bad);margin:8px 0 0">${esc(er.message||String(er))}</p>`}
    b.disabled=false};
};
/* Cài đặt (static-shim) gọi hàm này để vẽ mục Dung lượng cho chủ sổ */
window.sojobDung=async el=>{
  el.innerHTML=`<span class="spin"></span> Đang tính…`;
  const o=await dungLoad(true);
  if(!o){el.textContent="Chưa xem được dung lượng (máy chủ chưa trả lời). Thử lại sau.";return}
  const d=o.db;
  el.innerHTML=`<div class="dung-set">${dungMailHtml()||'<div class="note">Chưa đọc được dung lượng hộp thư.</div>'}
    ${d&&d.total?dungBar("Dữ liệu Sổ (Firebase)",d.bytes*2,d.total,`${(d.n||0).toLocaleString("vi-VN")} mục · ước tính, tính cả chỉ mục · cập nhật ${new Date(d.at).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})}`):""}
    <p class="note">Hộp thư miễn phí 5 GB (Zoho). Dữ liệu Sổ miễn phí 1 GB (Firebase), máy chủ tính lại mỗi đêm lúc sao lưu.</p></div>`;
};
/* ---------- Tình trạng máy chủ (chủ sổ, Cài đặt): email quét lúc nào, tờ khai tra lúc nào, lượt nào bị dừng, AI còn lượt không ---------- */
async function healthLoad(){
  if(window.SOJOB_HEALTHMOCK)return window.SOJOB_HEALTHMOCK();
  const u=window.firebase&&firebase.auth().currentUser;if(!u||!PUSH_URL)return null;
  const r=await fetch(PUSH_URL,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({health:true,token:await u.getIdToken()})});return r.json()}
const hlAgo=t=>{if(!t)return "chưa có";const m=Math.round((Date.now()-t)/60000);return m<1?"vừa xong":m<60?m+" phút trước":m<1440?Math.floor(m/60)+" giờ "+(m%60?m%60+" phút ":"")+"trước":new Date(t).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})};
function healthRows(o){
  const H=o.h||{},now=o.now||Date.now(),R=[],vn=new Date(now+7*3600e3),gio=vn.getUTCHours(),trongGio=gio>=7&&gio<19;
  const dung=x=>x&&x.bd&&x.bd>(x.at||0)+1000&&now-x.bd>7*60e3,loi=x=>x&&x.loiAt&&x.loiAt>=(x.at||0)-1000;
  // Email
  {const x=H.mail||{};let c="ok",t="Quét email (5 phút một lần)",d=`Lượt cuối ${hlAgo(x.at)}${x.giay!=null?` · chạy ${x.giay} giây`:""}${x.ghi?` · ${x.ghi}`:""}`;
    if(!o.zoho){c="warn";d="Chưa nối hộp thư Zoho với máy chủ."}
    else if(loi(x)){c="bad";d=`Lượt cuối lỗi (${hlAgo(x.loiAt)}): ${x.loi}`}
    else if(dung(x)){c="bad";d=`Lượt bắt đầu ${hlAgo(x.bd)} bị dừng giữa chừng (quá 6 phút). ${d}`}
    else if(!x.at||now-x.at>30*60e3){c="bad";d=`Hơn 30 phút chưa quét email. ${d}`}
    R.push({c,t,d})}
  // AI
  {const x=H.mail||{};let c="ok",t="AI đọc email (Gemini miễn phí)",d="Còn lượt.";
    if(o.aiNghi>now){c="bad";d=`Hết lượt AI, tạm nghỉ đến ${new Date(o.aiNghi).toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"})}. Thư mới vẫn vào chờ duyệt nhưng chưa có tóm tắt.`}
    else if(x.ai==="rate_limited"){c="warn";d="Lượt quét gần nhất AI báo hết lượt."}
    else if(x.ai){c="warn";d="Lượt quét gần nhất AI lỗi: "+x.ai}
    R.push({c,t,d})}
  // Tờ khai
  {const x=H.tk||{};let c="ok",t="Theo dõi tờ khai (15 phút một lần, 7h–19h)",d=`Lượt cuối ${hlAgo(x.at)}${x.giay!=null?` · ${x.n||0} tờ khai, ${x.giay} giây`:""}${x.con?` · còn ${x.con} để lượt sau`:""}${x.ket?` · ${x.ket} tờ khai kẹt quá 24 giờ đã báo`:""}`;
    if(loi(x)){c="bad";d=`Lượt cuối lỗi: ${x.loi}`}
    else if(dung(x)){c="bad";d=`Lượt bắt đầu ${hlAgo(x.bd)} bị dừng giữa chừng (quá 6 phút). ${d}`}
    else if(trongGio&&gio>=8&&(!x.at||now-x.at>30*60e3)){c="bad";d=`Hơn 30 phút chưa tra tờ khai. ${d}`}
    else if(x.het){c="warn";d+=" · lượt cuối hết giờ, dừng sớm"}
    if(!trongGio&&c==="ok")d+=" · ngoài giờ, không tra";
    R.push({c,t,d})}
  // Sao lưu
  {const x=H.bk||{};R.push((x.loiAt||0)>(x.at||0)?{c:"bad",t:"Sao lưu đêm",d:`Lượt ${hlAgo(x.loiAt)} KHÔNG lưu được: ${x.loi||"lỗi không rõ"}. ${x.at?`Bản đủ gần nhất: ${hlAgo(x.at)}.`:"Chưa có bản nào đủ."}`}:!x.at?{c:"warn",t:"Sao lưu đêm",d:"Chưa ghi nhận lượt sao lưu nào (máy chủ bắt đầu ghi từ bản này)."}:{c:now-x.at>26*3600e3?"bad":"ok",t:"Sao lưu đêm",d:`Lần cuối ${hlAgo(x.at)} · ${(x.n||0).toLocaleString("vi-VN")} mục`})}
  // Thử khôi phục: máy chủ mở lại file sao lưu vừa lưu, đọc như nút Khôi phục, đếm khớp từng loại, so 3 job với dữ liệu thật
  {const x=H.bkt||{},k=H.bk||{};R.push(!x.at?{c:"warn",t:"Thử khôi phục sao lưu",d:"Chưa thử lần nào: máy chủ tự thử sau lượt sao lưu đêm tới."}
    :!x.ok?{c:"bad",t:"Thử khôi phục sao lưu",d:`Lần thử ${hlAgo(x.at)} KHÔNG khôi phục được: ${x.msg||"lỗi không rõ"}. Báo Claude xem ngay.`}
    :{c:now-x.at>50*3600e3||(k.at&&k.at-x.at>3600e3)?"warn":"ok",t:"Thử khôi phục sao lưu",d:`Khôi phục được · thử ${hlAgo(x.at)} · đọc lại đủ ${(x.n||0).toLocaleString("vi-VN")} mục${x.jobs!=null?`, ${x.jobs.toLocaleString("vi-VN")} lô`:""}, 3 lô thử khớp dữ liệu thật${x.kb?` · file ${x.kb>=1024?(x.kb/1024).toFixed(1)+" MB":x.kb+" KB"}`:""}`})}
  return R}
function healthBad(o){return !!o&&o.ok&&healthRows(o).some(r=>r.c==="bad")}
function healthDot(o){if(S.view==="today"&&S.loaded&&!document.querySelector("#content .hl-bar")!==!healthBad(o))try{renderMain()}catch(e){}const b=document.getElementById("btnSettings");if(b){const bad=healthBad(o);b.classList.toggle("hl-bad",bad);b.title=bad?"Cài đặt · máy chủ có việc tự động bị lỗi":"Cài đặt"}}
var hlLast=null;
async function healthCheck(){if(!boss()||!team())return;try{const o=await healthLoad();if(o&&o.ok){hlLast=o;healthDot(o)}}catch(e){}}
setTimeout(healthCheck,6000);setInterval(()=>{if(!document.hidden)healthCheck()},10*60e3);
window.sojobHealth=async el=>{
  el.innerHTML=`<span class="spin"></span> Đang hỏi máy chủ…`;
  let o=null;try{o=await healthLoad()}catch(e){}
  if(!o||!o.ok){el.textContent=o&&o.msg?o.msg:"Máy chủ chưa trả lời. Thử lại sau.";return}
  hlLast=o;healthDot(o);
  const th=new Date(Date.now()+7*3600e3).toISOString().slice(0,7),u=(o.dung||{})[th];
  const ai=`<div class="hl-row ${o.claude?"":"warn"}"><i class="hl-dot"></i><div><b>Claude (AI trả phí, chỉ Việc riêng)</b><span>${o.claude?(u?`Tháng này: ${u.n} lượt · ${Math.round(u.i/1000).toLocaleString("vi-VN")} nghìn token vào, ${Math.round(u.o/1000).toLocaleString("vi-VN")} nghìn token ra · ước tính ${u.c.toLocaleString("vi-VN",{maximumFractionDigits:2})} USD`:"Đã có key, tháng này chưa dùng."):"Chưa có CLAUDE_KEY trên máy chủ: AI ở Việc riêng báo lỗi, không tự chuyển sang Gemini."}</span></div></div>`;
  el.innerHTML=healthRows(o).map(r=>`<div class="hl-row ${r.c}"><i class="hl-dot"></i><div><b>${esc(r.t)}</b><span>${esc(r.d)}</span></div></div>`).join("")+ai+
    `<p class="note" style="margin-top:6px">Chấm đỏ: việc tự động không chạy hoặc lỗi. Nút Cài đặt cũng hiện chấm đỏ khi có lỗi. Xem chi tiết ở Apps Script → Thực thi.</p>`};
/* Thư đã thành job / đã gắn vào job (máy chủ ghi ở mailjobs: status "tao" = bấm Tạo job, "gan" = AI/mã job tự gắn) */
S.mlink={};let mlSub=null;
function mlWatch(){if(!mailOn()||!db||mlSub)return;
  try{mlSub=db.collection("mailjobs").where("status","in",["tao","gan"]).onSnapshot(sn=>{const o={};sn.docs.forEach(d=>{const x=d.data();if(x.mid&&x.jobId)o[String(x.mid)]={id:x.jobId,code:x.code||""}});S.mlink=o;if(S.view==="mail"){const R=$("#mbRead");if(R)R.innerHTML="";mailPaint()}},()=>{})}catch(e){}}
const mailJobOf=(s,mid)=>{const l=mid&&S.mlink[String(mid)];if(l){const j=S.all.find(x=>x.id===l.id);if(j&&!(boss()&&isMine(j)))return j;if(!j&&l.code)return {id:l.id,code:l.code}}
  const c=(String(s||"").match(/FDI\d{6}-\d+/i)||[])[0];if(!c)return null;return S.all.find(j=>String(j.code||"").toUpperCase()===c.toUpperCase()&&!(boss()&&isMine(j)))||null};
const mailWho=a=>{a=String(a||"");const m=a.match(/^\s*"?([^"<]+?)"?\s*<([^>]+)>/);return m?m[1]:a.replace(/<|>/g,"")};
const mailTime=t=>{if(!t)return "";const d=new Date(t),n=new Date();return d.toDateString()===n.toDateString()?d.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"}):d.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"})+(d.getFullYear()!==n.getFullYear()?"/"+d.getFullYear():"")};
function mailBadge(){const b=$("#mailBadge");if(!b)return;const n=(S.mail.unread||0)+((S.mj||[]).length);b.hidden=!n;b.textContent=n>99?"99+":n}
async function mailLoad(quiet){
  if(S.mail.busy)return;S.mail.busy=true;if(!quiet){S.mail.err="";mailPaint()}
  try{const o=await mailCall("list",{folder:S.mail.folder,q:S.mail.q,limit:50});
    if(!o.ok){S.mail.err=o.msg||"Chưa tải được thư";}else{S.mail.list=o.list||[];if(o.tr)S.mail.trashId=String(o.tr);S.mail.err="";if(S.mail.folder==="inbox"&&!S.mail.q)S.mail.unread=S.mail.list.filter(m=>!m.read).length;mailBadge()}}
  catch(e){S.mail.err="Không kết nối được máy chủ thư."}
  S.mail.busy=false;mailPaint();
}
let mailTimer=null;
function renderMail(el){
  if(el.dataset.v!=="mail"||!$("#mbList")){
    el.dataset.v="mail";
    el.innerHTML=`<div class="mailbox" id="mailbox"><div class="mb-side" id="mbSide"></div><div class="mb-list"><div class="mb-tools"><input id="mbQ" type="search" aria-label="Tìm thư" placeholder="Tìm thư: mã job, công ty, người gửi…" value="${esc(S.mail.q)}"><button class="ghost sm" data-mail="reload" title="Tải lại">${gl("refresh")}</button></div><div id="mbList" class="mb-rows"></div></div><div class="mb-read" id="mbRead"></div></div>`;
    $("#mbQ").addEventListener("keydown",e=>{if(e.key==="Enter"){S.mail.q=e.target.value.trim();S.mail.sel=null;S.mail.msg=null;S.mail.list=null;mailLoad()}});
    $("#mbQ").addEventListener("search",e=>{if(!e.target.value&&S.mail.q){S.mail.q="";S.mail.list=null;mailLoad()}});
  }
  mailPaint();dungLoad().then(dungMailPaint);
  if(!S.mail.list&&!S.mail.busy)mailLoad();
  clearInterval(mailTimer);mailTimer=setInterval(()=>{if(S.view==="mail"&&!document.hidden&&!S.mail.compose)mailLoad(true);else if(S.view!=="mail")clearInterval(mailTimer)},60000);
}
function mailPaint(){
  const side=$("#mbSide"),L=$("#mbList"),R=$("#mbRead"),box=$("#mailbox");if(!L)return;
  box.classList.toggle("open",!!(S.mail.sel||S.mail.compose));
  {const q=$("#mbQ");if(q&&document.activeElement!==q)q.value=S.mail.q}
  side.innerHTML=`<button class="primary" data-mail="new">${svi("penl")}Soạn thư</button>`+MAIL_FOLDERS.map(([k,n,i])=>`<button class="mb-f${S.mail.folder===k&&!S.mail.q?" on":""}" data-mfold="${k}"><i class="fa ${i}"></i>${n}${k==="inbox"&&S.mail.unread?`<b>${S.mail.unread}</b>`:""}</button>`).join("")+`<div id="mbDung">${dungMailHtml()}</div><small class="muted">${MAIL_ADDR}<br>Cả nhóm dùng chung hộp thư này.</small>`;
  const ms=S.mail.list;
  L.innerHTML=(S.mail.q?`<div class="mb-qnote">Kết quả tìm “${esc(S.mail.q)}” <button class="ghost sm" data-mail="clearq">${gl("x")} Bỏ tìm</button></div>`:"")+
    (S.mail.err?`<div class="mb-err">${svi("mail")}<b>${/đăng nhập/i.test(S.mail.err)?"Chưa kết nối được hộp thư":"Chưa tải được thư"}</b><span>${/đăng nhập/i.test(S.mail.err)?"Phiên đăng nhập đã hết. Tải lại trang, nếu vẫn vậy thì vào Cài đặt → Đăng xuất rồi đăng nhập lại.":esc(S.mail.err)}</span><button type="button" class="sm" data-mail="reload">${svi("refresh")}Thử lại</button></div>`:!ms?`<div class="none"><span class="spin"></span> Đang tải thư…</div>`:!ms.length?`<div class="none">Không có thư nào.</div>`:
    ms.map(m=>{const j=mailJobOf(m.s,m.id),who=S.mail.folder==="sent"?"Tới: "+mailWho(m.to):(m.fromN||m.from);
      return `<button class="mrow${m.read?"":" unread"}${S.mail.sel===m.id?" on":""}" data-mid="${esc(m.id)}" data-mf="${esc(m.f)}"><span class="mr-top"><b>${esc(who)}</b><time>${mailTime(m.t)}</time></span><span class="mr-s">${m.att?svi("clip"):""}${esc(m.s)}</span><span class="mr-sum">${esc(m.sum)}</span>${j?`<span class="jchip" data-mjob="${esc(j.id)}">${svi("folder")}${esc(j.code)}</span>`:""}</button>`}).join(""));
  if(S.mail.compose)R.innerHTML=mailComposeHtml();
  else if(!S.mail.sel)R.innerHTML=`<div class="none mb-empty">Chọn một thư để đọc.<br>Thư đã tạo job hoặc thuộc một job sẽ hiện kèm mã job, bấm vào để mở job.</div>`;
  else{const m=S.mail.msg;if(!m||m.id!==S.mail.sel){R.innerHTML=`<div class="none"><span class="spin"></span> Đang mở thư…</div>`}
    else if(m.err)R.innerHTML=`<div class="mb-rh"><button class="ghost sm mb-back" data-mail="back">← Thư</button></div><div class="none">${esc(m.err)}</div>`;
    else if(!R.querySelector(`[data-rid="${CSS.escape(m.id)}"]`)){const j=mailJobOf(m.s,m.id);
      R.innerHTML=`<div class="mb-rh" data-rid="${esc(m.id)}"><button class="ghost sm mb-back" data-mail="back">← Thư</button><h3>${esc(m.s||"(không tiêu đề)")}</h3>
        <div class="mb-meta"><b>${esc(m.fromN||m.from)}</b> <span class="muted">&lt;${esc(m.from)}&gt; · ${m.t?new Date(m.t).toLocaleString("vi-VN"):""}</span><br><span class="muted">Tới: ${esc(m.to)}${m.cc&&m.cc!=="Not Provided"?" · Cc: "+esc(m.cc):""}</span></div>
        <div class="mb-acts">${canEdit()&&!j&&S.mail.folder!=="sent"&&!mailInTrash(m)?`<button class="primary sm" data-mail="mkjob" title="Thư này chưa thành job: bấm để tạo job ở cột Mới nhận">${gl("plus")} Tạo job từ thư này</button>`:""}<button class="ghost sm" data-mail="reply">↩ Trả lời</button><button class="ghost sm" data-mail="replyall">↩↩ Trả lời tất cả</button><button class="ghost sm" data-mail="forward">↪ Chuyển tiếp</button>${!canEdit()?"":mailInTrash(m)?`<button class="ghost sm" data-mail="restore">${svi("back")}Khôi phục</button>`:`<button class="ghost sm danger" data-mail="trash">${svi("trash")}Xoá</button>`}</div>
        ${j?`<button type="button" class="mb-job" data-mjob="${esc(j.id)}"><i class="fa fa-folder-open" aria-hidden="true"></i><span>Thư này thuộc job <b>${esc(j.code)}</b>${j.company||j.title?` · ${esc(String(j.company||j.title).slice(0,60))}`:""}${j.status?` <em>${esc(j.status)}</em>`:""}</span><b class="mb-jgo">Mở job →</b></button>`:""}
        ${m.att&&m.att.length?`<div class="mb-att">${m.att.map(a=>`<button class="ghost sm" data-matt="${esc(a.id)}" data-mname="${esc(a.n)}">${svi("clip")}${esc(a.n)} <span class="muted">${a.sz?Math.max(1,Math.round(a.sz/1024))+" KB":""}</span></button>`).join("")}</div>`:""}</div>
        <iframe class="mb-body" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" title="Nội dung thư"></iframe>`;
      R.querySelector("iframe").srcdoc=`<!doctype html><meta charset="utf-8"><base target="_blank"><style>body{font:14px/1.5 system-ui,Segoe UI,Arial,sans-serif;color:#222;margin:12px;word-wrap:break-word}img{max-width:100%;height:auto}blockquote{border-left:3px solid #ccc;margin:6px 0;padding-left:10px;color:#555}</style>`+(m.html||"<p>(Thư trống)</p>");
    }}
}
const mailInTrash=m=>S.mail.trashId?String(m.f)===S.mail.trashId:S.mail.folder==="trash"&&!S.mail.q;
/* Xoá = chuyển vào Thùng rác của hộp thư chung (lấy lại được); Khôi phục = đưa về Hộp thư đến */
async function mailMove(op,btn){
  const m=S.mail.msg;if(!m||m.err||!m.id)return;if(!canEdit()){viewWarn();return}
  if(op==="trash"){const v=await ask({title:"Xoá thư này?",text:`“${m.s||"(không tiêu đề)"}” sẽ chuyển vào Thùng rác. Hộp thư dùng chung nên cả nhóm sẽ không còn thấy thư ở đây. Mở Thùng rác để khôi phục khi cần.`,ok:"Xoá",danger:true});if(!v)return}
  if(btn)btn.disabled=true;
  try{const o=await mailCall(op,{id:m.id,f:m.f});
    if(!o.ok){if(btn)btn.disabled=false;return toast((op==="trash"?"Chưa xoá được: ":"Chưa khôi phục được: ")+(o.msg||"lỗi"))}
    S.mail.list=(S.mail.list||[]).filter(x=>x.id!==m.id);if(S.mail.sel===m.id){S.mail.sel=null;S.mail.msg=null}
    mailPaint();toast(op==="trash"?"Đã chuyển thư vào Thùng rác.":"Đã đưa thư về Hộp thư đến.");mailLoad(true)}
  catch(e){if(btn)btn.disabled=false;toast("Không kết nối được máy chủ thư.")}
}
async function mailOpen(id,f){
  S.mail.sel=id;S.mail.compose=null;S.mail.msg=null;mailPaint();
  const it=(S.mail.list||[]).find(x=>x.id===id);
  try{const o=await mailCall("read",{id,f});if(S.mail.sel!==id)return;
    S.mail.msg=o.ok?Object.assign({id,f},o):{id,err:o.msg||"Không mở được thư"};
    if(o.ok&&it&&!it.read){it.read=true;if(S.mail.folder==="inbox"){S.mail.unread=Math.max(0,(S.mail.unread||0)-1);mailBadge()}}}
  catch(e){S.mail.msg={id,err:"Không kết nối được máy chủ thư."}}
  mailPaint();
}
/* Tách chữ khỏi thư. DOMParser tạo trang rời: không chạy mã, không tải ảnh trong thư (28/12/2026: bản cũ gán innerHTML nên thư lạ chạy được mã trong sổ) */
const mailText=h=>{const s=String(h||"").replace(/<(script|style)[\s\S]*?<\/\1>/gi,"").replace(/<br\s*\/?>/gi,"\n").replace(/<\/(p|div|tr|li)>/gi,"\n"),d=new DOMParser().parseFromString(s,"text/html");d.querySelectorAll("script,style,title,template,noscript").forEach(x=>x.remove());return (d.body?.textContent||"").replace(/\n{3,}/g,"\n\n").trim()};
function mailCompose(kind){
  const m=S.mail.msg,j=S.mail.job&&S.all.find(x=>x.id===S.mail.job);
  if(!canEdit()){toast("Bạn đang ở quyền Chỉ xem nên không gửi email được.");return}
  if(!kind||!m){S.mail.compose={to:"",cc:"",s:j?`${j.code} - ${j.company||j.title||""}`:"",body:"",job:j?j.id:"",files:[]}}
  else{const me=MAIL_ADDR.toLowerCase(),split=x=>String(x||"").split(/[,;]/).map(a=>a.trim()).filter(a=>a&&a!=="Not Provided"&&!a.toLowerCase().includes(me));
    const pre=kind==="forward"?"Fwd: ":"Re: ",sub=/^(re|fwd?):/i.test(m.s||"")&&kind!=="forward"?m.s:pre+(m.s||"");
    const jj=mailJobOf(m.s,m.id);
    S.mail.compose={kind,reply:m.id,f:m.f,to:kind==="forward"?"":kind==="replyall"?[m.from].concat(split(m.to)).join(", "):m.from,cc:kind==="replyall"?split(m.cc).join(", "):"",s:sub,
      body:"",quote:`Vào ${m.t?new Date(m.t).toLocaleString("vi-VN"):""}, ${m.fromN||m.from} đã viết:\n`+mailText(m.html).slice(0,4000),job:jj?jj.id:"",files:[]}}
  mailPaint();setTimeout(()=>{const f=$(S.mail.compose.to?"#mcBody":"#mcTo");f&&f.focus()},0);
}
function mailComposeHtml(){
  const c=S.mail.compose,jobs=S.all.filter(j=>j.shared&&isOpen(j.status)).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,80);
  return `<div class="mb-rh"><button class="ghost sm mb-back" data-mail="cancel">← Thư</button><h3>${c.kind==="forward"?"Chuyển tiếp":c.kind?"Trả lời":"Thư mới"}</h3></div>
  <div class="mcomp"><label>Tới<input id="mcTo" value="${esc(c.to)}" placeholder="email người nhận, cách nhau dấu phẩy" autocomplete="email"></label>
  <label>Cc<input id="mcCc" value="${esc(c.cc)}" placeholder="(không bắt buộc)"></label>
  <label>Tiêu đề<input id="mcS" value="${esc(c.s)}"></label>
  <label>Gắn job<select id="mcJob"><option value="">(không gắn)</option>${jobs.map(j=>`<option value="${esc(j.id)}"${c.job===j.id?" selected":""}>${esc(j.code)} · ${esc(String(j.company||j.title||"").slice(0,40))}</option>`).join("")}</select></label>
  <textarea id="mcBody" rows="10" placeholder="Nội dung thư…">${esc(c.body)}</textarea>
  ${c.quote?`<details class="mc-q"><summary>Thư gốc (sẽ trích dẫn bên dưới)</summary><pre>${esc(c.quote)}</pre></details>`:""}
  <div class="mc-files">${(c.files||[]).map((f,i)=>`<span class="jchip">${svi("clip")}${esc(f.n)} <button data-mcrm="${i}" aria-label="Bỏ tệp">${gl("x")}</button></span>`).join("")}<label class="ghost sm mc-add">${svi("clip")}Đính kèm<input type="file" id="mcFile" multiple hidden></label></div>
  <div class="mc-foot"><span class="muted">Gửi từ ${MAIL_ADDR} · ký tên ${esc(window.SOJOB_USER||me())}</span><button class="primary" data-mail="send" id="mcSend">${ic("send")}Gửi</button></div></div>`;
}
function mailKeep(){const c=S.mail.compose;if(!c)return;const g=id=>{const e=$(id);return e?e.value:undefined};
  ["to","cc","s","body"].forEach((k,i)=>{const v=g(["#mcTo","#mcCc","#mcS","#mcBody"][i]);if(v!==undefined)c[k]=v});const jv=g("#mcJob");if(jv!==undefined)c.job=jv}
async function mailSend(){
  if(!canEdit()){toast("Bạn đang ở quyền Chỉ xem nên không gửi email được.");return}
  mailKeep();const c=S.mail.compose;if(!c)return;
  if(!c.to.trim())return toast("Nhập email người nhận.");
  if(!/\S+@\S+\.\S+/.test(c.to))return toast("Email người nhận chưa đúng.");
  const html=esc(c.body).replace(/\n/g,"<br>")+(c.quote?`<br><br><blockquote>${esc(c.quote).replace(/\n/g,"<br>")}</blockquote>`:"");
  const b=$("#mcSend");if(b){b.disabled=true;b.textContent="Đang gửi…"}
  try{const o=await mailCall("send",{to:c.to,cc:c.cc,s:c.s,html,files:c.files,job:c.job,byName:window.SOJOB_USER||"",reply:!!c.reply,id:c.reply,action:c.kind==="forward"?"forward":"reply"});
    if(!o.ok){toast("Chưa gửi được: "+(o.msg||"lỗi"));if(b){b.disabled=false;b.innerHTML=ic("send")+"Gửi"}return}
    toast(c.job?"Đã gửi thư, đã ghi vào Trao đổi của job.":"Đã gửi thư.");S.mail.compose=null;if(S.mail.folder==="sent")S.mail.list=null;mailPaint();if(S.mail.folder==="sent")mailLoad()}
  catch(e){toast("Không kết nối được máy chủ thư.");if(b){b.disabled=false;b.innerHTML=ic("send")+"Gửi"}}
}
function mailForJob(j){if(!j)return;S.mail.job=j.id;S.mail.q=j.code||"";S.mail.list=null;S.mail.sel=null;S.mail.msg=null;S.mail.compose=null;S.view="mail";renderMain()}
async function mailAtt(btn){
  const m=S.mail.msg;if(!m)return;btn.disabled=true;
  try{const o=await mailCall("att",{id:m.id,f:m.f,aid:btn.dataset.matt});
    if(!o.ok){toast(o.msg||"Không tải được tệp");return}
    const bin=atob(o.b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([u8],{type:o.type}));a.download=btn.dataset.mname||"tep";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
  catch(e){toast("Không tải được tệp.")}finally{btn.disabled=false}
}
document.addEventListener("click",e=>{
  if(!e.target.closest("#mailbox"))return;
  const jb=e.target.closest("[data-mjob]");if(jb){e.preventDefault();e.stopPropagation();openJobAny(jb.dataset.mjob);return}
  const r=e.target.closest(".mrow");if(r){mailOpen(r.dataset.mid,r.dataset.mf);return}
  const f=e.target.closest("[data-mfold]");if(f){S.mail.folder=f.dataset.mfold;S.mail.q="";S.mail.job=null;const q=$("#mbQ");if(q)q.value="";S.mail.list=null;S.mail.sel=null;S.mail.msg=null;S.mail.compose=null;mailLoad();return}
  const at=e.target.closest("[data-matt]");if(at){mailAtt(at);return}
  const rm=e.target.closest("[data-mcrm]");if(rm){mailKeep();S.mail.compose.files.splice(+rm.dataset.mcrm,1);mailPaint();return}
  const b=e.target.closest("[data-mail]");if(!b)return;const k=b.dataset.mail;
  if(k==="reload"){S.mail.list=null;mailLoad();return}
  if(k==="clearq"){S.mail.q="";S.mail.job=null;const q=$("#mbQ");if(q)q.value="";S.mail.list=null;mailLoad();return}
  if(k==="new"){mailCompose();return}
  if(k==="reply"||k==="replyall"||k==="forward"){mailCompose(k);return}
  if(k==="trash"||k==="restore"){mailMove(k,b);return}
  if(k==="back"){S.mail.sel=null;S.mail.msg=null;mailPaint();return}
  if(k==="cancel"){if(S.mail.compose&&(($("#mcBody")||{}).value||"").trim()&&!confirm("Bỏ thư đang soạn?"))return;S.mail.compose=null;mailPaint();return}
  if(k==="send"){mailSend();return}
  if(k==="mkjob"){mailMkJob(b);return}
});
/* Thư AI bỏ sót (không thành "chờ duyệt"): người dùng tự bấm tạo job từ thư đang mở → job ở cột Mới nhận, Sổ chung */
async function mailMkJob(btn){
  const m=S.mail.msg;if(!m||m.err||!m.id)return;if(!canEdit()){viewWarn();return}
  const p=(S.mj||[]).find(x=>String(x.mid)===String(m.id));if(p){mjCreate(p.id,btn);return}
  if(!confirm(`Tạo job mới từ thư “${m.s||"(không tiêu đề)"}”?`))return;
  if(btn){btn.disabled=true;btn.textContent="Đang tạo…"}
  const txt=mailText(m.html).slice(0,800);
  const data={title:dmShow(TODAY())+" - "+(String(m.s||"Job từ email").replace(/^\s*((re|fwd?|tr|trả lời|chuyển tiếp)\s*:\s*)+/i,"")||"Job từ email"),fwd:"",company:"",type:"Khác",source:"Email",status:STAGES[0],
    summary:("✉ Từ email của "+(m.fromN||m.from)+" <"+(m.from||"")+">: "+(m.s||"")+(txt?"\n"+txt:"")).trim(),mailRef:{mid:String(m.id),f:String(m.f||"")},tasks:[]};
  if(SPACE==="mine")await setSpace("team");
  let j;try{j=await createJob(data)}catch(e){if(btn){btn.disabled=false;btn.innerHTML=gl("plus")+" Tạo job từ thư này"}return toast("Chưa tạo được job: "+(e?.message||e?.code||e))}
  S.mlink=Object.assign({},S.mlink,{[String(m.id)]:{id:j.id,code:j.code||""}});
  S.view="board";renderMain();openJobAny(j.id);toast(`Đã tạo ${j.code} ở cột Mới nhận. Điền thêm công ty, FWD, B/L trong phiếu job.`);
}
document.addEventListener("change",async e=>{
  if(e.target.id!=="mcFile")return;mailKeep();const c=S.mail.compose;if(!c)return;
  let tot=(c.files||[]).reduce((a,f)=>a+f.sz,0);
  for(const f of e.target.files){if(tot+f.size>12e6){toast("Tổng tệp đính kèm tối đa khoảng 12 MB.");break}
    const b64=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]||"");r.readAsDataURL(f)});
    c.files.push({n:f.name,b64,sz:f.size});tot+=f.size}
  mailPaint();
});
