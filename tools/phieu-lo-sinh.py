# tools/phieu-lo-goc.css -> src/css/99zd-phieu-lo.css (thay P, W, M, D bằng bộ chọn kèm id giả cho đủ độ ưu tiên)
import re, pathlib
R = pathlib.Path(__file__).resolve().parent
I = ":not(" + "".join("#" + c for c in "abcdefghijklmnop") + ")"
X = {"MW": "body.space-mine #detail" + I + ":has(>.ph)", "W": "#detail" + I + ":has(>.ph)", "P": ".ph" + I,
     "M": "body.space-mine .ph" + I, "D": "html.kinh-duc .ph" + I}
s = (R / "phieu-lo-goc.css").read_text(encoding="utf-8")
head, body = s.split("*/", 1)
ghi, tach = [], re.split(r"(/\*.*?\*/)", body, flags=re.S)
for p in tach:
    ghi.append(p if p.startswith("/*") else re.sub(r"(?<![\w.#:-])(MW|W|P|M|D)(?=[\s{:.>,])", lambda m: X[m[1]], p))
(R.parent / "src/css/99zd-phieu-lo.css").write_text(head + "*/" + "".join(ghi), encoding="utf-8", newline="\n")
print("ok")
