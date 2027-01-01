// Tự kiểm tra màn hình trước khi đẩy lên (12/2026): mở bản vừa dựng (docs/index.html) với dữ liệu mẫu tests/mau-lo.js
// ở cỡ máy tính và cỡ iPhone (Edge, và nhân Safari WebKit nếu đã cài), bấm qua mọi tab, mở phiếu lô, đổi sang Việc riêng.
// Thấy lỗi JS, tab hiện khung lỗi hoặc tab trống thì thoát mã 1 (build.py dừng, không đẩy).
// Không đăng nhập, không ghi gì lên Firestore (mẫu tự chặn lưu).  Dùng: node tools/kiem-tra-man.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright-core";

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
const URL0 = `http://127.0.0.1:${server.address().port}`;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const killer = setTimeout(() => { console.log("Kiểm tra màn hình: quá 4 phút, dừng."); process.exit(1); }, 240000);

const MAY = [
  { ten: "Máy tính (Edge 1366)", br: "edge", ctx: { viewport: { width: 1366, height: 820 } } },
  { ten: "iPhone (Edge 390)", br: "edge", ctx: { viewport: { width: 390, height: 844 }, userAgent: IPHONE, hasTouch: true, isMobile: true } },
  { ten: "iPhone (Safari WebKit 390)", br: "webkit", ctx: { viewport: { width: 390, height: 844 }, userAgent: IPHONE, hasTouch: true, isMobile: true } },
];
const loi = [];
let edge = null, wk = null;
try { edge = await chromium.launch({ channel: "msedge", headless: true }); } catch (e) { console.log("(không mở được Edge: " + String(e.message).split("\n")[0] + ")"); }
try { wk = await webkit.launch(); } catch (e) { console.log("(bỏ qua iPhone Safari: chưa cài WebKit — node tools/node_modules/playwright-core/cli.js install webkit)"); }
if (!edge) { console.log("Kiểm tra màn hình: không có trình duyệt để chạy."); process.exit(1); }

for (const m of MAY) {
  const b = m.br === "edge" ? edge : wk; if (!b) continue;
  const ctx = await b.newContext(m.ctx), p = await ctx.newPage(), errs = [];
  // không gọi ra ngoài: chặn Firebase, Google đăng nhập, máy chủ Apps Script (test chạy như máy chưa đăng nhập, không mạng)
  await p.route(u => !u.href.startsWith(URL0), r => r.abort());
  p.on("pageerror", e => errs.push(String(e.message || e).split("\n")[0]));
  const t0 = Date.now();
  try {
    await p.goto(URL0 + "/docs/index.html?test=1");
    await p.waitForFunction(() => typeof renderAll === "function" && typeof S === "object", null, { timeout: 20000 });
    await p.evaluate(async () => { eval(await (await fetch("/tests/mau-lo.js")).text()); });
    await p.waitForFunction(() => window.__mau === 1, null, { timeout: 15000 });
    const kq = await p.evaluate(async () => {
      const ngu = ms => new Promise(r => setTimeout(r, ms)), out = [];
      const xem = (ten) => { const c = document.getElementById("content");
        if (c.querySelector(".vfail")) out.push(ten + ": hiện khung lỗi");
        else if (!c.textContent.trim() && !c.querySelector("canvas,img,svg")) out.push(ten + ": trống"); };
      const VIEWS = [...new Set(["board", "team", "archive", "vv", "report", "sum", "tpl",
        ...[...document.querySelectorAll(".tabs button[data-view]")].filter(b => !b.hidden).map(b => b.dataset.view)])].filter(v => !["mail", "od"].includes(v)); // Thư, OneDrive cần máy chủ
      for (const sp of ["team", "mine"]) {
        await setSpace(sp);
        for (const v of VIEWS) { S.view = v; S.kbTd = ""; renderAll(true); await ngu(120); xem(`tab ${v}${sp === "mine" ? " (Việc riêng)" : ""}`); }
        S.view = "today"; S.tdMode = "lich"; renderAll(true); await ngu(120); xem("Lịch" + (sp === "mine" ? " (Việc riêng)" : "")); S.tdMode = "";
      }
      await setSpace("team"); S.view = "board"; renderAll(true); await ngu(150);
      if (!document.querySelector("#content .kc, #content [data-id]")) out.push("Quy trình: không có thẻ lô nào");
      for (const j of S.jobs.slice(0, 6)) {
        await openJobAny(j.id); await ngu(150);
        const d = document.getElementById("detail");
        if (!d || !d.textContent.trim() || d.querySelector(".empty-detail")) out.push("phiếu lô " + j.code + ": không hiện");
        (S.lotEdit || (S.lotEdit = {}))[j.id] = true; renderDetail(true); await ngu(80);
      }
      const tk = document.querySelector('#detail input[data-f="tkNo"]');
      if (tk) { tk.value = "1088722"; tk.dispatchEvent(new Event("change", { bubbles: true })); await ngu(50);
        if (!tk.closest(".fld").classList.contains("warn")) out.push("báo gõ sai số tờ khai: không hiện nhắc"); }
      S.sel = null; renderAll(true);
      return { out, n: window.sjErrN || 0 };
    });
    // phiếu lô phải cuộn được thật (24/12/2026: từ 17/12 phiếu trên máy tính bị khoá cuộn mà không ai biết, vì các phép thử cũ cuộn bằng lệnh)
    for (const duc of [false, true]) {
      const ten = "phiếu lô" + (duc ? " (Kính Đục)" : "");
      const o = await p.evaluate(async duc => { document.documentElement.classList.toggle("kinh-duc", duc); const j = S.jobs[0]; await openJobAny(j.id); (S.lotEdit || (S.lotEdit = {}))[j.id] = true; renderDetail(true); await new Promise(r => setTimeout(r, 700));
        const d = document.getElementById("detail"), r = d.getBoundingClientRect(); d.scrollTop = 0; return { x: r.x + r.width / 2, y: r.y + Math.min(r.height, innerHeight) / 2, ov: getComputedStyle(d).overflowY, dai: d.scrollHeight - d.clientHeight }; }, duc);
      if (o.dai < 100) kq.out.push(`${ten}: phiếu thử ngắn quá, không kiểm được cuộn`);
      else if (!/auto|scroll/.test(o.ov)) kq.out.push(`${ten}: bị khoá cuộn (overflow ${o.ov})`);
      else if (!m.ctx.isMobile) { await p.mouse.move(o.x, o.y); await p.mouse.wheel(0, 300); await p.waitForTimeout(500);
        if (await p.evaluate(() => document.getElementById("detail").scrollTop) < 50) kq.out.push(`${ten}: lăn chuột không cuộn`); }
    }
    // nút đang chọn trong phiếu phải đọc được ở cả hai sổ (01/01/2027: 23/12 tới 28/12 chữ trắng trên nền nhạt ở Việc riêng mà không ai biết)
    for (const sp of ["team", "mine"]) for (const duc of [false, true]) {
      const mo = await p.evaluate(async ([sp, duc]) => {
        document.documentElement.classList.toggle("kinh-duc", duc); await setSpace(sp); S.view = "board"; renderAll(true);
        const j = S.jobs.find(x => isOpen(x.status)); if (!j) return ["không có lô nào đang làm"];
        await openJobAny(j.id); (S.lotEdit || (S.lotEdit = {}))[j.id] = true; renderDetail(true); await new Promise(r => setTimeout(r, 500));
        const so = c => (c.match(/[\d.]+/g) || []).map(Number), sang = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b };
        const nen = e => { const lop = []; for (let x = e; x; x = x.parentElement) { const m = so(getComputedStyle(x).backgroundColor); if (m.length && (m[3] ?? 1) > 0) { lop.push(m); if ((m[3] ?? 1) >= 1) break } } return lop.reverse().reduce((n, m) => { const a = m[3] ?? 1; return [0, 1, 2].map(i => m[i] * a + n[i] * (1 - a)) }, [255, 255, 255]) };
        const L = [...document.querySelectorAll("#detail .chips2 button.on")].filter(b => b.offsetWidth); if (!L.length) return ["không thấy nút đang chọn nào"];
        return L.map(b => { const a = sang(so(getComputedStyle(b).color)), c = sang(nen(b)), k = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); return k < 4.5 ? `nút "${b.textContent.trim()}" đang chọn chỉ tương phản ${k.toFixed(1)}:1` : "" }).filter(Boolean);
      }, [sp, duc]);
      kq.out.push(...mo.map(x => `phiếu lô${sp === "mine" ? " Việc riêng" : ""}${duc ? " (Kính Đục)" : ""}: ${x}`));
    }
    await p.evaluate(() => setSpace("team"));
    await p.evaluate(() => { document.documentElement.classList.remove("kinh-duc"); S.sel = null; renderAll(true); }); await p.waitForTimeout(200);
    // bấm thật vào thanh tab như người dùng
    for (const v of ["board", "team"]) { const bt = p.locator(`.tabs button[data-view="${v}"]`).first(); if (await bt.isVisible().catch(() => false)) { await bt.click(); await p.waitForTimeout(400); } }
    const bd = await p.evaluate(() => { const c = document.getElementById("content"), r = c.getBoundingClientRect(); return { w: r.width, h: r.height, fail: !!c.querySelector(".vfail") }; });
    if (bd.fail || bd.w < 200 || bd.h < 150) kq.out.push(`bấm tab: vùng nội dung ${Math.round(bd.w)}x${Math.round(bd.h)}${bd.fail ? ", hiện khung lỗi" : ""}`);
    const all = [...kq.out, ...errs.map(e => "lỗi JS: " + e)];
    if (all.length) loi.push(...all.map(x => `${m.ten} · ${x}`));
    console.log(`  ${all.length ? "✗" : "✓"} ${m.ten}: ${all.length ? all.length + " lỗi" : "đạt"} (${((Date.now() - t0) / 1000).toFixed(1)} giây)`);
  } catch (e) {
    loi.push(`${m.ten} · không chạy được: ${String(e.message || e).split("\n")[0]}`); console.log(`  ✗ ${m.ten}: không chạy được`);
  }
  await ctx.close();
}
if (edge) await edge.close(); if (wk) await wk.close(); server.close(); clearTimeout(killer);
if (loi.length) { console.log("Kiểm tra màn hình: HỎNG\n  " + [...new Set(loi)].join("\n  ")); process.exit(1); }
console.log("Kiểm tra màn hình: đạt"); process.exit(0);
