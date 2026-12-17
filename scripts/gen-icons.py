"""Sinh icon cho web (PWA), app mobile (Expo) và app máy tính (Tauri) từ logo chung.

Logo: chữ V tím giữa hai chevron trắng trên nền đen (toạ độ giống src/components/brand-mark.tsx).
Chạy: python3 scripts/gen-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BG, VIOLET, LIGHT = "#080B12", "#7357FF", "#F5F7FA"

V = [(198, 57), (303, 57), (371, 290), (440, 57), (545, 57), (398, 565), (343, 565)]
LEFT = [(62, 57), (88, 57), (186, 157), (253, 395), (88, 565), (62, 565), (62, 437), (190, 312), (62, 185)]
RIGHT = [(742 - x, y) for x, y in LEFT]
BOX = (62, 57, 680, 565)  # khung bao của hình


def draw(size: int, mark: float, background: bool = True, mono: bool = False, radius: float = 0.0) -> Image.Image:
    """mark: tỉ lệ cạnh dài của hình so với icon. radius: bo góc nền (0 = vuông, để hệ điều hành tự bo)."""
    s = size * 4  # vẽ lớn rồi thu nhỏ cho mượt
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if background:
        d.rounded_rectangle((0, 0, s - 1, s - 1), int(s * radius), fill=BG)
    w, h = BOX[2] - BOX[0], BOX[3] - BOX[1]
    k = s * mark / max(w, h)
    ox = (s - w * k) / 2 - BOX[0] * k
    oy = (s - h * k) / 2 - BOX[1] * k
    tr = lambda pts: [(ox + x * k, oy + y * k) for x, y in pts]
    light = "#ffffff" if mono else LIGHT
    d.polygon(tr(LEFT), fill=light)
    d.polygon(tr(RIGHT), fill=light)
    d.polygon(tr(V), fill="#ffffff" if mono else VIOLET)
    return img.resize((size, size), Image.LANCZOS)


# Web (PWA)
out = ROOT / "public/icons"
out.mkdir(parents=True, exist_ok=True)
draw(1024, 0.62).convert("RGB").save(out / "icon-1024.png")
for size in (192, 512):
    draw(size, 0.62).save(out / f"icon-{size}.png")
    draw(size, 0.5).save(out / f"maskable-{size}.png")  # vùng an toàn 80% cho icon bo tròn Android
draw(180, 0.62).convert("RGB").save(ROOT / "src/app/apple-icon.png")  # iOS tự bo góc, không để nền trong suốt
draw(64, 0.66, radius=0.22).save(ROOT / "src/app/icon.png")

# App mobile (Expo)
m = ROOT / "apps/mobile/assets/images"
if m.exists():
    draw(1024, 0.62).convert("RGB").save(m / "icon.png")
    draw(1024, 0.42, background=False).save(m / "android-icon-foreground.png")
    draw(1024, 0.42, background=False, mono=True).save(m / "android-icon-monochrome.png")
    draw(512, 0.9, background=False).save(m / "splash-icon.png")
    draw(48, 0.66, radius=0.22).save(m / "favicon.png")

# App máy tính (Tauri)
t = ROOT / "apps/desktop/src-tauri/icons"
if t.exists():
    rounded = lambda n: draw(n, 0.6, radius=0.22)
    for name, n in [("32x32.png", 32), ("64x64.png", 64), ("128x128.png", 128), ("128x128@2x.png", 256),
                    ("icon.png", 512), ("StoreLogo.png", 50), ("Square30x30Logo.png", 30),
                    ("Square44x44Logo.png", 44), ("Square71x71Logo.png", 71), ("Square89x89Logo.png", 89),
                    ("Square107x107Logo.png", 107), ("Square142x142Logo.png", 142),
                    ("Square150x150Logo.png", 150), ("Square284x284Logo.png", 284),
                    ("Square310x310Logo.png", 310)]:
        rounded(n).save(t / name)
    big = rounded(1024)
    big.save(t / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    big.save(t / "icon.icns")
print("ok")
