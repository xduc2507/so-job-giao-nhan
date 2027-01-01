# Bàn giao dự án Sổ Job Giao Nhận

Bản viết ngày 17/12/2026, thay bản 14/12, dành cho trợ lý AI nhận làm tiếp. Bản đang chạy trên opsdad.net là **`APP_VER="2026-12-17x"`**.

Đọc hết tài liệu này trước khi sửa bất cứ thứ gì. Quan trọng nhất là phần 3 (luật làm việc với chủ sổ), phần 4 (bảo mật Việc riêng) và phần 5 (giao diện).

---

## 1. App là gì, ai dùng

**Sổ Job** là app web theo dõi lô hàng cho một phòng xuất nhập khẩu nhỏ, 3–4 người. Phòng làm khai báo hải quan và trucking (điều xe). Chủ sổ là người sở hữu app và là người duy nhất ra yêu cầu. Nhân viên phần lớn lớn tuổi, nên giao diện phải đơn giản, chữ to, ít bước.

- **Link chính:** https://opsdad.net. Đây là GitHub Pages của repo `xduc2507/so-job-giao-nhan` (công khai), thư mục `docs/`.
- **Link phụ:** https://xduc2507.github.io/sojob/ (repo `xduc2507/sojob`). Tường lửa ở công ty chặn opsdad.net, nên nhân viên mở link này khi ở công ty.
  - **Từ 17/12, link phụ giữ nguyên ở bản 2026-12-17i và chạy riêng.** Chủ sổ dặn: "chỉ sửa trên trang opsdad.net; còn link phụ vẫn hoạt động riêng". **Không chạy `tools/mirror.sh`** trừ khi chủ sổ bảo.
  - Không bao giờ thêm file CNAME vào repo phụ.
- **Dữ liệu:** Firebase (Firestore + đăng nhập Google), project `so-job-giao-nhan`.
- **Máy chủ thông báo:** Google Apps Script "So Job - Thong bao", code ở `tools/thong-bao-chat.gs`. Máy chủ lo các việc sau:
  - đẩy thông báo;
  - nhắc việc 8 giờ sáng;
  - theo dõi tờ khai 15 phút một lần;
  - sao lưu đêm, kèm thử khôi phục;
  - gửi mail;
  - gọi AI.
- **Trên điện thoại:** app được thêm vào màn hình chính iPhone (PWA). Mỗi khi `APP_VER` đổi, máy tự tải bản mới.

Thư mục còn sót bản PHP cũ (`index.php`, `api/`, `install.php`, `vendor/`, `build-pages.php`). Bản đang dùng thật là **GitHub Pages + Firebase + Apps Script**.

### Các tab chính

| Tab | Nội dung |
|---|---|
| Chat chung | Kênh chat của cả phòng |
| Quy trình | Bảng 12 bước, mỗi bước một màu. Trên bảng có dải **Hôm nay**: Gấp, Cần làm, Xe, Chờ hải quan, Chờ khách, Xong, Việc vặt, Hạn treo, cùng nút Lịch và Tờ khai |
| Việc vặt | Việc lặt vặt ngoài lô, dạng giấy note dán trên bảng; có hạn, người giữ, lặp lại |
| Email | Mail lô hàng |
| Báo cáo | Thống kê |
| Tổng hợp | Chỉ hiện trong Việc riêng, gộp cả hai sổ |

Bấm thẻ lô sẽ mở **phiếu lô**: bên phải trên máy tính, toàn màn hình trên điện thoại. Từ 23/12 phiếu xếp từ trên xuống:
- tên lô, người phụ trách, đường bước (bấm để đổi bước);
- báo trễ, bị trả về, vướng mắc, tin ghim (có mới hiện);
- ba ô hạn: Lưu bãi, Hạn lệnh, Trả rỗng (hàng xuất là Cut-off);
- **Cần ở bước này**: đổi theo bước (chứng từ, tờ khai, xe, debit), nói còn thiếu gì, bấm vào là tới ô cần điền;
- Còn treo (thuế bảo lãnh, cược cont, trả rỗng);
- Số của lô, Khách và kho: xem gọn và chép; nút Sửa mở biểu mẫu đủ ô;
- các dòng bấm mở: Thời hạn xử lý, Vướng mắc, Trao đổi, Chứng từ, Báo giá, Tài liệu, Lịch sử.

Các việc ít dùng nằm trong menu ba chấm.

Chuông trên thanh trên mở **bảng Thông báo**, gồm Cần xử lý ngay và Tin nhắn mới.

---

## 2. Mã nguồn, cách dựng, cách kiểm tra

### Cấu trúc

**Khung trang:** `src/so-job.html`. Các dòng `/*@include css/xx.css*/` và `//@include js/xx.js` được thay bằng nội dung file tương ứng.

**CSS (`src/css/*.css`):** chồng theo lớp, số càng lớn càng nạp sau. Các file nên biết:

| File | Nội dung |
|---|---|
| `70-macos.css`, `99d-macos-that.css`, `99e-ios-dien-thoai.css`, `99f-kinh-may-tinh.css`, `99l-kinh-long.css`, `99m-quy-trinh-kinh.css`, `99n-nen-kinh.css` | Các lớp của giao diện kính (Liquid Glass) |
| `99j-the-do.css` | Thẻ lô trễ hoặc quá hạn tô đỏ cả thẻ, ở mọi giao diện |
| `99p-nut-tiep.css` | Nút "Sang <bước kế>" trên thẻ và ở đáy phiếu lô; chân hộp thoại trên điện thoại |
| `99q-kinh-duc.css` | Chế độ Kính Đục |
| `99r-han-nhanh.css` | Nút hạn nhanh: Hôm nay · Mai · Thứ 6 · Thứ 2 tuần sau |
| `99s-tuong-phan.css` | Sửa độ tương phản chữ |
| `99t-vung-bam.css` | Vùng bấm đủ lớn (44px trên điện thoại), viền khi đi bằng phím Tab |
| `99u-kinh-sau.css` | **Liquid Glass "Kính sâu"** (17/12, chủ sổ chọn bản mẫu B): tấm kính nổi, đầu cột cao bằng nhau. File này được sinh ra, xem mục 5 |
| `99v-viec-nho.css` | Nút Tạo lô giống lô này, Chép tin cho nhà xe, danh sách job thiếu NET trong Báo cáo (18/12) |
| `99zd-phieu-lo.css` | Kiểu của cả phiếu lô (23/12). File này được sinh ra từ `tools/phieu-lo-goc.css` bằng `python tools/phieu-lo-sinh.py`, **không sửa tay**. Trong file gốc: P = `.ph`, M = Việc riêng, W / MW = khung `#detail`, D = Kính Đục. Luật chung cho ô nhập có `:not(#chatTxt)`, muốn đè thì thêm `:not(#_,#_a)` |
| `99x-excel-onedrive.css` | Hộp "Lấy từ Excel OneDrive" (xem trước các dòng sẽ ghi), nút Excel trên dải Hôm nay của Việc riêng, mục link trong Cài đặt (18/12) |
| `99y-chung-tu-ghim.css` | (21/12) Khung Chứng từ còn thiếu, dải ghim vàng nhạt đầu phiếu, dòng cam "Thiếu C/O, D/O" trên thẻ, nút trong tin được xuống dòng |
| `99z-kinh-ra-soat.css` | Liquid Glass, rà theo skill impeccable (19/12): ẩn thanh tab kính khi mở hộp thoại trên điện thoại, số tin chưa đọc trên thẻ màu xanh, cột trống chỉ số bước + tên ngắn, viên "1 trễ" ở đầu cột. Phần lớn chỉ tác dụng khi html có lớp `sjg`; riêng khối "Rà soát 19/12" dùng tiền tố `G` (mọi giao diện) cho nút Dịch vụ một hàng và khung Trao đổi trống |
| `99zb-chat-chung.css` | (23/12) Tab Chat chung kiểu mới. File này được sinh ra từ `tools/chat-chung-goc.css`, **không sửa tay** |
| `99zc-quy-trinh.css` | (23/12) Bảng Quy trình kiểu mới: tuyến 12 ga, thẻ Gọn. File này được sinh ra từ `tools/quy-trinh-goc.css`, **không sửa tay** |

**JS (`src/js/*.js`):** chia theo chức năng.

| File | Nội dung |
|---|---|
| `05-khoi-dong.js` | Khởi động, lưu dữ liệu, chuyển bước, nút đổi sổ `#space` |
| `10-price-memory.js` | Bảng Quy trình, thẻ lô; xử lý nút `[data-dbar]` ở đáy phiếu lô |
| `30-thong-tin-lo-hang.js` | Phiếu lô |
| `31-excel-onedrive.js` | (18/12) Nối file Excel tờ khai trên OneDrive với Việc riêng. Xem mục 4 và mục 8 |
| `38-nhieu-to-khai.js` | Lô nhiều tờ khai |
| `39-eport-mau.js` | Hàng icon mốc trên thẻ lô |
| `40-tong-hop-theo-khach.js` | `todayData`, các nhóm việc Hôm nay |
| `42-lich-hom-nay.js` | Lịch và danh sách "Cần xử lý ngay" (`calHot`) |
| `44-viec-hom-nay.js` | Dải Hôm nay trên bảng |
| `47-viec-vat.js` | Việc vặt |
| `48b-han-nhanh.js` | Nút hạn nhanh; đọc hạn từ chữ gõ trong việc vặt ("mai", "thứ 6", "10h") |
| `50-job-tu-email-may.js` | Mail; `cbadge` (số tin chưa đọc); số trên icon app (`sjBadge`) |
| `55-thong-bao-day-len.js` | Chứa `APP_VER` và `PUSH_URL` |
| `70-ctrl-k-tim-so.js` | Ctrl+K, thẻ Tờ khai (`tkCard`) |
| `72-so-ghi-loi.js` | Sổ ghi lỗi từ máy từng người |
| `73-han-treo-bao-khach.js` | KTCN; hạn còn treo (nợ C/O, thuế bảo lãnh); tin báo khách |
| `74-lo-giong-bao-xe.js` | (18/12) Tạo lô giống lô này; chép tin cho nhà xe; Báo cáo bấm số job thiếu NET / thiếu tiền debit ra danh sách; hỏi lại khi gửi tin có vẻ chứa mật khẩu, mã OTP, số CCCD (Chat chung và Trao đổi) |
| `74t-phieu-lo.js` | (23/12, thay khung Tóm tắt lô) Xếp cả phiếu lô: `phHtml` gọi `phTop` (tên, người, đường bước), báo trễ / vướng, `phHan` (ô hạn), `phNow` (Cần ở bước này, đổi theo bước), Còn treo, Số của lô, Khách và kho, `phList` (các dòng bấm mở), `phBar` (thanh nút đáy). `phIt` là một dòng bấm mở, `phOn` / `S.phO` nhớ dòng nào đang mở, `phReveal` mở đúng dòng khi bấm từ thông báo, `phMenu` là menu ba chấm |
| `74c-cai-app.js` | (18/12) Cài đặt → **App trên máy này**: giữ sự kiện `beforeinstallprompt` (không chặn gợi ý cài của trình duyệt), nút "Cài app vào máy tính / điện thoại"; báo "Đang mở bằng app đã cài" khi chạy dạng app; iPhone chưa thêm vào màn hình chính thì hướng dẫn. Mục do `static-shim.js` vẽ qua `window.sojobAppOn` / `window.sojobApp` |
| `74g-chung-tu-ghim.js` | (21/12) `ctBox` chứng từ còn thiếu (`j.ctMiss`, `j.ctAsk`, tin xin bổ sung không ghi mã R), `msgActsJob` thêm Nhắc tôi / Ghim vào tin Trao đổi của lô, `pinBox` dải ghim (`j.pins`, tối đa 3) |
| `74h-chat-chung.js` | (23/12) Phần hiện của Chat chung: `tmMsg` một tin, `tmLot` dòng lô (lô Việc riêng chỉ dùng chữ đã lưu trong tin), `tmSide` cột Lô đang bàn, `tmGrow` ô nhập tự cao, `tmDownPaint` nút xuống cuối, `tmWire` gắn sự kiện |
| `75-boot.js` | Khởi chạy |

**Các file khác:**
- `static-shim.js`: nối Firebase, đăng nhập, vai trò (owner / staff), màn **Cài đặt** (gồm mục Giao diện và mục Kính), nút Đăng xuất `#sj-user`.
- `glass/`: bộ kính Liquid Glass (React 19 + Tailwind v4, dựng bằng Vite). Xem mục 5.
- `tools/kinh-sau-goc.css` và `tools/kinh-sau-sinh.sh`: file gốc của lớp "Kính sâu" và lệnh sinh ra `99u-kinh-sau.css`. Xem mục 5.
- `tools/chat-chung-goc.css` và `tools/chat-chung-sinh.py`: file gốc của Chat chung (`T` = `.teamchat`, `B` = `body.view-team`). Sửa xong chạy `python tools/chat-chung-sinh.py` rồi mới dựng.
- `tools/quy-trinh-goc.css` và `tools/quy-trinh-sinh.py`: file gốc của bảng Quy trình (`K` = Liquid Glass, `G` = chỉ Kính Trong, `D` = chỉ Kính Đục, `M` = Việc riêng). Sửa xong chạy `python tools/quy-trinh-sinh.py` rồi mới dựng.
- `tools/thong-bao-chat.gs`: máy chủ Apps Script.
- `tests/logic.html`: 40 test logic. `tests/mau-lo.js`: dữ liệu mẫu (lô giả).

**File được dựng ra, không sửa tay:** `so-job.html` ở thư mục gốc, `docs/index.html`, `docs/static-shim.js`.

### Dựng và kiểm tra (Windows, Git Bash)

```sh
export PATH="/c/Program Files/nodejs:$PATH"
PYTHONIOENCODING=utf-8 python tools/build.py
rm -f docs/_full.html
```

- Lần đầu cần chạy `cd tools && npm install` và `cd glass && npm install`.
- Lệnh dựng tự dựng bộ kính, chạy 65 test logic và `tools/kiem-tra-man.mjs`. Bước này mở app có dữ liệu mẫu ở 3 cỡ: Edge 1366, Edge 390 giả iPhone, Safari WebKit 390. Nó bấm qua mọi tab và mở phiếu lô; gặp lỗi thì dừng. **Có lỗi thì không được đẩy lên.**
- Thêm `--no-test` để dựng nhanh khi đang thử. Trước khi đẩy phải chạy bản đầy đủ.
- Kiểm tra tiếp cận (19/12/2026): `node tools/kiem-tiep-can.mjs` (dùng axe-core trong `tools/`). Nó mở bản vừa dựng ở 1366 và 390, Kính Trong và Đục, đi qua các màn chính và một phiếu lô, rồi in lỗi WCAG 2.2 AA (tương phản, nhãn, vai trò, đi bằng phím). Chỉ in, không chặn đẩy. Bản 19d: không lỗi. Chữ nằm trên kính WebGL thì công cụ không đọc được nền, nên chỗ đó vẫn phải nhìn bằng mắt.
- Nếu gặp `OSError: [Errno 22] Invalid argument ... so-job.html` thì file đang bị khóa tạm. Chờ vài giây rồi dựng lại.

### Thử trên máy

**Mở bản thử:**
- Chạy máy chủ tĩnh ở thư mục gốc: `python -m http.server 8098 --bind 127.0.0.1`.
- Trang app: `http://127.0.0.1:8098/docs/index.html`.

**Nạp dữ liệu mẫu** (trang chưa đăng nhập vẫn chạy được):
1. `eval(await (await fetch("/tests/mau-lo.js")).text())`.
2. Chờ `window.__mau===1`.
3. Xoá các `.modal` (hộp đăng nhập).
4. Gọi `renderAll()`.

**Script Playwright** (`tools/node_modules/playwright-core`, `channel:"msedge"`):
- Chặn mọi request ra ngoài 127.0.0.1.
- Chụp màn hình ở 1366 cho máy tính và 390 cho iPhone (`isMobile:true, hasTouch:true`).
- `b.close()` hay bị treo. Gọi `process.exit(0)` thay cho nó.
- Gọi thẳng `manualJob()` có thể làm sập trình duyệt thử. Đây là lỗi của môi trường thử, có ở mọi bản. Muốn mở Lô mới thì bấm nút `#btnManual`.

**Tuyệt đối không ghi dữ liệu thử vào Firestore thật.** Trong script phải stub `window.queueSave=()=>{}`, `saveDoc`, `vvSave`, `postJobMsg`.

**Biến tiện dùng:**
- `S.jobs`: sổ đang xem;
- `S.all`: cả hai sổ;
- `S.vv`: việc vặt;
- `S.view`: `board` / `today` / `vv` …;
- `openJobAny(id)`, `isOpen(status)`, `DONE`, `chatUnread(j)`.

---

## 3. Luật làm việc với chủ sổ

1. **Luôn trả lời bằng tiếng Việt.** Văn xuôi rõ ràng, không dùng thuật ngữ lập trình khi nói với chủ sổ.
2. **Tin nhắn cuối mỗi lượt phải trọn ý**, vì chủ sổ hay theo dõi từ điện thoại qua Remote Control. Nếu có câu hỏi thì đặt ở cuối, kèm luôn các lựa chọn.
3. **Quyền đẩy (đổi ngày 17/12).** Chủ sổ dặn: "làm xong thì cho chạy thử để tao xem, duyệt rồi mới deploy lên". Quy trình:
   1. Sửa, dựng, thử trên máy bằng dữ liệu mẫu.
   2. Mở bản thử trong khung trình duyệt và gửi ảnh chụp, cả máy tính 1366 lẫn điện thoại 390.
   3. Hỏi "Duyệt để đẩy lên?". **Chỉ commit và push khi chủ sổ trả lời "Đẩy lên".**
   
   Các câu cũ kiểu "làm xong tự đẩy lên, không cần hỏi" **không còn hiệu lực**.
4. **Tính năng lớn:** mô tả kế hoạch trước, chờ đồng ý rồi mới làm.
5. **Quy trình đẩy:**
   1. Tăng `APP_VER` trong `src/js/55-thong-bao-day-len.js`. Hiện là `"2027-01-01a"`. Bản kế tiếp trong ngày 01/01 là `2027-01-01b`; sang ngày mới thì đổi ngày và bắt đầu lại từ `a`.
   2. Chạy `python tools/build.py` bản đầy đủ, rồi `rm -f docs/_full.html`.
   3. `git add` **từng file cụ thể**. Không dùng `git add -A`.
   4. Commit message bằng tiếng Việt, mô tả điều người dùng thấy được.
   5. `git push -q`. **Không chạy `tools/mirror.sh`.**
   6. Kiểm tra bản đã lên. GitHub Pages mất khoảng 1 phút. Lệnh: `curl -s "https://opsdad.net/?v=$RANDOM" | grep -o 'APP_VER="20[^"]*"'`.
   
   Thông báo "error: task 'commit-graph' failed" vô hại, bỏ qua.
6. **Không bao giờ commit:**
   - `firestore.rules`;
   - `docs-research/`;
   - `docs/_*` (file tạm, bản cũ);
   - `build/`, `node_modules`, `glass/dist/`;
   - `logo/`, `thu/`.
   
   Muốn đổi `firestore.rules` thì phải hỏi. Rules do chủ sổ tự dán vào Firebase Console.
7. **Không nhập mật khẩu, API key.** Chủ sổ tự đăng nhập Google trong trình duyệt. Không bao giờ bấm đăng xuất.
8. **Không gửi dữ liệu thật ra ngoài.** Đã có lần bị chặn vì định POST `S.all` từ opsdad.net về máy cục bộ. Đọc số đếm ngay trong tab trình duyệt thì được.
9. **Đề xuất phải nhỏ, thực dụng, hợp phòng 3–4 người.** Đi từ một tình huống hằng ngày của nhân viên khai quan hoặc điều xe. Không đề xuất các thứ kiểu doanh nghiệp lớn: duyệt nhiều cấp, phân quyền nhiều tầng, SLA, bảng chỉ số.
10. **Chủ sổ rất kỹ tính** ("tao OCD lắm"). Phải chăm từng chi tiết: canh lề, cỡ chữ, màu, khoảng cách, chữ không bị cắt, số đỏ không đè nút. Rà bằng máy trước khi đưa chủ sổ xem.
11. **Quyết định đã chốt, đừng đề xuất lại:**
    - Nhân viên **vẫn thấy** "Giá NET (nội bộ)" và "Lãi gộp" trong phiếu lô. Chủ sổ chọn để nguyên ngày 17/12.
    - Nút đổi sổ chỉ có icon, không có chữ "Chung / Riêng".
    - Mật khẩu vào Việc riêng đã bỏ từ 03/12.
    - Mục "Việc cần làm" cũ trong phiếu lô đã thay bằng ô Trao đổi. Không đưa lại.

---

## 4. Bảo mật: Sổ chung và Việc riêng

- **Sổ chung:** lô dùng chung với nhân viên.
- **Việc riêng:** việc làm ăn riêng của chủ sổ. **Chỉ tài khoản chủ sổ được thấy.**
  - Mã lô bắt đầu bằng R.
  - Đối tác riêng lưu ở collection `mypartners`.
  - Khi đang ở Việc riêng, thanh trên chuyển màu tím (`body.space-mine`).
  - Link file Excel tờ khai trên OneDrive (18/12) lưu ở `mypartners/_excel`, nên chỉ chủ sổ đọc được. Mọi nút, hộp và việc tự đọc file đều chặn bằng `xlOn()` (= `spaceOn()&&boss()`). Dòng FWD là FDI, hoặc tờ khai đã có lô ở Sổ chung, thì để nguyên bên Sổ chung, không chép gì sang Việc riêng.
- **Mọi tính năng mới đều phải lọc bỏ Việc riêng với người không phải chủ sổ.** Áp dụng cho:
  - thông báo, nhắc 8h;
  - chat, mail;
  - xuất file, tìm kiếm;
  - AI;
  - số trên icon app.
  
  Trên máy chủ, lô Việc riêng chỉ gửi cho chủ sổ (hàm `laViecRieng` trong `.gs`).
- Trong app, dùng `S.jobs` / `S.vv` (sổ đang xem). Chỉ dùng `S.all` khi chắc chắn người dùng là chủ sổ.
- Ngoại lệ: tab Tổng hợp chỉ hiện trong Việc riêng và gộp cả hai sổ.

---

## 5. Giao diện

App chỉ có **một giao diện: Liquid Glass**. Ngày 19/12/2026 chủ sổ bỏ hai giao diện ePort Cảng Đà Nẵng và Bãi container ("xoá hết đi chỉ để lại giao diện liquid glass"), bản 2026-12-19d.
- Đã xoá: `src/css/99o-eport.css`, `src/css/99y-bai.css`, `tools/eport-goc.css`, `tools/bai-goc.css`, `tools/bai-sinh.sh`, mục Cài đặt → Giao diện, bảng icon Font Awesome `SVI_FA`, các luật `html.th-eport` trong file CSS dùng chung. Muốn xem lại thì lấy từ commit `35d1b44` trở về trước.
- Máy nào còn nhớ `sojob.giaodien` (`eport` / `bai`) thì lúc mở app khoá này bị xoá và app mở Liquid Glass. `?ui=` không còn tác dụng. `window.SJ_UI` luôn là `"glass"`.
- Còn sót vài luật `html:not(.th-eport)` trong `40-dien-thoai.css`, `60-ios.css` (icon nét mảnh thay icon Font Awesome). Vô hại, để nguyên cho khỏi đổi độ ưu tiên.
- `20-eport.css`, `99k-eport-mau.css`, `39-eport-mau.js` **không phải** giao diện ePort đã xoá: đây là lớp gốc và các tính năng học từ ePort (icon mốc trên thẻ, thanh bước mũi tên…) mà Liquid Glass vẫn dùng. Đừng xoá.
- **Mọi thay đổi cấu trúc phải thử ở Kính Trong lẫn Kính Đục, cả máy tính lẫn điện thoại.**
- Khi chủ sổ phàn nàn về giao diện, xem ảnh để biết đang nói màn nào.

### Liquid Glass (mặc định)

- Làm theo bộ linh kiện liquidglass.onemorethink.dev. Thư mục `glass/` (React 19 + Tailwind v4) được dựng ra `glass/dist/` rồi nhúng vào trang.
- **Không bao giờ sửa** các file lõi trong `glass/src/components/liquid-glass/`. Đây là bản chép nguyên, giấy phép MIT.
- Phần do mình viết:
  - `glass/src/app/`: `Header.tsx`, `Board.tsx`, `Phone.tsx`, `upgrade.tsx`, `slots.tsx`, `flat.tsx`…;
  - `glass/src/glass.css`.
  
  Nút kính "bấm hộ" nút cũ đang ẩn.
- `<html>` có các class `sjg`, `ios`, `mac`, `lg`.
- `build.py` bọc CSS cũ bằng `:not(.sjg-root *)`. Vì vậy luật cho phần tử bên trong `.sjg-root` phải viết trong `glass/src/glass.css`.
- Kính chỉ đặt trên nút điều khiển và các tấm lớn. **Không đặt kính lên từng thẻ lô**: thẻ là tấm trắng đặc.
- **Theo hướng dẫn Liquid Glass của Apple (19/12/2026, bản 19d):**
  - **Kính thật (lớp WebGL) chỉ cho lớp điều hướng:** thanh trên (Tìm · chuông · Cài đặt, Lô mới), thanh tab đáy điện thoại, nút Thêm, Chuyển tiếp, menu và thông báo nổi. Nút nằm trong bảng (dải Hôm nay, Lọc, Việc của tôi, Mọi người, nút + đầu cột, nhóm Nhắc tôi · Báo khách · Gấp) dùng `FlatButton` / `FlatGroup` trong `glass/src/app/flat.tsx`: nền trắng trong mờ, viền mảnh, cùng cỡ nút kính. Bảng Quy trình máy tính từ khoảng 20 khối kính còn 2, điện thoại từ 9 còn 3. Đừng thêm `GlassButton` vào lớp nội dung.
  - **Mỗi màn một nút tô màu:** điện thoại, phiếu lô đã có nút xanh lá "Sang <bước kế>" ở đáy nên Chuyển tiếp ở trên là kính xám nhạt `#EDEDF0` chữ `#0066D6` (cùng tông "← Quy trình"). Kính trắng chìm mất trên nền phiếu; kính trong thì soi thấy nút + của trang phía sau, nên đừng đổi sang hai loại đó. Máy tính giữ Chuyển tiếp xanh.
  - **Thanh tab đáy điện thoại nổi:** `#sjg-bar` trong suốt, chỉ viên tab có nền kính (trắng 62% + mờ 22px); mép đáy mờ dần bằng `#sjg-bar::before` (mờ 10px, mặt nạ dải chuyển). Bảng Quy trình khoá khung chạy tới đáy màn: `kbLock()` (`10-price-memory.js`) đặt `--kbpad` = chiều cao thanh, cuối danh sách cột chừa đúng khoảng đó. Màn khác vẫn có `padding-bottom` 76px ở `body`.
  - **Số đỏ** `.sjg-dot` là `#D70015` (đỏ tương phản cao của Apple, 5,4:1). **Chữ tab chưa chọn** của mọi `GlassTabs` là `#5F5F64`. Chip số 0 ở dải Hôm nay chữ `#6E6E73`.
- **Kiểu "Kính sâu"** (17/12/2026, chủ sổ chọn bản mẫu B trong 3 bản A Sáng gọn, B Kính sâu, C Màu bước):
  - nền cực quang đậm ở `99n-nen-kinh.css`. **Sổ chung theo phong thuỷ hệ Mộc** (19/12/2026, bản 19f, chủ sổ chọn): xanh lá non, xanh lục bảo, xanh mạ, góc trên trái xanh biển (Thủy sinh Mộc), nền `#E4F0EA`; Kính Đục `#EEF5F1`; thanh trên và mép thanh tab ngả xanh lá. Tránh đưa lại tím, cam đào, hồng (Hỏa) hay xám lam (Kim) vào nền Sổ chung. **Việc riêng giữ tím, hồng** để nhìn là biết đang ở sổ riêng;
  - trên máy tính, thanh trên là viên kính nổi bo 24px cách mép; dải Hôm nay, cột Quy trình, phiếu lô, các màn Chat chung, Việc vặt, Email, Báo cáo là tấm kính bo tròn;
  - cột Quy trình là kính trong: đầu cột nhuộm nhẹ màu bước, vạch màu bước trên cùng, số bước màu;
  - đầu cột cao bằng nhau (tên bước tối đa 2 dòng, dòng dưới "2 lô · 1 trễ" và nút +) để thẻ đầu mọi cột thẳng hàng; cột trống thu hẹp giữ kiểu cũ;
  - nút + trong cột là nút phẳng viền mảnh; số tin chưa đọc nằm góc dưới trong thẻ.
  
  Sửa ở `tools/kinh-sau-goc.css` (tiền tố `Q` = cả Trong lẫn Đục, chỉ bố cục; `G` = chỉ Kính trong), rồi chạy `sh tools/kinh-sau-sinh.sh` ở thư mục gốc. **Không sửa tay `99u-kinh-sau.css`.**
- **Cài đặt → Kính:**
  - **Trong**: mặc định.
  - **Đục** (`sojob.kinh`, class `kinh-duc`): nền trắng đặc, dễ đọc khi màn hình chói.
  
  Máy bật **Tăng tương phản** (iPhone, Mac, Windows) hoặc **Giảm độ trong suốt** (Windows, Mac; Safari iPhone chưa báo cài đặt này) thì **luôn** dùng Đục, kể cả khi đã chọn Trong, và đổi ngay khi bật tắt, không cần tải lại (`SJ_KINH_SYS`, `SJ_KINH_AP` trong script đầu `src/so-job.html`). Cài đặt → Kính hiện một dòng giải thích khi việc này đang xảy ra.
- Điện thoại: kính mờ, tab kính ở đáy. **Đừng gỡ kính mờ (backdrop-filter) để máy nhẹ hơn.** Chủ sổ nhận ra ngay.

### Luật chung

- **Chỉ có nền sáng.** Chế độ tối đã bỏ.
- Trên laptop (14"), **tab nằm ở thanh trên cùng, không dùng thanh bên trái.**
- **Cột Quy trình luôn có màu riêng từng bước.** Chủ sổ phàn nàn ngay khi cột bị làm xám.
- **Thẻ lô trễ hoặc quá hạn tô đỏ cả thẻ**, không chỉ một vạch. **Từ 23/12/2026 là đỏ đặc, chữ trắng, thay mức A bên dưới; từ bản 23d là đỏ iPhone `#FF383C`.** Từ 19/12/2026 (bản 19e, chủ sổ chọn mức A vì bản cũ "không đủ để cảnh báo"): nền hồng đậm `#FFDADA`→`#FFC6C6`, viền đỏ 2px `#E5484D`, bóng đỏ, tên lô `#7A1010`. Sửa ở `99m-quy-trinh-kinh.css` (Kính Đục) **và** `tools/kinh-sau-goc.css` (Kính Trong, có luật rê chuột và đang chọn riêng vì luật này mạnh hơn 99m). Đừng làm nhạt lại.
- Thẻ lô có nút "Sang <bước kế> →" kèm chấm màu của bước đích. Trên điện thoại, đáy phiếu lô có nút to "Sang <bước kế>".
- **Các kiểu đã bỏ hẳn, đừng đề xuất lại:**
  - Mây, Gọn;
  - sidebar kiểu Linear / Notion;
  - Rượu vang, Đất sét, Ngà, Lam, Hoàng kim;
  - ePort Cảng Đà Nẵng, Bãi container (bỏ 19/12);
  - bảng màu Navy / Đào / Vàng.
  
  Đừng đề xuất thêm giao diện mới trừ khi chủ sổ hỏi.
- CSS có độ ưu tiên rất cao, ví dụ `html.ios.mac.lg body:not(#_a):not(#_g) header.top:not(#_m)`. Muốn đè thì thêm `:not(#_x)` và `!important`.
- **iPhone đời mới làm mờ một dải ngay dưới thanh giờ / pin** (ảnh chủ sổ 18/12, app cài trên màn hình chính). Dải này lấn xuống trang khoảng 20–25pt, nên nút và số đỏ đặt sát mép trên bị mờ. Máy thử Playwright không tạo được dải này.
- `#toast` ở lớp gốc không có `position`, nên nằm tĩnh dưới đáy trang. Liquid Glass dùng GlassToaster (`glass/src/app/Toasts.tsx`) thay cho nó.
- Hộp thoại dùng footer `.mrow`. Class này trùng tên với dòng mail `.mrow` trong `40-dien-thoai.css`, nên luật cho hộp thoại phải ghi rõ `.modal .sheet .mrow`.

---

## 6. Máy chủ Apps Script

**Bản đang chạy:**
- Code ở `tools/thong-bao-chat.gs`.
- Bản đang chạy là **Phiên bản 48**, triển khai lúc 20:17 ngày 28/12/2026 (commit `a06bad5`, chống gửi rác hai làn). Mã băm (12 ký tự đầu SHA-256, đổi CRLF thành LF trước khi băm) là `c1ef7284cdac`.
- Phiên bản 47 (28/12 17:42): commit `1454835`, chống gửi rác trang khách, Chỉ xem không gửi email. Mã băm `27b0f3472750`.
- Phiên bản 46 (28/12 16:41): commit `79d9b83`, sao lưu đọc lỗi thì dừng, nhắc 8h thêm hạn. Mã băm `6c994009a868`.
- Phiên bản 45 (28/12 14:32): commit `8376d2b`, ô FWD và khách hàng, tự gom tên FWD. Mã băm `0b296ccb0a48`.
- Phiên bản 44 (28/12 13:49): commit `30aeb86`, trang khách gửi tách tên và số điện thoại (`kg.ten`, `kg.sdt`). Mã băm `e466b9c849ef`.
- Phiên bản 43 (28/12 13:37): commit `6ea976a`, dán khoá Microsoft từ Cài đặt, dọn dấu `last_`. Mã băm `5866009612e5`.
- Phiên bản 42 (28/12 11:46): commit `a084004`, chứng từ khách gửi chỉ đọc bằng Claude. Mã băm `61f602154016`.
- Phiên bản 41 (28/12 11:36): commit `b8dd827`, thêm phần nhận chứng từ khách gửi. Mã băm `2f47d1d83194`.
- Bản trước là Phiên bản 40, triển khai lúc 14:54 ngày 18/12/2026 (commit `74b7983`, sửa luật dò lần sửa tờ khai: không còn dò lên tới đuôi 9 khi trang tra cứu báo lỗi). 12 ký tự đầu mã băm SHA-256 của code là `9a425681b026` (đổi CRLF thành LF trước khi băm).
- Dự án tên **"So Job - Thong bao chat"** (trong script.google.com, mục Dự án của tôi), một tệp `Mã.gs`. Các bản trước:
  - Phiên bản 39 (18/12 10:03): commit `9c7ceaf`, thêm dòng "Cont sắp hết hạn" vào tin nhắc 8 giờ sáng. Mã băm `545496bb33a7`.
  - Phiên bản 38 (16/12 16:07): bản lô nhiều tờ khai `3deb6bf`. Mã băm `a85b41b7dbe1`.
- Năm trigger hẹn giờ chạy code vừa lưu ("Phần đầu"): theoDoiToKhai, thuMoi, saoLuuDem, nhacViecSang (8 giờ sáng), nhacHen.
- Trình duyệt tích hợp có thể bị đăng xuất Google; khi đó chủ sổ tự đăng nhập lại (trang accounts.google.com mở trong khung trình duyệt).

**Trang giới thiệu (28/12):** `opsdad.net/landing` = `docs/landing/` (sửa thẳng, không qua build; ảnh Unsplash và phông Be Vietnam Pro, Patrick Hand để sẵn trong thư mục, không gọi ra ngoài). Nút Gửi chứng từ trỏ sang `/chungtu/`. `docs/sw.js` loại cả `/chungtu` lẫn `/landing` khi mở thông báo. Câu chữ và chuyển cảnh mới từ 29/12: trên máy tính cuộn từng màn một (7 màn), điện thoại cuộn thường. Căn cứ các câu pháp lý trên trang: NĐ 169/2026/NĐ-CP Điều 7 (tự khai bổ sung trong 60 ngày) và Điều 10 (phạt 10%, 20%). **Rà lại các câu này trước 01/03/2027**, ngày Luật Hải quan sửa đổi có hiệu lực. Câu về luồng vàng, luồng đỏ chưa đối chiếu nguyên văn.

**Trang khách gửi chứng từ (28/12):** `opsdad.net/chungtu` = `docs/chungtu/index.html` (sửa thẳng, không qua build).
- Khách thả file, chọn "Kiểm tra chứng từ" hoặc "Mở tờ khai", điền tên hoặc số điện thoại → máy chủ (`khachGui`) tạo lô mới trong **Việc riêng**, chỉ báo máy chủ sổ. Không trả mã lô R hay lỗi nội bộ cho khách.
- Giới hạn: 25 MB / file, 40 file và 40 MB / lần, 60 lần / ngày, 300 MB / ngày, AI đọc tối đa 20 bộ / ngày (hằng `KG_*`).
- `kgXuLy` (trigger một lần, tự hẹn sau mỗi lần khách gửi): AI điền ô trống, lưu file vào thư mục lô OneDrive. OneDrive lỗi thì file nằm ở Drive "So Job - Khach gui", `nhacHen` thử lại 10 phút / lần.
- Phiếu lô: khung "Khách gửi" (`kgBox` trong `74t-phieu-lo.js`), chỉ chủ sổ thấy; nút chuyển file sang lô cũ gọi `kgop`. Mục OneDrive cũ trong app vẫn tắt (`odOn`), phần này không phụ thuộc vào nó.
- Nối OneDrive: Cài đặt → "OneDrive (file khách gửi)" (`sojobOd` trong `55-thong-bao-day-len.js`). Máy chủ cần `OD_SECRET` (client secret của ứng dụng Microsoft "So Job OneDrive", chủ sổ tự tạo và tự dán vào ô trong Cài đặt của Sổ, có hạn; trang Thuộc tính tập lệnh khoá sửa khi quá 50 dòng, `donLast_` dọn dấu `last_<job>` mỗi đêm). Chỉ nối được OneDrive cá nhân. Đã nối ngày 28/12/2026, thư mục gốc `KHACH GUI`, khoá hạn 730 ngày (tới cuối 12/2028); lô thử lưu đạt. Chưa có `CLAUDE_KEY` nên AI chưa đọc chứng từ khách gửi.
- Logo sổ (28/12, chủ sổ chọn kiểu A: máy bay, mũi tàu, con đường, sóng): sửa ở `tools/logo-sinh.mjs` rồi chạy `node tools/logo-sinh.mjs`, sinh ra `docs/logo.svg`, favicon, icon app, `docs/splash/*-l.png`; đổi hình thì tăng `?v=4`. `docs/fdi-logo.jpg` là logo công ty in trên Debit Note, không thay.
- Bản 28h (28/12): lô chỉ làm hải quan cũng hỏi hạn lưu bãi (nhập) / cut-off (xuất) từ Nhận & kiểm tra chứng từ tới Kiểm hóa; hàng Air, Express, Road thì không hỏi. Sửa trong `needF`.
- Chấm điểm 28/12: 73/100. Đã vá trong bản 28g / Phiên bản 46: đọc thư lạ, sao lưu, nhắc 8h. Quy ước mới:
  - Lấy chữ từ HTML lạ (thư) dùng `DOMParser` như `mailText`, không gán `innerHTML`.
  - `docHet` đọc lỗi thì thử lại 3 lần rồi **ném lỗi**, không trả danh sách thiếu. Sao lưu hỏng thì không lưu bản cụt, báo chủ sổ, bảng Tình trạng máy chủ hiện đỏ (`HEALTH.bk.loi`).
  - Nhắc 8h gồm hạn lệnh D/O (`doExp`), lô Việc riêng (chỉ chủ sổ), hạn cont của lô Mới nhận; hạn xử lý của lô Mới nhận vẫn không nhắc.
  - Mã nguồn công khai: không ghi tên FWD, khách. `FWD_ALIAS` chỉ ghi dấu băm.
  - Chấm lại bản 28j: 83/100. Hai lỗi còn lại đã sửa trong bản 28l / Phiên bản 48:
    - Khôi phục (`hoiKhoiPhuc`): không tự thêm gì. Kể từng lô thiếu, từng nhân viên đã bỏ; chủ sổ tick mới thêm. Lô thêm lại thì tin Trao đổi đi theo. `members/` đang có không bao giờ bị ghi đè. Bản 28m: ghi đè giữ nguyên `shared`, `createdBy`, `createdByName` theo sổ hiện tại (lô đã về Việc riêng không quay lại Sổ chung), đối tác đã sang `mypartners/` không thêm lại vào `partners/`.
    - Chống gửi rác: làn chung 15 bộ và 120 MB / giờ (`KG_GIOLO`, `KG_GIOBY`), trong mức ngày cũ. Làn quen (`kgQuen_`): trình duyệt đã gửi từ hôm trước và lô đó còn trong sổ (`kg.may`, mã ngẫu nhiên khách giữ ở localStorage `ct.may`) có suất riêng 30 bộ, 300 MB / ngày, 10 bộ / máy. **Không nhận khách quen bằng số điện thoại**, vì người lạ dò được ai là khách.
    - Còn hở: kẻ cố phá vẫn chiếm hết suất làn chung của từng giờ, khách mới lúc đó phải qua Zalo. Muốn chặn hẳn cần Cloudflare Turnstile / reCAPTCHA (chủ sổ tự tạo tài khoản, khoá).
  - Bản 28l, chủ sổ yêu cầu: Sổ chung dùng logo FDI (`fdi-logo.png`, `favicon-fdi.png`, `icon-fdi.png`), Việc riêng dùng logo mới (`logoSo`, `logoIc` trong `05-khoi-dong.js`); tên app bỏ chữ FDI; nền Sổ chung đổi từ xanh lá sang hường, Việc riêng giữ tím. Icon app cài trên máy, màn hình chờ, thông báo đẩy và trang khách chỉ có một bộ, vẫn là logo mới.
  - Bản 28k: trong Thông tin lô và bản tóm tắt lô đã xong, ô FWD đứng trước Khách hàng (chủ sổ yêu cầu).
  - Đã sửa nốt trong bản 28j / Phiên bản 47:
    - Trang khách: gói đầu của mỗi bộ phải kèm lời giải `so` + `ng` (`kgCong_` ở máy chủ, `giai` ở `docs/chungtu/index.html`, hai bên phải sửa cùng nhau). Quá `KG_NGAYMAX` 300 MB / ngày không mở bộ mới, quá `KG_NGAYHET` 500 MB chặn hẳn, `kgBaoDay_` báo chủ sổ một lần mỗi mức.
    - Bản mới: `build.py` ghi số bản vào `docs/ban.json` (**phải commit cùng `docs/index.html`**). `checkUpdate` chỉ hỏi file này; người dùng đã chạm vào app thì hiện nút `#banmoi`, không tự tải lại.
    - Đóng phiếu lô: chỉ gọi `history.back()` qua `detBack`.
    - Khôi phục (`static-shim.js`, `hoiKhoiPhuc`): hỏi trước, có "Chỉ thêm mục thiếu"; ghi đè thì tải sổ hiện tại xuống trước. Sao lưu tay có `teamchat` và `jobs/<id>/chat`. Chưa thử ghi tin nhắn vào Firestore thật (có thể bị quyền chặn).
- Lưu khi mất mạng (bản 28i, `05-khoi-dong.js`): mỗi lần sửa giao ngay cho Firebase, **không chờ lần trước được xác nhận**. Ghi mới vào `jobs/`, `partners/`, `todos/` thì đi qua `saveJob` / `saveDoc` / `xoaDoc` (hoặc bọc `pendGhi`) để nút "n chỗ chưa gửi" đếm đúng. `cuoiGhi` chép ô vừa gõ vào localStorage khi đóng app, `cuoiBu` bù lại nếu bản máy chủ cũ hơn. App chưa mở được khi đang mất mạng (sw.js không lưu trang).
- Thả / Ctrl+V tờ khai Excel (bản 28i, `66-tha-to-khai.js`), chủ sổ đã chốt: một tờ tạo thẳng vào sổ đang mở, thông báo ghi tên sổ; từ 2 tờ hiện danh sách, tờ đã có job không tick sẵn, tick thì chỉ điền ô trống và không đổi bước; tờ nháp chưa có số vẫn tạo job ở Đang khai báo; không lưu file vào job; Excel không phải bản in ECUS **không tự gửi AI**, chờ người dùng bấm.
- Ô FWD, Khách hàng ở trang khách: gõ tay, **không gợi ý, không đưa tên FWD nào ra trang hay vào câu trả lời của máy chủ** (chủ sổ yêu cầu, để các FWD không biết nhau). `kgGom_` so tên bằng quy tắc (không dùng AI): chắc thì đổi `fwd`, giữ chữ khách ghi ở `kg.fwdK`; không chắc thì ghi `kg.fwdG`, chủ sổ chọn trong phiếu lô (`kgop` op `fwd`, dời cả thư mục lô). Lô khách gửi không bao giờ sang thư mục FWD khác chỉ vì trùng tên công ty.

**Lưu code chưa làm web app đổi:**
- Hàm `doPost` (`/exec`) chạy theo phiên bản đã triển khai.
- Các trigger hẹn giờ (theoDoiToKhai, nhacViecSang, saoLuuDem…) chạy code vừa lưu.

**Cách cập nhật.** Chủ sổ đã đăng nhập sẵn trong trình duyệt tích hợp. Phải được chủ sổ đồng ý trước.
1. Mở trình soạn Apps Script. So mã băm code đang chạy với commit trước, để không mất phần chỉ có trên máy chủ.
2. Lấy file thô `raw.githubusercontent.com/xduc2507/so-job-giao-nhan/<commit>/tools/thong-bao-chat.gs`. Thay toàn bộ code bằng `monaco ... executeEdits`, rồi bấm "Lưu dự án vào Drive".
3. Vào Triển khai → Quản lý tùy chọn triển khai → bút chì → Phiên bản: **"Phiên bản mới"** → Triển khai → Xong.
4. Kiểm tra: `curl -sL --data '{"health":1,"token":"x"}' <PUSH_URL>` phải trả về "Chỉ chủ sổ xem được tình trạng máy chủ." Không dùng `-X POST`, vì bị lỗi 411.
5. Khoảng 1 phút đầu sau khi triển khai vẫn có request chạy vào bản cũ. Thử vài lần trước khi kết luận là hỏng.

**Theo dõi:** trang **Thực thi** trong Apps Script liệt kê từng lần chạy. Chủ sổ xem tình hình máy chủ ở **Cài đặt → Tình trạng máy chủ**.

---

## 7. Tình trạng hiện tại (18/12/2026)

### Đã lên opsdad.net từ 14/12

- **15/12:**
  - Chuông thông báo hiện đủ việc cần xử lý.
  - Thông báo đẩy hiện cả khi đang mở app.
- **16/12:**
  - Lô nhiều tờ khai (tờ khai nhánh, tờ khai loại hình khác).
  - Hộp "Tờ khai của lô" hiện ở màn xem lô.
- **17/12, nhiều bản:**
  - Thử rồi gỡ các kiểu Lam, Hoàng kim, Đất sét. Thẻ trễ tô đỏ cả thẻ.
  - **Liquid Glass** thay tận gốc (đợt 1–7, bản 17j–17s): thanh trên, Quy trình, phiếu lô, Tổng hợp, Thông báo, dải Hôm nay, nền quầng màu pastel.
  - **ePort:** thêm ở bản 17t, làm lại theo nhận diện thật ở 17w, rà soát và sửa lỗi ở 17x.
  - **17u**, theo báo cáo xu hướng giao diện:
    - nút "Sang <bước kế>" trên thẻ;
    - số trên icon app (lô Gấp hôm nay + tin @ chưa xem, chỉ tính Sổ chung);
    - Kính Trong / Đục.
  - **17v**, cũng theo báo cáo đó:
    - nút hạn nhanh;
    - đọc hạn từ chữ gõ trong việc vặt;
    - sửa độ tương phản;
    - nút to ở đáy phiếu lô trên điện thoại.
- **18/12:**
  - 18a: bảy mục nâng cấp (Tạo lô giống lô này, Chép tin cho nhà xe, job thiếu NET trong Báo cáo, hỏi lại khi tin có vẻ chứa mật khẩu…).
  - 18b: khung Tóm tắt lô ở đầu phiếu. 18c: nút cài app. 18d: luật dò lần sửa tờ khai.
  - 18e: nối file Excel tờ khai trên OneDrive với Việc riêng; giao diện thứ ba **Bãi container**.
  - 18f: Bãi container trên iPhone: đầu trang dời xuống cho số đỏ khỏi dải mờ; đầu trang và hàng tab dính trên cùng khi cuộn.
- **19/12:**
  - 19a: rà lệch Bãi container.
    - Điện thoại: ô nhắn Chat chung không còn bị thanh tab che; hộp thoại dài (Tạo job…) cuộn được tới ô cuối.
    - Thanh tab đáy ẩn bằng visibility, không dùng display:none, vì app còn đo nó để vừa khít bảng và Chat chung.
    - Số đỏ trên nút đổi sổ và góc thẻ không bị cắt.
    - Máy tính: nút đầu trang cao 32, hàng lọc cao 34, dải Hôm nay vừa một hàng ở 1366, nút cạnh ô nhập trong hộp thoại thẳng đáy.
  - 19b: Liquid Glass, theo bản chấm của skill impeccable (27/40).
    - Chat chung trên điện thoại: `teamFit` (`50-job-tu-email-may.js`) chừa chỗ thanh tab kính `#sjg-bar`, đo lại khi đầu trang, thanh tab hoặc `#banner` đổi cỡ. Trước đó nó đo trước khi đầu trang kính dựng xong nên ô nhắn nằm dưới thanh tab.
    - Thông báo nhỏ (`glass/src/app/Toasts.tsx`): điện thoại hiện ở đáy, cách đáy 78 px (trên thanh tab cao 68), đang mở phiếu lô thì 120 px (trên thanh nút cao 110). Máy tính vẫn góc dưới phải.
    - `99z-kinh-ra-soat.css`: ẩn thanh tab khi mở hộp thoại, số tin trên thẻ màu xanh, cột trống gập chỉ hiện số bước + tên ngắn (một luật `.nm{font-size:15px}` về sau từng làm tên dài hiện lại), viên "1 trễ".
  - 19c: rà soát toàn bộ, bảy mục chủ sổ duyệt, cộng dải mục phiếu lô.
    - Dải mục phiếu lô Liquid Glass (`99z`): nền trắng đặc, không để chữ nút hạn nhanh lộ qua khi cuộn.
    - Nút "Sửa thông tin" trên máy tính Liquid Glass: nền xanh `#0A64D6` chữ trắng. Trước đó luật `html.ios.mac … #detail .sec h3 button` làm nó trắng trên trắng.
    - Thông báo nhỏ khi đang mở hộp thoại trên điện thoại: lên mép trên (Liquid Glass qua `useModalOpen()` trong `Toasts.tsx`; ePort `99o-eport.css`; Bãi `tools/bai-goc.css`). ePort/Bãi trong phiếu lô: cách đáy 122 px, trên thanh nút đáy.
    - ePort có kiểu cho `#toast` (trước đó trong suốt, trên máy tính nằm ngoài màn hình): khung navy, góc dưới phải trên máy tính, giữa đáy trên điện thoại.
    - Nút hạn nhanh (`qdList` trong `48b-han-nhanh.js`): xếp theo ngày, bỏ nút trùng ngày, thứ Sáu–Chủ nhật ghi "Thứ 6 tuần sau".
    - Tạo job: nút Dịch vụ thứ ba đổi chữ thành "HQ + VC" (`SVC_LB` trong `25-xem-anh-goc-ngay.js`), ba nút một hàng trên điện thoại. Máy tính: hàng nút Huỷ bỏ / Tạo job có dải nền dính đáy, `bottom` phải bằng −(padding+1) vì sticky đo từ khung đã trừ padding. Hộp Liquid Glass có `max-height` để không tràn đáy màn hình thấp.
    - Tên lô (`input.title`) chuyển lên ngay sau dòng `.l1` trong `15-luu-tru-job-xong.js`, in to ở cả ba giao diện (Bãi: chữ trắng trên dải màu bước).
    - Khung Trao đổi khi chưa có tin: dòng "Chưa có trao đổi nào…" (đã có từ trước) đặt giữa, có icon, khung thấp lại.
  - 19d: chủ sổ bỏ hai giao diện ePort và Bãi container, chỉ còn Liquid Glass (xem mục 5). Trang nhẹ đi khoảng 125 KB. So ảnh trước / sau 40 màn (Sổ chung, Việc riêng, phiếu lô; Kính Trong, Kính Đục; 1366, 390): Liquid Glass không đổi điểm ảnh nào ngoài mục Giao diện trong Cài đặt. Bộ nguyên tắc dự án lên 2.0.0, rồi 2.1.0 (luật kính theo Apple, kiểm tra tiếp cận).
    - Cùng bản 19d, bảy chỗ chỉnh theo hướng dẫn Liquid Glass của Apple (đọc trực tiếp trang Materials, Color, Tab bars, Toolbars, Sheets của Apple) và công cụ axe-core: thanh tab đáy nổi; kính chỉ cho lớp điều hướng; mỗi màn một nút tô màu; ô bước đang làm trên điện thoại hết bị cắt chữ "3 K" (ô chỉ hiện số, dòng "Bước 3/10 · <tên bước>" hiện ngay dưới dải, `data-cur` ở `.dsteps` trong `39-eport-mau.js`); số đỏ và chữ tab đậm hơn; máy bật Tăng tương phản / Giảm độ trong suốt thì tự sang Kính Đục; dải tên bước điện thoại đổi `role="tablist"` thành `role="group"` (nút dùng `aria-pressed`), các ô cuộn bảng `.qwrap` có `tabindex="0"` để đi tới bằng phím. Xem mục 5.
  - 19e: thẻ lô trễ / quá hạn đỏ đậm hơn (mức A trong 2 mức mẫu; mức B có dải tiêu đề đỏ đặc, chủ sổ không chọn). Bộ thử đầy đủ đạt, axe không lỗi tương phản ở 1366/390, Trong/Đục.
  - 19f: nền Sổ chung theo phong thuỷ hệ Mộc (mức A trong 2 mức mẫu; mức B đổi luôn Việc riêng sang xanh lam, chủ sổ không chọn). Sửa ở `99n-nen-kinh.css`, `99q-kinh-duc.css`, `glass/src/glass.css` (mép thanh tab), `tools/kinh-sau-goc.css` (thanh trên máy tính). Đỏ cảnh báo, màu bước, nút xanh dương giữ nguyên. Việc riêng không đổi điểm ảnh nào ngoài phần kính WebGL. Bộ thử đầy đủ đạt, axe không lỗi.
  - 21a: sửa lỗi do bản 19d gây ra: quy trình 11–15 bước thì dải bước trong phiếu lô trên điện thoại rớt mấy ô cuối xuống dòng riêng. Giờ dải cuộn ngang một hàng, tự cuộn tới ô đang làm (`dstScroll` trong `39-eport-mau.js`), mép mờ khi còn bước khuất (`.dst-cuon`); dòng "Bước n/N · tên bước" là thẻ `.dst-cap` riêng (chỉ hiện ≤780px), không còn là `::after`. Cùng bản, sửa theo bản chấm UI Design Review: hộp Tạo job trên máy cảm ứng (`pointer:coarse`) đổi chữ "Ctrl + V / kéo thả" thành "Chạm vào đây để chọn ảnh…" (`.drop-pc` / `.drop-dt`), chạm cả khung là mở chọn ảnh; điện thoại: hai nút phụ chia đôi một hàng, "Đọc ảnh & tạo job" rộng hết hàng, "Đóng" thành nút ✕ tròn 44×44 ở góc (khung ngoài ở `99v-viec-nho.css`, phần trong nút kính ở `glass.css`, vì lúc dựng CSS cũ bị gắn `:not(.sjg-root *)` nên không chạm được vào trong nút kính); mở hộp thoại trên điện thoại thì cất thông báo cũ (`Toasts.tsx`); báo mất mạng dùng lời thường "Mất kết nối máy chủ…" (chi tiết kỹ thuật để trong `title`, `static-shim.js`); ô nhắn Chat chung "Nhắn cả nhóm…"; nút đổi sổ điện thoại 44×44, nút ⋯ trên thẻ nới vùng bấm lên 44 bằng `::before`. Công cụ `kiem-tiep-can.mjs` còn báo 1 chỗ `#f-company` ở phiếu 390: ô nằm dưới thanh nút đáy lúc chưa cuộn, chạm vào thì tự cuộn lên, không phải lỗi thật.
  - 21b (chấm lại bản PC, chủ sổ duyệt mục 1–5): (1) bảng Quy trình trên PC (≥1024px) vừa khít phần còn lại của màn hình (`kbPcTune` gọi từ `kbLock` trong `10-price-memory.js`), thanh cuộn ngang luôn trong màn hình kể cả khi có dải thông báo; hai nút tròn ‹ › cố định ở mép bảng (`kbArr`/`kbArrPos`, CSS `button.kb-arr` ở `99m-quy-trinh-kinh.css`), chỉ hiện khi còn bước khuất phía đó, nút › tránh phiếu lô đang mở. Lưu ý: trình duyệt thử không giao diện ẩn thanh cuộn, muốn thấy thanh cuộn thật thì bỏ cờ `--hide-scrollbars`. (2) Phiếu lô: tên bước trong ô đang làm bị cắt thì `dstScroll` gắn `.dst-chat`, ô chỉ còn số, tên đầy đủ ở dòng `.dst-cap`. (3) Cài đặt (`static-shim.js`): nút ✕ `.sj-x` ở góc, Esc và bấm ra ngoài đều đóng (kéo chọn chữ từ trong ra ngoài không đóng). (4) Hộp Tạo job mọi cỡ màn: "Đóng" là nút ✕ ở góc (PC 36px, điện thoại 44px); PC ba nút một hàng, nút chính bên phải. (5) Đầu cột PC gọn: số lô, số trễ chạy liền sau tên bước, nút + lên góc phải, cao bằng nhau giữa các cột (`--kbh`), quy tắc Q trong `tools/kinh-sau-goc.css` mục `min-width:1024px`; đầu cột 92px → khoảng 71px.
  - 21c (chủ sổ duyệt mục 1–3 của đề xuất 21/12): (1) **Chứng từ còn thiếu** trong phiếu (`ctBox`, dưới Tóm tắt lô): ô Invoice · P/L · B/L · C/O · D/O · Hợp đồng · KTCN · + Khác, bấm = khách còn thiếu, bấm lại = đã nhận; nút Chép tin xin bổ sung ghi giờ đã xin (`j.ctAsk`); thẻ lô có dòng cam; lô thiếu chứng từ tính vào nút **Chờ khách** trên dải Hôm nay (`tdWaitG` ở `42-lich-hom-nay.js`). Khung trống chỉ hiện tới bước Chờ điều xe. (2) Tin Trao đổi của lô có nút **Nhắc tôi** (gọi `remAdd` với nội dung tin) và (3) **Ghim** (dải vàng dưới dải bước, "Xem tin" nhảy tới tin gốc; có trong Copy tóm tắt và tin nhà xe). `msgActs(m,ctx)` nhận thêm `ctx`, chỉ thêm nút khi `ctx==="job"`.
  - 22a (chấm lại 21c bằng skill UI Design Review, chủ sổ: "Sửa cả 9 mục", duyệt ảnh rồi mới đẩy ngày 23/12):
    - **Tin gửi ra ngoài** (nhà xe, báo khách, xin chứng từ, copy tóm tắt, nhắc việc vặt, tin AI nhắc thanh toán) lấy mã lô qua `codeOut(j)` ở `20-text-exports.js`: lô Việc riêng trả về rỗng. Thêm tin mới gửi ra ngoài thì dùng hàm này, không ghi thẳng `j.code`. Tin ghim không tự vào tin nhà xe, người gửi tick từng dòng.
    - Chép trong hộp thoại dùng `copyDlg(ô chữ, done)`: `done` chỉ chạy khi chép được thật. "Đã xin" so giờ từng chứng từ với `j.ctAsk.at` (`ctNew`); `ctDays` là số ngày đã chờ.
    - Chỉ xem: `ctBox` chỉ hiện chứng từ đang thiếu; `remAdd` chặn theo `canEdit()`; `viewLock` chừa nút trong `.pin-m`.
    - Bàn phím: `kbBack` trả tiêu điểm sau khi phiếu vẽ lại, chỉ khi đang dùng bàn phím; `msgKb`/`msgKeep` cho danh sách tin (máy có chuột). Đừng cho tin giữ tiêu điểm khi bấm chuột: vừa mất bôi chữ, vừa làm `renderDetail` hoãn cập nhật từ máy khác.
    - `.det-bar` z 21 phải luôn cao hơn `.dnav` z 20. Hàng nút hộp thoại `.mrow` có `overflow-y:clip` vì khung vẽ nút kính rộng hơn nút, gây thanh cuộn thừa. Đầu cột PC cao 69px, từ 10 lô trở lên và có lô trễ ở bước 3 thì vẫn 3 dòng.
  - 23b (chủ sổ: "thiết kế giao diện quy trình đẹp hơn đi", "bóng bẩy, tương phản tốt hơn, màu đẹp hơn", "hiện đại hơn"; duyệt ảnh rồi mới đẩy):
    - Đầu cột thành 12 "ga" nối nhau bằng một vạch tuyến. Màu bước là một dải đi đều tím → xanh dương → xanh lá; đỏ chỉ còn nghĩa trễ, quá hạn, gấp hoặc thiếu. Đổi màu bước thì đổi cả ở `60-ios.css`, `99p-nut-tiep.css`, `tools/chat-chung-goc.css` và `tools/quy-trinh-goc.css`.
    - Thẻ Gọn (`kanbanCardG`) bỏ thanh tiến độ và các mốc chưa tới; mốc xong là icon xanh cạnh số tờ khai, mốc cần để ý mới có chữ. "Trễ" chỉ nói một lần. Có ảnh đại diện người phụ trách.
    - Đầu cột đếm "n trễ"; cột không có lô trễ mà có lô quá hạn cont thì ghi "n quá hạn" (chỉ ở chế độ Gọn).
    - Cột hẹp dưới 200px dùng khung đo bề ngang (`container-type`). Khung này cô lập bộ đếm CSS, nên số bước đếm ở `.col`, đừng chuyển lại vào `.nm::before`.
    - `#content{min-height:0}` từ 1024px để trang không thừa thanh cuộn dọc.
    - Đỏ cảnh báo: chủ sổ xem ảnh 3 kiểu và chọn **kiểu 3, đỏ đặc cả thẻ, chữ trắng** (23/12): nền `#D4243A→#A80B20` cho `.kc.rd` (Gọn) và `.kc.over` (Đủ); nhãn hạn cont đã quá là viên trắng chữ đỏ, `GẤP` nền `#6A0617`, vòng chọn là viền trắng rồi xanh. Đừng đưa lại nền hồng nhạt.
    - Sửa lỗi có từ trước: ô "Mọi dịch vụ" trong bảng Lọc chọn mà không lọc (thiếu xử lý `#kbSvc` ở `20-text-exports.js`, từ 06/12); trên điện thoại bảng Lọc mở lệch ra ngoài màn hình, thẻ cuối bị thanh tab che, thẻ đang giữ kéo mất nền, vuốt ngang ngay trên thẻ không sang bước.
  - 23c (chủ sổ: "Làm đỏ luôn"): thẻ kiểu Đủ cũng đỏ đặc khi lô chỉ quá hạn cont, giống kiểu Gọn. Cả hai dùng chung `jDo(j)` ở `10-price-memory.js`; nhãn "… quá hạn" ở đầu cột hiện ở cả hai kiểu.
  - 23d (chủ sổ: "tìm hiểu màu đỏ trên iphone thử", chọn kiểu A trong 3 kiểu): thẻ đỏ dùng đúng đỏ hệ thống iPhone `#FF383C`, một màu phẳng (kiểu B `#E9152D` và kiểu C chuyển màu không được chọn). Chữ trắng trên màu này chỉ 3,6:1, chủ sổ đã được báo và vẫn chọn; bù bằng chữ nhỏ đậm 600–650 và bóng chữ mảnh. Nhãn trễ ở đầu cột và số Gấp cùng màu; nhãn GẤP trên thẻ trắng là `#E9152D`.
  - 23e (chủ sổ: "nghiên cứu thêm cải thiện thông tin phiếu lô", rồi "Dựng theo mẫu"): **phiếu lô xếp lại từ đầu** (xem mục "Các tab chính" và `74t-phieu-lo.js`):
    - Mỗi thông tin chỉ hiện một chỗ. Bỏ khung Tóm tắt lô, dải mục, hàng nút trên đầu và `glass/src/app/Detail.tsx`; phiếu giờ là HTML thường, không còn phần React.
    - Hai trường mới, để trống được: `doExp` (hạn lệnh D/O), `driver` + `driverTel` (tài xế). Có trong biểu mẫu, ô hạn, tin gửi nhà xe.
    - Vẽ lại phiếu cùng lô giữ nguyên chỗ đang cuộn (`cuon` trong `renderDetail`); Safari vốn nhảy về đầu.
    - Màu bong bóng chat trong phiếu dùng chung nguồn với Chat chung (`chat-chung-goc.css`).
    - Bảng giá trên máy tính: mỗi khoản hai dòng (dòng dưới là giá lần trước và NET), không còn phải kéo ngang. Esc khi đang mở bảng chọn loại phí chỉ đóng bảng chọn, không đóng phiếu.
    - "Đã đủ" chỉ hiện khi không còn ô trống và tờ khai đã thông quan (từ bước Đã truyền tờ khai).
    - Chưa thử trên iPhone thật.
  - 24a (chủ sổ: "KO thể cuộn xuống để điền thông tin"): phiếu lô trên máy tính, chế độ Kính Trong, bị khoá cuộn từ bản 17/12 vì `overflow:hidden!important` của `G #detail` trong `tools/kinh-sau-goc.css`; đổi thành `hidden auto`. Các phép thử cũ cuộn bằng lệnh nên không thấy. `tools/kiem-tra-man.mjs` giờ lăn chuột thật trong phiếu ở cả Kính Trong và Kính Đục.
  - 23g (chủ sổ: "Trau chuốt lại icon đi"): vẽ lại toàn bộ icon thành một bộ, nguồn duy nhất là `tools/icon-sinh.py` (chạy xong mới `tools/build.py`). Nó sinh ra `src/js/24-icon.js` (SVI, `svi()`, `gl()`), `glass/src/app/icons.tsx` và `src/css/99ze-icon.css`; ba tệp này đừng sửa tay. Trước đó có ba bộ khác nét. Nét 2 trên khung 24, bo tròn, bớt chi tiết. Tab đang chọn trên điện thoại dùng bản đặc (`…Fill`). `gl("x")`, `gl("chev","d")`, `gl("more")` thay các dấu chữ ✕ ▾ › ‹ ⋯ ⟳ trong nút; icon này không nhận chuột nên bấm trúng vẫn tính là bấm nút. Icon trên thanh kính to hơn (máy tính 18px, điện thoại 20–22px). Không chép SF Symbols vì Apple không cho dùng trên web.
  - 23f (chủ sổ: dải bước trong phiếu "thô và xấu quá", muốn "tối giản mà đẹp, sang trọng, đúng chất iOS", "chỉ sửa cái thanh kia thôi"): thanh bước trong phiếu lô (`phRail` ở `74t-phieu-lo.js`) còn tên bước, "8/10 · 3 ngày" và một thanh mảnh liền nét. Bấm vào để chọn bước. Thanh xanh (Việc riêng tím), xanh lá khi xong; trễ thì số ngày chữ đỏ. Sang bước mới thì thanh chạy từ mức cũ tới mức mới (`PH_P`). Bản vòng tròn nhỏ bị chủ sổ bỏ. Bảng Quy trình, thẻ và Chat chung giữ nguyên.
  - 23a (chủ sổ: "thiết kế tab Chat chung lại cho hiện đại đi", duyệt ảnh rồi mới đẩy):
    - Bong bóng không viền, tên và giờ nằm ngoài, tin gắn lô có dòng mã · tên ngắn · bước; ô nhập một thanh; cột **Lô đang bàn** khi khung chat rộng từ 1080px; nút xuống cuối có đếm tin mới. Điện thoại và iPad dọc trải hết bề ngang.
    - Nút "Tải thêm tin cũ" trước đây bị ẩn vì trùng lớp `.tmore` với nút Thêm của thanh tab, nay là `.tm-old`. `teamPaint` giữ đúng tin đang đọc khi vẽ lại (`an0`).
    - `<html data-tmh>` là chiều cao ô nhập, `glass/src/app/Toasts.tsx` đọc để thông báo trên điện thoại nằm phía trên ô nhập.
    - Mở phiếu lô cạnh chat (từ 1181px): `#main` là `sticky`, `teamFit` đo theo việc này.
- **01/01/2027, bản 2027-01-01a** (chủ sổ: "Sửa hết đi", 14 lỗi của lần chấm 82/100, báo cáo `docs-research/cham-diem-0101.md`):
  - **Sập khi sang Việc vặt trên Safari:** `document.startViewTransition` làm sập WebKit khi đi từ trang khoá theo màn (Quy trình, Chat chung) sang trang dài hơn màn (Việc vặt, Báo cáo). `iosGo` nhận ra Safari (`laSafari`) thì đổi ngay rồi cho nội dung hiện dần, không dùng hiệu ứng chụp màn. Đừng bật lại cho Safari.
  - **Thông báo nhỏ không che nút:** khung thông báo là popover của trình duyệt, luôn nằm trên cùng, `z-index` không có tác dụng. Muốn tránh nút nào thì chỉnh `offset` trong `glass/src/app/Toasts.tsx`: máy tính đứng trên thanh nút của phiếu lô và trên ô nhập Chat chung; điện thoại đứng trên menu ☰ đang mở (lớp `sjg-menu` do `Phone.tsx` bật). Máy chạm: dấu × luôn hiện ở góc thông báo nên chữ lùi vào 32px (`glass.css`).
  - **Tìm không dấu:** ô Tìm lô, ô lọc bảng, Việc vặt và gợi ý # so chữ qua `normName` (bỏ dấu, đ thành d); gõ đúng dấu vẫn xếp trước. Chat chung: gõ `#104` rồi Enter là gắn lô đầu danh sách, Enter lần nữa mới gửi; ↑ ↓ để chọn, Tab cũng gắn (`tmGan`).
  - **Quy trình trên điện thoại:** bước trống rộng bằng bước khác (lớp `cempty` chỉ dùng trên máy tính). Đổi sổ hoặc đổi bộ lọc mà bước đang đứng không có lô thì tới bước đầu tiên có lô; mỗi sổ nhớ riêng bước đang xem (`S.kbLoc`, `S.kbB` trong `kbPager`).
  - **Đầu cột trên máy tính** còn 80px, trước là 112px: nút Lưu trữ nằm ở chỗ nút + của cột khác, câu "Đang hiện 20 lô mới nhất trong N lô" chuyển xuống cuối cột.
  - **Chờ hải quan** không đếm lô Đang khai báo chưa có số tờ khai (`hqWait` ở `42-lich-hom-nay.js`).
  - **Xem nhanh khi rê chuột** không hiện cho lô đang mở, không đè lên phiếu, và sau khi bấm thì phải rê chuột thật mới hiện lại (`PEEK.bam`).
  - **Việc riêng:** nút đang chọn trong phiếu (Dịch vụ, Hàng, Loại xe) từng bị chữ trắng trên nền nhạt vì luật nền của nút chưa chọn ở `tools/phieu-lo-goc.css` ăn cả nút đang chọn. `tools/kiem-tra-man.mjs` nay mở phiếu ở cả hai sổ, hai kiểu kính và đòi tương phản từ 4,5:1.
  - **Hộp hỏi trên điện thoại:** bo đủ bốn góc, hộp dài nằm trọn trong màn, hàng nút sát đáy hộp như trên máy tính. Khung Việc vặt phủ kín màn vẫn chỉ bo hai góc trên.
  - **Dấu "chưa gửi":** đang mở phiếu thì nằm ngay trên thanh nút của phiếu; iPad thì nằm trên thanh tab (`99zf-chua-gui.css`).
  - Dải "Thất bại" trong phiếu nền đỏ lại; mở Cài đặt không nhảy con trỏ vào ô link Excel; Lịch, Tờ khai, Lưu trữ có lề trong.

### Chưa kiểm chứng

- Nối Excel (18e) mới thử bằng bản chép file thật (603 dòng, 144 dòng FDI) trên máy, **chưa bấm ghi vào sổ thật**. Lần đầu chủ sổ tự dán link trong Cài đặt.
- Các bản 17u–17x mới thử bằng dữ liệu mẫu, **chưa xem trên máy thật**. Cụ thể: số trên icon app iPhone, Kính Đục tự bật.
- **Lỗi iPhone cũ:** tab Quy trình đôi khi trắng. Chưa tái hiện được. Đang chờ sổ ghi lỗi bắt được (Cài đặt → Lỗi trên máy mọi người).
- **Việc vặt trên Safari:** đã sửa trong bản 2027-01-01a (xem mục 01/01 ở trên). Trên WebKit của máy thử hết sập; **chưa thử trên iPhone thật**. Có thể cũng là gốc của lỗi trắng tab Quy trình ở dòng trên.
- Máy chủ có thể chưa chạy code ngày 16/12 (xem mục 6).

### Việc đang mở

Các việc dưới đây lấy từ bản đánh giá đề xuất 17/12, file `docs-research/danh-gia-de-xuat-1712.md`.

1. **Đăng nhập Google báo lỗi.** Có thể do `https://opsdad.net` chưa có trong "Authorized JavaScript origins" (Google Cloud) và "Authorized domains" (Firebase). Chủ sổ tự làm, khoảng 10 phút.
2. **Có thể có mật khẩu đăng trong Chat chung.** Chưa xác nhận. Nếu đúng thì chủ sổ đổi mật khẩu và xoá tin. Ý tùy chọn: thêm cảnh báo "tin có vẻ chứa mật khẩu, vẫn gửi?". Không chặn số điện thoại.
3. **Chữ "undefined" hiện trên một màn hình.** Chưa biết màn nào; chờ chủ sổ gửi ảnh.
4. **Ý nhỏ:** bấm vào số "job thiếu NET" trong Báo cáo tháng để ra danh sách.

**Đừng tự làm khi chủ sổ chưa chọn.**

### Kho ý để dành

Chỉ nhắc khi chủ sổ hỏi "làm gì tiếp".
- `docs-research/1office-workflow.md`: 7 tiện ích nhỏ hằng ngày, ví dụ chép tin cho tài xế, nhắc hạn cont, chip thiếu chứng từ, nhân bản lô cũ.
- `docs-research/base-misa-workflow.md`: ý kiểu doanh nghiệp; chủ sổ đã gạt phần lớn.
- Các báo cáo khác trong `docs-research/`: chat chung, việc vặt, chấm điểm, xu hướng giao diện, đề xuất phát triển.

**Lưu ý:** `docs-research/`, `logo/`, `thu/` **không có trên GitHub**, chỉ nằm trong thư mục làm việc cũ.

---

## 8. Mẹo và bẫy đã gặp

- `S.jobs` vẫn chứa cả lô đã lưu trữ. `isArch` chỉ là bộ lọc hiển thị.
- Lịch là `S.view="today"` + `S.tdMode="lich"`.
- C/O có hai bộ trường khác nhau:
  - `coNo`, `coNeed`, `coForm`, `coStatus`: xin C/O;
  - `noCO`, `noCOHan`, `noCODone`: nợ C/O sau thông quan.
- Hộp hỏi dùng hàm `ask(...)`, có ô ngày.
- Khi tờ khai thông quan, máy chủ ghi `tkCheck.tqBao` sau khi đã báo.
- Đếm ngày trễ bỏ qua ngày lễ và Tết (sửa danh sách ở Cài đặt). Riêng hạn cont và lưu bãi vẫn đếm theo ngày lịch.
- Số tin chưa đọc trên thẻ lô là `cbadge(j,"corner")`, sinh ra `.cbadge.corner`. Nút ⋯ trên thẻ là `.kc .mn`. Hai thứ này hay đè nhau mỗi khi đổi kiểu thẻ.
- `body.has-detail` bật khi đang mở phiếu lô. Lúc đó, trên điện thoại, Liquid Glass ẩn thanh tab kính để không che dải nút ở đáy phiếu.
- **Đừng thêm quy tắc CSS có `:has(`** nếu tránh được. Ngày 18/12, một quy tắc `.modal.ios-out:has(.sheet[style*="hidden"])` làm mỗi lần vẽ bảng Liquid Glass mất 106 ms (bỏ nó: còn khoảng 25 ms). Thay bằng lớp do JS gắn (ví dụ `ios-yen` trong `iosHide`). Đo bằng cách xoá thử từng quy tắc `:has(` trong trình duyệt rồi đo `renderAll()`.
- Liquid Glass đứng khoảng 2,7 giây ở **lần mở đầu tiên** trên mỗi máy (dịch shader kính). Từ lần sau trình duyệt nhớ sẵn, còn khoảng 0,02 giây. Thử bằng Playwright phải dùng hồ sơ giữ lại (`launchPersistentContext`) mới thấy đúng như máy thật.
- Lớp `.mrow` dùng cho **hai thứ khác nhau**: dòng thư trong Email (`<button class="mrow">`) và hàng nút đáy hộp thoại (`<div class="mrow">`). Kiểu dòng thư từng lan sang hộp thoại (nút xếp dọc, vạch kẻ thừa). Sửa kiểu hộp thoại thì nhắm `.modal .sheet div.mrow` (xem `99v-viec-nho.css`).
- **Nối Excel OneDrive** (`31-excel-onedrive.js`): link chia sẻ `1drv.ms/x/c/<cid>/<mã>` đổi thành link tải `my.microsoftpersonalcontent.com/personal/<cid>/_layouts/15/download.aspx?share=<mã>` (trình duyệt đọc thẳng, không cần đăng nhập Microsoft, không qua máy chủ, không sửa file). Tìm sheet có cột SỐ TỜ KHAI + CÔNG TY, mặc định sheet "TK <năm>" mới nhất. Khớp lô theo **11 số đầu** của số tờ khai (tờ đã sửa lần vẫn khớp). Lô đã có thì chỉ ghi ô khác đi, bước chỉ đi tới, số tờ khai chỉ lên lần sửa cao hơn; dòng chưa có lô thì tạo lô Việc riêng, dòng cũ hơn 30 ngày phải tick mới tạo. Luôn xem trước rồi mới ghi. Ở Việc riêng app tự đọc lại 15 phút một lần.
- `tools/minjs.mjs` phải gom đủ dữ liệu rồi mới đổi sang chữ. Trước 18/12 nó đổi từng khúc, nên chữ có dấu nằm ở chỗ nối bị vỡ thành ký tự lạ (ví dụ "Vẫn g��i"). `build.py` nay tự dừng nếu bản thu nhỏ có ký tự vỡ.

---

- **Dò lần sửa tờ khai** (đuôi số tờ khai, 0 = bản gốc). Luật của chủ sổ: dò lên tới tờ "không tồn tại" thì dừng, lấy đuôi trước đó. Câu trả lời của trang tra cứu chia ba loại, máy chủ (`tkCo_`, `tkBuoc_` trong `tools/thong-bao-chat.gs`) và app (`tkCo`, `tkLatest` trong `70-ctrl-k-tim-so.js`) đọc giống hệt nhau:
  - **có tờ này**: có bảng kê, hoặc báo "chưa được cấp phép qua khu vực giám sát" / "đã được HQ giám sát xác nhận";
  - **không tồn tại**;
  - **không rõ**: "Thông tin chưa đúng", ngày không khớp, "Không đọc được kết quả", lỗi mạng. Gặp loại này thì dừng, giữ số đang ghi.

  Chỉ loại "có" mới được dò tiếp hay đổi số. Trước 18/12, mọi câu khác "không tồn tại" đều bị coi là có, nên lô sai MST hay trang tra cứu lỗi bị dò lên tới đuôi 9 và đổi luôn số tờ khai. Thử phía máy chủ bằng cách chạy `theoDoiToKhai` trong Node `vm` với `UrlFetchApp.fetchAll` giả.
- **Thẻ đầu trang phải nằm trong `<head>`** (sửa 18/12). `tools/build.py` bọc trang bằng `<head>` riêng; trước đây các dòng `<title>`, `<meta>`, `<link>` ở đầu `src/so-job.html` rơi xuống thân trang, nên Chrome / Edge không thấy khai báo app (manifest) và biểu tượng: trang **không cài thành app được** (CDP `Page.getInstallabilityErrors` báo `no-manifest`). Nay hàm `head_tags()` dời các dòng chỉ gồm những thẻ này (trước `<header class="top">`, ngoài khối `<script>` / `<style>`) vào `<head>`. Thêm thẻ đầu trang mới thì viết mỗi thẻ một dòng riêng ở đầu file. Kiểm tra cài được: Playwright `launchPersistentContext` (không dùng ẩn danh), `Page.getInstallabilityErrors` phải rỗng.

## 9. Cách bắt đầu cho AI mới

1. Đọc file này, rồi đọc `git log --oneline -20` để nắm việc gần nhất.
2. Chạy `cd tools && npm install` và `cd glass && npm install`, rồi chạy `python tools/build.py` một lần, xem có đạt hết không.
3. Hỏi chủ sổ muốn làm gì, hoặc làm theo yêu cầu mới.
4. Với mỗi thay đổi:
   1. Thử trên máy ở **Kính Trong lẫn Kính Đục**, cả máy tính lẫn điện thoại.
   2. Chụp ảnh gửi chủ sổ và **chờ "Đẩy lên"**.
   3. Dựng đầy đủ, đẩy lên, kiểm tra `APP_VER` trên opsdad.net.
   4. Báo chủ sổ bằng tiếng Việt: đã làm gì, cách dùng, cái gì chưa kiểm chứng.

## 10. Spec Kit (cài ngày 17/12)

- Dự án dùng [github/spec-kit](https://github.com/github/spec-kit) v1.5.1. **Bộ nguyên tắc dự án** ở `.specify/memory/constitution.md` đứng trên mọi hướng dẫn khác, kể cả file này.
- Các lệnh `/speckit-…` cho Claude nằm trong `.claude/skills/`, thư mục này **không lên GitHub**. Máy mới phải cài lại:
  ```sh
  pip install --user uv
  uv tool install specify-cli --from git+https://github.com/github/spec-kit.git@v1.5.1
  specify init --here --force --non-interactive --integration claude --script sh
  ```
  Lệnh `init` không xoá bộ nguyên tắc đã có. Xem lại `git diff` sau khi chạy.
- Tính năng lớn: `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`, và vẫn chờ chủ sổ duyệt kế hoạch và duyệt trước khi đẩy.
