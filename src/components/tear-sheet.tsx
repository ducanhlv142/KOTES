import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DayInfo } from "@/core/lunar";
import type { AgendaItem } from "@/modules/events/agenda";
import { WEEKDAYS, lunarMonthName } from "@/lib/vi";
import { cn } from "@/lib/utils";

interface Props {
  info: DayInfo;
  items: AgendaItem[];
  isToday: boolean;
  prevHref: string;
  nextHref: string;
  todayHref: string;
}

/** Tờ lịch xé: số dương thật lớn ở trên, âm lịch và Can Chi ở dưới đường xé. */
export function TearSheet({ info, items, isToday, prevHref, nextHref, todayHref }: Props) {
  const publicHoliday = items.some((i) => i.category === "public");
  const red = info.weekday === 0 || publicHoliday;
  const highlight = info.lunar.day === 1 || info.lunar.day === 15;

  return (
    <article
      key={info.jd}
      className="sheet-in perforated bg-surface relative overflow-hidden rounded-b-xl pt-5 shadow-[0_1px_0_var(--line),0_12px_30px_-18px_rgb(30_42_74/0.45)]"
      aria-label={`${WEEKDAYS[info.weekday]}, ngày ${info.solar.day} tháng ${info.solar.month} năm ${info.solar.year}`}
    >
      <div className="flex items-center justify-between px-3 pt-2">
        <Link
          href={prevHref}
          className="text-muted hover:bg-paper hover:text-ink rounded-full p-2"
          aria-label="Ngày trước"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <p className="text-muted text-sm font-medium">
          Tháng {info.solar.month}, {info.solar.year}
        </p>
        <Link
          href={nextHref}
          className="text-muted hover:bg-paper hover:text-ink rounded-full p-2"
          aria-label="Ngày sau"
        >
          <ChevronRight className="size-5" />
        </Link>
      </div>

      <div className={cn("px-6 pb-5 text-center", red ? "text-son" : "text-ink")}>
        <p className="text-[clamp(7rem,34vw,11rem)] leading-[0.85] font-extrabold tracking-[-0.06em]">
          {info.solar.day}
        </p>
        <p className="mt-3 text-xl font-bold">{WEEKDAYS[info.weekday]}</p>
        {!isToday ? (
          <Link
            href={todayHref}
            className="text-muted hover:text-ink mt-1 inline-block text-sm underline underline-offset-4"
          >
            Về hôm nay
          </Link>
        ) : null}
      </div>

      <div className="tear-line mx-4" aria-hidden />

      <div className="grid grid-cols-[auto_1fr] gap-x-6 px-6 py-5">
        <div className="text-center">
          <p className="text-muted text-xs">Âm lịch</p>
          <p
            className={cn(
              "text-5xl leading-none font-extrabold",
              highlight ? "text-kim" : "text-ink",
            )}
          >
            {info.lunar.day}
          </p>
          <p className="mt-1 text-sm font-medium first-letter:uppercase">
            {lunarMonthName(info.lunar.month, info.lunar.isLeap)}
          </p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] content-center gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted">Năm</dt>
          <dd className="font-medium">
            {info.yearCanChi.name} <span className="text-muted">({info.zodiac})</span>
          </dd>
          <dt className="text-muted">Tháng</dt>
          <dd className="font-medium">{info.monthCanChi.name}</dd>
          <dt className="text-muted">Ngày</dt>
          <dd className="font-medium">{info.dayCanChi.name}</dd>
          <dt className="text-muted">Tiết</dt>
          <dd className="font-medium">
            {info.solarTerm}
            {info.solarTermStart ? <span className="text-kim">, vào tiết hôm nay</span> : null}
          </dd>
        </dl>
      </div>

      {items.length > 0 ? (
        <ul
          className={cn("border-line border-t px-6 py-4 text-sm", publicHoliday && "bg-son-soft")}
        >
          {items.map((i) => (
            <li key={`${i.source}-${i.ref}`} className="flex items-baseline gap-2 py-0.5">
              <span
                className={cn(
                  "size-2 shrink-0 translate-y-[-1px] rounded-full",
                  i.source === "event" ? "bg-son" : "bg-kim",
                )}
                aria-hidden
              />
              <span className="font-semibold">{i.title}</span>
              {i.label ? <span className="text-muted">{i.label}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
