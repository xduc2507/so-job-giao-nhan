"""Sinh src/css/96-v63-mau.css: giao diện Rượu vang (html.v63) đổi mọi màu xanh hệ thống (#007AFF…) ghi cứng
trong các file CSS khác sang đỏ rượu. Mỗi luật có màu xanh được chép lại, thêm lớp .v63 vào html (nặng hơn 1 bậc),
chỉ giữ các khai báo có màu xanh. build.py gọi file này trước khi ghép, nên sửa CSS cũ không cần nhớ sửa thêm ở đây."""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSS = os.path.join(ROOT, "src", "css")
OUT = os.path.join(CSS, "96-v63-mau.css")

MAP = [
    (re.compile(r"#007AFF\b|#0A84FF\b", re.I), "#8F1F3D"),
    (re.compile(r"#0066D6\b", re.I), "#7A1A34"),
    (re.compile(r"#2B8CFF\b|#409CFF\b|#64B5FF\b", re.I), "#A3284A"),
    (re.compile(r"rgba\(\s*0\s*,\s*122\s*,\s*255\s*,"), "rgba(143,31,61,"),
]
HAS = re.compile(r"#007AFF\b|#0A84FF\b|#0066D6\b|#2B8CFF\b|#409CFF\b|#64B5FF\b|rgba\(\s*0\s*,\s*122\s*,\s*255\s*,", re.I)


def strip_comments(s):
    return re.sub(r"/\*.*?\*/", "", s, flags=re.S)


def blocks(s):
    """Tách CSS thành (đầu, thân) ở cấp ngoài cùng."""
    out, i, n = [], 0, len(s)
    while i < n:
        j = s.find("{", i)
        if j < 0: break
        head = s[i:j].strip()
        d, k = 1, j + 1
        while k < n and d:
            if s[k] == "{": d += 1
            elif s[k] == "}": d -= 1
            k += 1
        out.append((head, s[j + 1:k - 1]))
        i = k
    return out


def prefix(sel):
    parts = []
    for p in sel.split(","):
        p = p.strip()
        if not p: continue
        if p.startswith("html"):
            p = "html.v63" + p[4:]
        elif p.startswith(":root"):
            p = "html.v63"
        else:
            p = "html.v63 " + p
        parts.append(p)
    return ",".join(parts)


def recolor(body):
    keep = []
    for decl in body.split(";"):
        if HAS.search(decl):
            for rx, to in MAP:
                decl = rx.sub(to, decl)
            keep.append(decl.strip())
    return ";".join(keep)


def walk(s):
    res = []
    for head, body in blocks(s):
        if head.startswith("@media") or head.startswith("@supports"):
            inner = walk(body)
            if inner: res.append(head + "{\n" + "\n".join(inner) + "\n}")
        elif head.startswith("@"):
            continue  # keyframes, font-face: bỏ qua
        elif HAS.search(body):
            res.append(prefix(head) + "{" + recolor(body) + "}")
    return res


def main():
    rules = []
    for f in sorted(os.listdir(CSS)):
        if not f.endswith(".css") or f.startswith("96-") or f.startswith("97-"): continue
        r = walk(strip_comments(open(os.path.join(CSS, f), encoding="utf-8").read()))
        if r: rules.append("/* từ " + f + " */\n" + "\n".join(r))
    text = "/* TỰ SINH bởi tools/v63_mau.py, đừng sửa tay. Giao diện Rượu vang: xanh hệ thống → đỏ rượu. */\n" + "\n".join(rules) + "\n"
    old = open(OUT, encoding="utf-8").read() if os.path.isfile(OUT) else ""
    if old != text:
        open(OUT, "w", encoding="utf-8", newline="\n").write(text)
    return text.count("{")


if __name__ == "__main__":
    print("96-v63-mau.css:", main(), "rules")
