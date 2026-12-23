/* ===== Tab Hôm nay (12/2026): Lịch tuần (mặc định) / tháng có ghi chú + xem Tờ khai 3 chặng + khối "Cần xử lý ngay" =====
   Ghi chú lịch: Sổ chung lưu ở meta/calnotes (cả phòng đọc, người có quyền Sửa ghi), Việc riêng lưu ở mypartners/_calnotes (chỉ chủ sổ).
   Hai nơi tách hẳn nhau, lịch không bao giờ trộn hai nguồn. */
Object.assign(SVI,{
  flag:`<path d="M5 21V4h11l-2 4 2 4H5"/>`,
  note:`<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8.5 12h7M8.5 16h5"/>`,
  plus:`<path d="M12 5v14M5 12h14"/>`,
  left:`<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>`,
  rgt:`<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>`,
  tk:`<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3"/>`});
const CAL_LS="sojob.calV",CALOFF_LS="sojob.calOff";
S.calV=(()=>{try{const v=localStorage.getItem(CAL_LS);return ["tuan","thang","tk"].includes(v)?v:"tuan"}catch(e){return "tuan"}})();
S.calOff=(()=>{try{return JSON.parse(localStorage.getItem(CALOFF_LS)||"{}")||{}}catch(e){return {}}})();
S.calD=null;S.calSel=null;S.calHotAll=false;S.calHotOpen=false;S.calTeam={};S.calMine={};
const isoD=d=>{const z=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return z.toISOString().slice(0,10)};
const dOf=s=>new Date(s+"T00:00:00");
const addD=(s,n)=>{const d=dOf(s);d.setDate(d.getDate()+n);return isoD(d)};
const wdI=s=>(dOf(s).getDay()+6)%7;
const wkStart=s=>addD(s,-wdI(s));
const mStart=s=>s.slice(0,8)+"01";
const mLast=s=>isoD(new Date(+s.slice(0,4),+s.slice(5,7),0));
const WD=["T2","T3","T4","T5","T6","T7","CN"],WDF=["Thứ Hai","Thứ Ba","Thứ Tư","Thứ Năm","Thứ Sáu","Thứ Bảy","Chủ Nhật"];
const dm=s=>s.slice(8,10)+"/"+s.slice(5,7);
const custShort=j=>String(j.company||j.title||j.code||"").replace(/^\s*(công ty|cty)\s+((tnhh|cổ phần|cp)\s+)?((mtv|một thành viên)\s+)?/i,"").trim()||j.code||"";
const CT={xe:["vc","Xe lấy hàng"],cont:["pkg","Hạn cont"],job:["flag","Hạn xử lý job"],hen:["bell","Hẹn & nhắc"],note:["note","Ghi chú"]};
const CI={xe:"vc",do:"pkg",cam:"pkg",job:"flag",hen:"bell"};
const calType=t=>t==="do"||t==="cam"?"cont":t;

/* ---------- ghi chú ---------- */
const calDoc=()=>mineOn()?"mypartners/_calnotes":"meta/calnotes";
const calMap=()=>mineOn()?S.calMine:S.calTeam;
function calNotes(day){return Object.entries(calMap()).filter(([,n])=>n&&!n.del&&n.day===day&&n.text).map(([id,n])=>Object.assign({id},n)).sort((a,b)=>(a.at||0)-(b.at||0))}
let calSubOn=false;
function calSub(){if(calSubOn||!db)return;calSubOn=true;
  try{db.doc("meta/calnotes").onSnapshot(s=>{S.calTeam=(s.exists&&s.data().n)||{};calRe()},()=>{})}catch(e){}
  if(spaceOn())try{db.doc("mypartners/_calnotes").onSnapshot(s=>{S.calMine=(s.exists&&s.data().n)||{};calRe()},()=>{})}catch(e){}}
const calRe=()=>{if(S.view==="today"&&S.loaded&&!document.querySelector(".modal.ask"))renderMain()};
async function calSave(id,obj){const m=calMap(),path=calDoc(),fs=window.firebase&&firebase.firestore&&firebase.firestore.FieldValue;
  if(obj)m[id]=obj;else delete m[id];renderMain();
  try{if(fs)await db.doc(path).set({n:{[id]:obj||fs.delete()}},{merge:true}); // Firestore: chỉ ghi đúng một ghi chú, không đè của người khác
    else await db.doc(path).set({n:JSON.parse(JSON.stringify(m))})}
  catch(e){toast("Chưa lưu được ghi chú: "+(e&&(e.message||e.code)||e))}}
async function calNoteEdit(day,id){if(!canEdit()){viewWarn();return}
  const old=id?calMap()[id]:null,lab=j=>`${j.code} · ${custShort(j)}`,oj=old&&old.jobId?S.jobs.find(x=>x.id===old.jobId):null;
  const v=await ask({title:(old?"Sửa ghi chú · ":"Ghi chú · ")+WDF[wdI(day)]+" "+dm(day),
    text:(mineOn()?"Chỉ mình anh thấy (Việc riêng).":"Cả phòng thấy (Sổ chung).")+(old?" Xoá hết chữ rồi bấm Lưu để xoá ghi chú.":" Gắn mã job để cả phòng biết ghi chú về lô nào."),ok:"Lưu ghi chú",
    fields:[{id:"t",label:"Ghi chú (tối đa 300 chữ)",value:old?old.text:""},{id:"j",label:"Gắn job (không bắt buộc)",value:oj?lab(oj):old&&old.jobCode||"",list:S.jobs.filter(j=>isOpen(j.status)).map(lab)}]});
  if(!v)return;const t=String(v.t||"").trim().slice(0,300);
  if(!t){if(old){calSave(id,null);toast("Đã xoá ghi chú")}return}
  const code=String(v.j||"").split(" · ")[0].trim(),jb=code?S.jobs.find(x=>x.code===code):null;
  const o={day,text:t,by:old?old.by:me(),byName:old?old.byName||"":window.SOJOB_USER||"",at:old?old.at:Date.now()};
  if(old)o.editedAt=Date.now();if(jb){o.jobId=jb.id;o.jobCode=jb.code}
  calSave(id||("n"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),o);toast(old?"Đã sửa ghi chú":"Đã lưu ghi chú "+dm(day))}

/* ---------- việc trên lịch ---------- */
function calPool(){const all=S.todayAll??boss();return S.jobs.filter(j=>all||!team()||whoOf(j)===me())}
function calItems(from,to){
  const M={},put=(d,x)=>{if(d&&d>=from&&d<=to)(M[d]=M[d]||[]).push(x)},vd=stIdx("Đang vận chuyển");
  calPool().forEach(j=>{const nm=custShort(j);
    if(/^\d{4}-\d{2}-\d{2}/.test(j.pickAt||"")){const d=j.pickAt.slice(0,10),hm=j.pickAt.slice(11,16),si=stIdx(j.status),done=!isOpen(j.status)||si>vd,run=j.status==="Đang vận chuyển";
      put(d,{t:"xe",ord:1,tm:hm||"99",a:(hm||"Trong ngày")+(done?" · đã giao":run?" · đang chạy":""),b:nm,j,done})}
    dueAll(j).forEach(x=>put(x.d,{t:x.days<=0?"do":"cam",ord:0,tm:"",a:x.k==="lfd"?"Hết lưu bãi":x.k==="doExp"?"Hết hạn lệnh":x.k==="det"?"Trả rỗng":x.k==="ktcn"?"Nộp KTCN":"Cut-off",b:nm,j}));
    treoAll(j).forEach(x=>put(x.d,{t:x.days<=0?"do":"cam",ord:0,tm:"",a:x.t.cal,b:nm,j}));
    if(j.deadline&&isOpen(j.status))put(j.deadline,{t:"job",ord:0,tm:"",a:"Hạn xử lý",b:nm,j});
    (j.reminders||[]).forEach(r=>{if(!r.at)return;const dt=new Date(r.at),hm=dt.toTimeString().slice(0,5);
      put(isoD(dt),{t:"hen",ord:1,tm:hm,a:hm+(r.note?" · "+String(r.note).slice(0,60):""),b:nm,j,done:!!r.sent&&r.at<Date.now()})})});
  for(let d=from;d<=to;d=addD(d,1))calNotes(d).forEach(n=>put(d,{t:"note",ord:2,tm:"",a:nmClean(n.byName)||whoName(n.by)||"?",by:n.by,b:n.text,id:n.id,day:d,jc:n.jobCode||""}));
  Object.values(M).forEach(L=>L.sort((a,b)=>a.ord-b.ord||String(a.tm).localeCompare(String(b.tm))));
  return M}
const calVis=L=>L.filter(x=>!S.calOff[calType(x.t)]);
const calIt=x=>x.t==="note"
  ?`<button type="button" class="ghost ci note" data-calnote="${esc(x.id)}" data-day="${x.day}" title="${esc(x.a+": "+x.b)}"><span class="av" style="background:${avColor(x.by||x.a)}" aria-hidden="true">${esc(initials(x.a))}</span><span class="b">${esc(x.b)}</span>${x.jc?`<span class="jc mono">${esc(x.jc)}</span>`:""}</button>`
  :`<button type="button" class="ghost ci ${x.t}${x.done?" done":""}" data-tdopen="${esc(x.j.id)}" title="${esc(x.j.code+" · "+(x.j.title||""))}">${svi(CI[x.t])}<span class="a">${esc(x.a)}</span><span class="b">${esc(x.b)}</span></button>`;
const calAdd=(d,lb)=>canEdit()?`<button type="button" class="ghost cd-add" data-calnew="${d}">${svi("plus")}${lb||"Ghi chú"}</button>`:"";

function calWeek(ws){const T=TODAY(),M=calItems(ws,addD(ws,6));
  return `<div class="cw">${[0,1,2,3,4,5,6].map(i=>{const d=addD(ws,i),its=calVis(M[d]||[]),now=d===T;
    return `<section class="cd${now?" now":""}${i>4?" we":""}${d<T?" past":""}${S.calSel===d&&!now?" sel":""}"><div class="cd-h"><span class="wd">${now?"Hôm nay":WD[i]}</span><span class="dn">${d.slice(8)}</span></div>
      <div class="cd-b">${its.length?its.map(calIt).join(""):`<div class="cd-e">Chưa có việc</div>`}</div>${calAdd(d)}</section>`}).join("")}</div>`}
function calAgenda(days,M){const T=TODAY();
  return days.map(d=>{const its=calVis(M[d]||[]);
    if(!its.length)return `<section class="ag ag0${d===T?" today":""}"><div class="ag-h">${WDF[wdI(d)]} ${dm(d)}${d===T?`<span class="now">Hôm nay</span>`:""}<span class="ag-e">Chưa có việc</span>${canEdit()?`<button type="button" class="ghost ag-add" data-calnew="${d}" aria-label="Thêm ghi chú ${dm(d)}">${svi("plus")}</button>`:""}</div></section>`;
    return `<section class="ag"><div class="ag-h">${WDF[wdI(d)]} ${dm(d)}${d===T?`<span class="now">Hôm nay</span>`:""}</div>
    <div class="ag-b">${its.length?its.map(calIt).join(""):`<div class="cd-e">Chưa có việc</div>`}${calAdd(d,"Ghi chú cho ngày này")}</div></section>`}).join("")}
function calMonth(ms){const T=TODAY(),gs=wkStart(ms),ge=addD(wkStart(mLast(ms)),6),M=calItems(gs,ge),sel=S.calSel&&S.calSel.slice(0,7)===ms.slice(0,7)?S.calSel:(T.slice(0,7)===ms.slice(0,7)?T:ms),cells=[];
  for(let d=gs;d<=ge;d=addD(d,1))cells.push(d);
  const cnt=(L,t,ic)=>{const n=L.filter(x=>x.t===t).length;return n?`<span class="cn ${t}">${svi(ic)}${n}</span>`:""};
  return `<div class="cm"><div class="cm-h">${WD.map(s=>`<span>${s}</span>`).join("")}</div><div class="cm-g">${cells.map(d=>{const L=calVis(M[d]||[]),out=d.slice(0,7)!==ms.slice(0,7),notes=L.filter(x=>x.t==="note");
      const dots=["xe","cont","job","hen","note"].filter(k=>L.some(x=>calType(x.t)===k));
      return `<button type="button" class="ghost mc${out?" out":""}${d<T?" past":""}${d===T?" now":""}${d===sel?" sel":""}" data-calpick="${d}" aria-label="${WDF[wdI(d)]} ${dm(d)}: ${L.length} việc"><span class="n">${d===T?`<b>${+d.slice(8)}</b>`:+d.slice(8)}</span>
        <span class="cnts">${cnt(L,"xe","vc")}${cnt(L,"do","pkg")}${cnt(L,"cam","pkg")}${cnt(L,"job","flag")}${cnt(L,"hen","bell")}</span>${notes.slice(0,2).map(x=>`<span class="mn">${esc(x.b)}</span>`).join("")}${notes.length>2?`<span class="mmore">+${notes.length-2} ghi chú</span>`:""}
        <span class="dots">${dots.map(k=>`<i class="dt-${k}"></i>`).join("")}</span></button>`}).join("")}</div></div>
    <div class="m-only cm-day">${calAgenda([sel],M)}</div>`}

/* ---------- Tờ khai: 3 chặng ---------- */
const tqOk=j=>!!(tkC(j)&&tkC(j).ok&&RE_TQ.test(tkC(j).status||""));
function calTkCols(){const pool=calPool().filter(j=>isOpen(j.status)&&svcOf(j)!=="VC"&&(j.status==="Đang khai báo"||HQWAIT.includes(j.status)));
  const since=j=>(tkC(j)&&tkC(j).since)||Date.parse(j.stageAt||"")||Date.now();
  return [["wait","Đang khai · chờ kết quả","Tờ khai đứng yên lâu nằm trên",pool.filter(j=>!tqOk(j)&&!laneOfJ(j)).sort((a,b)=>since(a)-since(b))],
    ["lane","Luồng đỏ / vàng · chưa thông quan","Đỏ: hẹn kiểm hoá · Vàng: nộp chứng từ giấy",pool.filter(j=>!tqOk(j)&&laneOfJ(j)).sort((a,b)=>(laneOfJ(a)==="Đỏ"?0:1)-(laneOfJ(b)==="Đỏ"?0:1)||since(a)-since(b))],
    ["ok","Đã thông quan · chờ chuyển bước","Lấy mã vạch, điều xe hoặc làm bảng kê",pool.filter(tqOk)]]}
function calTk(){const C=calTkCols(),last=Math.max(0,...calPool().map(j=>(tkC(j)&&(tkC(j).at||tkC(j).t))||0));
  const ago=ms=>{const h=Math.round((Date.now()-ms)/36e5);return h<1?"dưới 1 giờ":h<48?h+" giờ":Math.round(h/24)+" ngày"};
  const row=(j,k)=>{const ln=laneOfJ(j)||(tkC(j)&&tkC(j).ok&&tkC(j).lane)||j.lane||"",lc=ln==="Đỏ"?"r":ln==="Vàng"?"y":ln==="Xanh"?"g":"0",nx=canEdit()?tkNext(j):null,c=tkC(j)||{};
    const act=k==="ok"&&nx?`<button type="button" class="primary sm" data-tdnx="${esc(j.id)}" data-to="${esc(nx)}">→ ${esc(SHORT[nx]||nx)}</button>`:k==="lane"&&canEdit()&&remOn(j)?`<button type="button" class="primary sm" data-tdact="hen" data-id="${esc(j.id)}">${laneOfJ(j)==="Đỏ"?"Hẹn kiểm hoá":"Nhắc nộp CT"}</button>`:"";
    return `<div class="tk-r"><button type="button" class="ghost tk-i" data-tdopen="${esc(j.id)}"><span class="tk-1"><span class="ln ln-${lc}">${esc(ln||"Chờ")}</span><b>${esc(custShort(j))}</b><span class="mono">${esc(j.code)}</span></span>
      <span class="tk-2">${j.tkNo?`<span class="mono">TK ${esc(j.tkNo)}</span> · `:"Chưa có số TK · "}${esc(c.ok&&c.status?c.status:SHORT[j.status]||j.status)}${c.since&&!tqOk(j)?` · đứng ${ago(c.since)}`:""}</span></button>${act}</div>`};
  return `<div class="tkc">${C.map(([k,t,d,L])=>`<section class="tk-col ${k}"><div class="tk-h"><h3>${esc(t)}</h3><span class="cnt">${L.length}</span></div><p>${esc(d)}</p>${L.length?L.map(j=>row(j,k)).join(""):`<div class="cd-e">Không có tờ khai nào</div>`}</section>`).join("")}</div>
    ${last?`<p class="tk-foot">${svi("refresh")}Máy chủ tra tờ khai tự động, lần gần nhất ${esc(new Date(last).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"}))}</p>`:""}`}

/* ---------- Cần xử lý ngay: mỗi job một dòng, lý do gấp nhất, một nút ---------- */
function calHot(){const D=todayData(),seen=new Set(),rows=[],g=k=>(D.G.find(x=>x.k===k)||{js:[]}).js,vd=stIdx("Đang vận chuyển");
  const R={
    dem:j=>{const x=contDue(j),vc=svcOf(j)!=="HQ",noCar=vc&&!j.pickAt&&stIdx(j.status)<vd;return {lv:x.days<=0?"bad":"warn",why:x.short+(x.fee?" · ước "+feeShort(x.fee):"")+(noCar?", chưa có xe":""),act:canEdit()?(noCar?{k:"pick",lb:"Đặt giờ xe"}:x.k==="det"?{k:"empty",lb:"Đã trả rỗng"}:null):null}},
    ln:j=>({lv:laneOfJ(j)==="Đỏ"?"bad":"warn",why:"Luồng "+laneOfJ(j).toLowerCase()+", chưa thông quan",act:canEdit()&&remOn(j)?{k:"hen",lb:laneOfJ(j)==="Đỏ"?"Hẹn kiểm hoá":"Nhắc nộp CT"}:null}),
    od:j=>{const s=odState(j);return {lv:"bad",why:"Quá hạn xử lý"+(s==="none"?", chưa ghi lý do":s==="pend"?", lý do chờ duyệt":""),act:s==="pend"&&boss()?{k:"open",lb:"Duyệt lý do"}:s==="none"&&canEdit()?{k:"lydo",lb:"Ghi lý do"}:null}},
    kt:j=>({lv:"warn",why:`Tờ khai đứng yên ${Math.round((Date.now()-tkC(j).since)/3600e3)} giờ`,act:null}),
    mv:j=>({lv:"warn",why:"Thông quan, chưa lấy mã vạch",act:canEdit()?{k:"mv",lb:"Đã lấy mã vạch"}:null}),
    tq:j=>({lv:"ok",why:tqWhy(j),act:null,nx:canEdit()?tkNext(j):null}),
    ktcn:j=>({lv:dayDiff(ktcnDue(j))<=3?"bad":"warn",why:ktcnWhy2(j),act:canEdit()?(s=>({k:s.k,lb:s.lb.replace("✓ ","")}))(ktcnStep(j)):null}),
    treo:j=>{const x=treoNear(j)[0];return {lv:x.days<=3?"bad":"warn",why:treoWhy(j),act:canEdit()?{k:"treo",lb:x.t.ok}:null}},
    st:j=>({lv:"warn",why:"Trễ bước "+(SHORT[j.status]||j.status),act:null}),
    due:j=>({lv:"warn",why:"Đến hạn xử lý hôm nay",act:null}),
    blk:j=>({lv:"warn",why:"Vướng: "+j.blocker,act:null}),
    ret:j=>({lv:"bad",why:"Bị trả về: "+j.returnNote,act:null}),
    urg:j=>({lv:"bad",why:"Lô đánh dấu gấp",act:null})};
  [["dem0",g("dem").filter(j=>contDue(j).days<=0)],["ktcn",g("ktcn")],["treo",g("treo")],["ln",g("ln")],["od",g("od")],["kt",g("kt")],["mv",g("mv")],["tq",g("tq")],["dem",g("dem")],["st",g("st")],["due",g("due")],["blk",g("blk")],["ret",g("ret")],["urg",g("urg")]]
    .forEach(([k,js])=>js.forEach(j=>{if(seen.has(j.id))return;seen.add(j.id);rows.push(Object.assign({j,k:k==="dem0"?"dem":k},R[k==="dem0"?"dem":k](j)))}));
  return {rows,tags:D.tags,pay:boss()?g("pay"):[]}}
function calHotHtml(H,cls){const MAX=6,L=S.calHotAll?H.rows:H.rows.slice(0,MAX);
  const row=r=>`<div class="hx ${r.lv}"><button type="button" class="ghost hx-i" data-tdopen="${esc(r.j.id)}"><span class="why">${esc(String(r.why).slice(0,90))}</span><span class="who"><span class="mono">${esc(r.j.code)}</span> ${esc(custShort(r.j))}</span></button>${r.nx?`<button type="button" class="primary sm" data-tdnx="${esc(r.j.id)}" data-to="${esc(r.nx)}">→ ${esc(SHORT[r.nx]||r.nx)}</button>`:r.act?`<button type="button" class="primary sm" data-tdact="${r.act.k}" data-id="${esc(r.j.id)}">${esc(r.act.lb)}</button>`:""}</div>`;
  const pay=H.pay.length?`<button type="button" class="ghost hx-mini" data-calpay>${svi("wallet")}<span>Chờ thu tiền: <b>${H.pay.length}</b> lô · <b>${esc(fmt(H.pay.reduce((a,j)=>a+num(j.debitAmount),0),"VND"))}</b> đ</span><span class="go">›</span></button>`:"";
  const tg=H.tags.length?`<div class="hx-tags"><div class="hx-st">${svi("bell")}Nhắc đến bạn <span class="mono">${H.tags.length}</span></div>${H.tags.slice(0,3).map(m=>`<button type="button" class="ghost hx-tag" ${m.job?`data-tdopen="${esc(m.job.id)}"`:'data-tdteam="1"'}><b>${esc(nmClean(m.byName||m.by))}:</b> ${emoIc(esc(String(m.text||"").slice(0,80)))}</button>`).join("")}</div>`:"";
  return `<section class="hot ${cls||""}"><div class="hot-h"><h3>${svi("warn")}Cần xử lý ngay</h3><span class="cnt${H.rows.length?"":" z"}">${H.rows.length}</span></div>
    ${H.rows.length?L.map(row).join(""):`<div class="cd-e">Không có việc nào gấp. ${svi("party")}</div>`}
    ${H.rows.length>MAX?`<button type="button" class="ghost hx-more" data-calhotall>${S.calHotAll?"Thu gọn":`Xem thêm ${H.rows.length-MAX} việc`}</button>`:""}${tg}${pay}</section>`}
function calHotN(){return S.loaded?calHot().rows.length+todayData().tags.length:0}

/* ---------- Bản tin sáng (mặc định của tab Hôm nay, 12/2026): một câu tóm tắt + Phải xong hôm nay · Lịch trong ngày · Đang chờ người khác.
   Lịch tuần/tháng và Tờ khai vẫn còn, mở bằng nút "Lịch" / "Tờ khai" ở góc. ---------- */
const TD_LS="sojob.tdMode";
S.tdMode="tin";S.tdMustAll=false;
const tdAgo=ms=>{const m=Math.max(0,Math.round((Date.now()-ms)/6e4));if(m<60)return m<2?"vừa xong":m+" phút";const h=Math.round(m/60);return h<48?h+" giờ":Math.round(h/24)+" ngày"};
const tdFirst=n=>{const w=nmClean(n||"").trim().split(/\s+/);return w[w.length-1]||""};
const tdAv=j=>{const m=whoOf(j);if(!m||!team())return "";const n=whoName(m);return `<span class="av" style="background:${avColor(m)}" title="${esc(n)}" aria-label="Người giữ: ${esc(n)}">${esc((tdFirst(n)[0]||"?").toUpperCase())}</span>`};
/* câu việc cần làm (động từ trước), lý do để ở dòng dưới */
function tdTask(r){const j=r.j;
  if(r.k==="ktcn")return j.bqDen?"Nộp kết quả kiểm tra chuyên ngành cho hải quan":"Báo hải quan hàng đã đến nơi bảo quản";
  if(r.k==="treo"){const x=treoNear(j)[0];return x?x.t.task:"Xử lý hạn còn treo"}
  if(r.k==="dem"){const x=contDue(j)||{};return x.k==="det"?"Trả rỗng cont"+(j.cont?" "+String(j.cont).split(/[,;\n]/)[0].trim():""):x.k==="cutoff"?"Hạ hàng trước giờ cut-off":r.act&&r.act.k==="pick"?"Đặt xe kéo hàng ra khỏi bãi":x.k==="doExp"?"Kéo hàng ra trước khi hết hạn lệnh":"Kéo hàng ra trước khi hết lưu bãi"}
  if(r.k==="ln")return laneOfJ(j)==="Đỏ"?"Hẹn hải quan kiểm hoá tờ khai luồng đỏ":"Nộp chứng từ giấy tờ khai luồng vàng";
  if(r.k==="od"){const s=odState(j);return s==="pend"?(boss()?"Duyệt lý do lô quá hạn":"Chờ duyệt lý do lô quá hạn"):s==="none"?"Ghi lý do lô quá hạn xử lý":"Đẩy lô quá hạn xử lý"}
  if(r.k==="kt")return "Hỏi hải quan vì sao tờ khai đứng yên";
  if(r.k==="mv")return "Lấy mã vạch tờ khai đã thông quan";
  if(r.k==="tq")return r.nx?"Chuyển lô đã thông quan sang "+(SHORT[r.nx]||r.nx):"Chuyển bước lô đã thông quan";
  if(r.k==="st")return "Đẩy lô sang bước tiếp theo";
  if(r.k==="due")return "Làm xong lô đến hạn hôm nay";
  if(r.k==="blk")return "Gỡ vướng mắc của lô";
  if(r.k==="ret")return "Sửa lô bị trả về";
  return "Xử lý lô"}
/* kết quả ngày làm việc trước (bỏ qua Chủ nhật) */
function tdYest(){const T=TODAY();let d=addD(T,-1),R=tdDay(d);if(!R.P.length&&wdI(d)===6){const d2=addD(d,-1),R2=tdDay(d2);if(R2.P.length){d=d2;R=R2}}
  const lb=d===addD(T,-1)?"Hôm qua":WDF[wdI(d)];
  return R.P.length?`<p class="tb-yd">${svi("okc")}<span>${lb}: ${R.P.join(" · ")}</span></p>`:`<p class="tb-yd z">${svi("okc")}<span>Hôm qua chưa ghi nhận lô nào chuyển bước.</span></p>`}
function tdDay(d){
  const a=Date.parse(d+"T00:00:00"),b=Date.parse(addD(d,1)+"T00:00:00"),all=S.todayAll??boss();
  const pool=S.jobs.filter(j=>all||!team()||whoOf(j)===me()); /* chỉ sổ đang mở: không trộn Việc riêng vào Sổ chung */
  const hq=["Đang khai báo",...HQWAIT],ik=stIdx("Kiểm hóa"),iv=stIdx("Đang vận chuyển");let done=0,tq=0,xe=0,mv=0,paid=0,paidN=0;
  pool.forEach(j=>{(j.history||[]).forEach(h=>{if(!(h.at>=a&&h.at<b)||!["move","auto"].includes(h.kind)||h.from===h.to)return;mv++;
      if(h.to==="Hoàn thành")done++;if(hq.includes(h.from)&&stIdx(h.to)>ik)tq++;if(h.from==="Đang vận chuyển"&&stIdx(h.to)>iv)xe++});
    if(boss()&&j.paidDate===d){paidN++;paid+=num(j.debitAmount)}});
  const P=[];if(done)P.push(`xong <b>${done}</b> lô`);if(tq)P.push(`thông quan <b>${tq}</b> tờ khai`);if(xe)P.push(`giao <b>${xe}</b> xe`);
  if(paidN)P.push(`thu <b>${paid>=1e6?(Math.round(paid/1e5)/10).toLocaleString("vi-VN")+" triệu":esc(fmt(paid,"VND"))+" đ"}</b>`);
  if(!P.length&&mv)P.push(`chuyển <b>${mv}</b> bước`);
  return {P}}
/* lịch trong ngày: mốc có giờ + vạch Bây giờ, rồi các hạn trong ngày và ghi chú */
function tdAgenda(T){const L=(calItems(T,T)[T]||[]),now=new Date().toTimeString().slice(0,5);
  const timed=L.filter(x=>x.tm&&x.tm!=="99").sort((a,b)=>a.tm.localeCompare(b.tm)),rest=L.filter(x=>!(x.tm&&x.tm!=="99"));
  const lab=x=>x.t==="xe"?(x.done?"Xe đã giao":x.j.status==="Đang vận chuyển"?"Xe đang chạy":"Xe lấy hàng"):x.t==="hen"?(String(x.a).split(" · ").slice(1).join(" · ")||"Hẹn giờ"):x.t==="job"?"Hạn xử lý lô":x.a;
  const sub=x=>x.t==="note"?esc(x.a)+(x.jc?` · <span class="mono">${esc(x.jc)}</span>`:""):`<span class="mono">${esc(x.j.code)}</span> ${esc(x.b)}${x.t==="xe"&&x.j.truck?" · "+esc(x.j.truck):""}`;
  const it=(x,h)=>{const past=x.done||(h&&h<now&&x.t!=="xe")||(x.t==="xe"&&x.done);const at=x.t==="note"?`data-calnote="${esc(x.id)}" data-day="${x.day}"`:`data-tdopen="${esc(x.j.id)}"`;
    return `<li><button type="button" class="ghost agi ${x.t}${past?" past":""}" ${at}><span class="h">${h?esc(h):x.t==="note"?svi("note"):svi("flag")}</span><span class="dot"></span><span class="tx"><b>${esc(String(x.t==="note"?x.b:lab(x)).slice(0,90))}</b><small>${sub(x)}</small></span></button></li>`};
  let out="",nowDone=false;
  timed.forEach(x=>{if(!nowDone&&x.tm>now){out+=`<li class="nowl"><span>Bây giờ ${now}</span></li>`;nowDone=true}out+=it(x,x.tm)});
  if(timed.length&&!nowDone)out+=`<li class="nowl"><span>Bây giờ ${now}</span></li>`;
  const r2=rest.filter(x=>x.t!=="note"),nt=rest.filter(x=>x.t==="note");
  if(r2.length)out+=`<li class="ag-st">Trong ngày</li>`+r2.map(x=>it(x,"")).join("");
  if(nt.length)out+=`<li class="ag-st">Ghi chú</li>`+nt.map(x=>it(x,"")).join("");
  return {n:timed.length+r2.length,xe:L.filter(x=>x.t==="xe"&&!x.done).length,html:out?`<ol class="ags">${out}</ol>`:`<div class="tb-e">Hôm nay chưa có giờ xe, hẹn hay hạn nào.</div>`}}
/* việc đang chờ người khác */
function tdWaitG(){const G=[],since=j=>(tkC(j)&&tkC(j).since)||Number(j.stageAt)||Date.parse(j.stageAt||"")||0;
  const C=calTkCols(),hq=[...C[0][3],...C[1][3]].sort((a,b)=>since(a)-since(b));
  if(hq.length)G.push({ic:"hq",t:"Chờ hải quan",rows:hq.map(j=>{const s=since(j),c=tkC(j)||{},ln=laneOfJ(j);
    return {j,d:(ln?"Luồng "+ln.toLowerCase()+" · ":"")+(c.ok&&c.status?c.status:SHORT[j.status]||j.status),s:s?tdAgo(s):"",late:s&&Date.now()-s>864e5}})});
  const blkAt=j=>{const h=(j.history||[]).filter(h=>h.kind==="blocker").pop();return h?h.at:0};
  const ck=calPool().filter(j=>isOpen(j.status)&&(j.blocker||j.status==="Báo giá"||ctHas(j)));
  if(ck.length)G.push({ic:"chat",t:"Chờ khách / đang vướng",rows:ck.map(j=>{const c=ctHas(j),s=c?ctSince(j):j.blocker?blkAt(j):since(j);return {j,d:c?ctWaitText(j)+(j.blocker?" · Vướng: "+j.blocker:""):j.blocker?"Vướng: "+j.blocker:"Chờ khách duyệt báo giá",s:s?tdAgo(s):"",late:s&&Date.now()-s>2*864e5,o:s||Date.now()}}).sort((a,b)=>a.o-b.o)});
  if(boss()){const P=S.jobs.filter(j=>j.debitDate&&!j.paidDate).sort((a,b)=>String(a.debitDate).localeCompare(String(b.debitDate)));
    if(P.length){const tot=P.reduce((a,j)=>a+num(j.debitAmount),0),dd=j=>Math.max(0,Math.round((Date.parse(TODAY())-Date.parse(j.debitDate))/864e5));
      G.push({ic:"wallet",t:"Chờ thu tiền",pay:1,sum:`Tổng <b>${esc(fmt(tot,"VND"))}</b> đ · lâu nhất <b>${dd(P[0])}</b> ngày`,rows:P.map(j=>({j,d:(num(j.debitAmount)?fmt(j.debitAmount,j.debitCurrency||"VND")+" "+(j.debitCurrency||"đ"):"chưa ghi số tiền"),s:dd(j)+" ngày",late:dd(j)>30}))})}}
  return G}
function tdWait(){const G=tdWaitG(),MAX=3;
  return G.length?G.map(g=>`<div class="wg"><div class="wh">${svi(g.ic)}<span>${esc(g.t)}</span><span class="c">${g.rows.length}</span></div>${g.sum?`<p class="wsum">${g.sum}</p>`:""}
    ${g.rows.slice(0,MAX).map(r=>`<button type="button" class="ghost wr${r.late?" late":""}" data-tdopen="${esc(r.j.id)}"><span class="tx"><b><span class="mono">${esc(r.j.code)}</span> ${esc(custShort(r.j))}</b><small>${esc(String(r.d).slice(0,80))}</small></span>${r.s?`<span class="since">${esc(r.s)}</span>`:""}</button>`).join("")}
    ${g.rows.length>MAX?(g.pay?`<button type="button" class="ghost wmore" data-calpay>Xem cả ${g.rows.length} lô ở Báo cáo ›</button>`:`<button type="button" class="ghost wmore" data-tdmode="lich" data-v="tk">Còn ${g.rows.length-MAX} lô nữa ›</button>`):""}</div>`).join("")
    :`<div class="tb-e">Không có lô nào đang phải chờ.</div>`}
function renderBrief(el,H){const cupNow=!H.rows.length&&!S.tdCupSeen;const T=TODAY(),h=new Date().getHours(),nm=tdFirst(window.SOJOB_USER||"");
  const A=tdAgenda(T),nTk=calTkCols().reduce((a,c)=>a+c[3].length,0),C=calTkCols(),nHq=C[0][3].length+C[1][3].length;
  const R=H.rows,nb=R.filter(r=>r.lv==="bad").length,lk=(g,t,c)=>`<button type="button" class="ghost lk${c?" r":""}" data-tdgo="${g}">${t}</button>`;
  let s1=R.length?`Hôm nay có ${lk("must",R.length+" việc phải xong")}${nb?`, trong đó ${lk("must",nb+" việc gấp","r")}`:""}.`:`Hôm nay chưa có việc gì gấp.`;
  const s2=[A.xe?lk("ag",A.xe+" xe chạy"):"",nHq?lk("wait",nHq+" tờ khai")+" đang chờ hải quan":""].filter(Boolean);
  const sent=s1+(s2.length?" "+(s2.length===2?s2[0]+" và "+s2[1]:s2[0]+(A.xe?" trong ngày":""))+".":"");
  const MAX=7,L=S.tdMustAll?R:R.slice(0,MAX);
  const mu=L.map((r,i)=>{const b=r.nx?`<button type="button" class="${r.lv==="bad"?"primary":"ghost tb-b"}" data-tdnx="${esc(r.j.id)}" data-to="${esc(r.nx)}">→ ${esc(SHORT[r.nx]||r.nx)}</button>`:r.act?`<button type="button" class="${r.lv==="bad"?"primary":"ghost tb-b"}" data-tdact="${r.act.k}" data-id="${esc(r.j.id)}">${esc(r.act.lb)}</button>`:`<button type="button" class="ghost tb-b op" data-tdopen="${esc(r.j.id)}">Mở lô</button>`;
    return `<li class="mu ${r.lv}"><span class="no">${i+1}</span><button type="button" class="ghost mt" data-tdopen="${esc(r.j.id)}"><b>${esc(tdTask(r))}</b><small><span class="mono">${esc(r.j.code)}</span> ${esc(custShort(r.j))} · ${esc(String(r.why).slice(0,90))}</small></button>${tdAv(r.j)}${b}</li>`}).join("");
  const tg=H.tags.length?`<div class="tb-tags"><div class="wh">${svi("bell")}<span>Nhắc đến bạn</span><span class="c">${H.tags.length}</span></div>${H.tags.slice(0,3).map(m=>`<button type="button" class="ghost wr" ${m.job?`data-tdopen="${esc(m.job.id)}"`:'data-tdteam="1"'}><span class="tx"><b>${esc(nmClean(m.byName||m.by))}</b><small>${emoIc(esc(String(m.text||"").slice(0,90)))}</small></span></button>`).join("")}</div>`:"";
  const who=team()&&SPACE!=="mine"?`<div class="chips2 cal-who" role="group" aria-label="Việc của ai"><button type="button" data-tdall="0" class="ghost ${(S.todayAll??boss())?"":"on"}">Của tôi</button><button type="button" data-tdall="1" class="ghost ${(S.todayAll??boss())?"on":""}">Cả nhóm</button></div>`:"";
  const hl=boss()&&healthBad(hlLast)?`<div class="hl-bar">${svi("warn")}<span><b>Máy chủ có việc tự động bị lỗi:</b> ${esc(healthRows(hlLast).filter(r=>r.c==="bad").map(r=>r.t.replace(/\s*\(.*$/,"")).join(", "))}</span><button type="button" class="ghost sm" data-hlopen>Xem</button></div>`:"";
  el.dataset.v="today";
  el.innerHTML=`<div class="cal tb">${hl}<section class="tb-hero">
    <div class="tb-top"><span class="kick">${svi("sun")}${WDF[wdI(T)]}, ${dm(T)} · ${h<11?"Chào buổi sáng":h<13?"Chào buổi trưa":h<18?"Chào buổi chiều":"Chào buổi tối"}${nm?", "+esc(nm):""}</span><span class="sp"></span>
      <button type="button" class="ghost tb-tool" data-tdmode="lich" data-v="cal">${svi("cal")}Lịch</button><button type="button" class="ghost tb-tool" data-tdmode="lich" data-v="tk">${svi("tk")}Tờ khai${nTk?` <span class="mono">${nTk}</span>`:""}</button>${who}</div>
    <h1>${sent}</h1>${tdYest()}</section>
    <div class="tb-cols">
      <section class="tb-p" id="td-must"><div class="tb-ph"><h2>${svi("flag")}Phải xong hôm nay</h2><span class="cnt${R.length?"":" z"}">${R.length}</span><span class="sp"></span><span class="tb-hint">gấp nhất ở trên</span></div>
        ${R.length?`<ol class="mus">${mu}</ol>`:`<div class="tb-e ok tb-cup"><svg class="cup${S.tdCupSeen?"":" draw"}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M14 26h30v14a12 12 0 0 1-12 12h-6a12 12 0 0 1-12-12z"/><path pathLength="1" d="M44 30h4a6 6 0 0 1 0 12h-5"/><path pathLength="1" d="M10 56h40"/><path class="st" pathLength="1" d="M24 19c-2-3 2-5 0-8M32 19c-2-3 2-5 0-8"/></svg><span>Không có việc nào gấp. Ngày nhẹ nhàng!</span></div>`}
        ${R.length>MAX?`<button type="button" class="ghost wmore" data-tdmustall>${S.tdMustAll?"Thu gọn":`Xem thêm ${R.length-MAX} việc`}</button>`:""}${tg}</section>
      <section class="tb-p" id="td-ag"><div class="tb-ph"><h2>${svi("cal")}Lịch trong ngày</h2><span class="sp"></span>${calAdd(T,"Ghi chú")}</div>${A.html}</section>
      <section class="tb-p" id="td-wait"><div class="tb-ph"><h2>${svi("hour")}Đang chờ người khác</h2></div>${tdWait()}</section>
    </div></div>`;if(cupNow)S.tdCupSeen=true}

/* ---------- vẽ tab ---------- */
function renderToday(el){
  calSub();if(S.tdMode!=="lich"){S.view="board";renderMain();return}
  const T=TODAY(),V=S.calV,base=S.calD||T,H=calHot();
  const ws=wkStart(base),ms=mStart(base);
  const title=V==="tuan"?(ws===wkStart(T)?"Tuần này · ":"Tuần ")+`${dm(ws)} – ${dm(addD(ws,6))}/${addD(ws,6).slice(0,4)}`:V==="thang"?`Tháng ${ms.slice(5,7)}/${ms.slice(0,4)}`:"Tờ khai đang mở";
  const nTk=calTkCols().reduce((a,c)=>a+c[3].length,0);
  const bar=`<div class="cal-bar"><button type="button" class="ghost cal-back" data-tdmode="tin">${svi("left")}Quy trình</button>
    ${V==="tk"?"":`<div class="cal-nav" role="group" aria-label="Chọn ${V==="tuan"?"tuần":"tháng"}"><button type="button" class="ghost" data-calnav="-1" aria-label="${V==="tuan"?"Tuần trước":"Tháng trước"}">${svi("left")}</button><button type="button" class="ghost tdy" data-calnav="0">Hôm nay</button><button type="button" class="ghost" data-calnav="1" aria-label="${V==="tuan"?"Tuần sau":"Tháng sau"}">${svi("rgt")}</button></div>`}
    <h2 class="cal-t">${esc(title)}</h2><span class="sp"></span>
    <div class="chips2 cal-seg" role="group" aria-label="Kiểu xem"><button type="button" data-calv="tuan" class="ghost ${V==="tuan"?"on":""}" aria-pressed="${V==="tuan"}">Tuần</button><button type="button" data-calv="thang" class="ghost ${V==="thang"?"on":""}" aria-pressed="${V==="thang"}">Tháng</button><button type="button" data-calv="tk" class="ghost ${V==="tk"?"on":""}" aria-pressed="${V==="tk"}">${svi("tk")}Tờ khai${nTk?` <span class="mono">${nTk}</span>`:""}</button></div>
    ${team()&&SPACE!=="mine"?`<div class="chips2 cal-who" role="group" aria-label="Việc của ai"><button type="button" data-tdall="0" class="ghost ${(S.todayAll??boss())?"":"on"}">Của tôi</button><button type="button" data-tdall="1" class="ghost ${(S.todayAll??boss())?"on":""}">Cả nhóm</button></div>`:""}</div>`;
  const legend=V==="tk"?"":`<div class="cal-lg" role="group" aria-label="Loại việc hiện trên lịch">${Object.entries(CT).map(([k,[ic,lb]])=>`<button type="button" class="ghost lgb${S.calOff[k]?" off":""}" data-caloff="${k}" aria-pressed="${!S.calOff[k]}"><i class="lgi ${k}">${svi(ic)}</i>${esc(lb)}</button>`).join("")}</div>`;
  const hl=boss()&&healthBad(hlLast)?`<div class="hl-bar">${svi("warn")}<span><b>Máy chủ có việc tự động bị lỗi:</b> ${esc(healthRows(hlLast).filter(r=>r.c==="bad").map(r=>r.t.replace(/\s*\(.*$/,"")).join(", "))}</span><button type="button" class="ghost sm" data-hlopen>Xem</button></div>`:"";
  const hotBar=`<button type="button" class="ghost hot-bar m-only${H.rows.length?"":" z"}" data-calhotopen aria-expanded="${S.calHotOpen}"><span class="c">${H.rows.length}</span>Việc cần xử lý ngay<span class="go">${S.calHotOpen?"Thu gọn":"Xem"} ›</span></button>${S.calHotOpen?calHotHtml(H,"m-only"):""}`;
  let main;
  if(V==="tk")main=calTk();
  else if(V==="thang")main=calMonth(ms);
  else{const M=calItems(ws,addD(ws,6));main=calWeek(ws)+`<div class="m-only">${calAgenda([0,1,2,3,4,5,6].map(i=>addD(ws,i)),M)}</div>`}
  el.dataset.v="today";
  el.innerHTML=`<div class="cal cal-${V}">${hl}${bar}${legend}<div class="cal-wrap"><div class="cal-main">${hotBar}${main}</div>${calHotHtml(H,"side")}</div></div>`;
}
function todayBadge(){const b=document.getElementById("todayN");if(!b)return;const n=calHotN();b.hidden=!n;b.textContent=n>99?"99+":n}

/* đặt giờ xe ngay từ lịch / Cần xử lý ngay (không phải mở phiếu) */
async function calPick(j){if(!canEdit()){viewWarn();return}
  const v=await ask({title:"Đặt giờ lấy hàng – "+j.code,text:custShort(j)+(j.cont?" · "+j.cont:""),ok:"Lưu",
    fields:[{id:"p",label:"Lấy hàng lúc",type:"datetime-local",value:j.pickAt||TODAY()+"T08:00"},{id:"c",label:"Nhà xe",value:j.carrier||"",list:[...new Set(S.jobs.map(x=>x.carrier).filter(Boolean))].slice(0,40)},{id:"t",label:"Biển số xe",value:j.truck||""}]});
  if(!v)return;const p=String(v.p||"").trim();if(p)j.pickAt=p.slice(0,16);else delete j.pickAt;
  if(String(v.c||"").trim())j.carrier=String(v.c).trim();if(String(v.t||"").trim())j.truck=String(v.t).trim();
  logH(j,{kind:"note",note:"Đặt giờ lấy hàng "+(p?p.slice(11,16)+" "+dm(p.slice(0,10)):"(bỏ)")});queueSave(j);renderAll(true);toast("Đã đặt giờ xe "+j.code)}

document.addEventListener("click",e=>{if(S.view!=="today")return;
  const v=e.target.closest("[data-calv]");if(v){S.calV=v.dataset.calv;try{localStorage.setItem(CAL_LS,S.calV)}catch(x){}renderMain();return}
  const n=e.target.closest("[data-calnav]");if(n){const k=+n.dataset.calnav,b=S.calD||TODAY();if(!k){S.calD=null;S.calSel=null}else if(S.calV==="thang"){const d=dOf(mStart(b));d.setMonth(d.getMonth()+k);S.calD=isoD(d)}else S.calD=addD(b,7*k);renderMain();return}
  const o=e.target.closest("[data-caloff]");if(o){const k=o.dataset.caloff;if(S.calOff[k])delete S.calOff[k];else S.calOff[k]=1;try{localStorage.setItem(CALOFF_LS,JSON.stringify(S.calOff))}catch(x){}renderMain();return}
  const p=e.target.closest("[data-calpick]");if(p){S.calSel=p.dataset.calpick;if(matchMedia("(max-width:780px)").matches){S.calD=p.dataset.calpick;renderMain()}else{S.calD=p.dataset.calpick;S.calV="tuan";try{localStorage.setItem(CAL_LS,"tuan")}catch(x){}renderMain()}return}
  const nw=e.target.closest("[data-calnew]");if(nw){calNoteEdit(nw.dataset.calnew);return}
  const nt=e.target.closest("[data-calnote]");if(nt){calNoteEdit(nt.dataset.day,nt.dataset.calnote);return}
  const md=e.target.closest("[data-tdmode]");if(md){S.tdMode=md.dataset.tdmode;if(md.dataset.v==="tk")S.calV="tk";else if(md.dataset.v==="cal"&&S.calV==="tk")S.calV="tuan";try{localStorage.setItem(TD_LS,S.tdMode);localStorage.setItem(CAL_LS,S.calV)}catch(x){}renderMain();window.scrollTo&&window.scrollTo(0,0);return}
  const go=e.target.closest("[data-tdgo]");if(go){const t=document.getElementById("td-"+go.dataset.tdgo);if(t){t.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});t.classList.remove("flash");void t.offsetWidth;t.classList.add("flash")}return}
  if(e.target.closest("[data-tdmustall]")){S.tdMustAll=!S.tdMustAll;renderMain();return}
  if(e.target.closest("[data-calhotall]")){S.calHotAll=!S.calHotAll;renderMain();return}
  if(e.target.closest("[data-calhotopen]")){S.calHotOpen=!S.calHotOpen;renderMain();return}
  if(e.target.closest("[data-calpay]")){S.view="report";renderAll(true);return}
  const ta=e.target.closest("[data-tdact]");if(ta&&ta.dataset.tdact==="ktcn"){e.stopImmediatePropagation();const j=S.all.find(x=>x.id===ta.dataset.id);if(j)ktcnMark(j);return}
  if(ta&&["pick","empty"].includes(ta.dataset.tdact)){e.stopImmediatePropagation();const j=S.all.find(x=>x.id===ta.dataset.id);if(!j)return;if(!canEdit()){viewWarn();return}
    if(ta.dataset.tdact==="pick")calPick(j);else{j.emptyAt=TODAY();logH(j,{kind:"note",note:"Đã trả rỗng "+dmy(j.emptyAt)});queueSave(j);renderAll(true);toast("Đã ghi trả rỗng "+j.code)}}},true);
