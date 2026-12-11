import Link from "next/link";
import type { AgendaItem } from "@/modules/events/agenda";
import { countdownText, formatLunar, formatSolar, WEEKDAYS } from "@/lib/vi";
import { solarToJd } from "@/core/lunar";
import { cn } from "@/lib/utils";

/** Danh sách sắp tới: cột trái là số ngày còn lại, cột phải là sự kiện. */
export function AgendaList({
  items,
  emptyText,
}: {
  items: AgendaItem[];
  emptyText: React.ReactNode;
}) {
  if (items.length === 0)
    return <div className="text-muted py-8 text-center text-sm">{emptyText}</div>;
  return (
    <ol className="divide-line divide-y">
      {items.map((i) => {
        const weekday = WEEKDAYS[(solarToJd(i.date) + 1) % 7];
        const body = (
          <>
            <div
              className={cn(
                "w-16 shrink-0 text-center",
                i.daysUntil === 0 ? "text-son" : "text-ink",
              )}
            >
              {i.daysUntil <= 2 ? (
                <p className="pt-1 text-sm leading-tight font-bold">{countdownText(i.daysUntil)}</p>
              ) : (
                <>
                  <p className="text-3xl leading-none font-extrabold">{i.daysUntil}</p>
                  <p className="text-muted text-xs">ngày nữa</p>
                </>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {i.title}
                {i.label ? <span className="text-muted font-normal"> — {i.label}</span> : null}
              </p>
              <p className="text-muted text-sm">
                {weekday}, {formatSolar(i.date)},{" "}
                <span className="text-kim">{formatLunar(i.lunar)} âm lịch</span>
                {i.adjusted ? " (đã dời)" : null}
              </p>
            </div>
          </>
        );
        return (
          <li key={`${i.source}-${i.ref}-${i.iso}`}>
            {i.source === "event" ? (
              <Link href={`/events/${i.ref}`} className="hover:bg-paper/60 flex gap-4 py-3">
                {body}
              </Link>
            ) : (
              <div className="flex gap-4 py-3">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
