/* ---------- Phiếu lô kiểu mới (23/12/2026, chủ sổ duyệt mẫu: "Dựng theo mẫu") ----------
   Từ trên xuống: tên lô, dải bước, cảnh báo, các hạn, "Cần ở bước này", còn treo, số của lô, khách và kho, rồi các dòng bấm mới mở
   (Thời hạn, Vướng mắc, Trao đổi, Chứng từ, Báo giá, Tài liệu, Lịch sử). Thanh nổi ở đáy: "Sang bước kế", Nhắn, Tệp.
   Mỗi thông tin chỉ hiện một chỗ. Dòng nào đóng thì nội dung vẫn có trong trang (chỉ ẩn) để các phần khác của app dùng được ô và nút bên trong.
   Kiểu dáng: tools/phieu-lo-goc.css (sinh ra src/css/99zd-phieu-lo.css). */
S.phO={}; // dòng đang mở, nhớ theo từng lô trong lần mở app: mã lô + ":" + tên dòng
const phOn=(j,k)=>!!j&&!!S.phO[j.id+":"+k];
/* số điện thoại lẫn trong chữ ("Chị Hoa kho, 0900 000 000") */
const TEL_RE=/(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?!\d)/;
const telOf=s=>(String(s||"").match(TEL_RE)||[""])[0].trim();
const telCut=s=>String(s||"").replace(TEL_RE,"").replace(/^[\s,;:·|()\-–]+|[\s,;:·|()\-–]+$/g,"").trim();
const phCp=(v,l)=>v?`<button type="button" class="ph-b ph-ib" data-copyv="${esc(v)}" aria-label="Chép ${esc(l)}" title="Chép ${esc(l)}">${svi("copy")}</button>`:"";
/* điện thoại: nút Gọi; máy tính: nút chép số */
const phCall=(t,l)=>t?`<a class="ph-b ph-tel" href="tel:${esc(t.replace(/[^\d+]/g,""))}" aria-label="Gọi ${esc(l||t)}">${svi("phone")}Gọi</a><button type="button" class="ph-b ph-ib ph-telc" data-copyv="${esc(t)}" aria-label="Chép số điện thoại" title="Chép số điện thoại">${svi("copy")}</button>`:"";
const phR=(l,h,r)=>`<div class="ph-r"><span class="ph-l">${l}</span><div class="ph-d">${h}</div>${r||""}</div>`;
const phC=(t,b,r,c)=>`<section class="ph-c${c?" "+c:""}"><h4>${t}${r||""}</h4>${b}</section>`;
const PH_LN={Xanh:"g",Vàng:"y",Đỏ:"r"};
const phLane=L=>L?`<em class="ph-ln ln-${PH_LN[L]||"0"}">Luồng ${esc(String(L).toLowerCase())}</em>`:"";

/* ---------- tiền: một chỗ tính, giống bảng tổng của Báo giá ---------- */
function phTien(j){const t=totals(j),ct=chTotals(j),vat=vatRate(j);
  return [...new Set(Object.keys(t).concat(Object.keys(ct)))].map(c=>{const fee=t[c]||0,ch=ct[c]||0;let net=0,thieu=0;
    (j.quote||[]).forEach(q=>{if((q.currency||"VND")!==c)return;const n=q.ch?(num(q.net)||num(q.price)):num(q.net);if(n>0)net+=num(q.qty)*n;if(!q.ch&&num(q.price)>0&&!(num(q.net)>0))thieu++});
    return {c,fee,ch,vat:fee&&vat?vatOf(fee,vat,c):0,rate:vat,tong:(fee?grandOf(fee,vat,c):0)+ch,net,thieu,lai:fee+ch-net}}).filter(x=>x.tong>0)}
const phVnd=(n,c)=>fmt(n,c)+((c||"VND")==="VND"?" đ":" "+c);
function phTienO(j,T){const lb=stIdx(j.status)>=stIdx("Bảng kê / debit")?"Khách phải trả":"Báo khách";
  return `<div class="ph-tien"><div><span>${lb}</span>${T.map(x=>`<b>${phVnd(x.tong,x.c)}</b>`).join("")}</div><div><span>Lãi gộp</span>${T.some(x=>x.net>0)?T.map(x=>x.net>0?`<b class="${x.lai<0?"bad":"ok"}">${phVnd(x.lai,x.c)}</b>`:"").join("")+(T.some(x=>x.thieu)?`<small>${T.reduce((a,x)=>a+x.thieu,0)} dòng chưa có NET</small>`:""):`<b class="mo">Chưa nhập NET</b>`}</div></div>`}

/* ---------- đầu phiếu ---------- */
let PH_P={};
function phRail(j){const [r,i]=jStepIdx(j),bad=j.status===FAIL,ed=canEdit()&&isOpen(j.status);
  const op=isOpen(j.status),xong=j.status===DONE,d=op?stageDays(j):null,bd=d===null?"":d<1?"mới sang hôm nay":d+" ngày";
  const lab=bad?"Thất bại":`Bước ${i+1} trên ${r.length}: ${r[i]||j.status}${bd?", "+bd:""}`;
  /* thanh chạy từ mức cũ tới mức mới khi lô vừa sang bước; vẽ lại cùng bước thì đứng yên */
  const p=xong||bad?100:Math.round((i+1)/r.length*1000)/10,t=PH_P.id===j.id?PH_P.p:p;PH_P={id:j.id,p};
  const h=`<b${bad?` class="bad"`:""}>${esc(bad?"Thất bại":SHORT[j.status]||j.status)}</b>${ed?svi("chev"):""}${bad?"":`<span>${i+1}/${r.length}${bd?" · "+(op&&isLate(j)?`<em>${bd}</em>`:bd):""}</span>`}<span class="ph-vach${xong?" xong":bad?" hong":""}" style="--p:${p}%;--t:${t}%"><i></i></span>`;
  return ed?`<button type="button" class="ph-rail" data-act="stpop" aria-haspopup="true" aria-expanded="false" aria-controls="stpop" aria-label="${esc(lab)}. Bấm để chọn bước khác" title="Bấm để chọn bước khác">${h}</button>`:`<div class="ph-rail" role="img" aria-label="${esc(lab)}">${h}</div>`}
function phMenu(j){const ed=canEdit(),op=isOpen(j.status),L=[],on=j.priority==="Gấp";
  const b=(a,ic_,t,x)=>`<button type="button" role="menuitem" ${a}>${svi(ic_)}<span>${t}</span>${x||""}</button>`;
  if(ed&&op)L.push(b(`data-act="stpop"`,"flag","Chọn bước khác"));
  if(ed)L.push(b(`data-act="urgent" aria-pressed="${on}"`,"zap",on?"Bỏ đánh dấu Gấp":"Đánh dấu Gấp"));
  if(ed&&op)L.push(b(`data-phopen="han"`,"cal",j.deadline?"Đổi thời hạn xử lý":"Đặt thời hạn xử lý"));
  if(team()&&mailOn()&&!(boss()&&isMine(j)))L.push(b(`data-act="mailJob"`,"mail","Email của lô"));
  L.push("<hr>");
  if(ed&&!j.svcPending)L.push(b(`data-lot="edit"`,"pen","Sửa thông tin lô"));
  if(ed)L.push(b(`data-act="lotFill"`,"paste","Dán chữ / ảnh để tự điền"));
  if(ed&&isHQ(j)&&!j.svcPending){L.push(b(`data-act="tkFile"`,"file","Nhập từ tệp tờ khai ECUS"));L.push(b(`data-tkxadd="${esc(j.id)}"`,"plus","Thêm tờ khai của lô"));
    if(j.tkNo&&j.status!==FAIL)TREO.filter(t=>(!t.nhap||j.type!=="Khai HQ xuất")&&!j[t.on]&&!j[t.done]).forEach(t=>L.push(b(`data-treo="${t.k}" data-v="on" data-id="${esc(j.id)}" title="${esc(t.tip)}"`,"hour","Theo dõi "+esc(t.l[0].toLowerCase()+t.l.slice(1)))))}
  L.push("<hr>");
  L.push(b(`data-act="copyBrief"`,"copy","Copy tóm tắt lô"));
  if(xeOn(j)&&!["Chờ điều xe","Đang vận chuyển"].includes(j.status))L.push(b(`data-act="xeMsg"`,"vc","Chép tin cho nhà xe"));
  if(ed&&j.kind!=="vv")L.push(b(`data-act="cloneJob" title="Lô mới cùng khách, MST, FWD, loại hình, cảng, hàng, nhà xe; để trống tờ khai, cont, ngày, tiền"`,"plus","Tạo lô giống lô này"));
  if(spaceOn()&&isMine(j))L.push(b(`data-act="share" title="Nhân viên thấy và làm cùng"`,"team","Chuyển sang Sổ chung"));
  if(boss())L.push("<hr>"+`<button type="button" role="menuitem" class="bad" data-act="del">Xoá job</button>`);
  return `<div id="phMenu" class="ph-menu" role="menu" aria-label="Việc khác của lô" hidden>${L.join("")}</div>`}
function phTop(j){const back=S.view==="team"?"Chat chung":S.view==="today"?"Hôm nay":S.view==="archive"?"Lưu trữ":"Quy trình";
  return `<div class="ph-top"><button type="button" class="ph-bk" data-act="close" aria-label="Về ${back}">${svi("left")}${back}</button>${isArch(j)?`<span class="ph-arch" title="Mở lại: chuyển lô về một bước đang làm">${svi("arch")}Đã lưu trữ</span>`:""}<span class="ph-sp"></span>
    ${canEdit()&&remOn(j)?`<button type="button" class="ph-ic" data-act="remind" aria-label="Nhắc tôi" title="Nhắc tôi: hẹn giờ nhắc lô này lên điện thoại">${svi("alarm")}</button>`:""}${canEdit()?`<button type="button" class="ph-ic" data-act="custMsg" aria-label="Báo khách" title="Báo khách: chép sẵn tin theo mốc để dán Zalo">${svi("send")}</button>`:""}<button type="button" class="ph-ic" data-phmenu aria-haspopup="menu" aria-expanded="false" aria-controls="phMenu" aria-label="Việc khác của lô" title="Việc khác">${svi("more")}</button>${phMenu(j)}</div>`}
function phHead(j){const sv=svcOf(j),xk=j.type==="Khai HQ xuất",nk=j.type==="Khai HQ nhập";
  const dv=j.svcPending?"":({HQ:"Hải quan",VC:"Vận chuyển","HQ+VC":"HQ + Xe"}[sv]||sv)+(sv!=="VC"&&(xk||nk)?xk?" · Xuất":" · Nhập":"");
  return `<textarea class="ph-t" id="f-title" data-f="title" rows="1" placeholder="Tiêu đề lô" aria-label="Tiêu đề lô"${canEdit()?"":" readonly"}>${esc(j.title||"")}</textarea>
    <div class="ph-m">${j.priority==="Gấp"?`<em class="ph-gap">Gấp</em>`:""}<span class="ph-code">${esc(j.code)}${j.example?" · ví dụ":""}</span>${dv?`<span>${dv}</span>`:""}${j.fwd?`<span title="FWD / đại lý">${esc(j.fwd)}</span>`:""}${asgSel(j)}</div>`}
/* dải cảnh báo: trễ bước, quá hạn xử lý (bấm mở ô ghi lý do), bị trả về, thất bại, vướng mắc */
function phAlerts(j){const A=[],op=isOpen(j.status);
  A.push(lateBox(j));
  const od=odBox(j);if(od){const st=odState(j);A.push(`<details class="ph-al ${st==="ok"?"ok":st==="pend"?"pend":""}" data-phod="${esc(j.id)}"${S.odOpen===j.id?" open":""}><summary>${svi("warn")}<b>Quá hạn xử lý ${odDays(j)} ngày</b><span>${st==="ok"?"Đã duyệt lý do":st==="pend"?"Chờ duyệt lý do":"Ghi lý do"+gl("chev")}</span></summary>${od}</details>`)}
  if(j.status===FAIL)A.push(`<div class="ph-al sd">${svi("warn")}<b>Thất bại: ${esc(j.failReason||"chưa ghi lý do")}${j.failNote?" · "+esc(j.failNote):""}</b></div>`);
  if(j.returnNote&&op)A.push(`<div class="ph-al am">${svi("back")}<b>Bị trả về: ${esc(j.returnNote)}</b></div>`);
  if(j.blocker&&op)A.push(canEdit()?`<button type="button" class="ph-al am" data-phopen="blk" title="Bấm để sửa hoặc gỡ">${svi("stop")}<b>Vướng: ${esc(j.blocker)}</b><span>Sửa${gl("chev")}</span></button>`:`<div class="ph-al am">${svi("stop")}<b>Vướng: ${esc(j.blocker)}</b></div>`);
  return A.join("")}
/* mọi hạn của lô nằm một hàng; bấm vào ô để sửa ngày */
function phHan(j){if(!isOpen(j.status))return "";const ed=canEdit(),need=new Set(needF(j).map(x=>x[0])),O=[];
  const con=n=>n<0?`Quá ${-n} ngày`:n===0?"Hết hôm nay":`Còn ${n} ngày`,dm=s=>dmy(s).slice(0,5);
  const o=(k,l,b,e,c,at)=>O.push(ed?`<button type="button" class="ph-h ${c}" ${at} title="${esc(l)}: bấm để sửa">${`<span>${l}</span><b>${b}</b><em>${e}</em>`}</button>`:`<div class="ph-h ${c}"><span>${l}</span><b>${b}</b><em>${e}</em></div>`);
  if(j.deadline){const n=dayDiff(j.deadline);o("dl","Hạn xử lý",con(n),dm(j.deadline),n<0?"bad":n<=2?"warn":"",`data-phopen="han"`)}
  dueAll(j).forEach(d=>o(d.k,d.l,con(d.days),dm(d.d)+(d.fee?` · ≈${esc(feeShort(d.fee).replace(" triệu","tr").replace(" nghìn","k"))}`:""),d.cls,d.k==="ktcn"?`data-phto="treo"`:`data-lotneed="${d.k}"`));
  ["lfd","cutoff"].forEach(k=>{if(need.has(k))o(k,k==="lfd"?"Lưu bãi":"Cut-off","Chưa có",ed?"Bấm để điền":"","none",`data-lotneed="${k}"`)});
  return O.length?`<div class="ph-han n${O.length}">${O.join("")}</div>`:""}

/* ---------- tờ khai: trạng thái, nút tra, bản kê ---------- */
function phTkSt(j){const c=j.tkCheck;if(!c)return {h:"",w:""};const k=c.ok?tqKind(c.status):"";
  return {h:c.ok?`<em class="ph-tk ${k==="tq"?"ok":k?"bq":""}"${k==="bq"||k==="gp"?` title="Chưa thông quan: hàng được mang đi nhưng còn thủ tục với hải quan"`:""}>${esc(c.status||"Có mã vạch")}</em>`:`<em class="ph-tk bad" title="${esc(c.msg||"")}">${esc(c.msg||"Chưa có kết quả")}</em>`,
    w:"Tra lúc "+new Date(c.at).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})+(c.tkNo&&c.tkNo!==j.tkNo?" · TK "+c.tkNo:"")}}
function phTra(j,txt){const busy=TK_BUSY===j.id;return `<button type="button" class="ph-b" data-tkcheck="${esc(j.id)}"${busy?" disabled":""} title="Tra tờ khai trên hệ thống Hải quan, lấy trạng thái và bản kê mã vạch. Tờ khai đã sửa thì ghi số bản sửa mới nhất.">${busy?svi("load","spin")+"Đang tra…":svi("barcode")+txt}</button>`}
const phKe=j=>{const c=j.tkCheck;return c&&c.ok&&c.url?`<button type="button" class="ph-b" data-mvopen="${esc(j.id)}">${MV_OPEN===j.id?svi("x")+"Đóng bản kê":svi("scan")+"Xem bản kê"}</button>`:""};
const phKhung=j=>{const c=j.tkCheck;return MV_OPEN===j.id&&c&&c.url?`<div class="mvframe"><iframe src="${esc(c.url)}" title="Bản kê mã vạch"></iframe></div>`:""};
function phMv(j){if(svcOf(j)==="VC"||(!j.mvAt&&!mvTq(j)&&!j.tkNo))return "";const ed=canEdit();
  if(j.mvAt)return phR("Mã vạch",`<b class="ok">Đã lấy</b><small>${tkT(j.mvAt)}${j.mvBy?" · "+esc(j.mvBy):""}</small>${j.mvFile&&j.mvFile.url?`<a href="${esc(j.mvFile.url)}" target="_blank" rel="noopener">${esc(j.mvFile.name||"Tệp mã vạch")}</a>`:""}`,ed?`<button type="button" class="ph-b lt" data-act="mvUndo" title="Bỏ đánh dấu đã lấy mã vạch">Bỏ</button>`:"");
  if(!mvTq(j))return !j.tkCheck&&ed&&stIdx(j.status)>=stIdx("Chờ điều xe")?phR("Mã vạch",`<b class="mo">Chưa tra tờ khai</b>`,phTra(j,"Tra")):phR("Mã vạch",`<b class="mo">Chờ thông quan</b>`);
  return phR("Mã vạch",`<b class="bad">Chưa lấy</b>`,ed?`<button type="button" class="ph-b" data-act="mvDone" title="Đánh dấu đã lấy mã vạch${isMine(j)&&j.od?". Lưu tệp tên có “MaVach” vào thư mục lô là Sổ tự đánh dấu":""}">${svi("ok")}Đã lấy</button>`:"")}

/* ---------- Khách gửi qua trang opsdad.net/chungtu (28/12): chỉ chủ sổ, chỉ Việc riêng ---------- */
const KG_NV={mo:"Mở tờ khai",check:"Kiểm tra chứng từ"};
/* FWD khách tự gõ: máy chủ gom về tên đang dùng, không chắc thì chủ sổ chọn */
function kgFwdR(j){const k=j.kg,K=k.fwdK,G=Array.isArray(k.fwdG)?k.fwdG:[],nut=(v,t)=>`<button type="button" class="ph-b f" data-kgfwd="${esc(v)}">${esc(t)}</button>`;if(!K||k.gop)return "";
  if(G.length)return phR("FWD",`<b class="mo">Chưa chắc là FWD nào</b><small>Khách ghi: ${esc(K)}</small>`)+(canEdit()?`<div class="ph-ac">${G.map(n=>nut(n,"Là "+n)).join("")}${nut(K,"FWD mới: "+K)}</div>`:"");
  if(j.fwd===K||k.fwdOk)return "";return phR("FWD",`<b>${esc(j.fwd)}</b><small>Khách ghi: ${esc(K)}</small>`)+(canEdit()?`<div class="ph-ac">${nut(K,"Không phải, để tên "+K)}</div>`:"")}
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("#detail [data-kgfwd]");if(!b||b.disabled||!boss())return;const j=cur();if(!j||!j.kg)return;
  const id=j.id,t=b.textContent;document.querySelectorAll("#detail [data-kgfwd]").forEach(x=>x.disabled=true);b.textContent="Đang chuyển…";let r;
  try{const u=window.firebase&&firebase.auth().currentUser;if(!u)throw new Error("Chưa đăng nhập.");
    r=await(await fetch(PUSH_URL,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({kgop:{op:"fwd",tu:id,fwd:b.dataset.kgfwd},token:await u.getIdToken()})})).json()}catch(x){r={ok:false,msg:x.message||String(x)}}
  if(r.ok){const m=S.all.find(x=>x.id===id)||j;m.fwd=r.fwd;m.kg=r.kg;if(r.od)m.od=r.od;toast(`FWD của lô: ${r.fwd}.`)}else{b.textContent=t;toast("Chưa đổi được: "+(r.msg||"lỗi máy chủ"))}
  if(cur()&&cur().id===id)renderDetail(true)});
function kgBox(j){const k=j.kg;if(!k||!boss()||!isMine(j))return "";
  const np=Array.isArray(j.odPending)?j.odPending.length:0,http=u=>/^https:\/\//.test(u||"")?esc(u):"",od=j.od&&http(j.od.url),dr=http(k.dir),T=telOf(k.sdt||k.ten),g=k.gop,bs=!g&&k.bs&&S.all.find(x=>x.id===k.bs.id&&isMine(x));
  const file=g?`<b>Đã chuyển sang ${esc(g.code)}</b>`:np?`<b class="mo">${np} file đang chờ lưu vào OneDrive</b>${dr?`<a href="${dr}" target="_blank" rel="noopener">Xem tạm trên Google Drive</a>`:""}`:od?`<b>${num(k.n)} file trên OneDrive</b><a href="${od}" target="_blank" rel="noopener">${esc(j.od.path||j.od.name||"Mở thư mục")}</a>`:`<b class="mo">${num(k.n)} file, máy chủ đang xử lý</b>${dr?`<a href="${dr}" target="_blank" rel="noopener">Xem tạm trên Google Drive</a>`:""}`;
  return phC("Khách gửi",phR("Cần làm",`<b>${esc(KG_NV[k.nv]||"Chưa rõ")}</b>`)+phR("Người gửi",`<b>${esc(k.ten)}</b>${k.sdt?`<span>${esc(k.sdt)}</span>`:""}<small>${tkT(k.at)}</small>`,T?phCall(T,"người gửi"):"")+phR("Chứng từ",file)+kgFwdR(j)+
    (bs?phR("Lô trước",`<b>Có thể bổ sung cho ${esc(bs.code)}</b><small>${esc(bs.company||bs.title||"")}</small>`)+`<div class="ph-ac"><button type="button" class="ph-b f" data-kgmo="${esc(bs.id)}">Xem lô ${esc(bs.code)}</button>${canEdit()?`<button type="button" class="ph-b f" data-kggop="${esc(bs.id)}"${np||!(k.f||[]).length?` disabled title="Chờ file lưu xong vào OneDrive"`:""}>Chuyển file sang ${esc(bs.code)}</button>`:""}</div>`:g?`<div class="ph-ac"><button type="button" class="ph-b f" data-kgmo="${esc(g.id)}">Mở lô ${esc(g.code)}</button></div>`:""),"","kg")}
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("#detail [data-kgmo],#detail [data-kggop]");if(!b||b.disabled||!boss())return;
  if(b.dataset.kgmo)return void openJobAny(b.dataset.kgmo);
  const j=cur(),o=S.all.find(x=>x.id===b.dataset.kggop);if(!j||!o||!j.kg)return;
  const v=await ask({title:`Chuyển file sang ${o.code}?`,text:`${j.kg.f.length} file khách gửi của ${j.code} sẽ chuyển vào thư mục OneDrive của ${o.code}${o.company?" ("+o.company+")":""}. Lô ${j.code} vẫn còn, không cần nữa thì tự xoá.`,ok:"Chuyển file"});if(!v)return;
  b.disabled=true;b.textContent="Đang chuyển…";let r;
  try{const u=window.firebase&&firebase.auth().currentUser;if(!u)throw new Error("Chưa đăng nhập.");
    r=await(await fetch(PUSH_URL,{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({kgop:{op:"gop",tu:j.id,den:o.id},token:await u.getIdToken()})})).json()}catch(x){r={ok:false,msg:x.message||String(x)}}
  if(r.ok){const m=S.all.find(x=>x.id===j.id)||j;m.kg=r.kg;const n=S.all.find(x=>x.id===o.id);if(n&&r.od&&!n.od)n.od=r.od;toast(`Đã chuyển file sang ${o.code}.`)}else toast("Chưa chuyển được: "+(r.msg||"lỗi máy chủ"));
  if(cur()&&cur().id===j.id)renderDetail(true)});

/* ---------- Cần ở bước này ---------- */
const PH_HQ=["Đang khai báo",...HQWAIT];
const phCtIn=j=>ctShow(j)&&(j.status==="Nhận & kiểm tra chứng từ"||ctHas(j)); // chứng từ nằm trong khung này, còn lại nằm ở dòng Chứng từ
function phNow(j){
  if(!isOpen(j.status)||j.kind==="vv")return "";
  if(j.svcPending)return `<section class="ph-c now ph-form">${lotSec(j)}</section>`;
  const i=stIdx(j.status),sv=svcOf(j),hq=sv!=="VC",vc=sv!=="HQ",truck=isTruck(j),ed=canEdit(),B=[],need=needF(j),cov=new Set(["lfd","cutoff"]),nt=new Set(need.map(x=>x[0]));
  const miss=(f,t)=>{if(!nt.has(f))return "";cov.add(f);return ed?`<button type="button" class="ph-miss" data-lotneed="${f}" title="Bấm để điền">${t}</button>`:`<b class="mo">${t}</b>`};
  let tag="",tc="r",viec=need.length,ctn=0;
  B.push(tkSugHtml(j));
  if(phCtIn(j)){ctn=ctMiss(j).length;B.push(ctBox(j,j.status!=="Nhận & kiểm tra chứng từ"))}
  if(i<=1){
    const T=phTien(j);
    if(j.summary)B.push(phR("Yêu cầu",`<span class="ph-tx">${esc(j.summary)}</span>`));
    if(j.questions)B.push(phR("Hỏi lại",`<span class="ph-tx am">${esc(j.questions)}</span>`));
    if(T.length)B.push(phTienO(j,T));
    B.push(`<div class="ph-ac">${ed?`<button type="button" class="ph-b f" data-phopen="bg">${svi("rcpt")}${T.length?"Xem, sửa giá":"Nhập báo giá"}</button>`:""}${T.length?`<button type="button" class="ph-b f" data-act="copyQuote">${svi("copy")}Copy báo giá</button>`:""}</div>`);
    tag=j.quoteSentAt?"Đã gửi báo giá "+dmy(j.quoteSentAt).slice(0,5):T.length?"Chưa gửi báo giá":"Chưa báo giá";tc=j.quoteSentAt?"g":"a"}
  else if(hq&&PH_HQ.includes(j.status)){const s=phTkSt(j);
    if(j.tkNo)B.push(phR("Tờ khai",(s.h||`<b class="mo">Chưa tra</b>`)+(lnShow(j)&&i>=stIdx("Đã truyền tờ khai")?phLane(lnShow(j)):miss("lane","Chưa có luồng"))+(s.w?`<small>${esc(s.w)}</small>`:""),ed?phTra(j,"Tra"):""));
    else B.push(phR("Tờ khai",miss("tkNo","Chưa có số")||`<b class="mo">Chưa có số</b>`,ed?`<button type="button" class="ph-b" data-act="tkFile" title="Chọn tệp ToKhaiHQ7N / ToKhaiHQ7X của ECUS: tự điền số tờ khai, ngày, luồng, mã HQ, MST, B/L">${svi("file")}Nhập từ ECUS</button>`:""));
    if(j.hqOfficer&&i>=stIdx("Trình tờ khai cho Hải quan"))B.push(phR("Cán bộ HQ",`<b>${esc(j.hqOfficer)}</b>`));
    if(mvTq(j)||j.mvAt){B.push(phMv(j));if(mvMissing(j))viec++}
    if(phKe(j))B.push(`<div class="ph-ac">${phKe(j)}</div>`+phKhung(j))}
  else if(vc&&(i===stIdx("Chờ điều xe")||i===stIdx("Đang vận chuyển"))){
    const w=xeWhen(j.pickAt),rt=j.pol||j.pod?`${esc(j.pol||"?")} → ${esc(j.pod||"?")}`:"";
    B.push(phR("Lấy hàng",(w?`<b>${esc(w)}</b>`:miss("pickAt","Chưa có giờ lấy"))+(rt?`<small>${rt}</small>`:"")+miss("pol","Chưa có nơi lấy")+miss("pod","Chưa có nơi giao")));
    B.push(phR("Xe",(j.truck?`<b>${esc(j.truck)}</b>`:miss("truck","Chưa có biển số"))+(j.carrier?`<small>${esc(j.carrier)}</small>`:miss("carrier","Chưa có nhà xe"))+(truck&&j.cont?`<small>${esc(j.cont)}</small>`:""),phCp(j.truck,"biển số xe")));
    B.push(phR("Tài xế",j.driver||j.driverTel?`<b>${esc(j.driver||"Tài xế")}</b>${j.driverTel?`<small>${esc(j.driverTel)}</small>`:""}`:ed?`<button type="button" class="ph-miss nh" data-lotneed="driver">Thêm tên, số điện thoại</button>`:`<b class="mo">Chưa ghi</b>`,phCall(telOf(j.driverTel)||telOf(j.driver),j.driver)));
    if(!truck&&j.yard)B.push(phR("Hạ rỗng",`<b>${esc(j.yard)}</b>`));
    if(hq){B.push(phMv(j));if(mvMissing(j))viec++}
    B.push(`<div class="ph-ac"><button type="button" class="ph-b f" data-act="xeMsg" title="Chép sẵn tin cho tài xế / nhà xe: giờ lấy, nơi lấy, nơi giao, cont, hạn. Dán Zalo">${svi("send")}Chép tin cho nhà xe</button></div>`)}
  else if(i>=stIdx("Bảng kê / debit")){const T=phTien(j),db=dbOn(j);
    if(T.length){B.push(phTienO(j,T));
      T.forEach(x=>{const cc=T.length>1?" "+x.c:"";if(x.fee)B.push(phR("Phí dịch vụ"+cc,`<b>${fmt(x.fee,x.c)}</b>${x.vat?`<small>VAT ${x.rate}%: ${fmt(x.vat,x.c)}</small>`:""}`));
        if(x.ch){const N=(j.quote||[]).filter(q=>q.ch&&(q.currency||"VND")===x.c&&num(q.qty)*num(q.price)>0).map(q=>q.name+(num(q.qty)>1?" x"+q.qty:""));B.push(phR("Chi hộ"+cc,`<b>${fmt(x.ch,x.c)}</b><small>${esc(N.slice(0,3).join(", "))}${N.length>3?` và ${N.length-3} khoản`:""}</small>`))}})}
    else if(db)B.push(`<p class="ph-em">Lô chưa có dòng phí nào.</p>`);
    if(db){
      if(j.debitDate)B.push(phR("Debit",`<b>${phVnd(num(j.debitAmount),j.debitCurrency)}</b><small>gửi ${dmy(j.debitDate).slice(0,5)}${j.paidDate?", đã thu "+dmy(j.paidDate).slice(0,5):", chờ thu"}</small>`,phCp(num(j.debitAmount)?String(num(j.debitAmount)):"","số tiền debit")));
      B.push(`<div class="ph-ac">${ed?`${T.length?"":`<button type="button" class="ph-b f" data-phopen="bg">${svi("rcpt")}Nhập phí</button>`}<button type="button" class="ph-b f" data-act="draftDebit">${svi("file")}${j.debit?"Mở debit":"Soạn debit"}</button>`:""}${T.length?`<button type="button" class="ph-b f" data-act="copyQuote">${svi("copy")}Copy báo giá</button>`:""}${boss()&&j.debitDate&&!j.paidDate?`<button type="button" class="ph-b f" data-act="debitPaid">${svi("okc")}Đã thu tiền</button>`:""}</div>`);
      tag=j.paidDate?"Đã thu tiền":j.debitDate?"Chờ thu tiền":"Chưa gửi debit";tc=j.paidDate?"g":j.debitDate?"a":"r"}
    else{const th=num(j.debitAmount),ch=num(j.cost);tag=j.paidDate?"Đã thu tiền":th?"":"Chưa có tiền thu";tc=j.paidDate?"g":"a";
      if(!T.length)B.push(`<div class="ph-tien"><div><span>Thu</span><b>${fmt(th,"VND")} đ</b></div><div><span>Lãi</span><b class="${th-ch<0?"bad":"ok"}">${fmt(th-ch,"VND")} đ</b></div></div>`)}}
  const con=need.filter(([f])=>!cov.has(f));
  if(con.length)B.push(`<div class="ph-ft"><span>Còn trống</span>${con.map(([f,l])=>ed?`<button type="button" class="ph-miss" data-lotneed="${f}">${esc(l)}</button>`:`<b class="mo">${esc(l)}</b>`).join("")}</div>`);
  if(!tag){const n=viec+ctn;const c=j.tkCheck,tq=c&&c.ok&&tqKind(c.status)==="tq",cho=PH_HQ.includes(j.status)?!tq&&(!!c||i>stIdx("Đang khai báo")):hq&&!!j.tkNo&&!j.mvAt&&!mvTq(j); // tờ khai chưa thông quan / chưa tra thì chưa gọi là đủ
    tag=!n?cho?"":"Đã đủ":!viec?`Thiếu ${ctn} chứng từ`:`Còn ${n} việc`;tc=n?"r":"g"}
  const h=B.filter(Boolean).join("");
  return h?phC("Cần ở bước này",h,tag?`<em class="ph-tag m-${tc}">${tag}</em>`:"","now"):""}

/* ---------- Còn treo: cược, trả rỗng, nợ C/O, thuế bảo lãnh, KTCN ---------- */
function phTreo(j){const R=[],ed=canEdit(),i=isOpen(j.status)?stIdx(j.status):99,vc=svcOf(j)!=="HQ"&&!isTruck(j)&&!j.svcPending,id=esc(j.id),xk=j.type==="Khai HQ xuất";
  if(j.svcPending||j.status===FAIL)return "";
  const kd=ktcnDue(j);
  if(kd)R.push(`<div class="ph-kt${dayDiff(kd)<=3?" bad":""}"><span>Chưa thông quan: nộp <b>kết quả kiểm tra chuyên ngành</b> trước <b>${esc(dmy(kd))}</b>. Trễ thì khách có thể bị cấm mang hàng về bảo quản.${ktcnNote(j)}</span>${ktcnBtns(j)}</div>`);
  if(isHQ(j))TREO.filter(t=>!t.nhap||!xk).forEach(t=>{const b=(v,tx,x)=>`<button type="button" class="ph-b${x||""}" data-treo="${t.k}" data-v="${v}" data-id="${id}">${tx}</button>`;
    if(j[t.done]){if(isOpen(j.status))R.push(phR(esc(t.l),`<b class="ok">${esc(t.ok)}</b><small>${esc(dmy(ymd(new Date(j[t.done]))))}</small>`,ed?b("undo","Bỏ"," lt"):""));return}
    if(!j[t.on])return;const d=treoHan(j,t),n=dayDiff(d);
    R.push(phR(esc(t.l),`<b class="${n!==null&&n<0?"bad":n!==null&&n<=7?"am":""}">${d?treoLeft(n)[0].toUpperCase()+treoLeft(n).slice(1):"Chưa có hạn"}</b>${d?`<small>hạn ${esc(dmy(d).slice(0,5))}</small>`:""}`,ed?b("edit",svi("pen")," ph-ib lt")+b("done",esc(t.ok)):""))});
  if(vc){
    if(j.deposit!=="Không có cược"&&(i>=stIdx("Bảng kê / debit")||j.deposit==="Chưa hoàn")&&!(j.deposit==="Đã hoàn"&&i===99))
      R.push(phR("Cược cont",j.deposit==="Đã hoàn"?`<b class="ok">Đã hoàn</b>`:`<b class="bad">${j.deposit||"Chưa ghi"}</b>`,ed&&j.deposit!=="Đã hoàn"?`<button type="button" class="ph-b" data-set="deposit" data-v="Đã hoàn">Đã hoàn</button>${j.deposit?"":`<button type="button" class="ph-b lt" data-set="deposit" data-v="Không có cược">Không cược</button>`}`:""));
    if(!xk&&i>=stIdx("Đang vận chuyển")&&i<99){
      if(j.emptyAt)R.push(phR("Trả rỗng",`<b>Đã trả ${dmy(j.emptyAt).slice(0,5)}</b>${j.yard?`<small>${esc(j.yard)}</small>`:""}`));
      else R.push(phR("Trả rỗng",`<b class="am">Chưa trả</b><small>${[j.det?"hạn "+dmy(j.det).slice(0,5):"",i>stIdx("Đang vận chuyển")&&j.yard?esc(j.yard):""].filter(Boolean).join(" · ")}</small>`,ed?`<button type="button" class="ph-b" data-phempty>Đã trả</button>`:""))}}
  return R.length?phC("Còn treo",R.join(""),"","treo"):""}
async function phEmpty(j){if(!canEdit()){viewWarn();return}
  const v=await ask({title:"Đã trả cont rỗng",text:j.code+": ghi ngày trả rỗng để app thôi nhắc hạn.",ok:"Lưu",fields:[{id:"d",label:"Ngày trả",type:"date",value:TODAY(),required:true}]});
  if(!v||!v.d)return;j.emptyAt=v.d;delete j.emptyAuto;logH(j,{kind:"note",note:"Đã trả rỗng "+dmy(v.d)});queueSave(j);renderAll(true)}

/* ---------- Số của lô, Khách và kho ---------- */
const phEd=()=>canEdit()?`<button type="button" class="ph-ed" data-lot="edit">Sửa</button>`:"";
const CN_MAX=6;
function phSo(j){const R=[],sv=svcOf(j),hq=sv!=="VC",truck=isTruck(j),xk=j.type==="Khai HQ xuất",ed=canEdit(),st=isOpen(j.status)?j.status:"",trongKhung=PH_HQ.includes(st);
  if(hq&&j.tkNo){const s=phTkSt(j);
    R.push(phR("Tờ khai",`<b>${esc(j.tkNo)}</b><small>${[j.tkDate?dmy(j.tkDate).slice(0,5):"",j.hqCode,j.hqName].filter(Boolean).map(esc).join(" · ")}</small>${trongKhung?"":phLane(lnShow(j))+s.h}`,phCp(j.tkNo,"số tờ khai")))}
  if(hq&&j.hqOfficer&&!(trongKhung&&stIdx(st)>=stIdx("Trình tờ khai cho Hải quan")))R.push(phR("Cán bộ HQ",`<b>${esc(j.hqOfficer)}</b>`));
  if(j.bl)R.push(phR(xk?"Booking":"B/L",`<b>${esc(j.bl)}</b>`,phCp(j.bl,xk?"số booking":"số B/L")));
  if(truck){if(j.cont)R.push(phR("Xe tải",`<b>${esc(j.cont)}</b>${j.cbm?`<small>${esc(j.cbm)} m³</small>`:""}`))}
  else{const P=cnGet(j),ns=P.nums.filter(Boolean),RR=j.contRet||{},all=S.phCn===j.id||ns.length<=CN_MAX,L=all?ns:ns.slice(0,CN_MAX-1);
    if(!ns.length&&P.size)R.push(phR("Cont",`<b>${esc(P.size)}</b><small>chưa có số cont</small>`));
    L.forEach((n,k)=>{const ok=cnOk(n);R.push(phR(k?"":"Cont",`<b class="${ok===false?"bad":""}">${esc(n)}</b>${!k&&P.size?`<small>${esc(P.size)}</small>`:""}${ok===false?ed?`<button type="button" class="ph-sai" data-lotneed="cont">${svi("warn")}Sai số, xem lại</button>`:`<small class="bad">${svi("warn")}Sai số</small>`:""}${RR[n]?`<small>trả rỗng ${dmy(RR[n]).slice(0,5)}</small>`:""}`,phCp(n,"số cont")))});
    if(ns.length>1)R.push(`<div class="ph-ac nh">${all?"":`<button type="button" class="ph-b lt" data-phcn>Xem đủ ${ns.length} cont</button>`}<button type="button" class="ph-b lt" data-copyv="${esc(ns.join(", "))}">${svi("copy")}Chép cả ${ns.length} số cont</button></div>`)}
  if(j.refs||j.incoterm)R.push(phR(j.refs?"Invoice":"Incoterm",`<b>${esc(j.refs||j.incoterm)}</b>${j.refs&&j.incoterm?`<small>${esc(j.incoterm)}</small>`:""}`,phCp(j.refs,"số invoice / booking")));
  if(j.coNeed==="Có")R.push(phR("C/O",`<b class="${j.coStatus==="Đã cấp"?"ok":"am"}">${esc(j.coStatus||"Cần xin")}</b><small>${esc([j.coForm&&"Form "+j.coForm,j.coNo,j.coDate&&dmy(j.coDate)].filter(Boolean).join(" · "))}</small>`,phCp(j.coNo,"số C/O")));
  if(hq&&j.tkNo&&!trongKhung){if(!["Chờ điều xe","Đang vận chuyển"].includes(st)&&(mvTq(j)||j.mvAt))R.push(phMv(j));
    const xe=["Chờ điều xe","Đang vận chuyển"].includes(st);
    R.push(`<div class="ph-ac nh">${ed&&(j.tkCheck||!xe)?phTra(j,j.tkCheck?"Tra lại tờ khai":"Tra tờ khai"):""}${phKe(j)}</div>`+phKhung(j))}
  if(hq&&tkX(j).length)R.push(tkXBox(j,true));
  const tl=hq?tkTimeline(j):"";if(tl)R.push(`<details class="ph-tl"><summary>Dòng thời gian tờ khai</summary>${tl}</details>`);
  return phC("Số của lô",R.join("")||`<p class="ph-em">Chưa có số nào.</p>`,phEd(),"so")}
function phKhach(j){const R=[],vc=svcOf(j)!=="HQ",st=isOpen(j.status)?j.status:"",xe=["Chờ điều xe","Đang vận chuyển"].includes(st),mst=String(j.mst||"").trim(),dk=j.custName&&j.custMst===mst.replace(/[^\d-]/g,"")?j.custName:"";
  const ten=j.company||dk,sai=/ngừng|đóng|giải thể/i.test(j.custStatus||"")&&dk;
  if(ten||mst)R.push(phR("Khách",`<b>${esc(ten||"Chưa có tên")}</b>${mst?`<small>MST ${esc(mst)}</small>`:""}${dk&&j.company&&slug(dk)!==slug(j.company)?`<small>Đăng ký thuế: ${esc(dk)}</small>`:""}${sai?`<small class="bad">${svi("warn")}${esc(j.custStatus)}</small>`:""}`,phCp(mst||ten,mst?"MST":"tên khách")));
  if(j.contact){const t=telOf(j.contact);R.push(phR("Liên hệ",`<b>${esc(telCut(j.contact)||t)}</b>${t&&telCut(j.contact)?`<small>${esc(t)}</small>`:""}`,phCall(t,telCut(j.contact))))}
  if(j.cargo)R.push(phR("Hàng",`<span class="ph-tx">${esc(j.cargo)}</span>`));
  if(!xe&&(j.pol||j.pod))R.push(phR(vc?"Lấy, giao":"Tuyến",`<span class="ph-tx">${esc(j.pol||"?")} → ${esc(j.pod||"?")}</span>${vc&&j.pickAt?`<small>${esc(xeWhen(j.pickAt))}</small>`:""}`));
  if(vc&&!xe&&(j.truck||j.carrier))R.push(phR("Xe",`<b>${esc(j.truck||j.carrier)}</b>${j.truck&&j.carrier?`<small>${esc(j.carrier)}</small>`:""}`,phCp(j.truck,"biển số xe")));
  if(vc&&!xe&&(j.driver||j.driverTel))R.push(phR("Tài xế",`<b>${esc(j.driver||"Tài xế")}</b>${j.driverTel?`<small>${esc(j.driverTel)}</small>`:""}`,phCall(telOf(j.driverTel)||telOf(j.driver),j.driver)));
  if(stIdx(j.status)>1||!isOpen(j.status)){if(j.questions)R.push(phR("Hỏi lại",`<span class="ph-tx am">${esc(j.questions)}</span>`));if(j.summary)R.push(`<div class="ph-note">${svi("note")}<span>${esc(j.summary)}</span></div>`)}
  return phC("Khách và kho",R.join("")||`<p class="ph-em">Chưa có thông tin khách.</p>`,phEd(),"kh")}
/* Việc riêng: thu chi (ô sửa ngay trong phiếu) */
function phThu(j){const h=thuChi(j);return h?`<section class="ph-c ph-form thu"><h4>Thu chi</h4><div class="sec lot">${h}</div></section>`:""}

/* ---------- các dòng bấm mới mở ---------- */
const phIt=(j,k,ic_,t,v,c,b)=>{const o=phOn(j,k);return `<div class="ph-it${o?" mo":""}" data-phk="${k}"><button type="button" class="ph-rb" data-phopen="${k}" aria-expanded="${o}" aria-controls="ph-${k}">${svi(ic_)}<b>${t}</b><span class="ph-v${c?" m-"+c:""}">${v}</span>${svi("chev")}</button><div class="ph-bd" id="ph-${k}"${o?"":" hidden"}>${b}</div></div>`};
function phChatV(j){const n=j.chatN||0,u=phOn(j,"chat")?0:chatUnread(j);
  if(u)return [`<em class="ph-moi">${u} tin mới</em>`,""];
  return [n?`${n} tin${j.chatAt?", mới nhất "+ctWhen(j.chatAt).replace(" hôm nay",""):""}`:j.chatAt?"Mới nhất "+ctWhen(j.chatAt).replace(" hôm nay",""):"Chưa có tin",""]}
function phChatRow(j){const v=document.querySelector('#detail [data-phopen="chat"] .ph-v'),u=phOn(j,"chat")?0:chatUnread(j);if(v)v.innerHTML=phChatV(j)[0];
  const b=document.querySelector("#detail .ph-bar [data-dbar=chat]");if(b){b.querySelector("em")?.remove();if(u)b.insertAdjacentHTML("beforeend",`<em>${u>9?"9+":u}</em>`)}}
function phList(j){const L=[],op=isOpen(j.status),ed=canEdit(),dd=j.deadline?dayDiff(j.deadline):null,tasks=j.tasks||[];
  if(op||j.deadline)L.push(phIt(j,"han","cal","Thời hạn xử lý",!j.deadline?"Chưa đặt":dmy(j.deadline).slice(0,5)+(op?dd<0?`, quá ${-dd} ngày`:dd===0?", hôm nay":`, còn ${dd} ngày`:""),op&&dd!==null&&dd<0?"r":op&&dd!==null&&dd<=2?"a":"",dlRow(j)));
  if(op)L.push(phIt(j,"blk","warn","Vướng mắc",j.blocker?esc(j.blocker):"Không",j.blocker?"a":"",`<label class="fld blk"><span>Vì sao lô đang đứng (để trống nếu không vướng)</span><input id="f-blocker" data-f="blocker" value="${esc(j.blocker||"")}" placeholder="VD: Chờ khách gửi C/O bản sửa"></label>`));
  if(team()){const [v,c]=phChatV(j);L.push(phIt(j,"chat","chat","Trao đổi",v,c,chatSec(j)))}
  else L.push(phIt(j,"viec","sqchk","Việc cần làm",tasks.length?`${tasks.filter(t=>t.done).length}/${tasks.length} xong`:"Chưa có","",secViec(j)));
  if(ctShow(j)&&!phCtIn(j))L.push(phIt(j,"ct","file","Chứng từ","Đủ","g",ctBox(j)));
  if(!j.svcPending){const T=phTien(j);L.push(phIt(j,"bg","rcpt","Báo giá",T.length?T.map(x=>phVnd(x.tong,x.c)).join(" + ")+(j.quoteSentAt?", đã gửi":""):"Chưa báo giá",T.length?"":"a",secGia(j)))}
  const n=(j.images||[]).length+(j.files||[]).length+(j.links||[]).length;
  L.push(phIt(j,"src","clip","Tài liệu",[n?n+" tệp":"",j.od?"có thư mục OneDrive":""].filter(Boolean).join(", ")||"Chưa có","",secNguon(j)+(odJob(j)?odSecHtml(j):"")));
  const H=j.history||[],la=H[H.length-1];L.push(phIt(j,"ls","hour","Lịch sử",la?"Gần nhất "+ctWhen(la.at).replace(" hôm nay",""):"Chưa có","",secSu(j)));
  return `<section class="ph-c ph-li" aria-label="Các mục của lô">${L.join("")}</section>`}
function phBar(j){const ed=canEdit(),op=isOpen(j.status),nx=ed&&op?nextStage(j):null,u=phOn(j,"chat")?0:chatUnread(j);
  const go=nx?`<button type="button" class="ph-go" data-dbar="next" data-nx-id="${esc(j.id)}" title="Chuyển sang bước ${esc(nx)}"><span>${nx===DONE?"Hoàn thành lô":"Sang "+esc(SHORT[nx]||nx)}</span>${svi("right")}</button>`:!op&&ed?`<button type="button" class="ph-go lt" data-st="${esc(STAGES[0])}">Mở lại lô</button>`:"";
  const n=(team()?`<button type="button" data-dbar="chat" aria-label="Nhắn trong lô" title="Nhắn trong lô">${svi("chat")}${u?`<em>${u>9?"9+":u}</em>`:""}</button>`:"")+(ed?`<button type="button" data-act="srcFile" aria-label="Thêm ảnh, tệp" title="Thêm ảnh, tệp">${svi("clip")}</button>`:"");
  return go||n?`<div class="ph-bar" role="toolbar" aria-label="Thao tác nhanh">${go}${n?`<div class="ph-bi">${n}</div>`:""}</div>`:""}

/* ---------- cả phiếu ---------- */
function phHtml(j){const nx=isOpen(j.status)?nextStage(j):null,vw=lotViewOn(j)||!isOpen(j.status)&&!(S.lotEdit||{})[j.id];
  const ten=[...new Set(S.jobs.flatMap(x=>[x.fwd,x.company]).filter(Boolean))],muc=[...new Set(S.jobs.flatMap(x=>(x.quote||[]).map(q=>q.name)).filter(Boolean))];
  return `<div class="d ph">${phTop(j)}
    ${phHead(j)}${phRail(j)}
    <div id="stpop" class="ph-sp2" hidden role="dialog" aria-label="Chọn bước">${nx?`<button type="button" class="ph-b f stp-next" data-st="${esc(nx)}">Sang bước tiếp: ${esc(nx)}</button>`:""}<div id="stagebar">${stagesHtml(j)}</div></div>
    ${phAlerts(j)}${kgBox(j)}${remList(j)}${pinBox(j)}${phHan(j)}
    <div id="copyFallback"></div>
    ${phNow(j)}
    <div class="ph-hai">${phTreo(j)}${j.svcPending?"":vw?phSo(j)+phKhach(j):`<section class="ph-c ph-form full">${lotSec(j)}</section>`}${phThu(j)}</div>
    ${phList(j)}
    <p class="ph-ch">Tạo ${new Date(j.createdAt||Date.now()).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit",year:"numeric"})}${j.createdByName?", "+esc(j.createdByName):""}</p>
    <datalist id="names">${ten.map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
    <datalist id="items">${[...new Set(FEE_PRESET().map(x=>x[0]).concat(muc.filter(n=>!CH_PRESET.some(c=>c[0]===n))))].map(n=>`<option value="${esc(n)}">`).join("")}</datalist><datalist id="chitems">${CH_PRESET.map(c=>`<option value="${esc(c[0])}">`).join("")}</datalist>
    ${phBar(j)}</div>`}
/* tiêu đề dài thì xuống dòng, ô tự cao theo chữ */
function phGrow(){const t=$("#f-title");if(!t||t.tagName!=="TEXTAREA")return;t.style.height="auto";t.style.height=t.scrollHeight+"px"}
addEventListener("resize",()=>requestAnimationFrame(phGrow));
document.addEventListener("input",e=>{const t=e.target;if(t.id==="f-title"&&t.tagName==="TEXTAREA"){if(/\n/.test(t.value)){const p=t.selectionStart;t.value=t.value.replace(/\s*\n\s*/g," ");t.setSelectionRange(p,p)}phGrow()}},true);
document.addEventListener("keydown",e=>{if(e.target.id==="f-title"&&e.key==="Enter"&&!e.isComposing){e.preventDefault();e.target.blur()}},true);

/* mở / đóng một dòng. Đang đóng mà có phần khác cần ô bên trong (thông báo, ghim, Nhắn) thì gọi phReveal */
function phSet(k,on){const j=cur(),it=document.querySelector(`#detail .ph-it[data-phk="${k}"]`);if(!j||!it)return null;
  const b=it.querySelector(":scope>.ph-rb"),d=it.querySelector(":scope>.ph-bd");if(on)S.phO[j.id+":"+k]=1;else delete S.phO[j.id+":"+k];
  it.classList.toggle("mo",on);b.setAttribute("aria-expanded",String(on));d.hidden=!on;
  if(on&&k==="chat"){chatPaint(j.id);const L=$("#chatList");if(L)L.scrollTop=L.scrollHeight;phChatGrow();msgKb(L);if(chatUnread(j)){chatMarkSeen(j);renderMain()}else chatMarkSeen(j)}
  if(k==="chat")phChatRow(j);
  return it}
const phCalm=()=>matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth";
function phTo(x){const D0=$("#detail");if(!x||!D0)return;const top=x.getBoundingClientRect().top-D0.getBoundingClientRect().top+D0.scrollTop-66;D0.scrollTo({top:Math.max(0,top),behavior:phCalm()})}
function phReveal(sel){const x=document.querySelector("#detail "+sel);if(!x)return null;
  for(let p=x.parentElement;p&&p.id!=="detail";p=p.parentElement){if(p.tagName==="DETAILS")p.open=true;if(p.classList.contains("ph-bd")&&p.hidden)phSet(p.closest(".ph-it").dataset.phk,true)}return x}
function phMenuShow(on,kb){const m=$("#phMenu"),b=document.querySelector("#detail [data-phmenu]");if(!m||!b)return;m.hidden=!on;b.setAttribute("aria-expanded",String(on));
  if(on){if(KB_NOW)m.querySelector("button")?.focus()}else if(kb)b.focus()}
document.addEventListener("click",e=>{const T=e.target;if(!T.closest)return;const M=$("#phMenu");
  if(M&&!M.hidden){const it=T.closest("#phMenu button");if(!T.closest("[data-phmenu]")&&!(it&&it.dataset.act==="del"))setTimeout(()=>phMenuShow(false),0)}
  const b=T.closest("#detail [data-phmenu],#detail [data-phopen],#detail [data-phto],#detail [data-phempty],#detail [data-phcn]");if(!b||b.disabled)return;const j=cur();if(!j)return;
  if(b.hasAttribute("data-phmenu"))return phMenuShow($("#phMenu").hidden);
  if(b.hasAttribute("data-phempty"))return void phEmpty(j);
  if(b.hasAttribute("data-phcn")){S.phCn=j.id;renderDetail(true);return}
  if(b.dataset.phto)return phTo(document.querySelector("#detail .ph-c."+b.dataset.phto));
  const k=b.dataset.phopen,row=b.classList.contains("ph-rb"),on=row?!phOn(j,k):true,it=phSet(k,on);if(!it||!on)return;
  const r=it.getBoundingClientRect(),h=$("#detail").getBoundingClientRect();
  if(!row||r.bottom>h.bottom-90)phTo(it);
  if(!row&&k==="blk"&&!KB_NOW)setTimeout(()=>$("#f-blocker")?.focus({preventScroll:true}),320)});
document.addEventListener("keydown",e=>{const M=$("#phMenu");if(!M||M.hidden)return;
  if(e.key==="Escape"){e.preventDefault();e.stopPropagation();phMenuShow(false,true);return}
  if(!["ArrowDown","ArrowUp","Home","End"].includes(e.key))return;e.preventDefault();
  const B=[...M.querySelectorAll("button")],i=B.indexOf(document.activeElement);B[e.key==="Home"?0:e.key==="End"?B.length-1:(i+(e.key==="ArrowDown"?1:-1)+B.length)%B.length].focus()},true);
document.addEventListener("toggle",e=>{const d=e.target;if(d&&d.matches&&d.matches("details[data-phod]"))S.odOpen=d.open?d.dataset.phod:null},true);
