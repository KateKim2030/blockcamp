# 앱 아이콘: 베이지 바탕에 남색 밤하늘 판, 블록 몇 개가 쌓여 텐트 모양을 이룸 + 노란 별.
import sys
from PIL import Image, ImageDraw
C = {"I": "#6FB7E8", "O": "#F3C766", "T": "#B994D6", "S": "#8CC58A", "Z": "#EF8A62", "J": "#5B7BD5", "L": "#F1E4D1"}
def icon(size):
    S = 4 * size; u = S / 100
    im = Image.new("RGB", (S, S), "#F1E4D1"); d = ImageDraw.Draw(im)
    d.rounded_rectangle([14 * u, 12 * u, 86 * u, 88 * u], radius=10 * u, fill="#162660")
    def blk(cx, cy, col):  # 한 칸 = 12
        x, y = 20 + cx * 12, 22 + cy * 12
        d.rounded_rectangle([(x + .8) * u, (y + .8) * u, (x + 11.2) * u, (y + 11.2) * u], radius=2.4 * u, fill=col)
        d.rounded_rectangle([(x + 3) * u, (y + 2.4) * u, (x + 6.5) * u, (y + 3.8) * u], radius=.7 * u, fill="#ffffff80")
    for cx, cy, t in [(2, 2, "T"), (1, 3, "T"), (2, 3, "T"), (3, 3, "T"),
                      (0, 4, "S"), (1, 4, "S"), (2, 4, "Z"), (3, 4, "Z"), (4, 4, "I")]:
        blk(cx, cy, C[t])
    d.ellipse([70 * u, 20 * u, 77 * u, 27 * u], fill="#F3C766")
    for x, y in [(24, 22), (58, 30)]:
        d.ellipse([(x - 1) * u, (y - 1) * u, (x + 1) * u, (y + 1) * u], fill="#D0E6FD")
    return im.resize((size, size), Image.LANCZOS)
out = sys.argv[1] if len(sys.argv) > 1 else "."
for name, s in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
    icon(s).save(f"{out}/{name}")
