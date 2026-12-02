# 앱 아이콘(도트): 별 뜬 남보라 바탕, 핑크 틀의 작은 화면 속에 블록 몇 개, 노란 별.
# 32×32 칸에 직접 찍은 뒤 계단 그대로(NEAREST) 키움.
import sys
from PIL import Image, ImageDraw
BG, OUT, FRAME, SCR = "#1b1738", "#0c0a1e", "#ff6fae", "#0c0a1e"
C = {"I": "#5ef2e0", "O": "#ffd84d", "T": "#b48cff", "S": "#8ef06a", "Z": "#ff6fae", "J": "#5b8cff", "L": "#ff9a4d"}
def shade(h, f):
    r, g, b = int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)
    m = (lambda v: round(v + (255 - v) * f)) if f > 0 else (lambda v: round(v * (1 + f)))
    return (m(r), m(g), m(b))
def base():
    im = Image.new("RGB", (32, 32), BG); d = ImageDraw.Draw(im)
    for x, y, c in [(3, 3, "#ffffff"), (28, 5, "#cfc8ff"), (2, 27, "#5ef2e0"), (29, 28, "#ffffff")]:
        d.point((x, y), fill=c)
    d.rectangle([4, 6, 27, 29], fill=OUT)          # 바깥 외곽선
    d.rectangle([5, 7, 26, 28], fill=FRAME)        # 핑크 틀
    d.rectangle([7, 9, 24, 26], fill=OUT)
    d.rectangle([8, 10, 23, 25], fill=SCR)         # 화면
    def blk(cx, cy, t):                            # 한 칸 = 4×4 도트
        x, y = 8 + cx * 4, 10 + cy * 4; col = C[t]
        d.rectangle([x, y, x + 3, y + 3], fill=col)
        d.line([x, y, x + 3, y], fill=shade(col, .5)); d.line([x, y, x, y + 3], fill=shade(col, .5))
        d.line([x, y + 3, x + 3, y + 3], fill=shade(col, -.35)); d.line([x + 3, y, x + 3, y + 3], fill=shade(col, -.35))
        d.point((x + 1, y + 1), fill="#ffffff")
    for cx, cy, t in [(1, 0, "T"), (0, 1, "T"), (1, 1, "T"), (2, 1, "T"),
                      (0, 3, "I"), (1, 3, "I"), (2, 3, "I"), (3, 3, "I"),
                      (0, 2, "Z"), (3, 1, "O"), (3, 2, "O"), (2, 2, "S")]:
        blk(cx, cy, t)
    # 노란 별(오른쪽 위)
    for x, y in [(26, 2), (25, 3), (26, 3), (27, 3), (26, 4), (24, 3), (28, 3), (26, 1), (26, 5)]:
        d.point((x, y), fill="#ffd84d")
    return im
out = sys.argv[1] if len(sys.argv) > 1 else "."
im = base()
for name, s in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
    im.resize((s, s), Image.NEAREST).save(f"{out}/{name}")
