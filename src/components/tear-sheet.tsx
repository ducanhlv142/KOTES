import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DayInfo } from "@/core/lunar";
import { anniversaryText, holidayName } from "@/core/i18n";
import { proverbOf } from "@/core/proverbs";
import type { AgendaItem } from "@/modules/events/agenda";
import type { Almanac } from "@/modules/divination/almanac";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { SheetFlip } from "@/components/sheet-flip";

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
  const label = `${cal.weekdays[info.weekday]}, ${cal.solar(info.solar)}`;
  const title = (i: AgendaItem) =>
    i.source === "holiday" ? holidayName(locale, i.ref, i.title) : i.title;

  return (
    <div className="sheet-stack pb-3">
      <SheetFlip jd={info.jd} prevHref={prevHref} nextHref={nextHref}>
        <article
          className="overflow-hidden rounded-xl bg-surface shadow-[0_1px_0_var(--line),0_18px_40px_-24px_rgb(27_40_80/0.5)]"
          aria-label={label}
        >
          <div className="binding h-3" aria-hidden />

          <div className="flex items-center justify-between px-2 pt-2">
            <Link
              href={prevHref}
              className="rounded-full p-2.5 text-muted hover:bg-paper hover:text-ink"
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
              className="rounded-full p-2.5 text-muted hover:bg-paper hover:text-ink"
              aria-label={t.sheet.nextDay}
            >
              <ChevronRight className="size-5" />
            </Link>
          </div>

          <div className={cn("px-6 pb-4 text-center", red ? "text-son" : "text-ink")}>
            <p className="text-[clamp(8rem,40vw,12.5rem)] leading-[0.82] font-extrabold tracking-[-0.07em] tabular-nums">
              {info.solar.day}
            </p>
            <p className="mt-2 text-2xl font-bold">{cal.weekdays[info.weekday]}</p>
            {!isToday ? (
              <Link
                href={todayHref}
                className="mt-1 inline-block text-sm text-muted underline underline-offset-4 hover:text-ink"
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

          <div className="grid grid-cols-[7.5rem_1fr] items-center gap-x-4 px-5 py-5">
            <div
              className={cn(
                "rounded-lg py-3 text-center",
                highlight ? "bg-kim-soft text-kim" : "bg-paper text-ink",
              )}
            >
              <p className="text-6xl leading-none font-extrabold tabular-nums">{info.lunar.day}</p>
              <p className="mt-1.5 text-sm font-semibold first-letter:uppercase">
                {cal.lunarMonth(info.lunar.month, info.lunar.isLeap)}
              </p>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[15px]">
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
              <ul className="mt-1.5 grid grid-cols-3 gap-x-3 gap-y-1 text-sm">
                {almanac.hours.map((h) => (
                  <li key={h.chi} className="tabular-nums">
                    <span className="font-semibold">{cal.chi(h.chi)}</span>{" "}
                    <span className="text-muted">{h.range}</span>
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
