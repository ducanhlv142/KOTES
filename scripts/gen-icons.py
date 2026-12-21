"""Sinh icon cho PWA, app điện thoại (Expo) và app máy tính (Tauri) từ logo KUVKO chính thức.

Nguồn duy nhất: public/brand/ (chép nguyên từ kuvko-brand v1.0.0). Script chỉ thu nhỏ, chèn lề
và đặt lên nền #080B12 theo yêu cầu của từng nền tảng, không vẽ lại hình.

Chạy: python3 scripts/gen-icons.py      (cần Pillow; splash cần rsvg-convert)
Icon app máy tính sinh bằng công cụ chuẩn của Tauri: pnpm --filter @kotes/desktop tauri icon ../../public/brand/kuvko-app-icon-1024.png
"""
import subprocess
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BRAND = ROOT / "public/brand"
BG = (8, 11, 18, 255)  # #080B12, màu nền chính thức


def on_canvas(src: Image.Image, size: int, scale: float, bg=BG) -> Image.Image:
    """Đặt src (giữ tỉ lệ) vào giữa ô vuông size×size, cạnh dài bằng scale×size."""
    src = src.convert("RGBA")
    k = size * scale / max(src.size)
    w, h = round(src.width * k), round(src.height * k)
    out = Image.new("RGBA", (size, size), bg)
    out.alpha_composite(src.resize((w, h), Image.LANCZOS), ((size - w) // 2, (size - h) // 2))
    return out


# PWA maskable: icon-512 thu còn 86% để cả hình nằm trong vùng an toàn (vòng tròn 80%).
icon512 = Image.open(BRAND / "icon-512.png")
for n in (192, 512):
    on_canvas(icon512, n, 0.86).convert("RGB").save(BRAND / f"maskable-{n}.png")

m = ROOT / "apps/mobile/assets/images"
if m.exists():
    app = Image.open(BRAND / "kuvko-app-icon-1024.png")
    # iOS/Android cần icon vuông, không trong suốt (hệ điều hành tự bo góc): đặt lên nền #080B12.
    on_canvas(app, 1024, 1.0).convert("RGB").save(m / "icon.png")
    # Android adaptive icon: hình nằm trong vùng an toàn 66/108 ở giữa, nền lấy từ app.json.
    clear = (0, 0, 0, 0)
    on_canvas(Image.open(BRAND / "kuvko-symbol-on-dark-1024.png"), 1024, 0.5, clear).save(
        m / "android-icon-foreground.png"
    )
    on_canvas(Image.open(BRAND / "kuvko-symbol-white-1024.png"), 1024, 0.5, clear).save(
        m / "android-icon-monochrome.png"
    )
    # Màn hình khởi động: logo dọc trên nền tối, chuyển SVG chính thức sang PNG.
    subprocess.run(
        ["rsvg-convert", "-w", "600", "-o", str(m / "splash-icon.png"), str(BRAND / "kuvko-logo-vertical-on-dark.svg")],
        check=True,
    )
    Image.open(BRAND / "icon-192.png").resize((48, 48), Image.LANCZOS).save(m / "favicon.png")

print("ok")
