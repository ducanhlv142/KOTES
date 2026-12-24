"use client";

import { useEffect } from "react";
import { ProblemPanel } from "@/components/problem-panel";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error]);
  // Tải lại cả trang: chắc hơn dựng lại một phần khi máy chủ vừa khởi động lại hay vừa cập nhật.
  return <ProblemPanel retry={() => window.location.reload()} />;
}
