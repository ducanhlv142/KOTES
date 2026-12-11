import Link from "next/link";
import type { MonthCell } from "@/core/calendar/month";
import type { AgendaItem } from "@/modules/events/agenda";
import { WEEKDAY_SHORT, lunarShort } from "@/lib/vi";
import { cn } from "@/lib/utils";

interface Props {
  weeks: MonthCell[][];
  itemsByIso: Map<string, AgendaItem[]>;
  selectedIso: string;
  todayIso: string;
  hrefFor: (cell: MonthCell) => string;
}

export function MonthGrid({ weeks, itemsByIso, selectedIso, todayIso, hrefFor }: Props) {
  return (
    <table className="w-full table-fixed border-collapse">
      <thead>
        <tr>
          {WEEKDAY_SHORT.map((w, i) => (
            <th
              key={w}
              scope="col"
              className={cn("text-muted pb-2 text-xs font-medium", i === 6 && "text-son")}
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
              return (
                <td key={cell.iso} className="p-0.5 align-top">
                  <Link
                    href={hrefFor(cell)}
                    scroll={false}
                    aria-current={selected ? "date" : undefined}
                    aria-label={`${cell.solar.day}/${cell.solar.month}, âm ${cell.lunar.day}/${cell.lunar.month}${items.length ? `, ${items.length} mục` : ""}`}
                    className={cn(
                      "flex h-16 flex-col rounded-md px-1.5 py-1 md:h-24",
                      cell.inMonth ? "bg-surface" : "opacity-40",
                      selected && "ring-son ring-2",
                      cell.iso === todayIso && !selected && "ring-ink/40 ring-1",
                    )}
                  >
                    <span className="flex flex-col md:flex-row md:items-baseline md:justify-between">
                      <span
                        className={cn(
                          "text-lg leading-none font-bold md:text-xl",
                          red && "text-son",
                        )}
                      >
                        {cell.solar.day}
                      </span>
                      <span
                        className={cn(
                          "text-[11px] leading-none",
                          special ? "text-kim font-bold" : "text-muted",
                        )}
                      >
                        {lunarShort(cell.lunar)}
                      </span>
                    </span>
                    <span className="text-muted mt-auto hidden truncate text-[11px] leading-tight md:block">
                      {events[0]?.title ?? named[0]?.title ?? ""}
                    </span>
                    <span className="mt-auto flex gap-0.5 md:hidden" aria-hidden>
                      {events.slice(0, 3).map((e) => (
                        <span key={e.ref} className="bg-son size-1.5 rounded-full" />
                      ))}
                      {named.length > 0 ? <span className="bg-kim size-1.5 rounded-full" /> : null}
                    </span>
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
