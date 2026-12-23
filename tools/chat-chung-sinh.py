# tools/chat-chung-goc.css -> src/css/99zb-chat-chung.css (thay T bằng .teamchat kèm id giả cho đủ độ ưu tiên)
import re, pathlib
R = pathlib.Path(__file__).resolve().parent
I = ":not(" + "".join("#" + c for c in "abcdefghijklmn") + ")"
P = ":is(.teamchat,.ph-chat)" + I  # .ph-chat: Trao đổi trong phiếu lô dùng chung kiểu bong bóng
s = (R / "chat-chung-goc.css").read_text(encoding="utf-8")
head, body = s.split("*/", 1)
body = re.sub(r"(?<![\w.#-])T(?=[\s{:])", P, body)
body = re.sub(r"(?<![\w.#-])B(?=[\s{:.])", "body.view-team" + I, body)
(R.parent / "src/css/99zb-chat-chung.css").write_text(head + "*/" + body, encoding="utf-8", newline="\n")
print("ok", body.count(P))
