import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { getDayInfo, solarToJd } from "@/core/lunar";
import { monthGrid, shiftMonth } from "@/core/calendar/month";
import { toIso } from "@/core/recurrence";
import { currentUser } from "@/lib/session";
import { parseDayParam, parseMonthParam } from "@/lib/params";
import { formatLunar, solarMonthTitle, WEEKDAYS } from "@/lib/vi";
import { getAgenda } from "@/modules/events/service";
import type { AgendaItem } from "@/modules/events/agenda";
import { MonthGrid } from "@/components/month-grid";

export const metadata = { title: "Lịch tháng" };

const pad = (n: number) => String(n).padStart(2, "0");

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const user = await currentUser();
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
  const dayItems = itemsByIso.get(selectedIso) ?? [];
  // Tháng âm bao phủ tháng dương này (đầu tháng → cuối tháng).
  const inMonth = weeks.flat().filter((c) => c.inMonth);
  const lunarSpan = `${formatLunar(inMonth[0].lunar)} – ${formatLunar(inMonth.at(-1)!.lunar)} âm lịch`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem] lg:items-start">
      <section aria-labelledby="month-title">
        <div className="mb-3 flex items-center gap-2">
          <Link
            href={`/calendar?m=${mKey(prev.year, prev.month)}`}
            className="rounded-full p-2 text-muted hover:bg-surface hover:text-ink"
            aria-label="Tháng trước"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <div className="flex-1 text-center">
            <h1 id="month-title" className="text-xl font-bold">
              {solarMonthTitle(year, month)}
            </h1>
            <p className="text-xs text-muted">{lunarSpan}</p>
          </div>
          <Link
            href={`/calendar?m=${mKey(next.year, next.month)}`}
            className="rounded-full p-2 text-muted hover:bg-surface hover:text-ink"
            aria-label="Tháng sau"
          >
            <ChevronRight className="size-5" />
          </Link>
        </div>
        <MonthGrid
          weeks={weeks}
          itemsByIso={itemsByIso}
          selectedIso={selectedIso}
          todayIso={toIso(user.today)}
          hrefFor={(c) => `/calendar?m=${mKey(year, month)}&d=${c.iso}`}
        />
        {solarToJd(selected) !== solarToJd(user.today) ? (
          <p className="mt-3 text-center">
            <Link
              href="/calendar"
              className="text-sm text-muted underline underline-offset-4 hover:text-ink"
            >
              Về tháng hiện tại
            </Link>
          </p>
        ) : null}
      </section>

      <aside className="rounded-xl bg-surface p-5" aria-live="polite">
        <p className="text-sm text-muted">{WEEKDAYS[info.weekday]}</p>
        <p className="text-3xl font-extrabold">
          {selected.day}/{selected.month}/{selected.year}
        </p>
        <p className="mt-1 text-sm">
          <span className="font-semibold text-kim">{formatLunar(info.lunar)}</span>, năm{" "}
          {info.yearCanChi.name}
        </p>
        <p className="text-sm text-muted">
          Ngày {info.dayCanChi.name}, tiết {info.solarTerm}
        </p>
        <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          {dayItems.length === 0 ? <li className="text-muted">Không có sự kiện.</li> : null}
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
                  {i.title}
                </span>
              )}
              {i.label ? <span className="text-muted"> — {i.label}</span> : null}
            </li>
          ))}
        </ul>
        <Link
          href={`/events/new?date=${selectedIso}`}
          className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-son py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden />
          Thêm sự kiện
        </Link>
      </aside>
    </div>
  );
}
