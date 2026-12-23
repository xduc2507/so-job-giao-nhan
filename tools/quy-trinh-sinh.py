# tools/quy-trinh-goc.css -> src/css/99zc-quy-trinh.css (thay K, G, D, M bằng gốc trang kèm id giả cho đủ độ ưu tiên)
import re, pathlib
R = pathlib.Path(__file__).resolve().parent
N = ":not(" + "".join("#" + c for c in "abcdefghijklmn") + ")"
T = {"K": "html.sjg body" + N, "G": "html.sjg:not(.kinh-duc) body" + N, "D": "html.sjg.kinh-duc body" + N, "M": "html.sjg body.space-mine" + N}
head, body = (R / "quy-trinh-goc.css").read_text(encoding="utf-8").split("*/", 1)
body, n = re.subn(r"(?<![\w.#()-])([KGDM])(?=[ {.])(?=[^{}]*\{)", lambda m: T[m.group(1)], re.sub(r"/\*.*?\*/", "", body, flags=re.S))
(R.parent / "src/css/99zc-quy-trinh.css").write_text(head + "*/" + re.sub(r"\n\s*\n+", "\n", body), encoding="utf-8", newline="\n")
print("ok", n)
