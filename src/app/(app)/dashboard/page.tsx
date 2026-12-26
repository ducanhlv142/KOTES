import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Plus } from "lucide-react";
import { getDayInfo, solarToJd } from "@/core/lunar";
import { addDays, toIso } from "@/core/recurrence";
import { currentUser } from "@/lib/session";
import { parseDayParam } from "@/lib/params";
import { countVisibleEvents, getAgenda } from "@/modules/events/service";
import { cookies } from "next/headers";
import { env, pushConfigured } from "@/lib/env";
import { PushNudge } from "@/components/push-setup";
import { Dismissible } from "@/components/dismissible";
import { StartCard } from "@/components/start-card";
import { TearSheet } from "@/components/tear-sheet";
import { AgendaList } from "@/components/agenda-list";
import { dailyCard } from "@/modules/divination/service";
import { divinationEnabled } from "@/modules/divination/page-data";
import { AlmanacPanel } from "@/components/almanac-panel";
import { almanacOf } from "@/modules/almanac/day";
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

  const merged = (await cookies()).has("kotes-merged");
  const [dayItems, upcoming, eventCount] = await Promise.all([
    getAgenda(user.id, day, day),
    getAgenda(user.id, user.today, addDays(user.today, 59)),
    countVisibleEvents(user.id),
  ]);
  // Mùng 1/Rằm không cần chiếm chỗ trong danh sách sắp tới.
  const showDivination = await divinationEnabled(user.id);
  const look = await getAppearance(user.timezone);
  const todayCard = dailyCard(user.id, toIso(user.today));
  const soon = upcoming.filter((i) => i.category !== "monthly").slice(0, 12);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start">
      <div className="-mb-4 empty:hidden lg:col-span-2">
        {merged ? (
          <p role="status" className="mb-6 rounded-lg bg-kim-soft p-3 text-sm">
            {t.guest.merged}
          </p>
        ) : null}
        {eventCount === 0 ? (
          <StartCard t={t} />
        ) : (
          <div className="grid gap-x-4 empty:hidden lg:grid-cols-2">
            {pushConfigured ? <PushNudge vapidPublicKey={env.VAPID_PUBLIC_KEY!} /> : null}
            {user.guest ? (
              <Dismissible id="guest" days={30} label={t.nudge.hide} className="mb-6">
                <p>{t.guest.banner}</p>
                <Link
                  href="/signin"
                  className="tap mt-2 inline-block font-semibold text-accent-ink underline underline-offset-4"
                >
                  {t.guest.bannerCta}
                </Link>
              </Dismissible>
            ) : null}
          </div>
        )}
      </div>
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
        {showDivination ? (
          <details className="group mt-4 rounded-xl bg-surface px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-medium">
              {t.goodDays.dayTitle}
              <ChevronDown
                className="size-4 text-muted transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="mt-3">
              <AlmanacPanel day={almanacOf(info)} />
              <Link
                href="/good-days"
                className="mt-3 inline-block text-sm text-accent-ink underline underline-offset-4"
              >
                {t.goodDays.submit}
              </Link>
            </div>
          </details>
        ) : null}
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
            <Image
              src={`/tarot/${todayCard.id}.webp`}
              alt=""
              width={300}
              height={527}
              unoptimized
              className={`h-auto w-12 shrink-0 rounded shadow ${todayCard.reversed ? "rotate-180" : ""}`}
            />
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
