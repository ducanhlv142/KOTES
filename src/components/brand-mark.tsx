// Logo chung của hệ sinh thái (chữ V tím giữa hai chevron trắng), dùng thay chữ "KOTES".
// Toạ độ dựng lại từ file logo gốc, đối xứng qua trục x = 371.

export const BRAND = { bg: "#080B12", violet: "#7357FF", light: "#F5F7FA" } as const;

export const MARK_PATHS = {
  v: "M198 57H303L371 290L440 57H545L398 565H343Z",
  left: "M62 57H88L186 157L253 395L88 565H62V437L190 312L62 185Z",
  right: "M680 57H654L556 157L489 395L654 565H680V437L552 312L680 185Z",
} as const;

/** Khung bao của hình (toạ độ gốc 62–680 × 57–565). */
const VIEW = { x: 62, y: 57, w: 618, h: 508 };

export function BrandMark({
  size = 36,
  tile = true,
  className,
  label = "KOTES",
}: {
  size?: number;
  /** Có nền ô vuông tối (dùng trên nền sáng). Không có nền thì dùng trên nền tối. */
  tile?: boolean;
  className?: string;
  /** Tên đọc cho trình đọc màn hình; "" để ẩn khi đã có chữ bên cạnh. */
  label?: string;
}) {
  const pad = tile ? 150 : 0;
  const side = Math.max(VIEW.w, VIEW.h) + pad * 2;
  const x = VIEW.x + VIEW.w / 2 - side / 2;
  const y = VIEW.y + VIEW.h / 2 - side / 2;
  return (
    <svg
      viewBox={`${x} ${y} ${side} ${side}`}
      width={size}
      height={size}
      className={[tile ? "rounded-[22%] ring-1 ring-black/5 dark:ring-white/10" : "", className]
        .filter(Boolean)
        .join(" ")}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
    >
      {tile ? (
        <rect x={x} y={y} width={side} height={side} rx={side * 0.22} fill={BRAND.bg} />
      ) : null}
      <path d={MARK_PATHS.left} fill={BRAND.light} />
      <path d={MARK_PATHS.right} fill={BRAND.light} />
      <path d={MARK_PATHS.v} fill={BRAND.violet} />
    </svg>
  );
}
