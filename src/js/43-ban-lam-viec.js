/* ===== Hôm nay (12/2026): dữ liệu dùng chung cho dải Hôm nay trên Quy trình =====
   Chỉ đọc sổ đang mở (S.jobs, S.vv) nên Việc riêng không lẫn vào Sổ chung. */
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

