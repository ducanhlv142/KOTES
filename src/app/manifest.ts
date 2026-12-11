import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KOTES — Lịch âm dương",
    short_name: "KOTES",
    description: "Nhắc giỗ, sinh nhật, lễ Tết theo Âm lịch Việt Nam và Dương lịch.",
    lang: "vi",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#f6f6f2",
    theme_color: "#1e2a4a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Thêm sự kiện", url: "/events/new" },
      { name: "Đổi ngày âm dương", url: "/convert" },
    ],
  };
}
