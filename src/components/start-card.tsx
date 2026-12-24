import Link from "next/link";
import type { Route } from "next";
import { Cake, CalendarPlus, Flame, Heart } from "lucide-react";
import type { Messages } from "@/i18n/messages";

/** Người mới, chưa có sự kiện nào: chọn loại ngày để vào thẳng form đã điền sẵn. */
export function StartCard({ t }: { t: Messages }) {
  const kinds = [
    { kind: "memorial", label: t.start.memorial, icon: Flame },
    { kind: "birthday", label: t.start.birthday, icon: Cake },
    { kind: "wedding", label: t.start.wedding, icon: Heart },
    { kind: "other", label: t.start.other, icon: CalendarPlus },
  ];
  return (
    <section className="mb-8 rounded-2xl bg-surface p-5" aria-labelledby="start-title">
      <h2 id="start-title" className="text-lg font-bold">
        {t.start.title}
      </h2>
      <p className="mt-1 text-sm text-muted">{t.start.text}</p>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {kinds.map(({ kind, label, icon: Icon }) => (
          <li key={kind}>
            <Link
              href={`/events/new?kind=${kind}` as Route}
              className="press flex h-full flex-col items-center gap-2 rounded-xl border border-line px-2 py-4 text-center text-sm font-semibold hover:border-accent"
            >
              <Icon className="size-6 text-kim" aria-hidden strokeWidth={1.8} />
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/events/import"
        className="tap mt-4 inline-block text-sm text-muted underline underline-offset-4 hover:text-ink"
      >
        {t.start.importLink}
      </Link>
    </section>
  );
}
