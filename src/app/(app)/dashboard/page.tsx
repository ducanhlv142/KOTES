import Link from "next/link";
import { Plus } from "lucide-react";
import { getDayInfo, solarToJd } from "@/core/lunar";
import { addDays, toIso } from "@/core/recurrence";
import { currentUser } from "@/lib/session";
import { parseDayParam } from "@/lib/params";
import { getAgenda } from "@/modules/events/service";
import { TearSheet } from "@/components/tear-sheet";
import { AgendaList } from "@/components/agenda-list";
import { dailyCard } from "@/modules/divination/service";
import { divinationEnabled } from "@/modules/divination/page-data";
import { almanacOf } from "@/modules/divination/almanac";
import { getI18n, titleOf } from "@/i18n/server";
import { getAppearance } from "@/lib/appearance";
import { SeasonBanner } from "@/components/season-banner";
import { fmt } from "@/i18n/format";

export const generateMetadata = titleOf("today");

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await currentUser();
  const { t, locale } = await getI18n();
  const { d } = await searchParams;
  const day = parseDayParam(d, user.today);
  const isToday = solarToJd(day) === solarToJd(user.today);
  const info = getDayInfo(day);

  const [dayItems, upcoming] = await Promise.all([
    getAgenda(user.id, day, day),
    getAgenda(user.id, user.today, addDays(user.today, 59)),
  ]);
  // Mùng 1/Rằm không cần chiếm chỗ trong danh sách sắp tới.
  const showDivination = await divinationEnabled(user.id);
  const look = await getAppearance(user.timezone);
  const todayCard = dailyCard(user.id, toIso(user.today));
  const soon = upcoming.filter((i) => i.category !== "monthly").slice(0, 12);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start">
      {look.season ? (
        <div className="mx-auto -mb-3 w-full max-w-md lg:hidden">
          <SeasonBanner season={look.season} t={t} locale={locale} />
        </div>
      ) : null}
      <div className="mx-auto w-full max-w-md lg:sticky lg:top-8">
        <TearSheet
          info={info}
          almanac={showDivination ? almanacOf(info) : null}
          items={dayItems}
          isToday={isToday}
          prevHref={`/dashboard?d=${toIso(addDays(day, -1))}`}
          nextHref={`/dashboard?d=${toIso(addDays(day, 1))}`}
          todayHref="/dashboard"
        />
        <Link
          href={`/events/new?date=${toIso(day)}`}
          className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-dashed border-line py-3 text-[15px] font-medium text-muted hover:border-accent hover:text-accent-ink"
        >
          <Plus className="size-4" aria-hidden />
          {fmt(t.dashboard.addOn, { day: day.day, month: day.month })}
        </Link>
        {showDivination ? (
          <Link
            href="/divination"
            className="mt-3 flex items-center gap-4 rounded-xl bg-surface p-4 hover:ring-1 hover:ring-line"
          >
            <span
              className={`mystic flex h-14 w-10 shrink-0 items-center justify-center rounded-md border border-kim/50 text-lg text-kim ${todayCard.reversed ? "rotate-180" : ""}`}
              aria-hidden
            >
              ✦
            </span>
            <span className="min-w-0">
              <span className="block text-sm text-muted">{t.dashboard.dailyCard}</span>
              <span className="block font-semibold">
                {todayCard.name}
                {todayCard.reversed ? ` ${t.dashboard.reversed}` : ""}
              </span>
              <span className="line-clamp-2 text-sm text-muted">{todayCard.keywords}</span>
            </span>
          </Link>
        ) : null}
        {user.ai ? (
          <Link
            href="/assistant"
            className="mt-2 block text-center text-sm text-muted underline underline-offset-4 hover:text-ink"
          >
            {t.dashboard.askAssistant}
          </Link>
        ) : null}
      </div>

      <section aria-labelledby="soon-title">
        {look.season ? (
          <div className="hidden lg:block">
            <SeasonBanner season={look.season} t={t} locale={locale} />
          </div>
        ) : null}
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="soon-title" className="text-2xl font-bold">
            {t.dashboard.upcoming}
          </h2>
          <Link href="/events" className="tap text-sm text-muted hover:text-ink">
            {t.dashboard.allEvents}
          </Link>
        </div>
        <AgendaList
          items={soon}
          emptyText={
            <>
              {t.dashboard.emptyUpcoming}{" "}
              <Link href="/events/new" className="text-son underline underline-offset-4">
                {t.dashboard.addFirst}
              </Link>
            </>
          }
        />
      </section>
    </div>
  );
}
