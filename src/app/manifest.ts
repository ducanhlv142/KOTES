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
    background_color: "#080B12",
    theme_color: "#080B12",
    icons: [
      // Logo KUVKO chính thức (public/brand); bản maskable sinh bằng scripts/gen-icons.py.
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/brand/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Thêm sự kiện", url: "/events/new" },
      { name: "Đổi ngày âm dương", url: "/convert" },
    ],
  };
}
