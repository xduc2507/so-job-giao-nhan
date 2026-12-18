/* ---------- Khung "Tóm tắt lô" ở đầu phiếu (18/12, chủ sổ chọn hướng A) ----------
   Mở phiếu là thấy ngay, không phải cuộn xuống dưới khung Trao đổi:
   khách, hạn gần nhất, tờ khai + luồng, B/L, cont, xe, lấy hàng, tiền.
   Chỉ để đọc. Số hay dùng có nút chép (dùng chung [data-copyv] của phần Lô hàng).
   Ô mà bước đang làm cần nhưng còn trống thì hiện nút "chưa có …";
   bấm là mở phần Lô hàng và đưa con trỏ tới đúng ô đó (dùng chung [data-lotneed]). */
function sumBox(j){try{return sumBoxIn(j)}catch(e){console.warn("Tóm tắt lô:",e);return ""}}
function sumBoxIn(j){
  if(!j||j.kind==="vv"||!isOpen(j.status))return "";
  const sv=svcOf(j),hq=sv!=="VC",vc=sv!=="HQ",truck=isTruck(j),xk=j.type==="Khai HQ xuất";
  const need=new Set(needF(j).map(x=>x[0])),rows=[];
  const miss=(f,t)=>need.has(f)?`<button type="button" class="ts-miss" data-lotneed="${f}" title="Bấm để điền">${svi("warn")}${esc(t)}</button>`:"";
  const cp=(v,l)=>v?`<button type="button" class="cpb" data-copyv="${esc(v)}" aria-label="Chép ${esc(l)}" title="Chép ${esc(l)}">${svi("copy")}</button>`:"";
  const tx=h=>`<span class="ts-t">${h}</span>`;
  const tc=(h,v,l)=>`<span class="ts-g">${tx(h)}${cp(v,l)}</span>`; /* chữ + nút chép dính nhau: chữ dài thì tự xuống dòng, nút chép vẫn ở cạnh */
  const row=(l,h)=>{if(h)rows.push(`<dt>${l}</dt><dd>${h}</dd>`)};
  const dm=s=>dmy(s).slice(0,5);

  const co=String(j.company||j.custName||"").trim();
  row("Khách",co?tx(esc(co)):"");

  const dn=dueNext(j);
  row("Hạn gần nhất",dn?`<span class="due-l ${dn.cls}">${svi("alarm")}${esc((dn.k==="ktcn"?dn.text.replace(/:.*$/,""):dn.text).replace(/\/\d{2}\)$/,")"))}</span>${dn.fee?`<small class="ts-s">ước ${esc(feeShort(dn.fee))} phí lưu</small>`:""}`
    :miss(xk?"cutoff":"lfd",xk?"chưa có cut-off":"chưa có hạn lưu bãi"));

  if(hq){const L=lnShow(j),n=tkX(j).length;
    row("Tờ khai",j.tkNo?tc(`<span class="mono">${esc(j.tkNo)}</span>${n?` <small>+${n} tờ</small>`:""}`,j.tkNo,"số tờ khai")
      +(L?`<span class="lv-ln ln-${{Xanh:"g",Vàng:"y",Đỏ:"r"}[L]||"0"}">Luồng ${esc(String(L).toLowerCase())}</span>`:miss("lane","chưa có luồng"))
      :miss("tkNo","chưa có số tờ khai"))}
  row(xk?"Booking":"B/L",j.bl?tc(`<span class="mono">${esc(j.bl)}</span>`,j.bl,xk?"số booking":"số B/L"):hq?miss("bl",xk?"chưa có số booking":"chưa có số B/L"):"");

  if(truck)row("Xe tải",j.cont?tx(esc(j.cont)):"");
  else{const P=cnGet(j),ns=P.nums.filter(Boolean);
    row("Cont",ns.length?tc(`${P.size?`<span class="mono">${esc(P.size)}</span> · `:""}${ns.map(esc).join(", ")}`,ns.join(", "),"số cont")
      :(P.size?tx(`<span class="mono">${esc(P.size)}</span>`):"")+miss("cont","chưa có số cont"))}

  if(vc){const xe=[j.carrier,j.truck].filter(Boolean).map(esc).join(" · ");
    row("Xe",(xe?tx(xe):"")+(miss("carrier","chưa có nhà xe")||miss("truck","chưa có biển số")));
    const pk=xeWhen(j.pickAt),rt=j.pol||j.pod?`${esc(j.pol||"?")} → ${esc(j.pod||"?")}`:"";
    row("Lấy hàng",(pk||rt?tx([esc(pk),rt].filter(Boolean).join(" · ")):"")+(miss("pickAt","chưa có giờ lấy")||miss("pol","chưa có nơi lấy")||miss("pod","chưa có nơi giao")))}

  const t=totals(j),ct=chTotals(j),vat=vatRate(j);
  const money=[...new Set(Object.keys(t).concat(Object.keys(ct)))].map(c=>{const fee=t[c]||0,g=(fee?grandOf(fee,vat,c):0)+(ct[c]||0);return g?fmt(g,c)+(c==="VND"?" đ":" "+c):""}).filter(Boolean).join(" + ");
  const gom=[Object.values(t).some(v=>v>0)&&"VAT "+vat+"%",Object.values(ct).some(v=>v>0)&&"chi hộ"].filter(Boolean);
  const late=stIdx(j.status)>=stIdx("Bảng kê / debit");
  const db=!dbOn(j)?"":j.paidDate?`<span class="ts-chip ok">Đã thu ${esc(dm(j.paidDate))}</span>`
    :j.debitDate?`<span class="ts-chip wa">Debit gửi ${esc(dm(j.debitDate))} · chờ thu</span>`:late?`<span class="ts-chip wa">Chưa gửi debit</span>`:"";
  row("Tiền",(money?tx(`Báo ${esc(money)}${gom.length?` <small>gồm ${gom.join(", ")}</small>`:""}`):`<span class="ts-mt">chưa báo giá</span>`)+db);

  if(rows.length<2)return "";
  return `<dl class="ts-sum" aria-label="Tóm tắt lô">${rows.join("")}</dl>`}
