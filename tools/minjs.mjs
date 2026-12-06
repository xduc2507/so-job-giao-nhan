// Thu nhỏ JS bằng terser: đọc stdin, ghi stdout. build.py gọi khi đã cài (cd tools && npm install).
// Không đổi tên biến / hàm cấp ngoài cùng (toplevel: false) vì onclick="..." trong HTML gọi chúng theo tên.
import { minify } from "terser";

let src = "";
for await (const c of process.stdin) src += c;
const r = await minify(src, {
  ecma: 2020,
  toplevel: false,
  compress: { passes: 2, drop_debugger: true },
  mangle: true,
  format: { comments: false, ascii_only: false },
});
process.stdout.write(r.code);
