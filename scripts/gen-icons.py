"""Sinh icon PWA cho KOTES: tờ lịch xé trên nền chàm. Chạy: python3 scripts/gen-icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-800-normal.woff"
INK, PAPER, SON, KIM = "#1e2a4a", "#ffffff", "#c8102e", "#e3b85c"


def draw(size: int, safe: float) -> Image.Image:
    s = size * 4  # vẽ lớn rồi thu nhỏ cho mượt
    img = Image.new("RGB", (s, s), INK)
    d = ImageDraw.Draw(img)
    pad = s * (1 - safe) / 2 + s * 0.14 * safe
    x0, y0, x1, y1 = pad, pad * 1.05, s - pad, s - pad * 0.95
    r = (x1 - x0) * 0.10
    d.rounded_rectangle((x0, y0, x1, y1), r, fill=PAPER)
    band = y0 + (y1 - y0) * 0.24
    d.rounded_rectangle((x0, y0, x1, band), r, fill=SON, corners=(True, True, False, False))
    hole = (x1 - x0) * 0.045
    for cx in (x0 + (x1 - x0) * 0.3, x0 + (x1 - x0) * 0.7):
        cy = y0 + (band - y0) * 0.45
        d.ellipse((cx - hole, cy - hole, cx + hole, cy + hole), fill=INK)
    font = ImageFont.truetype(str(FONT), int((y1 - band) * 0.78))
    cx, cy = (x0 + x1) / 2, (band + y1) / 2 + (y1 - band) * 0.02
    d.text((cx, cy), "K", font=font, fill=INK, anchor="mm")
    moon = (x1 - x0) * 0.07
    mx, my = x1 - (x1 - x0) * 0.17, band + (y1 - band) * 0.2
    d.ellipse((mx - moon, my - moon, mx + moon, my + moon), fill=KIM)
    return img.resize((size, size), Image.LANCZOS)


out = ROOT / "public/icons"
out.mkdir(parents=True, exist_ok=True)
for size in (192, 512):
    draw(size, 1.0).save(out / f"icon-{size}.png")
    draw(size, 0.8).save(out / f"maskable-{size}.png")  # vùng an toàn 80% cho icon bo tròn Android
draw(180, 1.0).save(ROOT / "src/app/apple-icon.png")
draw(64, 1.0).save(ROOT / "src/app/icon.png")
print("ok")
