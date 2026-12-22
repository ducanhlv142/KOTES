// Content-Security-Policy cho mọi trang: mỗi lượt tải có một nonce mới, chỉ script mang
// đúng nonce đó (script của Next.js và React) mới được chạy. Script bị chèn vào trang
// (XSS) không có nonce nên trình duyệt chặn. Các header bảo mật khác đặt trong next.config.ts.

import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Thuộc tính style={...} của React (vầng trăng, hiệu ứng) cần 'unsafe-inline'; nonce không áp cho style.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "media-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    // Đăng nhập Google chuyển sang accounts.google.com; app điện thoại quay về qua kotes://.
    "form-action 'self' https://accounts.google.com kotes:",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Trang HTML; bỏ API, file tĩnh, ảnh, service worker và các lượt tải trước của next/link.
      source:
        "/((?!api|_next/static|_next/image|brand|sounds|sw\\.js|favicon\\.ico|icon\\.svg|apple-icon\\.png|manifest\\.webmanifest).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
