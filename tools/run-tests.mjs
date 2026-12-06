// Chạy tests/logic.html trên bản vừa dựng (docs/index.html) bằng Edge có sẵn trên máy, không mở cửa sổ.
// Dùng: node tools/run-tests.mjs   (build.py tự gọi sau khi dựng). Thoát mã 1 nếu có bài sai.
// Không ghi gì lên Firestore: trang test tự chặn queueSave / db.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const f = path.normalize(path.join(ROOT, u));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

let browser, code = 1;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage();
  const errs = [];
  page.on("pageerror", e => errs.push(String(e.message || e)));
  await page.goto(`http://127.0.0.1:${port}/tests/logic.html`);
  await page.waitForFunction(() => window.RESULT, null, { timeout: 60000 });
  const r = await page.evaluate(() => ({ ...window.RESULT, fails: [...document.querySelectorAll("li.bad")].map(li => li.textContent) }));
  // lỗi JS bên trong khung app (bản thu nhỏ hỏng cú pháp...) cũng tính là hỏng
  const appErr = await page.evaluate(() => { try { return typeof document.getElementById("app").contentWindow.renderAll === "function" ? "" : "app không nạp được (renderAll không có)"; } catch (e) { return String(e); } });
  if (r.pass === r.total && !appErr) { console.log(`Test logic: đạt ${r.pass}/${r.total}`); code = 0; }
  else { console.log(`Test logic: HỎNG ${r.total - r.pass}/${r.total}` + (appErr ? " · " + appErr : "")); r.fails.forEach(f => console.log("  " + f)); }
  if (errs.length) console.log("Lỗi JS trên trang test:\n  " + errs.join("\n  "));
} catch (e) {
  console.log("Không chạy được test logic: " + (e.message || e).split("\n")[0]);
} finally {
  if (browser) await browser.close();
  server.close();
}
process.exit(code);
