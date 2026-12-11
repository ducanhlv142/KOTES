import Link from "next/link";
import { Plus } from "lucide-react";
import { getDayInfo, solarToJd } from "@/core/lunar";
import { addDays, toIso } from "@/core/recurrence";
import { currentUser } from "@/lib/session";
import { parseDayParam } from "@/lib/params";
import { getAgenda } from "@/modules/events/service";
import { TearSheet } from "@/components/tear-sheet";
import { AgendaList } from "@/components/agenda-list";
import { SignOutButton } from "@/components/sign-out-button";

export const metadata = { title: "Hôm nay" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await currentUser();
  const { d } = await searchParams;
  const day = parseDayParam(d, user.today);
  const isToday = solarToJd(day) === solarToJd(user.today);

  const [dayItems, upcoming] = await Promise.all([
    getAgenda(user.id, day, day),
    getAgenda(user.id, user.today, addDays(user.today, 59)),
  ]);
  // Mùng 1/Rằm không cần chiếm chỗ trong danh sách sắp tới.
  const soon = upcoming.filter((i) => i.category !== "monthly").slice(0, 12);

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,26rem)_1fr] md:items-start">
      <div className="md:sticky md:top-20">
        <TearSheet
          info={getDayInfo(day)}
          items={dayItems}
          isToday={isToday}
          prevHref={`/dashboard?d=${toIso(addDays(day, -1))}`}
          nextHref={`/dashboard?d=${toIso(addDays(day, 1))}`}
          todayHref="/dashboard"
        />
        <Link
          href={`/events/new?date=${toIso(day)}`}
          className="border-line text-muted hover:border-son hover:text-son mt-4 flex items-center justify-center gap-2 rounded-lg border border-dashed py-3 text-sm font-medium"
        >
          <Plus className="size-4" aria-hidden />
          Thêm sự kiện vào ngày {day.day}/{day.month}
        </Link>
      </div>

      <section aria-labelledby="soon-title">
        <div className="flex items-baseline justify-between">
          <h2 id="soon-title" className="text-xl font-bold">
            Sắp tới
          </h2>
          <span className="text-muted text-sm">60 ngày tới</span>
        </div>
        <AgendaList
          items={soon}
          emptyText={
            <>
              Chưa có gì trong 60 ngày tới.{" "}
              <Link href="/events/new" className="text-son underline underline-offset-4">
                Thêm ngày giỗ hoặc sinh nhật đầu tiên
              </Link>
            </>
          }
        />
        <div className="border-line text-muted mt-10 flex items-center justify-between border-t pt-4 text-sm">
          <span>{user.name ?? user.email}</span>
          <SignOutButton />
        </div>
      </section>
    </div>
  );
}
