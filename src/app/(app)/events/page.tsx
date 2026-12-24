import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { solarToJd } from "@/core/lunar";
import { nextOccurrence } from "@/core/recurrence";
import { currentUser } from "@/lib/session";
import { anniversaryText, kindLabel, recurrenceLabel } from "@/core/i18n";
import { fmt } from "@/i18n/format";
import { listEvents, toAgendaEvent } from "@/modules/events/service";
import { cn } from "@/lib/utils";
import { FilterList } from "@/components/filter-list";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("events");

export default async function EventsPage() {
  const user = await currentUser();
  const { t, cal, locale } = await getI18n();
  const events = await listEvents(user.id);
  const base = solarToJd(user.today);
  const rows = events
    .map((e) => ({ e, next: nextOccurrence(toAgendaEvent(e), user.today) }))
    .sort((a, b) => (a.next?.jd ?? Infinity) - (b.next?.jd ?? Infinity));

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.events.title}</h1>
        <div className="flex items-center gap-2">
          <Link
            href="/events/import"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:border-ink"
          >
            <Upload className="size-4" aria-hidden />
            {t.events.import}
          </Link>
          <Link
            href="/events/new"
            className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            <Plus className="size-4" aria-hidden />
            {t.events.add}
          </Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl bg-surface p-8 text-center">
          <p className="font-semibold">{t.events.emptyTitle}</p>
          <p className="mt-1 text-sm text-muted">{t.events.emptyText}</p>
        </div>
      ) : (
        <FilterList
          labels={{ search: t.events.search, all: t.events.allKinds, empty: t.events.noMatch }}
          kinds={[...new Set(rows.map(({ e }) => e.kind))].map((k) => ({
            value: k,
            label: kindLabel(locale, k),
          }))}
          items={rows.map(({ e, next }) => {
            const days = next ? next.jd - base : null;
            return {
              key: e.id,
              kind: e.kind,
              text: `${e.title} ${e.note ?? ""}`,
              node: (
                <Link
                  href={`/events/${e.id}`}
                  className="flex items-center gap-3 px-3 py-3 hover:bg-paper/60"
                >
                  <div
                    className={cn(
                      "flex w-14 shrink-0 flex-col items-center rounded-lg py-1.5",
                      e.calendar === "lunar" ? "bg-kim-soft text-kim" : "bg-paper text-ink",
                    )}
                  >
                    <span className="text-lg leading-tight font-extrabold tabular-nums">
                      {e.recurrence === "monthly" ? e.day : `${e.day}/${e.month}`}
                    </span>
                    <span className="text-[11px] leading-none font-medium">
                      {e.calendar === "lunar" ? cal.lunarTag : t.common.solar.toLowerCase()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline gap-2">
                      <span className="line-clamp-2 min-w-0 flex-1 font-semibold wrap-anywhere">
                        {e.title}
                        {e.priority >= 2 ? (
                          <span className="ml-2 rounded bg-son-soft px-1.5 py-0.5 text-xs font-semibold text-son">
                            {t.events.important}
                          </span>
                        ) : null}
                      </span>
                      {days !== null ? (
                        <span
                          className={cn(
                            "shrink-0 text-xs tabular-nums sm:hidden",
                            days <= 2 ? "font-semibold text-son" : "text-muted",
                          )}
                        >
                          {cal.countdown(days)}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-sm text-muted">
                      {kindLabel(locale, e.kind)}
                      {e.year ? fmt(t.events.sinceYear, { year: e.year }) : ""},{" "}
                      {recurrenceLabel(locale, e.recurrence).toLowerCase()}
                    </p>
                    {next ? (
                      <p className="text-sm">
                        {fmt(t.events.next, { date: cal.solar(next.date) })}
                        {e.calendar === "solar" ? (
                          <span className="text-kim">, {cal.lunarCompact(next.lunar)}</span>
                        ) : null}
                        {anniversaryText(locale, e.kind, next.anniversary)
                          ? `, ${anniversaryText(locale, e.kind, next.anniversary)?.toLowerCase()}`
                          : ""}
                      </p>
                    ) : (
                      <p className="text-sm text-muted">{t.events.past}</p>
                    )}
                  </div>
                  {days !== null ? (
                    <p
                      className={cn(
                        "hidden shrink-0 text-right text-sm whitespace-nowrap tabular-nums sm:block",
                        days <= 2 ? "font-semibold text-son" : "text-muted",
                      )}
                    >
                      {cal.countdown(days)}
                    </p>
                  ) : null}
                </Link>
              ),
            };
          })}
        />
      )}
    </div>
  );
}
