# tools/chat-chung-goc.css -> src/css/99zb-chat-chung.css (thay T bằng .teamchat kèm id giả cho đủ độ ưu tiên)
import re, pathlib
R = pathlib.Path(__file__).resolve().parent
P = ".teamchat:not(" + "".join("#" + c for c in "abcdefghijklmn") + ")"
s = (R / "chat-chung-goc.css").read_text(encoding="utf-8")
head, body = s.split("*/", 1)
body = re.sub(r"(?<![\w.#-])T(?=[\s{:])", P, body)
body = re.sub(r"(?<![\w.#-])B(?=[\s{:.])", P.replace(".teamchat", "body.view-team"), body)
(R.parent / "src/css/99zb-chat-chung.css").write_text(head + "*/" + body, encoding="utf-8", newline="\n")
print("đã sinh", body.count(P), "chỗ".encode("ascii", "ignore").decode())
