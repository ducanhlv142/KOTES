import type { Reading } from "@/modules/divination/types";
import { cn } from "@/lib/utils";

const toneCls = { good: "text-kim", bad: "text-son", neutral: "" } as const;

/** Hiển thị kết quả một lần xem (dùng cho cả trang chạy và lịch sử). */
export function ReadingView({ reading }: { reading: Reading }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold">{reading.title}</h2>
        {reading.summary ? (
          <p className="mt-1 whitespace-pre-wrap text-muted">{reading.summary}</p>
        ) : null}
      </div>
      {reading.cards?.length ? (
        <ol className="grid gap-3 sm:grid-cols-2">
          {reading.cards.map((c, i) => (
            <li key={`${c.id}-${i}`} className="rounded-xl bg-ink p-4 text-paper">
              {c.position ? <p className="text-xs opacity-70">{c.position}</p> : null}
              <p className={cn("text-lg font-bold", c.reversed && "italic")}>
                {c.name}
                {c.reversed ? (
                  <span className="text-sm font-normal opacity-80"> (ngược)</span>
                ) : null}
              </p>
              <p className="mt-1 text-sm opacity-90">{c.keywords}</p>
            </li>
          ))}
        </ol>
      ) : null}
      {reading.sections
        .filter(
          (s) =>
            !(
              reading.cards?.length &&
              s.items.length === reading.cards.length &&
              s.heading !== "Quẻ"
            ),
        )
        .map((s) => (
          <section key={s.heading} className="rounded-xl bg-surface p-4">
            <h3 className="mb-2 font-bold">{s.heading}</h3>
            <dl className="divide-y divide-line text-sm">
              {s.items.map((it, i) => (
                <div key={i} className="grid gap-x-3 py-1.5 sm:grid-cols-[11rem_1fr]">
                  {it.label ? <dt className="text-muted">{it.label}</dt> : null}
                  <dd className={cn(!it.label && "sm:col-span-2")}>
                    <span className={cn("font-medium", it.tone && toneCls[it.tone])}>
                      {it.value}
                    </span>
                    {it.note ? <span className="block text-muted">{it.note}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
    </div>
  );
}
