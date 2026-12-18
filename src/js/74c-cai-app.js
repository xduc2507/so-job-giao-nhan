/* ---------- Cài app vào máy (18/12): Cài đặt → "App trên máy này" ----------
   Edge / Chrome cho cài Sổ Job thành app "Làm hàng FDI": cửa sổ riêng, biểu tượng ở thanh tác vụ / menu Start,
   tự cập nhật như bản web. Trình duyệt báo cài được bằng sự kiện beforeinstallprompt: giữ lại để nút trong Cài đặt gọi.
   Không chặn (preventDefault) để trình duyệt vẫn tự gợi ý cài như trước.
   Mục chỉ hiện khi: trình duyệt cho cài, vừa cài xong, đang mở bằng app đã cài, hoặc iPhone / iPad chưa thêm vào màn hình chính. */
let caiAppEv=null,caiAppXong=false;
window.addEventListener("beforeinstallprompt",e=>{caiAppEv=e;caiAppVeLai()});
window.addEventListener("appinstalled",()=>{caiAppEv=null;caiAppXong=true;caiAppVeLai();
  try{toast("Đã cài app Làm hàng FDI. Lần sau mở từ biểu tượng trên thanh tác vụ hoặc menu Start.")}catch(e){}});
function caiAppDangMo(){try{return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}catch(e){return false}}
function caiAppIOS(){return /iPhone|iPad|iPod/i.test(navigator.userAgent)}
function caiAppMay(){return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)?"điện thoại":"máy tính"}
function caiAppVeLai(){document.querySelectorAll(".sj-app").forEach(caiAppVe)}
window.sojobAppOn=()=>caiAppDangMo()||caiAppXong||!!caiAppEv||caiAppIOS();
window.sojobApp=el=>caiAppVe(el);
function caiAppVe(el){
  const may=caiAppMay(),noi=may==="máy tính"?"thanh tác vụ và menu Start":"màn hình chính";
  if(caiAppDangMo()){el.innerHTML=`<p class="ca-ok">${svi("okc")}<span>Đang mở bằng app đã cài trên ${may} này.</span></p>`;return}
  if(caiAppXong){el.innerHTML=`<p class="ca-ok">${svi("okc")}<span>Đã cài app. Lần sau mở từ biểu tượng <b>Làm hàng FDI</b> trên ${noi}.</span></p>`;return}
  if(caiAppEv){
    el.innerHTML=`<p style="margin:0 0 8px">Cài Sổ Job thành app <b>Làm hàng FDI</b> trên ${may} này: mở trong cửa sổ riêng, có biểu tượng trên ${noi}, tự cập nhật như bản web, vẫn giữ đăng nhập.</p><button type="button" class="primary" data-caiapp>Cài app vào ${may}</button><p class="ca-n" hidden></p>`;
    el.querySelector("[data-caiapp]").onclick=async e=>{const b=e.currentTarget,n=el.querySelector(".ca-n"),ev=caiAppEv;if(!ev)return;b.disabled=true;
      try{await ev.prompt();const r=await ev.userChoice;caiAppEv=null;
        if(r&&r.outcome==="accepted"){caiAppXong=true;caiAppVe(el)}
        else{b.hidden=true;n.hidden=false;n.textContent="Chưa cài. Muốn cài lại: tải lại trang rồi vào Cài đặt, hoặc bấm nút ⋯ của trình duyệt → Ứng dụng → Cài đặt trang web này dưới dạng ứng dụng."}}
      catch(er){caiAppEv=null;b.hidden=true;n.hidden=false;n.textContent="Trình duyệt chưa cho cài từ nút này. Bấm nút ⋯ của trình duyệt → Ứng dụng → Cài đặt trang web này dưới dạng ứng dụng."}};
    return}
  if(caiAppIOS()){el.innerHTML=`<p style="margin:0">Trên iPhone, iPad: mở bằng Safari, bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên) → <b>Thêm vào MH chính</b>, rồi mở app <b>Làm hàng FDI</b> từ biểu tượng ngoài màn hình. Cách này cũng cần để nhận thông báo.</p>`;return}
  el.innerHTML=""}
