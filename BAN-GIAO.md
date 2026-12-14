# Bàn giao dự án Sổ Job Giao Nhận

Bản viết ngày 14/12/2026, dành cho trợ lý AI nhận làm tiếp.

Đọc hết tài liệu này trước khi sửa bất cứ thứ gì. Phần 3 (luật làm việc với chủ sổ) và phần 4 (bảo mật Việc riêng) quan trọng nhất.

---

## 1. App là gì, ai dùng

**Sổ Job** là app web theo dõi lô hàng cho một phòng xuất nhập khẩu nhỏ, 3–4 người. Phòng làm khai báo hải quan và trucking (điều xe). Chủ sổ là người sở hữu app và là người duy nhất ra yêu cầu. Nhân viên phần lớn lớn tuổi, nên giao diện phải đơn giản, chữ to, ít bước.

- **Link chính:** https://opsdad.net. Đây là GitHub Pages của repo `xduc2507/so-job-giao-nhan`, thư mục `docs/`.
- **Link phụ:** https://xduc2507.github.io/sojob/ (repo `xduc2507/sojob`). Tường lửa FortiGate ở công ty chặn opsdad.net, nên nhân viên mở link này khi ở công ty. **Không bao giờ thêm file CNAME vào repo phụ.**
- **Dữ liệu:** Firebase (Firestore + Auth Google), project `so-job-giao-nhan`.
- **Máy chủ thông báo:** Google Apps Script tên "So Job - Thong bao". Code ở `tools/thong-bao-chat.gs`. Máy chủ lo các việc sau:
  - đẩy thông báo;
  - nhắc việc 8 giờ sáng;
  - theo dõi tờ khai 15 phút một lần;
  - sao lưu đêm, rồi thử khôi phục bản vừa sao lưu;
  - gửi mail;
  - gọi AI.
- **Trên điện thoại:** app được thêm vào màn hình chính iPhone (PWA). Mỗi khi `APP_VER` đổi, máy tự tải bản mới.

Thư mục còn sót bản PHP cũ (`index.php`, `api/`, `install.php`, `vendor/`) và bản artifact claude.ai. Bản đang dùng thật là **GitHub Pages + Firebase + Apps Script**.

### Các tab chính

| Tab | Nội dung |
|---|---|
| Chat chung | Kênh chat của cả phòng |
| Quy trình | Bảng 12 bước, mỗi bước một màu. Trên bảng có dải **Hôm nay**: Gấp, Cần làm, Xe, Chờ hải quan, Chờ khách, Xong, Việc vặt, Hạn treo, cùng nút Lịch và Tờ khai |
| Việc vặt | Việc lặt vặt ngoài lô: check chứng từ, hỏi thủ tục, sửa tờ khai…; có việc lặp lại |
| Email | Mail lô hàng |
| Báo cáo | Thống kê |

Bấm một thẻ lô sẽ mở **phiếu lô** ở bên phải. Phiếu có các mục Tổng quan, Trao đổi (chat theo lô), Lô hàng (thẻ Tờ khai), Báo giá, Lịch sử, Tài liệu.

---

## 2. Mã nguồn, cách dựng, cách kiểm tra

### Cấu trúc

- `src/so-job.html` là khung trang. Các dòng `/*@include css/xx.css*/` và `//@include js/xx.js` được thay bằng nội dung file tương ứng.
- `src/css/*.css`: CSS chồng theo lớp, số càng lớn càng nạp sau.
  - Giao diện macOS thật trên máy tính: `99d-macos-that.css`.
  - Kính mờ trên máy tính: `99f-kinh-may-tinh.css`.
  - iOS trên điện thoại: `99e-ios-dien-thoai.css`.
  - Giao diện "Đất sét": `99g-dat-set.css`. Chỉ có tác dụng khi `html` có class `th-clay`.
- `src/js/*.js`: chia theo chức năng. Một số file nên biết:
  - `05-khoi-dong.js`: khởi động, lưu dữ liệu, chuyển bước.
  - `40-tong-hop-theo-khach.js`: `todayData`, các nhóm việc Hôm nay.
  - `42-lich-hom-nay.js`: Lịch và danh sách "Cần xử lý ngay" (`calHot`).
  - `44-viec-hom-nay.js`: dải Hôm nay trên bảng.
  - `55-thong-bao-day-len.js`: chứa `APP_VER` và `PUSH_URL`.
  - `70-ctrl-k-tim-so.js`: Ctrl+K và thẻ Tờ khai (`tkCard`).
  - `72-so-ghi-loi.js`: sổ ghi lỗi.
  - `73-han-treo-bao-khach.js`: KTCN, hạn còn treo (nợ C/O, thuế bảo lãnh), tin báo khách.
  - `75-boot.js`: khởi chạy.
- `static-shim.js`: nối Firebase, đăng nhập, vai trò (owner / staff), màn **Cài đặt**.
- `tools/thong-bao-chat.gs`: máy chủ Apps Script.
- `tests/logic.html`: 40 test logic. `tests/mau-lo.js`: dữ liệu mẫu (lô giả).
- File được dựng ra: `so-job.html` ở thư mục gốc, `docs/index.html`, `docs/static-shim.js`. **Không sửa tay các file này.**

### Dựng và kiểm tra (Windows, Git Bash)

```sh
export PATH="/c/Program Files/nodejs:$PATH"
PYTHONIOENCODING=utf-8 python tools/build.py
```

Lệnh dựng tự chạy 40 test logic và `tools/kiem-tra-man.mjs`. Bước này mở app có dữ liệu mẫu ở 3 cỡ: Edge 1366, Edge 390 giả iPhone, Safari WebKit 390. Nó bấm qua mọi tab và mở phiếu lô; có lỗi thì dừng. **Lỗi thì không được đẩy lên.**

Thêm `--no-test` để dựng nhanh khi đang thử. Trước khi đẩy phải chạy bản đầy đủ.

### Thử trên máy

- Máy chủ tĩnh ở `http://127.0.0.1:8098`. Trang app: `/docs/index.html`.
- Viết script Playwright (`tools/node_modules/playwright-core`, `channel:"msedge"`) để:
  - chặn mọi request ra ngoài 127.0.0.1;
  - nạp `/tests/mau-lo.js` bằng `eval`, rồi chờ `window.__mau===1`;
  - đặt `S.view` và gọi `renderAll(true)`;
  - chụp màn hình ở 1366/1536 (máy tính) và 390 (iPhone).
- `b.close()` hay bị treo. Gọi `process.exit(0)` thay cho nó.
- **Tuyệt đối không ghi dữ liệu thử vào Firestore thật.** Trong script phải stub `window.queueSave=()=>{}`, `saveDoc`, `vvSave`, `postJobMsg`.
- Một số biến tiện dùng: `S.jobs` (chỉ sổ đang xem), `S.all`, `S.vv` (việc vặt), `S.view` (`board` / `today` …), `S.tdMode="lich"`, `openJobAny(id)`, `isOpen(status)`, `DONE`.

---

## 3. Luật làm việc với chủ sổ

1. **Luôn trả lời bằng tiếng Việt.** Văn xuôi rõ ràng, không dùng thuật ngữ lập trình khi nói với chủ sổ.
2. Chủ sổ hay theo dõi từ điện thoại qua Remote Control. **Tin nhắn cuối mỗi lượt phải trọn ý.** Nếu có câu hỏi thì đặt ở cuối, kèm luôn các lựa chọn.
3. **Thử trên máy trước, bằng dữ liệu mẫu.** Chụp ảnh gửi chủ sổ xem.
4. **Quyền đẩy:** chủ sổ đã cho phép toàn bộ: "cấp quyền toàn bộ, làm xong tự đẩy lên", "xong thì đẩy lên, không cần hỏi lại, tạo đẹp nhất cho tao là đc, tao OCD lắm". Làm xong và kiểm tra đạt thì tự đẩy, không hỏi lại. Riêng việc **đổi giao diện lớn** thì chụp bản mẫu cỡ thật (1536×864) cho chủ sổ xem trước. Muốn đổi `firestore.rules` thì phải hỏi; rules do chủ sổ tự dán vào Firebase Console.
5. **Quy trình đẩy:**
   - Tăng `APP_VER` trong `src/js/55-thong-bao-day-len.js`. Bản hiện tại là `"2026-12-13b"`, bản kế tiếp là `2026-12-14a`.
   - Chạy `python tools/build.py` bản đầy đủ.
   - Xóa file tạm: `rm -f docs/_full.html`.
   - `git add` **từng file cụ thể**. Không dùng `git add -A`.
   - Commit message bằng tiếng Việt, mô tả điều người dùng thấy được.
   - `git push -q && sh tools/mirror.sh`.
   - Kiểm tra bản đã lên: `curl -s "https://opsdad.net/?v=$RANDOM" | grep -o 'APP_VER="20[^"]*"'`.
   - Thông báo "error: task 'commit-graph' failed" vô hại, bỏ qua.
6. **Không bao giờ commit** các thứ sau:
   - `firestore.rules`;
   - `docs-research/`;
   - `docs/_*.js`, `docs/_old_*.html`;
   - `build/`, `node_modules`;
   - `logo/`, `thu/`;
7. **Không nhập mật khẩu, API key.** Chủ sổ tự đăng nhập Google trong trình duyệt. Không bao giờ bấm đăng xuất.
8. **Không gửi dữ liệu thật ra ngoài.** Đã có lần bị chặn vì định POST `S.all` từ opsdad.net về máy chủ cục bộ. Đừng thử lại bằng cách khác. Đọc số đếm ngay trong tab trình duyệt thì được.
9. Đề xuất phải **nhỏ, thực dụng, hợp phòng 3–4 người**. Đi từ một tình huống hằng ngày của nhân viên khai quan hoặc điều xe: họ hay quên gì, hay gõ lại gì, hay hỏi nhau gì. Không đề xuất duyệt nhiều cấp, phân quyền nhiều tầng, SLA kiểu doanh nghiệp lớn. Ngày 06/12 chủ sổ đã gạt 9 ý kiểu đó.

---

## 4. Bảo mật: Sổ chung và Việc riêng

- **Sổ chung:** lô dùng chung với nhân viên.
- **Việc riêng:** việc làm ăn riêng của chủ sổ. Mã lô bắt đầu bằng R, có đối tác riêng (collection `mypartners`). **Chỉ tài khoản chủ sổ được thấy.**
- Mọi tính năng mới đều phải lọc bỏ Việc riêng với người không phải chủ sổ. Áp dụng cho thông báo, nhắc 8h, chat, mail, xuất file, tìm kiếm, AI. Trên máy chủ, lô Việc riêng chỉ gửi cho chủ sổ (`laViecRieng` trong `.gs`).
- Trong app, dùng `S.jobs` / `S.vv` (sổ đang xem). Chỉ dùng `S.all` khi chắc chắn đúng chủ sổ.
- Nút đổi sổ (`#space`) **chỉ có icon ổ khóa, không có chữ.** Chủ sổ đã hai lần phản đối khi chữ bị thêm vào.
- Mật khẩu vào Việc riêng đã bỏ từ 03/12 theo ý chủ sổ. Không đưa lại.
- Ngoại lệ: tab Tổng hợp chỉ hiện trong Việc riêng, gộp cả hai sổ.

---

## 5. Gu giao diện

- **Chỉ có nền sáng.** Chế độ tối đã bỏ.
- Trên laptop (14"), **tab nằm thanh trên cùng, không dùng thanh bên trái.**
- Máy tính có 2 giao diện, chọn ở **Cài đặt → Giao diện trên máy tính**. Lựa chọn nhớ theo từng máy (`localStorage sojob.skin`, thử nhanh bằng `?sk=clay`).
  - **macOS** (mặc định): thanh công cụ xám kiểu macOS, tab dạng segmented, kính mờ, nền loang màu nhạt. Chỉ áp dụng từ 1024px trở lên.
  - **Đất sét** (thêm ngày 13/12, theo video mẫu "Glassy Dashboard Clay" chủ sổ gửi): nền tím lavender, thanh tab tím dày, khối nổi bóng mềm.
- **Cột Quy trình luôn có màu riêng từng bước:** nền nhuộm nhạt, vạch màu trên, số bước tròn có màu. Chủ sổ phàn nàn ngay khi cột bị làm xám.
- **Điện thoại:** kiểu iOS kính mờ, nút giọt kính, tab dưới. **Đừng gỡ kính mờ (backdrop-filter) để máy nhẹ hơn.** Chủ sổ nhận ra ngay khi nó mất.
- Đã bị từ chối: giao diện Mây, Gọn, kiểu sidebar Linear/Notion, theme Rượu vang, bảng màu Navy / Đào / Vàng.
- Chủ sổ rất kỹ tính ("OCD"). Phải chăm từng chi tiết: canh lề, cỡ chữ, màu, khoảng cách.

---

## 6. Máy chủ Apps Script

- Code nằm ở `tools/thong-bao-chat.gs`. Hiện chạy **Phiên bản 37**, ngày 13/12. 12 ký tự đầu mã băm SHA-256 của code (đổi CRLF thành LF trước khi băm) là `167d48aceb67`.
- **Lưu code chưa làm web app đổi.** Hàm `doPost` (`/exec`) chạy theo phiên bản đã triển khai. Các trigger hẹn giờ (theoDoiToKhai, nhacViecSang, saoLuuDem…) thì chạy code vừa lưu.
- **Cách cập nhật** (chủ sổ đã đăng nhập sẵn trong trình duyệt tích hợp):
  1. Mở trình soạn Apps Script. Nên so mã băm code đang chạy với commit trước để không mất phần chỉ có trên máy chủ.
  2. Lấy file thô `raw.githubusercontent.com/xduc2507/so-job-giao-nhan/<commit>/tools/thong-bao-chat.gs` (repo công khai). Thay toàn bộ code bằng `monaco ... executeEdits`, rồi bấm "Lưu dự án vào Drive".
  3. Vào Triển khai → Quản lý tùy chọn triển khai → biểu tượng bút chì → Phiên bản: **"Phiên bản mới"** → Triển khai → Xong.
  4. Kiểm tra: `curl -sL --data '{"health":1,"token":"x"}' <PUSH_URL>`. Phải trả về "Chỉ chủ sổ xem được tình trạng máy chủ." Không dùng `-X POST`, vì như vậy bị lỗi 411.
  5. Sau khi triển khai, khoảng 1 phút đầu vẫn có request chạy vào bản cũ. Thử vài lần trước khi kết luận là hỏng.
- Trang **Thực thi** trong Apps Script liệt kê từng lần chạy, kèm tên hàm và trạng thái.
- Chủ sổ xem tình hình máy chủ ở **Cài đặt → Tình trạng máy chủ**, gồm cả kết quả "Thử khôi phục sao lưu" mỗi đêm.

---

## 7. Tình trạng hiện tại (14/12/2026)

### Mới làm gần đây (đã lên opsdad.net)

- **13/12, bản 2026-12-13a, máy chủ V37:**
  - Mang hàng về bảo quản: nút "Đã báo hàng đến kho", "Qua Một cửa", "Gia hạn", "Đã nộp KTCN".
  - Hạn còn treo sau thông quan: nợ C/O (mặc định 1 năm từ ngày tờ khai, chỉ tờ khai nhập) và thuế bảo lãnh (mặc định 30 ngày). Nhắc ở Cần xử lý ngay, Lịch, chip "Hạn treo" và nhắc 8h.
  - Nút **Báo khách**: chép tin soạn sẵn theo mốc. Chủ sổ sửa mẫu ở Cài đặt → Mẫu tin báo khách.
- **13/12, bản 2026-12-13b:** thêm giao diện **Đất sét** cho máy tính.
- **Trước đó:**
  - Sổ ghi lỗi từ máy từng người (Cài đặt → Lỗi trên máy mọi người).
  - Khung "Tab gặp lỗi" thay cho màn trắng.
  - Báo gõ sai số tờ khai và mã số thuế.
  - Sao lưu đêm kèm thử khôi phục.
  - Thông báo bấm vào là tới đúng chỗ.
  - Đếm trễ bỏ qua ngày lễ.
  - Ước phí lưu cont.

### Chưa kiểm chứng

- Các tính năng ngày 13/12 mới thử bằng dữ liệu mẫu, **chưa xem trên sổ thật**.
- Chưa thấy một bản nhắc 8h thật có dòng "Hạn còn treo".
- Chưa xem kết quả "Thử khôi phục sao lưu" của đêm 13/12.
- **Lỗi iPhone:** tab Quy trình đôi khi trắng, không hiện. Chưa tái hiện được. Đang chờ sổ ghi lỗi bắt được lỗi thật; chủ sổ chép từ Cài đặt → Lỗi trên máy mọi người.

### Đang chờ chủ sổ quyết

Phiên nghiên cứu MISA AMIS (13/12) đưa ra **5 ý** và đang chờ chủ sổ chọn. Chi tiết ở `docs-research/base-misa-workflow.md`, mục 4 và mục 7.

1. Biến tin nhắn chat thành việc vặt: bấm ⋯ trên tin → "Thành việc vặt"; giao cho người được ＠; hạn đọc từ chữ như "mai", "15/12". Công sức nhỏ.
2. Nhắc 8h thêm dòng "Trễ bước chưa ghi lý do". Trễ quá gấp đôi ngưỡng thì báo chủ sổ một lần. Phải sửa `.gs`.
3. Khi "Trả về" (lùi bước), bắt ghi lý do, có gợi ý bấm sẵn. Lý do ghi vào lịch sử và nhắn ＠ người phụ trách. Công sức nhỏ.
4. Người phụ trách mặc định theo bước, chủ sổ đặt trong Cài đặt. Công sức vừa.
5. Báo cáo số ngày ở từng bước. Công sức vừa.

Ý đã đề xuất là làm 1, 2, 3 trước. **Đừng tự làm khi chủ sổ chưa chọn.**

### Kho ý để dành (chỉ nhắc khi chủ sổ hỏi "làm gì tiếp")

- `docs-research/1office-workflow.md`: 7 tiện ích nhỏ hằng ngày, đúng kiểu chủ sổ thích. Ví dụ: chép tin cho tài xế, nhắc hạn cont, chip thiếu chứng từ, nhân bản lô cũ.
- `docs-research/viec-vat-de-xuat.md`, `chat-chung.md`, `cham-diem.md`, `de-xuat-phat-trien.md`, …: kết quả các phiên nghiên cứu và chấm điểm trước.

---

## 8. Mẹo và bẫy đã gặp

- `S.jobs` vẫn chứa cả lô đã lưu trữ. `isArch` chỉ là bộ lọc hiển thị.
- Tab "Hôm nay" cũ đã đổi thành dải trên bảng Quy trình (`tdBoardSets`). Lịch là `S.view="today"` + `S.tdMode="lich"`.
- C/O có hai bộ trường khác nhau. `coNo`, `coNeed`, `coForm`, `coStatus` là xin C/O. `noCO`, `noCOHan`, `noCODone` là nợ C/O sau thông quan.
- CSS máy tính có độ ưu tiên rất cao, ví dụ `html.ios.mac.lg body:not(#_a):not(#_g) header.top:not(#_m)`. Muốn đè thì thêm class hoặc thêm `:not(#_x)` và dùng `!important`.
- Modal trong app: footer dùng `.mrow`. Hộp hỏi dùng hàm `ask(...)`, có ô ngày.
- Khi tờ khai thông quan, máy chủ ghi dấu `tkCheck.tqBao` sau khi đã báo. Đừng dựa vào lần tra trước.
- Đếm ngày trễ bỏ qua ngày lễ và Tết (chủ sổ sửa danh sách trong Cài đặt). Riêng hạn cont và lưu bãi vẫn đếm theo ngày lịch.

---

## 9. Cách bắt đầu cho AI mới

1. Đọc file này, rồi đọc `git log --oneline -15` để nắm việc gần nhất.
2. Chạy `python tools/build.py` một lần, xem có đạt hết không.
3. Hỏi chủ sổ chọn ý nào trong 5 ý ở mục 7, hoặc làm theo yêu cầu mới của chủ sổ.
4. Mỗi thay đổi: thử trên máy, chụp ảnh, dựng đầy đủ, đẩy lên, kiểm tra `APP_VER` trên opsdad.net. Sau đó báo chủ sổ bằng tiếng Việt: đã làm gì, cách dùng, cái gì chưa kiểm chứng.
