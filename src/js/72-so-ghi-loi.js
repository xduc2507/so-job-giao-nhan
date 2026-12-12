/* ---------- Sổ ghi lỗi (12/2026) ----------
   Lỗi JS trên máy nào (bắt ở đầu trang, hàm sjErr) cũng được gửi vào meta/loi khi đã đăng nhập.
   Chủ sổ xem ở Cài đặt → Lỗi trên máy mọi người. Chỉ ghi: giờ, người, loại máy, bản app, tab, sổ chung / riêng,
   dòng lỗi. Không ghi nội dung lô hàng. Cùng một lỗi trên một máy chỉ gửi một lần trong 24 giờ.
   Nhân viên Chỉ xem không có quyền ghi meta: lỗi của họ bỏ qua. */
const ERR_DOC="meta/loi",ERR_MAX=30;
function errDev(){const u=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1);
  let d=/iPhone/.test(u)?"iPhone":ios?"iPad":/Android/.test(u)?"Android":/Windows/.test(u)?"Windows":/Macintosh/.test(u)?"Mac":"Máy khác";
  const os=u.match(/OS (\d+)[_.](\d+)/),an=u.match(/Android (\d+)/);if(ios&&os)d+=" iOS "+os[1]+"."+os[2];else if(an)d+=" "+an[1];
  let st=false;try{st=!!navigator.standalone||matchMedia("(display-mode: standalone)").matches}catch(e){}
  const br=/EdgA?\//.test(u)?"Edge":/CriOS|Chrome\//.test(u)?"Chrome":/FxiOS|Firefox/.test(u)?"Firefox":/Safari/.test(u)?"Safari":"";
  return d+(st?" · app ở màn hình chính":br?" · "+br:"")}
let errBusy=false;
window.sjErrFlush=async()=>{
  if(errBusy||!db||!me()||!team())return;
  let q=[];try{q=JSON.parse(localStorage.getItem("sojob.errq")||"[]")}catch(e){}
  if(!q.length)return;
  errBusy=true;let sent={};try{sent=JSON.parse(localStorage.getItem("sojob.errsent")||"{}")}catch(e){}
  const now=Date.now(),add={},dev=errDev();for(const k in sent)if(now-sent[k]>864e5)delete sent[k];
  q.forEach(x=>{const h=String(x.m).slice(0,90)+"|"+x.w;if(sent[h])return;sent[h]=now;
    add["e"+x.t+Math.random().toString(36).slice(2,6)]={t:x.t,m:x.m,w:x.w,s:x.s||"",view:x.view||"",so:x.so||"",ver:APP_VER,dev,who:window.SOJOB_USER||"",mail:me(),ua:navigator.userAgent.slice(0,220)}});
  const done=()=>{try{localStorage.removeItem("sojob.errq");localStorage.setItem("sojob.errsent",JSON.stringify(sent))}catch(e){}};
  try{if(Object.keys(add).length)await db.doc(ERR_DOC).set({e:add},{merge:true});done()}
  catch(e){if(/permission/i.test(String(e&&(e.code||e.message))))done()} // Chỉ xem: không ghi được, bỏ
  errBusy=false};
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(()=>window.sjErrFlush(),3000)});

function errTab(v){const b=v&&document.querySelector(`.tabs button[data-view="${v}"]`);return (b&&b.textContent.replace(/\s+/g," ").trim().replace(/\s*\d+\+?$/,""))||({board:"Quy trình",today:"Hôm nay",team:"Chat chung",archive:"Lưu trữ",vv:"Việc vặt",tpl:"Mẫu"})[v]||v||"lúc mở app"}
const errWhen=t=>{const d=new Date(t),n=new Date();return d.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"})+(d.toDateString()===n.toDateString()?" hôm nay":" "+d.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"}))};
/* Cài đặt → Lỗi trên máy mọi người (chủ sổ) */
window.sojobErrs=async el=>{
  if(!db){el.textContent="Chưa xem được.";return}
  el.innerHTML=`<span class="spin"></span> Đang tải…`;
  let E={};try{const s=await db.doc(ERR_DOC).get();E=(s.exists&&(s.data()||{}).e)||{}}catch(e){el.textContent="Chưa đọc được sổ lỗi.";return}
  const L=Object.entries(E).map(([k,v])=>Object.assign({k},v)).sort((a,b)=>(b.t||0)-(a.t||0)),R=L.slice(0,ERR_MAX);
  if(L.length>ERR_MAX){const keep={};R.forEach(x=>{const {k,...v}=x;keep[k]=v});db.doc(ERR_DOC).set({e:keep}).catch(()=>{})} // giữ 30 lỗi mới nhất
  if(!R.length){el.innerHTML=`<div class="hl-row ok"><i class="hl-dot"></i><div><b>Chưa có lỗi nào</b><span>Máy nào gặp lỗi, app tự ghi vào đây: giờ, người, loại máy, tab, dòng lỗi. Không ghi nội dung lô hàng.</span></div></div>`;return}
  const wk=R.filter(x=>Date.now()-x.t<7*864e5).length;
  el.innerHTML=`<p class="er-sum">${wk?`${wk} lỗi trong 7 ngày qua.`:"Không có lỗi mới trong 7 ngày qua."} Bấm một dòng để xem chi tiết.</p>`+
    R.map(x=>`<details class="er-row${Date.now()-x.t<7*864e5?" new":""}"><summary><i class="hl-dot"></i><span class="er-h"><b>${esc(errWhen(x.t))} · ${esc(x.who||x.mail||"?")}</b><span>${esc(x.dev||"")} · tab ${esc(errTab(x.view))}${x.so==="riêng"?" · Việc riêng":""} · bản ${esc(x.ver||"?")}</span><span class="er-m">${esc(x.m||"")}</span></span></summary><pre>${esc([x.w,x.s,x.ua].filter(Boolean).join("\n"))}</pre></details>`).join("")+
    `<div class="er-act"><button type="button" class="ghost sm" id="erCopy">Chép để gửi Claude</button><button type="button" class="ghost sm danger" id="erClr">Xoá hết</button></div>`;
  el.querySelector("#erCopy").onclick=()=>copy(R.map(x=>[errWhen(x.t),x.who||x.mail,x.dev,"tab "+errTab(x.view)+(x.so==="riêng"?" (Việc riêng)":""),"bản "+x.ver,x.m,x.w,(x.s||"").split("\n").slice(0,4).join(" | "),x.ua].join(" · ")).join("\n\n"));
  el.querySelector("#erClr").onclick=async()=>{if(!confirm("Xoá hết "+L.length+" lỗi đã ghi?"))return;try{await db.doc(ERR_DOC).set({e:{}});toast("Đã xoá sổ lỗi.");window.sojobErrs(el)}catch(e){toast("Chưa xoá được: "+(e.message||e))}}};

/* ---------- Không bao giờ để màn trắng (12/2026) ----------
   Tab nào vẽ lỗi thì hiện khung báo lỗi ngay trong tab, ghi vào sổ lỗi; các tab khác vẫn dùng được. */
function viewFail(e,where){
  try{sjErr(e&&e.message||e,where||"hiện tab "+(S.view||""),e&&e.stack)}catch(x){}
  const el=$("#content");if(!el)return;el.dataset.v="fail";
  el.innerHTML=`<div class="vfail" role="alert"><b>Tab ${esc(errTab(S.view))} gặp lỗi khi hiện</b><p>Lỗi đã được ghi lại để sửa. Các tab khác vẫn dùng được.</p><div class="vf-act"><button type="button" class="primary" data-vfail="reload">Tải lại app</button><button type="button" class="ghost" data-vfail="other">Sang tab khác</button></div></div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-vfail]");if(!b)return;
  if(b.dataset.vfail==="reload"){location.reload();return}
  const t=[...document.querySelectorAll(".tabs button[data-view]")].find(x=>x.offsetWidth&&!x.hidden&&x.dataset.view!==S.view);
  if(t)t.click();else location.reload()});
