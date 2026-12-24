/** Đường dẫn quay lại sau đăng nhập: chỉ nhận đường dẫn nội bộ, không thì về trang Hôm nay. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
    ? next
    : "/dashboard";
}
