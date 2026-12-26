import Image from "next/image";
import type { Reading, ReadingItem } from "@/modules/divination/types";
import { cn } from "@/lib/utils";

/** Lá Tarot có tranh Rider–Waite–Smith 1909 (phạm vi công cộng) ở public/tarot. */
const TAROT_ID = /^(major|wands|cups|swords|pentacles)-\d+$/;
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
            <li key={`${c.id}-${i}`} className="mystic flex gap-4 rounded-xl p-4 text-ink">
              {TAROT_ID.test(c.id) ? (
                <Image
                  src={`/tarot/${c.id}.webp`}
                  alt=""
                  width={300}
                  height={527}
                  unoptimized
                  className={cn(
                    "h-auto w-24 shrink-0 self-start rounded-md shadow-lg sm:w-28",
                    c.reversed && "rotate-180",
                  )}
                />
              ) : null}
              <div className="min-w-0">
                {c.position ? <p className="text-xs opacity-70">{c.position}</p> : null}
                <p className={cn("text-lg font-bold", c.reversed && "italic")}>
                  {c.name}
                  {c.reversed ? (
                    <span className="text-sm font-normal opacity-80"> (ngược)</span>
                  ) : null}
                </p>
                <p className="mt-1 text-sm opacity-90">{c.keywords}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {reading.sections
        // Phần chỉ chép lại các lá đã vẽ thành thẻ ở trên thì bỏ, tránh đọc hai lần.
        .filter(
          (s) =>
            !(
              reading.cards?.length === s.items.length &&
              s.items.every((it, i) => it.label === reading.cards![i].position)
            ),
        )
        .map((s) =>
          s.collapsed ? (
            <details key={s.heading} className="rounded-xl bg-surface p-4">
              <summary className="cursor-pointer font-bold">{s.heading}</summary>
              <Items items={s.items} className="mt-2" />
            </details>
          ) : (
            <section key={s.heading} className="rounded-xl bg-surface p-4">
              <h3 className="mb-2 font-bold">{s.heading}</h3>
              <Items items={s.items} />
            </section>
          ),
        )}
    </div>
  );
}

function Items({ items, className }: { items: ReadingItem[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-line text-sm", className)}>
      {items.map((it, i) => (
        <div key={i} className="grid gap-x-3 py-1.5 sm:grid-cols-[11rem_1fr]">
          {it.label ? <dt className="text-muted">{it.label}</dt> : null}
          <dd className={cn(!it.label && "sm:col-span-2")}>
            <span className={cn("font-medium", it.tone && toneCls[it.tone])}>{it.value}</span>
            {it.note ? (
              <span className="mt-0.5 block leading-relaxed whitespace-pre-line text-muted">
                {it.note}
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
