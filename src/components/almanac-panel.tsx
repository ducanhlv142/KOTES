// Ngày này nên làm gì, nên tránh gì: dùng ở lịch tháng và trang Ngày tốt.

import { CHI } from "@/core/lunar";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { ACTIVITIES, clashYears, type AlmanacDay } from "@/modules/almanac/day";

export async function activityNames(ids: number[]): Promise<string[]> {
  const { locale } = await getI18n();
  return ids.map((i) => ACTIVITIES[i][locale]);
}

export async function AlmanacPanel({ day, limit = 12 }: { day: AlmanacDay; limit?: number }) {
  const { t, cal, locale } = await getI18n();
  const g = t.goodDays;
  const star = locale === "zh" || locale === "ja" ? day.star.zh : day.star.vi;
  const facts: [string, boolean][] = [
    [fmt(day.goodDay ? g.goodDay : g.badDay, { name: cal.god(day.god) }), day.goodDay],
    ...(day.trucTone === "neutral"
      ? []
      : ([
          [
            fmt(day.trucTone === "good" ? g.trucGood : g.trucBad, { name: cal.truc(day.truc) }),
            day.trucTone === "good",
          ],
        ] as [string, boolean][])),
    [fmt(day.star.good ? g.starGood : g.starBad, { name: star }), day.star.good],
    ...day.taboos.map((k): [string, boolean] => [g.taboos[k], false]),
  ];
  const should = await activityNames(day.should);
  const avoid = await activityNames(day.avoid);
  return (
    <div className="space-y-3.5 text-sm">
      <ul className="flex flex-wrap gap-1.5">
        {facts.map(([text, good]) => (
          <li
            key={text}
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs leading-snug first-letter:uppercase",
              good ? "border-kim/40 text-kim" : "border-line text-muted",
            )}
          >
            {text}
          </li>
        ))}
      </ul>
      {day.allBad ? <p className="leading-relaxed text-son">{g.allBad}</p> : null}
      <WorkList title={g.should} items={should} limit={limit} empty={g.nothing} tone="good" />
      <WorkList title={g.avoid} items={avoid} limit={limit} empty={g.nothing} tone="bad" />
      {day.othersBad && should.length ? (
        <p className="text-xs leading-relaxed text-muted">{g.othersBad}</p>
      ) : null}
      <p>
        <span className="text-muted">{g.clash}: </span>
        {fmt(g.clashOf, {
          chi: cal.chi(CHI[day.clash]),
          years: clashYears(day.clash, day.solar.year).slice(0, 4).join(", "),
        })}
      </p>
    </div>
  );
}

function WorkList({
  title,
  items,
  limit,
  empty,
  tone,
}: {
  title: string;
  items: string[];
  limit: number;
  empty: string;
  tone: "good" | "bad";
}) {
  const rest = items.slice(limit);
  return (
    <div>
      <p className={cn("font-semibold", tone === "good" ? "text-kim" : "text-son")}>{title}</p>
      {items.length ? (
        <div className="mt-0.5 leading-relaxed first-letter:uppercase">
          {items.slice(0, limit).join("; ")}
          {rest.length ? (
            <details className="group inline">
              <summary className="ml-1 inline cursor-pointer list-none text-muted underline underline-offset-4 group-open:hidden">
                +{rest.length}
              </summary>
              ; {rest.join("; ")}
            </details>
          ) : null}
        </div>
      ) : (
        <p className="mt-0.5 text-muted">{empty}</p>
      )}
    </div>
  );
}
