/* ---------- Job từ email (máy chủ AI đọc thư mới → "chờ duyệt"; bấm Tạo job → job ở cột Mới nhận, Sổ chung) ---------- */
S.mj=[];let mjSub=null;
function mjWatch(){
  if(!mailOn()||!db||mjSub)return;
  try{mjSub=db.collection("mailjobs").where("status","==","cho").onSnapshot(sn=>{S.mj=sn.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,b)=>(b.at||0)-(a.at||0));mjPaint();mailBadge()},()=>{})}catch(e){}
}
function mjHtml(){
  const L=S.mj||[];if(!L.length||!mailOn())return "";
  return `<section class="mjbox"><h3>${svi("mailp")}Job từ email · chờ duyệt <span class="mono">${L.length}</span></h3><p class="muted">Thư mới gửi tới ${MAIL_ADDR} (tiêu đề không có mã job) đều chờ ở đây, AI không tự gắn vào job cũ. Lô mới: bấm <b>Tạo job</b> (vào cột <b>Mới nhận</b>). Thư về lô đang làm: bấm <b>Gắn vào job</b> (thư vào mục Trao đổi của job đó).</p>`+
    mjGroups(L).map(g=>g.length>1?`<div class="mj-bl"><div class="mj-blh">${svi("link")}${g.length} thư cùng B/L ${esc(g[0].ai.bl)}${canEdit()?`<button class="primary sm" data-mjgrp="${esc(g.map(x=>x.id).join(","))}">✓ Tạo 1 job cho cả ${g.length} thư</button>`:""}</div>${g.map(mjCard).join("")}</div>`:mjCard(g[0])).join("")+`</section>`;
}
/* gộp thư chờ duyệt cùng số B/L (nhiều thư về một lô: arrival notice, chứng từ, chuyển tiếp…) */
var mjBl=x=>String((x.ai||{}).bl||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
function mjGroups(L){const m=new Map(),out=[];L.forEach(x=>{const k=mjBl(x);if(k.length>=5){if(!m.has(k)){m.set(k,[]);out.push(m.get(k))}m.get(k).push(x)}else out.push([x])});return out}
function mjCard(x){{const a=x.ai||{},sub=[a.congTy,a.fwd&&a.fwd!==a.congTy?"FWD "+a.fwd:"",a.dichVu,a.hang,a.bl?"B/L "+a.bl:"",a.cont,a.tkNo?"TK "+a.tkNo:"",a.hqCode?"HQ "+a.hqCode:"",a.lane?"luồng "+String(a.lane).toLowerCase():""].filter(Boolean).join(" · ");
      const g=x.goiY&&x.goiY.code?x.goiY:null;
      const hint=g?`<div class="mj-hint">${svi("link")}<span>Có thể thuộc <b>${esc(g.code)}</b>${g.nhan?" · "+esc(g.nhan):""}${g.lyDo?` <i>(${esc(g.lyDo)})</i>`:""}</span></div>`:"";
      return `<div class="mjc" data-mjc="${esc(x.id)}"><b>${esc(a.tieuDe||x.s||"(không tiêu đề)")}</b>${hint}${sub?`<span>${esc(sub)}</span>`:""}${a.tomTat?`<span class="mj-sum">${esc(a.tomTat)}</span>`:""}<small class="muted">${svi("mail")}${esc(x.fromN||x.from)} · ${esc(x.s||"")} · ${mailTime(x.t||x.at)}</small>
        <div class="mj-acts">${g&&g.id?`<button class="primary sm" data-mjgan="${esc(x.id)}" data-job="${esc(g.id)}">${svi("link")}Gắn vào ${esc(g.code)}</button><button class="ghost sm" data-mjok="${esc(x.id)}">✓ Tạo job mới</button>`:`<button class="primary sm" data-mjok="${esc(x.id)}">✓ Tạo job</button>`}<button class="ghost sm" data-mjpick="${esc(x.id)}">${g?"Gắn job khác…":"Gắn vào job…"}</button><button class="ghost sm" data-mjmail="${esc(x.id)}">Xem thư</button><button class="ghost sm" data-mjskip="${esc(x.id)}">Bỏ qua</button></div></div>`}}
function mjPaint(){
  document.querySelectorAll(".mjbox").forEach(x=>x.remove());
  const h=mjHtml();if(!h)return;
  const host=S.view==="mail"?$("#mailbox"):S.view==="today"?document.querySelector("#content .td"):null;
  if(host)host.insertAdjacentHTML("beforebegin",h);
  if(S.mjFocus){const c=document.querySelector(`[data-mjc="${CSS.escape(S.mjFocus)}"]`);if(c){S.mjFocus=null;requestAnimationFrame(()=>c.scrollIntoView({block:"center",behavior:"smooth"}));c.classList.add("mj-flash");setTimeout(()=>c.classList.remove("mj-flash"),2600)}}
}
/* gắn thư chờ duyệt vào một job đang làm (người duyệt chọn — AI không tự gắn) */
async function mjAttach(id,jobId,btn){
  const x=(S.mj||[]).find(m=>m.id===id);if(!x||!jobId)return;
  if(!canEdit()){viewWarn();return}
  if(SPACE==="mine")await setSpace("team");
  const j=S.all.find(t=>t.id===jobId);if(!j)return toast("Không thấy job này ở Sổ chung (có thể đã xoá hoặc chưa chia sẻ).");
  if(btn){btn.disabled=true;btn.textContent="Đang gắn…"}
  try{await db.doc("mailjobs/"+id).update({status:"gan",jobId:j.id,code:j.code||"",by:me(),byAt:Date.now()})}
  catch(e){if(btn){btn.disabled=false;btn.textContent="Gắn"}return toast("Chưa gắn được: "+(e?.message||e?.code))}
  const a=x.ai||{};await postJobMsg(j,"✉ Email từ "+(x.fromN||x.from)+": "+(x.s||"")+(a.tomTat?"\n"+a.tomTat:""));
  toast(`Đã gắn thư vào ${j.code}. Thư nằm trong Trao đổi của job.`);
}
function mjPickOpen(id,btn){
  const box=btn.closest(".mj-acts");if(!box)return;
  const L=S.all.filter(j=>j.shared&&!isArch(j)&&j.status!=="Hoàn thành"&&j.status!=="Thất bại").sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  if(!L.length)return toast("Chưa có job đang làm ở Sổ chung để gắn.");
  box.innerHTML=`<select class="mj-sel" aria-label="Chọn job để gắn thư">${L.map(j=>`<option value="${esc(j.id)}">${esc(j.code||"")} · ${esc(jobLabel(j))}${j.bl?" · B/L "+esc(j.bl):""}</option>`).join("")}</select><button class="primary sm" data-mjganpick="${esc(id)}">Gắn</button><button class="ghost sm" data-mjcancel>Huỷ</button>`;
  box.querySelector("select").focus();
}
async function mjCreate(id,btn,quiet){
  const x=(S.mj||[]).find(m=>m.id===id);if(!x)return;const a=x.ai||{};
  if(btn){btn.disabled=true;btn.textContent="Đang tạo…"}
  try{await db.doc("mailjobs/"+id).update({status:"tao",by:me(),byAt:Date.now()})}
  catch(e){if(btn){btn.disabled=false;btn.textContent="✓ Tạo job"}return toast("Chưa duyệt được: "+(e?.message||e?.code))}
  const sv=SERVICES.includes(a.dichVu)?a.dichVu:"",type=!sv?"Khác":sv==="VC"?"Vận chuyển":a.hang==="Xuất khẩu"?"Khai HQ xuất":"Khai HQ nhập";
  const data={title:dmShow(TODAY())+" - "+(a.tieuDe||x.s||"Job từ email"),fwd:a.fwd||"",company:a.congTy||"",type,source:"Email",status:STAGES[0],
    bl:a.bl||"",cont:a.cont||"",tkNo:String(a.tkNo||"").replace(/\D/g,"").slice(0,12),mst:a.mst||"",deadline:/^\d{4}-\d{2}-\d{2}$/.test(a.han||"")?a.han:"",
    hqCode:/^[0-9A-Z]{4}$/.test(String(a.hqCode||""))?a.hqCode:"",hqName:a.hqName||"",tkDate:/^\d{4}-\d{2}-\d{2}$/.test(a.tkDate||"")?a.tkDate:"",lane:["Xanh","Vàng","Đỏ"].includes(a.lane)?a.lane:"",
    contact:a.lienHe||"",cargo:a.hangHoa||"",summary:((a.tomTat||"")+"\n✉ Từ email của "+(x.fromN||x.from)+" <"+(x.from||"")+">: "+(x.s||"")).trim(),mailRef:{mid:x.mid||"",f:x.f||""},tasks:sv?tplTasks(type):[]};
  if(sv){data.service=sv;if(sv!=="HQ")data.vehicle="Xe cont"}
  if(SPACE==="mine")await setSpace("team");
  const j=await createJob(data);
  if(sv){if(sv!=="VC")addFee(j,FEE_HQ,"tờ khai",true);if(sv!=="HQ")addFee(j,FEE_VC,isTruck(j)?"chuyến":"cont");queueSave(j)}
  try{await db.doc("mailjobs/"+id).update({jobId:j.id,code:j.code})}catch(e){}
  if(quiet)return j;
  S.view="board";renderMain();openJobAny(j.id);toast(`Đã tạo ${j.code} ở cột Mới nhận. Kiểm tra lại thông tin trong phiếu job.`);return j;
}
/* nhóm thư cùng B/L: tạo 1 job từ thư đầu, các thư còn lại gắn vào job đó */
async function mjCreateGroup(ids,btn){if(!canEdit()){viewWarn();return}const L=ids.split(",").filter(Boolean);if(!L.length)return;
  if(btn){btn.disabled=true;btn.textContent="Đang tạo…"}
  const j=await mjCreate(L[0],null,true);if(!j){if(btn){btn.disabled=false;btn.textContent="✓ Tạo 1 job"}return}
  for(const id of L.slice(1))await mjAttach(id,j.id,null);
  S.view="board";renderMain();openJobAny(j.id);toast(`Đã tạo ${j.code} và gắn ${L.length-1} thư cùng B/L vào Trao đổi.`)}
document.addEventListener("click",async e=>{
  const ok=e.target.closest("[data-mjok]");if(ok){mjCreate(ok.dataset.mjok,ok);return}
  const gr=e.target.closest("[data-mjgrp]");if(gr){mjCreateGroup(gr.dataset.mjgrp,gr);return}
  const ga=e.target.closest("[data-mjgan]");if(ga){mjAttach(ga.dataset.mjgan,ga.dataset.job,ga);return}
  const pk=e.target.closest("[data-mjpick]");if(pk){if(SPACE==="mine")await setSpace("team");mjPickOpen(pk.dataset.mjpick,pk);return}
  const gp=e.target.closest("[data-mjganpick]");if(gp){const sel=gp.parentElement.querySelector(".mj-sel");mjAttach(gp.dataset.mjganpick,sel&&sel.value,gp);return}
  if(e.target.closest("[data-mjcancel]")){mjPaint();return}
  const sk=e.target.closest("[data-mjskip]");if(sk){if(!confirm("Bỏ qua thư này, không tạo job?"))return;try{await db.doc("mailjobs/"+sk.dataset.mjskip).update({status:"bo",by:me(),byAt:Date.now()})}catch(er){toast("Chưa bỏ qua được: "+(er?.message||er?.code))}return}
  const mv=e.target.closest("[data-mjmail]");if(mv){const x=(S.mj||[]).find(m=>m.id===mv.dataset.mjmail);if(!x)return;S.mail.folder="inbox";S.mail.q="";S.view="mail";renderMain();mailOpen(x.mid,x.f);return}
});
/* ---------- Chat chung: cả nhóm trao đổi, gắn job bấm được ---------- */
const TEAM_PAGE=200;
let teamSub=null,teamN=TEAM_PAGE,teamPopFrom=Date.now();
S.team=[];S.teamJob=null;S.teamDraft="";S.teamImgs=[];
const TM_IMG_MAX=3; /* ảnh nén ~120 KB, lưu thẳng trong tin (mỗi tin Firestore tối đa 1 MB) */
const teamOn=()=>team()&&SPACE!=="mine";
const teamPickable=()=>S.all.filter(j=>j.shared&&isOpen(j.status)).sort((a,b)=>(b.chatAt||b.createdAt||0)-(a.chatAt||a.createdAt||0));
const jobLabel=j=>String(j.company||j.title||"").slice(0,32);
let teamSeen=(()=>{try{return +localStorage.getItem("sojob.teamSeen")||0}catch(e){return 0}})();
const teamSeenSave=()=>{try{localStorage.setItem("sojob.teamSeen",String(teamSeen))}catch(e){}};
/* mốc đã đọc theo người (teamseen/{email} trên máy chủ), không theo máy: đọc trên điện thoại thì laptop cũng hết chấm đỏ */
const teamBase=()=>{const r=(S.seen.team||[]).find(x=>String(x.mail||"").toLowerCase()===me());return Math.max(teamSeen,(r&&r.at)||0)};
const teamUnread=()=>{const b=teamBase();return S.team.filter(m=>m.by!==me()&&(m.at||0)>b).length};
function teamWatch(){
  seenWatch("team");
  if(!team()||!db||teamSub)return;
  try{
    teamSub=db.collection("teamchat").orderBy("at","desc").limit(teamN).onSnapshot(snap=>{
      const list=snap.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,b)=>(a.at||0)-(b.at||0));
      const fresh=list.filter(m=>(m.at||0)>teamPopFrom&&m.by!==me()&&!m.job);
      S.team=list;S.teamOk=true;teamPopFrom=Math.max(teamPopFrom,...list.map(m=>m.at||0));
      if(fresh.length&&!(S.view==="team"&&!document.hidden)&&!mineOn())teamPop(fresh[fresh.length-1],fresh.length);
      teamPaint();
    },e=>{S.teamErr=e?.message||e?.code||"lỗi";teamPaint()});
  }catch(e){S.teamErr=String(e)}
}
function teamMore(){if(teamSub)try{teamSub()}catch(e){}teamSub=null;teamN+=TEAM_PAGE;teamWatch()}
function teamPop(m,n){
  const fake={id:"__team",chatByName:m.byName||m.by,code:"Chat chung",title:n>1?`${n} tin mới`:"",chatLast:m.text};
  let box=$("#chatPops");if(!box){box=document.createElement("div");box.id="chatPops";document.body.appendChild(box)}
  box.querySelector('[data-pop="__team"]')?.remove();
  const c=document.createElement("div");c.className="cpop team";c.dataset.pop="__team";
  popBanner(c,{title:nmClean(fake.chatByName)||"Chat chung",sub:"Chat chung"+(fake.title?" · "+fake.title:""),msg:m.text||(m.imgs&&m.imgs.length?"📷 Ảnh":"")});
  c.onclick=e=>{popOut(c);if(!e.target.closest(".cpop-x")){if(SPACE==="mine")setSpace("team").then(()=>{S.view="team";renderMain()});else{S.view="team";renderMain()}}};
  [...box.children].forEach(popOut);box.prepend(c);setTimeout(()=>popOut(c),6000);
  if(document.hidden&&!PUSH_ON&&window.Notification&&Notification.permission==="granted")try{const no=new Notification(`💬 ${fake.chatByName} · Chat chung`,{body:m.text||(m.imgs&&m.imgs.length?"📷 Ảnh":""),tag:"teamchat",icon:"icon-192.png"});no.onclick=()=>{window.focus();S.view="team";renderMain();no.close()}}catch(e){}
}
function teamBadge(){try{nbellPaint()}catch(e){}const b=$("#teamBadge"),t=document.querySelector('.tabs [data-view="team"]');if(t)t.hidden=!teamOn();if(!b)return;const n=teamUnread();b.hidden=!n;b.textContent=n>99?"99+":n}
const tmTime=at=>{const d=new Date(at||0),t=new Date();const hm=d.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"});return d.toDateString()===t.toDateString()?hm:hm+" "+d.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"})};
function teamMsgs(){
  if(S.teamErr&&!S.team.length)return `<div class="none">Chưa đọc được Chat chung: ${esc(S.teamErr)}</div>`;
  if(!S.team.length)return db&&teamSub&&!S.teamOk?`<div class="none"><span class="spin"></span>Đang tải tin…</div>`:`<div class="none">${svi("chat")}<b>Chưa có tin nào</b><span>Nhắn cho cả nhóm ở ô bên dưới. Gõ # để gắn lô, gõ @ để nhắc tên.</span></div>`;
  let day="",nw=false,h="";const sm=seenMap("team",S.team),T=S.team;
  T.forEach((m,i)=>{
    const d=new Date(m.at||0).toDateString(),sep=d!==day;
    if(sep){h+=(day?"</section>":"")+`<section class="tg${d===new Date().toDateString()?" now":""}"><div class="tday"><span>${esc(tmDay(m.at))}</span></div>`;day=d}
    const nl=!nw&&S.teamNewFrom!=null&&m.by!==me()&&(m.at||0)>S.teamNewFrom;
    if(nl){nw=true;h+=`<div class="tnew" id="tmNew"><span>Tin mới</span></div>`}
    h+=tmMsg(T,i,sep||nl)+seenRow(sm,m,i===T.length-1)});
  return (T.length>=teamN?`<button class="ghost sm tm-old" data-tm="more">Tải thêm tin cũ</button>`:"")+h+"</section>";
}
function renderTeam(el){
  if(el.dataset.v!=="team"||!$("#tmList")){
    el.dataset.v="team";S.teamNewFrom=teamBase();S.teamNewShown=false;
    el.innerHTML=`<div class="teamchat"><h2 class="tm-vh">Chat chung</h2><div class="tm-main">
      <div class="chat tm-list" id="tmList"></div>
      <button type="button" id="tmDown" hidden>${svi("down")}<em hidden></em></button>
      <div class="tm-in"><div id="tmJob"></div><div id="tmImgs" class="tm-imgs"></div><div id="tmSug" class="tm-sug" hidden></div>
        <div class="chatin"><button type="button" class="tm-b" id="tmPick" title="Gắn lô vào tin (hoặc gõ #)" aria-label="Gắn lô vào tin">${svi("folder")}</button><button type="button" class="tm-b" id="tmImg" title="Gửi ảnh: chụp hoặc chọn ảnh (dán ảnh vào ô nhập cũng được)" aria-label="Gửi ảnh">${svi("cam")}</button><textarea id="tmTxt" rows="1" aria-label="Nhắn cả nhóm" placeholder="${matchMedia("(min-width:1024px)").matches?"Nhắn cả nhóm, gõ # để gắn lô, @ để nhắc tên":"Nhắn cả nhóm…"}">${esc(S.teamDraft)}</textarea><button type="button" id="tmSend" title="Gửi (phím Enter)" aria-label="Gửi">${svi("up")}</button></div></div></div>
      <aside class="tm-side" aria-label="Lô đang bàn"><h3>Lô đang bàn</h3><div id="tmLots"></div></aside></div>`;
    tmWire();
  }
  teamPaint(true);
}
function teamFit(){const b=document.querySelector(".teamchat");if(!b||S.view!=="team")return;
  const mn=document.querySelector("#main"),top=b.getBoundingClientRect().top+(mn&&getComputedStyle(mn).position==="sticky"?0:window.scrollY),vh=window.visualViewport?window.visualViewport.height:window.innerHeight;
  const gb=document.querySelector("#sjg-bar"),tb=gb&&gb.offsetHeight?gb:document.querySelector(".bar .tabs"),tr=tb&&getComputedStyle(tb).position==="fixed"?tb.getBoundingClientRect():null,bot=tr&&tr.top>vh/2?Math.max(0,vh-tr.top):0; // điện thoại: chừa chỗ thanh tab đáy, thanh tab kính #sjg-bar nếu có (màn rộng thanh tab ở bên trái thì không)
  b.style.height=Math.max(320,Math.round(vh-top-10-bot))+"px";
  // đầu trang / thanh tab kính / dải thông báo đổi cỡ sau khi đo (đầu trang kính dựng chậm, thanh tab hiện lại khi đóng phiếu lô) thì đo lại
  if(!teamFit.ro&&window.ResizeObserver){teamFit.ro=new ResizeObserver(()=>requestAnimationFrame(teamFit));["#sjg-bar","header.top","#banner"].forEach(q=>{const e=document.querySelector(q);if(e)teamFit.ro.observe(e)})}}
window.addEventListener("resize",()=>teamFit());window.visualViewport?.addEventListener("resize",()=>teamFit());
function teamPaint(force){
  teamBadge();teamFit();requestAnimationFrame(()=>teamFit());setTimeout(teamFit,350);
  if(S.view!=="team")return;
  const L=$("#tmList");if(!L)return;
  const atBottom=force||L.scrollHeight-L.scrollTop-L.clientHeight<80;
  const y0=L.getBoundingClientRect().top,an=atBottom?null:[...L.querySelectorAll(".m[data-mid]")].find(x=>x.getBoundingClientRect().bottom>y0+40),an0=an?[an.dataset.mid,an.getBoundingClientRect().top]:null; /* đang đọc giữa chừng: vẽ lại hay tải thêm tin cũ vẫn đứng đúng tin đó */
  msgKeep(L,()=>{L.innerHTML=teamMsgs()});
  if(an0){const x=L.querySelector(`.m[data-mid="${CSS.escape(an0[0])}"]`);if(x)L.scrollTop+=x.getBoundingClientRect().top-an0[1]}
  const jb=$("#tmJob");if(jb){const j=S.teamJob&&S.all.find(x=>x.id===S.teamJob);const l=j&&tmLot(j);jb.hidden=!j;jb.innerHTML=j?`${tmDot(l)}<span class="tl-n"><b>${esc(l.code)}</b>${l.name?" · "+esc(l.name):""}</span><span class="tj-n">Lưu cả vào phiếu lô</span><button type="button" data-tm="unjob" aria-label="Bỏ gắn lô" title="Bỏ gắn lô">${svi("x")}</button>`:""}
  tmImgsPaint();tmSide();
  const nw=force&&!S.teamNewShown&&$("#tmNew"); /* mở Chat chung: cuộn tới vạch "Tin mới" (chỗ đọc dở), không nhảy xuống đáy */
  if(nw){S.teamNewShown=true;L.scrollTop=Math.max(0,L.scrollTop+nw.getBoundingClientRect().top-L.getBoundingClientRect().top-56)}else if(atBottom)L.scrollTop=L.scrollHeight;tmDownPaint(); /* cuộn sau khi ô nhập đổi cao (gắn job, Trả lời) */
  if(!document.hidden&&S.team.length){const last=Math.max(...S.team.map(m=>m.at||0));seenPush("team",last);if(last>teamSeen){teamSeen=last;teamSeenSave();teamBadge()}}
}
/* ảnh chờ gửi: chọn / chụp / dán, nén ngay, xem trước có nút bỏ */
const tmImgIn=document.createElement("input");tmImgIn.type="file";tmImgIn.accept="image/*";tmImgIn.multiple=true;tmImgIn.hidden=true;document.body.appendChild(tmImgIn);
tmImgIn.addEventListener("change",()=>{const fs=[...tmImgIn.files];tmImgIn.value="";tmImgsAdd(fs)});
async function tmImgsAdd(fs){fs=fs.filter(f=>/^image\//.test(f.type));if(!fs.length)return;
  if(!assets){toast("Bản này chưa gửi được ảnh.");return}
  const room=TM_IMG_MAX-S.teamImgs.length;if(room<=0){toast(`Mỗi tin gửi tối đa ${TM_IMG_MAX} ảnh. Gửi tin này trước rồi gửi tiếp.`);return}
  if(fs.length>room)toast(`Mỗi tin tối đa ${TM_IMG_MAX} ảnh: chỉ lấy ${room} ảnh đầu.`);
  S.teamImgBusy=true;tmImgsPaint();
  try{for(const f of fs.slice(0,room)){try{const r=await assets.upload(f);const u=String(r.url||r.id),tot=S.teamImgs.reduce((x,y)=>x+y.length,0)+u.length;if(/^data:image\//.test(u)&&u.length<330000&&tot<880000)S.teamImgs.push(u);else toast(tot>=880000&&u.length<330000?"Ảnh trong một tin đã gần 1 MB: gửi tin này trước rồi gửi tiếp.":"Ảnh quá lớn, không nén được: "+(f.name||"ảnh"))}catch(e){toast("Không đọc được ảnh "+(f.name||""))}}}
  finally{S.teamImgBusy=false;tmImgsPaint();$("#tmTxt")?.focus()}}
function tmImgsPaint(){const box=$("#tmImgs");if(!box)return;
  box.innerHTML=S.teamImgs.map((u,i)=>`<span class="ti"><img src="${esc(u)}" alt="Ảnh ${i+1}"><button type="button" data-tm="unimg" data-i="${i}" aria-label="Bỏ ảnh ${i+1}">${svi("x")}</button></span>`).join("")+(S.teamImgBusy?`<span class="ti busy"><span class="spin"></span></span>`:"");
  box.hidden=!S.teamImgs.length&&!S.teamImgBusy;
  const L=$("#tmList");if(L&&L.scrollHeight-L.scrollTop-L.clientHeight<140)L.scrollTop=L.scrollHeight}
function tmImgsToJob(j,imgs){let n=0;for(const u of imgs){if((j.images||[]).length>=12||jobBytes(j)+u.length+200>JOB_MAX)break;(j.images=j.images||[]).push(u);n++}
  if(n)logH(j,{kind:"note",note:`Thêm ${n} ảnh từ Chat chung`});if(n<imgs.length)toast(`Job ${j.code} đã đủ chỗ: ${n?"chỉ lưu "+n+" ảnh vào job":"chưa lưu được ảnh vào job"} (ảnh vẫn có trong Chat chung).`)}
function teamSug(q){
  const box=$("#tmSug");if(!box)return;
  if(q===null){box.hidden=true;return}
  const k=normName(q),dung=j=>k&&normName(j.code).endsWith(k)?1:0; // gõ đúng số lô thì lô đó đứng đầu; tên khách gõ không dấu cũng ra
  const list=teamPickable().filter(j=>!k||normName([j.code,j.company,j.title,j.fwd,tkAllNos(j).join(" "),j.bl].join(" ")).includes(k)).sort((a,b)=>dung(b)-dung(a)).slice(0,8);
  const on=k.length>1?0:-1; // từ 2 ký tự mới tô sẵn dòng đầu: Enter là gắn lô đó
  box.hidden=false;
  box.innerHTML=`<input id="tmSugQ" placeholder="Tìm lô: mã, khách, số tờ khai, B/L…" aria-label="Tìm lô để gắn" value="${esc(q)}">`+(list.map((j,i)=>{const l=tmLot(j);return `<button type="button" data-tmpick="${esc(j.id)}"${i===on?' class="on"':""}>${tmDot(l)}<b>${esc(l.code)}</b><span class="nm">${esc(l.name)}</span><span class="muted">${esc(l.st)}</span></button>`}).join("")||`<div class="muted" style="padding:6px">Không có lô nào khớp (chỉ gắn được lô đang làm ở Sổ chung).</div>`);
}
function tmGan(id){S.teamJob=id;const t=$("#tmTxt");if(t){t.value=t.value.replace(/#\S*$/,"").trimEnd();S.teamDraft=t.value;tmGrow();t.focus()}teamSug(null);teamPaint()}
/* đang gợi ý lô sau dấu #: ↑ ↓ chọn, Enter / Tab gắn lô (như @ nhắc tên); chạy trước phím Enter = gửi (01/01/2027) */
window.addEventListener("keydown",e=>{const box=$("#tmSug");if(!box||box.hidden||!e.target||(e.target.id!=="tmTxt"&&e.target.id!=="tmSugQ"))return;
  const B=[...box.querySelectorAll("[data-tmpick]")],i=B.findIndex(b=>b.classList.contains("on"));if(!B.length)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();e.stopImmediatePropagation();const k=e.key==="ArrowDown"?(i+1)%B.length:(i<1?B.length:i)-1;B.forEach((b,n)=>b.classList.toggle("on",n===k));B[k].scrollIntoView({block:"nearest"});return}
  if(i>=0&&((e.key==="Enter"&&!e.shiftKey&&!e.isComposing)||(e.key==="Tab"&&!e.shiftKey))){e.preventDefault();e.stopImmediatePropagation();tmGan(B[i].dataset.tmpick)}},true);
async function teamSend(){
  const t=$("#tmTxt");const text=(t?.value||"").trim(),imgs=S.teamImgs.slice();if(!text&&!imgs.length)return;
  if(S.teamImgBusy)return toast("Đang nén ảnh, chờ một chút rồi bấm Gửi.");
  if(text.length>4000)return toast("Tin quá dài (tối đa 4000 ký tự).");
  if(!(await secretOk(text,"Chat chung")))return;
  const j=S.teamJob&&S.all.find(x=>x.id===S.teamJob);
  S.teamNewFrom=null;
  const msg=Object.assign({text,by:me(),byName:window.SOJOB_USER||me(),at:Date.now()},imgs.length?{imgs}:{},mnTags("tmTxt",text),replyTake("team"));mnClose();
  const doc=j?Object.assign({job:{id:j.id,code:j.code,label:jobLabel(j)}},msg):msg;
  t.value="";tmGrow();S.teamDraft="";S.teamJob=null;S.teamImgs=[];teamSug(null);tmImgsPaint();
  try{await db.collection("teamchat").add(doc)}catch(e){toast("Chưa gửi được: "+(e?.message||e?.code));t.value=text;tmGrow();S.teamImgs=imgs;tmImgsPaint();return}
  if(j){
    try{await db.collection("jobs/"+j.id+"/chat").add(Object.assign({fromTeam:true},msg));
      if(imgs.length)tmImgsToJob(j,imgs); /* tin gắn job: ảnh lưu luôn vào "Nguồn gốc & tài liệu" của job */
      j.chatAt=msg.at;j.chatBy=me();j.chatByName=msg.byName;j.chatLast=(text||"📷 Ảnh").slice(0,80);j.chatN=(j.chatN||0)+1;queueSave(j,true);chatMarkSeen(j);pushPing(j)}
    catch(e){toast("Đã gửi ở Chat chung nhưng chưa lưu được vào job: "+(e?.message||e?.code))}
  }else pushPingTeam();
  teamPaint(true);
}
function pushBeacon(o){if(!PUSH_URL)return;const body=JSON.stringify(o);try{if(navigator.sendBeacon&&navigator.sendBeacon(PUSH_URL,new Blob([body],{type:"text/plain"})))return}catch(e){}try{fetch(PUSH_URL,{method:"POST",mode:"no-cors",keepalive:true,headers:{"Content-Type":"text/plain"},body}).catch(()=>{})}catch(e){}}
async function pingTok(){try{const u=window.firebase&&firebase.auth().currentUser;return u?await u.getIdToken():""}catch(e){return ""}}
async function pushPingTeam(){if(!PUSH_URL)return;pushBeacon({team:true,token:await pingTok()})}
function teamMirror(j,msg){ // tin nhắn trong job ở Sổ chung → hiện ở Chat chung
  if(!j.shared||!db)return;
  db.collection("teamchat").add(Object.assign({job:{id:j.id,code:j.code,label:jobLabel(j)},from:"job"},msg)).catch(()=>{});
}
document.addEventListener("click",async e=>{
  if(S.view!=="team")return;
  const c=e.target.closest("[data-tmjob]");if(c){e.preventDefault();openJobAny(c.dataset.tmjob);return}
  const p=e.target.closest("[data-tmpick]");if(p){e.preventDefault();tmGan(p.dataset.tmpick);return}
  const b=e.target.closest("#tmSend,#tmPick,#tmImg,[data-tm]");if(!b)return;e.preventDefault();
  if(b.id==="tmSend")return teamSend();
  if(b.id==="tmImg"){tmImgIn.click();return}
  if(b.dataset.tm==="unimg"){S.teamImgs.splice(+b.dataset.i,1);tmImgsPaint();return}
  if(b.id==="tmPick"){const box=$("#tmSug");if(box&&!box.hidden)return teamSug(null);teamSug("");$("#tmSugQ")?.focus();return}
  if(b.dataset.tm==="unjob"){S.teamJob=null;teamPaint();return}
  if(b.dataset.tm==="more")return teamMore();
},true);
document.addEventListener("input",e=>{
  if(e.target.id==="tmTxt"){S.teamDraft=e.target.value;const m=/(?:^|\s)#(\S*)$/.exec(e.target.value);teamSug(m?m[1]:null);return}
  if(e.target.id==="tmSugQ"){const q=e.target.value;const box=$("#tmSug");teamSug(q);const i=$("#tmSugQ");if(i){i.focus();i.setSelectionRange(q.length,q.length)}}
});
document.addEventListener("paste",e=>{if(e.target.id!=="tmTxt"||S.view!=="team")return;const fs=[...(e.clipboardData?.items||[])].filter(i=>i.kind==="file"&&/^image\//.test(i.type)).map(i=>i.getAsFile()).filter(Boolean);if(fs.length){e.preventDefault();e.stopPropagation();tmImgsAdd(fs)}},true);
document.addEventListener("keydown",e=>{if(e.target.id==="tmTxt"&&e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();teamSend()}if((e.target.id==="tmTxt"||e.target.id==="tmSugQ")&&e.key==="Escape"){teamSug(null)}});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)teamPaint()});
/* ---------- Quá hạn: bắt buộc ghi lý do (hoặc gia hạn), chủ sổ duyệt ---------- */
const OD_REASONS=["Khách chưa gửi đủ chứng từ","Chờ hãng tàu / lệnh D/O","Hải quan kiểm tra / yêu cầu bổ sung","Chờ khách thanh toán / nộp thuế","Chờ xe / cảng / bãi","Khác"];
function odState(j){const a=j.odAck;
  if(a&&!a.approved&&!a.rejected)return "pend";
  if(!isOverdue(j))return null;
  if(a&&a.approved&&!a.rejected&&a.deadline===j.deadline)return "ok";
  return "none"}
const odDays=j=>Math.max(1,-(dayDiff(j.deadline)||0));
function odBox(j){const st=odState(j);if(!st)return "";const a=j.odAck||{};
  if(st==="ok")return `<div class="odbox ok">${svi("okc")}Quá hạn ${odDays(j)} ngày · lý do đã duyệt: <b>${esc(a.reason)}</b> (${esc(a.byName||"")})</div>`;
  if(st==="pend")return `<div class="odbox pend"><b>${svi("hour")}Lý do quá hạn chờ duyệt</b><div>Lý do: <b>${esc(a.reason)}</b>${a.newDeadline?` · gia hạn tới <b>${dmy(a.newDeadline)}</b>`:""} · ${esc(a.byName||"")} ghi ${hm(a.at)}</div>
    <div class="lrow">${boss()?`<button class="primary" data-act="odOk">Duyệt</button><button class="ghost danger" data-act="odNo">Không duyệt</button>`:`<span class="muted">Chủ sổ duyệt xong là hết cảnh báo.</span>`}</div></div>`;
  return `<div class="odbox none"><b>${svi("warn")}Quá hạn ${odDays(j)} ngày (hạn ${dmy(j.deadline)}) – ghi lý do để tiếp tục</b>
    ${a.rejected&&a.deadline===j.deadline?`<div>Lý do “${esc(a.reason)}” bị trả về${a.rejectNote?": <b>"+esc(a.rejectNote)+"</b>":""}.</div>`:""}
    <div class="chips odchips">${OD_REASONS.map(r=>`<button type="button" class="sm" data-act="odChip" data-r="${esc(r)}">${esc(r)}</button>`).join("")}</div>
    <div class="odrow"><input id="odTxt" placeholder="Lý do quá hạn (bắt buộc)" aria-label="Lý do quá hạn">
      <label class="oddate"><span>Gia hạn đến</span><input id="odDate" type="date" min="${TODAY()}">${qdHtml("#odDate")}</label>
      <button class="primary" data-act="odSend">Gửi lý do</button></div>
    <small class="muted">Chưa ghi lý do thì không chuyển tiếp được. Lý do được ghi vào lịch sử và khung Trao đổi.</small></div>`}
async function postJobMsg(j,text,extra){ // đăng 1 tin vào Trao đổi của job (lý do quá hạn, giao việc…)
  if(!db||!team())return;const msg=Object.assign({text,by:me(),byName:window.SOJOB_USER||me(),at:Date.now()},extra||{});
  try{await db.collection("jobs/"+j.id+"/chat").add(msg)}catch(e){return}
  j.chatAt=msg.at;j.chatBy=me();j.chatByName=msg.byName;j.chatLast=text.slice(0,80);j.chatN=(j.chatN||0)+1;queueSave(j,true);chatMarkSeen(j);
  teamMirror(j,msg);pushPing(j)}
function odSend(j){odAckSave(j,(($("#odTxt")||{}).value||"").trim(),(($("#odDate")||{}).value||"").trim())}
function odAckSave(j,reason,nd){
  if(!reason){toast("Ghi lý do quá hạn trước (chọn nhanh ở trên hoặc gõ).");$("#odTxt")?.focus();return}
  if(nd&&nd<=TODAY()){toast("Ngày gia hạn phải sau hôm nay.");return}
  const who=window.SOJOB_USER||me()||"",now=Date.now(),old=j.deadline;
  j.odAck={deadline:old,reason,newDeadline:nd,at:now,by:me(),byName:who,approved:boss(),approvedAt:boss()?now:0,approvedByName:boss()?who:""};
  if(nd)j.deadline=nd;
  logH(j,{kind:"note",note:`Quá hạn (hạn ${dmy(old)}): ${reason}${nd?" · gia hạn tới "+dmy(nd):""}${boss()?"":" · chờ duyệt"}`});
  queueSave(j);postJobMsg(j,`⚠ Quá hạn ${dmy(old)}: ${reason}${nd?` · gia hạn tới ${dmy(nd)}`:""}`);
  renderAll(true);toast(boss()?"Đã lưu lý do quá hạn.":"Đã gửi lý do, chờ chủ sổ duyệt.")}
function odDecide(j,ok){const a=j.odAck;if(!boss()||!a)return;
  if(ok){Object.assign(a,{approved:true,approvedAt:Date.now(),approvedByName:window.SOJOB_USER||me()||"chủ sổ"});logH(j,{kind:"note",note:"Duyệt lý do quá hạn: "+a.reason});queueSave(j);renderAll(true);toast("Đã duyệt.");return}
  ask({title:"Không duyệt lý do quá hạn",text:"Lý do: "+a.reason+(a.newDeadline?" · gia hạn tới "+dmy(a.newDeadline):""),ok:"Trả về",fields:[{id:"n",label:"Ghi chú cho nhân viên (không bắt buộc)"}]}).then(v=>{
    if(!v||!j.odAck)return;Object.assign(j.odAck,{rejected:true,rejectNote:(v.n||"").trim()});
    if(a.newDeadline&&j.deadline===a.newDeadline)j.deadline=a.deadline; // trả về thì bỏ gia hạn
    logH(j,{kind:"note",note:"Không duyệt lý do quá hạn: "+a.reason+(v.n?" · "+v.n:"")});queueSave(j);renderAll(true)})}

/* ---------- Số tin chưa đọc từng job ---------- */
const SEEN_N_LS="sojob.chatSeenN";
let seenN=(()=>{try{return JSON.parse(localStorage.getItem(SEEN_N_LS)||"{}")}catch(e){return {}}})();
const seenNSave=()=>{try{localStorage.setItem(SEEN_N_LS,JSON.stringify(seenN))}catch(e){}};
function chatUnread(j){if(!team()||!chatNew(j))return 0;const n=j.chatN||0,s=seenN[j.id];return s==null||!n?1:Math.max(1,n-s)}
const BADGE_N=new Map();
const cbadge=(j,cls)=>{const n=chatUnread(j),k=j.id+(cls||""),o=BADGE_N.get(k);BADGE_N.set(k,n);if(!n)return "";
  return `<span class="cbadge${cls?" "+cls:""}${o!=null&&n>o?" pop":""}" title="${esc((j.chatByName||"")+": "+(j.chatLast||""))}" aria-label="${n} tin nhắn mới">${n>99?"99+":n}</span>`};

/* ---------- Chuông thông báo trên thanh trên cùng ---------- */
/* Trung tâm thông báo (12/2026): chia nhóm theo mức gấp, có nút xử lý ngay trong bảng.
   g: act = cần xử lý (quá hạn / trễ bước chưa ghi lý do) · apv = chờ chủ sổ duyệt · tag = nhắc đến bạn · msg = tin nhắn mới · soon = sắp tới (nhắc việc, hạn cont) */
const NG=[["act","Cần xử lý ngay","#FF3B30"],["apv","Chờ bạn duyệt","#FF9500"],["tag","Nhắc đến bạn","#AF52DE"],["msg","Tin nhắn mới","#0066D6"],["soon","Sắp tới","#8E8E93"]];
const nAgo=t=>{if(!t)return "";const m=Math.round((Date.now()-t)/6e4);if(m<1)return "vừa xong";if(m<60)return m+" phút";const h=Math.round(m/60);if(h<24)return h+" giờ";return Math.round(h/24)+" ngày"};
const nJt=j=>`${j.code}${j.title?" · "+j.title:""}`;
function notifItems(){
  if(!team()||!S.loaded)return [];
  const priv=mineOn(),pool=S.jobs.slice(),out=[]; // S.jobs đã lọc theo sổ đang xem: Sổ chung không lẫn job riêng
  pool.filter(j=>odState(j)==="none").forEach(j=>out.push({g:"act",k:"o"+j.id,ic:svi("warn"),t:nJt(j),s:`Quá hạn ${odDays(j)} ngày (hạn ${dmy(j.deadline)}) · chưa ghi lý do`,tm:odDays(j)+" ngày",id:j.id,a:[["fix","Ghi lý do","nb-r"],["open","Mở job"]],fix:"od"}));
  pool.filter(j=>lateState(j)==="none").forEach(j=>out.push({g:"act",k:"l"+j.id,ic:svi("hour"),t:nJt(j),s:`Trễ ${lateDays(j)} ngày ở “${j.status}” · chưa ghi lý do`,tm:lateDays(j)+" ngày",id:j.id,a:[["fix","Ghi lý do","nb-r"],["open","Mở job"]],fix:"late"}));
  /* cùng danh sách "Cần xử lý ngay" của tab Hôm nay: hạn cont, KTCN, hạn treo, luồng, mã vạch, vướng, trả về, gấp… */
  try{const has=new Set(out.map(x=>x.id)),H=calHot();
    H.rows.forEach(r=>{const j=r.j;if(!j||has.has(j.id)||(r.k==="od"&&odState(j)==="pend"))return;has.add(j.id);
      out.push({g:"act",k:"h"+r.k+j.id,ic:svi(r.lv==="ok"?"okc":r.k==="dem"?"alarm":r.k==="od"?"warn":"flag"),t:nJt(j),s:r.why,id:j.id,warn:r.lv==="bad",a:[["open","Mở job"]]})})}catch(e){}
  if(!priv){
    if(boss()){
      pool.filter(j=>odState(j)==="pend").forEach(j=>out.push({g:"apv",k:"op"+j.id,ic:svi("okc"),t:nJt(j),s:`${nmClean(j.odAck.byName||"")}: “${j.odAck.reason}”${j.odAck.newDeadline?" · xin gia hạn tới "+dmy(j.odAck.newDeadline):""}`,tm:nAgo(j.odAck.at),at:j.odAck.at,id:j.id,a:[["ok","Duyệt","nb-g"],["no","Trả lại"],["open","Mở job"]],apv:"od"}));
      pool.filter(j=>lateState(j)==="pend").forEach(j=>out.push({g:"apv",k:"lp"+j.id,ic:svi("okc"),t:nJt(j),s:`Trễ ở “${j.status}” · ${nmClean(j.lateAck.byName||"")}: “${j.lateAck.reason}”`,tm:nAgo(j.lateAck.at),at:j.lateAck.at,id:j.id,a:[["ok","Duyệt","nb-g"],["no","Trả lại"],["open","Mở job"]],apv:"late"}));
    }
    const goTeam=()=>{S.view="team";if(SPACE==="mine")setSpace("team").then(renderMain);else renderMain()};
    mnUnread().slice(0,10).forEach(m=>out.push({g:"tag",k:"t"+(m.id||m.at),ic:"@",t:`${nmClean(m.byName||m.by)} nhắc bạn${m.job?" · "+m.job.code:" · Chat chung"}`,s:m.text||"",tm:nAgo(m.at),at:m.at,unread:1,
      go:m.job?()=>openJobAny(m.job.id):goTeam,a:[["go","Trả lời","nb-p"]]}));
    const tu=typeof teamUnread==="function"?teamUnread():0;
    if(tu){const L=S.team.filter(m=>m.by!==me()).slice(-1)[0]||{};out.push({g:"msg",k:"team",ic:svi("chat"),t:"Chat chung",s:`${L.byName?nmClean(L.byName)+": ":""}${L.text||""}`,n:tu,tm:nAgo(L.at),at:L.at||0,unread:1,go:goTeam})}
    pool.filter(j=>chatUnread(j)&&j.id!==cur()?.id).sort((a,b)=>(b.chatAt||0)-(a.chatAt||0)).forEach(j=>out.push({g:"msg",k:"c"+j.id,ic:svi("chat"),t:nJt(j),s:`${nmClean(j.chatByName||j.chatBy||"")}: ${j.chatLast||""}`,n:chatUnread(j),tm:nAgo(j.chatAt),at:j.chatAt,unread:1,id:j.id}));
  }
  /* sắp tới: nhắc việc của mình trong 24 giờ tới, hạn cont / lưu bãi còn ≤ 2 ngày */
  const now=Date.now();
  pool.forEach(j=>(j.reminders||[]).forEach(r=>{if(!r.sent&&r.by===me()&&r.at>now&&r.at-now<864e5&&remOn(j))out.push({g:"soon",k:"r"+r.id,ic:svi("alarm"),t:`Nhắc việc · ${j.code}`,s:r.note||j.title||"",tm:new Date(r.at).toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"}),at:r.at,id:j.id})}));
  const hotId=new Set(out.filter(x=>x.g==="act").map(x=>x.id));
  pool.forEach(j=>{const d=dueNext(j);if(d&&d.days<=2&&!hotId.has(j.id))out.push({g:"soon",k:"d"+j.id,ic:svi("alarm"),t:nJt(j),s:d.short,tm:dmy(d.d).slice(0,5),at:Date.parse(d.d),id:j.id,warn:d.days<0})});
  const so=out.filter(x=>x.g==="soon").sort((a,b)=>a.at-b.at);
  return out.filter(x=>x.g!=="soon").concat(so)}
let nOpen=false,nTab="all",nMore=new Set();
const nRed=items=>items.filter(x=>x.g==="act"||x.g==="apv"||x.g==="tag").length;
/* Số trên icon app (17/12/2026, báo cáo xu hướng giao diện: "liếc là biết", giống Zalo): số lô Gấp hôm nay (như dải Hôm nay) + tin @ nhắc mình chưa xem.
   Chỉ tính Sổ chung (đang ở Việc riêng thì giữ số cũ). iPhone: chỉ hiện khi app đã thêm vào màn hình chính và bật thông báo; máy không hỗ trợ thì bỏ qua. */
let sjBadgeN=-1;
function sjBadge(){try{if(!("setAppBadge" in navigator)||!S.loaded||!team()||mineOn())return;
  const g=((tdBoardSets().find(x=>x[0]==="bad")||[])[2]||new Set()).size,t=typeof mnUnread==="function"?mnUnread().length:0,n=g+t;
  if(n===sjBadgeN)return;sjBadgeN=n;(n?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(()=>{})}catch(e){}}
let nbPrev=null;
function nbellPaint(){
  const b=$("#nbell");if(!b)return;b.hidden=!team();const items=notifItems(),n=nRed(items),m=items.some(x=>x.g==="msg"),c=$("#nbN");
  if(c){c.hidden=!n;c.textContent=n>99?"99+":n}
  sjBadge();
  if(nbPrev!=null&&n>nbPrev)symFx(b.querySelector("svg,i"),"sym-bounce");nbPrev=n; // chuông nảy một lần khi có thêm việc / tin
  let d=b.querySelector(".nbdot");if(!d){d=document.createElement("span");d.className="nbdot";b.appendChild(d)}d.hidden=!m;
  b.setAttribute("aria-label",n?`Thông báo: ${n} việc cần xử lý${m?", có tin nhắn mới":""}`:m?"Thông báo: có tin nhắn mới":"Thông báo: không có gì mới");
  if(nOpen)nPanelPaint(items)}
function nSeenAll(){ // đánh dấu đã xem mọi tin nhắn (không đụng việc cần xử lý)
  S.all.forEach(j=>{if(chatUnread(j))chatMarkSeen(j)});
  if(S.team&&S.team.length){const last=Math.max(...S.team.map(m=>m.at||0));if(last>teamSeen){teamSeen=last;teamSeenSave()}}
  try{teamBadge()}catch(e){}renderAll(false)}
function nPanelPaint(items){
  let p=$("#npanel");if(!p){p=document.createElement("div");p.id="npanel";p.className="npanel";p.setAttribute("role","dialog");p.setAttribute("aria-label","Thông báo");document.body.appendChild(p)}
  const priv=mineOn(),cnt=g=>items.filter(x=>g.includes(x.g)).length,nA=cnt(["act","apv"]),nM=cnt(["tag","msg"]);
  const show=nTab==="act"?["act","apv"]:nTab==="msg"?["tag","msg"]:NG.map(g=>g[0]);
  const perm=window.Notification?Notification.permission:"none",snd=nSound();
  const it=(x,i)=>`<div class="np-i g-${x.g}${x.unread?" unread":""}${x.warn?" bad":""}" data-ni="${i}" role="button" tabindex="0"><span class="np-ic">${x.ic}</span><span class="np-t"><span class="np-r"><b>${emoIc(esc(nmClean(x.t)))}</b>${x.tm?`<time>${esc(x.tm)}</time>`:""}</span><small>${emoIc(esc(x.s||""))}${x.n>1?` · <b>${x.n} tin</b>`:""}</small>${x.a?`<span class="np-a">${x.a.map(([k,l,c])=>`<button type="button" class="np-b${c?" "+c:""}" data-na="${k}" data-ni="${i}">${l}</button>`).join("")}</span>`:""}</span></div>`;
  let body="";
  NG.forEach(([g,l,col])=>{if(!show.includes(g))return;const L=items.map((x,i)=>[x,i]).filter(([x])=>x.g===g);if(!L.length)return;
    const lim=nMore.has(g)?99:g==="act"?3:g==="soon"?4:99;
    body+=`<div class="np-g"><span>${l}</span><b style="background:${col}">${L.length}</b>${g==="msg"?`<button type="button" class="np-lnk" data-nseen>Đánh dấu đã xem</button>`:""}</div>`+
      L.slice(0,lim).map(([x,i])=>it(x,i)).join("")+(L.length>lim?`<button type="button" class="np-more" data-nmore="${g}">+ ${L.length-lim} việc nữa · Xem hết</button>`:"")});
  p.innerHTML=`<div class="np-h"><b>Thông báo${priv?" · Việc riêng":""}</b><button type="button" class="np-x" data-nclose aria-label="Đóng">${gl("x")}</button></div>`+
    (priv?"":`<div class="np-seg" role="tablist"><button type="button" data-ntab="all" class="${nTab==="all"?"on":""}">Tất cả</button><button type="button" data-ntab="act" class="${nTab==="act"?"on":""}">Cần xử lý${nA?`<i>${nA}</i>`:""}</button><button type="button" data-ntab="msg" class="${nTab==="msg"?"on":""}">Tin nhắn${nM?`<i class="b">${nM}</i>`:""}</button></div>`)+
    `<div class="np-body">${body||`<div class="np-empty">${svi("okc")}<b>Không có gì cần xem</b><span>${priv?"Job riêng quá hạn / trễ bước sẽ hiện ở đây. Thông báo Sổ chung chỉ hiện khi về Sổ chung.":nTab==="msg"?"Chưa có tin nhắn mới.":"Việc quá hạn, lý do chờ duyệt, tin nhắn mới sẽ hiện ở đây."}</span></div>`}</div>`+
    `<div class="np-f"><span>${perm==="granted"?svi("bell")+"Máy này đã bật thông báo":`${svi("belloff")}Máy này chưa bật thông báo <button type="button" class="np-lnk" data-nperm>Bật</button>`}</span><button type="button" class="np-lnk" data-ntest>Thử</button><label class="np-sw"><span>Âm báo</span><input type="checkbox" data-nsnd${snd?" checked":""}><i></i></label></div>`;
  p.onclick=async e=>{
    if(e.target.closest("[data-nclose]")){nToggle(false);return}
    if(e.target.closest("[data-ntest]")){pushTest();return}
    if(e.target.closest("[data-nperm]")){await bellClick();nPanelPaint(notifItems());return}
    if(e.target.closest("[data-nsnd]")){const on=e.target.closest("[data-nsnd]").checked;try{localStorage.setItem("sojob.sound",on?"1":"0")}catch(x){}if(on)nBeep();return}
    if(e.target.closest(".np-sw"))return;
    const tb=e.target.closest("[data-ntab]");if(tb){nTab=tb.dataset.ntab;nPanelPaint(notifItems());return}
    const mo=e.target.closest("[data-nmore]");if(mo){nMore.add(mo.dataset.nmore);nPanelPaint(notifItems());return}
    if(e.target.closest("[data-nseen]")){nSeenAll();return}
    const ab=e.target.closest("[data-na]");
    const x=e.target.closest("[data-ni]");if(!x)return;const itm=items[+x.dataset.ni];if(!itm)return;
    const j=itm.id&&S.all.find(z=>z.id===itm.id),act=ab?ab.dataset.na:(itm.fix?"fix":"go");
    if(act==="ok"&&j){if(itm.apv==="od")odDecide(j,true);else{Object.assign(j.lateAck,{approved:true,approvedAt:Date.now(),approvedByName:window.SOJOB_USER||me()||"chủ sổ"});logH(j,{kind:"note",note:"Duyệt lý do: "+j.lateAck.reason});queueSave(j);renderAll(false);toast("Đã duyệt lý do của "+j.code+".",{kind:"ok"})}return}
    if(act==="no"&&j){nToggle(false);if(itm.apv==="od")odDecide(j,false);else{await openJobAny(j.id);S.lateOpen=j.id;renderDetail(true);setTimeout(()=>document.querySelector('[data-act="lateNo"]')?.click(),120)}return}
    nToggle(false);
    if(act==="fix"&&j){await openJobAny(j.id);if(itm.fix==="late"){S.lateOpen=j.id;renderDetail(true);setTimeout(()=>{$("#lateTxt")?.focus();$("#lateTxt")?.scrollIntoView({block:"center"})},150)}else setTimeout(()=>{const x=phReveal("#odTxt");x?.focus();x?.scrollIntoView({block:"center"})},150);return}
    if(itm.go)itm.go();else if(itm.id)openJobAny(itm.id)};
  p.onkeydown=e=>{if(e.key==="Enter"&&e.target.matches(".np-i")){e.preventDefault();e.target.click()}}}
function nToggle(o){nOpen=o;$("#nbell")?.setAttribute("aria-expanded",o?"true":"false");if(o){nMore.clear();nPanelPaint(notifItems())}else $("#npanel")?.remove()}
document.addEventListener("click",e=>{if(e.target.closest("#nbell")){nToggle(!nOpen);return}if(nOpen&&e.target.isConnected&&!e.target.closest("#npanel,.modal,#ask,#toast,[data-sjg-bell]"))nToggle(false)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&nOpen)nToggle(false)});
/* âm báo: tiếng "ting" ngắn khi có tin / nhắc lúc app đang mở (tắt trong bảng thông báo) */
const nSound=()=>{try{return localStorage.getItem("sojob.sound")!=="0"}catch(e){return true}};
let nAC=null,nBeepAt=0;
function nBeep(){if(!nSound()||Date.now()-nBeepAt<1500)return;nBeepAt=Date.now();
  try{nAC=nAC||new (window.AudioContext||window.webkitAudioContext)();const t=nAC.currentTime;[[880,0],[1320,.09]].forEach(([f,d])=>{const o=nAC.createOscillator(),g=nAC.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.12,t+d+.015);g.gain.exponentialRampToValueAtTime(.001,t+d+.35);o.connect(g).connect(nAC.destination);o.start(t+d);o.stop(t+d+.4)})}catch(e){}}
