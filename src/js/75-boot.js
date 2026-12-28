/* ---------- boot ---------- */
const OLDST={"Chờ thu tiền":"Nhập Ksmart","Mới":"Mới nhận","Huỷ":DONE,"Đã thu":DONE,"Chờ thông quan":"Đã truyền tờ khai","Chờ trả rỗng":"Bảng kê / debit",[FAIL]:DONE}; // 2026-11-25: đổi/bỏ bước
function fixJob(j){
  if(LEGACY[j.status]){if(j.status==="Chờ phản hồi")j.waiting=true;j.status=LEGACY[j.status]}
  if(!SERVICES.includes(j.service)&&!j.svcPending)j.service=j.type==="Vận chuyển"?"VC":"HQ";
  const vc=j.service==="VC";
  if(OLDST[j.status]){if(j.status===FAIL||j.status==="Huỷ")j.failReason=j.failReason||"Thất bại";if(j.status==="Chờ thu tiền")j.stageAt=Date.now(); // bước mới: tính 1 ngày từ lúc đổi tên
j.status=OLDST[j.status];j._mig=true}
  else if(j.status==="Chốt"||j.status==="Làm hàng")j.status=vc?"Chờ điều xe":"Đang khai báo";
  else if(j.status==="Thông quan"){j.status=vc?"Đang vận chuyển":"Đã truyền tờ khai";j._mig=true}
  else if(j.status==="Debit")j.status=j.debitDate?"Nhập Ksmart":"Bảng kê / debit";
  if(!STAGES.includes(j.status))j.status=STAGES[0];
  if(j.waiting){if(!j.blocker)j.blocker="Chờ khách phản hồi";j.waiting=false}
  if(!j.stageAt)j.stageAt=j.updatedAt||j.createdAt||Date.now();
  if(!Array.isArray(j.history))j.history=[];
  if(num(j.debitAmount))j.debitAmount=roundMoney(num(j.debitAmount),j.debitCurrency);
  return j}
renderAll(true);
(async()=>{
  const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  [db,sample,assets]=await Promise.all([use("db"),use("sample"),use("assets")]);
  if(!db){S.loaded=true;$("#banner").innerHTML=`<div class="banner">Không kết nối được kho lưu job. Bạn vẫn tạo job được, nhưng sẽ mất khi tải lại trang.</div>`;renderAll(true);return}
  pendMo();
  const timer=setTimeout(()=>{if(!S.loaded){S.loaded=true;$("#banner").innerHTML=`<div class="banner">Chưa tải được dữ liệu, đang thử lại…</div>`;renderAll()}},10000);
  const fail=err=>{clearTimeout(timer);S.loaded=true;$("#banner").innerHTML=`<div class="banner">Mất kết nối kho dữ liệu (${esc(err?.code)}). Tải lại trang để thử lại.</div>`;renderAll()};
  const onJobs=(docs,fromCache)=>{
    const local=new Map(S.all.concat(S.vvAll).map(j=>[j.id,j])),fixAny=o=>o.kind==="vv"?vvFix(o):fixJob(o);
    const AL=docs.map(d=>{const raw=JSON.parse(JSON.stringify(d.data())),loc=local.get(d.id),base=BASE.get(d.id);
      if(!(dirty.has("jobs/"+d.id)&&loc)){BASE.set(d.id,raw);return fixAny(Object.assign({id:d.id},JSON.parse(JSON.stringify(raw))))}
      if(base){ // đang sửa dở: giữ ô mình đã đổi, lấy ô máy chủ (bot, máy khác) vừa đổi
        const srv=fixAny(Object.assign({id:d.id},JSON.parse(JSON.stringify(raw)))),mine=body(loc);
        new Set([...Object.keys(base),...Object.keys(raw)]).forEach(k=>{
          if(stab(raw[k])===stab(base[k])||stab(mine[k])!==stab(base[k]))return;
          if(srv[k]===undefined)delete loc[k];else loc[k]=srv[k]});
        BASE.set(d.id,raw)}
      return loc});
    local.forEach((j,id)=>{if(dirty.has("jobs/"+id)&&!AL.some(x=>x.id===id))AL.push(j)});
    S.all=AL.filter(j=>!isVV(j));S.vvAll=AL.filter(isVV); // việc vặt tách riêng: Quy trình, Báo cáo, Bản tin… chỉ thấy S.all
    applySpace();if(!fromCache||navigator.onLine===false)cuoiBu();if(!fromCache){S.jobsServer=true;splitPartners()}
    if(!fromCache){clearTimeout(timer);$("#banner").innerHTML="";if(!S.errFl){S.errFl=1;setTimeout(()=>window.sjErrFlush(),4000)}} // gửi lỗi đang chờ trên máy (72-so-ghi-loi.js)
    S.loaded=true;if(S.sel&&!cur())S.sel=null;renderAll(false);notifySoon();vvBadge();if(S.vvOpen)vvSheet(S.vvOpen,true);
    if(boss())S.all.filter(j=>j._mig).forEach(j=>{delete j._mig;const up={status:j.status,stageAt:j.stageAt};if(j.failReason)up.failReason=j.failReason;db.doc("jobs/"+j.id).update(up).catch(()=>{})}); // lưu lại bước đã đổi tên / đã bỏ (chỉ ghi trường bước, không ghi đè cả job)
  };
  if(boss())db.collection("jobs").onSnapshot(snap=>onJobs(snap.docs,snap.metadata.fromCache),fail);
  else{const part={};const go=()=>{if(!part.a||!part.b)return;const m=new Map();[...part.a.docs,...part.b.docs].forEach(d=>m.set(d.id,d));onJobs([...m.values()],part.a.metadata.fromCache||part.b.metadata.fromCache)};
    db.collection("jobs").where("shared","==",true).onSnapshot(s=>{part.a=s;go()},fail);
    db.collection("jobs").where("createdBy","==",me()).onSnapshot(s=>{part.b=s;go()},fail)}
  db.doc("meta/templates").onSnapshot(d=>{
    if(dirty.has("meta/templates"))return;
    const by=d.exists?d.data().byType:null;
    S.tpl=Object.assign(JSON.parse(JSON.stringify(DEFAULT_TPL)),by?JSON.parse(JSON.stringify(by)):{});
    S.stall=Object.assign({...DEFAULT_STALL},d.exists&&d.data().stall?JSON.parse(JSON.stringify(d.data().stall)):{});
    holiSet(d.exists&&Array.isArray(d.data().holidays)?d.data().holidays:DEFAULT_HOLI);S.ktcnDays=d.exists&&num(d.data().ktcnDays)>0?num(d.data().ktcnDays):30;S.msgTpl=d.exists&&d.data().custMsg&&typeof d.data().custMsg==="object"?{...d.data().custMsg}:{};
    if(!(d.exists&&d.data().stallV2)){STRICT.forEach(k=>S.stall[k]=DEFAULT_STALL[k]);if(boss()&&d.exists)saveTpl()}
    if(S.view==="board"||S.view==="plan")renderMain();
    if(S.view==="tpl")renderMain();renderDetail();
  },()=>{});
  (boss()?db.collection("todos"):db.collection("todos").where("createdBy","==",me())).onSnapshot(snap=>{
    const local=new Map(S.todos.map(t=>[t.id,t]));
    S.todos=snap.docs.filter(d=>!team()||!d.data().createdBy||d.data().createdBy===me()).map(d=>dirty.has("todos/"+d.id)&&local.has(d.id)?local.get(d.id):Object.assign({id:d.id},JSON.parse(JSON.stringify(d.data()))));
    local.forEach((t,id)=>{if(dirty.has("todos/"+id)&&!S.todos.some(x=>x.id===id))S.todos.push(t)});
    if(S.view==="plan"&&S.loaded)renderPlan($("#content"));
  },()=>{});
  db.collection("partners").onSnapshot(snap=>{
    snap.docs.forEach(d=>{if(!dirty.has("partners/"+d.id))S.partners[d.id]=JSON.parse(JSON.stringify(d.data()))});
    if(!snap.metadata||!snap.metadata.fromCache){S.partnersLoaded=true;splitPartners()}
    renderProfile();
  },()=>{});
  if(spaceOn())db.collection("mypartners").onSnapshot(snap=>{
    {const xe=snap.docs.find(d=>d.id==="_excel"),nc=xe?JSON.parse(JSON.stringify(xe.data())):null;if(stab(nc)!==stab(S.xlCfg)){if(!nc||!S.xlCfg||nc.url!==S.xlCfg.url){S.xlRes=null;xlT=0}S.xlCfg=nc;xlBadge();xlAutoSoon(true)}} // _excel: link file Excel tờ khai (31-excel-onedrive.js)
    snap.docs.forEach(d=>{if(d.id[0]==="_")return;/* _calnotes: ghi chú lịch Việc riêng, không phải đối tác */if(!dirty.has("mypartners/"+d.id))S.pMine[d.id]=JSON.parse(JSON.stringify(d.data()))});
    renderProfile();
  },()=>{});
})();
