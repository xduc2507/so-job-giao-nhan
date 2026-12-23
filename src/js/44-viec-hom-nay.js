/* ===== Dải Hôm nay trên bảng Quy trình (12/2026, thay tab Hôm nay) =====
   Nút Gấp · Cần làm · Xe hôm nay · Chờ hải quan · Chờ khách · Xong hôm nay: bấm để làm mờ các thẻ khác trên bảng.
   Việc vặt mở tab Việc vặt; Lịch / Tờ khai mở lịch tuần–tháng và bảng tờ khai cũ (S.view="today", S.tdMode="lich"). */
S.kbTd="";const TDB_SH={xe:"Xe",hq:"Chờ HQ",kh:"Chờ khách",done:"Xong",vv:"Việc vặt",bad:"Gấp",now:"Cần làm",treo:"Hạn treo"};
function tdBoardSets(){const H=calHot(),T=TODAY(),ids=a=>new Set(a.map(j=>j.id));
  const W=tdWaitG(),hq=W.filter(g=>/hải quan/i.test(g.t)).flatMap(g=>g.rows.map(w=>w.j)),kh=W.filter(g=>/khách/i.test(g.t)).flatMap(g=>g.rows.map(w=>w.j));
  const xe=(calItems(T,T)[T]||[]).filter(x=>x.t==="xe"&&x.j).map(x=>x.j);
  const vv=bdVV().filter(v=>!v.done&&v.deadline&&v.deadline<=T).length;
  /* Gấp = việc đỏ hôm nay + lô đánh dấu Gấp; Cần làm = lô có việc phải làm hôm nay (bỏ lô chỉ trễ bước / vướng / tờ khai đứng yên) */
  const urg=S.jobs.filter(j=>isOpen(j.status)&&j.priority==="Gấp"&&bdMine(j)),bad=H.rows.filter(r=>r.lv==="bad"&&r.k!=="treo").map(r=>r.j).concat(urg),treo=H.rows.filter(r=>r.k==="treo").length;
  const todo=H.rows.filter(r=>!["st","blk","kt","treo"].includes(r.k)).map(r=>r.j).concat(urg,xe);
  return [["bad","Gấp",ids(bad),"zap","Lô đánh dấu Gấp, quá hạn hoặc hết lưu bãi hôm nay"],
    ["now","Cần làm",ids(todo),"sqchk","Lô có việc phải làm hôm nay: quá hạn, sắp hết lưu bãi, luồng đỏ/vàng, chờ chuyển bước, xe hôm nay"],
    ["xe","Xe hôm nay",ids(xe),"vc","Lô có xe lấy / giao hàng hôm nay"],
    ["hq","Chờ hải quan",ids(hq),"hq","Lô đang chờ hải quan"],
    ["kh","Chờ khách",ids(kh),"chat","Lô đang chờ khách: còn thiếu chứng từ, chờ duyệt báo giá hoặc đang vướng"],
    ["done","Xong hôm nay",ids(bdDone().filter(x=>x.k==="job").map(x=>x.j)),"okc","Lô đã tiến bước trong hôm nay"],
    ["vv","Việc vặt",vv,"vv","Việc vặt quá hạn hoặc đến hạn hôm nay (mở tab Việc vặt)"]].concat(treo?[["treo","Hạn treo",treo,"file","Nợ C/O, thuế bảo lãnh sắp hết hạn, kể cả lô đã xong (mở Lịch)"]]:[])}
function tdBoardStrip(inBar){if(!S.loaded)return "";const L=tdBoardSets(),nTk=calTkCols().reduce((a,c)=>a+c[3].length,0);
  if(S.kbTd&&!L.some(x=>x[0]===S.kbTd))S.kbTd="";
  return `<${inBar?"span":"div"} class="tdb${inBar?" tdb-in":""}" role="group" aria-label="Hôm nay"><span class="tdb-l">${svi("sun")}Hôm nay${team()&&!bdAll()?" <small>của tôi</small>":""}</span><span class="sjg-slot sjg-root" data-sjg="tdb" data-keep></span>${L.map(([k,t,s,ic,tt])=>{const n=typeof s==="number"?s:s.size;
    return `<button type="button" class="ghost tdb-c k-${k}${S.kbTd===k?" on":""}${n?"":" zero"}" data-kbtd="${k}" aria-pressed="${S.kbTd===k}" title="${t}: ${n} · ${tt}">${svi(ic)}<span class="tdb-t1">${t}</span><span class="tdb-t0">${TDB_SH[k]||t}</span><b>${n}</b></button>`}).join("")}${S.kbTd?`<button type="button" class="ghost tdb-x" data-kbtd="" aria-label="Bỏ lọc" title="Bỏ lọc">${gl("x")}</button>`:""}
    <span class="tdb-sp"></span>${xlStripBtn()}<button type="button" class="ghost tdb-t" data-tdgo="cal">${svi("cal")}Lịch</button><button type="button" class="ghost tdb-t" data-tdgo="tk">${svi("tk")}Tờ khai${nTk?` <b>${nTk}</b>`:""}</button></${inBar?"span":"div"}>`}
function tdBoardApply(el){el.classList.toggle("tdb-on",!!S.kbTd);if(!S.kbTd)return;
  const f=tdBoardSets().find(x=>x[0]===S.kbTd),s=f&&typeof f[2]!=="number"?f[2]:new Set();
  el.querySelectorAll(".kb .kc[data-drag]").forEach(c=>c.classList.toggle("td-hi",s.has(c.dataset.drag)));
  /* đánh dấu bước có lô khớp; vừa bấm lọc thì nhảy tới bước đầu tiên có lô (điện thoại xem từng bước một) */
  const cols=[...el.querySelectorAll(".kb>.col")],pg=[...el.querySelectorAll(".kb-pg [data-kbpg]")];
  pg.forEach((b,i)=>b.classList.toggle("td-has",!!(cols[i]&&cols[i].querySelector(".kc.td-hi"))));
  if(S.kbTdJump){S.kbTdJump=false;const i=cols.findIndex(c=>c.querySelector(".kc.td-hi"));if(i>=0)requestAnimationFrame(()=>{if(pg[i]&&pg[i].offsetWidth)pg[i].click();else{const c=cols[i].querySelector(".kc.td-hi");c&&c.scrollIntoView({block:"nearest",inline:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}})}}
document.addEventListener("click",e=>{if(S.view!=="board")return;
  const g=e.target.closest("[data-tdgo]");if(g&&g.dataset.tdgo!=="xl"){e.stopImmediatePropagation();S.view="today";S.tdMode="lich";S.calV=g.dataset.tdgo==="tk"?"tk":S.calV==="tk"?"tuan":S.calV;renderMain();return}
  const b=e.target.closest("[data-kbtd]");if(!b)return;e.stopImmediatePropagation();
  const k=b.dataset.kbtd;if(k==="treo"){S.view="today";S.tdMode="lich";if(S.calV==="tk")S.calV="tuan";renderMain();return}if(k==="vv"){const t=document.querySelector('.tabs button[data-view="vv"]');if(t)t.click();return}
  S.kbTd=S.kbTd===k?"":k;S.kbTdJump=!!S.kbTd;renderMain()},true);
