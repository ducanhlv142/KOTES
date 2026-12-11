import Link from "next/link";
import { currentUser } from "@/lib/session";
import { toIso } from "@/core/recurrence";
import { describe } from "@/modules/divination/registry";
import { dailyCard, getProfile, listReadings, systemsFor } from "@/modules/divination/service";
import { DISCLAIMER } from "@/modules/divination/safety";
import { DivinationHub } from "@/components/divination-hub";

export const metadata = { title: "Huyền học" };

export default async function DivinationPage() {
  const user = await currentUser();
  const [systems, profile, recent] = await Promise.all([
    systemsFor(user.id),
    getProfile(user.id),
    listReadings(user.id, 3),
  ]);
  if (profile && !profile.enabled) {
    return (
      <div className="mx-auto max-w-xl rounded-xl bg-surface p-6 text-sm">
        Mục Huyền học đang tắt.{" "}
        <Link href="/divination/profile" className="text-son underline underline-offset-4">
          Bật lại
        </Link>
      </div>
    );
  }
  const card = dailyCard(user.id, toIso(user.today));
  const names = new Map(systems.map((s) => [s.id, s.name]));
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold">Huyền học</h1>
        <p className="text-sm">
          <Link
            href="/divination/profile"
            className="text-muted underline underline-offset-4 hover:text-ink"
          >
            Hồ sơ ngày sinh
          </Link>
          {" · "}
          <Link
            href="/divination/history"
            className="text-muted underline underline-offset-4 hover:text-ink"
          >
            Lịch sử
          </Link>
        </p>
      </div>
      <p className="text-sm text-muted">{DISCLAIMER}</p>

      <section className="rounded-xl bg-ink p-5 text-paper">
        <p className="text-xs opacity-70">Lá bài hôm nay của bạn</p>
        <p className="text-xl font-extrabold">
          {card.name}
          {card.reversed ? <span className="text-sm font-normal opacity-80"> (ngược)</span> : null}
        </p>
        <p className="mt-1 text-sm opacity-90">{card.keywords}</p>
      </section>

      {recent.length ? (
        <p className="text-sm text-muted">
          Gần đây:{" "}
          {recent.map((r, i) => (
            <span key={r.id}>
              {i ? ", " : ""}
              {names.get(r.systemId) ?? r.systemId}
            </span>
          ))}
        </p>
      ) : null}

      <DivinationHub systems={systems.map(describe)} />
    </div>
  );
}
