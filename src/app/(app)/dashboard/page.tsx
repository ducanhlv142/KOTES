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
import { dailyCard } from "@/modules/divination/service";
import { divinationEnabled } from "@/modules/divination/page-data";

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
  const showDivination = await divinationEnabled(user.id);
  const todayCard = dailyCard(user.id, toIso(user.today));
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
          className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-dashed border-line py-3 text-sm font-medium text-muted hover:border-son hover:text-son"
        >
          <Plus className="size-4" aria-hidden />
          Thêm sự kiện vào ngày {day.day}/{day.month}
        </Link>
        {showDivination ? (
          <Link href="/divination" className="mt-4 block rounded-xl bg-ink p-4 text-paper">
            <span className="block text-xs opacity-70">Lá bài hôm nay</span>
            <span className="font-bold">
              {todayCard.name}
              {todayCard.reversed ? " (ngược)" : ""}
            </span>
            <span className="block text-sm opacity-90">{todayCard.keywords}</span>
          </Link>
        ) : null}
        {user.ai ? (
          <Link
            href="/assistant"
            className="mt-2 block text-center text-sm text-muted underline underline-offset-4 hover:text-ink"
          >
            Hỏi trợ lý về lịch và phong tục
          </Link>
        ) : null}
      </div>

      <section aria-labelledby="soon-title">
        <div className="flex items-baseline justify-between">
          <h2 id="soon-title" className="text-xl font-bold">
            Sắp tới
          </h2>
          <span className="text-sm text-muted">60 ngày tới</span>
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
        <div className="mt-10 flex items-center justify-between border-t border-line pt-4 text-sm text-muted">
          <span>{user.name ?? user.email}</span>
          <SignOutButton />
        </div>
      </section>
    </div>
  );
}
