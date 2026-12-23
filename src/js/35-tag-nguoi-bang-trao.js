/* ---------- Tag người bằng @ (Trao đổi trong job + Chat chung) ---------- */
// Danh bạ: mỗi người tự ghi tên mình vào meta/people khi mở app (nhân viên không đọc được danh sách thành viên)
S.people={};let peopleSub=null;
const TAG_ALL="Tất cả";
function peopleWatch(){
  if(!team()||!db||peopleSub)return;
  const ml=me();let first=true;
  try{peopleSub=db.doc("meta/people").onSnapshot(s=>{S.people=(s.exists&&s.data().p)||{};
    const mine=S.people[ml],nm=window.SOJOB_USER||"";
    if(mine&&mine.set==="owner"&&mine.n){if(window.SOJOB_USER!==mine.n){window.SOJOB_USER=mine.n;try{localStorage.setItem((boss()?"sojob.myName.":"sojob.memName.")+ml,mine.n)}catch(e){}}} // tên đã đặt (chủ sổ đặt cho nhân viên, hoặc chủ sổ tự đặt) thắng tên Google
    else if(first&&ml&&nm&&(!mine||mine.n!==nm))db.doc("meta/people").set({p:{[ml]:{n:nm,at:Date.now()}}},{merge:true}).catch(()=>{});
    first=false},()=>{})}catch(e){}
  if(boss())db.collection("members").get().then(q=>{const p={};q.docs.forEach(d=>{const n=String((d.data()||{}).name||"").trim();if(n)p[d.id.toLowerCase()]={n,at:Date.now(),set:"owner"}});if(Object.keys(p).length)return db.doc("meta/people").set({p},{merge:true})}).catch(()=>{});
}
const peopleList=()=>Object.entries(S.people).filter(([m,v])=>m!==me()&&v&&v.n).map(([m,v])=>({m,n:v.n})).sort((a,b)=>a.n.localeCompare(b.n,"vi"));
// Tag đang chọn cho từng ô gõ (id ô → [{m,n}]); lúc gửi chỉ giữ tag còn chữ @Tên trong tin
const mnPicked={};
function mnTags(boxId,text){
  const L=(mnPicked[boxId]||[]).filter(t=>text.includes("@"+t.n));
  const all=text.includes("@"+TAG_ALL);
  const tags=[...new Set(L.filter(t=>t.m!=="*").map(t=>t.m))],names=[...new Set(L.map(t=>t.n))];
  if(all&&!names.includes(TAG_ALL))names.push(TAG_ALL);
  delete mnPicked[boxId];
  const o={};if(tags.length)o.tags=tags;if(all)o.tagAll=true;if(names.length)o.tagN=names;return o}
const mnMine=m=>m.by!==me()&&(m.tagAll||(m.tags||[]).includes(me()));
const URL_RE=/\bhttps?:\/\/[^\s<>"']+/gi;
function mnLink(u){u=u.replace(/[.,;:!?)\]}»"']+$/,"");let host=u;try{const x=new URL(u);host=x.hostname.replace(/^www\./,"")+(x.pathname.length>1||x.search?"/…":"")}catch(e){}
  return {u,html:`<a class="mlink" href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(u)}">${esc(host)}</a>`}}
function mnText(m){ // chữ tin nhắn đã escape, tô xanh các @Tên, link bấm được (mở thẻ mới)
  const raw=String(m.text||"");let h="",i=0;
  raw.replace(URL_RE,(x,at)=>{const L=mnLink(x);h+=emoIc(esc(raw.slice(i,at)))+L.html;i=at+L.u.length;return x});
  h+=emoIc(esc(raw.slice(i)));
  (m.tagN||[]).slice().sort((a,b)=>b.length-a.length).forEach(n=>{const k=esc("@"+n);h=h.split(k).join(`<span class="mtag">${k}</span>`)});
  return h}
// Khung gợi ý
let mnState=null; // {el, start, items, i}
function mnClose(){mnState=null;$("#mnSug")?.remove()}
function mnOpen(el,start,q){
  const k=noAcc(q);
  const items=[{m:"*",n:TAG_ALL,s:"Báo cho cả nhóm"}].concat(peopleList().map(p=>({m:p.m,n:p.n,s:p.m})))
    .filter(x=>!k||noAcc(x.n).includes(k)||x.m.startsWith(k)).slice(0,8);
  if(!items.length){mnClose();return}
  mnState={el,start,items,i:Math.min(mnState&&mnState.el===el?mnState.i:0,items.length-1)};
  let box=$("#mnSug");const host=el.closest(".chatin");if(!host)return;
  if(!box||box.parentElement!==host){box?.remove();box=document.createElement("div");box.id="mnSug";box.className="mn-sug";box.setAttribute("role","listbox");box.setAttribute("aria-label","Chọn người để tag");host.appendChild(box)}
  box.innerHTML=items.map((x,i)=>`<button type="button" role="option" data-mn="${i}" class="${i===mnState.i?"on":""}" aria-selected="${i===mnState.i}"><b>@${esc(x.n)}</b><small>${esc(x.s)}</small></button>`).join("")+
    (peopleList().length?"":`<div class="mn-note">Chưa có tên đồng nghiệp: mỗi người mở app bản mới một lần là hiện ở đây.</div>`);
}
function mnPick(i){
  const st=mnState;if(!st)return;const x=st.items[i];if(!x)return;const el=st.el,v=el.value,pos=el.selectionStart;
  const ins="@"+x.n+" ";el.value=v.slice(0,st.start)+ins+v.slice(pos);const c=st.start+ins.length;el.setSelectionRange(c,c);
  (mnPicked[el.id]=mnPicked[el.id]||[]).push({m:x.m,n:x.n});
  mnClose();el.focus();el.dispatchEvent(new Event("input",{bubbles:true}))}
function mnCanTag(el){
  if(!team()||!el)return false;
  if(el.id==="tmTxt")return true;
  if(el.id==="chatTxt"){const j=cur();return !!j&&!(boss()&&isMine(j))}
  return false}
document.addEventListener("input",e=>{
  const el=e.target;if(el.id!=="chatTxt"&&el.id!=="tmTxt")return;
  if(!mnCanTag(el)){mnClose();return}
  const before=el.value.slice(0,el.selectionStart),m=/(?:^|\s)@([^\s@]{0,20})$/.exec(before);
  if(!m){mnClose();return}
  mnOpen(el,before.length-m[1].length-1,m[1]);
});
window.addEventListener("keydown",e=>{ // chạy trước phím Enter = gửi
  if(!mnState||e.target!==mnState.el)return;
  const n=mnState.items.length;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();e.stopImmediatePropagation();mnState.i=(mnState.i+(e.key==="ArrowDown"?1:n-1))%n;
    $("#mnSug")?.querySelectorAll("[data-mn]").forEach((b,i)=>{b.classList.toggle("on",i===mnState.i);b.setAttribute("aria-selected",i===mnState.i)});return}
  if((e.key==="Enter"&&!e.shiftKey&&!e.isComposing)||e.key==="Tab"){e.preventDefault();e.stopImmediatePropagation();mnPick(mnState.i);return}
  if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();mnClose()}
},true);
document.addEventListener("mousedown",e=>{const b=e.target.closest("[data-mn]");if(b){e.preventDefault();mnPick(+b.dataset.mn);return}if(mnState&&!e.target.closest("#mnSug")&&e.target!==mnState.el)mnClose()},true);
// Chuông: tin tag mình chưa xem (lấy từ Chat chung, gồm cả tin trong job được chép sang)
function mnUnread(){
  if(!team())return [];
  return (S.team||[]).filter(m=>mnMine(m)&&(m.at||0)>Math.max(teamSeen,m.job?(chatSeen&&chatSeen[m.job.id])||0:0)).sort((a,b)=>(b.at||0)-(a.at||0))}
/* Khung chọn bước (mở từ nút Chuyển tiếp): bấm ra ngoài hoặc Esc thì đóng */
document.addEventListener("click",e=>{const p=document.getElementById("stpop");if(!p||p.hidden)return;if(e.target.closest("#stpop,[data-act=stpop]"))return;p.hidden=true;document.querySelector("[data-act=stpop]")?.setAttribute("aria-expanded","false")});
document.addEventListener("keydown",e=>{const p=document.getElementById("stpop");if(e.key==="Escape"&&p&&!p.hidden){p.hidden=true;document.querySelector("[data-act=stpop]")?.focus()}});
/* ---------- Trả lời / xoá tin nhắn (Trao đổi trong job + Chat chung) ---------- */
S.reply=null; // {ctx:"job"|"team", id, byName, text}
/* ảnh trong tin (Chat chung, Trao đổi trong job): ảnh nhỏ bấm xem to */
function msgImgs(m){const L=(m.imgs||[]).filter(u=>/^data:image\//.test(u)||/^https:\/\//.test(u));if(!L.length)return "";
  return `<div class="mimgs n${Math.min(L.length,3)}">${L.map((u,i)=>`<button type="button" class="mimg" data-mimg="${esc(m.id||"")}" data-i="${i}" aria-label="Xem ảnh ${i+1}"><img src="${esc(u)}" alt="" loading="lazy" decoding="async"></button>`).join("")}</div>`}
function imgBox(list,i){if(!list||!list.length)return;let k=Math.max(0,Math.min(i,list.length-1));
  const d=document.createElement("div");d.className="imgbox";d.setAttribute("role","dialog");d.setAttribute("aria-label","Xem ảnh");
  const paint=()=>{d.innerHTML=`<img src="${esc(list[k])}" alt="Ảnh ${k+1}">${list.length>1?`<span class="ib-n">${k+1} / ${list.length}</span><button type="button" class="ib-p" aria-label="Ảnh trước">‹</button><button type="button" class="ib-x2" aria-label="Ảnh sau">›</button>`:""}<button type="button" class="ib-c" aria-label="Đóng">✕</button>`};
  const close=()=>{document.removeEventListener("keydown",kd,true);d.classList.add("out");setTimeout(()=>d.remove(),150)};
  const kd=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close()}else if(e.key==="ArrowRight"&&list.length>1){k=(k+1)%list.length;paint()}else if(e.key==="ArrowLeft"&&list.length>1){k=(k-1+list.length)%list.length;paint()}};
  d.addEventListener("click",e=>{e.stopPropagation();if(e.target.closest(".ib-p")){k=(k-1+list.length)%list.length;paint();return}if(e.target.closest(".ib-x2")){k=(k+1)%list.length;paint();return}close()});
  document.addEventListener("keydown",kd,true);paint();document.body.appendChild(d)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-mimg]");if(!b)return;e.preventDefault();e.stopPropagation();
  const id=b.dataset.mimg,m=(S.team||[]).find(x=>x.id===id)||Object.values(S.chat||{}).flat().find(x=>x&&x.id===id);if(m)imgBox(m.imgs||[],+b.dataset.i||0)},true);
function msgReply(m){const r=m.reply;if(!r)return "";
  return `<button type="button" class="mreply" data-mgo="${esc(r.id||"")}" title="Xem tin gốc"><b>${svi("back","in")}${esc(r.by===me()?"Bạn":nmClean(r.byName||""))}</b><span>${emoIc(esc(r.text||""))}</span></button>`}
function msgActs(m,ctx){if(!m.id||String(m.id).startsWith("tmp"))return "";
  const mine=m.by===me()&&Date.now()-(m.at||0)<MSG_EDIT_MS;
  const lk=(m.likes||[]).includes(me());
  return `${likeBadge(m)}<span class="macts"><button type="button" class="ghost sm${lk?" liked":""}" data-mact="like">${svi("like")}${lk?"Bỏ thích":"Thích"}</button><button type="button" class="ghost sm" data-mact="reply">↩ Trả lời</button>${ctx==="job"?msgActsJob(m):""}${mine?`<button type="button" class="ghost sm" data-mact="edit">Sửa</button>`:""}${boss()||mine?`<button type="button" class="ghost sm danger" data-mact="del">Xoá</button>`:""}</span>`}
const MSG_EDIT_MS=5*60*1000;
/* 👍 Thích tin nhắn: mỗi tin giữ danh sách email người thích; bấm lại để bỏ */
function likeBadge(m){const L=m.likes||[];if(!L.length)return "";
  const names=L.map(x=>x===me()?"Bạn":whoName(x));
  return `<button type="button" class="mlike${L.includes(me())?" on":""}" data-mact="like" title="${esc(names.join(", ")+" đã thích")}">${svi("like")}${L.length>1?L.length:esc(names[0])}</button>`}
async function msgLike(ctx,m){
  const L=(m.likes||[]).slice(),i=L.indexOf(me());if(i>=0)L.splice(i,1);else L.push(me());
  const old=m.likes;m.likes=L;ctx==="job"?chatPaint(cur().id):teamPaint();
  try{await db.doc(ctx==="job"?"jobs/"+cur().id+"/chat/"+m.id:"teamchat/"+m.id).update({likes:L})}
  catch(e){m.likes=old;ctx==="job"?chatPaint(cur().id):teamPaint();toast("Chưa thích được: "+(e?.message||e?.code||e))}}
async function msgMirrors(ctx,m){ // tìm bản chép của tin ở nơi còn lại (cùng người gửi, cùng giờ gửi)
  const out=[];try{
    if(ctx==="job"){const j=cur();const q=await db.collection("teamchat").where("at","==",m.at).get();q.docs.filter(d=>d.data().by===m.by&&d.data().job?.id===j.id).forEach(d=>out.push("teamchat/"+d.id))}
    else if(m.job&&m.job.id){const q=await db.collection("jobs/"+m.job.id+"/chat").where("at","==",m.at).get();q.docs.filter(d=>d.data().by===m.by).forEach(d=>out.push("jobs/"+m.job.id+"/chat/"+d.id))}
  }catch(e){}return out}
async function msgEdit(ctx,m){
  const v=await ask({title:"Sửa tin nhắn",text:"Sửa được trong 5 phút sau khi gửi.",ok:"Lưu",fields:[{id:"t",label:"Nội dung",value:m.text||""}]});
  if(!v)return;const t=String(v.t||"").trim();if(!t||t===m.text)return;if(t.length>4000)return toast("Tin quá dài (tối đa 4000 ký tự).");
  const path=ctx==="job"?"jobs/"+cur().id+"/chat/"+m.id:"teamchat/"+m.id,up={text:t,editedAt:Date.now()};
  try{await db.doc(path).update(up);for(const p of await msgMirrors(ctx,m))await db.doc(p).update(up).catch(()=>{});toast("Đã sửa tin nhắn.")}
  catch(e){toast(/permission/i.test(e?.code||e?.message||"")?"Quá 5 phút, không sửa được nữa.":"Chưa sửa được: "+(e?.message||e?.code))}}
function replyTake(ctx){const r=S.reply;if(!r||r.ctx!==ctx)return {};S.reply=null;replyBar();return {reply:{id:r.id,by:r.by,byName:r.byName,text:r.text}}}
function replyBar(){document.querySelectorAll(".rbar").forEach(x=>x.remove());const r=S.reply;if(!r)return;
  const box=document.querySelector(r.ctx==="job"?"#chatTxt":"#tmTxt")?.closest(".chatin");if(!box)return;
  const d=document.createElement("div");d.className="rbar";d.innerHTML=`<span><b>↩ Trả lời ${esc(r.by===me()?"tin của bạn":r.byName)}</b><span>${esc(r.text)}</span></span><button type="button" class="x" data-mact="unreply" aria-label="Bỏ trả lời">✕</button>`;
  box.parentElement.insertBefore(d,box);
  const L=r.ctx==="job"?box.closest(".sec")?.querySelector(".chat"):$("#tmList");if(L)L.scrollTop=L.scrollHeight}
/* đầu tin: người khác có vòng chữ cái + tên to, cùng màu với dòng "Đã xem"; tin liền mạch của cùng người chỉ ghi giờ; tin của mình chỉ ghi giờ */
const msgRun=(ms,i)=>{const m=ms[i],p=ms[i-1];return !p||p.by!==m.by||new Date(p.at||0).toDateString()!==new Date(m.at||0).toDateString()||(m.at||0)-(p.at||0)>6e5||!!m.reply}
function msgHead(m,t,first){const me_=m.by===me(),x=`${mnMine(m)?' · <b class="tagme-l">nhắc bạn</b>':""}${m.editedAt?" · đã sửa":""}`;
  if(me_||!first)return `<small class="mh">${t}${x}</small>`;
  const h=avHue(String(m.by||"").toLowerCase()),n=msgWho(m);
  return `<small class="mh first" style="--h:${h}"><i class="av" aria-hidden="true">${msgBot(m)?svi("bot"):esc(avIni(n))}</i><b class="mw">${esc(n)}</b><span>${t}${x}</span></small>`}
const msgList=ctx=>ctx==="job"?(S.chat[cur()?.id]||[]):(S.team||[]);
async function msgDelete(ctx,m){
  if(!db||!(boss()||(m.by===me()&&Date.now()-(m.at||0)<MSG_EDIT_MS)))return;
  const v=await ask({title:"Xoá tin nhắn",text:`${m.byName||m.by}: ${String(m.text||"").slice(0,120)}\n\nXoá hẳn, không khôi phục được. Bản chép của tin này (ở Chat chung hoặc trong job) cũng bị xoá.`,ok:"Xoá",danger:true});
  if(!v)return;
  try{
    const mir=await msgMirrors(ctx,m);
    await db.doc(ctx==="job"?"jobs/"+cur().id+"/chat/"+m.id:"teamchat/"+m.id).delete();
    for(const p of mir)await db.doc(p).delete().catch(()=>{});
    toast("Đã xoá tin nhắn.")
  }catch(e){toast(/permission/i.test(e?.code||e?.message||"")?"Quá 5 phút, không xoá được nữa.":"Chưa xoá được: "+(e?.message||e?.code||e))}}
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-mact]");
  if(a){e.preventDefault();e.stopPropagation();
    if(a.dataset.mact==="unreply"){S.reply=null;replyBar();return}
    const el=a.closest("[data-mid]"),ctx=a.closest("#tmList")?"team":"job",m=msgList(ctx).find(x=>x.id===el?.dataset.mid);if(!m)return;
    if(a.dataset.mact==="reply"){S.reply={ctx,id:m.id,by:m.by,byName:m.byName||m.by,text:String(m.text||"").slice(0,120)};replyBar();document.querySelector(ctx==="job"?"#chatTxt":"#tmTxt")?.focus();return}
    if(a.dataset.mact==="del"){msgDelete(ctx,m);return}
    if(a.dataset.mact==="edit"){msgEdit(ctx,m);return}
    if(a.dataset.mact==="like"){msgLike(ctx,m);return}
    if(ctx==="job"&&a.dataset.mact==="rem"){msgRem(m);return}
    if(ctx==="job"&&a.dataset.mact==="pin"){pinMsg(m);msgBack(m.id,"pin");return}}
  const g=e.target.closest("[data-mgo]");
  if(g){const t=g.closest(".chat")?.querySelector(`[data-mid="${CSS.escape(g.dataset.mgo)}"]`);if(t){t.scrollIntoView({block:"center",behavior:"smooth"});t.classList.add("flash");setTimeout(()=>t.classList.remove("flash"),1400)}else toast("Tin gốc đã bị xoá hoặc nằm ở trang cũ.");return}
  const bub=e.target.closest(".chat .m[data-mid]");
  if(bub&&!e.target.closest("button,a")){document.querySelectorAll(".chat .m.act").forEach(x=>x!==bub&&x.classList.remove("act"));bub.classList.toggle("act")}
},true);
/* ---------- Báo cáo tháng (chủ sổ): số job, doanh thu, NET, lãi gộp, công nợ; xuất Excel ---------- */
S.rpMonth=null;
const rpKey=j=>String(jobDate(j)).slice(0,7);
function rpCalc(month){
  const js=S.jobs.filter(j=>rpKey(j)===month),row=j=>{
    const Q=j.quote||[],dv=Q.filter(q=>!q.ch).reduce((a,q)=>a+num(q.qty)*num(q.price),0),ch=Q.filter(q=>q.ch).reduce((a,q)=>a+num(q.qty)*num(q.price),0),
      net=Q.filter(q=>!q.ch&&num(q.net)>0).reduce((a,q)=>a+num(q.qty)*num(q.net),0),noNet=Q.some(q=>!q.ch&&num(q.price)>0&&!(num(q.net)>0));
    return {j,dv,ch,net,lai:SPACE==="mine"?num(j.debitAmount)-num(j.cost):dv-net,noNet,no:j.debitDate&&!j.paidDate?num(j.debitAmount):0}};
  const R=js.map(row),sum=k=>R.reduce((a,r)=>a+r[k],0);
  const by={};R.forEach(r=>{const k=r.j.fwd||r.j.company||"(chưa ghi)";const g=by[k]=by[k]||{k,n:0,dv:0,ch:0,net:0,lai:0,no:0};g.n++;["dv","ch","net","lai","no"].forEach(x=>g[x]+=r[x])});
  const noAll=S.jobs.filter(j=>j.debitDate&&!j.paidDate);
  return {month,R,n:js.length,done:js.filter(j=>j.status==="Hoàn thành").length,fail:js.filter(j=>j.status===FAIL).length,open:js.filter(j=>isOpen(j.status)).length,
    late:js.filter(j=>j.odAck||isOverdue(j)).length,dv:sum("dv"),ch:sum("ch"),net:sum("net"),lai:sum("lai"),noNet:R.filter(r=>r.noNet).length,
    groups:Object.values(by).sort((a,b)=>b.dv-a.dv),noAll:noAll.reduce((a,j)=>a+num(j.debitAmount),0),noAllN:noAll.length}}
/* Báo cáo · Việc riêng: đang chạy, đã thu trong tháng, trả Tuấn (số liệu trước nằm ở dải trên đầu trang) */
function mineRpHtml(month){
  const add=(o,v,c)=>{c=c||"VND";o[c]=(o[c]||0)+num(v)},paid={};let run=0;
  S.jobs.forEach(j=>{if(isOpen(j.status))run++;if(j.paidDate&&String(j.paidDate).startsWith(month))add(paid,j.debitAmount,j.debitCurrency)});
  const show=o=>Object.keys(o).length?Object.entries(o).map(([c,v])=>`${fmt(v,c)}${c==="VND"?"":" "+esc(c)}`).join(" + "):"0";
  const nP=S.jobs.filter(j=>j.paidDate&&String(j.paidDate).startsWith(month)).length,nT=S.jobs.filter(j=>rpKey(j)===month&&j.doer==="Tuấn").length;
  return `<div><b>${run}</b><span>job đang chạy</span><small>mọi tháng, chưa xong</small></div>
      <div><b>${show(paid)}</b><span>đã thu trong tháng</span><small>${nP} job ghi ngày thu</small></div>
      <div><b>${fmt(nT*FEE_TUAN,"VND")}</b><span>trả Tuấn</span><small>${nT} tờ khai × ${fmt(FEE_TUAN,"VND")}</small></div>`}
function renderReport(el){
  const months=[...new Set(S.jobs.map(rpKey))].sort().reverse();const now=TODAY().slice(0,7);if(!months.includes(now))months.unshift(now);
  if(!S.rpMonth||!months.includes(S.rpMonth))S.rpMonth=months[0];
  const r=rpCalc(S.rpMonth),v=x=>fmt(x,"VND"),ml=m=>m.slice(5)+"/"+m.slice(0,4);
  el.dataset.v="report";
  el.innerHTML=`<div class="rp"><div class="rp-h"><label class="fld"><span>Tháng</span><select id="rpMonth">${months.map(m=>`<option value="${m}"${m===S.rpMonth?" selected":""}>Tháng ${ml(m)}</option>`).join("")}</select></label>
      <button class="primary" id="rpXlsx">${ic("xlsx")}Xuất Excel</button>${SPACE==="mine"?`<button class="sm" data-rpxl="in" title="Nhập danh sách job riêng từ file Excel">${ic("xlsx")}Nhập job từ Excel</button><button class="sm" data-rpxl="out" title="Xuất toàn bộ job riêng ra Excel">${ic("xlsx")}Xuất danh sách job</button>`:""}<span class="muted">${SPACE==="mine"?"Việc riêng":"Sổ chung"} · tính theo ngày tờ khai, chưa có thì theo ngày tạo job</span></div>
    <div class="rp-k">
      <div><b>${r.n}</b><span>job trong tháng</span><small>${r.done} xong · ${r.open} đang làm</small></div>
      <div><b>${v(r.dv)}</b><span>phí dịch vụ (chưa VAT)</span><small>chi hộ ${v(r.ch)}</small></div>
      <div><b>${v(r.lai)}</b><span>${SPACE==="mine"?"lãi (tiền debit − chi phí)":"lãi gộp (phí dịch vụ − NET)"}</span><small>${SPACE==="mine"?(n=>n?`<button type="button" class="rp-mb" data-rpmiss aria-expanded="${S.rpMiss}">${n} job chưa có tiền debit ›</button>`:"đủ tiền debit")(r.R.filter(x=>!(num(x.j.debitAmount)>0)).length):r.noNet?`<button type="button" class="rp-mb" data-rpmiss aria-expanded="${S.rpMiss}">${r.noNet} job chưa nhập đủ NET ›</button>`:"đủ NET"}</small></div>
      <div class="${r.noAll?"warn":""}"><b>${v(r.noAll)}</b><span>công nợ chưa thu (mọi tháng)</span><small>${r.noAllN} job đã gửi debit</small></div>
      <div class="${r.late?"bad":""}"><b>${r.late}</b><span>job quá hạn trong tháng</span><small>gồm đã ghi lý do</small></div>${SPACE==="mine"?mineRpHtml(S.rpMonth):""}</div>
    ${rpMissHtml(r)}
    ${team()&&SPACE!=="mine"?rpLoad():""}
    <div class="qwrap" tabindex="0"><table class="rp-t"><thead><tr><th>FWD / khách</th><th class="num">Job</th><th class="num">Phí dịch vụ</th><th class="num">Chi hộ</th><th class="num">NET</th><th class="num">Lãi gộp</th><th class="num">Chưa thu</th></tr></thead><tbody>
      ${r.groups.map(g=>`<tr><td>${esc(g.k)}</td><td class="num">${g.n}</td><td class="num">${v(g.dv)}</td><td class="num">${v(g.ch)}</td><td class="num">${v(g.net)}</td><td class="num"><b>${v(g.lai)}</b></td><td class="num">${g.no?v(g.no):""}</td></tr>`).join("")||`<tr><td colspan="7" class="muted">Tháng này chưa có job.</td></tr>`}
      </tbody>${r.groups.length?`<tfoot><tr><td>Cộng</td><td class="num">${r.n}</td><td class="num">${v(r.dv)}</td><td class="num">${v(r.ch)}</td><td class="num">${v(r.net)}</td><td class="num"><b>${v(r.lai)}</b></td><td class="num"></td></tr></tfoot>`:""}</table></div></div>`;
  el.querySelector("#rpMonth").onchange=e=>{S.rpMonth=e.target.value;renderReport(el)};
  el.querySelector("#rpXlsx").onclick=()=>rpXlsx(r);
  el.querySelectorAll("[data-rpxl]").forEach(b=>b.onclick=()=>b.dataset.rpxl==="in"?xlImport():xlExport());
}
async function rpXlsx(r){
  let X;try{X=await loadXL()}catch(e){return toast(e.message)}
  const wb=new X.Workbook(),hd=ws=>{ws.getRow(1).font={bold:true};ws.getRow(1).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FFE3F0FA"}};ws.views=[{state:"frozen",ySplit:1}]},money="#,##0";
  const a=wb.addWorksheet("Tổng hợp");a.columns=[{header:"FWD / khách",width:34},{header:"Số job",width:9},{header:"Phí dịch vụ",width:16,style:{numFmt:money}},{header:"Chi hộ",width:16,style:{numFmt:money}},{header:"NET",width:16,style:{numFmt:money}},{header:"Lãi gộp",width:16,style:{numFmt:money}},{header:"Chưa thu",width:16,style:{numFmt:money}}];
  r.groups.forEach(g=>a.addRow([g.k,g.n,g.dv,g.ch,g.net,g.lai,g.no||null]));a.addRow(["Cộng",r.n,r.dv,r.ch,r.net,r.lai,null]).font={bold:true};hd(a);
  const b=wb.addWorksheet("Chi tiết job");b.columns=[{header:"Mã job",width:14},{header:"Ngày",width:12},{header:"Tiêu đề",width:40},{header:"FWD",width:18},{header:"Khách",width:30},{header:"Giai đoạn",width:20},{header:"Phí dịch vụ",width:15,style:{numFmt:money}},{header:"Chi hộ",width:15,style:{numFmt:money}},{header:"NET",width:15,style:{numFmt:money}},{header:"Lãi gộp",width:15,style:{numFmt:money}},{header:"Chưa thu",width:15,style:{numFmt:money}}];
  r.R.forEach(x=>b.addRow([x.j.code,dmy(jobDate(x.j)),x.j.title||"",x.j.fwd||"",x.j.company||"",x.j.status,x.dv,x.ch,x.net,x.lai,x.no||null]));hd(b);
  const buf=await wb.xlsx.writeBuffer(),u=URL.createObjectURL(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
  const l=document.createElement("a");l.href=u;l.download=`bao-cao-${r.month}.xlsx`;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast("Đã xuất báo cáo tháng "+r.month.slice(5)+"/"+r.month.slice(0,4)+".")}
/* ---------- Tổng hợp tháng (Việc riêng): mỗi tờ khai 1 dòng như sheet “TK 2026”, tự có dòng khi tạo job, sửa thu/chi ngay trên bảng ---------- */
S.sumMonth=null;S.sumFwd="";
const HQ_LIST=["03YY","C TÂM","DUNG","ĐĂNG","ĐNĐN","HẠNH","M.HẰNG","N.HẰNG","HCM","HIẾU","KHOA","LỆ","LOAN","NGỌC","NGUYỆT","SƯƠNG","TÂM","UYÊN","VÂN","XXX"];
const MONTHLY_FEE=500000; // chung tháng: 500k × số cont (LCL tính 1)
const kindOf=j=>j.kind||Object.keys(KIND2MODE).find(k=>KIND2MODE[k]===j.mode)||"";
const qtyOf=j=>{if(j.qty!==undefined&&j.qty!==null&&String(j.qty).trim()!=="")return isNaN(+j.qty)?j.qty:+j.qty;
  const m=String(j.cont||"").match(/(\d+)\s*[x×*]/gi);return m?m.reduce((a,s)=>a+parseInt(s),0):""};
const tkState=j=>j.status===FAIL||j.failReason==="Huỷ tờ khai"?"HỦY":(!isOpen(j.status)||stIdx(j.status)>stIdx("Kiểm hóa"))?"TQ":"Chưa TQ";
const monthlyOf=j=>{if(num(j.monthly)>0)return num(j.monthly);if(j.doer!=="CHUNG THÁNG")return 0;const q=qtyOf(j);return MONTHLY_FEE*(kindOf(j)==="LCL"?1:(num(q)||1))};
function sumRows(month){
  const js=sumPool().filter(j=>String(jobDate(j)).startsWith(month)).sort((a,b)=>jobDate(a).localeCompare(jobDate(b))||String(a.code||"").localeCompare(String(b.code||"")));
  const R=[];
  js.forEach(j=>{const raw=String(j.tkNo||"").trim();if(!raw)return; // chỉ job đã có số tờ khai
    const tks=raw.match(/\d{12}/g)||[raw];
    tks.forEach((tk,i)=>R.push({j,tk,first:i===0,date:jobDate(j),company:j.company||j.title||"",mst:j.mst||"",fwd:fwdKey(j.fwd),kind:kindOf(j),
      qty:i?"":qtyOf(j),thu:i?0:num(j.debitAmount),chi:i?0:num(j.cost),hq:j.hqOfficer||"",state:tkState(j),doer:j.doer||"",monthly:i?0:monthlyOf(j),note:i?"":(j.summary||""),lane:j.lane||"",huy:tkState(j)==="HỦY"}))});
  return R}
function sumTot(R){const t={n:R.length,thu:0,chi:0,monthly:0,tuan:0};R.forEach(r=>{t.thu+=r.thu;t.chi+=r.chi;t.monthly+=r.monthly;if(r.doer==="Tuấn")t.tuan++});t.lai=t.thu-t.chi;return t}
function sumByFwd(R){const by={};R.forEach(r=>{const k=r.fwd||"(chưa ghi)";const g=by[k]=by[k]||{k,n:0,thu:0,chi:0,monthly:0};g.n++;g.thu+=r.thu;g.chi+=r.chi;g.monthly+=r.monthly});return Object.values(by).sort((a,b)=>b.n-a.n)}
// sửa job ở phiếu / Quy trình / Kiểm tra trạng thái → bảng Tổng hợp đang mở vẽ lại ngay (gộp nhiều lần lưu, không vẽ khi đang gõ trong bảng)
let sumLiveT=0;function sumLive(){clearTimeout(sumLiveT);sumLiveT=setTimeout(()=>{const el=$("#content"),a=document.activeElement;if(S.view!=="sum"||!el||(a&&a.closest&&a.closest("#content .sm-t")))return;renderSum(el)},250)}
function renderSum(el){
  if(S.sumMode==="kh"){renderCust(el);return}
  const sw0=el.querySelector(".sm-w"),scr=sw0&&el.dataset.v==="sum"&&el.dataset.sk===S.sumMonth+"|"+S.sumFwd?[sw0.scrollTop,sw0.scrollLeft]:null;
  const ml=m=>m.slice(5)+"/"+m.slice(0,4),now=TODAY().slice(0,7);
  const months=[...new Set(sumPool().filter(j=>String(j.tkNo||"").trim()).map(j=>String(jobDate(j)).slice(0,7)))].filter(Boolean);if(!months.includes(now))months.push(now);months.sort().reverse();
  if(!S.sumMonth||!months.includes(S.sumMonth))S.sumMonth=now;
  const all0=sumRows(S.sumMonth),all=S.sumMst?all0.filter(r=>(custMst(r.j)||String(r.j.company||"").trim().toUpperCase())===S.sumMst):all0,G=sumByFwd(all),R=S.sumFwd?all.filter(r=>(r.fwd||"(chưa ghi)")===S.sumFwd):all,t=sumTot(R),v=x=>x?fmt(x,"VND"):"",i=months.indexOf(S.sumMonth);
  const hqL=[...new Set(HQ_LIST.concat(S.jobs.map(j=>String(j.hqOfficer||"").trim()).filter(Boolean)))];
  const keep=document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#content .sm-t")?[document.activeElement.dataset.sf,document.activeElement.dataset.sid]:null;
  el.dataset.v="sum";
  const ed=(r,f,val,ph,cls)=>r.first?`<input class="sm-in ${cls||""}" data-sid="${esc(r.j.id)}" data-sf="${f}" value="${esc(val)}" placeholder="${ph||""}"${/thu|chi|qty/.test(f)?' inputmode="numeric"':""}${f==="hqOfficer"?' list="smHq"':""} aria-label="${f}">`:`<span class="muted">${esc(val)}</span>`;
  el.innerHTML=`<div class="rp sm"><div class="rp-h sm-h">${sumModeHtml()}
      <div class="sm-mon"><button class="ghost" data-smm="-1" ${i>=months.length-1?"disabled":""} aria-label="Tháng trước">‹</button><select id="smMonth" aria-label="Chọn tháng">${months.map(m=>`<option value="${m}"${m===S.sumMonth?" selected":""}>Tháng ${ml(m)}</option>`).join("")}</select><button class="ghost" data-smm="1" ${i<=0?"disabled":""} aria-label="Tháng sau">›</button></div>
      <button class="primary" id="smXlsx">${ic("xlsx")}Xuất Excel tháng</button><button class="ghost" id="smScan" title="Chọn nhiều tệp tờ khai ECUS (ToKhaiHQ7N / 7X .xlsx, .xls) cùng lúc: tờ khai chưa có job thì tạo job Việc riêng, đã có thì điền ô còn trống">${svi("scan")}Quét tờ khai</button>${S.sumMst?`<span class="sm-mst">Khách: <b>${esc((all[0]&&all[0].company)||S.sumMst)}</b><button class="ghost" data-smst-x="1" aria-label="Bỏ lọc khách">✕</button></span>`:""}
      <span class="muted">${S.sumBook==="team"?"Sổ chung":S.sumBook==="mine"?"Việc riêng":"Sổ chung + Việc riêng"} · mỗi tờ khai 1 dòng · job có số tờ khai mới vào bảng · bấm ô để sửa</span></div>
    <div class="rp-k sm-k">
      <div><b>${t.n}</b><span>tờ khai${S.sumFwd?" · "+esc(S.sumFwd):""}</span><small>${R.filter(r=>r.state==="TQ").length} TQ · ${R.filter(r=>r.state==="Chưa TQ").length} chưa TQ</small></div>
      <div><b>${fmt(t.thu,"VND")}</b><span>tổng thu</span><small>chi ${fmt(t.chi,"VND")}</small></div>
      <div><b>${fmt(t.lai,"VND")}</b><span>lãi (thu − chi)</span><small>${R.filter(r=>r.first&&!r.thu&&!r.huy).length} dòng chưa nhập thu</small></div>
      <div><b>${fmt(t.tuan*FEE_TUAN,"VND")}</b><span>trả Tuấn</span><small>${t.tuan} tk × ${fmt(FEE_TUAN,"VND")}</small></div>
      <div><b>${fmt(t.monthly,"VND")}</b><span>chung tháng</span><small>500k × số cont, LCL tính 1</small></div></div>
    ${G.length?`<div class="sm-fw" role="group" aria-label="Lọc theo FWD"><button class="${S.sumFwd?"":"on"}" data-smf="">Tất cả <b>${all.length}</b></button>${G.map(g=>`<button class="${S.sumFwd===g.k?"on":""}" data-smf="${esc(g.k)}" title="Thu ${fmt(g.thu,"VND")} · chi ${fmt(g.chi,"VND")}">${esc(g.k)} <b>${g.n}</b><small>${fmt(g.thu,"VND")}</small></button>`).join("")}</div>`:""}
    <datalist id="smHq">${hqL.map(h=>`<option value="${esc(h)}">`).join("")}</datalist>
    <div class="qwrap sm-w" tabindex="0"><table class="rp-t sm-t"><thead><tr><th>Ngày</th><th>Công ty</th><th>MST</th><th>Số tờ khai</th><th>FWD</th><th>Loại</th><th class="num">SL</th><th class="num">Thu</th><th class="num">Chi</th><th>HQ</th><th>Tình trạng</th><th>Thực hiện</th><th class="num">Chung tháng</th><th>Ghi chú</th></tr></thead><tbody>
      ${R.map(r=>`<tr class="${r.huy?"huy":""}${r.first?"":" sub"}">
        <td class="nw">${esc(dmy(r.date))}</td><td class="co" title="${esc(r.company)}"><span class="co-n">${isMine(r.j)?"":'<span class="sm-c" title="Job Sổ chung">Chung</span>'}${esc(r.company)}</span></td><td class="mono nw">${esc(r.mst)}</td>
        <td class="mono nw"><button class="sm-tk ln-${r.lane==="Xanh"?"g":r.lane==="Vàng"?"y":r.lane==="Đỏ"?"r":"0"}" data-smopen="${esc(r.j.id)}" title="Mở job ${esc(r.j.code||"")}${r.lane?" · luồng "+esc(r.lane.toLowerCase()):""}">${esc(r.tk||"(chưa có số)")}</button></td>
        <td class="nw">${esc(r.fwd)}</td><td>${esc(r.kind)}</td>
        <td class="num">${ed(r,"qty",r.qty,"")}</td><td class="num">${ed(r,"debitAmount",v(r.thu),"0","mn")}</td><td class="num">${ed(r,"cost",v(r.chi),"0","mn")}</td>
        <td>${ed(r,"hqOfficer",r.hq,"","hq")}</td><td><span class="sm-st st-${r.state==="TQ"?"ok":r.huy?"x":"w"}">${esc(r.state)}</span></td>
        <td>${r.first?`<select class="sm-in" data-sid="${esc(r.j.id)}" data-sf="doer" aria-label="Thực hiện"><option value=""></option>${["R","Tuấn","CHUNG THÁNG"].map(d=>`<option${d===r.doer?" selected":""}>${d}</option>`).join("")}</select>`:esc(r.doer)}</td>
        <td class="num">${v(r.monthly)}</td><td>${ed(r,"summary",r.note,"","nt")}</td></tr>`).join("")||`<tr><td colspan="14" class="muted">Tháng ${ml(S.sumMonth)} chưa có tờ khai nào. Job riêng nhập số tờ khai là tự hiện ở đây.</td></tr>`}
      </tbody>${R.length?`<tfoot><tr><td colspan="6">TỔNG · ${t.n} tờ khai</td><td></td><td class="num">${fmt(t.thu,"VND")}</td><td class="num">${fmt(t.chi,"VND")}</td><td colspan="3">Lãi <b>${fmt(t.lai,"VND")}</b></td><td class="num">${v(t.monthly)}</td><td></td></tr></tfoot>`:""}</table></div></div>`;
  el.querySelector("#smMonth").onchange=e=>{S.sumMonth=e.target.value;S.sumFwd="";renderSum(el)};
  el.querySelectorAll("[data-smm]").forEach(b=>b.onclick=()=>{const k=months.indexOf(S.sumMonth)-(+b.dataset.smm);if(months[k]){S.sumMonth=months[k];S.sumFwd="";renderSum(el)}});
  el.querySelectorAll("[data-smf]").forEach(b=>b.onclick=()=>{S.sumFwd=b.dataset.smf;renderSum(el)});
  el.querySelector("#smXlsx").onclick=()=>sumXlsx(S.sumMonth);
  el.querySelector("#smScan").onclick=()=>tkScanPick.click();
  el.dataset.sk=S.sumMonth+"|"+S.sumFwd;
  if(scr){const sw=el.querySelector(".sm-w");if(sw){sw.scrollTop=scr[0];sw.scrollLeft=scr[1]}}
  if(keep){const x=el.querySelector(`[data-sf="${keep[0]}"][data-sid="${CSS.escape(keep[1]||"")}"]`);if(x)x.focus()}
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-smopen]");if(!b)return;openJobAny(b.dataset.smopen)});
document.addEventListener("change",e=>{const x=e.target.closest(".sm-t [data-sf]");if(!x)return;
  const j=S.all.find(y=>y.id===x.dataset.sid);if(!j)return;const f=x.dataset.sf,raw=String(x.value||"").trim();
  let val=raw;if(f==="debitAmount"||f==="cost")val=raw?String(xlNum(raw)):"";if(f==="qty")val=raw.replace(/[^\d.,]/g,"");
  if(String(j[f]||"")===val)return;j[f]=val;if(f==="debitAmount"&&val&&!j.debitCurrency)j.debitCurrency="VND";
  queueSave(j);const el=$("#content");if(S.view==="sum"&&el)renderSum(el)});
document.addEventListener("keydown",e=>{if(e.key!=="Enter")return;const x=e.target.closest&&e.target.closest(".sm-t input[data-sf]");if(!x)return;e.preventDefault();
  const L=[...document.querySelectorAll(`.sm-t input[data-sf="${x.dataset.sf}"]`)],k=L.indexOf(x);x.blur();const n=L[k+1];if(n)setTimeout(()=>{const y=document.querySelector(`.sm-t input[data-sf="${x.dataset.sf}"][data-sid="${CSS.escape(n.dataset.sid)}"]`);if(y){y.focus();y.select()}},0)});
async function sumXlsx(month){
  const R=sumRows(month);if(!R.length){toast("Tháng này chưa có tờ khai nào.");return}
  let X;try{X=await loadXL()}catch(e){return toast(e.message)}
  const ml=month.slice(5)+"/"+month.slice(0,4),last=new Date(+month.slice(0,4),+month.slice(5,7),0).getDate();
  const wb=new X.Workbook(),ws=wb.addWorksheet(("TK "+month.slice(5)+"-"+month.slice(0,4)),{views:[{state:"frozen",ySplit:1}]});
  ws.columns=XCOLS.map(([k,,h,w])=>({header:k==="fwd"?"FWD":h,key:k,width:k==="company"?54:k==="note"?42:w}));
  const hd=ws.getRow(1);hd.font={bold:true,color:{argb:"FFFFFFFF"}};hd.alignment={horizontal:"center",vertical:"middle"};hd.height=22;
  hd.eachCell(c=>{c.fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF1F6E43"}};c.border={bottom:{style:"thin"}}});
  R.forEach(r=>{const row=ws.addRow({date:new Date(r.date+"T00:00:00Z"),company:r.company,mst:r.mst,tkNo:/^\d{12}$/.test(r.tk)?+r.tk:r.tk,fwd:r.fwd,kind:r.kind,qty:r.qty===""?null:r.qty,
      thu:r.first?r.thu:null,chi:r.first?r.chi:null,hqOfficer:r.hq,state:r.state,doer:r.doer,monthly:r.monthly||null,note:[r.note,r.lane&&r.first?"luồng "+r.lane.toLowerCase():""].filter(Boolean).join(" · ")});
    row.getCell("date").numFmt="dd/mm/yyyy";["thu","chi","monthly"].forEach(k=>row.getCell(k).numFmt="#,##0");row.getCell("tkNo").numFmt="0";
    ["tkNo","state","doer","kind"].forEach(k=>row.getCell(k).alignment={horizontal:"center"});
    if(LANE_RGB[r.lane])row.getCell("tkNo").fill={type:"pattern",pattern:"solid",fgColor:{argb:LANE_RGB[r.lane]}};
    if(r.huy)row.font={color:{argb:"FF9A9A9A"},strike:true}});
  const n=ws.rowCount;ws.autoFilter={from:"A1",to:{row:n,column:XCOLS.length}};
  const t=ws.addRow({company:`TỔNG (${R.length} tờ khai) · LÃI = THU − CHI`,thu:{formula:`SUM(H2:H${n})`},chi:{formula:`SUM(I2:I${n})`},hqOfficer:{formula:`H${n+1}-I${n+1}`},monthly:{formula:`SUM(M2:M${n})`}});
  t.font={bold:true};["thu","chi","hqOfficer","monthly"].forEach(k=>t.getCell(k).numFmt="#,##0");
  // mỗi FWD 1 sheet theo mẫu “BC TMC 2026”
  const used=new Set([ws.name]);
  sumByFwd(R).forEach(g=>{let nm=("BC "+g.k).replace(/[\[\]:*?\/\\]/g," ").slice(0,28).trim();while(used.has(nm))nm=nm.slice(0,26)+"·"+used.size;used.add(nm);
    const b=wb.addWorksheet(nm),L=R.filter(r=>(r.fwd||"(chưa ghi)")===g.k);
    b.columns=[{width:3},{width:12},{width:50},{width:16},{width:11},{width:10},{width:14},{width:13},{width:13},{width:40}];
    b.getCell("B2").value=`BÁO CÁO CHI TIẾT & TỔNG HỢP TỜ KHAI ${g.k} - THÁNG ${ml}`;b.getCell("B2").font={bold:true,size:14,color:{argb:"FF1F4E79"}};
    b.getCell("B3").value=`Kỳ đối soát: 01/${ml} - ${pad(last)}/${ml} | Đối tác: ${g.k}`;b.getCell("B3").font={italic:true,color:{argb:"FF595959"}};
    b.getCell("B4").value="TỔNG SỐ TỜ KHAI";b.getCell("D4").value="TỔNG THU";["B4","D4"].forEach(c=>b.getCell(c).font={bold:true,color:{argb:"FF595959"}});
    const h=7,f=h+1,e=h+L.length,tr=e+1;
    b.getCell("B5").value={formula:`COUNTA(D${f}:D${e})`};b.getCell("D5").value={formula:`SUM(G${tr}:I${tr})`};["B5","D5"].forEach(c=>{b.getCell(c).font={bold:true,size:16};b.getCell(c).numFmt="#,##0"});
    const hr=b.getRow(h);["NGÀY","CÔNG TY","SỐ TỜ KHAI","LOẠI HÀNG","SỐ LƯỢNG","PHÍ DV","CHI THÊM","ĐẠI LÝ HQ","GHI CHÚ"].forEach((x,k)=>{const c=hr.getCell(k+2);c.value=x;c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF1F4E79"}};c.alignment={horizontal:"center"}});
    L.forEach((r,k)=>{const row=b.getRow(f+k);row.getCell(2).value=new Date(r.date+"T00:00:00Z");row.getCell(2).numFmt="dd/mm/yyyy";row.getCell(3).value=r.company;row.getCell(4).value=r.tk;
      row.getCell(5).value=r.kind;row.getCell(6).value=r.qty===""?null:r.qty;row.getCell(7).value=r.first?r.thu:null;row.getCell(7).numFmt="#,##0";row.getCell(8).numFmt="#,##0";row.getCell(9).numFmt="#,##0";row.getCell(10).value=r.note||null;
      if(LANE_RGB[r.lane])row.getCell(4).fill={type:"pattern",pattern:"solid",fgColor:{argb:LANE_RGB[r.lane]}}});
    const T=b.getRow(tr);T.getCell(2).value="TỔNG CỘNG";["F","G","H","I"].forEach((c,k)=>{const x=T.getCell(6+k);x.value={formula:`SUM(${c}${f}:${c}${e})`};x.numFmt="#,##0"});T.font={bold:true}});
  const buf=await wb.xlsx.writeBuffer(),u=URL.createObjectURL(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
  const a=document.createElement("a");a.href=u;a.download=`Tong-hop-${month}.xlsx`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast(`Đã xuất tổng hợp tháng ${ml}.`)}
