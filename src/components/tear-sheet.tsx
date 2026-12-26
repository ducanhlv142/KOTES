import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DayInfo } from "@/core/lunar";
import { anniversaryText, holidayName } from "@/core/i18n";
import { proverbOf } from "@/core/proverbs";
import type { AgendaItem } from "@/modules/events/agenda";
import type { AlmanacDay as Almanac } from "@/modules/almanac/day";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { SheetFlip } from "@/components/sheet-flip";
import { Moon, moonName, moonPhaseOn } from "@/components/moon";

interface Props {
  info: DayInfo;
  items: AgendaItem[];
  isToday: boolean;
  prevHref: string;
  nextHref: string;
  todayHref: string;
  /** Ngày/giờ hoàng đạo; bỏ trống khi người dùng tắt Huyền học. */
  almanac?: Almanac | null;
}

/**
 * Tờ lịch bloc: gáy son, số dương thật lớn, đường xé, rồi âm lịch và Can Chi,
 * giờ hoàng đạo và câu tục ngữ ở chân tờ như lịch treo tường.
 */
export async function TearSheet({
  info,
  items,
  isToday,
  prevHref,
  nextHref,
  todayHref,
  almanac,
}: Props) {
  const { t, cal, locale } = await getI18n();
  const publicHoliday = items.some((i) => i.category === "public");
  const red = info.weekday === 0 || publicHoliday;
  const highlight = info.lunar.day === 1 || info.lunar.day === 15;
  const phase = moonPhaseOn(info.solar);
  const lit = (1 - Math.cos((phase * Math.PI) / 180)) / 2;
  const label = `${cal.weekdays[info.weekday]}, ${cal.solar(info.solar)}`;
  const title = (i: AgendaItem) =>
    i.source === "holiday" ? holidayName(locale, i.ref, i.title) : i.title;

  return (
    <div className="sheet-stack pb-3">
      <SheetFlip jd={info.jd} prevHref={prevHref} nextHref={nextHref}>
        <article
          className="relative overflow-hidden rounded-2xl bg-surface shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8),0_0_80px_-40px_rgb(115_87_255/0.5)]"
          aria-label={label}
        >
          <div className="binding h-2.5" aria-hidden />

          <div className="flex items-center justify-between px-2 pt-2">
            <Link
              href={prevHref}
              className="rounded-full p-2.5 text-muted transition-colors hover:bg-white/5 hover:text-ink"
              aria-label={t.sheet.prevDay}
            >
              <ChevronLeft className="size-5" />
            </Link>
            <p className="text-[15px] font-semibold text-ink">
              {locale === "vi"
                ? fmt(t.sheet.monthYear, { month: info.solar.month, year: info.solar.year })
                : cal.monthTitle(info.solar.year, info.solar.month)}
            </p>
            <Link
              href={nextHref}
              className="rounded-full p-2.5 text-muted transition-colors hover:bg-white/5 hover:text-ink"
              aria-label={t.sheet.nextDay}
            >
              <ChevronRight className="size-5" />
            </Link>
          </div>

          <div className="relative px-6 pt-1 pb-5">
            {/* Trăng đúng pha của ngày, phát sáng phía sau số ngày. */}
            <div className="pointer-events-none absolute top-0 -right-6 sm:right-0" aria-hidden>
              <Moon phase={phase} size={150} className="moon-float" />
            </div>
            <div className={cn("relative", red ? "glow-son text-son" : "glow-ink text-ink")}>
              <p className="text-[clamp(7rem,34vw,10.5rem)] leading-[0.8] font-extrabold tracking-[-0.07em] tabular-nums">
                {info.solar.day}
              </p>
              <p className="mt-3 text-2xl font-bold">{cal.weekdays[info.weekday]}</p>
            </div>
            <p className="relative mt-1 text-sm text-muted">
              <span className="text-moon/90">{t.sheet.moon[moonName(phase)]}</span>
              {" · "}
              {fmt(t.sheet.moonLit, { pct: Math.round(lit * 100) })}
            </p>
            {!isToday ? (
              <Link
                href={todayHref}
                className="relative mt-2 inline-flex items-center rounded-full border border-white/10 px-3 py-1 text-sm text-accent-ink transition-colors hover:bg-accent/15"
              >
                {t.sheet.backToday}
              </Link>
            ) : null}
          </div>

          {items.length > 0 ? (
            <ul className={cn("px-6 pb-4 text-center", red ? "text-son" : "text-ink")}>
              {items.map((i) => (
                <li key={`${i.source}-${i.ref}`} className="text-[15px] leading-snug">
                  <span className="font-semibold">{title(i)}</span>
                  {anniversaryText(locale, i.kind, i.anniversary) ? (
                    <span className="text-muted">
                      , {anniversaryText(locale, i.kind, i.anniversary)}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="tear-line mx-4" aria-hidden />

          <div className="flex flex-wrap items-center gap-x-3 gap-y-4 px-5 py-5">
            <div
              className={cn(
                "shrink-0 grow basis-28 rounded-lg px-1 py-3 text-center",
                highlight
                  ? "bg-kim-soft text-kim shadow-[0_0_30px_-10px_rgb(233_190_106/0.6)]"
                  : "bg-surface-2 text-kim",
              )}
            >
              <p className="text-6xl leading-none font-extrabold tabular-nums">{info.lunar.day}</p>
              <p className="mt-1.5 text-sm font-semibold first-letter:uppercase">
                {cal.lunarMonth(info.lunar.month, info.lunar.isLeap)}
              </p>
            </div>
            <dl className="grid min-w-0 grow-[999] basis-40 grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[15px]">
              <dt className="text-muted">{t.common.year}</dt>
              <dd className="font-medium">
                {cal.canChi(info.yearCanChi)}{" "}
                <span className="text-muted">({cal.zodiac(info.yearCanChi.chi)})</span>
              </dd>
              <dt className="text-muted">{t.common.month}</dt>
              <dd className="font-medium">{cal.canChi(info.monthCanChi)}</dd>
              <dt className="text-muted">{t.common.day}</dt>
              <dd className="font-medium">{cal.canChi(info.dayCanChi)}</dd>
              <dt className="text-muted">{t.common.solarTerm}</dt>
              <dd className="font-medium">
                {cal.solarTerm(info.solarTerm)}
                {info.solarTermStart ? (
                  <span className="text-kim">{t.sheet.termStartsToday}</span>
                ) : null}
              </dd>
            </dl>
          </div>

          {almanac ? (
            <div className="border-t border-line px-5 py-3.5">
              <p className="text-sm text-muted">
                <span
                  className={almanac.goodDay ? "font-semibold text-kim" : "font-semibold text-ink"}
                >
                  {almanac.goodDay ? t.sheet.goodDay : t.sheet.badDay}
                </span>{" "}
                {fmt(t.sheet.almanac, { god: cal.god(almanac.god), truc: cal.truc(almanac.truc) })}
              </p>
              <ul className="mt-2.5 grid grid-cols-3 gap-1.5 text-sm">
                {almanac.hours.map((h) => (
                  <li
                    key={h.chi}
                    className="rounded-lg border border-white/5 bg-white/[0.03] px-2 py-1.5 text-center tabular-nums"
                  >
                    <span className="block font-semibold text-ink">{cal.chi(h.chi)}</span>
                    <span className="block text-xs text-muted">{h.range}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {locale === "vi" ? (
            <p className="border-t border-line px-6 py-4 text-center text-[15px] leading-relaxed text-pretty text-muted italic">
              {proverbOf(info.jd)}
            </p>
          ) : null}
        </article>
      </SheetFlip>
    </div>
  );
}
