/* ===== Hạn nhanh (17/12/2026, báo cáo xu hướng giao diện 2026–2027, đề xuất 4: "bớt bắt người dùng mở lịch") =====
   1. Dưới các ô hạn (phiếu lô, Lô mới, phiếu việc vặt, gia hạn quá hạn): 4 nút Hôm nay · Mai · Thứ 6 · Thứ 2 tuần sau, có ghi ngày; bấm là điền
      (ô vẫn sửa tay / mở lịch như cũ).
   2. Ô "Việc cần làm" của Việc vặt vốn đã hiểu "mai", "thứ 6", "20/12", "10h" và tự đặt hạn: nay hiện ngay dòng "Hạn: Thứ sáu 19/12" khi đang gõ
      để thấy trước, kèm nút "Không đặt hạn" nếu app đọc nhầm (vd. "thứ 2" là tên hàng). */
const QD_WD=["Chủ nhật","Thứ hai","Thứ ba","Thứ tư","Thứ năm","Thứ sáu","Thứ bảy"];
function qdList(){const t=dOf(TODAY()),at=n=>{const x=new Date(t);x.setDate(x.getDate()+n);return ymd(x)};
  const fri=(5-t.getDay()+7)%7||7,mon=(1-t.getDay()+7)%7||7;
  // xếp theo ngày, bỏ nút trùng ngày (thứ Năm: "Thứ 6" là "Mai"; Chủ nhật: "Thứ 2" là "Mai"); thứ Sáu đến Chủ nhật thì Thứ 6 rơi vào tuần sau (19/12)
  const L=[["Hôm nay",0],["Mai",1],[fri>mon?"Thứ 6 tuần sau":"Thứ 6",fri],["Thứ 2 tuần sau",mon]].sort((a,b)=>a[1]-b[1]),seen=new Set();
  return L.filter(([,n])=>!seen.has(n)&&seen.add(n)).map(([l,n])=>[l,at(n)])}
function qdHtml(target){return `<span class="qd" role="group" aria-label="Chọn hạn nhanh">${qdList().map(([l,v])=>`<button type="button" class="qd-b" data-qd="${v}" data-qd-for="${esc(target)}" title="${QD_WD[dOf(v).getDay()]} ${dmShow(v)}">${l}<em>${dmShow(v)}</em></button>`).join("")}</span>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-qd]");if(!b)return;e.preventDefault();
  const scope=b.closest(".modal,#vvSheet,#prof,.sheet")||document,t=scope.querySelector(b.dataset.qdFor)||document.querySelector(b.dataset.qdFor);if(!t)return;
  const v=b.dataset.qd;t.value=t.getAttribute("type")==="date"?v:dmShow(v)+(v.slice(0,4)!==String(new Date().getFullYear())?"/"+v.slice(2,4):"");
  t.dispatchEvent(new Event("input",{bubbles:true}));t.dispatchEvent(new Event("change",{bubbles:true}));
  b.parentElement.querySelectorAll(".qd-b").forEach(x=>x.classList.toggle("on",x===b))});

/* xem trước hạn khi gõ việc vặt */
S.vvNoDue=false;
function vvDueHint(f){const inp=f&&f.elements&&f.elements.t;if(!inp)return;let h=f.nextElementSibling&&f.nextElementSibling.classList.contains("vv-duehint")?f.nextElementSibling:null;
  const d=vvDue(inp.value);if(!d.due||S.vvNoDue){if(h)h.hidden=!S.vvNoDue||!d.due;if(h&&S.vvNoDue&&d.due)h.innerHTML=`${svi("cal")}<span>Không đặt hạn cho việc này</span><button type="button" class="ghost sm" data-vvdue="on">Đặt lại hạn</button>`;return}
  if(!h){h=document.createElement("div");h.className="vv-duehint";h.setAttribute("role","status");f.after(h)}
  h.hidden=false;h.innerHTML=`${svi("cal")}<span>Hạn: <b>${QD_WD[dOf(d.due).getDay()]} ${dmShow(d.due)}${d.time?" "+esc(d.time):""}</b></span><button type="button" class="ghost sm" data-vvdue="off">Không đặt hạn</button>`}
document.addEventListener("input",e=>{const f=e.target.closest&&e.target.closest("#vvNew");if(f&&e.target.name==="t"){if(!e.target.value)S.vvNoDue=false;vvDueHint(f)}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-vvdue]");if(!b)return;S.vvNoDue=b.dataset.vvdue==="off";const f=$("#vvNew");vvDueHint(f);f&&f.elements.t.focus()});
/* "Không đặt hạn": bỏ hạn app tự đọc khi bấm Dán note */
{const _vn=vvNew;vvNew=function(who,text,color){const j=_vn(who,text,color);if(j&&S.vvNoDue&&j.deadline){j.deadline="";j.dueTime="";vvSave(j)}S.vvNoDue=false;document.querySelectorAll(".vv-duehint").forEach(h=>h.remove());return j}}
