// Logo KUVKO chính thức (public/brand, bản v1.0.0). Không vẽ lại: chỉ hiển thị file gốc.
// Giao diện KOTES luôn tối nên dùng bản "on-dark".
/* eslint-disable @next/next/no-img-element -- SVG tĩnh, không cần tối ưu ảnh */

export const BRAND = { black: "#080B12", violet: "#7357FF", white: "#F5F7FA" } as const;

/** Tỉ lệ rộng/cao của biểu tượng và logo ngang (lấy từ viewBox của file gốc). */
const SYMBOL_RATIO = 288.46 / 250;
const LOGO_RATIO = 856.33 / 250;

/** Biểu tượng KUVKO. Từ 32 px trở xuống dùng bản "small" (nét dày hơn cho cỡ nhỏ). */
export function BrandMark({
  size = 36,
  className,
  label = "KUVKO",
}: {
  /** Chiều cao, px. */
  size?: number;
  className?: string;
  /** Chữ thay thế; "" khi đã có chữ bên cạnh. */
  label?: string;
}) {
  const file = size <= 32 ? "kuvko-symbol-small-on-dark.svg" : "kuvko-symbol-on-dark.svg";
  return (
    <img
      src={`/brand/${file}`}
      alt={label}
      width={Math.round(size * SYMBOL_RATIO)}
      height={size}
      className={className}
      draggable={false}
    />
  );
}

/** Logo ngang (biểu tượng + chữ KUVKO) cho đầu thanh bên và trang đăng nhập. */
export function BrandLogo({
  height = 28,
  className,
  label = "KUVKO",
}: {
  height?: number;
  className?: string;
  label?: string;
}) {
  return (
    <img
      src="/brand/kuvko-logo-horizontal-on-dark.svg"
      alt={label}
      width={Math.round(height * LOGO_RATIO)}
      height={height}
      className={className}
      draggable={false}
    />
  );
}
