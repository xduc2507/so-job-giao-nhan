#!/usr/bin/env python3
"""Dựng Sổ Job.

  python tools/build.py          ghép src/ -> so-job.html, dựng docs/index.html (đã thu nhỏ)
  python tools/build.py --full   như trên nhưng docs/index.html KHÔNG thu nhỏ (dò lỗi)
  python tools/build.py --split  (một lần) tách so-job.html hiện có thành các file trong src/
  python tools/build.py --no-test  dựng nhưng không chạy test logic

Mỗi lần dựng (nếu đã cài Node và chạy  cd tools && npm install  một lần):
  - JS được thu nhỏ bằng terser (chưa cài thì dùng bộ thu nhỏ đơn giản trong file này)
  - tests/logic.html tự chạy trên bản vừa dựng bằng Edge chạy ẩn; hỏng thì dừng, đừng đẩy lên
  - tools/kiem-tra-man.mjs mở app với dữ liệu mẫu (tests/mau-lo.js) ở cỡ máy tính và iPhone (Edge + Safari WebKit),
    bấm qua mọi tab, mở phiếu lô; lỗi JS, tab trống hay hiện khung lỗi thì dừng
  - firestore.rules đổi thì tự chép một bản có ngày giờ vào docs-research/rules-history/

Mã nguồn nằm trong src/:
  src/so-job.html   khung trang; các dòng  /*@include css/xx.css*/  và  //@include js/xx.js  được thay bằng nội dung file
  src/css/*.css     CSS theo từng lớp giao diện
  src/js/*.js       JavaScript theo từng phần
so-job.html (gốc) là file ghép lại — index.php (bản PHP) và build-pages.php vẫn đọc nó như cũ, đừng sửa tay.
Bản không thu nhỏ để so sánh: build/index.full.html (không đưa lên git).
"""
import hashlib, os, re, shutil, subprocess, sys, time, unicodedata

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
INC = re.compile(r"^[ \t]*(?:/\*@include ([\w./-]+)\*/|//@include ([\w./-]+))[ \t]*\n", re.M)
GEN = "<!-- Tự sinh từ src/ bằng python tools/build.py — sửa trong src/, không sửa file này -->\n"


def rd(p):  # đọc mọi kiểu xuống dòng thành 

    with open(p, encoding="utf-8") as f:
        return f.read()


def wr(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="") as f:
        f.write(s)


# ---------------------------------------------------------------- ghép nguồn
def assemble():
    shell = rd(os.path.join(SRC, "so-job.html"))

    def rep(m):
        rel = m.group(1) or m.group(2)
        return rd(os.path.join(SRC, rel))

    return GEN + INC.sub(rep, shell)


# ---------------------------------------------------------------- thu nhỏ CSS
def min_css(css):
    out = []; i = 0; n = len(css)
    while i < n:
        c = css[i]
        if css.startswith("/*", i):
            i = css.index("*/", i) + 2; continue
        if c in "\"'":
            j = i + 1
            while j < n and css[j] != c:
                j += 2 if css[j] == "\\" else 1
            out.append(css[i:j + 1]); i = j + 1; continue
        if c.isspace():
            j = i
            while j < n and css[j].isspace(): j += 1
            prev = out[-1][-1:] if out else ""
            nxt = css[j:j + 1]
            if prev and prev not in "{};,>" and nxt and nxt not in "{};,>)" and not css.startswith("/*", j):
                out.append(" ")
            i = j; continue
        if c == "}" and out and out[-1] == ";": out.pop()
        out.append(c); i += 1
    return "".join(out)


# ---------------------------------------------------------------- thu nhỏ JS (an toàn: chỉ bỏ chú thích + thụt lề + dòng trống, giữ nguyên chuỗi / template / regex)
RX_PREV = set("(,=:[!&|?{};+-*%<>~^")
RX_KW = {"return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "instanceof", "yield", "await"}


def min_js(js):
    out = []; i = 0; n = len(js)
    stack = []          # đang ở trong ${ } của template: lưu độ sâu ngoặc
    depth = 0
    last = ""           # ký tự có nghĩa cuối cùng (để đoán regex)
    lastword = ""
    bol = True          # đầu dòng (bỏ thụt lề)

    def emit(t):
        nonlocal last, lastword, bol
        joined = bool(out) and out[-1] == last and len(t) == 1  # chữ cái nối liền chữ trước (cùng một từ)
        out.append(t)
        st = t.rstrip()
        if st:
            if len(t) == 1 and (t.isalnum() or t in "_$"):
                lastword = (lastword + t) if (joined and (last.isalnum() or last in "_$")) else t
            else:
                m = re.search(r"[A-Za-z_$][\w$]*$", st)
                lastword = m.group(0) if m else ""
            last = st[-1]
        bol = False

    while i < n:
        c = js[i]
        if c == "\n":
            # bỏ khoảng trắng cuối dòng, gộp dòng trống
            while out and out[-1] in (" ", "\t"): out.pop()
            if out and out[-1] != "\n": out.append("\n")
            bol = True; i += 1; continue
        if c in " \t\r":
            if bol: i += 1; continue
            if out and out[-1] not in (" ", "\n"): out.append(" ")
            i += 1; continue
        if js.startswith("//", i):
            j = js.find("\n", i); i = n if j < 0 else j; continue
        if js.startswith("/*", i):
            j = js.index("*/", i) + 2
            if "\n" in js[i:j] and out and out[-1] != "\n": out.append("\n")
            i = j; continue
        if c in "\"'":
            j = i + 1
            while js[j] != c:
                j += 2 if js[j] == "\\" else 1
            emit(js[i:j + 1]); i = j + 1; continue
        if c == "`" or (c == "}" and stack and stack[-1] == depth):
            if c == "}": stack.pop()
            j = i + 1
            while True:
                ch = js[j]
                if ch == "\\": j += 2; continue
                if ch == "`": j += 1; break
                if ch == "$" and js[j + 1] == "{":
                    j += 2; stack.append(depth); break
                j += 1
            emit(js[i:j]); i = j
            if js[j - 1] == "{" and js[j - 2] == "$": last = "{"
            continue
        if c == "/":
            prev_is_value = last and (last.isalnum() or last in "_$)]}") and lastword not in RX_KW
            if not prev_is_value or last in RX_PREV or lastword in RX_KW:
                # regex literal
                j = i + 1; cls = False
                while True:
                    ch = js[j]
                    if ch == "\\": j += 2; continue
                    if ch == "[": cls = True
                    elif ch == "]": cls = False
                    elif ch == "/" and not cls: break
                    elif ch == "\n": raise ValueError("regex chưa đóng ở vị trí %d: %r" % (i, js[i:i + 60]))
                    j += 1
                j += 1
                while j < n and (js[j].isalpha()): j += 1
                emit(js[i:j]); i = j; continue
        if c == "{": depth += 1
        elif c == "}": depth -= 1
        emit(c); i += 1
    return "".join(out).strip("\n") + "\n"


def minify_page(html):
    def css_block(m):
        return m.group(1) + min_css(m.group(2)) + m.group(3)
    html = re.sub(r"(<style>)(.*?)(</style>)", css_block, html, flags=re.S)
    # khối <script> chính của app (khối cuối trang); các khối nhỏ trong <head> giữ nguyên
    mark = "\n<script>\n"
    a = html.rindex(mark) + len(mark)
    b = html.rindex("</script>")
    js = terser(html[a:b])
    if js is None:
        js = min_js(html[a:b])
    html = html[:a] + js + html[b:]
    return html


# ---------------------------------------------------------------- công cụ Node (tuỳ chọn: cd tools && npm install)
def node():
    n = shutil.which("node")
    if not n and os.path.isfile(r"C:\Program Files\nodejs\node.exe"):
        n = r"C:\Program Files\nodejs\node.exe"
    return n


def terser(js):
    """Thu nhỏ bằng terser (rút gọn tên biến cục bộ). Trả None nếu chưa cài thì dùng min_js."""
    n = node()
    if not n or not os.path.isdir(os.path.join(ROOT, "tools", "node_modules", "terser")):
        print("(chưa cài terser — dùng bộ thu nhỏ đơn giản; cài: cd tools && npm install)")
        return None
    r = subprocess.run([n, os.path.join(ROOT, "tools", "minjs.mjs")], input=js.encode("utf-8"), capture_output=True)
    if r.returncode != 0:
        sys.exit("terser lỗi:\n" + r.stderr.decode("utf-8", "replace")[:2000])
    out = r.stdout.decode("utf-8")
    # chữ có dấu bị cắt đôi thành ký tự vỡ (U+FFFD) là hỏng chữ trên màn hình: dừng, không ra trang hỏng
    if out.count("\ufffd") > js.count("\ufffd"):
        i = out.index("\ufffd")
        sys.exit("Thu nhỏ JS làm vỡ chữ có dấu gần: " + out[max(0, i - 60):i + 20])
    return out + "\n"


def run_tests():
    """Chạy tests/logic.html trên docs/index.html vừa dựng (Edge chạy ẩn). Hỏng thì dừng với mã 1."""
    n = node()
    if not n or not os.path.isdir(os.path.join(ROOT, "tools", "node_modules", "playwright-core")):
        print("(bỏ qua test logic: chưa cài — cd tools && npm install)")
        return
    r = subprocess.run([n, os.path.join(ROOT, "tools", "run-tests.mjs")])
    if r.returncode != 0:
        sys.exit("Dừng: test logic hỏng — đừng đẩy bản này lên.")
    # Kiểm tra màn hình: mở bản vừa dựng ở cỡ máy tính và iPhone (Edge + nhân Safari), bấm qua mọi tab, mở phiếu lô
    r = subprocess.run([n, os.path.join(ROOT, "tools", "kiem-tra-man.mjs")])
    if r.returncode != 0:
        sys.exit("Dừng: kiểm tra màn hình hỏng (tab lỗi / trống trên máy tính hoặc iPhone) — đừng đẩy bản này lên.")


# ---------------------------------------------------------------- lịch sử firestore.rules (file không đưa lên git)
def luu_luat():
    """Mỗi lần dựng: nếu firestore.rules khác bản lưu gần nhất thì chép một bản có ngày giờ
    vào docs-research/rules-history/ (thư mục riêng, không đưa lên git) để sửa nhầm còn lấy lại được."""
    f = os.path.join(ROOT, "firestore.rules")
    if not os.path.isfile(f):
        return
    d = os.path.join(ROOT, "docs-research", "rules-history")
    os.makedirs(d, exist_ok=True)
    cur = rd(f)
    old = sorted(x for x in os.listdir(d) if x.endswith(".rules") and "dang-chay" not in x)
    if old and rd(os.path.join(d, old[-1])) == cur:
        return
    name = time.strftime("%Y-%m-%d_%H%M", time.localtime(os.path.getmtime(f))) + ".rules"
    wr(os.path.join(d, name), cur)
    print("Đã lưu bản sao firestore.rules: docs-research/rules-history/" + name)


# ---------------------------------------------------------------- dựng docs/ (giống build-pages.php)
def sha10(p):
    with open(p, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:10]


def head_tags(html):
    """Tách các dòng chỉ gồm thẻ <title>, <meta>, <link> nằm trước <header class="top"> (ngoài khối <script>, <style>)
    để đặt vào <head>. Chrome / Edge chỉ đọc khai báo app (manifest), biểu tượng, màu thanh trên khi chúng nằm trong
    <head>; trước 18/12 chúng nằm ở thân trang nên trình duyệt không nhận ra trang là app cài được."""
    cut = html.find('<header class="top">')
    if cut <= 0:
        return html, []
    keep, tags, blk = [], [], None
    for ln in html[:cut].split("\n"):
        s = ln.strip()
        if blk:
            keep.append(ln)
            if "</" + blk + ">" in ln:
                blk = None
            continue
        m = re.match(r"<(script|style)\b", s)
        if m:
            keep.append(ln)
            if "</" + m.group(1) + ">" not in ln:
                blk = m.group(1)
            continue
        if s and re.fullmatch(r"(?:<(?:title>[^<]*</title|meta\b[^>]*|link\b[^>]*)>\s*)+", s):
            tags.append(s)
            continue
        keep.append(ln)
    return "\n".join(keep) + html[cut:], tags


def page(html):
    html, tags = head_tags(html)
    shim = '<script src="static-shim.js?v=' + sha10(os.path.join(ROOT, "static-shim.js")) + '"></script>\n'
    fc = os.path.join(ROOT, "firebase-config.js")
    if os.path.isfile(fc):
        shim = '<script src="firebase-config.js?v=' + sha10(fc) + '"></script>\n' + shim
    pos = html.index("<script>")
    html = html[:pos] + shim + html[pos:]
    return ('<!doctype html><html lang="vi"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<meta name="referrer" content="same-origin">'
            '<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
            'body{margin:0;font:14px system-ui,-apple-system,"Segoe UI",sans-serif}img{max-width:100%}[hidden]{display:none!important}</style>'
            + "".join(tags) +
            '</head><body>' + html + '</body></html>')


# ---------------------------------------------------------------- bộ kính Liquid Glass (React 19 + Tailwind v4, thư mục glass/)
def glass_build():
    """Dựng glass/dist/glass.js + glass.css bằng Vite (cần: cd glass && npm install một lần)."""
    g = os.path.join(ROOT, "glass")
    vite = os.path.join(g, "node_modules", "vite", "bin", "vite.js")
    n = node()
    if not n or not os.path.isfile(vite):
        sys.exit("Chưa cài bộ kính: cd glass && npm install")
    r = subprocess.run([n, vite, "build", "--logLevel", "error"], cwd=g, capture_output=True)
    if r.returncode != 0:
        sys.exit("Dựng bộ kính lỗi:\n" + (r.stdout + r.stderr).decode("utf-8", "replace")[-3000:])


def glass_inject(html):
    """Nhét bộ kính vào cuối trang (sau khối script chính của app, để app cũ dựng xong DOM trước)."""
    glass_build()
    d = os.path.join(ROOT, "glass", "dist")
    js = rd(os.path.join(d, "glass.js")).replace("</script", "<\\/script")
    css = rd(os.path.join(d, "glass.css")).replace("</style", "<\\/style")
    tag = '<style id="sj-glass-css">' + css + '</style>\n<script id="sj-glass">' + js + '</script>\n'
    i = html.rindex("</body>")
    return html[:i] + tag + html[i:]


# ---------------------------------------------------------------- CSS cũ không chạm vào linh kiện kính
SJG_NOT = ":not(.sjg-root *)"


def _scope_sel(sel):
    """Gắn :not(.sjg-root *) vào phần tử đích của từng selector (trước ::pseudo-element)."""
    out = []; depth = 0; cur = ""
    for ch in sel:
        if ch in "([": depth += 1
        elif ch in ")]": depth -= 1
        if ch == "," and depth == 0:
            out.append(cur); cur = ""
        else:
            cur += ch
    out.append(cur)
    res = []
    for one in out:
        t = one.strip()
        if not t or t in ("from", "to") or re.fullmatch(r"[\d.]+%", t) or re.search(r"\.fa(-[\w-]+)?\b", t):  # icon chữ (Font Awesome) dùng được cả trong nút kính
            res.append(one); continue
        m = re.search(r"::?(before|after|placeholder|selection|marker|backdrop|-webkit-[\w-]+|-moz-[\w-]+|first-line|first-letter|file-selector-button)(\([^)]*\))?\s*$", t)
        if m and (m.group(0).startswith("::") or m.group(1) in ("before", "after", "first-line", "first-letter")):
            res.append(t[:m.start()] + SJG_NOT + t[m.start():])
        else:
            res.append(t + SJG_NOT)
    return ",".join(res)


def scope_legacy(css):
    """css đã thu nhỏ (không chú thích). Đi từng khối; bỏ qua @font-face, @keyframes, @property, @page."""
    out = []; i = 0; n = len(css); stack = []
    while i < n:
        c = css[i]
        if c in "\"'":
            j = i + 1
            while j < n and css[j] != c:
                j += 2 if css[j] == "\\" else 1
            out.append(css[i:j + 1]); i = j + 1; continue
        if c == "}":
            if stack: stack.pop()
            out.append(c); i += 1; continue
        # đầu một khối: đọc tới { hoặc ; (ở cấp trên cùng / trong @media)
        if stack and stack[-1] == "decl":
            j = i
            while j < n and css[j] not in "}\"'": j += 1
            out.append(css[i:j]); i = j; continue
        j = i; depth = 0
        while j < n:
            ch = css[j]
            if ch in "\"'":
                k = j + 1
                while k < n and css[k] != ch: k += 2 if css[k] == "\\" else 1
                j = k + 1; continue
            if ch == "(": depth += 1
            elif ch == ")": depth -= 1
            elif depth == 0 and ch in "{;}": break
            j += 1
        pre = css[i:j]
        if j >= n or css[j] in ";}":
            out.append(pre); i = j
            if j < n and css[j] == ";": out.append(";"); i = j + 1
            continue
        head = pre.strip()
        if head.startswith("@"):
            kw = re.match(r"@([\w-]+)", head).group(1)
            stack.append("group" if kw in ("media", "supports", "layer", "container", "document") else "skip")
            if stack[-1] == "skip":  # chép nguyên cả khối
                k = j + 1; d = 1
                while k < n and d:
                    if css[k] == "{": d += 1
                    elif css[k] == "}": d -= 1
                    k += 1
                out.append(pre + css[j:k]); stack.pop(); i = k; continue
            out.append(pre + "{"); i = j + 1; continue
        if stack and stack[-1] == "skip":
            out.append(pre + "{"); stack.append("decl"); i = j + 1; continue
        out.append(_scope_sel(pre) + "{"); stack.append("decl"); i = j + 1
    return "".join(out)


def scope_page(html):
    return re.sub(r"(<style>)(.*?)(</style>)", lambda m: m.group(1) + scope_legacy(min_css(m.group(2))) + m.group(3), html, flags=re.S)


def build(full=False, test=True):
    src = assemble()
    wr(os.path.join(ROOT, "so-job.html"), src)
    out = os.path.join(ROOT, "docs")
    fc = os.path.join(ROOT, "firebase-config.js")
    if os.path.isfile(fc): shutil.copy(fc, os.path.join(out, "firebase-config.js"))
    p = page(src)
    wr(os.path.join(ROOT, "build", "index.full.html"), p)
    small = scope_page(p if full else minify_page(p))
    small = glass_inject(small)
    wr(os.path.join(out, "index.html"), small)
    shutil.copy(os.path.join(ROOT, "static-shim.js"), os.path.join(out, "static-shim.js"))
    wr(os.path.join(out, ".nojekyll"), "")
    ver = re.search(r'APP_VER="([^"]+)"', small)  # app hỏi file nhỏ này để biết có bản mới (checkUpdate)
    if not ver:
        sys.exit("Không thấy APP_VER trong bản vừa dựng")
    wr(os.path.join(out, "ban.json"), '{"v":"' + ver.group(1) + '"}\n')
    cn = os.path.join(out, "CNAME")  # không ghi lại nếu nội dung đã đúng (tránh git báo đổi kiểu xuống dòng)
    if not (os.path.isfile(cn) and rd(cn) == "opsdad.net\n"):
        wr(cn, "opsdad.net\n")
    kb = lambda s: "%d KB" % (len(s.encode("utf-8")) // 1024)
    print("Đã dựng docs/index.html: %s (bản đủ build/index.full.html: %s)" % (kb(small), kb(p)))
    luu_luat()
    if test:
        run_tests()


# ---------------------------------------------------------------- tách lần đầu
CSS_PARTS = [  # (tên file, dòng chú thích mở đầu phần đó)
    ("10-co-ban.css", None),
    ("20-eport.css", "/* ===== Phong cách kiểu ePort"),
    ("30-banner-iphone.css", "/* ===== Thông báo kiểu iPhone"),
    ("40-dien-thoai.css", "/* ===== Tối ưu cho iPhone / iPad"),
    ("50-gon-bong-bay.css", "/* ===== Giao diện gọn 2026-11-25h"),
    ("60-ios.css", "/* ===== Giao diện kiểu iOS (mặc định"),
    ("70-macos.css", "/* ===== Giao diện macOS (12/2026)"),
]


def split():
    s = rd(os.path.join(ROOT, "so-job.html"))
    if s.startswith(GEN): s = s[len(GEN):]
    a = s.index("\n<style>\n") + len("\n<style>\n")
    b = s.index("</style>", a)
    css = s[a:b]
    js_a = s.rindex("\n<script>\n") + len("\n<script>\n")
    js_b = s.rindex("</script>")
    js = s[js_a:js_b]
    shell = s[:a]
    # CSS
    marks = [0] + [css.index(m) for _, m in CSS_PARTS[1:]]
    assert marks == sorted(marks), "thứ tự phần CSS sai"
    marks.append(len(css))
    for k, (name, _) in enumerate(CSS_PARTS):
        wr(os.path.join(SRC, "css", name), css[marks[k]:marks[k + 1]])
        shell += "/*@include css/%s*/\n" % name
    shell += s[b:js_a]
    # JS: cắt ở các dòng tiêu đề "/* ---------- ... ---------- */" cấp ngoài cùng (ghép lại y nguyên)
    lines = js.splitlines(keepends=True)
    cuts = [0]
    for i, ln in enumerate(lines):
        if re.match(r"/\* -{5,} .* -{5,} \*/", ln) and i - cuts[-1] > 250:
            cuts.append(i)
    cuts.append(len(lines))
    for k in range(len(cuts) - 1):
        chunk = "".join(lines[cuts[k]:cuts[k + 1]])
        m = re.match(r"/\* -{5,} (.*?) -{5,} \*/", chunk)
        t = unicodedata.normalize("NFD", (m.group(1) if m else "khoi dong").lower().replace("đ", "d"))
        t = "".join(ch for ch in t if not unicodedata.combining(ch))
        slug = "-".join(re.sub(r"[^a-z0-9]+", " ", t).split()[:4]) or "phan"
        name = "%02d-%s.js" % ((k + 1) * 5, slug)
        wr(os.path.join(SRC, "js", name), chunk)
        shell += "//@include js/%s\n" % name
    shell += s[js_b:]
    wr(os.path.join(SRC, "so-job.html"), shell)
    again = assemble()
    assert again == GEN + s, "ghép lại không khớp từng byte"
    print("Đã tách: %d file CSS, %d file JS; ghép lại khớp từng byte." % (len(CSS_PARTS), len(cuts) - 1))


if __name__ == "__main__":
    if "--split" in sys.argv: split()
    else: build(full="--full" in sys.argv, test="--no-test" not in sys.argv)
