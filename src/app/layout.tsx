import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KOTES — Lịch âm dương & nhắc ngày quan trọng",
  description: "Nhắc giỗ, sinh nhật, lễ Tết theo Âm lịch Việt Nam và Dương lịch.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
