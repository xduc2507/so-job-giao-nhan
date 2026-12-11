/* ===== Hiện đại hoá 12/2026 =====
   1. Thẻ trượt từ cột cũ sang cột mới khi chuyển bước (kể cả khi bấm Hoàn tác)
   2. Chấm tiến độ trên thẻ: mỗi chấm là một bước trong tuyến của lô
   3. Ctrl+K gõ lệnh: "1234 tiếp", "1234 kiểm hóa", "gấp 1234", "giao 1234 Lan", "vv gọi khách", "lô mới …"
   4. Tạo lô nhanh từ một dòng chữ: tự tách khách, cont, số cont, hạn, dịch vụ, B/L, tờ khai, MST
   5. Xem nhanh: thêm chấm tiến độ và tin nhắn cuối
   6. Báo cáo: đường xu hướng 6 tháng và mũi tên so với tháng trước */
const hdRM=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const hdSeen=r=>r&&r.width>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
const hdCard=id=>document.querySelector(`#main .kb .kc[data-drag="${CSS.escape(id)}"]`);

/* ---------- 1. thẻ trượt (FLIP bằng một bản sao nổi trên bảng, không bị cột cắt mất) ---------- */
function kcRect(id){if(S.view!=="board")return null;const c=hdCard(id);if(!c)return null;const r=c.getBoundingClientRect();return hdSeen(r)?r:null}
function kcFlip(id,r0){if(!r0||hdRM()||S.view!=="board")return;const c=hdCard(id),kb=c&&c.closest(".kb");if(!c||!kb||!document.body.animate)return;
  const r1=c.getBoundingClientRect();if(!hdSeen(r1))return;const dx=r0.left-r1.left,dy=r0.top-r1.top;if(Math.abs(dx)<3&&Math.abs(dy)<3)return;
  const w=document.createElement("div");w.className="kb kc-flyw";w.setAttribute("aria-hidden","true");
  const g=c.cloneNode(true);["data-drag","data-open","data-peek","draggable"].forEach(a=>g.removeAttribute(a));g.classList.add("kc-fly");
  Object.assign(g.style,{width:r1.width+"px",height:r1.height+"px",margin:"0"});w.appendChild(g);kb.appendChild(w);
  /* chỗ đặt thật của khung cố định có thể lệch nếu cha có transform: đo rồi bù lại */
  const o=w.getBoundingClientRect(),bx=r1.left-o.left,by=r1.top-o.top;
  c.style.visibility="hidden";
  const a=g.animate([{transform:`translate(${bx+dx}px,${by+dy}px) scale(1.02)`,boxShadow:"0 22px 44px -14px rgba(20,20,40,.42)"},
    {transform:`translate(${bx}px,${by}px) scale(1)`,boxShadow:"0 1px 2px rgba(20,20,40,.08)"}],{duration:Math.min(620,360+Math.hypot(dx,dy)*.25),easing:"cubic-bezier(.2,.85,.25,1)",fill:"both"});
  const end=()=>{w.remove();c.style.visibility="";thuLand(c)};a.onfinish=end;a.oncancel=end}

/* ---------- 2. chấm tiến độ ---------- */
function jStepIdx(j){const r=route(j);let i=r.indexOf(j.status);if(i<0){const si=stIdx(j.status);i=r.filter(s=>stIdx(s)<=si).length-1}return [r,Math.max(0,i)]}
function jStepper(j,big){const [r,i]=jStepIdx(j);
  if(!big)return `<span class="kg-st kg-pb" role="img" aria-label="Bước ${i+1} trên ${r.length}: ${esc(j.status)}" title="Bước ${i+1}/${r.length}: ${esc(j.status)}"><i style="width:${Math.round((i+1)/r.length*100)}%"></i></span>`;
  return `<span class="kg-st${big?" big":""}" role="img" aria-label="Bước ${i+1} trên ${r.length}: ${esc(j.status)}" title="Bước ${i+1}/${r.length}: ${esc(j.status)}">${r.map((s,k)=>`<i class="${k<i?"d":k===i?"c":""}"${big?` title="${esc(SHORT[s]||s)}"`:""}></i>`).join("")}${big?`<em>${i+1}/${r.length}</em>`:""}</span>`}

/* ---------- 3. Ctrl+K gõ lệnh ---------- */
const hdAl=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
function ckJobs(tok){const t=hdAl(tok);if(t.length<2)return [];const open=S.jobs.filter(j=>isOpen(j.status));
  let a=open.filter(j=>{const c=hdAl(j.code);return c===t||c.endsWith(t)});if(a.length)return a.slice(0,3);
  if(/^\d{4,}$/.test(t))a=open.filter(j=>String(j.tkNo||"").endsWith(t)||hdAl(j.bl).endsWith(t)||hdAl(j.cont).includes(t));
  if(!a.length&&t.length>=3)a=open.filter(j=>hdAl(j.code).includes(t));return a.slice(0,3)}
const CK_AL=[[/^(tiep|next|buoc sau|sang buoc)$/,"__next"],[/^(lui|quay lai|buoc truoc)$/,"__prev"],[/^(xong|hoan thanh|done)$/,"Hoàn thành"],[/^(debit|bang ke)/,"Bảng kê / debit"],
  [/^(xe|dieu xe|cho xe)$/,"Chờ điều xe"],[/^(van chuyen|chay xe|dang chay)$/,"Đang vận chuyển"],[/^(khai|khai bao)$/,"Đang khai báo"],[/^(truyen|da truyen)/,"Đã truyền tờ khai"],
  [/^(trinh)/,"Trình tờ khai cho Hải quan"],[/^(kiem hoa|kh)$/,"Kiểm hóa"],[/^(ksmart|nhap ksmart)$/,"Nhập Ksmart"],[/^(chung tu|kiem tra)/,"Nhận & kiểm tra chứng từ"],[/^(bao gia)$/,"Báo giá"]];
function ckStage(j,words){const w=normName(words);if(!w)return null;const al=CK_AL.find(x=>x[0].test(w));
  if(al)return al[1]==="__next"?nextStage(j):al[1]==="__prev"?prevStage(j):al[1];
  const ws=w.split(" "),hit=s=>{const n=normName(s)+" "+normName(SHORT[s]||"");return ws.every(x=>n.includes(x))};
  return route(j).find(hit)||STAGES.find(hit)||null}
function ckActs(q){q=String(q||"").trim();if(q.length<3||!S.loaded||!canEdit())return [];const A=[],qn=normName(q);let m;
  const lb=j=>`${j.code}${j.title?" · "+String(j.title).slice(0,48):""}`;
  if((m=q.match(/^(?:lô mới|lo moi|tạo lô|tao lo|tạo job|tao job|job mới|job moi|\+)\s*(.*)$/i))){const t=m[1].trim(),p=qaParse(t);
    A.push({t:"act",ic:"pen",l:t?`Tạo lô mới: ${t}`:"Tạo lô mới",d:t?qaSum(p)||"Mở phiếu tạo job, tự điền các ô nhận ra":"Mở phiếu tạo job",run:()=>manualJob(undefined,t?p:null)});return A}
  if((m=q.match(/^(?:vv|việc vặt|viec vat)\s+(.+)$/i))){const t=m[1].trim();
    A.push({t:"act",ic:"sqchk",l:`Thêm việc vặt: ${t}`,d:"Tạo việc vặt mới, giao cho tôi",run:()=>{const v=vvNew("",t);if(!v)return;toast(`Đã thêm việc vặt ${v.code}.`,{kind:"ok"});if(S.view==="vv")renderMain()}});return A}
  if((m=qn.match(/^gap\s+(\S+)$/))){ckJobs(m[1]).forEach(j=>{const on=j.priority==="Gấp";
    A.push({t:"act",ic:"zap",l:`${on?"Bỏ Gấp":"Đánh Gấp"} · ${lb(j)}`,d:j.status,run:()=>hdUrg(j)})});return A}
  if((m=q.match(/^giao\s+(\S+)\s+(.+)$/i))&&team()){const who=normName(m[2]),P=peopleAll().filter(([id,n])=>normName(n).includes(who)||normName(id).startsWith(who));
    ckJobs(m[1]).filter(j=>!(boss()&&isMine(j))).forEach(j=>P.slice(0,3).forEach(([id,n])=>{if(whoOf(j)===id)return;
      A.push({t:"act",ic:"user",l:`Giao ${j.code} cho ${n}`,d:String(j.title||"").slice(0,60),run:()=>hdAsg(j,id,n)})}));return A}
  if((m=q.match(/^(\S+)\s+(.+)$/))){ckJobs(m[1]).forEach(j=>{const s=ckStage(j,m[2]);if(!s||s===j.status)return;
    A.push({t:"act",ic:"right",l:`${j.code} → ${SHORT[s]||s}`,d:`Đang ở “${SHORT[j.status]||j.status}”${j.title?" · "+String(j.title).slice(0,48):""}`,run:()=>moveAndRender(j,s)})})}
  return A}
function hdUrg(j){const old=j.priority||"";j.priority=old==="Gấp"?"Thường":"Gấp";logH(j,{kind:"note",note:j.priority==="Gấp"?"Đánh dấu gấp":"Bỏ đánh dấu gấp"});queueSave(j);renderAll(S.sel===j.id);
  toast(`${j.code}: ${j.priority==="Gấp"?"đã đánh Gấp":"đã bỏ Gấp"}`,{kind:"ok",act:"Hoàn tác",fn:()=>{j.priority=old;queueSave(j);renderAll(S.sel===j.id)}})}
function hdAsg(j,id,n){if(boss()&&isMine(j)){toast("Lô Việc riêng không giao cho người khác được.");return}const o=whoOf(j),on=j.assigneeName||"";j.assignee=id;j.assigneeName=n;logH(j,{kind:"note",note:"Giao cho "+n});queueSave(j);renderAll(S.sel===j.id);
  if(id!==me())postJobMsg(j,`📌 Giao job này cho @${n}`,{tags:[id],tagN:[n]});
  toast(`Đã giao ${j.code} cho ${n}.`,{kind:"ok",act:"Hoàn tác",fn:()=>{j.assignee=o;j.assigneeName=on;logH(j,{kind:"note",note:"Hoàn tác giao việc"});queueSave(j);renderAll(S.sel===j.id)}})}

/* ---------- 4. tạo lô nhanh từ một dòng chữ ---------- */
/* bỏ chữ loại hình công ty để khớp tên khách ngắn: "CÔNG TY TNHH HÒA PHÁT" ~ "Hòa Phát" */
const QA_LEGAL=/\b(?:cong ty|cty|c ty|tnhh|mtv|co phan|cp|jsc|co|ltd|limited|company|corp|corporation|inc|tm|dv|xnk|sx|thuong mai|dich vu|xuat nhap khau|san xuat|viet nam|vietnam|vn)\b/g;
const qaCore=s=>normName(s).replace(/[^a-z0-9 ]/g," ").replace(QA_LEGAL," ").replace(/\s+/g," ").trim();
function qaWho(n){const T=" "+normName(n).replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ")+" ",seen=new Set();let best=null;
  S.jobs.forEach(j=>[["fwd",j.fwd],["company",j.company]].forEach(([k,v])=>{if(!v||seen.has(k+v))return;seen.add(k+v);
    const full=normName(v).replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim(),core=qaCore(v),w=core.split(" ").filter(Boolean);let sc=0;
    if(full.length>=3&&T.includes(" "+full+" "))sc=1000+full.length;
    else if(core.length>=3&&T.includes(" "+core+" "))sc=500+core.length;
    else for(let L=w.length-1;L>=2&&!sc;L--)for(let i=0;i+L<=w.length;i++){const ph=w.slice(i,i+L).join(" ");if(ph.length>=5&&T.includes(" "+ph+" ")){sc=100+ph.length;break}}
    if(sc&&(!best||sc>best[2]))best=[k,v,sc]}));
  return best}
function qaParse(text){const t=String(text||"").trim(),o={},n=normName(t);let m,rest=t;const cut=re=>{rest=rest.replace(re," ")};
  const C=[];if((m=t.match(/(\d+)\s*[x×*]\s*(20|40|45)\s*'?\s*(hc|hq|gp|dc|rf|ot|fr|dv)?\b/i))){C.push(`${m[1]}x${m[2]}${(m[3]||"").toUpperCase().replace("HQ","HC")}`);cut(m[0])}
  else if((m=n.match(/(\d+)\s*(?:cont|container|cnt)\s*(20|40|45)?/))){C.push(`${m[1]}x${m[2]||"40"}`);cut(/\d+\s*(?:cont|container|cnt)\s*(?:20|40|45)?/i)}
  const cn=t.toUpperCase().match(/\b[A-Z]{4}\d{7}\b/g);if(cn){C.push(...cn);cut(/\b[A-Za-z]{4}\d{7}\b/g)}if(C.length)o.cont=C.join(" ");
  if((m=n.match(/(?:han|deadline|dl|truoc)\s*:?\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})/))){o.deadline=`${m[1].padStart(2,"0")}/${m[2].padStart(2,"0")}`;cut(/(?:hạn|han|deadline|dl|trước|truoc)\s*:?\s*\d{1,2}\s*[\/.\-]\s*\d{1,2}/i)}
  else if(/\b(?:han|trong)\s+hom nay\b/.test(n)){o.deadline=dmShow(TODAY());cut(/(?:hạn|han|trong)\s+(?:hôm|hom)\s+nay/i)}
  else if(/\b(?:han|truoc)\s+(?:ngay\s+)?mai\b/.test(n)){const d=new Date();d.setDate(d.getDate()+1);o.deadline=dmShow(ymd(d));cut(/(?:hạn|han|trước|truoc)\s+(?:ngày\s+|ngay\s+)?mai/i)}
  if(/\bhq\s*\+\s*(?:vc|xe)\b|khai\b.*\b(?:van chuyen|keo xe|xe)\b|\b(?:van chuyen|xe)\b.*\bkhai\b/.test(n))o.service="HQ+VC";
  else if(/\b(?:vc|van chuyen|keo xe|trucking|xe tai|xe cont|giao hang)\b/.test(n))o.service="VC";
  else if(/\b(?:hq|khai|to khai|thong quan|hai quan)\b/.test(n))o.service="HQ";
  if(o.service&&o.service!=="VC")o.hang=/\b(?:xuat|export)\b/.test(n)?"Xuất khẩu":"Nhập khẩu";
  if((m=t.match(/\b(?:b\/?l|bill|booking|bkg|hbl|mbl)\s*(?:no\.?|số|so)?\s*:?\s*([A-Z0-9][A-Z0-9\-]{5,})/i))){o.bl=m[1].toUpperCase();cut(m[0])}
  if((m=t.match(/(?:\b(?:tk|tờ khai|to khai)\s*:?\s*)?\b([13]\d{11})\b/i))){o.tkNo=m[1];cut(m[0])}
  if((m=n.match(/\bmst\s*:?\s*(\d{10}(?:-?\d{3})?)\b/))){o.mst=m[1];cut(/\bmst\s*:?\s*\d{10}(?:-?\d{3})?/i)}
  /* tên khách: tên đã có trong sổ (khớp cả tên, tên bỏ "công ty/tnhh…", hoặc ≥ 2 chữ liền nhau), sau đó "Cty …" / "công ty …" */
  const hit=qaWho(t);
  if(hit)o[hit[0]]=hit[1];
  else if((m=t.match(/\b(?:cty|c\.ty|công ty|cong ty)\s+(.+?)(?=\s*(?:[,;]|\d+\s*[x×*]\s*\d|\bhạn\b|\bhan\b|\bb\/?l\b|\btk\b|\bmst\b|$))/i)))o.company=("Cty "+m[1].trim()).replace(/\s+/g," ");
  /* tiêu đề: phần chữ còn lại sau khi tách cont, số cont, hạn, B/L, tờ khai, MST */
  o.title=rest.replace(/\s+/g," ").replace(/^[\s,;·\-–]+|[\s,;·\-–]+$/g,"").replace(/\s*([,;])\s*(?=[,;]|$)/g,"").trim()||t;
  return o}
function qaSum(p){return [p.fwd||p.company,p.cont,p.service&&({HQ:"Hải quan",VC:"Vận chuyển","HQ+VC":"Hải quan + Vận chuyển"})[p.service],p.deadline&&"hạn "+p.deadline,p.bl&&"B/L "+p.bl,p.tkNo&&"TK "+p.tkNo,p.mst&&"MST "+p.mst].filter(Boolean).join(" · ")}
function qaFill(f,st,p,ti){if(p.title)ti.value=dmShow(TODAY())+" - "+p.title;
  if(p.service)st.service=p.service;if(p.hang)st.hang=p.hang;
  ["fwd","company","bl","cont","tkNo","mst","deadline"].forEach(k=>{const i=f.querySelector(`[name="${k}"]`);if(i&&p[k]){i.value=p[k];i.classList.add("qa-fill")}});
  const n=["fwd","company","bl","cont","tkNo","mst","deadline","service"].filter(k=>p[k]).length;
  if(n){const note=f.closest(".sheet").querySelector("p.note");if(note)note.insertAdjacentHTML("beforebegin",`<p class="qa-note">${svi("ok")}Đã tự điền ${n} ô từ dòng chữ, ô tô màu là ô tự điền. Xem lại rồi bấm Tạo job.</p>`)}}

/* ---------- 5. xem nhanh: thêm chấm tiến độ + tin nhắn cuối ---------- */
function hdAgo(t){if(!t)return "";const s=(Date.now()-t)/1e3;if(s<60)return "vừa xong";if(s<3600)return Math.floor(s/60)+" phút trước";if(s<86400)return Math.floor(s/3600)+" giờ trước";
  const d=new Date(t);return Math.floor(s/86400)<7?Math.floor(s/86400)+" ngày trước":`${String(d.getDate()).padStart(2,"0")}/${String(d.getMonth()+1).padStart(2,"0")}`}
function peekExtra(j){return `${jStepper(j,1)}${j.chatLast?`<p class="pk-m">${svi("chat")}<span><b>${esc(nmClean(j.chatByName||j.chatBy||""))}</b> ${esc(j.chatLast)}<small>${hdAgo(j.chatAt)}</small></span></p>`:""}`}

/* ---------- 6. báo cáo: xu hướng 6 tháng ---------- */
const hdMAdd=(m,k)=>{const d=new Date(+m.slice(0,4),+m.slice(5,7)-1+k,1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
function hdSpark(v,cls){const W=70,H=26,P=3,mx=Math.max(...v),mn=Math.min(...v),sp=mx-mn||1,x=i=>P+i*(W-2*P)/(v.length-1),y=a=>H-P-(a-mn)/sp*(H-2*P);
  const pts=v.map((a,i)=>`${x(i).toFixed(1)},${y(a).toFixed(1)}`).join(" "),L=v.length-1;
  return `<svg class="rp-sv ${cls}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><polygon points="${P},${H-P} ${pts} ${x(L).toFixed(1)},${H-P}" class="a"/><polyline points="${pts}" class="l"/><circle cx="${x(L).toFixed(1)}" cy="${y(v[L]).toFixed(1)}" r="2.6" class="p"/></svg>`}
function rpSpark(el){const box=el.querySelector(".rp-k");if(!box||!S.rpMonth)return;const ms=[...Array(6)].map((_,i)=>hdMAdd(S.rpMonth,i-5));let R;try{R=ms.map(rpCalc)}catch(e){return}
  const tiles=[...box.children],pm=ms[4],pl="T"+(+pm.slice(5));
  tiles.forEach(t=>{const b=t.querySelector(":scope>b");t.classList.toggle("rp-z",!!b&&/^[0\s.,đ₫VND-]*$/.test(b.textContent.trim())&&/0/.test(b.textContent))});
  [[0,"n",false,"job"],[1,"dv",false,"phí"],[4,"late",true,"lô trễ"]].forEach(([ix,k,badUp,lbl])=>{const t=tiles[ix];if(!t)return;const v=R.map(r=>+r[k]||0),c=v[5],p=v[4];
    if(v.filter(a=>a).length<2)return;let d=""; // cần ít nhất 2 tháng có số mới vẽ xu hướng
    if(p){const pc=Math.round((c-p)/p*100),up=pc>0,good=pc===0?"":up!==badUp?"g":"b";d=`<em class="rp-d ${good}">${pc===0?"= 0%":(up?"▲ ":"▼ ")+Math.abs(pc)+"%"}<i>so với ${pl}</i></em>`}
    else if(c)d=`<em class="rp-d">Tháng trước<i>chưa có số</i></em>`;
    t.insertAdjacentHTML("beforeend",`<span class="rp-tr" title="${ms.map((m,i)=>"T"+(+m.slice(5))+": "+(k==="dv"?fmt(v[i],"VND"):v[i])).join(" · ")}">${hdSpark(v,badUp?"bad":"")}${d}</span>`)})}
{const _rr=renderReport;renderReport=function(el){_rr(el);try{rpSpark(el)}catch(e){console.warn(e)}}}

/* đổi cỡ cửa sổ qua mốc điện thoại (780px): vẽ lại bảng để dải Hôm nay gộp / tách đúng hàng */
{let ph=innerWidth<=780,tm=0;addEventListener("resize",()=>{clearTimeout(tm);tm=setTimeout(()=>{const p=innerWidth<=780;if(p===ph)return;ph=p;if(S.view==="board"&&S.loaded&&!document.querySelector(".modal:not([hidden]),.det:not([hidden])"))renderMain()},150)})}

/* ---------- Ctrl+K: lệnh nhanh có mẫu khi ô tìm còn trống ---------- */
const CK_TPL=[["right","Chuyển bước một lô","gõ số lô rồi tên bước, VD 0417 tiếp · 0417 kiểm hóa"," tiếp",0],["zap","Đánh Gấp một lô","VD gấp 0417","gấp ",4],
  ["user","Giao lô cho người khác","VD giao 0417 Lan","giao ",5],["sqchk","Thêm việc vặt","VD vv gọi khách lấy invoice","vv ",3],["pen","Tạo lô mới từ một dòng chữ","VD lô mới Hòa Phát 2x40HC hạn 12/12 khai + xe","lô mới ",7]];
function ckTpls(){return canEdit()&&S.loaded?CK_TPL.filter(x=>x[0]!=="user"||team()).map(([ic,l,d,fill,at])=>({t:"tpl",ic,l,d,fill,at})):[]}
function ckTpl(it){const inp=CK&&CK.querySelector("input");if(!inp)return;inp.value=it.fill;inp.focus();inp.setSelectionRange(it.at,it.at);CK._i=0;CK._draw()}
