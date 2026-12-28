/* static-shim.js — cho bản tĩnh (GitHub Pages, không có máy chủ).
 * Cung cấp window.claude.use("db" | "sample" | "assets") giống claude.ai:
 *  - db: lưu trong IndexedDB của trình duyệt (mỗi máy / trình duyệt một sổ riêng)
 *  - sample: gọi thẳng Claude API bằng API key người dùng tự nhập (chỉ lưu trong trình duyệt này)
 *  - assets: ảnh gốc thu nhỏ, lưu dạng data URL ngay trong job
 * Có nút "Cài đặt" để nhập key, sao lưu / khôi phục dữ liệu ra file JSON. */
(function () {
  "use strict";
  if (window.claude && window.claude.use) return;
  window.SOJOB_BLOB_BASE = ""; // id ảnh chính là data URL

  const KEY_LS = "sojob.anthropicKey";
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const onReady = fn => document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn) : fn();

  /* ---------- IndexedDB ---------- */
  const idb = new Promise((res, rej) => {
    const r = indexedDB.open("sojob", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("docs");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  async function tx(mode, fn) {
    const d = await idb;
    return new Promise((res, rej) => {
      const t = d.transaction("docs", mode), s = t.objectStore("docs");
      const out = fn(s);
      t.oncomplete = () => res(out && "result" in out ? out.result : undefined);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error("Giao dịch bị huỷ"));
    });
  }
  async function allDocs() {
    const d = await idb;
    return new Promise((res, rej) => {
      const out = [], c = d.transaction("docs").objectStore("docs").openCursor();
      c.onsuccess = () => { const k = c.result; if (!k) return res(out); out.push([k.key, k.value]); k.continue(); };
      c.onerror = () => rej(c.error);
    });
  }

  /* ---------- db: giả lập kiểu Firestore ---------- */
  const cols = {};
  const bc = "BroadcastChannel" in window ? new BroadcastChannel("sojob") : null;
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), b => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const loaded = allDocs().then(rows => {
    for (const [k, v] of rows) { const i = k.lastIndexOf("/"); colState(k.slice(0, i)).docs.set(k.slice(i + 1), v); }
  });
  function colState(name) { return cols[name] || (cols[name] = { docs: new Map(), listeners: new Set() }); }
  const docSnap = (id, data) => ({ id, exists: data !== undefined, data: () => clone(data), metadata: { fromCache: false, hasPendingWrites: false } });
  function buildSnap(st) {
    const docs = [...st.docs.keys()].sort().map(id => docSnap(id, st.docs.get(id)));
    return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false },
      docChanges: () => docs.map((doc, i) => ({ type: "added", doc, oldIndex: -1, newIndex: i })) };
  }
  function emit(st) { const s = buildSnap(st); st.listeners.forEach(l => { try { l.next(s); } catch (e) { console.error(e); } }); }
  // Tab khác cùng trình duyệt sửa dữ liệu: cập nhật theo
  if (bc) bc.onmessage = ev => {
    const { col, id, data } = ev.data || {}; if (!col) return;
    const st = colState(col);
    data === null ? st.docs.delete(id) : st.docs.set(id, data);
    emit(st);
  };
  const wrapErr = e => ({ code: e && e.name === "QuotaExceededError" ? "quota_exceeded" : "unavailable", message: "Không lưu được vào trình duyệt: " + (e && e.message || e) });

  function docRef(col, id) {
    const st = colState(col), k = col + "/" + id;
    return {
      id, path: k,
      async set(data) {
        await loaded;
        const v = clone(data);
        st.docs.set(id, v); emit(st);
        await tx("readwrite", s => { s.put(v, k); }).catch(e => { throw wrapErr(e); });
        bc && bc.postMessage({ col, id, data: v });
      },
      async update(data) {
        await loaded;
        if (!st.docs.has(id)) throw { code: "invalid_argument", message: "Tài liệu không tồn tại." };
        return this.set(Object.assign({}, st.docs.get(id), clone(data)));
      },
      async delete() {
        await loaded;
        st.docs.delete(id); emit(st);
        await tx("readwrite", s => { s.delete(k); }).catch(e => { throw wrapErr(e); });
        bc && bc.postMessage({ col, id, data: null });
      },
      async get() { await loaded; return docSnap(id, st.docs.get(id)); },
      onSnapshot(next, error) {
        const l = { next: () => next(docSnap(id, st.docs.get(id))), error };
        st.listeners.add(l);
        loaded.then(() => st.listeners.has(l) && l.next(), e => error && error({ code: "unavailable", message: String(e) }));
        return () => st.listeners.delete(l);
      },
      collection: name => colRef(k + "/" + name),
    };
  }
  function colRef(name, filt) {
    const st = colState(name);
    const pick = s => { if (!filt) return s; const docs = s.docs.filter(d => { const v = d.data(); return v && v[filt[0]] === filt[1]; }); return Object.assign({}, s, { docs, size: docs.length, empty: !docs.length }); };
    return {
      path: name,
      where: (f, op, v) => colRef(name, [f, v]),
      orderBy: () => colRef(name, filt),
      limit: () => colRef(name, filt),
      doc: id => docRef(name, id || rid()),
      async add(data) { const r = docRef(name, rid()); await r.set(data); return r; },
      async get() { await loaded; return pick(buildSnap(st)); },
      onSnapshot(next0, error) {
        const next = s => next0(pick(s));
        const l = { next, error };
        st.listeners.add(l);
        loaded.then(() => st.listeners.has(l) && next(buildSnap(st)), e => error && error({ code: "unavailable", message: String(e) }));
        return () => st.listeners.delete(l);
      },
    };
  }
  const db = {
    collection: p => colRef(p),
    doc(p) { const i = p.lastIndexOf("/"); return docRef(p.slice(0, i), p.slice(i + 1)); },
  };

  /* ---------- ảnh ---------- */
  async function shrink(blob, maxSide, quality) {
    try {
      if (!blob || !/^image\/(jpeg|png|webp)$/.test(blob.type) || typeof createImageBitmap !== "function") return blob;
      const bmp = await createImageBitmap(blob);
      const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
      if (k === 1 && blob.size < 1.5e6) { bmp.close && bmp.close(); return blob; }
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      bmp.close && bmp.close();
      return (await new Promise(r => c.toBlob(r, "image/jpeg", quality))) || blob;
    } catch (e) { return blob; }
  }
  const toDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
  const asList = v => !v ? [] : (v instanceof Blob ? [v] : Array.from(v));

  /* ---------- sample: gọi Claude API trực tiếp ---------- */
  function parseLoose(text) {
    const t = String(text || "").trim();
    try { return JSON.parse(t); } catch (e) {}
    const f = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (f) { try { return JSON.parse(f[1]); } catch (e) {} }
    const a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
    throw { code: "invalid_json", message: "Câu trả lời không phải JSON.", text: t };
  }
  async function sample(input, opts) {
    opts = opts || {};
    try { localStorage.removeItem(KEY_LS); } catch (e) {} // xoá key Claude cũ còn lưu trong trình duyệt (không gọi thẳng từ trình duyệt nữa)
    if (FB && fuser) return sampleServer(input, opts); // AI luôn qua máy chủ của sổ: Sổ chung dùng Gemini miễn phí, Việc riêng dùng Claude (key giấu ở máy chủ)
    throw { code: "sampling_disabled", message: "Bản dùng thử không có AI. Đăng nhập bản online để AI đọc ảnh, hoặc bấm “Đọc chữ (miễn phí)”." };
  }
  /* AI miễn phí: máy chủ Apps Script của sổ gọi Google Gemini (key giấu ở máy chủ), chỉ thành viên sổ dùng được */
  const AI_URL = "https://script.google.com/macros/s/AKfycbx-FOdffH6f0eEgM5IDNO7NavUe72wHahRBErwehN2zNTIxETteaUxGrhq0YkrvqS5Pbw/exec";
  /* đang ở Việc riêng của chủ sổ: máy chủ dùng Claude API trả phí (nếu đã cài CLAUDE_KEY) thay cho Gemini miễn phí */
  const rieng = () => { try { return !!(window.sojobRieng && window.sojobRieng()); } catch (e) { return false; } };
  async function sampleServer(input, opts) {
    opts = opts || {};
    const prompt = typeof input === "string" ? input : (input || []).map(m => m.content).join("\n\n");
    const files = [];
    for (const doc of asList(opts.documents).slice(0, 3)) { const u = await toDataURL(doc); files.push({ mime: "application/pdf", data: u.slice(u.indexOf(",") + 1) }); }
    for (const img of asList(opts.images).slice(0, Math.min(opts.maxImages || 5, 8))) { const b = await shrink(img, 1600, 0.85); const u = await toDataURL(b); files.push({ mime: b.type || "image/jpeg", data: u.slice(u.indexOf(",") + 1) }); }
    let token = ""; try { token = await window.firebase.auth().currentUser.getIdToken(); } catch (e) {}
    let r, j = null;
    try { r = await fetch(AI_URL, { method: "POST", signal: opts.signal, headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ ai: { prompt, files, json: !!opts.json, rieng: rieng() }, token }) }); j = await r.json(); }
    catch (e) { if (e && e.name === "AbortError") throw { code: "cancelled", message: "Đã dừng." }; throw { code: "unavailable", message: "Không kết nối được máy chủ AI. Kiểm tra mạng rồi thử lại." }; }
    if (!j || !j.ok) throw { code: (j && j.code) || "upstream_error", message: (j && j.msg) || "AI chưa trả lời được. Thử lại sau." };
    if (typeof opts.onText === "function") { try { opts.onText({ text: j.text, delta: j.text }); } catch (e) {} }
    return { text: j.text, truncated: !!j.truncated, modelTierApplied: /^claude/.test(j.model || "") ? "claude" : "gemini" };
  }
  sample.json = async (input, opts) => {
    const r = await sample(input, Object.assign({}, opts, { json: true }));
    if (r.truncated) throw { code: "invalid_json", message: "Câu trả lời bị cắt ngắn.", text: r.text };
    return parseLoose(r.text);
  };
  sample.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 5, maxInputBytes: 10 * 1024 * 1024, mediaTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"] } });

  /* ---------- assets: ảnh gốc thu nhỏ, lưu thẳng trong job ---------- */
  /* Nén ảnh chụp màn hình nhỏ nhất mà chữ vẫn đọc được: rộng tối đa 1000px (ảnh dài thì cao tối đa 4000px),
   * WebP (Safari cũ không có thì JPEG), giảm chất lượng dần cho tới khi dưới ~120 KB. */
  async function compactForStore(blob) {
    try {
      if (!blob || !/^image\//.test(blob.type) || typeof createImageBitmap !== "function") return blob;
      const bmp = await createImageBitmap(blob);
      const W = bmp.width, H = bmp.height, TARGET = 120 * 1024;
      let k = Math.min(1, 1000 / W, 4000 / H), out = null;
      for (let round = 0; round < 3; round++) {
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
        for (const q of [0.6, 0.48, 0.38]) {
          let b = await new Promise(r => c.toBlob(r, "image/webp", q));
          if (!b || b.type !== "image/webp") b = await new Promise(r => c.toBlob(r, "image/jpeg", q + 0.05));
          if (b) out = b;
          if (b && b.size <= TARGET) { bmp.close && bmp.close(); return b; }
        }
        k *= 0.8; // vẫn nặng: thu nhỏ thêm một chút
      }
      bmp.close && bmp.close();
      return out && out.size < blob.size ? out : blob;
    } catch (e) { return blob; }
  }
  const assets = {
    async upload(blob) {
      const b = await compactForStore(blob);
      const url = await toDataURL(b);
      return { id: url, url, sizeBytes: b.size, contentType: b.type };
    },
    async list() { return { assets: [], usage: {} }; },
    async delete() { throw { code: "not_supported", message: "Chưa hỗ trợ xoá ảnh." }; },
  };

  /* ---------- Cài đặt: API key, sao lưu, khôi phục ---------- */
  function overlay(html) {
    const d = document.createElement("div");
    d.className = "modal";
    d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(d);
    return d;
  }
  let settingsOpen = false;
  function openSettings(reason) {
    if (settingsOpen) return; settingsOpen = true;
    const d = overlay(`<h2>Cài đặt</h2><button type="button" class="sj-x" id="sj-x" aria-label="Đóng" title="Đóng (Esc)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      ${reason === "nokey" ? `<div class="banner">AI chưa dùng được ở đây. Bấm <b>Đóng</b>, rồi bấm <b>Tạo job trống</b> hoặc <b>+ Tạo job</b> để gõ tay.</div>` : ""}
      ${FB ? `<p class="note" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span>Đang đăng nhập <b>${esc(fuser && fuser.email || "")}</b>${ROLE === "owner" ? " (chủ sổ)" : " (nhân viên)"}.</span><button class="ghost sm" id="sj-logout" style="margin-left:auto">Đăng xuất</button></p>${ROLE === "owner" ? `
      <div class="mrow" style="justify-content:flex-start;align-items:flex-end;flex-wrap:wrap"><label class="fld" style="flex:1;min-width:160px;margin:0"><span>Tên hiển thị của bạn (cả nhóm thấy)</span><input id="sj-myn" autocomplete="off" value="${esc(window.SOJOB_USER || "")}" placeholder="VD: Đức"></label><button class="primary" id="sj-mysave">Lưu tên</button></div>` : ""}`
        : `<p>Bản dùng thử trên GitHub Pages. Dữ liệu chỉ nằm <b>trong trình duyệt này</b>: máy khác, trình duyệt khác sẽ thấy sổ trống. Nhớ sao lưu thường xuyên.</p>`}
      
      ${(window.SJ_UI || "glass") === "glass" ? `<h2 style="margin-top:14px">Kính</h2><div class="chips2 sj-kinh" role="group" aria-label="Độ trong của kính">${[["trong","Trong"],["duc","Đục (dễ đọc hơn)"]].map(([v, l]) => `<button type="button" data-kinh-set="${v}" class="${(window.SJ_KINH || "trong") === v ? "on" : ""}" aria-pressed="${(window.SJ_KINH || "trong") === v}">${l}</button>`).join("")}</div><p class="note" style="margin-top:4px">Đục: nền phẳng, các tấm thành trắng đặc, chữ rõ hơn khi màn hình chói. Chỉ đổi trên máy này.</p><p class="note sj-kinh-sys" style="margin-top:4px"${window.SJ_KINH_SYS && window.SJ_KINH_SYS() ? "" : " hidden"}>Máy này đang bật Tăng tương phản hoặc Giảm độ trong suốt nên app luôn dùng Kính Đục (theo cách iPhone, Mac làm). Tắt cài đặt đó trong máy thì lựa chọn ở trên có hiệu lực lại.</p>` : ""}
      ${window.sojobAppOn && window.sojobAppOn() ? `<h2 style="margin-top:14px">App trên máy này</h2><div id="sj-app" class="note sj-app"></div>` : ""}
      ${FB && ROLE === "owner" && window.sojobXl ? `<h2 style="margin-top:14px">File Excel tờ khai (Việc riêng)</h2><div id="sj-xl" class="note xl-set"></div>` : ""}
      ${FB && ROLE === "owner" && window.sojobOd ? `<h2 style="margin-top:14px">OneDrive (file khách gửi)</h2><div id="sj-od" class="note"></div>` : ""}
      ${FB && ROLE === "owner" ? `<h2 style="margin-top:14px">Tình trạng máy chủ</h2><div id="sj-health" class="note">Đang hỏi máy chủ…</div>` : ""}
      ${FB && ROLE === "owner" ? `<h2 style="margin-top:14px">Lỗi trên máy mọi người</h2><div id="sj-errs" class="note er-box">Đang tải…</div>` : ""}
      ${FB && ROLE === "owner" ? `<h2 style="margin-top:14px">Ngày nghỉ lễ, Tết của hải quan</h2><div id="sj-holi" class="note stall holi"></div>` : ""}
      ${FB && ROLE === "owner" ? `<h2 style="margin-top:14px">Mẫu tin báo khách</h2><div id="sj-msgtpl" class="note bk-set"></div>` : ""}
      ${FB ? `<h2 style="margin-top:14px">Zalo</h2><div id="sj-zalo" class="note"></div>` : ""}
      ${FB && ROLE === "owner" ? `<h2 style="margin-top:14px">Thành viên</h2>
      <p class="note">Nhân viên đăng nhập bằng Google của họ tại link này. Họ thấy job họ tạo và job đã chia sẻ, không xoá được job và không vào được mục này.<br><b>Quyền Sửa</b>: tạo job, sửa thông tin, chuyển bước, báo giá, debit. <b>Quyền Chỉ xem</b>: chỉ xem và nhắn tin trong Trao đổi / Chat chung, không sửa được gì.</p>
      <div id="sj-mem" class="note">Đang tải…</div>
      <div class="mrow" style="justify-content:flex-start;flex-wrap:wrap;align-items:flex-end">
        <label class="fld" style="flex:2;min-width:180px;margin:0"><span>Email Google của nhân viên</span><input id="sj-me" type="email" autocomplete="off" spellcheck="false" placeholder="ten@gmail.com"></label>
        <label class="fld" style="flex:1;min-width:120px;margin:0"><span>Tên gọi</span><input id="sj-mn" autocomplete="off" placeholder="VD: Hạnh"></label>
        <label class="fld" style="flex:1;min-width:120px;margin:0"><span>Quyền</span><select id="sj-mp"><option value="edit">Sửa</option><option value="view">Chỉ xem</option></select></label>
        <button class="primary" id="sj-madd">Thêm</button></div>` : ""}
      ${FB && ROLE === "owner" ? `<h2 style="margin-top:14px">Dung lượng</h2><div id="sj-dung" class="note">Đang tải…</div>` : ""}
      ${FB && ROLE !== "owner" ? "" : `<h2 style="margin-top:14px">Dữ liệu</h2>
      ${FB ? '<p class="note">Máy chủ tự sao lưu mỗi đêm vào Google Drive (thư mục “So Job - Sao luu”, giữ 30 bản).</p>' : ""}
      <div class="mrow" style="justify-content:flex-start;flex-wrap:wrap">
        <button id="sj-exp">Tải file sao lưu (.json)</button>
        <button id="sj-imp">Khôi phục từ file…</button>
        <input id="sj-file" type="file" accept="application/json,.json" hidden>
      </div>`}
      <div class="mrow"><span id="sj-msg" class="note"></span><button id="sj-close">Đóng</button></div>`);
    const msg = (t, err) => { const n = $("#sj-msg", d); n.textContent = t; n.className = "note" + (err ? " err" : ""); };
    /* 21/12/2026 (PC): đóng được bằng Esc, nút ✕ ở góc trên, hoặc bấm ra ngoài hộp (chỉ khi nhấn chuột cũng ở ngoài, để kéo chọn chữ không lỡ đóng) */
    const escK = e => { if (e.key !== "Escape") return; if (!d.isConnected) { document.removeEventListener("keydown", escK, true); return; } e.stopPropagation(); close(); };
    const close = () => { d.remove(); settingsOpen = false; document.removeEventListener("keydown", escK, true); };
    d.classList.add("sj-cfg");
    $("#sj-close", d).onclick = close; $("#sj-x", d).onclick = close;
    document.addEventListener("keydown", escK, true);
    let downOut = false; d.addEventListener("mousedown", e => { downOut = e.target === d; }); d.addEventListener("click", e => { if (e.target === d && downOut) close(); });
    d.querySelectorAll("[data-kinh-set]").forEach(b => b.onclick = () => { const v = b.dataset.kinhSet; try { localStorage.setItem("sojob.kinh", v); } catch (e) { } window.SJ_KINH = v; if (window.SJ_KINH_AP) window.SJ_KINH_AP(); else document.documentElement.classList.toggle("kinh-duc", v === "duc"); d.querySelectorAll("[data-kinh-set]").forEach(x => { const on = x.dataset.kinhSet === v; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); });
    d.querySelectorAll("[data-big-set]").forEach(b => b.onclick = () => { const v = window.sojobBig ? window.sojobBig(b.dataset.bigSet === "1") : false; d.querySelectorAll("[data-big-set]").forEach(x => { const on = (x.dataset.bigSet === "1") === v; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); });
    { const mt = $("#sj-msgtpl", d); if (mt) { if (window.sojobMsgTpl) window.sojobMsgTpl(mt); else mt.textContent = "Mở sổ xong mới sửa được."; } }
    { const hh = $("#sj-holi", d); if (hh) { if (window.sojobHoli) window.sojobHoli(hh); else hh.textContent = "Mở sổ xong mới sửa được."; } }
    { const ob = $("#sj-od", d); if (ob) window.sojobOd(ob); }
    { const hb = $("#sj-health", d); if (hb) { if (window.sojobHealth) window.sojobHealth(hb); else hb.textContent = "Chưa xem được."; } }
    { const eb = $("#sj-errs", d); if (eb) { if (window.sojobErrs) window.sojobErrs(eb); else eb.textContent = "Mở sổ xong mới xem được."; } }
    { const lo = $("#sj-logout", d); if (lo) lo.onclick = () => { if (confirm("Đăng xuất " + (fuser && fuser.email || "") + "?")) fauth.signOut(); }; } // điện thoại: nút Đăng xuất ở đầu trang đã ẩn, đăng xuất ở đây
    const mys = $("#sj-mysave", d);
    if (mys) mys.onclick = async () => {
      const n = $("#sj-myn", d).value.trim().slice(0, 40), mail = String(fuser && fuser.email || "").toLowerCase();
      if (!n) { msg("Nhập tên hiển thị.", true); return; }
      mys.disabled = true;
      try {
        await fdb.doc("meta/people").set({ p: { [mail]: { n: n, at: Date.now(), set: "owner" } } }, { merge: true });
        window.SOJOB_USER = n; try { localStorage.setItem("sojob.myName." + mail, n); } catch (e) {}
        msg("Đã lưu tên: " + n + ". Tin nhắn và job mới sẽ ghi tên này.");
      } catch (e) { msg("Chưa lưu được: " + (e.message || e.code), true); }
      mys.disabled = false;
    };
    const zl = $("#sj-zalo", d); if (zl && window.sojobZalo) window.sojobZalo(zl); else if (zl) zl.remove();
    { const ap = $("#sj-app", d); if (ap && window.sojobApp) window.sojobApp(ap); } // Cài app vào máy tính / điện thoại (18/12)
    { const xb = $("#sj-xl", d); if (xb) { const h = xb.previousElementSibling; window.sojobXl(xb); if (!xb.isConnected && h) h.remove(); } } // nối file Excel tờ khai trên OneDrive với Việc riêng (18/12)
    const dg = $("#sj-dung", d);
    if (dg) { if (window.sojobDung) window.sojobDung(dg); else dg.textContent = "Chưa xem được dung lượng."; }
    const memBox = $("#sj-mem", d);
    if (memBox) {
      const draw = async () => {
        try {
          const s = await fdb.collection("members").get();
          memBox.innerHTML = s.empty ? "Chưa có nhân viên nào." : s.docs.map(x => `<div style="display:flex;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid var(--line)"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis"><b>${esc(x.data().name || "")}</b> ${esc(x.id)}</span><select data-perm="${esc(x.id)}" aria-label="Quyền của ${esc(x.id)}" style="width:auto;min-width:110px"><option value="edit"${(x.data().perm || "edit") === "edit" ? " selected" : ""}>Sửa</option><option value="view"${x.data().perm === "view" ? " selected" : ""}>Chỉ xem</option></select><button class="ghost sm danger" data-rm="${esc(x.id)}">Bỏ</button></div>`).join("");
          memBox.querySelectorAll("[data-perm]").forEach(sel => sel.onchange = async () => {
            try { await fdb.doc("members/" + sel.dataset.perm).set({ perm: sel.value }, { merge: true }); msg(`Đã đổi quyền của ${sel.dataset.perm}: ${sel.value === "view" ? "Chỉ xem" : "Sửa"}. Người đó tải lại trang là áp dụng.`); }
            catch (e) { msg("Chưa đổi được: " + (e.message || e.code), true); draw(); }
          });
          memBox.querySelectorAll("[data-rm]").forEach(b => b.onclick = async () => {
            if (!confirm("Bỏ quyền của " + b.dataset.rm + "? Người này sẽ không mở được sổ nữa.")) return;
            try { await fdb.doc("members/" + b.dataset.rm).delete(); draw(); } catch (e) { msg("Chưa bỏ được: " + (e.message || e.code), true); }
          });
        } catch (e) { memBox.textContent = "Chưa đọc được danh sách: " + (e.message || e.code); }
      };
      draw();
      $("#sj-madd", d).onclick = async () => {
        const em = $("#sj-me", d).value.trim().toLowerCase(), nm = $("#sj-mn", d).value.trim(), pm = ($("#sj-mp", d) || {}).value === "view" ? "view" : "edit";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { msg("Email chưa đúng.", true); return; }
        if (fuser && em === (fuser.email || "").toLowerCase()) { msg("Đây là email của chủ sổ.", true); return; }
        try { await fdb.doc("members/" + em).set({ name: nm, role: "staff", perm: pm, addedAt: Date.now() }); $("#sj-me", d).value = ""; $("#sj-mn", d).value = ""; msg("Đã thêm " + em + " · quyền " + (pm === "view" ? "Chỉ xem" : "Sửa") + "."); draw(); }
        catch (e) { msg("Chưa thêm được: " + (e.message || e.code), true); }
      };
    }
    const exp = $("#sj-exp", d); if (exp) exp.onclick = async () => {
      exp.disabled = true; msg("Đang gom dữ liệu, có cả tin nhắn…");
      try { const rows = FB ? await cloudAll() : await allDocs(); taiSaoLuu(rows, "so-job-"); msg("Đã tải " + rows.length + " mục."); }
      catch (e) { msg("Chưa tải được: " + (e.message || e.code), true); } finally { exp.disabled = false; }
    };
    if (!exp) return;
    $("#sj-imp", d).onclick = () => $("#sj-file", d).click();
    $("#sj-file", d).onchange = async e => {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        if (!j || j.app !== "so-job" || !Array.isArray(j.docs)) throw new Error("File không phải bản sao lưu Sổ Job.");
        const good = j.docs.filter(x => x && typeof x.path === "string" && /^[a-z]+\/.+/.test(x.path) && x.data && typeof x.data === "object");
        if (!good.length) throw new Error("File sao lưu này không có mục nào.");
        msg("Đang so file với sổ hiện tại…");
        const cu = new Map(FB ? await cloudAll() : await allDocs());
        const kq = await hoiKhoiPhuc(f.name, j.exportedAt, good, cu); if (!kq) { msg("Đã huỷ, sổ không đổi gì."); return; }
        const L = kq.L;
        if (kq.de) taiSaoLuu([...cu], "truoc-khi-khoi-phuc-"); // giữ lại sổ hiện tại trước khi ghi đè
        if (FB) { msg("Đang ghi lên kho online…"); const n = await cloudPut(L, t => msg("Đang ghi " + t + " / " + L.length + " mục…")); msg("Đã khôi phục " + n + " mục lên kho online."); return; }
        await tx("readwrite", s => { L.forEach(([p, v]) => s.put(v, p)); });
        msg("Đã khôi phục " + L.length + " mục. Đang tải lại…");
        setTimeout(() => location.reload(), 800);
      } catch (err) { msg(err.message || "Không đọc được file.", true); }
    };
  }
  onReady(() => {
    const top = $(".top"); if (!top) return;
    const b = document.createElement("button");
    b.className = "ghost sm"; b.id = "btnSettings"; b.title = "Cài đặt"; b.setAttribute("aria-label", "Cài đặt");
    b.innerHTML = '<svg class="svi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg><span class="st-lb">Cài đặt</span>';
    b.onclick = () => openSettings();
    top.appendChild(b);
  });

  /* ---------- đọc chữ trong ảnh miễn phí (Tesseract, chạy ngay trên máy) ---------- */
  let ocrWorker = null;
  function loadScript(src) {
    return new Promise((res, rej) => { if (window.Tesseract) return res(); const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Không tải được bộ đọc chữ. Kiểm tra mạng.")); document.head.appendChild(s); });
  }
  let ocrProgress = null;
  window.SOJOB_OCR = async (files, onProgress, signal) => {
    ocrProgress = onProgress;
    if (!ocrWorker) ocrWorker = (async () => {
      await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js");
      return window.Tesseract.createWorker("vie", 1, { logger: m => { if (ocrProgress) try { ocrProgress(m.status, m.progress || 0); } catch (e) {} } });
    })().catch(e => { ocrWorker = null; throw e; });
    const w = await ocrWorker;
    const out = [];
    for (const f of asList(files)) {
      if (signal && signal.aborted) throw { code: "cancelled", message: "Đã dừng." };
      const { data } = await w.recognize(f);
      out.push((data && data.text || "").trim());
    }
    if (signal && signal.aborted) throw { code: "cancelled", message: "Đã dừng." };
    return out.filter(Boolean).join("\n\n");
  };

  /* ---------- kho online (Firebase): bật khi có firebase-config.js ---------- */
  const FB = window.SOJOB_FIREBASE && window.SOJOB_FIREBASE.apiKey ? window.SOJOB_FIREBASE : null;
  const COLS = ["jobs", "meta", "partners", "todos", "members", "mypartners"];
  const FBV = "10.12.2";
  const GSI_CLIENT = "873642807388-5o6iava8425nmu0bnn9mv0aqdfth1885.apps.googleusercontent.com"; // mã OAuth web công khai của dự án Firebase
  function addScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Không tải được " + src.split("/").pop() + ". Kiểm tra mạng.")); document.head.appendChild(s); });
  }
  let fdb = null, fauth = null, fuser = null, ROLE = "owner";
  const ROLE_LS = "sojob.role";
  async function cloudAll() { // đủ như bản sao lưu đêm: có Chat chung và Trao đổi của từng lô. Đọc hỏng chỗ nào thì ném lỗi, không trả danh sách thiếu
    const rows = [], lo = [], S = { source: "server" };
    for (const c of COLS.concat("teamchat")) { const s = await fdb.collection(c).get(S); s.docs.forEach(d => { rows.push([c + "/" + d.id, d.data()]); if (c === "jobs") lo.push(d.id); }); }
    for (let i = 0; i < lo.length; i += 25) (await Promise.all(lo.slice(i, i + 25).map(id => fdb.collection("jobs/" + id + "/chat").get(S).then(s => s.docs.map(d => ["jobs/" + id + "/chat/" + d.id, d.data()]))))).forEach(x => rows.push(...x));
    return rows;
  }
  async function cloudPut(rows, tien) { // mỗi đợt tối đa 400 mục và 8 MB (Firestore giới hạn 10 MB / đợt)
    let n = 0, dot = [], nang = 0;
    const ghi = async () => { if (!dot.length) return; const b = fdb.batch(); dot.forEach(([p, v]) => b.set(fdb.doc(p), v));
      try { await b.commit(); } catch (e) { throw new Error("Dừng giữa chừng: đã ghi " + n + " / " + rows.length + " mục, phần còn lại chưa đổi. Khôi phục lại từ đầu được. (" + (e.message || e.code) + ")"); }
      n += dot.length; dot = []; nang = 0; if (tien) tien(n); };
    for (const [p, v] of rows) { const t = JSON.stringify(v), k = new Blob([t]).size; if (dot.length >= 400 || nang + k > 8e6) await ghi(); dot.push([p, JSON.parse(t)]); nang += k; }
    await ghi(); return n;
  }
  function taiSaoLuu(rows, ten) {
    const blob = new Blob([JSON.stringify({ app: "so-job", version: 1, exportedAt: new Date().toISOString(), docs: rows.map(([k, v]) => ({ path: k, data: v })) })], { type: "application/json" });
    const a = document.createElement("a"), d = new Date();
    a.href = URL.createObjectURL(blob); a.download = ten + new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }
  /* Hỏi trước khi khôi phục. File cũ không cho biết mục thiếu là bị mất hay đã cố ý xoá, nên KHÔNG tự thêm: chủ sổ tick từng lô.
     Lô thêm lại thì tin Trao đổi của lô đi theo. Nhân viên (members/): đang có thì không bao giờ ghi đè quyền, đã bỏ thì phải tick riêng.
     Khôi phục không bao giờ đổi sổ của lô đang có (shared, createdBy giữ theo sổ hiện tại): lô đã về Việc riêng không quay lại Sổ chung.
     Danh bạ đã chuyển sang mypartners/ thì không thêm lại vào partners/ (nhân viên đọc được).
     Trả null (huỷ) hoặc { L: [[path, data]], de: có ghi đè } */
  function hoiKhoiPhuc(ten, luc, good, cu) {
    return new Promise(res => {
      const t = Date.parse(luc || ""), gio = v => new Date(v).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
      const cha = p => { const m = /^jobs\/([^/]+)\/chat\//.exec(p); return m ? "jobs/" + m[1] : ""; };
      const N = new Map(), them = (k, ten, x) => { if (!N.has(k)) N.set(k, { ten, L: [] }); N.get(k).L.push([x.path, x.data]); };
      const lo = [], de = [], coLo = new Set(good.filter(x => /^jobs\/[^/]+$/.test(x.path)).map(x => x.path)); let moCoi = 0, giuQuyen = 0, giuSo = 0, giuDb = 0;
      const giu = (nay, cuF) => { const v = { ...cuF }; if (!!nay.shared !== !!cuF.shared) giuSo++; for (const k of ["shared", "createdBy", "createdByName"]) if (k in nay) v[k] = nay[k]; else delete v[k]; return v; };
      for (const x of good) {
        const c = cha(x.path), co = cu.has(x.path);
        if (/^members\//.test(x.path)) { if (co) giuQuyen++; else them(x.path, "Nhân viên " + x.path.slice(8) + (x.data.perm === "view" ? " (quyền Chỉ xem)" : " (quyền Sửa)"), x); }
        else if (co) de.push([x.path, /^jobs\/[^/]+$/.test(x.path) ? giu(cu.get(x.path), x.data) : x.data]);
        else if (/^partners\//.test(x.path) && cu.has("my" + x.path)) giuDb++;
        else if (/^jobs\/[^/]+$/.test(x.path)) lo.push(x);
        else if (c && !cu.has(c)) { if (!coLo.has(c)) moCoi++; }
        else if (c) them("tinlo", "tin Trao đổi của các lô đang có trong sổ", x);
        else if (/^teamchat\//.test(x.path)) them("tin", "tin Chat chung", x);
        else if (/^todos\//.test(x.path)) them("todos", "việc cần làm", x);
        else if (/partners\//.test(x.path)) them("doitac", "đối tác", x);
        else them("khac", "mục cài đặt khác", x);
      }
      lo.sort((a, b) => Number(b.data.updatedAt || 0) - Number(a.data.updatedAt || 0));
      lo.forEach(x => N.set(x.path, { lo: 1, ten: [x.data.code || x.path.slice(5), x.data.title || x.data.company || ""].filter(Boolean).join(" · "), sau: [x.data.shared ? "Sổ chung" : "Việc riêng", x.data.status, Number(x.data.updatedAt) ? "sửa cuối " + new Date(Number(x.data.updatedAt)).toLocaleDateString("vi-VN") : ""].filter(Boolean).join(", "), L: [[x.path, x.data], ...good.filter(y => cha(y.path) === x.path).map(y => [y.path, y.data])] }));
      const moi = de.filter(([p, v]) => /^jobs\/[^/]+$/.test(p) && Number(cu.get(p).updatedAt || 0) > Number(v.updatedAt || 0)).length;
      const o = (k, nd) => `<label style="display:flex;gap:10px;align-items:center;min-height:44px;padding:4px 0;cursor:pointer;overflow-wrap:anywhere"><input type="checkbox" data-o="${esc(k)}" style="width:20px;height:20px;flex:none;margin:0"><span style="min-width:0">${nd}</span></label>`;
      const E = [...N].filter(([, v]) => !v.lo), nv = E.filter(([k]) => /^members\//.test(k)), kh = E.filter(([k]) => !/^members\//.test(k)), dau = h => `<h3 style="margin:14px 0 2px;font-size:15px">${h}</h3>`;
      const d = overlay(`<h2>Khôi phục từ file?</h2>
        <p style="margin:0 0 6px;overflow-wrap:anywhere"><b>${esc(t ? gio(t) : "không rõ ngày")}</b> · ${esc(ten)}</p>
        <p style="margin:0">Mục thiếu có thể là đã bị xoá có chủ ý. Chỉ những gì bạn tick mới được thêm lại.</p>
        ${lo.length ? dau(lo.length + " lô có trong file, không còn trong sổ") + (lo.length > 1 ? o("*", "<b>Chọn tất cả " + lo.length + " lô</b>") : "") + `<div data-lo style="max-height:34vh;overflow:auto;border-block:1px solid rgba(128,128,128,.3)">${lo.map(x => { const v = N.get(x.path); return o(x.path, esc(v.ten) + `<br><small>${esc(v.sau)}${v.L.length > 1 ? (v.sau ? ", " : "") + (v.L.length - 1) + " tin nhắn" : ""}</small>`); }).join("")}</div>` : ""}
        ${kh.length ? dau("Mục khác không còn trong sổ") + kh.map(([k, v]) => o(k, v.L.length + " " + esc(v.ten))).join("") : ""}
        ${nv.length ? dau("Nhân viên đã bỏ khỏi sổ") + nv.map(([k, v]) => o(k, esc(v.ten) + "<br><small>Tick là người này vào lại được sổ</small>")).join("") : ""}
        ${de.length ? dau("Mục sổ đang có") + o("de", `Ghi đè ${de.length} mục bằng bản trong file${moi ? `<br><small style="color:#B42318">${moi} lô đã sửa sau ngày này, ghi đè là mất phần sửa đó</small>` : ""}`) : ""}
        ${moCoi || giuQuyen || giuSo || giuDb ? `<p style="margin:10px 0 0"><small>${[moCoi ? moCoi + " tin nhắn của lô không còn ở đâu: bỏ qua." : "", giuQuyen ? "Quyền của nhân viên đang có trong sổ: giữ nguyên." : "", giuSo ? giuSo + " lô đã chuyển sổ sau ngày này: vẫn ở sổ hiện tại." : "", giuDb ? giuDb + " đối tác đã chuyển sang Việc riêng: không đưa lại vào danh bạ chung." : ""].filter(Boolean).join(" ")}</small></p>` : ""}
        <div class="mrow" style="flex-wrap:wrap;margin-top:14px;padding-right:8px!important"><button type="button" data-k="">Huỷ bỏ</button><button type="button" class="primary" data-k="ok" disabled>Chưa chọn mục nào</button></div>`);
      const O = [...d.querySelectorAll("[data-o]")], nut = d.querySelector('[data-k="ok"]'), tat = O.find(x => x.dataset.o === "*"), LO = O.filter(x => N.get(x.dataset.o)?.lo);
      let chac = false; const xong = v => { d.remove(); document.removeEventListener("keydown", k, true); res(v); }, k = e => { if (e.key === "Escape") { e.stopPropagation(); xong(null); } };
      const chon = () => { const L = []; let ghi = false; O.forEach(x => { if (!x.checked || x === tat) return; if (x.dataset.o === "de") { ghi = true; L.push(...de); } else L.push(...N.get(x.dataset.o).L); }); return { L, de: ghi }; };
      const ve = () => { chac = false; const c = chon(); nut.disabled = !c.L.length; nut.textContent = c.L.length ? (c.de ? "Khôi phục và ghi đè, " : "Thêm lại ") + c.L.length + " mục" : "Chưa chọn mục nào"; };
      document.addEventListener("keydown", k, true);
      d.addEventListener("change", e => { if (e.target === tat) LO.forEach(x => { x.checked = tat.checked; }); else if (tat) tat.checked = LO.every(x => x.checked); ve(); });
      d.addEventListener("click", e => { if (e.target === d) return xong(null); const b = e.target.closest("[data-k]"); if (!b || b.disabled) return; if (!b.dataset.k) return xong(null);
        const c = chon(); if (c.de && !chac) { chac = true; b.textContent = "Bấm lần nữa để ghi đè"; return; } xong(c); });
      d.querySelector('[data-k=""]').focus();
    });
  }
  function loginScreen(err) {
    onReady(() => {
      let d = document.getElementById("sj-login");
      if (!d) { d = overlay(""); d.id = "sj-login"; }
      const sheet = d.querySelector(".sheet");
      sheet.style.maxWidth = "420px"; sheet.style.marginTop = "14vh";
      sheet.innerHTML = `<h2>Đăng nhập · Theo dõi làm hàng</h2>
        <p>Dữ liệu lưu online. Đăng nhập cùng tài khoản Google trên điện thoại và máy tính để thấy chung một sổ.</p>
        ${err ? `<div class="banner">${esc(err)}</div>` : ""}
        <div id="sj-gsi" style="display:flex;justify-content:center;min-height:46px;margin:12px 0 4px"></div>
        <div class="mrow" style="justify-content:center"><button class="ghost sm" id="sj-g">Không thấy nút? Đăng nhập cách khác</button></div>
        ${fuser ? `<div class="mrow"><button class="ghost" id="sj-out2">Đăng xuất ${esc(fuser.email || "")}</button></div>` : ""}`;
      sheet.querySelector("#sj-g").onclick = async () => {
        const p = new firebase.auth.GoogleAuthProvider();
        p.setCustomParameters({ prompt: "select_account" });
        try { await fauth.signInWithPopup(p); }
        catch (e) {
          if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) { try { await fauth.signInWithRedirect(p); return; } catch (e2) { e = e2; } }
          if (e && e.code === "auth/popup-closed-by-user") return;
          loginScreen("Không đăng nhập được: " + (e && (e.message || e.code)));
        }
      };
      const o = sheet.querySelector("#sj-out2"); if (o) o.onclick = () => fauth.signOut();
      // Đăng nhập bằng cửa sổ của Google (không đi vòng qua firebaseapp.com → chạy được trên Safari / iPhone / app ngoài màn hình chính)
      addScript("https://accounts.google.com/gsi/client").then(() => {
        const box = sheet.querySelector("#sj-gsi"); if (!box || !window.google || !google.accounts) throw new Error("gsi");
        google.accounts.id.initialize({
          client_id: GSI_CLIENT, ux_mode: "popup", auto_select: false, itp_support: true, use_fedcm_for_prompt: true,
          callback: async r => {
            try { await fauth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(r.credential)); }
            catch (e) { loginScreen("Không đăng nhập được: " + (e && (e.message || e.code))); }
          }
        });
        google.accounts.id.renderButton(box, { theme: "filled_blue", size: "large", shape: "pill", text: "signin_with", locale: "vi", width: 280 });
      }).catch(() => { const g = sheet.querySelector("#sj-g"); if (g) { g.className = "primary"; g.style.padding = "10px"; g.textContent = "Đăng nhập bằng Google"; } });
    });
  }
  function userBar() {
    onReady(() => {
      const top = $(".top"); if (!top || $("#sj-user")) return;
      const s = document.createElement("button");
      s.id = "sj-user"; s.className = "ghost sm"; s.title = "Đăng xuất " + (fuser.email || "");
      s.textContent = "Đăng xuất"; s.onclick = () => { if (confirm("Đăng xuất " + (fuser.email || "") + "?")) fauth.signOut(); };
      top.appendChild(s);
    });
  }
  const cloudReady = !FB ? null : (async () => {
    // tải song song 3 thư viện (nhanh hơn tải lần lượt), async=false để vẫn chạy đúng thứ tự app → auth → firestore
    await Promise.all(["app", "auth", "firestore"].map(f => new Promise((res, rej) => { const s = document.createElement("script"); s.src = `https://www.gstatic.com/firebasejs/${FBV}/firebase-${f}-compat.js`; s.async = false; s.onload = res; s.onerror = () => rej(new Error("Không tải được firebase-" + f + ". Kiểm tra mạng.")); document.head.appendChild(s); })));
    firebase.initializeApp(FB);
    fauth = firebase.auth();
    fdb = firebase.firestore();
    fdb.settings({ ignoreUndefinedProperties: true, merge: true });
    try { await fdb.enablePersistence({ synchronizeTabs: true }); window.SOJOB_CATMAY = true; } catch (e) { window.SOJOB_CATMAY = false; /* trình duyệt không hỗ trợ: vẫn chạy online */ }
    let first = true;
    return new Promise(res => {
      fauth.onAuthStateChanged(async u => {
        if (!u) { if (!first) { location.reload(); return; } first = false; fuser = null; loginScreen(); return; }
        first = false; fuser = u;
        const mail = (u.email || "").toLowerCase();
        // Chưa có trong members/: nếu vẫn đọc được sổ thì là quy tắc Firestore cũ (chỉ chủ sổ vào được) → chủ sổ
        const legacyOwner = async () => { try { await fdb.doc("meta/templates").get({ source: "server" }); return true; } catch (e) { return false; } };
        const denied = () => loginScreen(`Tài khoản ${u.email} chưa được cấp quyền dùng sổ này. Gửi email này cho chủ sổ để được thêm vào (Cài đặt → Thành viên), hoặc đăng xuất để chọn tài khoản khác.`);
        // Chủ sổ: đọc được cả danh sách thành viên. Nhân viên: chỉ có hồ sơ của mình trong members/.
        let memName = "", PERM = "edit";
        try { await fdb.collection("members").limit(1).get({ source: "server" }); ROLE = "owner"; }
        catch (e) {
          if (e && e.code === "permission-denied") {
            try { const m = await fdb.doc("members/" + mail).get({ source: "server" }); if (m.exists) { ROLE = "staff"; memName = String((m.data() || {}).name || "").trim(); PERM = (m.data() || {}).perm === "view" ? "view" : "edit"; } else if (await legacyOwner()) ROLE = "owner"; else { denied(); return; } }
            catch (e2) { if (e2 && e2.code === "permission-denied") { if (await legacyOwner()) ROLE = "owner"; else { denied(); return; } } else { ROLE = (localStorage.getItem(ROLE_LS + "." + mail) || "staff"); PERM = localStorage.getItem(ROLE_LS + ".perm." + mail) || "edit"; } }
          } else { ROLE = (localStorage.getItem(ROLE_LS + "." + mail) || "staff"); PERM = localStorage.getItem(ROLE_LS + ".perm." + mail) || "edit"; } // mất mạng: dùng vai trò lần trước
        }
        try { localStorage.setItem(ROLE_LS + "." + mail, ROLE); } catch (e) {}
        if (ROLE === "owner") PERM = "edit";
        try { localStorage.setItem(ROLE_LS + ".perm." + mail, PERM); } catch (e) {}
        window.SOJOB_ROLE = ROLE; window.SOJOB_EMAIL = mail; window.SOJOB_PERM = PERM;
        if (memName) try { localStorage.setItem("sojob.memName." + mail, memName); } catch (e) {}
        if (!memName && ROLE === "staff") try { memName = localStorage.getItem("sojob.memName." + mail) || ""; } catch (e) {}
        if (!memName && ROLE === "owner") try { memName = localStorage.getItem("sojob.myName." + mail) || ""; } catch (e) {} // tên chủ sổ tự đặt (Cài đặt → Tên hiển thị)
        window.SOJOB_USER = memName || u.displayName || u.email || ""; // tên chủ sổ đặt cho nhân viên được ưu tiên
        const l = document.getElementById("sj-login"); if (l) l.remove();
        userBar();
        res(fdb);
      });
    });
  })().catch(e => { onReady(() => { const b = $("#banner"); if (!b) return; const m = String(e && e.message || e); /* 21/12/2026: không tải được thư viện = mất mạng, nói bằng lời thường; chi tiết kỹ thuật để trong title */
    b.innerHTML = /^Không tải được/.test(m) ? `<div class="banner" title="${esc(m)}">Mất kết nối máy chủ. Kiểm tra mạng rồi tải lại trang.</div>` : `<div class="banner">Không kết nối được kho online: ${esc(m)}</div>`; }); return null; });

  const caps = { db, sample, assets };
  window.claude = Object.freeze({ use: async name => {
    if (cloudReady && name === "db") return await cloudReady;
    if (cloudReady) await cloudReady;
    return caps[name] || null;
  } });
})();
