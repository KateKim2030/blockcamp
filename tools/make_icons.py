# 앱 아이콘 '밤하늘 텐트'(2026-12-08 시안 B): 32×32 도트로 그린 뒤 키움.
# 별 뜬 남보라 밤하늘 + 노란 초승달 + 7색 도트 블록 4·3·2·1로 쌓은 텐트 + 땅.
#  icon-192/512.png  = 둥근 모서리(투명 바깥)  — 일반용
#  icon-maskable-512.png, apple-touch-icon.png = 꽉 찬 네모 — 폰이 알아서 모양을 깎음
#  maskable은 하늘을 넓혀(40칸) 그림이 가운데 안전 영역 안에 들어오게 함
import sys
from PIL import Image, ImageDraw
H = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
CY, YE, GR, PK, OR, PU, INK, LINE = (H(c) for c in ("#5ef2e0", "#ffd84d", "#8ef06a", "#ff6fae", "#ff9a4d", "#b48cff", "#fff4e0", "#4a3f96"))
SKY1, SKY2, GROUND = H("#120f2e"), H("#3a2f86"), H("#2a2260")
def mix(c, t, k): return tuple(round(a + (b - a) * k) for a, b in zip(c, t))
def blk(d, x, y, c, s=4):
    d.rectangle([x, y, x + s - 1, y + s - 1], fill=c)
    lt, dk = mix(c, (255, 255, 255), .5), mix(c, (0, 0, 0), .35)
    d.line([x, y, x + s - 1, y], fill=lt); d.line([x, y, x, y + s - 1], fill=lt)
    d.line([x, y + s - 1, x + s - 1, y + s - 1], fill=dk); d.line([x + s - 1, y, x + s - 1, y + s - 1], fill=dk)
def scene(n=32):
    o = (n - 32) // 2  # 그림을 가운데로 옮기는 만큼
    im = Image.new("RGB", (n, n)); d = ImageDraw.Draw(im)
    for y in range(n): d.line([0, y, n - 1, y], fill=mix(SKY1, SKY2, y / (n - 1)))
    for x, y in [(4, 4), (9, 7), (15, 3), (6, 12), (27, 14), (20, 6), (3, 18)]: d.point((x + o, y + o), fill=INK)
    # 초승달: 큰 원에서 작은 원을 뺀 부분만 노랑(하늘색이 그대로 비치게)
    m = Image.new("L", (n, n), 0); md = ImageDraw.Draw(m)
    md.ellipse([21 + o, 3 + o, 28 + o, 10 + o], fill=255); md.ellipse([19 + o, 2 + o, 25 + o, 8 + o], fill=0)
    im.paste(YE, (0, 0, n, n), m)
    cols = [PK, OR, YE, GR, CY, PU, PK, YE, CY, GR]; k = 0
    for r, cnt in enumerate([4, 3, 2, 1]):
        y = 25 - r * 4 + o; x0 = 16 - cnt * 2 + o
        for i in range(cnt): blk(d, x0 + i * 4, y, cols[k % len(cols)]); k += 1
    d.rectangle([0, 29 + o, n - 1, n - 1], fill=GROUND); d.line([0, 29 + o, n - 1, 29 + o], fill=LINE)
    return im
def art(size, rounded, n=32):
    big = scene(n).resize((n * 16, n * 16), Image.NEAREST).convert("RGBA")
    S = big.size[0]
    if rounded:
        m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, S - 1, S - 1], radius=round(S * .22), fill=255)
        big.putalpha(m)
    return big.resize((size, size), Image.LANCZOS)
out = sys.argv[1] if len(sys.argv) > 1 else "."
art(192, True).save(f"{out}/icon-192.png")
art(512, True).save(f"{out}/icon-512.png")
art(512, False, 40).save(f"{out}/icon-maskable-512.png")
art(180, False).convert("RGB").save(f"{out}/apple-touch-icon.png")
