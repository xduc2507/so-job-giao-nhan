"""Một nguồn cho mọi icon trong app (23/12: chủ sổ bảo "trau chuốt lại icon"; trước đó có ba bộ, 17 kiểu cỡ/nét).
Sinh ra: src/js/24-icon.js (SVI), glass/src/app/icons.tsx (thanh kính), src/css/99ze-icon.css (mặt nạ fa-*).
Muốn sửa hay thêm icon thì sửa ở đây rồi chạy: python tools/icon-sinh.py
Luật vẽ: khung 24, hình nằm trong 2.5–21.5, nét 2 bo tròn hai đầu, góc bo lớn như iOS, tối đa 3–4 chi tiết để ở cỡ 14px vẫn rõ.
Tự vẽ; vài đường (link, phone) lấy từ Lucide (giấy phép ISC). Không chép SF Symbols: Apple không cho dùng trên web."""
import math, os, re
from urllib.parse import quote
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def P(*d): return "".join(f'<path d="{x}"/>' for x in d)
def R(x, y, w, h, r): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}"/>'
def C(x, y, r): return f'<circle cx="{x}" cy="{y}" r="{r}"/>'
def D(x, y, r=1.25): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="currentColor" stroke="none"/>'
def F(d): return f'<path d="{d}" fill="currentColor" stroke="none" fill-rule="evenodd"/>'
def cap(x1, y1, x2, y2, t=1.8):  # thanh bo tròn hai đầu để khoét lỗ trong icon đặc
    r = t / 2
    return (f"M{x1-r} {y1}V{y2}a{r} {r} 0 0 0 {t} 0V{y1}a{r} {r} 0 0 0-{t} 0z" if x1 == x2 else f"M{x1} {y1-r}H{x2}a{r} {r} 0 0 1 0 {t}H{x1}a{r} {r} 0 0 1 0-{t}z")

def gear(n=6, ro=9.6, ri=7.2, a=.27, b=.52):  # bánh răng: răng thấp, chân răng cong, đọc rõ ở 16px
    s, q = 2 * math.pi / n, lambda r, t: f"{12+r*math.sin(t):.2f} {12-r*math.cos(t):.2f}"
    d = ""
    for k in range(n):
        t = k * s
        d += ("M" if not k else f"A{ri} {ri} 0 0 1 ") + q(ri, t - s * b / 1.6) + "L" + q(ro, t - s * a / 1.6) + f"A{ro} {ro} 0 0 1 " + q(ro, t + s * a / 1.6) + "L" + q(ri, t + s * b / 1.6)
    return d + f"A{ri} {ri} 0 0 1 " + q(ri, -s * b / 1.6) + "z"

DOC = "M13.5 3H8a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8.5z"
FOLD = "M13.5 3v3.5a2 2 0 0 0 2 2H19"
BELL = "M12 3a6 6 0 0 0-6 6v3.1c0 .9-.3 1.8-.9 2.5l-.8 1a1.2 1.2 0 0 0 .9 1.9h13.6a1.2 1.2 0 0 0 .9-1.9l-.8-1a4 4 0 0 1-.9-2.5V9a6 6 0 0 0-6-6z"
PEN = "m4 20 1-4.1a2 2 0 0 1 .5-.9L16.3 4.2a2.5 2.5 0 0 1 3.5 3.5L9 18.5a2 2 0 0 1-.9.5z"
BUB = "M12 4c5 0 9 3.3 9 7.5S17 19 12 19c-.9 0-1.8-.1-2.6-.3l-4 1.9c-.6.3-1.2-.2-1.1-.8l.5-3A7 7 0 0 1 3 11.5C3 7.3 7 4 12 4z"
STICK = "M13.5 20.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5h10A3.5 3.5 0 0 1 20.5 7v6.5z"
TRI = "M10.3 4.2 2.9 17a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"
LEAF, PAW = P("M19.8 4.2C10.5 4 5 8 5 14c0 3.2 2.3 5.5 5.5 5.5 6 0 9.6-5.8 9.3-15.3z", "M4 20.5c2-4.5 5-7.7 9-9.5"), P("M12 12c2.7 0 5.2 2.9 5.2 5.4 0 1.7-1.2 2.8-2.8 2.8-.9 0-1.5-.4-2.4-.4s-1.5.4-2.4.4c-1.6 0-2.8-1.1-2.8-2.8C6.8 14.9 9.3 12 12 12z") + D(4.6, 11.2, 1.8) + D(9, 6.4, 1.9) + D(15, 6.4, 1.9) + D(19.4, 11.2, 1.8)
FOOD = P("M7 21V3", "M3.8 3v4.3a3.2 3.2 0 0 0 6.4 0V3", "M18 21V3.2c-2 1.8-3.2 5.3-3.2 9.3A1.5 1.5 0 0 0 16.3 14H18")
FLASK = P("M9 3h6", "M10 3v5.7a3 3 0 0 1-.4 1.5l-5 8.3A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.4-2.5l-5-8.3a3 3 0 0 1-.4-1.5V3", "M7.5 15.5h9")
SCAN = P("M3.5 8V6.5a3 3 0 0 1 3-3H8", "M16 3.5h1.5a3 3 0 0 1 3 3V8", "M20.5 16v1.5a3 3 0 0 1-3 3H16", "M8 20.5H6.5a3 3 0 0 1-3-3V16", "m13.9 13.9 2.3 2.3") + C(11.5, 11.5, 3.4)
NOTE = P(STICK, "M20.5 13.5H16a2.5 2.5 0 0 0-2.5 2.5v4.5", "M8 8.5h8M8 12.5h3")
FILE = P(DOC, FOLD, "M9 13h6M9 16.8h3.5")
TICK = "m4.5 12.8 4.8 4.8L19.5 7"
DOTS = D(4.9, 12, 2) + D(12, 12, 2) + D(19.1, 12, 2)
CHEV_R, CHEV_L = P("m8.75 5.5 6.5 6.5-6.5 6.5"), P("m15.25 5.5-6.5 6.5 6.5 6.5")

I = {
 # chung
 "plus": P("M12 5v14M5 12h14"), "x": P("m6.5 6.5 11 11M17.5 6.5l-11 11"), "ok": P(TICK), "more": DOTS,
 "search": C(10.75, 10.75, 6.75) + P("m20.5 20.5-4.9-4.9"),
 "chev": CHEV_R, "rgt": CHEV_R, "left": CHEV_L,
 "right": P("M4.5 12h15", "m13 5.5 6.5 6.5-6.5 6.5"), "up": P("M12 19.5v-15", "m5.5 11 6.5-6.5 6.5 6.5"), "down": P("M12 4.5v15", "m5.5 13 6.5 6.5 6.5-6.5"),
 "back": P("M8.5 4.5 4 9l4.5 4.5", "M4.5 9h9.75a5.5 5.5 0 0 1 0 11H11"), "reply": P("M9 6.5 4 11.5l5 5", "M4.5 11.5H14a6 6 0 0 1 6 6v.5"),
 "imp": P("M12 3.5V16", "m6.5 10.5 5.5 5.5 5.5-5.5", "M5 20.5h14"), "exp": P("M12 16V3.5", "M6.5 9 12 3.5 17.5 9", "M5 20.5h14"),
 "refresh": P("M4 12a8 8 0 0 1 13.9-5.4L20 8.7", "M20 4.2v4.5h-4.5", "M20 12a8 8 0 0 1-13.9 5.4L4 15.3", "M4 19.8v-4.5h4.5"),
 "load": "".join(f'<path d="M12 3v3.6" transform="rotate({k*45} 12 12)" opacity="{o}"/>' for k, o in enumerate([1, .3, .36, .44, .54, .66, .78, .9])),
 "gear": f'<path d="{gear()}"/>' + C(12, 12, 2.9),
 # trạng thái
 "okc": C(12, 12, 9) + P("m8 12.3 2.7 2.7 5.3-5.6"), "xc": C(12, 12, 9) + P("m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6"),
 "warn": P(TRI, "M12 9.3v3.9") + D(12, 16.5), "sqchk": R(3.5, 3.5, 17, 17, 5) + P("m8.2 12.3 2.5 2.5 5-5.3"),
 "stop": P("M8.9 3h6.2a2 2 0 0 1 1.4.6l3.9 3.9a2 2 0 0 1 .6 1.4v6.2a2 2 0 0 1-.6 1.4l-3.9 3.9a2 2 0 0 1-1.4.6H8.9a2 2 0 0 1-1.4-.6l-3.9-3.9a2 2 0 0 1-.6-1.4V8.9a2 2 0 0 1 .6-1.4l3.9-3.9A2 2 0 0 1 8.9 3z", "M12 7.8v4.4") + D(12, 15.9),
 "vvtt": C(12, 12, 9) + P("M9.5 9.6a2.6 2.6 0 1 1 3.7 2.3c-.7.3-1.2.9-1.2 1.6") + D(12, 16.7),
 "zap": P("M13 2.9 4.9 13a.8.8 0 0 0 .6 1.3H11l-.9 6c-.1.8.9 1.2 1.4.6L19.4 11a.8.8 0 0 0-.6-1.3h-5.5l.9-6.2c.1-.8-.7-1.2-1.2-.6z"),
 "hour": P("M6 3h12M6 21h12", "M7.5 3v3.2c0 1 .4 2 1.2 2.7L12 12l3.3-3.1c.8-.7 1.2-1.7 1.2-2.7V3", "M7.5 21v-3.2c0-1 .4-2 1.2-2.7L12 12l3.3 3.1c.8.7 1.2 1.7 1.2 2.7V21"),
 "alarm": C(12, 13, 7.5) + P("M12 9v4.2l2.6 1.6", "M5.8 3.3 2.8 6M18.2 3.3l3 2.7"),
 "bell": P(BELL, "M10 20.7a2.3 2.3 0 0 0 4 0"),
 "belloff": P("M8.2 4.3A6 6 0 0 1 18 9v3.1c0 .5.1 1 .3 1.4", "M6 9v3.1c0 .9-.3 1.8-.9 2.5l-.8 1a1.2 1.2 0 0 0 .9 1.9H15", "M10 20.7a2.3 2.3 0 0 0 4 0", "m3.5 3.5 17 17"),
 "sun": C(12, 12, 4) + P("M12 2.5v1.7M12 19.8v1.7M2.5 12h1.7M19.8 12h1.7M5.3 5.3l1.2 1.2M17.5 17.5l1.2 1.2M5.3 18.7l1.2-1.2M17.5 6.5l1.2-1.2"),
 "spark": P("M10.5 5c.6 4.7 2.3 6.4 7 7-4.7.6-6.4 2.3-7 7-.6-4.7-2.3-6.4-7-7 4.7-.6 6.4-2.3 7-7z", "M18.7 3v4M16.7 5h4") + D(18.7, 18.5, 1.3),
 "party": P("M8.3 8.7 3.7 19.2a.9.9 0 0 0 1.1 1.1l10.5-4.6z", "M12.5 7.8c1.9-.7 2.6-2.3 2.1-4.3M16.2 11.5c1.3-1.2 2.9-1.5 4.6-.9") + D(19.3, 5) + D(8.6, 4.4) + D(19.6, 15.6),
 "flag": P("M5.5 21V4.3", "M5.5 4.8c4.3-2 7.2 2 13 .1v8.8c-5.8 1.9-8.7-2.1-13-.1"),
 "pin": P("M8.5 3.5h7", "M9.5 3.5v5.3c0 .6-.3 1.2-.8 1.5l-1.5 1.1A3 3 0 0 0 6 13.8a1.2 1.2 0 0 0 1.2 1.2h9.6a1.2 1.2 0 0 0 1.2-1.2 3 3 0 0 0-1.2-2.4l-1.5-1.1a1.9 1.9 0 0 1-.8-1.5V3.5", "M12 15v6"),
 "lock": R(4.5, 10.5, 15, 10.5, 3.5) + P("M8 10.5V7.3a4 4 0 0 1 8 0v3.2"),
 "shield": P("M12 3.2c2 1.5 4.3 2.4 6.7 2.6.7.1 1.3.7 1.3 1.4v4.9c0 4-2.8 7-7.4 8.8a1.6 1.6 0 0 1-1.2 0C6.8 19.1 4 16.1 4 12.1V7.2c0-.7.6-1.3 1.3-1.4C7.7 5.6 10 4.7 12 3.2z", "m8.5 12.1 2.5 2.5 4.6-4.9"),
 # trao đổi, người
 "chat": P(BUB), "mail": R(3, 5, 18, 14, 3.5) + P("m3.8 7.5 6.5 4.9a2.8 2.8 0 0 0 3.4 0l6.5-4.9"),
 "mailp": P("M21 11.5v-3A3.5 3.5 0 0 0 17.5 5h-11A3.5 3.5 0 0 0 3 8.5v7A3.5 3.5 0 0 0 6.5 19h6", "m3.8 7.5 6.5 4.9a2.8 2.8 0 0 0 3.4 0l6.5-4.9", "M18.5 15.5v6M15.5 18.5h6"),
 "send": P("M20.7 3.3 3.9 9.2a.9.9 0 0 0-.1 1.7l6.5 2.8 2.8 6.5a.9.9 0 0 0 1.7-.1z", "M10.3 13.7 20.7 3.3"),
 "like": P("M7.5 10.5 11 4a1.4 1.4 0 0 1 1.2-.7c1.5 0 2.6 1.4 2.3 2.9l-.7 3.3h4.4a2.5 2.5 0 0 1 2.4 3.1l-1.4 5.6a3 3 0 0 1-2.9 2.3H7.5z", "M7.5 10.5H5A1.5 1.5 0 0 0 3.5 12v7A1.5 1.5 0 0 0 5 20.5h2.5"),
 "phone": P("M21 16.6v2.6a1.9 1.9 0 0 1-2.1 1.9 18.6 18.6 0 0 1-8.1-2.9 18.3 18.3 0 0 1-5.6-5.6A18.6 18.6 0 0 1 2.9 4.4 1.9 1.9 0 0 1 4.8 2.5h2.6a1.9 1.9 0 0 1 1.9 1.6c.1.9.3 1.8.6 2.6a1.9 1.9 0 0 1-.4 2L8.4 9.8a15 15 0 0 0 5.6 5.6l1.1-1.1a1.9 1.9 0 0 1 2-.4c.8.3 1.7.5 2.6.6A1.9 1.9 0 0 1 21 16.6z"),
 "user": C(12, 8, 4) + P("M4.5 20.5c.6-3.7 3.7-6 7.5-6s6.9 2.3 7.5 6"),
 "users": C(9, 8, 3.7) + P("M2.5 20c.5-3.4 3.2-5.5 6.5-5.5s6 2.1 6.5 5.5", "M16 4.5a3.7 3.7 0 0 1 0 7M18.3 15c1.7.8 2.9 2.6 3.2 5"),
 "bot": R(4, 8, 16, 12, 4) + P("M12 8V5.5") + D(12, 3.9, 1.6) + D(9, 14, 1.35) + D(15, 14, 1.35),
 # giấy tờ
 "file": FILE, "co": FILE, "xls": P(DOC, FOLD, "M9 13h1.2M13.8 13H15M9 16.8h1.2M13.8 16.8H15"), "vvct": P(DOC, FOLD, "m9 14.3 2.1 2.1 3.9-4.1"),
 "tk": R(5, 3, 14, 18, 3.5) + P("M9 8.2h6M9 12h6M9 15.8h3"), "note": NOTE, "vv": NOTE,
 "rcpt": P("M5 20.5V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v14.5l-2.3-1.5-2.4 1.5L12 19l-2.3 1.5L7.3 19z", "M9 8.3h6M9 12.5h4"),
 "wallet": R(3, 6.5, 18, 13.5, 3.5) + P("M3 10V6.9a3 3 0 0 1 2.4-2.9l9.5-1.7A1.8 1.8 0 0 1 17 4.1v2.4") + D(16.7, 13.25, 1.4),
 "paste": R(8.5, 2.800, 7, 4.4, 1.7) + P("M8.5 5H7.5a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3h-1", "M9 12h6M9 16h3.5"),
 "copy": R(8.5, 8.5, 12, 12, 3.5) + P("M5.5 15.4a2.5 2.5 0 0 1-2-2.4V6.5a3 3 0 0 1 3-3H13a2.5 2.5 0 0 1 2.4 2"),
 "folder": P("M3 7.5a3 3 0 0 1 3-3h3a3 3 0 0 1 2.2 1l.7.8a2 2 0 0 0 1.5.7H18a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"),
 "arch": R(3, 4, 18, 5, 1.8) + P("M4.5 9v8a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3V9", "M10 13h4"), "vvgt": R(3, 4, 18, 5, 1.8) + P("M4.5 9v8a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3V9", "M10 13h4"),
 "inbox": P("M3 13.5h4.2a1.5 1.5 0 0 1 1.3.8l.4.8a1.5 1.5 0 0 0 1.3.8h3.6a1.5 1.5 0 0 0 1.3-.8l.4-.8a1.5 1.5 0 0 1 1.3-.8H21", "M3 13.5l2.6-7a3 3 0 0 1 2.8-2h7.2a3 3 0 0 1 2.8 2l2.6 7v3a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"),
 "clip": P("m20 11.5-8.2 8.2a5.3 5.3 0 0 1-7.5-7.5l8.4-8.4a3.54 3.54 0 0 1 5 5l-8.4 8.4a1.78 1.78 0 0 1-2.5-2.5l7.7-7.7"),
 "link": P("M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"),
 "pen": P(PEN, "m14 6.5 3.5 3.5"), "vvtk": P(PEN, "m14 6.5 3.5 3.5"), "penl": P(PEN, "M13.5 20.3H20"),
 "trash": P("M4 6.5h16", "M9 6.5V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5", "m18 6.5-.7 11.2a3 3 0 0 1-3 2.8H9.7a3 3 0 0 1-3-2.8L6 6.5", "M10 11v5M14 11v5"),
 "print": P("M7 8.5v-3a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3", "M7 17H5.5A2.5 2.5 0 0 1 3 14.5V11a2.5 2.5 0 0 1 2.5-2.5h13A2.5 2.5 0 0 1 21 11v3.5a2.5 2.5 0 0 1-2.5 2.5H17") + R(7, 13.5, 10, 7, 1.8),
 "cam": P("M3 9.5a3 3 0 0 1 3-3h1.1a1.5 1.5 0 0 0 1.3-.8l.5-.9A1.5 1.5 0 0 1 10.2 4h3.6a1.5 1.5 0 0 1 1.3.8l.5.9a1.5 1.5 0 0 0 1.3.8H18a3 3 0 0 1 3 3V17a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z") + C(12, 13, 3.4),
 "barcode": P("M4 6v12M8 6v8.5M12 6v12M16 6v8.5M20 6v12"),
 # nghề
 "hq": P("M12 3.2 3.9 7.4a.8.8 0 0 0 .4 1.5h15.4a.8.8 0 0 0 .4-1.5z", "M6.5 12.5v4M12 12.5v4M17.5 12.5v4", "M4 20.5h16"),
 "vc": P("M5 17.5H4a2 2 0 0 1-2-2v-8A2.5 2.5 0 0 1 4.5 5h7A2.5 2.5 0 0 1 14 7.5v10", "M9 17.5h6", "M14 8.5h3.2a2 2 0 0 1 1.6.8l2.8 3.6a2 2 0 0 1 .4 1.2v1.9a1.5 1.5 0 0 1-1.5 1.5H19") + C(7, 17.5, 2) + C(17, 17.5, 2),
 "pkg": P("m12 3-7.5 3.9a1.8 1.8 0 0 0-1 1.6v7a1.8 1.8 0 0 0 1 1.6L12 21l7.5-3.9a1.8 1.8 0 0 0 1-1.6v-7a1.8 1.8 0 0 0-1-1.6z", "M4 7.7 12 12l8-4.3M12 12v9"),
 "fac": P("M3.5 17.5V5.8a1.3 1.3 0 0 1 1.3-1.3h1.9A1.3 1.3 0 0 1 8 5.8V11l5-3.2V11l6.1-3.6a.9.9 0 0 1 1.4.8v9.3a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z", "M8.5 16h1M14.5 16h1"),
 "cal": R(3.5, 5, 17, 15.5, 4) + P("M3.5 10.3h17", "M8 2.8v4M16 2.8v4"),
 "scan": SCAN, "kh": SCAN, "leaf": LEAF, "tv": LEAF, "paw": PAW, "dv": PAW, "food": FOOD, "attp": FOOD, "flask": FLASK, "cl": FLASK, "vvkh": DOTS, "vvok": P(TICK),
 # thanh kính và menu
 "team": P("M5.5 21V6a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v15M3 21h18", "M10.2 21v-2.7a1.8 1.8 0 0 1 3.6 0V21") + D(9.7, 7.9) + D(14.3, 7.9) + D(9.7, 12.2) + D(14.3, 12.2),
 "board": R(3.5, 3.5, 17, 17, 5) + P("M8.2 8v8M12 8v4.5M15.8 8v6.2"),
 "list": P("M9 6.5h11.5M9 12h11.5M9 17.5h11.5") + D(4.3, 6.5, 1.4) + D(4.3, 12, 1.4) + D(4.3, 17.5, 1.4),
 "chart": P("M5.5 20v-5M12 20V4M18.5 20V9.5"), "table": R(3.5, 3.5, 17, 17, 4.5) + P("M3.5 9.2h17M3.5 14.8h17M10 9.2v11"),
 "filter": P("M4 7h16M7 12h10M10 17h4"), "cloud": P("M7.2 18.8a4.6 4.6 0 0 1-.8-9.1 6 6 0 0 1 11.5 1.2 4 4 0 0 1-.4 7.9z"),
}
# bản đặc cho tab đang chọn trên điện thoại (như thanh tab của iPhone)
FILL = {
 "chat": F(BUB) + P(BUB),
 "board": F("M8.5 2.5h7a6 6 0 0 1 6 6v7a6 6 0 0 1-6 6h-7a6 6 0 0 1-6-6v-7a6 6 0 0 1 6-6z" + cap(8.2, 8, 8.2, 16) + cap(12, 8, 12, 12.5) + cap(15.8, 8, 15.8, 14.2)),
 "note": F("M12.7 21.5H7A4.5 4.5 0 0 1 2.5 17V7A4.5 4.5 0 0 1 7 2.5h10A4.5 4.5 0 0 1 21.5 7v5.7H16a3.3 3.3 0 0 0-3.3 3.3z" + cap(8, 8.3, 16, 8.3) + cap(8, 12.3, 10.6, 12.3)) + F("M14.5 21.2V16a1.5 1.5 0 0 1 1.5-1.5h5.2a2 2 0 0 1-.4.6l-5.7 5.7a2 2 0 0 1-.6.4z"),
 "mail": F("M2.6 6.9A4.5 4.5 0 0 1 6.5 4h11a4.5 4.5 0 0 1 3.9 2.9l-7.9 5.3a2.7 2.7 0 0 1-3 0z") + F("M2 8.9V15.5A4.5 4.5 0 0 0 6.5 20h11a4.5 4.5 0 0 0 4.5-4.5V8.9l-7.5 5a4.5 4.5 0 0 1-5 0z"),
}

FA = {"archive": "arch", "arrow-right": "right", "ban": "stop", "bar-chart": "chart", "barcode": "barcode", "bell": "bell", "bell-slash": "belloff", "building": "team", "calendar": "cal", "note": "note", "check": "ok", "columns": "board",
      "comments": "chat", "copy": "copy", "download": "down", "ellipsis-h": "more", "envelope": "mail", "file-excel-o": "xls", "file-text-o": "file", "filter": "filter", "folder-open": "folder", "inbox": "inbox", "list": "list", "table": "table",
      "cog": "gear", "lock": "lock", "paper-plane-o": "send", "paperclip": "clip", "plus": "plus", "print": "print", "refresh": "refresh", "remove": "x", "search": "search", "send": "send", "sun-o": "sun", "times": "x", "trash-o": "trash", "upload": "up", "cloud": "cloud"}
GLASS = ["search", "bell", "gear", "plus", "team", "lock", "chat", "board", "note", "mail", "chart", "table", "list", "sun", "filter", "user", "alarm", "send", "zap", "cloud"]
W = 2  # độ dày nét chung
G = "html body .svi.gl:not(#" + "#".join(f"g{i}" for i in range(18)) + ")"  # icon thay dấu chữ: thắng mọi luật .svi cũ
GL = f"""/* icon thay dấu chữ trong nút: gl("x"), gl("chev"), gl("more")… */
{G}{{display:inline-block;width:1.2em!important;height:1.2em!important;margin:0!important;flex:none;vertical-align:-.26em!important;color:inherit!important;stroke-width:2.2;pointer-events:none}}
{G}.si-x{{width:1.3em!important;height:1.3em!important}}
{G}.si-chev{{width:1.05em!important;height:1.05em!important;vertical-align:-.17em!important;stroke-width:2.4}}
{G}.si-more{{width:20px!important;height:20px!important}}
{G.replace("html body ","html body :is(.ib-p,.ib-x2,[data-lb='-1'],[data-lb='1']) ")}{{width:24px!important;height:24px!important;margin:auto!important}} /* mũi tên hai bên khi xem ảnh */
{G.replace("html body ","html body .kb .kc .mn:hover ")}{{color:#33433C!important}} /* nút … trên thẻ đỏ: nền sáng trắng khi bấm nên chấm phải đậm */
{G}.gl-d{{transform:rotate(90deg)}}{G}.gl-u{{transform:rotate(-90deg)}}
"""

def ghi(rel, s):
    p = os.path.join(ROOT, rel); cu = open(p, encoding="utf-8", newline="").read() if os.path.exists(p) else ""
    if "\r\n" in cu: s = s.replace("\n", "\r\n")
    if s != cu: open(p, "w", encoding="utf-8", newline="").write(s)

if __name__ == "__main__":
    ghi("src/js/24-icon.js", "/* TỆP SINH TỰ ĐỘNG từ tools/icon-sinh.py, đừng sửa tay. Mọi icon trong app: gọi svi(\"tên\"). */\nconst SVI={\n" + ",\n".join(f"  {k}:`{v}`" for k, v in I.items()) + "};\n"
        + f"const svi=(n,c)=>SVI[n]?`<svg class=\"svi si-${{n}}${{c?\" \"+c:\"\"}}\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"{W}\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">${{SVI[n]}}</svg>`:\"\";\n"
        + "/* icon thay cho dấu chữ (x, mũi tên, ba chấm) trong nút: to theo cỡ chữ; h = d (chĩa xuống) hoặc u (chĩa lên) */\nconst gl=(n,h)=>svi(n,\"gl\"+(h?\" gl-\"+h:\"\"));\n")
    P_ = {**{k: I[k] for k in GLASS}, **{k + "Fill": v for k, v in FILL.items()}}
    ghi("glass/src/app/icons.tsx", "// TỆP SINH TỰ ĐỘNG từ tools/icon-sinh.py, đừng sửa tay. Cùng bộ hình với svi() của app; cỡ do linh kiện kính đặt. Tên có đuôi Fill là bản đặc cho tab đang chọn.\nconst P: Record<string, string> = {\n"
        + "".join(f"  {k}: `{v}`,\n" for k, v in P_.items()) + "}\nexport function Icon({ name }: { name: string }) {\n  return (\n    <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" strokeWidth={" + str(W) + "} strokeLinecap=\"round\" strokeLinejoin=\"round\" aria-hidden=\"true\" dangerouslySetInnerHTML={{ __html: P[name] ?? '' }} />\n  )\n}\n")
    u = lambda n: 'url("data:image/svg+xml,' + quote(f"<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='{W}' stroke-linecap='round' stroke-linejoin='round'>" + I[n].replace('"', "'") + "</svg>", safe=" ='/:.,-()") + '")'
    ghi("src/css/99ze-icon.css", "/* TỆP SINH TỰ ĐỘNG từ tools/icon-sinh.py, đừng sửa tay. Mặt nạ cho lớp fa-* cũ, cùng hình với svi(). */\n" + "".join(f".fa-{k}{{--ic:{u(n)}}}\n" for k, n in FA.items()) + GL)
    print(len(I), "icon")
