import Link from "next/link";
import { currentUser } from "@/lib/session";
import { getProfile } from "@/modules/divination/service";
import { PLACES } from "@/modules/divination/places";
import { saveDivinationProfile } from "./actions";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("profile");

const field = "w-full rounded-md border border-line bg-surface px-3 py-2 text-base";

export default async function ProfilePage() {
  const { t } = await getI18n();
  const user = await currentUser();
  const p = await getProfile(user.id);
  return (
    <div className="mx-auto max-w-xl">
      <Link href="/divination" className="text-sm text-muted hover:text-ink">
        {t.divination.back}
      </Link>
      <h1 className="mt-2 mb-1 text-2xl font-bold">{t.divination.profile}</h1>
      <p className="mb-6 text-sm text-muted">{t.divination.profileIntro}</p>
      <form action={saveDivinationProfile} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{t.person.fullName}</span>
          <input name="fullName" defaultValue={p?.fullName ?? user.name ?? ""} className={field} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{t.divination.birthDate}</span>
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
            <span className="mb-1 block text-sm font-medium">{t.divination.birthTime}</span>
            <input
              name="birthTime"
              type="time"
              defaultValue={p?.birthTime ?? ""}
              className={field}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{t.person.gender}</span>
            <select name="gender" defaultValue={p?.gender ?? ""} className={field}>
              <option value="">{t.person.genderNone}</option>
              <option value="male">{t.person.male}</option>
              <option value="female">{t.person.female}</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{t.divination.birthPlace}</span>
            <select name="place" defaultValue={p?.place ?? ""} className={field}>
              <option value="">{t.divination.unknown}</option>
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
          <span>{t.divination.faceConsent}</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="enabled"
            defaultChecked={p?.enabled ?? true}
            className="mt-1"
          />
          <span>{t.divination.showSection}</span>
        </label>
        <button className="btn-primary rounded-lg px-6 py-2.5 font-semibold text-white">
          {t.common.save}
        </button>
      </form>
    </div>
  );
}
