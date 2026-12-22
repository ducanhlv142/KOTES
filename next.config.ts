import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Không lộ "X-Powered-By: Next.js".
  poweredByHeader: false,
  // Lõi dùng chung là mã TypeScript trong workspace.
  transpilePackages: ["@kotes/core"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        // Header bảo mật cho mọi đường dẫn (CSP của trang đặt trong src/proxy.ts).
        source: "/:path*",
        headers: [
          // Không cho trang khác nhúng KOTES vào khung để lừa bấm (clickjacking).
          { key: "X-Frame-Options", value: "DENY" },
          // Trình duyệt không tự đoán loại file (chặn file tải lên bị chạy như script).
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Không gửi đường dẫn đầy đủ (có thể chứa token ICS, mã mời) sang trang khác.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Chỉ KOTES được dùng camera (chụp ảnh sổ giỗ); tắt micro, vị trí, thanh toán…
          {
            key: "Permissions-Policy",
            value:
              "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
          },
          // Đã vào qua HTTPS thì 1 năm sau luôn dùng HTTPS (trình duyệt bỏ qua header này trên http://).
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      {
        // Service worker luôn lấy bản mới, chỉ chạy trong phạm vi site.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
