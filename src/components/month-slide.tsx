"use client";

// Lịch tháng trượt theo chiều chuyển: tháng sau trượt từ phải, tháng trước từ trái.

import { useLayoutEffect, useRef, useState } from "react";

export function MonthSlide({ month, children }: { month: number; children: React.ReactNode }) {
  const last = useRef(month);
  const [dir, setDir] = useState<"next" | "prev" | null>(null);
  useLayoutEffect(() => {
    if (month !== last.current) setDir(month > last.current ? "next" : "prev");
    last.current = month;
  }, [month]);
  return (
    <div key={month} className={dir ? `month-${dir}` : undefined}>
      {children}
    </div>
  );
}
