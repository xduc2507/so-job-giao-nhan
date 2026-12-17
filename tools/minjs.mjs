// Thu nhỏ JS bằng terser: đọc stdin, ghi stdout. build.py gọi khi đã cài (cd tools && npm install).
// Không đổi tên biến / hàm cấp ngoài cùng (toplevel: false) vì onclick="..." trong HTML gọi chúng theo tên.
import { minify } from "terser";

// Gom đủ các khúc rồi mới đổi sang chữ: đổi từng khúc riêng sẽ cắt đôi chữ có dấu nằm ở chỗ nối (ra ký tự �).
const parts = [];
for await (const c of process.stdin) parts.push(c);
const src = Buffer.concat(parts).toString("utf8");
const r = await minify(src, {
  ecma: 2020,
  toplevel: false,
  compress: { passes: 2, drop_debugger: true },
  mangle: true,
  format: { comments: false, ascii_only: false },
});
process.stdout.write(r.code);
