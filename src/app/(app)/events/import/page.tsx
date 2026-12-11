import Link from "next/link";
import { currentUser } from "@/lib/session";
import { ImportClient } from "@/components/import-client";

export const metadata = { title: "Nhập sự kiện" };

export default async function ImportPage() {
  const user = await currentUser();
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/events" className="text-sm text-muted hover:text-ink">
        ‹ Sự kiện
      </Link>
      <h1 className="mt-2 mb-1 text-2xl font-bold">Nhập sự kiện</h1>
      <p className="mb-6 text-sm text-muted">
        Xem lại từng dòng trước khi thêm. Ảnh chỉ dùng để đọc, không được lưu.
      </p>
      <ImportClient ai={user.ai} />
    </div>
  );
}
