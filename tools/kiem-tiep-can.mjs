// Kiểm tra tiếp cận bằng axe-core (19/12/2026): mở bản vừa dựng (docs/index.html) với dữ liệu mẫu tests/mau-lo.js,
// đi qua các màn chính và một phiếu lô ở cỡ máy tính 1366 và iPhone 390, cả Kính Trong lẫn Kính Đục, rồi in các lỗi theo chuẩn WCAG 2.2 AA
// (tương phản chữ, nhãn nút, vai trò cho máy đọc màn hình, đi bằng phím). Chỉ in để xem, không chặn việc đẩy lên.
// Không đăng nhập, không ghi gì lên Firestore (mẫu tự chặn lưu), chặn mọi kết nối ra ngoài máy.  Dùng: node tools/kiem-tiep-can.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const f = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const URL0 = `http://127.0.0.1:${server.address().port}`;
setTimeout(() => { console.log("Kiểm tra tiếp cận: quá 6 phút, dừng."); process.exit(1); }, 360000);

const b = await chromium.launch({ channel: "msedge", headless: true });
let tong = 0;
for (const W of [1366, 390]) for (const kinh of ["trong", "duc"]) {
  const mob = W < 500;
  const ctx = await b.newContext({ viewport: { width: W, height: mob ? 844 : 864 }, hasTouch: mob, isMobile: mob });
  const p = await ctx.newPage();
  await p.addInitScript(k => localStorage.setItem("sojob.kinh", k), kinh);
  await p.route(u => !u.href.startsWith(URL0), r => r.abort());
  await p.goto(URL0 + "/docs/index.html");
  await p.waitForFunction(() => typeof renderAll === "function");
  await p.evaluate(async () => { eval(await (await fetch("/tests/mau-lo.js")).text()) });
  await p.waitForFunction(() => window.__mau === 1);
  await p.evaluate(() => document.querySelectorAll("body>.modal").forEach(m => m.remove()));
  await p.waitForTimeout(2000);
  await p.evaluate(AXE);
  const gom = {};
  const chay = async ten => {
    await p.waitForTimeout(700);
    const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] }))
      .violations.map(v => ({ id: v.id, muc: v.impact, n: v.nodes.length, vd: v.nodes.slice(0, 2).map(x => x.target.join(" ") + " | " + (x.failureSummary || "").split("\n")[1]) })));
    for (const v of r) { const g = gom[v.id] ||= { muc: v.muc, n: 0, o: new Set(), vd: v.vd }; g.n += v.n; g.o.add(ten); }
  };
  for (const v of ["board", "today", "team", "vv", "report", "sum"]) { await p.evaluate(v => { S.view = v; S.sel = null; renderAll(true) }, v); await chay(v); }
  const id = await p.evaluate(() => S.jobs[3].id);
  await p.evaluate(id => { S.view = "board"; S.sel = id; renderAll(true) }, id); await chay("phiếu");
  const ds = Object.entries(gom);
  tong += ds.length;
  console.log(`— ${mob ? "iPhone 390" : "Máy tính 1366"}, Kính ${kinh === "duc" ? "Đục" : "Trong"}: ${ds.length ? ds.length + " loại lỗi" : "không lỗi"}`);
  for (const [k, v] of ds) console.log(`  [${v.muc}] ${k} ×${v.n} (${[...v.o].join(", ")})\n    ${v.vd.map(s => s.slice(0, 170)).join("\n    ")}`);
  await ctx.close();
}
await b.close(); server.close();
console.log(tong ? "Xong: còn lỗi ở trên (lỗi tương phản trên kính thật có thể là báo nhầm vì công cụ không đọc được nền vẽ bằng WebGL)." : "Xong: không lỗi.");
process.exit(0);
