# 앱 아이콘(납작한 요즘 앱 아이콘 스타일): 핑크→보라 대각선 그라데이션 바탕,
# 흰 블록 6개를 3·2·1로 쌓은 '블록 텐트', 맨 위 한 칸만 노랑.
#  icon-192/512.png  = 둥근 모서리(투명 바깥)  — 일반용
#  icon-maskable-512.png, apple-touch-icon.png = 꽉 찬 네모 — 폰이 알아서 모양을 깎음
import sys
from PIL import Image, ImageDraw, ImageFilter
TOP, BOT = (255, 111, 174), (123, 92, 255)
def gradient(n):
    g = Image.new("RGB", (n, n)); px = g.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * (n - 1))
            px[x, y] = tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOT))
    return g
def art(size, rounded, scale=1.0):
    S = 4 * size; u = S / 100
    im = gradient(256).resize((S, S), Image.BICUBIC).convert("RGBA")
    # 블록 텐트 (가운데 정렬), scale<1 이면 안전 영역 안으로 줄임
    b, gap = 17 * scale, 3.4 * scale
    rows = [3, 2, 1]
    h = 3 * b + 2 * gap; y0 = 50 - h / 2 + 2 * scale
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0)); sd = ImageDraw.Draw(shadow)
    blocks = Image.new("RGBA", (S, S), (0, 0, 0, 0)); bd = ImageDraw.Draw(blocks)
    for i, n in enumerate(rows):
        w = n * b + (n - 1) * gap; x0 = 50 - w / 2
        y = y0 + (2 - i) * (b + gap)
        for k in range(n):
            x = x0 + k * (b + gap)
            col = (255, 216, 77, 255) if n == 1 else (255, 255, 255, 255)
            box = [x * u, y * u, (x + b) * u, (y + b) * u]
            sd.rounded_rectangle([c + 1.6 * u * scale for c in box], radius=3.6 * u * scale, fill=(60, 20, 90, 70))
            bd.rounded_rectangle(box, radius=3.6 * u * scale, fill=col)
    im = Image.alpha_composite(im, shadow.filter(ImageFilter.GaussianBlur(1.2 * u)))
    im = Image.alpha_composite(im, blocks)
    if rounded:
        m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, S - 1, S - 1], radius=22 * u, fill=255)
        im.putalpha(m)
    return im.resize((size, size), Image.LANCZOS)
out = sys.argv[1] if len(sys.argv) > 1 else "."
art(192, True).save(f"{out}/icon-192.png")
art(512, True).save(f"{out}/icon-512.png")
art(512, False, 0.82).save(f"{out}/icon-maskable-512.png")
art(180, False).convert("RGB").save(f"{out}/apple-touch-icon.png")
