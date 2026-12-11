import Link from "next/link";

export const metadata = { title: "Đang offline" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6 text-center">
      <p className="text-5xl font-extrabold text-son">KOTES</p>
      <h1 className="text-xl font-bold">Không có kết nối mạng</h1>
      <p className="text-sm text-muted">
        Trang này chưa được lưu trên máy. Các trang đã mở trước đó và công cụ đổi ngày âm dương vẫn
        dùng được.
      </p>
      <Link href="/convert" className="rounded-lg bg-son py-2.5 font-semibold text-white">
        Mở công cụ đổi ngày
      </Link>
    </main>
  );
}
