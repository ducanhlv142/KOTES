import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { getDayInfo, solarToJd } from "@/core/lunar";
import { monthGrid, shiftMonth } from "@/core/calendar/month";
import { toIso } from "@/core/recurrence";
import { currentUser } from "@/lib/session";
import { parseDayParam, parseMonthParam } from "@/lib/params";
import { anniversaryText, holidayName } from "@/core/i18n";
import { fmt } from "@/i18n/format";
import { getAgenda } from "@/modules/events/service";
import type { AgendaItem } from "@/modules/events/agenda";
import { MonthGrid } from "@/components/month-grid";
import { MonthSlide } from "@/components/month-slide";
import { AlmanacPanel } from "@/components/almanac-panel";
import { almanacOf, markOf } from "@/modules/almanac/day";
import { divinationEnabled } from "@/modules/divination/page-data";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("calendar");

const pad = (n: number) => String(n).padStart(2, "0");

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const user = await currentUser();
  const { t, cal, locale } = await getI18n();
  const sp = await searchParams;
  const selected = parseDayParam(sp.d, user.today);
  const { year, month } = parseMonthParam(sp.m, { year: selected.year, month: selected.month });

  const weeks = monthGrid(year, month);
  const first = weeks[0][0].solar;
  const last = weeks.at(-1)!.at(-1)!.solar;
  const items = await getAgenda(user.id, first, last);
  const itemsByIso = new Map<string, AgendaItem[]>();
  for (const i of items) itemsByIso.set(i.iso, [...(itemsByIso.get(i.iso) ?? []), i]);

  const mKey = (y: number, m: number) => `${y}-${pad(m)}`;
  const prev = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);
  const selectedIso = toIso(selected);
  const info = getDayInfo(selected);
  // Ngày tốt xấu đi theo công tắc Huyền học trong Cài đặt.
  const almanac = await divinationEnabled(user.id);
  const marks = new Map(
    almanac
      ? weeks.flat().map((c) => [c.iso, markOf(almanacOf(getDayInfo(c.solar)))] as const)
      : [],
  );
  const dayItems = itemsByIso.get(selectedIso) ?? [];
  // Tháng âm bao phủ tháng dương này (đầu tháng → cuối tháng).
  const inMonth = weeks.flat().filter((c) => c.inMonth);
  const lunarSpan = `${cal.lunar(inMonth[0].lunar)} – ${cal.lunarLabeled(inMonth.at(-1)!.lunar)}`;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <section aria-labelledby="month-title">
        <div className="mb-3 flex items-center gap-2">
          <Link
            href={`/calendar?m=${mKey(prev.year, prev.month)}`}
            className="rounded-full p-2 text-muted hover:bg-surface hover:text-ink"
            aria-label={t.calendar.prevMonth}
          >
            <ChevronLeft className="size-5" />
          </Link>
          <div className="flex-1 text-center">
            <h1 id="month-title" className="text-xl font-bold">
              {cal.monthTitle(year, month)}
            </h1>
            <p className="text-xs text-muted">{lunarSpan}</p>
          </div>
          <Link
            href={`/calendar?m=${mKey(next.year, next.month)}`}
            className="rounded-full p-2 text-muted hover:bg-surface hover:text-ink"
            aria-label={t.calendar.nextMonth}
          >
            <ChevronRight className="size-5" />
          </Link>
        </div>
        <MonthSlide month={year * 12 + month}>
          <MonthGrid
            weeks={weeks}
            itemsByIso={itemsByIso}
            selectedIso={selectedIso}
            todayIso={toIso(user.today)}
            marks={marks}
            hrefFor={(c) => `/calendar?m=${mKey(year, month)}&d=${c.iso}`}
          />
        </MonthSlide>
        {almanac ? (
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-3.5 rounded-full bg-kim" aria-hidden />
              {t.goodDays.markGood}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-3.5 rounded-full bg-ink/30" aria-hidden />
              {t.goodDays.markBad}
            </span>
            <Link href="/good-days" className="underline underline-offset-4 hover:text-ink">
              {t.goodDays.submit}
            </Link>
          </p>
        ) : null}
        {solarToJd(selected) !== solarToJd(user.today) ? (
          <p className="mt-3 text-center">
            <Link
              href="/calendar"
              className="text-sm text-muted underline underline-offset-4 hover:text-ink"
            >
              {t.calendar.backThisMonth}
            </Link>
          </p>
        ) : null}
      </section>

      <aside className="rounded-xl bg-surface p-5" aria-live="polite">
        <p className="text-sm text-muted">{cal.weekdays[info.weekday]}</p>
        <p className="text-3xl font-extrabold">{cal.solar(selected)}</p>
        <p className="mt-1 text-sm">
          <span className="font-semibold text-kim">{cal.lunarLabeled(info.lunar)}</span>,{" "}
          {fmt(t.calendar.yearOf, { name: cal.canChi(info.yearCanChi) })}
        </p>
        <p className="text-sm text-muted">
          {fmt(t.calendar.dayInfo, {
            day: cal.canChi(info.dayCanChi),
            term: cal.solarTerm(info.solarTerm),
          })}
        </p>
        <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          {dayItems.length === 0 ? <li className="text-muted">{t.calendar.noEvents}</li> : null}
          {dayItems.map((i) => (
            <li key={`${i.source}-${i.ref}`}>
              {i.source === "event" ? (
                <Link href={`/events/${i.ref}`} className="font-semibold hover:text-son">
                  {i.title}
                </Link>
              ) : (
                <span
                  className={i.category === "public" ? "font-semibold text-son" : "font-semibold"}
                >
                  {holidayName(locale, i.ref, i.title)}
                </span>
              )}
              {anniversaryText(locale, i.kind, i.anniversary) ? (
                <span className="text-muted">
                  , {anniversaryText(locale, i.kind, i.anniversary)}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        <Link
          href={`/events/new?date=${selectedIso}`}
          className="btn-primary mt-4 flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden />
          {t.calendar.addEvent}
        </Link>
        {almanac ? (
          <div className="mt-5 border-t border-line pt-4">
            <AlmanacPanel day={almanacOf(info)} limit={8} />
          </div>
        ) : null}
      </aside>
    </div>
  );
}
