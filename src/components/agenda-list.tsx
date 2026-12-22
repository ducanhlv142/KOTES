import Link from "next/link";
import type { AgendaItem } from "@/modules/events/agenda";
import { anniversaryText, holidayName } from "@/core/i18n";
import { getI18n } from "@/i18n/server";
import { solarToJd } from "@/core/lunar";
import { cn } from "@/lib/utils";

/** Mẫu chấm theo loại: giỗ màu mực, sinh nhật/cưới màu son, lễ Tết màu kim. */
function kindTone(i: AgendaItem): string {
  if (i.source === "holiday") return "bg-kim";
  if (i.kind === "memorial") return "bg-ink";
  if (i.kind === "birthday" || i.kind === "wedding" || i.kind === "anniversary") return "bg-son";
  return "bg-muted";
}

/** Danh sách sắp tới, chia theo tháng dương: ô ngày bên trái, đếm ngược bên phải. */
export async function AgendaList({
  items,
  emptyText,
}: {
  items: AgendaItem[];
  emptyText: React.ReactNode;
}) {
  const { cal, locale, t } = await getI18n();
  if (items.length === 0)
    return (
      <div className="rounded-xl border border-dashed border-line px-6 py-10 text-center text-[15px] text-muted">
        {emptyText}
      </div>
    );

  const groups: { key: string; title: string; items: AgendaItem[] }[] = [];
  for (const i of items) {
    const key = `${i.date.year}-${i.date.month}`;
    const last = groups.at(-1);
    if (last?.key === key) last.items.push(i);
    else groups.push({ key, title: cal.monthTitle(i.date.year, i.date.month), items: [i] });
  }

  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.key} aria-label={g.title}>
          <h3 className="mb-2 text-sm font-semibold text-muted">{g.title}</h3>
          <ol className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
            {g.items.map((i) => {
              const weekdayIdx = (solarToJd(i.date) + 1) % 7; // 0 = Chủ nhật
              const sunday = weekdayIdx === 0;
              const red = sunday || i.category === "public";
              const body = (
                <>
                  <div
                    className={cn(
                      "flex w-12 shrink-0 flex-col items-center rounded-lg py-1.5",
                      i.daysUntil === 0 ? "btn-primary text-white" : "bg-paper",
                      i.daysUntil !== 0 && (red ? "text-son" : "text-ink"),
                    )}
                  >
                    <span className="text-[11px] leading-none font-medium opacity-80">
                      {cal.weekdayShort[(weekdayIdx + 6) % 7]}
                    </span>
                    <span className="text-xl leading-tight font-extrabold tabular-nums">
                      {i.date.day}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-start gap-2 leading-snug font-semibold">
                      <span
                        className={cn("mt-[0.45em] size-2 shrink-0 rounded-full", kindTone(i))}
                        aria-hidden
                      />
                      <span className="line-clamp-2 min-w-0 wrap-anywhere">
                        {i.source === "holiday" ? holidayName(locale, i.ref, i.title) : i.title}
                      </span>
                    </p>
                    <p className="mt-0.5 text-sm text-muted">
                      <span className="text-kim">{cal.lunarCompact(i.lunar)}</span>
                      {anniversaryText(locale, i.kind, i.anniversary)
                        ? `, ${anniversaryText(locale, i.kind, i.anniversary)!.toLowerCase()}`
                        : null}
                      {i.adjusted ? t.agenda.adjusted : null}
                    </p>
                  </div>
                  <p
                    className={cn(
                      "shrink-0 text-right text-sm tabular-nums",
                      i.daysUntil <= 2 ? "font-semibold text-son" : "text-muted",
                    )}
                  >
                    {cal.countdown(i.daysUntil)}
                  </p>
                </>
              );
              return (
                <li key={`${i.source}-${i.ref}-${i.iso}`}>
                  {i.source === "event" ? (
                    <Link
                      href={`/events/${i.ref}`}
                      className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-paper/70"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 px-3 py-2.5">{body}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
