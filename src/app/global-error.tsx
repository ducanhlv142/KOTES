"use client";

/** Lỗi ở ngay layout gốc: chưa có ngôn ngữ hay CSS nên chỉ dùng chữ trơn, hai thứ tiếng. */
export default function GlobalError() {
  return (
    <html lang="vi">
      <body>
        <h1>KOTES gặp lỗi</h1>
        <p>Dữ liệu của bạn không mất. Tải lại trang sau ít phút.</p>
        <p lang="en">Your data is safe. Reload this page in a few minutes.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Tải lại / Reload
        </button>
      </body>
    </html>
  );
}
