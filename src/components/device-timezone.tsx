"use client";

import { useEffect } from "react";

/** Ghi múi giờ của máy vào cookie, để tài khoản mới tạo tính "hôm nay" đúng nơi đang ở. */
export function DeviceTimezone() {
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz)
      document.cookie = `kotes-tz=${encodeURIComponent(tz)}; path=/; max-age=3600; samesite=lax`;
  }, []);
  return null;
}
