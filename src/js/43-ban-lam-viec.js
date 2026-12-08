/* ===== Bàn làm việc (12/2026): thay Bản tin của tab Hôm nay =====
   Vòng tiến độ "đã xong / cần làm hôm nay" + dải lịch theo giờ + (Sổ chung) dải Cả nhóm
   + 3 cột thẻ: Làm ngay · Đang chờ · Xong hôm nay. Dữ liệu dùng lại calHot / tdWaitG / calItems của tab Hôm nay;
   việc vặt quá hạn / hôm nay vào Làm ngay, việc vặt đang chờ vào Đang chờ, việc vặt xong hôm nay vào Xong.
   Chỉ đọc sổ đang mở (S.jobs, S.vv) nên Việc riêng không lẫn vào Sổ chung. */
S.bdSeen=null;S.bdPct=0;S.bdWaitAll=false;S.bdDoneAll=false;S.bdNowAll=false;
const bdAll=()=>S.todayAll??boss();
const bdMine=j=>bdAll()||!team()||whoOf(j)===me();
const bdT0=()=>Date.parse(TODAY()+"T00:00:00");
const bdHm=ms=>{const d=new Date(ms);return pad(d.getHours())+":"+pad(d.getMinutes())};

/* việc vặt của sổ đang mở, theo Của tôi / Cả nhóm */
const bdVV=()=>(typeof S.vv!=="undefined"&&Array.isArray(S.vv)?S.vv:[]).filter(v=>bdAll()||!team()||!v.assignee||v.assignee===me());

/* Xong hôm nay: lô tiến bước trong ngày (lấy lần cuối), việc vặt bấm Xong trong ngày */
function bdDone(){const a=bdT0(),out=[];
  S.jobs.filter(bdMine).forEach(j=>{const H=(j.history||[]).filter(h=>h.at>=a&&["move","auto"].includes(h.kind)&&h.from!==h.to&&stIdx(h.to)>stIdx(h.from));
    if(H.length&&stIdx(j.status)>=stIdx(H[H.length-1].to)){const h=H[H.length-1];out.push({k:"job",id:j.id,j,at:h.at,what:h.to==="Hoàn thành"?"Hoàn thành lô":"Chuyển sang "+(SHORT[h.to]||h.to),by:h.by||"",n:H.length})}});
  bdVV().filter(v=>v.done&&(v.doneAt||0)>=a).forEach(v=>out.push({k:"vv",id:v.id,v,at:v.doneAt,what:"Xong việc vặt",by:v.doneBy||""}));
  return out.sort((x,y)=>y.at-x.at)}

/* Làm ngay: dòng của calHot + việc vặt quá hạn / đến hạn hôm nay */
function bdNow(H){const vv=bdVV().filter(v=>!v.done&&v.deadline&&v.deadline<=TODAY())
    .sort((a,b)=>String(a.deadline).localeCompare(String(b.deadline))||String(a.dueTime||"").localeCompare(String(b.dueTime||"")));
  return H.rows.map(r=>({k:"job",r})).concat(vv.map(v=>({k:"vv",v})))}

/* Đang chờ: nhóm của tdWaitG + việc vặt đang chờ ai đó */
function bdWait(){const G=tdWaitG(),V=bdVV().filter(v=>!v.done&&v.vvWait).sort((a,b)=>(a.vvWaitAt||a.updatedAt||0)-(b.vvWaitAt||b.updatedAt||0));
  if(V.length)G.push({ic:"vv",t:"Việc vặt đang chờ",vv:1,rows:V.map(v=>{const s=v.vvWaitAt||0;return {v,d:"Chờ "+(v.vvWait==="FWD"?"FWD":String(v.vvWait).toLowerCase())+(v.vvNudge?" · đã nhắc "+v.vvNudge:""),s:s?tdAgo(s):"",late:s&&Date.now()-s>2*864e5}})});
  return G}

/* vòng tiến độ */
function bdRing(done,total,from){const R=44,C=2*Math.PI*R,p=total?done/total:0,off=v=>(C*(1-v)).toFixed(1);
  return `<div class="bd-ring${total&&done>=total?" full":""}" role="img" aria-label="Đã xong ${done} trên ${total} việc hôm nay">
    <svg viewBox="0 0 104 104" aria-hidden="true"><circle class="tr" cx="52" cy="52" r="${R}"/><circle class="pg" cx="52" cy="52" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off(from)}" data-to="${off(p)}"/></svg>
    <span class="bd-rn"><b>${done}</b><small>/${total}</small></span></div>`}

/* dải lịch theo giờ */
function bdStrip(T){const L=(calItems(T,T)[T]||[]),now=new Date().toTimeString().slice(0,5);
  const timed=L.filter(x=>x.tm&&x.tm!=="99").sort((a,b)=>a.tm.localeCompare(b.tm));
  const lab=x=>x.t==="xe"?(x.done?"Xe đã giao":x.j.status==="Đang vận chuyển"?"Xe đang chạy":"Xe lấy hàng"):x.t==="hen"?(String(x.a).split(" · ").slice(1).join(" · ")||"Hẹn giờ"):x.t==="job"?"Hạn xử lý lô":x.t==="note"?x.b:x.a;
  const it=x=>{const past=x.done||x.tm<now,at=x.t==="note"?`data-calnote="${esc(x.id)}" data-day="${x.day}"`:`data-tdopen="${esc(x.j.id)}"`;
    return `<button type="button" class="ghost bd-ti ${x.t}${past?" past":""}" ${at}><span class="h">${esc(x.tm)}</span><span class="tx"><b>${esc(String(lab(x)).slice(0,40))}</b><small>${x.t==="note"?esc(String(x.a||"").slice(0,30)):`<span class="mono">${esc(x.j.code)}</span> ${esc(custShort(x.j))}`}</small></span></button>`};
  let out="",nowDone=false;
  timed.forEach(x=>{if(!nowDone&&x.tm>now){out+=`<span class="bd-now"><i></i>${now}</span>`;nowDone=true}out+=it(x)});
  if(!nowDone)out+=`<span class="bd-now"><i></i>${now}</span>`;
  const rest=L.filter(x=>!(x.tm&&x.tm!=="99")).length;
  return `<div class="bd-strip" role="group" aria-label="Lịch hôm nay theo giờ"><span class="bd-sl">${svi("cal")}Hôm nay</span><div class="bd-tl">${timed.length?out:`<span class="bd-tl-e">Chưa có giờ xe hay hẹn nào.</span>${out}`}</div>
    ${rest?`<button type="button" class="ghost bd-more" data-tdmode="lich" data-v="cal">+${rest} hạn<span class="bd-lg"> trong ngày</span></button>`:""}${calAdd(T,"Ghi chú")}</div>`}

/* dải Cả nhóm (chỉ Sổ chung có nhóm) */
function bdTeam(){if(!team()||SPACE==="mine")return "";const a=bdT0(),P=peopleAll();if(P.length<2)return "";
  const cards=P.map(([m,n])=>{const held=S.jobs.filter(j=>isOpen(j.status)&&whoOf(j)===m),nm=whoName(m)||n;
    const late=held.filter(j=>{const x=dueNext(j);return (x&&x.days<=0)||odState(j)==="none"}).length;
    const done=S.jobs.reduce((c,j)=>c+((j.history||[]).some(h=>h.at>=a&&["move","auto"].includes(h.kind)&&h.from!==h.to&&stIdx(h.to)>stIdx(h.from)&&nmClean(h.by||"")===nmClean(nm))?1:0),0);
    return `<div class="bd-mate${m===me()?" me":""}"><span class="av" style="background:${avColor(m)}">${esc((tdFirst(nm)[0]||"?").toUpperCase())}</span><span class="tx"><b>${esc(tdFirst(nm)||nm)}${m===me()?" (bạn)":""}</b><small>${held.length} lô${late?` · <em>${late} gấp</em>`:""}${done?` · xong ${done}`:""}</small></span></div>`}).join("");
  return `<div class="bd-team" role="group" aria-label="Cả nhóm hôm nay">${cards}</div>`}

/* thẻ */
function bdCardNow(x,i){
  if(x.k==="vv"){const v=x.v,od=v.deadline<TODAY();
    return `<li class="bd-c ${od?"bad":"warn"} vv" style="--i:${i}"><button type="button" class="ghost bd-ct" data-bdvv="${esc(v.id)}"><span class="bd-tag">${svi("vv")}Việc vặt</span><b>${esc(String(v.title).slice(0,110))}</b><small>${esc(custShort(v)||v.company||v.fwd||"")}${v.vvTk?" · TK "+esc(v.vvTk):""} · ${od?"quá hạn "+dmShow(v.deadline):"hạn hôm nay"+(v.dueTime?" "+esc(v.dueTime):"")}</small></button>
      <div class="bd-cf">${team()&&v.assigneeName?`<span class="av" style="background:${avColor(v.assignee||v.assigneeName)}" title="${esc(v.assigneeName)}">${esc((tdFirst(v.assigneeName)[0]||"?").toUpperCase())}</span>`:""}<span class="sp"></span>${canEdit()?`<button type="button" class="bd-ok" data-bdvvdone="${esc(v.id)}">${svi("vvok")}Xong</button>`:""}</div></li>`}
  const r=x.r,j=r.j;
  const b=r.nx?`<button type="button" class="${r.lv==="bad"?"primary":"ghost tb-b"}" data-tdnx="${esc(j.id)}" data-to="${esc(r.nx)}">→ ${esc(SHORT[r.nx]||r.nx)}</button>`:r.act?`<button type="button" class="${r.lv==="bad"?"primary":"ghost tb-b"}" data-tdact="${r.act.k}" data-id="${esc(j.id)}">${esc(r.act.lb)}</button>`:`<button type="button" class="ghost tb-b" data-tdopen="${esc(j.id)}">Mở lô</button>`;
  return `<li class="bd-c ${r.lv}" style="--i:${i}"><button type="button" class="ghost bd-ct" data-tdopen="${esc(j.id)}"><span class="bd-tag"><span class="mono">${esc(j.code)}</span>${esc(SHORT[j.status]||j.status)}</span><b>${esc(tdTask(r))}</b><small>${esc(custShort(j))} · ${esc(String(r.why).slice(0,90))}</small></button>
    <div class="bd-cf">${tdAv(j)}<span class="sp"></span>${b}</div></li>`}
function bdCardWait(g,w,i){const late=w.late?" late":"";
  if(g.vv){const v=w.v;return `<li class="bd-c wait${late}" style="--i:${i}"><button type="button" class="ghost bd-ct" data-bdvv="${esc(v.id)}"><span class="bd-tag">${svi("vv")}Việc vặt</span><b>${esc(String(v.title).slice(0,100))}</b><small>${esc(w.d)}</small></button><div class="bd-cf"><span class="bd-since">${svi("hour")}${esc(w.s||"vừa chờ")}</span><span class="sp"></span>${canEdit()?`<button type="button" class="ghost tb-b" data-bdnudge="${esc(v.id)}">Nhắc lại</button>`:""}</div></li>`}
  const j=w.j;return `<li class="bd-c wait${late}" style="--i:${i}"><button type="button" class="ghost bd-ct" data-${g.pay?"calpay":"tdopen"}="${esc(j.id)}"><span class="bd-tag"><span class="mono">${esc(j.code)}</span>${esc(g.t)}</span><b>${esc(custShort(j))}</b><small>${esc(String(w.d).slice(0,80))}</small></button><div class="bd-cf">${tdAv(j)}${w.s?`<span class="bd-since">${svi("hour")}${esc(w.s)}</span>`:""}</div></li>`}
function bdCardDone(x,i,fresh){
  const who=x.by?` · ${esc(tdFirst(nmClean(x.by)))}`:"";
  if(x.k==="vv"){const v=x.v;return `<li class="bd-c done${fresh?" fresh":""}" style="--i:${i}"><button type="button" class="ghost bd-ct" data-bdvv="${esc(v.id)}"><span class="bd-tag">${svi("vvok")}${bdHm(x.at)}${who}</span><b>${esc(String(v.title).slice(0,100))}</b><small>${esc(x.what)}${v.company||v.fwd?" · "+esc(custShort(v)||v.company||v.fwd):""}</small></button></li>`}
  const j=x.j;return `<li class="bd-c done${fresh?" fresh":""}" style="--i:${i}"><button type="button" class="ghost bd-ct" data-tdopen="${esc(j.id)}"><span class="bd-tag">${svi("vvok")}${bdHm(x.at)}${who}</span><b>${esc(x.what)}</b><small><span class="mono">${esc(j.code)}</span> ${esc(custShort(j))}${x.n>1?` · ${x.n} bước hôm nay`:""}</small></button></li>`}

function renderDesk(el,H){const T=TODAY(),h=new Date().getHours(),nm=tdFirst(window.SOJOB_USER||"");
  const N=bdNow(H),W=bdWait(),D=bdDone(),nW=W.reduce((a,g)=>a+g.rows.length,0),total=N.length+D.length;
  const nTk=calTkCols().reduce((a,c)=>a+c[3].length,0),nb=N.filter(x=>x.k==="job"?x.r.lv==="bad":x.v.deadline<TODAY()).length;
  /* thẻ mới vào cột Xong (so với lần vẽ trước) thì nảy nhẹ */
  const prev=S.bdSeen,seen=new Set(D.map(x=>x.k+x.id));S.bdSeen=seen;const fresh=x=>prev&&!prev.has(x.k+x.id);
  const pct=total?D.length/total:0,from=S.bdPct;S.bdPct=pct;
  const head=!total?"Hôm nay chưa có việc nào cần làm.":!N.length?"Xong hết việc hôm nay rồi!":`Còn <b>${N.length}</b> việc cần làm${nb?`, <em>${nb} gấp</em>`:""}${D.length?` · đã xong <b>${D.length}</b>`:""}.`;
  const who=team()&&SPACE!=="mine"?`<div class="chips2 cal-who" role="group" aria-label="Việc của ai"><button type="button" data-tdall="0" class="ghost ${bdAll()?"":"on"}">Của tôi</button><button type="button" data-tdall="1" class="ghost ${bdAll()?"on":""}">Cả nhóm</button></div>`:"";
  const hl=boss()&&healthBad(hlLast)?`<div class="hl-bar">${svi("warn")}<span><b>Máy chủ có việc tự động bị lỗi:</b> ${esc(healthRows(hlLast).filter(r=>r.c==="bad").map(r=>r.t.replace(/\s*\(.*$/,"")).join(", "))}</span><button type="button" class="ghost sm" data-hlopen>Xem</button></div>`:"";
  const tg=H.tags.length?`<div class="bd-tags"><div class="bd-tgh">${svi("bell")}Nhắc đến bạn <span class="mono">${H.tags.length}</span></div>${H.tags.slice(0,3).map(m=>`<button type="button" class="ghost bd-tg" ${m.job?`data-tdopen="${esc(m.job.id)}"`:'data-tdteam="1"'}><b>${esc(nmClean(m.byName||m.by))}:</b> ${emoIc(esc(String(m.text||"").slice(0,90)))}</button>`).join("")}</div>`:"";
  const sm=innerWidth<=640,MAXW=6,MAXD=sm?4:8,MAXN=sm?5:6;let wi=0;const NL=S.bdNowAll?N:N.slice(0,MAXN);
  const waitHtml=W.length?W.map(g=>{const L=S.bdWaitAll?g.rows:g.rows.slice(0,Math.max(2,MAXW-wi));const s=L.map(w=>bdCardWait(g,w,wi++)).join("");
      return `<li class="bd-gh">${svi(g.ic)}${esc(g.t)}<span class="mono">${g.rows.length}</span>${g.sum?`<small>${g.sum}</small>`:""}</li>${s}${g.rows.length>L.length?`<li><button type="button" class="ghost bd-mo" data-${g.pay?"calpay":"bdwaitall"}>${g.pay?`Xem cả ${g.rows.length} lô ở Báo cáo`:`+${g.rows.length-L.length} nữa`} ›</button></li>`:""}`}).join("")
    :`<li class="bd-e">${svi("party")}Không phải chờ ai.</li>`;
  const DL=S.bdDoneAll?D:D.slice(0,MAXD);
  const col=(id,cls,ic,t,n,body,foot)=>`<section class="bd-col ${cls}" id="${id}" aria-label="${esc(t)}"><header><span class="bd-dot">${svi(ic)}</span><h2>${t}</h2><span class="bd-n">${n}</span></header><ol class="bd-list">${body}</ol>${foot||""}</section>`;
  el.dataset.v="today";
  el.innerHTML=`<div class="cal tb bd">${hl}
    <section class="bd-hero">${bdRing(D.length,total,from)}
      <div class="bd-hx"><span class="kick">${svi("sun")}${WDF[wdI(T)]}, ${dm(T)} · ${h<11?"Chào buổi sáng":h<13?"Chào buổi trưa":h<18?"Chào buổi chiều":"Chào buổi tối"}${nm?", "+esc(nm):""}</span>
        <h1>${head}</h1>${tdYest()}</div>
      <div class="bd-tools"><button type="button" class="ghost tb-tool" data-tdmode="lich" data-v="cal">${svi("cal")}Lịch</button><button type="button" class="ghost tb-tool" data-tdmode="lich" data-v="tk">${svi("tk")}Tờ khai${nTk?` <span class="mono">${nTk}</span>`:""}</button>${who}</div></section>
    ${bdStrip(T)}${bdAll()?bdTeam():""}
    <div class="bd-cols">
      ${col("td-must","now","zap","Làm ngay",N.length,N.length?NL.map(bdCardNow).join("")+(N.length>MAXN?`<li><button type="button" class="ghost bd-mo" data-bdnowall>${S.bdNowAll?"Thu gọn":`+${N.length-MAXN} việc nữa`} ›</button></li>`:""):`<li class="bd-e ok">${svi("party")}Không có việc gấp. Ngày nhẹ nhàng!</li>`,tg)}
      ${col("td-wait","wait","hour","Đang chờ",nW,waitHtml)}
      ${col("td-done","done","okc","Xong hôm nay",D.length,D.length?DL.map((x,i)=>bdCardDone(x,i,fresh(x))).join("")+(D.length>MAXD?`<li><button type="button" class="ghost bd-mo" data-bddoneall>${S.bdDoneAll?"Thu gọn":`+${D.length-MAXD} việc nữa`} ›</button></li>`:""):`<li class="bd-e">Xong việc nào là thẻ bay sang đây.</li>`)}
    </div></div>`;
  /* vòng chạy từ giá trị cũ tới mới */
  const pg=el.querySelector(".bd-ring .pg");if(pg)requestAnimationFrame(()=>requestAnimationFrame(()=>{pg.style.strokeDashoffset=pg.dataset.to}))}

document.addEventListener("click",e=>{if(S.view!=="today")return;
  const vd=e.target.closest("[data-bdvvdone]");if(vd){e.stopImmediatePropagation();const v=vvGet(vd.dataset.bdvvdone);if(!v)return;if(!canEdit()){viewWarn();return}
    const c=vd.closest(".bd-c");vvDone(v,true);vvBadge();const go=()=>{renderMain();todayBadge&&todayBadge()};
    if(c&&!matchMedia("(prefers-reduced-motion: reduce)").matches){c.classList.add("bye");setTimeout(go,380)}else go();
    toast("Xong việc vặt “"+String(v.title).slice(0,40)+"”",{kind:"ok",act:"Hoàn tác",fn:()=>{vvDone(v,false);vvBadge();renderMain()}});return}
  const vn=e.target.closest("[data-bdnudge]");if(vn){e.stopImmediatePropagation();const v=vvGet(vn.dataset.bdnudge);if(v){vvNudge(v);renderMain()}return}
  const vo=e.target.closest("[data-bdvv]");if(vo){e.stopImmediatePropagation();vvOpenAny(vo.dataset.bdvv);return}
  if(e.target.closest("[data-bdwaitall]")){S.bdWaitAll=!S.bdWaitAll;renderMain();return}
  if(e.target.closest("[data-bdnowall]")){S.bdNowAll=!S.bdNowAll;renderMain();return}
  if(e.target.closest("[data-bddoneall]")){S.bdDoneAll=!S.bdDoneAll;renderMain();return}},true);
