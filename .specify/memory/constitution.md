# Sổ Job Giao Nhận Constitution

## Core Principles

### I. Việc riêng kín tuyệt đối (KHÔNG THƯƠNG LƯỢNG)

Sổ có hai phần: **Sổ chung** (dùng chung với nhân viên) và **Việc riêng** (việc làm ăn riêng
của chủ sổ: mã lô bắt đầu bằng R, đối tác ở collection `mypartners`).

- Dữ liệu Việc riêng CHỈ được hiện cho tài khoản chủ sổ.
- Mọi tính năng mới PHẢI lọc bỏ Việc riêng với người không phải chủ sổ. Áp dụng cho thông
  báo, nhắc 8 giờ, chat, mail, xuất file, tìm kiếm, AI, số trên icon app. Trên máy chủ, lô
  Việc riêng chỉ gửi cho chủ sổ (hàm `laViecRieng`).
- Trong app PHẢI dùng `S.jobs` / `S.vv` (sổ đang xem). Chỉ dùng `S.all` khi đã chắc người
  dùng là chủ sổ.
- Ngoại lệ duy nhất: tab Tổng hợp, chỉ hiện trong Việc riêng, được gộp cả hai sổ.

Lý do: đây là yêu cầu rõ ràng nhất của chủ sổ. Lộ Việc riêng là lỗi không thể sửa lại được.

### II. Chủ sổ duyệt rồi mới đẩy lên

- Mọi thay đổi PHẢI được dựng và thử trên máy bằng dữ liệu mẫu trước.
- Sau đó gửi ảnh chụp cho chủ sổ xem: máy tính 1366 và điện thoại 390.
- CHỈ commit và push khi chủ sổ trả lời "Đẩy lên".
- Tính năng lớn PHẢI mô tả kế hoạch trước và chờ đồng ý rồi mới làm.
- Đổi `firestore.rules` hoặc triển khai máy chủ Apps Script PHẢI hỏi trước.
- KHÔNG chạy `tools/mirror.sh`: link phụ đã đứng yên ở bản 2026-12-17i và chạy riêng.

Lý do: ngày 17/12/2026 chủ sổ dặn "làm xong thì cho chạy thử để tao xem, duyệt rồi mới deploy
lên". Câu này thay mọi quyền "tự đẩy" trước đó.

### III. Nhỏ, thực dụng, hợp phòng 3–4 người

- Mỗi tính năng PHẢI bắt đầu từ một tình huống hằng ngày cụ thể của nhân viên khai quan hoặc
  điều xe: họ hay quên gì, hay gõ lại gì, hay hỏi nhau gì.
- Ưu tiên tiện ích ít bấm.
- KHÔNG đề xuất các thứ kiểu doanh nghiệp lớn: duyệt nhiều cấp, phân quyền nhiều tầng,
  SLA, bảng chỉ số, giao người xử lý cho từng email, nhật ký quản trị riêng.
- Nhân viên phần lớn lớn tuổi, nên giao diện PHẢI đơn giản, chữ to, ít bước.

Lý do: ngày 06/12 chủ sổ đã gạt 9 ý kiểu doanh nghiệp vì "không có gì tốt lắm".

### IV. Một giao diện Liquid Glass, chăm từng chi tiết

App chỉ có một giao diện: **Liquid Glass**. Ngày 19/12/2026 chủ sổ bỏ hai giao diện ePort Cảng
Đà Nẵng và Bãi container ("xoá hết đi chỉ để lại giao diện liquid glass").

- Mọi thay đổi cấu trúc PHẢI được thử ở Kính Trong lẫn Kính Đục, cả máy tính lẫn điện thoại.
- Luật cố định:
  - chỉ có nền sáng;
  - tab nằm ở thanh trên cùng trên laptop;
  - cột Quy trình có màu riêng từng bước;
  - thẻ lô trễ hoặc quá hạn tô đỏ cả thẻ;
  - nút đổi sổ chỉ có icon.
- Liquid Glass: KHÔNG sửa lõi `glass/src/components/liquid-glass/`. Kính chỉ đặt trên nút
  điều khiển. KHÔNG gỡ kính mờ để máy nhẹ hơn.
- Theo hướng dẫn Liquid Glass của Apple: kính thật (WebGL) CHỈ cho lớp điều hướng (thanh trên,
  thanh tab, nút nổi, menu); nút nằm trong nội dung dùng nút phẳng (`glass/src/app/flat.tsx`).
  Mỗi màn CHỈ một nút tô màu. Thanh tab đáy điện thoại nổi, nội dung luồn bên dưới.
- KHÔNG đề xuất thêm giao diện mới hoặc đưa lại các kiểu đã bỏ (Mây, Gọn, sidebar, Rượu vang,
  Đất sét, Ngà, Lam, Hoàng kim, ePort, Bãi container) trừ khi chủ sổ hỏi.
- Trước khi đưa chủ sổ xem, PHẢI rà bằng máy:
  - chữ không bị cắt;
  - số đỏ không đè nút;
  - icon không dính chữ;
  - đủ độ tương phản (chạy `node tools/kiem-tiep-can.mjs`, axe-core, phải không còn lỗi).

Lý do: chủ sổ tự nhận "OCD", phát hiện ngay từng chỗ lệch.

### V. Không đụng dữ liệu thật khi thử

- Thử nghiệm PHẢI dùng `tests/mau-lo.js` trên máy chủ cục bộ `127.0.0.1:8098`.
- Script thử PHẢI stub `queueSave`, `saveDoc`, `vvSave`, `postJobMsg` và chặn request ra ngoài.
- KHÔNG ghi dữ liệu thử vào Firestore thật.
- KHÔNG gửi dữ liệu thật (ví dụ `S.all`) ra khỏi trình duyệt của chủ sổ.
- KHÔNG nhập mật khẩu hay API key. KHÔNG bấm đăng xuất tài khoản của chủ sổ.

Lý do: đây là sổ làm việc thật của cả phòng. Một lần ghi nhầm là lẫn dữ liệu khách.

### VI. Bản dựng đạt hết test mới được đẩy

- Trước khi đẩy PHẢI chạy `python tools/build.py` bản đầy đủ. Lệnh này gồm 40 test logic và
  bước kiểm tra màn hình ở Edge 1366, Edge 390, Safari WebKit 390.
- Có test hỏng thì KHÔNG được đẩy.
- Mỗi lần đẩy PHẢI tăng `APP_VER`, vì iPhone chỉ tự tải bản mới khi số này đổi.
- Sau khi đẩy PHẢI xác nhận `APP_VER` mới đã có trên https://opsdad.net.
- Báo cho chủ sổ PHẢI nói rõ cái gì chưa kiểm chứng trên máy thật.

Lý do: app chạy trên điện thoại nhân viên ngoài hiện trường; một bản hỏng là cả phòng mất sổ.

### VII. Tôn trọng quyết định đã chốt

Những điều chủ sổ đã quyết thì KHÔNG đề xuất lại, trừ khi chủ sổ tự nhắc:

- nhân viên vẫn thấy "Giá NET (nội bộ)" và "Lãi gộp" trong phiếu lô;
- không có mật khẩu vào Việc riêng;
- không có chữ "Chung / Riêng" trên nút đổi sổ;
- không đưa lại mục "Việc cần làm" cũ trong phiếu lô (đã thay bằng ô Trao đổi);
- không có chế độ tối.

Ý trong kho để dành (`docs-research/`) chỉ được nhắc khi chủ sổ hỏi "làm gì tiếp".

Lý do: hỏi lại điều đã chốt làm mất thời gian và lòng tin của chủ sổ.

## Ràng buộc kỹ thuật và bảo mật

**Nền tảng.** Web tĩnh trên GitHub Pages (repo `xduc2507/so-job-giao-nhan`, thư mục `docs/`,
tên miền opsdad.net). Dữ liệu ở Firebase (Firestore + đăng nhập Google). Máy chủ là Google Apps
Script (`tools/thong-bao-chat.gs`). Không thêm máy chủ hay dịch vụ trả phí mới khi chưa hỏi chủ
sổ.

**Mã nguồn.**
- Sửa trong `src/` (khung `src/so-job.html`, `src/css/`, `src/js/`), `static-shim.js` và
  `glass/src/app/`.
- KHÔNG sửa tay các file được dựng ra: `so-job.html`, `docs/index.html`, `docs/static-shim.js`.

**Không bao giờ commit:**
- `firestore.rules`;
- `docs-research/`, `docs/_*`;
- `build/`, `node_modules`, `glass/dist/`;
- `logo/`, `thu/`;
- file chứa bí mật.

`git add` từng file cụ thể, không dùng `git add -A`.

**Máy chủ Apps Script.** Lưu code chưa làm web app đổi. Muốn web app chạy code mới PHẢI triển
khai "Phiên bản mới", rồi kiểm tra bằng lệnh health.

## Quy trình làm việc và cổng chất lượng

1. Hiểu yêu cầu.
   - Tính năng lớn: viết spec bằng `/speckit-specify` và kế hoạch bằng `/speckit-plan`,
     chờ chủ sổ đồng ý.
   - Sửa lỗi nhỏ từ ảnh chụp: làm thẳng.
2. Sửa mã nguồn, dựng nhanh bằng `--no-test`, thử bằng dữ liệu mẫu ở Liquid Glass (Kính Trong và Đục), máy tính
   và điện thoại.
3. Rà bằng máy (chồng lấn, chữ bị cắt, tương phản, lỗi JS), chụp ảnh gửi chủ sổ.
4. Chờ "Đẩy lên". Tăng `APP_VER`, dựng đầy đủ (đạt hết test), `rm -f docs/_full.html`.
5. Commit bằng tiếng Việt, mô tả điều người dùng thấy được, rồi `git push -q`. Xác nhận
   `APP_VER` trên opsdad.net.
6. Báo chủ sổ bằng tiếng Việt, văn xuôi không thuật ngữ lập trình:
   - đã làm gì;
   - cách dùng;
   - cái gì chưa kiểm chứng.
   
   Tin cuối mỗi lượt PHẢI trọn ý; câu hỏi đặt ở cuối kèm các lựa chọn.

## Governance

Bộ nguyên tắc này đứng trên mọi thói quen làm việc khác trong dự án. Mọi spec, kế hoạch, danh
sách việc và bản sửa PHẢI được đối chiếu với nó.

**Chi tiết vận hành.** Hướng dẫn chi tiết nằm trong `BAN-GIAO.md`. Nếu `BAN-GIAO.md` mâu
thuẫn với bộ nguyên tắc, bộ nguyên tắc thắng và `BAN-GIAO.md` phải được sửa theo.

**Sửa đổi.** Chỉ chủ sổ được thêm, bỏ hoặc đổi nguyên tắc. Mỗi lần sửa phải ghi ngày và lý do,
và tăng phiên bản theo quy ước:
- MAJOR: bỏ hoặc định nghĩa lại một nguyên tắc;
- MINOR: thêm nguyên tắc, mục mới, hoặc mở rộng đáng kể;
- PATCH: sửa câu chữ, làm rõ.

**Tuân thủ.** Mọi bản kế hoạch (`/speckit-plan`) và phân tích (`/speckit-analyze`) PHẢI kiểm
tra nguyên tắc I (Việc riêng) và II (duyệt rồi mới đẩy) trước tiên.

**Version**: 2.1.0 | **Ratified**: 2026-12-17 | **Last Amended**: 2026-12-19 (nguyên tắc IV: bỏ ePort và Bãi container theo lời chủ sổ, chỉ còn Liquid Glass; thêm luật kính theo Apple và kiểm tra tiếp cận bằng axe-core)
