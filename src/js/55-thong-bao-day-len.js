/* ---------- Thông báo đẩy lên điện thoại (Firebase Cloud Messaging) ---------- */
const PUSH_VAPID="BDjnLQYfQlgYjKmNbQuWvJDTPkMbaDsZCtSg9RuxcAEcWFJy6IuQzD_gUbWKg1jU1QjFVatUImRx1CLgYCLY0RM"; // khoá công khai Web Push trong Firebase Console → Cloud Messaging
const PUSH_URL="https://script.google.com/macros/s/AKfycbx-FOdffH6f0eEgM5IDNO7NavUe72wHahRBErwehN2zNTIxETteaUxGrhq0YkrvqS5Pbw/exec"; // Apps Script "So Job - Thong bao" (tools/thong-bao-chat.gs)
let PUSH_ON=false;
const isIOS=/iPhone|iPad|iPod/i.test(navigator.userAgent),isStandalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
function bellPaint(){const b=$("#btnBell");if(!b)return;b.hidden=!team();
  const on=!!(window.Notification&&Notification.permission==="granted");b.innerHTML=on?svi("bell"):svi("belloff");
  b.title=on?(PUSH_ON?"Đã bật thông báo trên máy này (kể cả khi tắt app)":"Đã bật thông báo khi app đang mở"):"Bật thông báo tin nhắn trên máy này";b.classList.toggle("on",on)}
const loadSdk=src=>new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();const sc=document.createElement("script");sc.src=src;sc.onload=res;sc.onerror=()=>rej(new Error("Không tải được "+src));document.head.appendChild(sc)});
async function pushSetup(){
  if(!PUSH_VAPID||!window.firebase||!navigator.serviceWorker||!db||!me()){pushDiag("precheck",[!PUSH_VAPID&&"vapid",!window.firebase&&"firebase",!navigator.serviceWorker&&"sw",!db&&"db",!me()&&"me"].filter(Boolean).join(","));return false}
  pushDiag("sw-register");const reg=await withTimeout(navigator.serviceWorker.register("sw.js"),15000,"đăng ký service worker");
  pushDiag("sw-ready");await withTimeout(navigator.serviceWorker.ready,15000,"chờ service worker");
  pushDiag("sdk");await withTimeout(loadSdk("https://www.gstatic.com/firebasejs/"+firebase.SDK_VERSION+"/firebase-messaging-compat.js"),15000,"tải thư viện thông báo");
  if(firebase.messaging.isSupported&&!(await firebase.messaging.isSupported())){pushDiag("fcm-unsupported");return false}
  pushDiag("token");const tok=await withTimeout(firebase.messaging().getToken({vapidKey:PUSH_VAPID,serviceWorkerRegistration:reg}),20000,"lấy mã máy");
  if(!tok)return false;
  const oldTok=localStorage.getItem("sojob.pushTok");
  {await db.collection("push").doc(me()).set({tokens:firebase.firestore.FieldValue.arrayUnion(tok),at:Date.now()},{merge:true});
    if(oldTok&&oldTok!==tok)try{await db.collection("push").doc(me()).update({tokens:firebase.firestore.FieldValue.arrayRemove(oldTok)})}catch(e){}
    try{localStorage.setItem("sojob.pushTok",tok)}catch(e){}}
  pushFg(reg);PUSH_ON=true;bellPaint();return true}
/* 15/12/2026: app đang mở trên màn hình thì Firebase đưa thông báo vào trang chứ không tự hiện → trước đây bị nuốt mất
   (thông quan, luồng, nhắc 8h… không bao giờ hiện khi để Sổ mở trên máy tính). Giờ tự hiện thông báo hệ thống + toast trong app. */
let pushFgOn=false;
function pushFg(reg){if(pushFgOn)return;pushFgOn=true;
  try{firebase.messaging().onMessage(p=>{const n=p.notification||{},d=p.data||{},t=n.title||"Theo dõi làm hàng",b=n.body||"";
    try{reg.showNotification(t,{body:b,icon:"icon-192.png",badge:"icon-192.png",tag:d.job?"job-"+d.job:"sojob-"+Date.now(),renotify:true,data:{FCM_MSG:{data:d}}})}catch(e){}
    try{nBeep()}catch(e){}
    try{toast(t+(b?" · "+b.split("\n").pop().slice(0,90):""),d.job?{act:"Mở",fn:()=>openJobAny(d.job)}:{})}catch(e){toast(t)}
    try{nbellPaint()}catch(e){}})}catch(e){pushFgOn=false}}
async function bellClick(){
  if(!window.Notification){toast(isIOS&&!isStandalone?"Trên iPhone: bấm nút Chia sẻ (ô vuông có mũi tên) → “Thêm vào MH chính”, rồi mở app Làm hàng FDI từ biểu tượng ngoài màn hình và bấm 🔕 lần nữa.":"Trình duyệt này không hỗ trợ thông báo.");return}
  if(Notification.permission==="denied"){toast("Thông báo đang bị chặn. Mở cài đặt trang web của trình duyệt, cho phép Thông báo rồi bấm lại.");return}
  if(Notification.permission!=="granted"&&await Notification.requestPermission()!=="granted"){bellPaint();return}
  bellPaint();
  try{const ok=await pushSetup();toast(ok?"Đã bật thông báo trên máy này. Có tin nhắn mới là máy báo, kể cả khi tắt app.":"Đã bật thông báo khi app đang mở.")}
  catch(e){toast("Đã bật thông báo khi app đang mở. Chưa đăng ký được thông báo khi tắt app: "+(e.message||e))}
}
async function pushPing(j){if(!PUSH_URL||(boss()&&isMine(j)))return;pushBeacon({job:j.id,token:await pingTok()})}
// Thông báo luôn bật: trình duyệt chỉ cho hỏi quyền khi người dùng chạm / bấm, nên hỏi ở lần chạm đầu tiên sau khi mở sổ
/* Icon (bộ icon trong skill design-taste-frontend: lucide ISC, vscode-icons MIT) */
const FA={copy:"fa-copy ic-blue",doc:"fa-file-text-o",xlsx:"fa-file-excel-o ic-add",print:"fa-print ic-blue",up:"fa-upload ic-blue",down:"fa-download ic-blue",
  add:"fa-plus ic-add",send:"fa-send ic-blue",search:"fa-search",barcode:"fa-barcode",del:"fa-remove ic-del",next:"fa-arrow-right",fail:"fa-ban ic-del",clip:"fa-paperclip ic-blue",
  chat:"fa-comments",board:"fa-columns",list:"fa-list",team:"fa-building",lock:"fa-lock",bell:"fa-bell",refresh:"fa-refresh ic-add",check:"fa-check ic-blue",close:"fa-times"};
// một bộ icon: tên nào có trong SVI (24-icon.js) thì vẽ bằng svi(), giữ lớp ic-fa / màu cũ để CSS cũ (cỡ, màu) vẫn áp; còn lại tạm dùng mặt nạ fa-*
// hiệu ứng icon kiểu SF Symbols (nảy / lắc / vẽ nét): gắn lớp rồi gỡ sau khi chạy xong
const symFx=(el,c)=>{if(!el)return;el.classList.remove(c);void el.getBoundingClientRect();el.classList.add(c);setTimeout(()=>el.classList.remove(c),700)};
const FA2S={copy:"copy",doc:"file",search:"search",next:"right",clip:"clip",chat:"chat",lock:"lock",bell:"bell",refresh:"refresh",del:"xc",close:"xc",check:"ok",fail:"stop"};
const ic=n=>{const s=FA2S[n];if(s&&SVI[s])return svi(s,"ic-fa "+((FA[n]||"").match(/ic-[a-z]+/)||[""])[0]);return FA[n]?`<i class="fa ${FA[n]} ic-fa" aria-hidden="true"></i>`:""};
const APP_VER="2026-12-28j";
let notifyBusy=false;const diagSent=new Set();
const withTimeout=(p,ms,stage)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error("kẹt ở bước "+stage+" quá "+ms/1000+" giây")),ms))]);
function pushDiag(stage,err){ // ghi lý do lên máy chủ để kiểm tra từ xa (mỗi lý do 1 lần / phiên)
  if(!db||!me()||diagSent.has(stage))return;diagSent.add(stage);
  const d={stage,ver:APP_VER,err:String((err&&(err.code||err.message))||err||"").slice(0,200),perm:window.Notification?Notification.permission:"none",
    sw:!!navigator.serviceWorker,standalone:isStandalone,ua:navigator.userAgent.slice(0,160),at:Date.now()};
  try{db.collection("push").doc(me()).set({diag:d},{merge:true}).catch(()=>{})}catch(e){}
}
function notifyHint(t,k){try{if(localStorage.getItem(k))return}catch(e){}
  const m=$("#main");if(!m||document.getElementById("nhint"))return;
  m.insertAdjacentHTML("afterbegin",`<div id="nhint" class="nhint" role="status"><i class="fa fa-bell-slash" aria-hidden="true"></i><span>${esc(t)}</span><button type="button" class="ghost sm" data-nhx="${esc(k)}" aria-label="Đóng, không hiện lại">${gl("x")}</button></div>`)}
document.addEventListener("click",e=>{const x=e.target.closest("[data-nhx]");if(!x)return;try{localStorage.setItem(x.dataset.nhx,"1")}catch(er){}document.getElementById("nhint")?.remove()});
let pushLast=0;
// Đăng ký máy nhận thông báo. Hỏng (chưa đăng nhập xong, mạng chậm…) thì mở khoá để lần chạm sau / lần mở app sau thử lại, không kẹt cả phiên
function pushGo(quiet){pushLast=Date.now();return pushSetup().then(ok=>{if(ok){pushDiag("ok");try{localStorage.setItem("sojob.pushAt",String(Date.now()))}catch(e){}}else{pushDiag("no-token");notifyBusy=false}})
  .catch(e=>{pushDiag("setup",e);notifyBusy=false;if(!quiet)toast("Chưa bật được thông báo trên máy này: "+(e.message||e.code||e))})}
// Thông báo luôn bật: trình duyệt (nhất là Safari iPhone) chỉ cho hỏi quyền trong lúc người dùng BẤM, nên hỏi ở lần bấm đầu tiên
function autoNotify(){
  if(notifyBusy||PUSH_ON||!team()||!S.loaded||!db||!me()||Date.now()-pushLast<60000)return;
  if(!window.Notification||!navigator.serviceWorker){notifyBusy=true;pushDiag("unsupported");
    if(isIOS&&!isStandalone)notifyHint("Để nhận thông báo trên iPhone: bấm Chia sẻ → “Thêm vào MH chính”, rồi mở app Làm hàng FDI từ biểu tượng ngoài màn hình.","sojob.iosHint");return}
  if(Notification.permission==="denied"){notifyBusy=true;pushDiag("denied");notifyHint("Thông báo đang bị chặn trên máy này. Vào Cài đặt → Thông báo → Làm hàng FDI (hoặc cài đặt trang web của trình duyệt), cho phép Thông báo.","sojob.denyHint");return}
  notifyBusy=true;
  if(Notification.permission==="granted"){pushGo();return}
  pushDiag("ask");let req;try{req=Notification.requestPermission()}catch(e){notifyBusy=false;pushDiag("ask-throw",e);return}
  Promise.resolve(req).then(p=>{if(p==="granted")pushGo();else{notifyBusy=false;pushDiag("ask:"+p)}});
}
["click","touchend","keydown"].forEach(ev=>document.addEventListener(ev,autoNotify,{capture:true,passive:true}));
// Bản mới (28/12/2026): hỏi file nhỏ ban.json (build.py ghi số bản), khác bản đang chạy mới tải trang về.
// Vừa mở app chưa chạm vào gì thì tự tải lại; đang dùng thì chỉ hiện nút, người dùng bấm mới tải lại (trước đây tự tải lại sau 0,8 giây, mất chữ đang gõ).
let updChecking=false,updAt=0,updCham=false;
["pointerdown","keydown"].forEach(t=>addEventListener(t,()=>updCham=true,{capture:true,once:true}));
async function checkUpdate(){
  if(updChecking||$("#banmoi")||Date.now()-updAt<60000||!/^https?:/.test(location.protocol)||/localhost|127\.0\.0\.1/.test(location.hostname))return;updChecking=true;updAt=Date.now();
  try{const r=await fetch("ban.json?v="+Date.now(),{cache:"no-store"});if(!r.ok)return;const v=(await r.json()).v;if(!v||v===APP_VER)return;
    const m=/APP_VER="([^"]+)"/.exec(await(await fetch(location.pathname,{cache:"reload"})).text()); // trang thật đã đổi chưa; tải luôn vào bộ nhớ đệm để lúc bấm mở nhanh
    if(!m||m[1]===APP_VER)return;
    let last="";try{last=sessionStorage.getItem("sojob.updBan")||""}catch(e){}
    if(!updCham&&!S.sel&&last!==m[1]&&!PEND.size){try{sessionStorage.setItem("sojob.updBan",m[1])}catch(e){}location.reload();return}
    const b=Object.assign(document.createElement("button"),{id:"banmoi",type:"button",textContent:"Có bản mới, bấm để cập nhật"});
    b.onclick=()=>{b.disabled=true;b.textContent="Đang cập nhật…";flushSaves();setTimeout(()=>location.reload(),150);setTimeout(()=>{b.disabled=false;b.textContent="Có bản mới, bấm để cập nhật"},8000)};
    document.body.appendChild(b)}
  catch(e){}finally{updChecking=false}}
setTimeout(checkUpdate,4000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkUpdate()});
(function openMark(n){if(team()&&S.loaded&&db&&me()){pushDiag("open");return}if(n<60)setTimeout(()=>openMark(n+1),1000)})(0);
// Mở app: chờ đăng nhập + tải sổ xong (điện thoại có khi mất vài giây) rồi mới đăng ký lại mã máy (mã cũ bị Google thu hồi thì máy chủ đã xoá, phải đăng ký lại mới nhận được)
(function pushBoot(n){if(PUSH_ON||notifyBusy)return;
  if(team()&&S.loaded&&db&&me()){if(window.Notification&&Notification.permission==="granted"){notifyBusy=true;pushGo(true)}return}
  if(n<120)setTimeout(()=>pushBoot(n+1),1000)})(0);
// App để chạy nền lâu (iPhone giữ app cả ngày): quay lại thì làm mới mã máy, tối đa 6 giờ một lần
document.addEventListener("visibilitychange",()=>{if(document.hidden||notifyBusy||!team()||!S.loaded||!db||!me()||!window.Notification||Notification.permission!=="granted")return;
  let at=0;try{at=+localStorage.getItem("sojob.pushAt")||0}catch(e){}if(Date.now()-at<6*3600e3)return;notifyBusy=true;PUSH_ON=false;pushGo(true)});

/* ===================== OneDrive cá nhân — CHỈ Việc riêng của chủ sổ =====================
   - Đăng nhập Microsoft ngay trên trình duyệt của chủ sổ (OAuth PKCE, không có mật khẩu ứng dụng).
     Mã đăng nhập chỉ nằm trên máy này (localStorage), KHÔNG lưu lên Firebase / máy chủ → nhân viên không chạm được.
   - Cây thư mục: [gốc] / FWD / Khách hàng / Lô hàng. Job riêng tự gắn với thư mục lô (tìm theo FWD + tên khách,
     lô có mã job / B/L / số tờ khai trong tên; chưa có thì tạo "R… - tên lô").
   - Job chỉ lưu đường dẫn thư mục (j.od); tệp thật nằm trên OneDrive, không giới hạn 1 MB. */
const OD_CLIENT="75e45cab-7c6e-4ac4-a1d0-9797e376b79d"; // mã ứng dụng (Application / client ID) đăng ký trên Microsoft Entra — công khai, không phải mật khẩu
const OD_AUTH="https://login.microsoftonline.com/consumers/oauth2/v2.0",OD_SCOPE="Files.ReadWrite offline_access User.Read",OD_G="https://graph.microsoft.com/v1.0";
const OD={tok:null,exp:0,rt:null,root:null,cid:"",acct:"",cache:{},tried:new Set(),busy:false,srv:null,linked:false};
const odKey=()=>"sojob.od."+(me()||"x");
function odLoad(){try{const o=JSON.parse(localStorage.getItem(odKey())||"{}");OD.rt=o.rt||null;OD.root=o.root||null;OD.cid=OD_CLIENT;OD.acct=o.acct||""}catch(e){OD.cid=OD_CLIENT}}
function odSave(){try{localStorage.setItem(odKey(),JSON.stringify({rt:OD.srv?null:OD.rt,root:OD.root,acct:OD.acct}))}catch(e){}}
/* máy chủ giữ phiên OneDrive (khi đã cài OD_SECRET): đăng nhập 1 lần cho mọi máy của chủ sổ, phiên tự gia hạn, thư mục gốc dùng chung.
   Máy chủ chưa có OD_SECRET thì dùng cách cũ: phiên giữ trên từng máy (Microsoft chỉ cho sống 24 giờ). */
async function odSrv(q){const u=window.firebase&&firebase.auth().currentUser;if(!u)throw new Error("Chưa đăng nhập Sổ.");
  const r=await fetch(PUSH_URL,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({od:q,token:await u.getIdToken()})});return r.json()}
function odTake(o){o=o||{};if(o.code==="nosecret"){OD.srv=false;return o}if(!o.ok)return o;
  OD.srv=true;OD.linked=!!o.linked;OD.rt=null;
  if(o.root)OD.root=o.root;else if(o.linked&&OD.root)odSrv({op:"root",root:OD.root}).catch(()=>{}); // thư mục gốc đã chọn trên máy này: đưa lên máy chủ
  if(o.acct!=null)OD.acct=o.acct||"";
  if(o.tok){OD.tok=o.tok;OD.exp=Math.min(o.exp||0,Date.now()+50*60000)}else if(!o.linked)OD.tok=null;
  odSave();return o}
let odSyncP=null,odSyncAt=0;
function odSync(force){if(odSyncP&&(!force||Date.now()-odSyncAt<5000))return odSyncP;odSyncAt=Date.now();
  odSyncP=odSrv({op:"tok"}).then(odTake).catch(e=>{if(OD.srv===null)OD.srv=false;return {ok:false,msg:e.message||String(e)}});return odSyncP}
let odLoaded=false;const odInit=()=>{if(!odLoaded&&me()){odLoaded=true;odLoad();odSync().then(()=>{if(S.view==="od")renderMain()})}};
const odOn=()=>false; // 12/2026: chủ sổ bỏ OneDrive ở Việc riêng (không còn cần). Mã giữ lại; bật lại: boss()&&(!spaceOn()||SPACE==="mine")
const odJob=j=>!!j&&odOn()&&isMine(j);
const odReady=()=>{odInit();return OD.srv?OD.linked:OD.srv===false&&!!(OD.rt||OD.tok)};
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const odRedirect=()=>location.origin+location.pathname.replace(/[^/]*$/,"")+(OD.srv?"od-web.html":"od-auth.html");
/* app cài trên màn hình chính (iPhone/iPad): cửa sổ bật lên không dùng được (bị chặn, hoặc mở ra Safari riêng không chung bộ nhớ),
   nên chuyển hẳn sang trang đăng nhập Microsoft rồi quay về app; odResume() đổi mã lấy phiên khi app mở lại */
const odStandalone=()=>{try{return !!(navigator.standalone||matchMedia("(display-mode: standalone)").matches)}catch(e){return false}};
async function odLogin(){odInit();
  const w=odStandalone()?null:open("about:blank","odlogin","width=500,height=680"); // mở ngay lúc bấm, trước mọi await, để Safari không chặn
  try{await odSync(true)}catch(e){}
  const srv=!!OD.srv,ru=odRedirect();
  const ver=b64u(crypto.getRandomValues(new Uint8Array(32))),ch=b64u(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ver))),st=b64u(crypto.getRandomValues(new Uint8Array(16)));
  try{localStorage.removeItem("sojob.odcb")}catch(e){}
  const url=OD_AUTH+"/authorize?"+new URLSearchParams({client_id:OD_CLIENT,response_type:"code",redirect_uri:ru,scope:OD_SCOPE,code_challenge:ch,code_challenge_method:"S256",state:st,prompt:"select_account"});
  if(!w){try{localStorage.setItem("sojob.odpkce",JSON.stringify({ver,st,srv,ru,at:Date.now()}))}catch(e){throw new Error("Máy không cho lưu tạm để đăng nhập, thử lại.")}
    location.href=url;return new Promise(()=>{})} // rời trang sang Microsoft; đăng nhập xong trang quay về đưa về app
  w.location.href=url;
  const q=await new Promise((res,rej)=>{let closedAt=0;const t=setInterval(()=>{let h="";try{h=w.location.href}catch(e){}
      let cb=null;try{cb=JSON.parse(localStorage.getItem("sojob.odcb")||"null")}catch(e){}
      if(cb&&cb.q){clearInterval(t);try{localStorage.removeItem("sojob.odcb");w.close()}catch(e){}return res(new URLSearchParams(cb.q))}
      if(h&&h.indexOf(ru)===0){clearInterval(t);try{w.close()}catch(e){}return res(new URL(h).searchParams)}
      if(w.closed){closedAt=closedAt||Date.now();if(Date.now()-closedAt>2500){clearInterval(t);rej(new Error("Đã đóng cửa sổ đăng nhập."))}}},350)});
  if(q.get("state")!==st)throw new Error("Đăng nhập không hợp lệ (sai mã trạng thái), thử lại.");
  if(!q.get("code"))throw new Error(q.get("error_description")||q.get("error")||"Không đăng nhập được.");
  await odFinish(q.get("code"),ver,ru,srv)}
async function odFinish(code,ver,ru,srv){
  if(srv){const o=odTake(await odSrv({op:"code",code,redirect:ru,ver}));if(!o.ok)throw new Error(o.msg||"Máy chủ chưa nối được OneDrive.");if(!o.linked)throw new Error("Chưa nối được OneDrive, thử lại.");return}
  await odToken({grant_type:"authorization_code",code,redirect_uri:ru,code_verifier:ver});
  try{const u=await odApi("/me?$select=displayName,mail,userPrincipalName");OD.acct=u.mail||u.userPrincipalName||u.displayName||"";odSave()}catch(e){}}
async function odResume(){let p=null,cb=null;try{p=JSON.parse(localStorage.getItem("sojob.odpkce")||"null");cb=JSON.parse(localStorage.getItem("sojob.odcb")||"null")}catch(e){}
  if(!p||!cb||!cb.q)return false;try{localStorage.removeItem("sojob.odpkce");localStorage.removeItem("sojob.odcb")}catch(e){}
  if(Date.now()-p.at>20*60000)return toast("Phiên đăng nhập OneDrive đã quá hạn, bấm Đăng nhập lại."),false;
  const q=new URLSearchParams(cb.q);if(q.get("state")!==p.st)return toast("Đăng nhập OneDrive không hợp lệ, thử lại."),false;
  if(!q.get("code"))return toast(q.get("error_description")||q.get("error")||"Chưa đăng nhập được OneDrive."),false;
  odInit();if(p.srv)OD.srv=true;await odFinish(q.get("code"),p.ver,p.ru||odRedirect(),!!p.srv);
  toast("Đã nối OneDrive"+(OD.acct?": "+OD.acct:"")+".");
  if(odOn()){if(spaceOn()&&SPACE!=="mine"&&typeof setSpace==="function")await setSpace("mine");S.odPick=null;S.odPath=null;S.view="od";S.sel=null;renderAll(true)}
  return true}
{let n=0;const t=setInterval(()=>{if(++n>60)return clearInterval(t);if(!me()||!S.all)return;clearInterval(t);if(boss())odResume().catch(e=>toast("OneDrive: "+(e.message||e)))},1000)}
async function odToken(p){
  const r=await fetch(OD_AUTH+"/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(Object.assign({client_id:OD_CLIENT,scope:OD_SCOPE},p))});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok||!j.access_token){if(p.grant_type==="refresh_token"){OD.rt=null;odSave()}throw new Error(j.error_description||j.error||("Đăng nhập lỗi "+r.status))}
  OD.tok=j.access_token;OD.exp=Date.now()+((j.expires_in||3600)-120)*1000;if(j.refresh_token)OD.rt=j.refresh_token;odSave();return OD.tok}
async function odTok(){odInit();if(OD.tok&&Date.now()<OD.exp)return OD.tok;
  if(OD.srv!==false){await odSync(true);if(OD.srv){if(OD.linked&&OD.tok)return OD.tok;throw Object.assign(new Error("Chưa nối OneDrive hoặc phiên đã hết, bấm Đăng nhập OneDrive."),{login:true})}}
  if(OD.rt){try{return await odToken({grant_type:"refresh_token",refresh_token:OD.rt})}catch(e){}}
  throw Object.assign(new Error("Phiên OneDrive đã hết, bấm Đăng nhập OneDrive lại."),{login:true})}
async function odApi(path,opt={}){const t=await odTok();
  const r=await fetch(/^https:/.test(path)?path:OD_G+path,Object.assign({},opt,{headers:Object.assign({Authorization:"Bearer "+t},opt.headers||{})}));
  if(r.status===401){OD.tok=null}
  if(!r.ok){let m="";try{m=(await r.json()).error.message}catch(e){}throw Object.assign(new Error(m||("OneDrive lỗi "+r.status)),{status:r.status})}
  return r.status===204?null:r.json()}
const odSafe=s=>String(s||"").replace(/["*:<>?\/\\|#%]/g," ").replace(/\s+/g," ").trim().replace(/[. ]+$/,"").slice(0,110)||"Thu muc";
const odSEL="$select=id,name,folder,file,size,webUrl,lastModifiedDateTime&$top=999";
async function odKids(id,fresh){const c=OD.cache[id];if(!fresh&&c&&Date.now()-c.at<5*60000)return c.L;
  let L=[],u=`/me/drive/items/${encodeURIComponent(id)}/children?${odSEL}`;while(u){const r=await odApi(u);L=L.concat(r.value||[]);u=r["@odata.nextLink"]||null}
  L.sort((a,b)=>(!!b.folder-!!a.folder)||a.name.localeCompare(b.name,"vi",{numeric:true}));OD.cache[id]={at:Date.now(),L};return L}
async function odMkdir(parentId,name){const r=await odApi(`/me/drive/items/${encodeURIComponent(parentId)}/children`,{method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({name:odSafe(name),folder:{},"@microsoft.graph.conflictBehavior":"rename"})});delete OD.cache[parentId];return r}
async function odUpload(parentId,f){const nm=encodeURIComponent(odSafe(f.name).replace(/ (?=\.[^.]+$)/,""));
  if(f.size<=4*1024*1024){const r=await odApi(`/me/drive/items/${encodeURIComponent(parentId)}:/${nm}:/content?@microsoft.graph.conflictBehavior=rename`,{method:"PUT",headers:{"Content-Type":f.type||"application/octet-stream"},body:f});delete OD.cache[parentId];return r}
  const s=await odApi(`/me/drive/items/${encodeURIComponent(parentId)}:/${nm}:/createUploadSession`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({item:{"@microsoft.graph.conflictBehavior":"rename"}})});
  const CH=327680*10;let r=null;for(let o=0;o<f.size;o+=CH){const e=Math.min(f.size,o+CH);r=await fetch(s.uploadUrl,{method:"PUT",headers:{"Content-Range":`bytes ${o}-${e-1}/${f.size}`},body:f.slice(o,e)});if(!r.ok)throw new Error("Tải lên lỗi "+r.status)}
  delete OD.cache[parentId];return r.json()}
/* so tên thư mục với tên FWD / khách: bỏ dấu, bỏ "công ty, TNHH, Co., Ltd…" */
const odN=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d")
  .replace(/\b(cong ty|cty|tnhh|mtv|co|ltd|jsc|corp|corporation|company|inc|limited|viet ?nam|vn|chi nhanh|cn|tm|dv|xnk|sx|thuong mai|dich vu|xuat nhap khau|san xuat|dau tu|logistics?)\b/g," ").replace(/[^a-z0-9]+/g," ").trim();
function odScore(folder,name){const a=odN(folder),b=odN(name);if(!a||!b)return 0;if(a===b)return 1;
  if((" "+a+" ").includes(" "+b+" ")||(" "+b+" ").includes(" "+a+" "))return .92;
  const A=a.split(" ").filter(w=>w.length>1),B=b.split(" ").filter(w=>w.length>1);if(!A.length||!B.length)return 0;
  const hit=B.filter(w=>A.some(x=>x===w||(Math.min(x.length,w.length)>=3&&(x.startsWith(w)||w.startsWith(x))))).length;return hit/Math.max(A.length,B.length)*.88}
function odBest(L,name){let best=null,sc=0;for(const f of L)if(f.folder){const v=odScore(f.name,name);if(v>sc){sc=v;best=f}}return sc>=.5?{f:best,sc}:null}
const odShort=j=>String(j.title||"").replace(/^\s*\d{1,2}\/\d{1,2}(\/\d{2,4})?\s*-\s*/,"").slice(0,60)||j.company||"";
const odOpen=j=>j.status!=="Hoàn thành"&&j.status!=="Thất bại"&&!(typeof isArch==="function"&&isArch(j));
/* tìm (và nếu cần tạo) thư mục lô cho 1 job riêng */
async function odAuto(j,create){if(!OD.root)return {err:"root"};
  const fwds=(await odKids(OD.root.id)).filter(x=>x.folder);let fwd=j.fwd?(odBest(fwds,j.fwd)||{}).f||null:null,kh=null;
  if(fwd&&j.company)kh=(odBest(await odKids(fwd.id),j.company)||{}).f||null;
  if(!kh&&j.company){let bs=0;for(const f of fwds){const b=odBest(await odKids(f.id),j.company);if(b&&b.sc>bs){bs=b.sc;kh=b.f;fwd=f}}}
  if(!kh)return {fwd,kh:null};
  const keys=[j.code,j.bl,j.tkNo].map(x=>String(x||"").replace(/[^A-Za-z0-9]/g,"").toUpperCase()).filter(x=>x.length>=6);
  let lo=(await odKids(kh.id)).find(f=>f.folder&&keys.some(k=>f.name.replace(/[^A-Za-z0-9]/g,"").toUpperCase().includes(k)))||null;
  if(!lo&&create)lo=await odMkdir(kh.id,`${j.code} - ${odShort(j)}`);
  return {fwd,kh,lo}}
function odLink(j,r){j.od={id:r.lo.id,name:r.lo.name,url:r.lo.webUrl||"",path:[r.fwd&&r.fwd.name,r.kh&&r.kh.name,r.lo.name].filter(Boolean).join(" / "),
  kh:r.kh?{id:r.kh.id,name:r.kh.name}:null,fwd:r.fwd?{id:r.fwd.id,name:r.fwd.name}:null,at:Date.now()};queueSave(j)}
/* ---------- mục "Thư mục OneDrive" trong phiếu job riêng ---------- */
function odSecHtml(j){return `<div class="sec od-sec" id="odSec"><h3 style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${svi("folder")}Thư mục OneDrive<span class="srcadd">${j.od?`<button class="ghost sm" data-act="cloudUp">${svi("clip")}Tải tệp lên</button><button class="ghost sm" data-act="cloudPick">Đổi thư mục</button>`:""}</span></h3><div class="od-body" id="odBody"><p class="muted" style="margin:0">Đang mở…</p></div></div>`}
async function odFill(el,j){const b=el.querySelector("#odBody");if(!b||!odJob(j))return;const id=j.id;
  const np=Array.isArray(j.odPending)?j.odPending.length:0,pend=np?`<p class="od-pend">${svi("clip")}${np} tệp gửi qua Zalo đang chờ lưu vào thư mục lô${odReady()&&OD.root?"…":" (nối OneDrive và chọn thư mục gốc để Sổ tự lưu)"}</p>`:"";
  const put=h=>{const x=document.querySelector("#odBody");if(x&&S.sel===id)x.innerHTML=pend+h};
  if(np&&odReady()&&OD.root&&!odSweeping&&!OD.ztFail.has(id)){odSweep().catch(()=>{});return put(`<p class="muted" style="margin:0">Đang tạo thư mục và lưu tệp…</p>`)}
  if(!odReady())return put(`<p class="muted" style="margin:0">Chưa nối OneDrive. <button class="ghost sm" data-act="cloudTab">Mở tab OneDrive để nối</button></p>`);
  try{
    if(!j.od){
      if(j.odSkip)return put(`<p class="muted" style="margin:0">Job này không cần thư mục OneDrive (khách tự khai, chỉ trình tờ khai). <button class="ghost sm" data-act="cloudUnskip">Cần thư mục</button></p>`);
      if(!OD.root)return put(`<p class="muted" style="margin:0">Chưa chọn thư mục gốc (chứa các FWD). <button class="ghost sm" data-act="cloudTab">Chọn trong tab OneDrive</button></p>`);
      if(OD.tried.has(id))return put(odMissHtml(j,OD.tried.r&&OD.tried.r[id]));
      OD.tried.add(id);put(`<p class="muted" style="margin:0">Đang tìm thư mục của ${esc(j.company||"khách")}…</p>`);
      const r=await odAuto(j,false);(OD.tried.r=OD.tried.r||{})[id]=r;
      if(r.lo){odLink(j,r);toast(`Đã gắn ${j.code} với thư mục OneDrive: ${j.od.path}`)}else return put(odMissHtml(j,r));
    }
    const L=await odKids(j.od.id);
    if(!j.mvAt&&svcOf(j)!=="VC"&&canEdit()){const f=L.find(x=>x.file&&MV_FILE.test(x.name||""));if(f){mvMark(j,true,{name:f.name,url:f.webUrl||""});toast(`${j.code}: thấy tệp ${f.name} trong thư mục lô, đã đánh dấu đã lấy mã vạch.`)}}
    put(`<div class="od-path">${svi("folder")}<a href="${esc(j.od.url)}" target="_blank" rel="noopener">${esc(j.od.path||j.od.name)}</a>${j.od.auto===false?"":""}<button class="ghost sm" data-act="cloudRefresh" title="Tải lại">${svi("refresh")}</button><button class="ghost sm danger" data-act="cloudUnlink">Bỏ gắn</button></div>`+
      (L.length?`<div class="od-files">${L.map(odRowHtml).join("")}</div>`:`<p class="muted" style="margin:6px 0 0">Thư mục trống. Kéo thả tệp vào đây hoặc bấm “Tải tệp lên”.</p>`));
  }catch(e){put(`<p class="muted" style="margin:0">${esc(e.message||String(e))} ${e.login?`<button class="ghost sm" data-act="cloudTab">Đăng nhập</button>`:""}</p>`)}}
function odMissHtml(j,r){r=r||{};
  const why=!j.company?"Job chưa có tên khách hàng / chủ hàng nên chưa tự tìm được thư mục.":r.kh?`Có thư mục khách “${esc(r.kh.name)}” nhưng chưa có thư mục lô.`:r.fwd?`Trong FWD “${esc(r.fwd.name)}” chưa thấy thư mục khách “${esc(j.company)}”.`:`Chưa thấy thư mục khách “${esc(j.company)}”${j.fwd?` (FWD “${esc(j.fwd)}”)`:""} trong OneDrive.`;
  return `<p class="muted" style="margin:0 0 6px">${why}</p><div class="lrow">${j.company?`<button class="primary sm" data-act="cloudMk">Tạo thư mục lô</button>`:""}<button class="ghost sm" data-act="cloudPick">Chọn thư mục…</button><button class="ghost sm" data-act="cloudSkip">Không cần thư mục</button><button class="ghost sm" data-act="cloudRetry">Tìm lại</button></div>`}
const odExt=n=>((/\.([a-z0-9]{1,5})$/i.exec(n||"")||[])[1]||"").toUpperCase();
const odSize=n=>n>=1048576?(n/1048576).toFixed(1)+" MB":n>=1024?Math.round(n/1024)+" KB":(n||0)+" B";
function odRowHtml(f){const d=f.lastModifiedDateTime?new Date(f.lastModifiedDateTime).toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"2-digit"}):"";
  if(f.folder){const jb=S.all.filter(j=>isMine(j)&&j.od&&(j.od.id===f.id||(j.od.kh&&j.od.kh.id===f.id)||(j.od.fwd&&j.od.fwd.id===f.id)));
    return `<button type="button" class="od-row fo" data-odgo="${esc(f.id)}" data-odname="${esc(f.name)}">${svi("folder")}<span class="nm">${esc(f.name)}</span>${jb.length?`<span class="od-jobs">${jb.slice(0,3).map(j=>`<i>${esc(j.code)}</i>`).join("")}${jb.length>3?`<i>+${jb.length-3}</i>`:""}</span>`:""}<small>${f.folder.childCount!=null?f.folder.childCount+" mục · ":""}${d}</small></button>`}
  return `<a class="od-row fi" href="${esc(f.webUrl||"#")}" target="_blank" rel="noopener"><b class="ext">${esc(odExt(f.name)||"TỆP")}</b><span class="nm">${esc(f.name)}</span><small>${odSize(f.size)} · ${d}</small></a>`}
const odInput=document.createElement("input");odInput.type="file";odInput.multiple=true;odInput.hidden=true;document.body.appendChild(odInput);
let odUpTo=null;
odInput.addEventListener("change",()=>{const fs=[...odInput.files];odInput.value="";if(odUpTo&&fs.length)odUpMany(odUpTo.id,fs,odUpTo.after)});
async function odUpMany(folderId,fs,after){let ok=0;const bad=[];toast(`Đang tải ${fs.length} tệp lên OneDrive…`);
  for(const f of fs){try{await odUpload(folderId,f);ok++}catch(e){bad.push(f.name+": "+(e.message||e))}}
  toast(ok?`Đã tải ${ok} tệp lên OneDrive.${bad.length?" Lỗi: "+bad.join("; "):""}`:"Chưa tải được: "+bad.join("; "));after&&after()}
async function odAct(a,j,b){
  if(a==="cloudTab"){S.odPick=null;S.view="od";S.sel=null;renderAll(true);return}
  if(!j)return;
  if(a==="cloudUp"&&j.od){odUpTo={id:j.od.id,after:()=>{delete OD.cache[j.od.id];odFill($("#detail"),j)}};odInput.click();return}
  if(a==="cloudRefresh"&&j.od){delete OD.cache[j.od.id];odFill($("#detail"),j);return}
  if(a==="cloudRetry"){OD.tried.delete(j.id);OD.ztFail.delete(j.id);for(const k in OD.cache)delete OD.cache[k];odFill($("#detail"),j);return}
  if(a==="cloudUnlink"){const v=await ask({title:"Bỏ gắn thư mục?",text:`Bỏ gắn ${j.code} với thư mục “${j.od&&j.od.path}”. Thư mục và tệp trên OneDrive vẫn giữ nguyên.`,ok:"Bỏ gắn",danger:true});if(!v)return;
    delete j.od;OD.tried.add(j.id);(OD.tried.r=OD.tried.r||{})[j.id]={};queueSave(j);renderDetail(true);return}
  if(a==="cloudMkKh"){const r=(OD.tried.r||{})[j.id];if(!r||!r.fwd)return;b.disabled=true;
    try{const kh=await odMkdir(r.fwd.id,j.company);const lo=await odMkdir(kh.id,`${j.code} - ${odShort(j)}`);odLink(j,{fwd:r.fwd,kh,lo});toast(`Đã tạo thư mục ${j.od.path}`);renderDetail(true)}
    catch(e){b.disabled=false;toast("Chưa tạo được: "+(e.message||e))}return}
  if(a==="cloudMk"){b.disabled=true;b.textContent="Đang tạo…";try{await odEnsure(j);toast(`Đã tạo / gắn thư mục ${j.od.path}`);renderDetail(true)}catch(e){b.disabled=false;b.textContent="Tạo thư mục lô";toast("Chưa tạo được: "+(e.message||e))}return}
  if(a==="cloudSkip"){j.odSkip=true;queueSave(j);toast(`${j.code}: không cần thư mục OneDrive.`);renderDetail(true);return}
  if(a==="cloudUnskip"){delete j.odSkip;OD.tried.delete(j.id);queueSave(j);renderDetail(true);return}
  if(a==="cloudPick"){S.odPick=j.id;S.odPath=null;S.view="od";S.sel=null;renderAll(true);return}}
/* kéo thả tệp vào mục OneDrive của phiếu */
document.addEventListener("dragover",e=>{const z=e.target.closest&&e.target.closest("#odSec,.od-drop");if(z&&e.dataTransfer&&[...e.dataTransfer.types].includes("Files")){e.preventDefault();z.classList.add("od-over")}});
document.addEventListener("dragleave",e=>{const z=e.target.closest&&e.target.closest("#odSec,.od-drop");if(z&&!z.contains(e.relatedTarget))z.classList.remove("od-over")});
document.addEventListener("drop",e=>{const z=e.target.closest&&e.target.closest("#odSec,.od-drop");if(!z||!e.dataTransfer||!e.dataTransfer.files.length)return;e.preventDefault();e.stopPropagation();z.classList.remove("od-over");
  const fs=[...e.dataTransfer.files];
  if(z.id==="odSec"){const j=cur();if(!j||!j.od)return toast("Job chưa gắn thư mục OneDrive.");odUpMany(j.od.id,fs,()=>odFill($("#detail"),j));return}
  const at=odAt();if(at)odUpMany(at.id,fs,()=>odPaint(true))},true);
/* ---------- tab OneDrive ---------- */
S.odPath=null;S.odPick=null;S.odQ="";
const odAt=()=>S.odPath&&S.odPath[S.odPath.length-1];
function odLv(){if(!OD.root||!S.odPath)return -1;const i=S.odPath.findIndex(x=>x.id===OD.root.id);return i<0?-1:S.odPath.length-1-i}
function renderOd(el){odInit();el.dataset.v="od";
  if(!odReady()&&OD.srv===null){el.innerHTML=`<div class="od-wrap"><p class="muted"><span class="spin"></span> Đang kiểm tra kết nối OneDrive…</p></div>`;odSync().then(()=>{if(S.view==="od")renderMain()});return}
  if(!odReady()){el.innerHTML=`<div class="od-wrap"><div class="od-card"><h2>${svi("folder")}OneDrive · Việc riêng</h2><p>Nối OneDrive cá nhân để xem thư mục FWD / khách hàng, tải chứng từ lên, tự tạo thư mục lô cho job riêng và lưu tệp gửi qua bot Zalo.</p>
    <p class="muted">${OD.srv?"Đăng nhập 1 lần: máy chủ của Sổ giữ phiên cho mọi máy của anh, không phải đăng nhập lại. Chỉ chủ sổ dùng được, nhân viên không xem được.":"Phiên đăng nhập giữ trên máy này (Microsoft cho sống 24 giờ). Cài OD_SECRET trên máy chủ để đăng nhập 1 lần cho mọi máy."}</p><div class="lrow"><button class="primary" data-odlogin>Đăng nhập OneDrive</button></div></div></div>`;return}
  if(!S.odPath)S.odPath=OD.root?[{id:OD.root.id,name:OD.root.name}]:[{id:"root",name:"OneDrive"}];
  el.innerHTML=`<div class="od-wrap"><div id="odHome"></div><div id="odTop"></div><input class="od-q" id="odQ" placeholder="Lọc trong thư mục này…" value="${esc(S.odQ)}" aria-label="Lọc tên"><div class="od-list od-drop" id="odList"><p class="muted">Đang tải…</p></div>
    <p class="muted od-foot">${OD.acct?"Đã nối: "+esc(OD.acct)+(OD.srv?" (dùng chung mọi máy)":" (chỉ máy này)")+" · ":""}<button class="ghost sm" data-odout>Ngắt kết nối</button></p></div>`;
  odPaint()}
/* khối trên cùng tab OneDrive: tệp Zalo chờ lưu · job riêng chưa có thư mục · lô gần đây */
function odHomeHtml(){const M=S.all.filter(j=>isMine(j)&&!(typeof isArch==="function"&&isArch(j)));
  const pend=M.filter(j=>Array.isArray(j.odPending)&&j.odPending.length),np=pend.reduce((a,j)=>a+j.odPending.length,0);
  const miss=M.filter(j=>!j.od&&!j.odSkip&&odOpen(j)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  const skip=M.filter(j=>!j.od&&j.odSkip&&odOpen(j));
  const rec=M.filter(j=>j.od&&j.od.id).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,6);
  const row=(j,act)=>`<div class="od-jr"><span class="mono">${esc(j.code||"")}</span>${act}</div>`;
  return (np?`<div class="od-blk od-blk-pend">${svi("clip")}<span><b>${np} tệp gửi qua Zalo</b> đang chờ lưu · ${pend.map(j=>esc(j.code)).join(", ")}</span><button class="primary sm" data-odsweep>Lưu ngay</button></div>`:"")+
    (miss.length?`<div class="od-blk"><div class="od-bh"><b>Job riêng chưa có thư mục</b><span class="mono">${miss.length}</span><span class="sp"></span>${OD.root?`<button class="ghost sm" data-odauto>${svi("link")}Tạo / gắn tất cả</button>`:""}</div>
      ${OD.root?"":`<p class="muted" style="margin:2px 0 6px">Chọn thư mục gốc (thư mục chứa các FWD) ở dưới trước.</p>`}
      ${miss.slice(0,8).map(j=>row(j,`<span class="nm">${esc(j.company||odShort(j)||"")}</span>${OD.root?`<button class="ghost sm" data-odmkjob="${esc(j.id)}">${j.company?"Tạo / gắn thư mục":"Chọn thư mục…"}</button>`:""}<button class="ghost sm od-skip" data-odskip="${esc(j.id)}" title="Khách tự khai, chỉ trình tờ khai: không cần thư mục">Không cần</button>`)).join("")}${miss.length>8?`<small class="muted">+${miss.length-8} job nữa</small>`:""}</div>`:"")+
    (skip.length?`<details class="od-blk od-skips"><summary>${skip.length} job không cần thư mục (khách tự khai)</summary>${skip.map(j=>row(j,`<span class="nm">${esc(j.company||odShort(j)||"")}</span><button class="ghost sm" data-odunskip="${esc(j.id)}">Cần thư mục</button>`)).join("")}</details>`:"")+
    (rec.length?`<div class="od-blk"><div class="od-bh"><b>Lô gần đây</b></div>${rec.map(j=>row(j,`<button type="button" class="od-lnk" data-odopen="${esc(j.id)}">${svi("folder")}<span>${esc(j.od.path||j.od.name)}</span></button><button class="ghost sm" data-odjob="${esc(j.id)}">Mở job</button>`)).join("")}</div>`:"")}
async function odPaint(fresh){const hm=$("#odHome");if(hm)hm.innerHTML=odHomeHtml();const top=$("#odTop"),list=$("#odList");if(!top||!list)return;const at=odAt(),lv=odLv(),pj=S.odPick?S.all.find(x=>x.id===S.odPick):null;
  const LBL=["Các FWD","Khách hàng","Lô hàng"];
  top.innerHTML=`${pj?`<div class="od-pick">${svi("link")}<span>Đang chọn thư mục cho <b>${esc(pj.code)}</b> · ${esc(pj.company||odShort(pj))}. Mở tới thư mục lô rồi bấm <b>Gắn vào đây</b>.</span><button class="primary sm" data-odpickhere>Gắn vào đây</button><button class="ghost sm" data-odpickno>Huỷ</button></div>`:""}
    <div class="od-crumb">${S.odPath.map((p,i)=>`<button type="button" data-odcr="${i}" class="${i===S.odPath.length-1?"on":""}">${esc(p.name)}</button>`).join("<span>›</span>")}</div>
    <div class="od-bar"><b>${lv>=0&&lv<3?LBL[lv]:lv>=3?"Trong lô":"Chọn thư mục gốc (thư mục chứa các FWD)"}</b><span class="sp"></span>
      <button class="ghost sm" data-odup>${svi("clip")}Tải tệp lên</button><button class="ghost sm" data-odmk>+ Thư mục</button>
      ${!OD.root||at.id!==OD.root.id?`<button class="${OD.root?"ghost":"primary"} sm" data-odroot>Đặt làm thư mục gốc</button>`:`<button class="primary sm" data-odauto>${svi("link")}Tự gắn job riêng</button>`}
      <button class="ghost sm" data-odref title="Tải lại">${svi("refresh")}</button></div>`;
  try{const L=await odKids(at.id,fresh);if(odAt()!==at)return;const q=odN(S.odQ);const V=q?L.filter(f=>odN(f.name).includes(q)):L;
    list.innerHTML=V.length?V.map(odRowHtml).join(""):`<p class="muted">${q?"Không có mục nào khớp.":"Thư mục trống. Kéo thả tệp vào đây để tải lên."}</p>`}
  catch(e){list.innerHTML=`<p class="muted">${esc(e.message||String(e))}</p>${e.login?`<button class="primary" data-odlogin>Đăng nhập OneDrive</button>`:""}`}}
async function odAutoAll(btn){const L=S.all.filter(j=>isMine(j)&&!j.od&&!j.odSkip&&odOpen(j));if(!L.length)return toast("Job riêng đang làm đều đã có thư mục.");
  btn.disabled=true;let ok=0;const miss=[],bad=[];
  for(const j of L){btn.textContent=`Đang gắn ${ok+miss.length+bad.length+1}/${L.length}…`;if(!j.company){miss.push(j.code);continue}try{await odEnsure(j);ok++}catch(e){bad.push(j.code)}}
  btn.disabled=false;toast(`Đã tạo / gắn thư mục cho ${ok} job.${miss.length?` Chưa có tên khách (bấm Chọn thư mục…): ${miss.join(", ")}.`:""}${bad.length?` Lỗi: ${bad.join(", ")}.`:""}`);odPaint(true)}
/* tệp gửi qua bot Zalo Việc riêng: máy chủ cất tạm ở Drive của chủ sổ; app (chủ sổ, đã nối OneDrive) tự tạo thư mục lô, lưu tệp vào rồi bỏ bản tạm */
async function ztCall(q){const u=window.firebase&&firebase.auth().currentUser;if(!u)throw new Error("Chưa đăng nhập.");
  const r=await fetch(PUSH_URL,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({zfile:q,token:await u.getIdToken()})});return r.json()}
async function odEnsure(j){if(j.od&&j.od.id)return j.od.id;
  let r=await odAuto(j,true);
  if(!r.lo){const fwds=(await odKids(OD.root.id)).filter(x=>x.folder),fn=j.fwd||"Khác";
    const fwd=r.fwd||(odBest(fwds,fn)||{}).f||await odMkdir(OD.root.id,fn);
    const kh=r.kh||(j.company?(odBest(await odKids(fwd.id),j.company)||{}).f:null)||await odMkdir(fwd.id,j.company||"Chưa rõ khách");
    r={fwd,kh,lo:await odMkdir(kh.id,`${j.code} - ${odShort(j)}`)}}
  odLink(j,r);return j.od.id}
async function odSub(base,sub){let id=base;for(const p of String(sub||"").split("/").filter(Boolean)){const nm=odSafe(p).toLowerCase();let f=(await odKids(id)).find(x=>x.folder&&x.name.toLowerCase()===nm);if(!f)f=await odMkdir(id,p);id=f.id}return id}
const b64blob=(b,t)=>{const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:t||"application/octet-stream"})};
/* Cài đặt → OneDrive (28/12): nối OneDrive cho MÁY CHỦ lưu file khách gửi (và tệp bot Zalo Việc riêng). Không bật lại tab / mục OneDrive trong phiếu. */
window.sojobOd=async(el,o)=>{if(!boss()){el.textContent="";return}odInit();
  const row=(c,t,d)=>`<div class="hl-row ${c}"><i class="hl-dot"></i><div><b>${t}</b><span>${d}</span></div></div>`,nut=(a,t,p)=>`<button type="button" class="${p?"primary":"ghost sm"}" data-sod="${a}">${t}</button>`;
  if(!o){el.innerHTML=`<span class="spin"></span> Đang hỏi máy chủ…`;try{o=odTake(await odSrv({op:"tok"}))}catch(e){o={ok:false,msg:"Máy chủ chưa trả lời, thử lại sau."}}}
  const oKhoa=n=>`<label class="fld" style="margin:12px 0 0"><span>${n}</span><input type="password" data-sods autocomplete="off" spellcheck="false" placeholder="Dán cột Value ở trang Microsoft"></label><div class="lrow" style="margin-top:10px">${nut("khoa","Lưu khoá",1)}</div>`;
  let h="",at=null;
  if(o.code==="nosecret")h=row("bad","Máy chủ chưa có khoá Microsoft","Tạo khoá trong ứng dụng So Job OneDrive bên Microsoft, chép cột Value rồi dán vào ô dưới. File khách gửi tạm nằm ở Google Drive.")+oKhoa("Khoá Microsoft");
  else if(!o.ok)h=row("bad","Chưa dùng được OneDrive",esc(o.msg||"Lỗi máy chủ")+". Khoá Microsoft sai hoặc hết hạn thì tạo khoá mới rồi dán vào ô dưới.")+`<div class="lrow" style="margin-top:10px">${OD.srv?nut("vao","Đăng nhập Microsoft",1):""}${nut("lai","Kiểm tra lại")}</div>`+oKhoa("Đổi khoá Microsoft");
  else if(!o.linked)h=row("warn","Chưa đăng nhập Microsoft","Đã có khoá. Đăng nhập một lần bằng tài khoản OneDrive cá nhân, máy chủ giữ phiên cho mọi máy.")+`<div class="lrow" style="margin-top:10px">${nut("vao","Đăng nhập Microsoft",1)}</div>`+oKhoa("Đổi khoá Microsoft (khi đăng nhập báo sai khoá)");
  else if(!o.root)h=row("warn","Chưa chọn thư mục lưu","Đã nối "+esc(o.acct||"OneDrive")+". Chọn thư mục để Sổ tạo thư mục lô bên trong.")+`<div class="lrow" style="margin-top:10px">${nut("chon","Chọn thư mục",1)}${nut("ra","Ngắt kết nối")}</div>`;
  else h=row("","Đã nối OneDrive",esc(o.acct||"")+". Lưu vào thư mục: "+esc(o.root.name||"")+". File đang chờ sẽ được lưu trong vòng 10 phút.")+`<div class="lrow" style="margin-top:10px">${nut("chon","Đổi thư mục")}${nut("ra","Ngắt kết nối")}</div>`;
  el.innerHTML=h+`<div data-sodl></div>`;const L=el.querySelector("[data-sodl]");let P=[{id:"root",name:"OneDrive"}];
  const ve=async()=>{at=P[P.length-1];L.innerHTML=`<p class="muted"><span class="spin"></span> Đang mở ${esc(at.name)}…</p>`;let K;
    try{K=(await odKids(at.id,true)).filter(x=>x.folder)}catch(e){L.innerHTML=`<p style="color:var(--bad)">${esc(e.message||String(e))}</p>`;return}
    L.innerHTML=`<p style="margin:12px 0 8px">Đang ở: <b>${P.map(x=>esc(x.name)).join(" / ")}</b></p><div class="lrow" style="margin-top:10px">${nut("day","Lưu vào đây",1)}${P.length>1?nut("len","Lên một cấp"):""}</div><div class="od-list" style="max-height:260px;overflow:auto;margin-top:8px">${K.length?K.map((k,i)=>`<button type="button" class="od-row fo" data-sodi="${i}">${svi("folder")}<span class="nm">${esc(k.name)}</span></button>`).join(""):`<p class="muted">Không có thư mục con.</p>`}</div>`;
    L.querySelectorAll("[data-sodi]").forEach(b=>b.onclick=()=>{const k=K[+b.dataset.sodi];P.push({id:k.id,name:k.name});ve()})};
  el.onclick=async e=>{const b=e.target.closest("[data-sod]");if(!b||b.disabled)return;const a=b.dataset.sod;
    if(a==="lai")return sojobOd(el);if(a==="chon"){P=[{id:"root",name:"OneDrive"}];return ve()}if(a==="len"){P.pop();return ve()}
    if(a==="ra"&&!confirm("Ngắt OneDrive? File khách gửi sẽ nằm tạm ở Google Drive cho tới khi nối lại. File đã lưu vẫn giữ nguyên."))return;
    const os=el.querySelector("[data-sods]"),ks=a==="khoa"?String(os&&os.value||"").trim():"";
    if(a==="khoa"&&!ks){os&&os.focus();return toast("Dán khoá vào ô trước đã.")}
    b.disabled=true;
    try{if(a==="khoa"){const r=odTake(await odSrv({op:"sec",sec:ks}));if(["secid","secsai","nosecret"].includes(r.code)||(!r.ok&&!r.msg))throw new Error(r.code==="nosecret"?"Máy chủ chưa nhận khoá, tải lại trang rồi thử lại.":r.msg||"Lỗi máy chủ");os.value="";toast("Đã lưu khoá.");return sojobOd(el,r)}
      if(a==="vao"){await odLogin();toast("Đã nối OneDrive.");return sojobOd(el)}
      const r=odTake(await odSrv(a==="ra"?{op:"out"}:{op:"root",root:at}));if(!r.ok)throw new Error(r.msg||"Lỗi máy chủ");
      if(a==="day")toast("Đã chọn thư mục "+at.name+".");return sojobOd(el,r)}
    catch(x){b.disabled=false;toast(x.message||String(x))}}};
let odSweeping=false;OD.ztFail=new Set(); // job lưu lỗi: không tự thử lại mỗi lần mở phiếu cho tới khi bấm "Tìm lại" hoặc tải lại trang
async function odSweep(){if(odSweeping||!odOn()||!odReady()||!OD.root||!canEdit())return;
  const L=S.all.filter(j=>isMine(j)&&Array.isArray(j.odPending)&&j.odPending.length&&!OD.ztFail.has(j.id));if(!L.length)return;
  odSweeping=true;let ok=0;const bad=[],done=new Set();
  try{for(const j of L){let dir;try{dir=await odEnsure(j)}catch(e){bad.push(j.code+": "+(e.message||e));OD.ztFail.add(j.id);continue}
    for(const t of j.odPending.slice()){
      try{const o=await ztCall({op:"get",id:t.id});
        if(o.ok){const fl=new File([b64blob(o.b64,o.mime)],o.n||t.n||"tep",{type:o.mime||t.mime||""});await odUpload(await odSub(dir,t.sub),fl);ok++;ztCall({op:"del",id:t.id}).catch(()=>{});
          if(TK_XL.test(fl.name)&&!j.tkFrom)try{const x=await tkRead(fl);if(x){const F=tkFields(x),got=Object.keys(TK_LAB).filter(k=>F[k]&&!String(j[k]||"").trim());got.forEach(k=>j[k]=F[k]);j.hqName=x.hqName;j.tkFrom=fl.name;if(got.length)logH(j,{kind:"note",note:`Điền từ tờ khai ${fl.name}: ${got.map(k=>TK_LAB[k].toLowerCase()).join(", ")}`});queueSave(j)}}catch(e){}}
        else if(!o.gone){bad.push((t.n||"tệp")+": "+(o.msg||"lỗi"));OD.ztFail.add(j.id);continue}
        j.odPending=j.odPending.filter(x=>x.id!==t.id);queueSave(j);done.add(j.id)}
      catch(e){bad.push((t.n||"tệp")+": "+(e.message||e));OD.ztFail.add(j.id)}}}}
  finally{odSweeping=false}
  if(ok||bad.length)toast(ok?`Đã lưu ${ok} tệp từ Zalo vào thư mục OneDrive của lô.${bad.length?" Chưa lưu được: "+bad.slice(0,3).join("; "):""}`:"Chưa lưu được tệp từ Zalo: "+bad.slice(0,3).join("; "));
  if(S.sel&&L.some(x=>x.id===S.sel)){const j=S.all.find(x=>x.id===S.sel);if(j){if(j.od)delete OD.cache[j.od.id];odFill($("#detail"),j)}}
  if(S.view==="od")odPaint(true)}
setInterval(()=>{odSweep().catch(()=>{})},30000);setTimeout(()=>{odSweep().catch(()=>{})},6000);
document.addEventListener("input",e=>{if(e.target.id==="odQ"){S.odQ=e.target.value;odPaint()}});
document.addEventListener("click",async e=>{const t=e.target.closest("[data-odlogin],[data-odout],[data-odskip],[data-odunskip],[data-odsweep],[data-odmkjob],[data-odopen],[data-odjob],[data-odgo],[data-odcr],[data-odup],[data-odmk],[data-odroot],[data-odauto],[data-odref],[data-odpickhere],[data-odpickno]");if(!t||!odOn())return;
  const d=t.dataset;
  if(d.odlogin!=null){try{await odLogin();toast("Đã nối OneDrive"+(OD.acct?": "+OD.acct:"")+".");}catch(er){toast(er.message||String(er))}S.odPath=null;renderMain();return}
  if(d.odout!=null){const v=await ask({title:"Ngắt kết nối OneDrive?",text:OD.srv?"Máy chủ bỏ phiên OneDrive: mọi máy của anh và bot Zalo thôi lưu vào OneDrive cho tới khi đăng nhập lại. Thư mục đã gắn với job vẫn giữ.":"Xoá phiên đăng nhập OneDrive trên máy này. Thư mục đã gắn với job vẫn giữ.",ok:"Ngắt",danger:true});if(!v)return;
    if(OD.srv){try{odTake(await odSrv({op:"out"}))}catch(er){return toast("Chưa ngắt được: "+(er.message||er))}}OD.rt=null;OD.tok=null;OD.linked=false;OD.acct="";odSave();renderMain();return}
  if(d.odsweep!=null){OD.ztFail.clear();t.disabled=true;t.textContent="Đang lưu…";await odSweep().catch(er=>toast(er.message||String(er)));odPaint(true);return}
  if(d.odjob){openJobAny(d.odjob);return}
  if(d.odskip||d.odunskip){const j=S.all.find(x=>x.id===(d.odskip||d.odunskip));if(!j)return;if(d.odskip){j.odSkip=true;toast(`${j.code}: không cần thư mục OneDrive. Bật lại ở mục “job không cần thư mục”.`)}else delete j.odSkip;queueSave(j);odPaint();return}
  if(d.odopen){const j=S.all.find(x=>x.id===d.odopen);if(!j||!j.od)return;const P=[OD.root?{id:OD.root.id,name:OD.root.name}:{id:"root",name:"OneDrive"}];
    if(j.od.fwd)P.push(j.od.fwd);if(j.od.kh)P.push(j.od.kh);P.push({id:j.od.id,name:j.od.name});S.odPath=P;S.odQ="";renderOd($("#content"));return}
  if(d.odmkjob){const j=S.all.find(x=>x.id===d.odmkjob);if(!j)return;
    if(!j.company){S.odPick=j.id;S.odPath=[{id:OD.root.id,name:OD.root.name}];toast("Mở tới thư mục lô rồi bấm Gắn vào đây.");renderOd($("#content"));return}
    t.disabled=true;t.textContent="Đang tạo…";try{await odEnsure(j);toast(`Đã gắn ${j.code} với ${j.od.path}.`)}catch(er){toast("Chưa tạo được: "+(er.message||er))}odPaint(true);return}
  if(d.odgo){S.odPath.push({id:d.odgo,name:d.odname||""});S.odQ="";renderOd($("#content"));return}
  if(d.odcr!=null){S.odPath=S.odPath.slice(0,+d.odcr+1);S.odQ="";renderOd($("#content"));return}
  if(d.odref!=null){odPaint(true);return}
  if(d.odup!=null){const at=odAt();odUpTo={id:at.id,after:()=>odPaint(true)};odInput.click();return}
  if(d.odmk!=null){const v=await ask({title:"Thư mục mới",text:"Tạo trong “"+odAt().name+"”.",fields:[{id:"n",label:"Tên thư mục"}],ok:"Tạo"});if(!v||!String(v.n||"").trim())return;try{await odMkdir(odAt().id,v.n);odPaint(true)}catch(er){toast("Chưa tạo được: "+(er.message||er))}return}
  if(d.odroot!=null){const at=odAt();OD.root={id:at.id,name:at.name};odSave();if(OD.srv)odSrv({op:"root",root:OD.root}).then(odTake).catch(()=>toast("Chưa lưu được thư mục gốc lên máy chủ, thử lại sau."));S.odPath=[{id:at.id,name:at.name}];toast(`Đã đặt “${at.name}” làm thư mục gốc (chứa các FWD).`);renderOd($("#content"));return}
  if(d.odauto!=null){odAutoAll(t);return}
  if(d.odpickno!=null){S.odPick=null;odPaint();return}
  if(d.odpickhere!=null){const j=S.all.find(x=>x.id===S.odPick);if(!j)return;const P=S.odPath,lv=odLv(),at=odAt();
    const fwd=lv>=1?P[P.length-lv]:null,kh=lv>=2?P[P.length-lv+1]:null;
    odLink(j,{fwd,kh,lo:{id:at.id,name:at.name,webUrl:""}});
    try{const it=await odApi(`/me/drive/items/${encodeURIComponent(at.id)}?$select=webUrl`);j.od.url=it.webUrl||"";queueSave(j)}catch(er){}
    if(!fwd)j.od.path=P.map(x=>x.name).slice(1).join(" / ")||at.name;
    S.odPick=null;toast(`Đã gắn ${j.code} với ${j.od.path}.`);openJobAny(j.id);return}
});
