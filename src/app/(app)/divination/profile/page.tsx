import Link from "next/link";
import { currentUser } from "@/lib/session";
import { getProfile } from "@/modules/divination/service";
import { PLACES } from "@/modules/divination/places";
import { saveDivinationProfile } from "./actions";

export const metadata = { title: "Hồ sơ ngày sinh" };

const field = "w-full rounded-md border border-line bg-surface px-3 py-2 text-base";

export default async function ProfilePage() {
  const user = await currentUser();
  const p = await getProfile(user.id);
  return (
    <div className="mx-auto max-w-xl">
      <Link href="/divination" className="text-sm text-muted hover:text-ink">
        ‹ Huyền học
      </Link>
      <h1 className="mt-2 mb-1 text-2xl font-bold">Hồ sơ ngày sinh</h1>
      <p className="mb-6 text-sm text-muted">
        Nhập một lần, các hệ bói tự điền sẵn. Chỉ bạn xem được.
      </p>
      <form action={saveDivinationProfile} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Họ tên</span>
          <input name="fullName" defaultValue={p?.fullName ?? user.name ?? ""} className={field} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Ngày sinh (dương lịch)</span>
            <input
              name="birthDate"
              type="date"
              min="1900-01-01"
              max="2100-12-31"
              defaultValue={p?.birthDate ?? ""}
              className={field}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Giờ sinh</span>
            <input
              name="birthTime"
              type="time"
              defaultValue={p?.birthTime ?? ""}
              className={field}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Giới tính</span>
            <select name="gender" defaultValue={p?.gender ?? ""} className={field}>
              <option value="">Không ghi</option>
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Nơi sinh</span>
            <select name="place" defaultValue={p?.place ?? ""} className={field}>
              <option value="">Không rõ</option>
              {PLACES.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="faceConsent"
            defaultChecked={p?.faceConsent ?? false}
            className="mt-1"
          />
          <span>
            Cho phép mục &ldquo;Xem tướng mặt&rdquo;: ảnh khuôn mặt của tôi được gửi cho AI xem một
            lần, không lưu lại.
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="enabled"
            defaultChecked={p?.enabled ?? true}
            className="mt-1"
          />
          <span>Hiện mục Huyền học trong app</span>
        </label>
        <button className="rounded-lg bg-son px-6 py-2.5 font-semibold text-white">Lưu</button>
      </form>
    </div>
  );
}
