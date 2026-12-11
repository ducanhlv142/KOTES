import Link from "next/link";
import { Plus } from "lucide-react";
import { solarToJd } from "@/core/lunar";
import { nextOccurrence } from "@/core/recurrence";
import { currentUser } from "@/lib/session";
import {
  countdownText,
  formatLunar,
  formatSolar,
  KIND_LABELS,
  lunarDayName,
  lunarMonthName,
  RECURRENCE_LABELS,
} from "@/lib/vi";
import { anniversaryLabel } from "@/modules/events/agenda";
import { listEvents, toAgendaEvent } from "@/modules/events/service";
import { cn } from "@/lib/utils";

export const metadata = { title: "Sự kiện" };

export default async function EventsPage() {
  const user = await currentUser();
  const events = await listEvents(user.id);
  const base = solarToJd(user.today);
  const rows = events
    .map((e) => ({ e, next: nextOccurrence(toAgendaEvent(e), user.today) }))
    .sort((a, b) => (a.next?.jd ?? Infinity) - (b.next?.jd ?? Infinity));

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sự kiện</h1>
          <p className="text-sm">
            <Link href="/family" className="text-muted underline underline-offset-4 hover:text-ink">
              Gia đình
            </Link>
            {" · "}
            <Link href="/people" className="text-muted underline underline-offset-4 hover:text-ink">
              Gia phả
            </Link>
            {" · "}
            <Link
              href="/events/import"
              className="text-muted underline underline-offset-4 hover:text-ink"
            >
              Nhập từ ảnh/file
            </Link>
          </p>
        </div>
        <Link
          href="/events/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-son px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden />
          Thêm
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl bg-surface p-8 text-center">
          <p className="font-semibold">Chưa có sự kiện nào</p>
          <p className="mt-1 text-sm text-muted">
            Thêm ngày giỗ, sinh nhật hay ngày cưới. KOTES tự tính ngày âm mỗi năm và nhắc bạn trước.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-xl bg-surface">
          {rows.map(({ e, next }) => {
            const origin =
              e.calendar === "lunar"
                ? `${e.recurrence === "monthly" ? `Ngày ${e.day}` : `${lunarDayName(e.day)} ${lunarMonthName(e.month, e.isLeapMonth)}`} âm lịch`
                : e.recurrence === "monthly"
                  ? `Ngày ${e.day} dương lịch`
                  : `${formatSolar({ day: e.day, month: e.month, year: e.year ?? 0 }, false)} dương lịch`;
            const days = next ? next.jd - base : null;
            return (
              <li key={e.id}>
                <Link
                  href={`/events/${e.id}`}
                  className="flex items-center gap-4 px-4 py-3 hover:bg-paper/60"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {e.priority >= 2 ? <span className="text-son">● </span> : null}
                      {e.title}
                    </p>
                    <p className="text-sm text-muted">
                      {KIND_LABELS[e.kind] ?? e.kind}, {origin}
                      {e.year ? ` (${e.year})` : ""},{" "}
                      {RECURRENCE_LABELS[e.recurrence]?.toLowerCase()}
                    </p>
                    {next ? (
                      <p className="text-sm">
                        Lần tới {formatSolar(next.date)}
                        {e.calendar === "solar" ? (
                          <span className="text-kim">, {formatLunar(next.lunar)} âm lịch</span>
                        ) : null}
                        {anniversaryLabel(e.kind, next.anniversary)
                          ? `. ${anniversaryLabel(e.kind, next.anniversary)}`
                          : ""}
                      </p>
                    ) : (
                      <p className="text-sm text-muted">Đã qua</p>
                    )}
                  </div>
                  {days !== null ? (
                    <p
                      className={cn(
                        "w-20 shrink-0 text-right text-sm font-semibold",
                        days === 0 ? "text-son" : "text-ink",
                      )}
                    >
                      {countdownText(days)}
                    </p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
