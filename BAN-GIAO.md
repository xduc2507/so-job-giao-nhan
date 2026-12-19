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

Bấm thẻ lô sẽ mở **phiếu lô**: bên phải trên máy tính, toàn màn hình trên điện thoại. Phiếu có các mục:
- Tổng quan;
- Trao đổi (chat theo lô);
- Lô hàng (thẻ Tờ khai; một lô có thể có nhiều tờ khai);
- Báo giá;
- Lịch sử;
- Tài liệu.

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
| `99o-eport.css` | **Toàn bộ giao diện ePort.** File này được sinh ra, xem mục 5 |
| `99p-nut-tiep.css` | Nút "Sang <bước kế>" trên thẻ và ở đáy phiếu lô; chân hộp thoại trên điện thoại |
| `99q-kinh-duc.css` | Chế độ Kính Đục |
| `99r-han-nhanh.css` | Nút hạn nhanh: Hôm nay · Mai · Thứ 6 · Thứ 2 tuần sau |
| `99s-tuong-phan.css` | Sửa độ tương phản chữ |
| `99t-vung-bam.css` | Vùng bấm đủ lớn (44px trên điện thoại), viền khi đi bằng phím Tab |
| `99u-kinh-sau.css` | **Liquid Glass "Kính sâu"** (17/12, chủ sổ chọn bản mẫu B): tấm kính nổi, đầu cột cao bằng nhau. File này được sinh ra, xem mục 5 |
| `99v-viec-nho.css` | Nút Tạo lô giống lô này, Chép tin cho nhà xe, danh sách job thiếu NET trong Báo cáo (18/12, cả hai giao diện) |
| `99w-tom-tat-lo.css` | Khung Tóm tắt lô ở đầu phiếu (18/12): kiểu hộp, nút chép, nút cam "chưa có …", nhãn tiền; bản ePort phẳng góc vuông; dải nút đáy phiếu điện thoại nằm trên thanh tab |
| `99x-excel-onedrive.css` | Hộp "Lấy từ Excel OneDrive" (xem trước các dòng sẽ ghi), nút Excel trên dải Hôm nay của Việc riêng, mục link trong Cài đặt (18/12) |
| `99y-bai.css` | **Toàn bộ giao diện Bãi container** (18/12). File này được sinh ra, xem mục 5 |
| `99z-kinh-ra-soat.css` | Liquid Glass, rà theo skill impeccable (19/12): ẩn thanh tab kính khi mở hộp thoại trên điện thoại, số tin chưa đọc trên thẻ màu xanh, cột trống chỉ số bước + tên ngắn, viên "1 trễ" ở đầu cột. Phần lớn chỉ tác dụng khi html có lớp `sjg`; riêng khối "Rà soát 19/12" dùng tiền tố `G` (mọi giao diện) cho nút Dịch vụ một hàng và khung Trao đổi trống |

**JS (`src/js/*.js`):** chia theo chức năng.

| File | Nội dung |
|---|---|
| `05-khoi-dong.js` | Khởi động, lưu dữ liệu, chuyển bước, nút đổi sổ `#space` |
| `10-price-memory.js` | Có `detBar`, dải nút ở đáy phiếu lô |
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
| `74t-tom-tat-lo.js` | (18/12) `sumBox(j)`: khung Tóm tắt lô ngay dưới thanh bước trong phiếu (khách, hạn gần nhất, tờ khai + luồng, B/L, cont / xe tải, xe, lấy hàng, tiền + debit). Chỉ hiện với lô đang làm, không hiện với việc vặt và lô đã xong; dùng chung nút chép `[data-copyv]` và nút mở ô thiếu `[data-lotneed]` của phần Lô hàng |
| `74c-cai-app.js` | (18/12) Cài đặt → **App trên máy này**: giữ sự kiện `beforeinstallprompt` (không chặn gợi ý cài của trình duyệt), nút "Cài app vào máy tính / điện thoại"; báo "Đang mở bằng app đã cài" khi chạy dạng app; iPhone chưa thêm vào màn hình chính thì hướng dẫn. Mục do `static-shim.js` vẽ qua `window.sojobAppOn` / `window.sojobApp` |
| `75-boot.js` | Khởi chạy |

**Các file khác:**
- `static-shim.js`: nối Firebase, đăng nhập, vai trò (owner / staff), màn **Cài đặt** (gồm mục Giao diện và mục Kính), nút Đăng xuất `#sj-user`.
- `glass/`: bộ kính Liquid Glass (React 19 + Tailwind v4, dựng bằng Vite). Xem mục 5.
- `tools/eport-goc.css`: file gốc của giao diện ePort. Xem mục 5.
- `tools/kinh-sau-goc.css` và `tools/kinh-sau-sinh.sh`: file gốc của lớp "Kính sâu" và lệnh sinh ra `99u-kinh-sau.css`. Xem mục 5.
- `tools/bai-goc.css` và `tools/bai-sinh.sh`: file gốc của giao diện Bãi container và lệnh sinh ra `99y-bai.css`. Xem mục 5.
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
- Lệnh dựng tự dựng bộ kính, chạy 40 test logic và `tools/kiem-tra-man.mjs`. Bước này mở app có dữ liệu mẫu ở 3 cỡ: Edge 1366, Edge 390 giả iPhone, Safari WebKit 390. Nó bấm qua mọi tab và mở phiếu lô; gặp lỗi thì dừng. **Có lỗi thì không được đẩy lên.**
- Thêm `--no-test` để dựng nhanh khi đang thử. Trước khi đẩy phải chạy bản đầy đủ.
- Nếu gặp `OSError: [Errno 22] Invalid argument ... so-job.html` thì file đang bị khóa tạm. Chờ vài giây rồi dựng lại.

### Thử trên máy

**Mở bản thử:**
- Chạy máy chủ tĩnh ở thư mục gốc: `python -m http.server 8098 --bind 127.0.0.1`.
- Trang app: `http://127.0.0.1:8098/docs/index.html`. Thêm `?ui=eport`, `?ui=bai` hoặc `?ui=glass` để chọn giao diện.

**Nạp dữ liệu mẫu** (trang chưa đăng nhập vẫn chạy được):
1. `eval(await (await fetch("/tests/mau-lo.js")).text())`.
2. Chờ `window.__mau===1`.
3. Xoá các `.modal` (hộp đăng nhập).
4. Gọi `renderAll()`.

**Script Playwright** (`tools/node_modules/playwright-core`, `channel:"msedge"`):
- Chặn mọi request ra ngoài 127.0.0.1. Riêng ePort cần mở thêm `cdnjs.cloudflare.com` (Font Awesome) và `fonts.googleapis.com` / `fonts.gstatic.com` (Montserrat); Bãi container cần `fonts.googleapis.com` / `fonts.gstatic.com` (Be Vietnam Pro, Big Shoulders Stencil Display).
- Đặt giao diện bằng `localStorage.setItem("sojob.giaodien","eport")` trong `addInitScript`.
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
   1. Tăng `APP_VER` trong `src/js/55-thong-bao-day-len.js`. Hiện là `"2026-12-19c"`. Bản kế tiếp trong ngày 19/12 là `2026-12-19d`; sang ngày mới thì `2026-12-20a`.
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
  - Khi đang ở Việc riêng, thanh trên chuyển màu tím (`body.space-mine`); ở Bãi container thì chuyển đen thép.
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

App có **ba giao diện**, chọn ở **Cài đặt → Giao diện** (ba ô đều nhau, ghi kiểu ngay trong `static-shim.js` để giao diện nào cũng xếp giống nhau).
- Lựa chọn nhớ theo từng máy, ở `localStorage sojob.giaodien` (`glass`, `eport` hoặc `bai`). Đừng dùng khóa `sojob.ui`, vì `45-hen-gio` xoá khóa đó.
- Thử nhanh bằng `?ui=eport`, `?ui=bai` hoặc `?ui=glass`.
- **Mọi thay đổi cấu trúc phải thử cả ba giao diện, cả máy tính lẫn điện thoại.**
- Khi chủ sổ phàn nàn về giao diện, xem ảnh để biết đang nói giao diện nào.

### Liquid Glass (mặc định)

- Làm theo bộ linh kiện liquidglass.onemorethink.dev. Thư mục `glass/` (React 19 + Tailwind v4) được dựng ra `glass/dist/` rồi nhúng vào trang.
- **Không bao giờ sửa** các file lõi trong `glass/src/components/liquid-glass/`. Đây là bản chép nguyên, giấy phép MIT.
- Phần do mình viết:
  - `glass/src/app/`: `Header.tsx`, `Board.tsx`, `Detail.tsx`, `Phone.tsx`, `upgrade.tsx`, `slots.tsx`…;
  - `glass/src/glass.css`.
  
  Nút kính "bấm hộ" nút cũ đang ẩn.
- `<html>` có các class `sjg`, `ios`, `mac`, `lg`.
- `build.py` bọc CSS cũ bằng `:not(.sjg-root *)`. Vì vậy luật cho phần tử bên trong `.sjg-root` phải viết trong `glass/src/glass.css`.
- Kính chỉ đặt trên nút điều khiển và các tấm lớn. **Không đặt kính lên từng thẻ lô**: thẻ là tấm trắng đặc.
- **Kiểu "Kính sâu"** (17/12/2026, chủ sổ chọn bản mẫu B trong 3 bản A Sáng gọn, B Kính sâu, C Màu bước):
  - nền cực quang đậm (xanh lam, xanh ngọc, tím, cam đào; Việc riêng: tím, hồng) ở `99n-nen-kinh.css`;
  - trên máy tính, thanh trên là viên kính nổi bo 24px cách mép; dải Hôm nay, cột Quy trình, phiếu lô, các màn Chat chung, Việc vặt, Email, Báo cáo là tấm kính bo tròn;
  - cột Quy trình là kính trong: đầu cột nhuộm nhẹ màu bước, vạch màu bước trên cùng, số bước màu;
  - đầu cột cao bằng nhau (tên bước tối đa 2 dòng, dòng dưới "2 lô · 1 trễ" và nút +) để thẻ đầu mọi cột thẳng hàng; cột trống thu hẹp giữ kiểu cũ;
  - nút + trong cột là nút phẳng viền mảnh; số tin chưa đọc nằm góc dưới trong thẻ.
  
  Sửa ở `tools/kinh-sau-goc.css` (tiền tố `Q` = cả Trong lẫn Đục, chỉ bố cục; `G` = chỉ Kính trong), rồi chạy `sh tools/kinh-sau-sinh.sh` ở thư mục gốc. **Không sửa tay `99u-kinh-sau.css`.**
- **Cài đặt → Kính:**
  - **Trong**: mặc định.
  - **Đục** (`sojob.kinh`, class `kinh-duc`): nền trắng đặc, dễ đọc khi màn hình chói.
  
  Máy bật Giảm độ trong suốt thì tự chuyển sang Đục.
- Điện thoại: kính mờ, tab kính ở đáy. **Đừng gỡ kính mờ (backdrop-filter) để máy nhẹ hơn.** Chủ sổ nhận ra ngay.

### ePort Cảng Đà Nẵng

- Làm theo nhận diện thật của eport.danangport.com: chữ **Montserrat**, chỉ hai màu **navy #015198** và **vàng kim #E9B356**, Bootstrap 4, icon **Font Awesome 4.7**.
- `<html>` có class `th-eport` và không gắn `sjg` / `ios` / `mac` / `lg`, nên kính không được dựng.
- `svi(name)` trả `<i class="svi sfa fa fa-X">` qua bảng `SVI_FA`. Font Awesome 4.7 không có đủ mọi tên icon. Ví dụ `fa-note` không tồn tại, phải thay bằng mã `\f24a`.
- **Cách sửa CSS ePort:**
  1. Sửa file gốc `tools/eport-goc.css`. File này viết gọn với tiền tố `P`, ví dụ `P .kb .kc{...}`, `P.space-mine header.top{...}`.
  2. Sinh lại `src/css/99o-eport.css` bằng lệnh dưới. **Không sửa tay `99o-eport.css`.**
  ```sh
  perl -pe 's/(?<![A-Za-z0-9_#-])P\.space-mine/html.th-eport body.space-mine:not(#_a):not(#_b):not(#_c):not(#_d)/g; s/(?<![A-Za-z0-9_#-])P(?=[ {:])/html.th-eport body:not(#_a):not(#_b):not(#_c):not(#_d)/g' tools/eport-goc.css > src/css/99o-eport.css
  ```
- **Kiểu dáng:**
  - Thanh trên navy, có vạch vàng ở đáy.
  - Nút "Lô mới" vàng kim, chữ navy.
  - Tab và các mục trong phiếu gạch chân vàng.
  - Tiêu đề mục chữ navy in hoa, có gạch vàng ngắn.
  - Nút viền mảnh; chỉ nút chính tô navy.
  - Hộp thoại có đầu navy, vạch vàng.
  - Bảng Thông báo và Việc vặt cũng theo kiểu này, không dùng nút viên thuốc kiểu iOS.

### Bãi container (18/12/2026)

- Chủ sổ chọn từ bản mẫu B bản 2 (phong cách bãi cảng, logistics) và dặn "thiết kế lại toàn bộ": mọi màn, không chỉ Quy trình.
- `<html>` có class `th-bai`, không gắn `sjg` / `ios` / `mac` / `lg`. `glass/src/main.tsx` không dựng kính khi có `th-eport` hoặc `th-bai`. Icon là SVG của lớp gốc (không dùng Font Awesome).
- Chữ **Be Vietnam Pro**; số bước kiểu chữ sơn khuôn **Big Shoulders Stencil Display** (cả hai nạp từ Google Fonts trong `src/so-job.html`).
- Màu: nền xám bãi #E6E9ED, thép đen #15181D, vàng cảnh báo #FFC20E, đỏ #C8232A; vạch sọc vàng đen 45° (`--bx-stripe`), vân tôn container (`--bx-ribs`). Màu bước c0–c11 giữ như lớp gốc.
- **Kiểu dáng:**
  - Thanh trên trắng, vạch sọc ở đáy; nút Lô mới vàng. Việc riêng: thanh trên đen thép, nút sổ đang chọn vàng.
  - Dải Hôm nay: số như bảng số lật (số 0 nhạt, số cần chú ý đỏ).
  - Cột Quy trình: đầu cột vân tôn màu bước, số bước 01, 02… chữ sơn khuôn, số lô trên tấm biển có đinh tán; đầu cột cao bằng nhau trên máy tính. Cột trống không thu hẹp, chỉ có ô "Kéo thẻ vào đây" viền nét đứt màu bước.
  - Thẻ lô: số cont trên dải tôn đen; mốc hải quan là đường hành trình, mốc đang làm có vòng vàng; nhãn GẤP viền sọc.
  - Phiếu lô: phần đầu tô màu bước đang làm (lớp `dc<số bước>` trên `#detail .d`, do `15-luu-tru-job-xong.js` gắn).
  - Hộp thoại, Thông báo: đầu đen, vạch sọc vàng ở đáy đầu. Chân hộp thoại một hàng dồn phải.
  - Điện thoại: thanh tab nằm ở đáy (icon trên, chữ dưới, tab đang chọn có vạch sọc). Mở phiếu lô (`body.has-detail`) hoặc hộp thoại thì thanh tab ẩn để khỏi đè nút đáy.
- **Cách sửa CSS:** sửa `tools/bai-goc.css` (tiền tố `P` như ePort; `P.ten-lop` = chỉ khi body có lớp đó, ví dụ `P.space-mine`, `P.has-detail`), rồi chạy `sh tools/bai-sinh.sh` ở thư mục gốc. **Không sửa tay `99y-bai.css`.**
- Lớp gốc có vài luật độ ưu tiên rất cao (ví dụ `99s-tuong-phan.css` dùng 11 `:not(#id)` cho chữ trên thẻ). Muốn đè thì thêm chuỗi `:not(#_x)` vào luật trong `bai-goc.css`.

### Luật chung cho mọi giao diện

- **Chỉ có nền sáng.** Chế độ tối đã bỏ.
- Trên laptop (14"), **tab nằm ở thanh trên cùng, không dùng thanh bên trái.**
- **Cột Quy trình luôn có màu riêng từng bước.** Chủ sổ phàn nàn ngay khi cột bị làm xám.
- **Thẻ lô trễ hoặc quá hạn tô đỏ cả thẻ**, không chỉ một vạch.
- Thẻ lô có nút "Sang <bước kế> →" kèm chấm màu của bước đích. Trên điện thoại, đáy phiếu lô có nút to "Sang <bước kế>".
- **Các kiểu đã bỏ hẳn, đừng đề xuất lại:**
  - Mây, Gọn;
  - sidebar kiểu Linear / Notion;
  - Rượu vang, Đất sét, Ngà, Lam, Hoàng kim;
  - bảng màu Navy / Đào / Vàng.
  
  Đừng đề xuất thêm giao diện mới trừ khi chủ sổ hỏi.
- CSS có độ ưu tiên rất cao, ví dụ `html.ios.mac.lg body:not(#_a):not(#_g) header.top:not(#_m)`. Muốn đè thì thêm `:not(#_x)` và `!important`.
- **iPhone đời mới làm mờ một dải ngay dưới thanh giờ / pin** (ảnh chủ sổ 18/12, app cài trên màn hình chính). Dải này lấn xuống trang khoảng 20–25pt, nên nút và số đỏ đặt sát mép trên bị mờ. Máy thử Playwright không tạo được dải này. Bãi container chừa `padding-top: calc(16px + env(safe-area-inset-top))` trên điện thoại. Vùng thanh giờ (`body::before`) tô cùng màu đầu trang. Đầu trang phải giữ `position:sticky` như lớp gốc, đừng đổi thành `relative`.
- `#toast` ở lớp gốc không có `position`, nên nằm tĩnh dưới đáy trang. Giao diện nào muốn tin báo nổi thì tự đặt `position:fixed` (Bãi container đã làm).
- Hộp thoại dùng footer `.mrow`. Class này trùng tên với dòng mail `.mrow` trong `40-dien-thoai.css`, nên luật cho hộp thoại phải ghi rõ `.modal .sheet .mrow`.

---

## 6. Máy chủ Apps Script

**Bản đang chạy:**
- Code ở `tools/thong-bao-chat.gs`.
- Bản đang chạy là **Phiên bản 40**, triển khai lúc 14:54 ngày 18/12/2026 (commit `74b7983`, sửa luật dò lần sửa tờ khai: không còn dò lên tới đuôi 9 khi trang tra cứu báo lỗi). 12 ký tự đầu mã băm SHA-256 của code là `9a425681b026` (đổi CRLF thành LF trước khi băm).
- Dự án tên **"So Job - Thong bao chat"** (trong script.google.com, mục Dự án của tôi), một tệp `Mã.gs`. Các bản trước:
  - Phiên bản 39 (18/12 10:03): commit `9c7ceaf`, thêm dòng "Cont sắp hết hạn" vào tin nhắc 8 giờ sáng. Mã băm `545496bb33a7`.
  - Phiên bản 38 (16/12 16:07): bản lô nhiều tờ khai `3deb6bf`. Mã băm `a85b41b7dbe1`.
- Năm trigger hẹn giờ chạy code vừa lưu ("Phần đầu"): theoDoiToKhai, thuMoi, saoLuuDem, nhacViecSang (8 giờ sáng), nhacHen.
- Trình duyệt tích hợp có thể bị đăng xuất Google; khi đó chủ sổ tự đăng nhập lại (trang accounts.google.com mở trong khung trình duyệt).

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

### Chưa kiểm chứng

- Nối Excel (18e) mới thử bằng bản chép file thật (603 dòng, 144 dòng FDI) trên máy, **chưa bấm ghi vào sổ thật**. Lần đầu chủ sổ tự dán link trong Cài đặt.
- Bãi container (18e) mới thử bằng dữ liệu mẫu (Edge 1366, Edge 390, Safari WebKit 390), chưa xem trên máy thật.
- Các bản 17u–17x mới thử bằng dữ liệu mẫu, **chưa xem trên máy thật**. Cụ thể: số trên icon app iPhone, nút Đăng xuất trong ePort, Kính Đục tự bật.
- **Lỗi iPhone cũ:** tab Quy trình đôi khi trắng. Chưa tái hiện được. Đang chờ sổ ghi lỗi bắt được (Cài đặt → Lỗi trên máy mọi người).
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
   1. Thử trên máy ở **cả ba giao diện**, cả máy tính lẫn điện thoại.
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
