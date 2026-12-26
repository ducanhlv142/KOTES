import Link from "next/link";
import type { MonthCell } from "@/core/calendar/month";
import type { AgendaItem } from "@/modules/events/agenda";
import { lunarShort } from "@/lib/vi";
import { holidayName } from "@/core/i18n";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { Moon, moonPhaseOn } from "@/components/moon";

interface Props {
  weeks: MonthCell[][];
  itemsByIso: Map<string, AgendaItem[]>;
  selectedIso: string;
  todayIso: string;
  /** Ngày đẹp / nên tránh theo lịch vạn niên; trống khi tắt Huyền học. */
  marks?: Map<string, "good" | "bad" | null>;
  hrefFor: (cell: MonthCell) => string;
}

export async function MonthGrid({
  weeks,
  itemsByIso,
  selectedIso,
  todayIso,
  marks,
  hrefFor,
}: Props) {
  const { t, cal, locale } = await getI18n();
  return (
    <table className="w-full table-fixed border-collapse">
      <thead>
        <tr>
          {cal.weekdayShort.map((w, i) => (
            <th
              key={w}
              scope="col"
              className={cn("pb-2 text-xs font-medium text-muted", i === 6 && "text-son")}
            >
              {w}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={week[0].iso}>
            {week.map((cell) => {
              const items = itemsByIso.get(cell.iso) ?? [];
              const events = items.filter((i) => i.source === "event");
              const named = items.filter((i) => i.source === "holiday" && i.category !== "monthly");
              const red = cell.weekday === 0 || items.some((i) => i.category === "public");
              const special = cell.lunar.day === 1 || cell.lunar.day === 15;
              const selected = cell.iso === selectedIso;
              const mark = marks?.get(cell.iso);
              return (
                <td key={cell.iso} className="p-0.5 align-top">
                  <Link
                    href={hrefFor(cell)}
                    scroll={false}
                    aria-current={selected ? "date" : undefined}
                    aria-label={`${fmt(t.calendar.cellLabel, { solar: `${cell.solar.day}/${cell.solar.month}`, lunar: `${cell.lunar.day}/${cell.lunar.month}` })}${items.length ? `, ${fmt(t.calendar.items, { n: items.length })}` : ""}${mark ? `, ${mark === "good" ? t.goodDays.markGood : t.goodDays.markBad}` : ""}`}
                    className={cn(
                      "relative flex h-16 flex-col rounded-md px-1 py-1 sm:px-1.5 md:h-24",
                      cell.inMonth ? "bg-surface" : "opacity-40",
                      selected && "shadow-[0_0_24px_-4px_rgb(115_87_255/0.7)] ring-2 ring-accent",
                      cell.iso === todayIso && !selected && "ring-1 ring-ink/40",
                    )}
                  >
                    <span className="flex flex-col md:flex-row md:items-baseline md:justify-between">
                      <span
                        className={cn(
                          "text-[min(1.125rem,5vw)] leading-none font-bold md:text-xl",
                          red && "text-son",
                        )}
                      >
                        {cell.solar.day}
                      </span>
                      <span
                        className={cn(
                          "text-[11px] leading-none",
                          special ? "font-bold text-kim" : "text-muted",
                        )}
                      >
                        {cell.lunar.day === 15 ? (
                          <Moon
                            phase={moonPhaseOn(cell.solar)}
                            size={18}
                            className="-my-1 mr-0.5 inline-block align-middle"
                          />
                        ) : null}
                        {lunarShort(cell.lunar)}
                      </span>
                    </span>
                    <span className="mt-auto hidden truncate text-[11px] leading-tight text-muted md:block">
                      {events[0]?.title ??
                        (named[0] ? holidayName(locale, named[0].ref, named[0].title) : "")}
                    </span>
                    <span className="mt-auto flex gap-0.5 md:hidden" aria-hidden>
                      {events.slice(0, 3).map((e) => (
                        <span key={e.ref} className="size-1.5 rounded-full bg-son" />
                      ))}
                      {named.length > 0 ? <span className="size-1.5 rounded-full bg-kim" /> : null}
                    </span>
                    {mark ? (
                      <span
                        aria-hidden
                        data-mark={mark}
                        className={cn(
                          "absolute inset-x-1.5 bottom-0 h-[3px] rounded-t-full",
                          mark === "good" ? "bg-kim" : "bg-ink/25",
                        )}
                      />
                    ) : null}
                  </Link>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
