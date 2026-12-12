"""Sinh icon PWA cho KOTES: tờ lịch xé trên nền chàm. Chạy: python3 scripts/gen-icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-800-normal.woff"
INK, PAPER, SON, KIM = "#1e2a4a", "#ffffff", "#c8102e", "#e3b85c"


def draw(size: int, safe: float, transparent: bool = False, mono: bool = False) -> Image.Image:
    s = size * 4  # vẽ lớn rồi thu nhỏ cho mượt
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0) if transparent else INK)
    d = ImageDraw.Draw(img)
    pad = s * (1 - safe) / 2 + s * 0.14 * safe
    x0, y0, x1, y1 = pad, pad * 1.05, s - pad, s - pad * 0.95
    r = (x1 - x0) * 0.10
    d.rounded_rectangle((x0, y0, x1, y1), r, fill="#ffffff" if mono else PAPER)
    band = y0 + (y1 - y0) * 0.24
    d.rounded_rectangle((x0, y0, x1, band), r, fill="#ffffff" if mono else SON, corners=(True, True, False, False))
    hole = (x1 - x0) * 0.045
    for cx in (x0 + (x1 - x0) * 0.3, x0 + (x1 - x0) * 0.7):
        cy = y0 + (band - y0) * 0.45
        d.ellipse((cx - hole, cy - hole, cx + hole, cy + hole), fill=(0, 0, 0, 0) if transparent else INK)
    font = ImageFont.truetype(str(FONT), int((y1 - band) * 0.78))
    cx, cy = (x0 + x1) / 2, (band + y1) / 2 + (y1 - band) * 0.02
    d.text((cx, cy), "K", font=font, fill=(0, 0, 0, 0) if mono else INK, anchor="mm")
    moon = (x1 - x0) * 0.07
    mx, my = x1 - (x1 - x0) * 0.17, band + (y1 - band) * 0.2
    d.ellipse((mx - moon, my - moon, mx + moon, my + moon), fill=(0, 0, 0, 0) if mono else KIM)
    return img.resize((size, size), Image.LANCZOS)


out = ROOT / "public/icons"
out.mkdir(parents=True, exist_ok=True)
draw(1024, 1.0).convert("RGB").save(out / "icon-1024.png")  # nguồn cho icon app desktop (tauri icon)
for size in (192, 512):
    draw(size, 1.0).save(out / f"icon-{size}.png")
    draw(size, 0.8).save(out / f"maskable-{size}.png")  # vùng an toàn 80% cho icon bo tròn Android
draw(180, 1.0).save(ROOT / "src/app/apple-icon.png")
draw(64, 1.0).save(ROOT / "src/app/icon.png")
# App mobile (Expo)
m = ROOT / "apps/mobile/assets/images"
if m.exists():
    draw(1024, 1.0).convert("RGB").save(m / "icon.png")
    draw(1024, 0.62, transparent=True).save(m / "android-icon-foreground.png")
    draw(1024, 0.62, transparent=True, mono=True).save(m / "android-icon-monochrome.png")
    draw(512, 1.0, transparent=True).save(m / "splash-icon.png")
    draw(48, 1.0).convert("RGB").save(m / "favicon.png")
    (m / "android-icon-background.png").unlink(missing_ok=True)
print("ok")
