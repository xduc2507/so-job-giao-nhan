/* ---------- Chat chung kiểu mới (23/12/2026, chủ sổ: "thiết kế tab Chat chung lại cho hiện đại") ----------
   Lô hàng là trục của kênh chat: tin gắn lô có dòng nhỏ ghi mã · khách · bước hiện tại, chấm cùng màu cột bước đó trên bảng Quy trình;
   màn rộng có thêm cột "Lô đang bàn". Dữ liệu tin (teamchat) giữ nguyên, chỉ đổi cách bày.
   Một tin = hàng .m[data-mid] (bấm, bàn phím, vạch Tin mới, tin gốc đều bám vào đây); bong bóng là .bb bên trong. */
Object.assign(SVI,{chev:`<path d="m9 18 6-6-6-6"/>`,x:`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,up:`<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>`,down:`<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>`,reply:`<path d="M9 17 4 12l5-5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>`});
const tmHm=at=>new Date(at||0).toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"});
const tmDay=at=>{const d=new Date(at||0),t=new Date(),y=new Date();y.setDate(y.getDate()-1);
  const dm=d.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"}).replace("-","/");
  return d.toDateString()===t.toDateString()?"Hôm nay, "+dm:d.toDateString()===y.toDateString()?"Hôm qua, "+dm:d.toLocaleDateString("vi-VN",{weekday:"long"})+", "+dm};
/* lô của tin: tên ngắn + bước đang đứng. Lô đã chuyển sang Việc riêng hoặc không còn trong sổ thì chỉ dùng chữ đã lưu trong tin */
function tmLot(x){const j=S.all.find(k=>k.id===x.id),ok=j&&!isMine(j);
  return {id:x.id,code:x.code||(ok?j.code:"")||"",name:ctyNgan((ok&&j.company)||x.label||""),st:ok?SHORT[j.status]||j.status:"",ci:ok?stIdx(j.status):-1,late:!ok?0:lateState(j)?lateDays(j):isOverdue(j)?odDays(j):0}}
const tmDot=l=>l.ci<0?"":`<i class="kd kd${l.ci}" aria-hidden="true"></i>`;
function tmChip(m){const l=tmLot(m.job);
  return `<button type="button" class="tl" data-tmjob="${esc(l.id)}" title="${esc((m.from==="job"?"Nhắn từ phiếu lô. ":"")+"Bấm để mở lô "+l.code)}">${tmDot(l)}<span class="tl-n"><b>${esc(l.code)}</b>${l.name?" · "+esc(l.name):""}</span>${l.st?`<span class="tl-s">${esc(l.st)}</span>`:""}${svi("chev")}</button>`}
/* nút của tin: trên máy có chuột là dải nổi cạnh bong bóng, chỉ icon; trên màn cảm ứng nằm dưới tin, có chữ */
function tmActs(m,job){if(!m.id||String(m.id).startsWith("tmp"))return "";
  const mine=m.by===me()&&Date.now()-(m.at||0)<MSG_EDIT_MS,lk=(m.likes||[]).includes(me());
  const b=(a,ic,t,c)=>`<button type="button" class="${c||""}" data-mact="${a}" title="${t}" aria-label="${t}">${svi(ic)}<span>${t}</span></button>`;
  return `<span class="macts" role="group" aria-label="Nút của tin">${b("like","like",lk?"Bỏ thích":"Thích",lk?"liked":"")}${b("reply","reply","Trả lời")}${job?msgActsJob(m,b):""}${mine?b("edit","penl","Sửa"):""}${boss()||mine?b("del","trash","Xoá","danger"):""}</span>`}
/* job: tin trong Trao đổi của một lô (không cần dòng ghi lô, thêm nút Nhắc tôi và Ghim) */
function tmMsg(T,i,brk,job){
  const m=T[i],mine=m.by===me(),first=brk||msgRun(T,i),n=T[i+1],last=!n||msgRun(T,i+1),tag=mnMine(m),bot=msgBot(m);
  const p=T[i-1],chip=!job&&m.job&&(first||!p||!p.job||p.job.id!==m.job.id)?tmChip(m):"";
  const h=avHue(String(m.by||"").toLowerCase()),nm=msgWho(m),txt=mnText(m),imgs=msgImgs(m);
  const head=first&&!mine?`<div class="mn"><b>${esc(nm)}</b>${tag?`<span class="tagme-l">nhắc bạn</span>`:""}</div>`:tag?`<div class="mn"><span class="tagme-l">nhắc bạn</span></div>`:"";
  const bb=txt||m.reply?`<div class="bb">${msgReply(m)}${txt}</div>`:"";
  return `<div class="m${mine?" me":""}${tag?" tagme":""}${first?"":" cont"}${last?" end":""}${bot?" bot":""}" data-mid="${esc(m.id||"")}" style="--h:${h}">${first&&!mine?`<i class="av" aria-hidden="true">${bot?svi("bot"):esc(avIni(nm))}</i>`:""}<div class="mb">${head}${chip}<div class="mr"><div class="mc">${imgs}${bb}${likeBadge(m)}</div><small class="mt" title="${esc(new Date(m.at||0).toLocaleString("vi-VN"))}">${m.editedAt?"<span>đã sửa</span>":""}${tmHm(m.at)}</small>${tmActs(m,job)}</div></div></div>`}
/* cột "Lô đang bàn" (màn rộng): 6 lô có tin gần nhất trong số tin đang tải */
function tmSide(){const box=$("#tmLots");if(!box)return;const seen=new Set(),L=[];
  for(let i=S.team.length-1;i>=0&&L.length<6;i--){const m=S.team[i];if(m.job&&!seen.has(m.job.id)){seen.add(m.job.id);L.push(m)}}
  box.closest(".teamchat").classList.toggle("nolot",!L.length);
  box.innerHTML=L.map(m=>{const l=tmLot(m.job),t=String(m.text||"").replace(/\s+/g," ").trim()||(m.imgs&&m.imgs.length?"Đã gửi ảnh":"");
    return `<button type="button" class="tlc" data-tmjob="${esc(l.id)}" title="Mở lô ${esc(l.code)}"><span class="r1"><b>${esc(l.name||l.code)}</b><time>${new Date(m.at||0).toDateString()===new Date().toDateString()?tmHm(m.at):new Date(m.at||0).toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"}).replace("-","/")}</time></span><span class="r2">${l.name?`<span class="mono">${esc(l.code)}</span>`:""}${l.st?`<span class="s">${tmDot(l)}${esc(l.st)}</span>`:""}${l.late?`<span class="late">Trễ ${l.late} ngày</span>`:""}</span><span class="r3">${esc(m.by===me()?"Bạn":msgWho(m))}: ${esc(t)}</span></button>`}).join("")}
/* ô nhập tự cao theo chữ (1 tới 6 dòng), danh sách chừa đúng chỗ cho ô nhập nổi bên trên */
function tmGrow(){const t=$("#tmTxt");if(!t)return;t.style.height="auto";t.style.height=Math.min(t.scrollHeight,150)+"px";t.style.overflowY=t.scrollHeight>150?"auto":"hidden"}
let tmBotAt=0,tmStick=true; /* tmStick: đang đứng ở cuối thì ảnh tải xong vẫn giữ ở cuối */
const tmGap=L=>L.scrollHeight-L.scrollTop-L.clientHeight;
function tmDownPaint(){const L=$("#tmList"),b=$("#tmDown");if(!L||!b)return;const far=tmGap(L)>160,T=S.team;
  if(!far||!tmBotAt)tmBotAt=T.length?T[T.length-1].at||0:0;
  const n=far?T.filter(m=>(m.at||0)>tmBotAt&&m.by!==me()).length:0;
  tmStick=tmGap(L)<100;b.hidden=!far;b.querySelector("em").hidden=!n;b.querySelector("em").textContent=n>99?"99+":n;b.setAttribute("aria-label",n?`Xuống cuối, ${n} tin mới`:"Xuống tin mới nhất")}
function tmWire(){const L=$("#tmList"),I=document.querySelector(".tm-in"),M=document.querySelector(".tm-main");if(!L||!I||!M)return;
  L.addEventListener("scroll",()=>tmDownPaint(),{passive:true});
  L.addEventListener("load",e=>{if(e.target.tagName==="IMG"&&tmStick)L.scrollTop=L.scrollHeight},true);
  L.addEventListener("click",e=>{const m=e.target.closest(".m[data-mid]");if(!m||MSG_KB)return; /* chạm vào tin gần đáy: cuộn thêm cho đủ thấy hàng nút */
    requestAnimationFrame(()=>{const a=m.classList.contains("act")&&m.querySelector(".macts");if(!a)return;const d=a.getBoundingClientRect().bottom-I.getBoundingClientRect().top+10;if(d>0)L.scrollBy({top:d,behavior:"smooth"})})});
  const fit=()=>{const h=I.offsetHeight;if(h)document.documentElement.dataset.tmh=h; /* glass/src/app/Toasts.tsx đọc để thông báo nằm trên ô nhập */
    const o=parseFloat(M.style.getPropertyValue("--tmh"))||0;if(h===o)return;const bot=tmGap(L)<100;M.style.setProperty("--tmh",h+"px");if(bot)L.scrollTop=L.scrollHeight};
  fit();if(window.ResizeObserver)new ResizeObserver(fit).observe(I);tmGrow()}
document.addEventListener("input",e=>{if(e.target.id==="tmTxt")tmGrow()});
document.addEventListener("click",e=>{if(!e.target.closest("#tmDown"))return;const L=$("#tmList");if(L)L.scrollTo({top:L.scrollHeight,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})});
