import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { getDayInfo, solarToLunar } from "@/core/lunar";
import { toIso } from "@/core/recurrence";
import { AlmanacPanel, activityNames } from "@/components/almanac-panel";
import { getI18n, titleOf } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { parseDayParam } from "@/lib/params";
import { currentUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import {
  birthChi,
  findDays,
  PURPOSES,
  yearNotes,
  type Pick,
  type Purpose,
  type Reason,
} from "@/modules/almanac/find";
import { divinationEnabled } from "@/modules/divination/page-data";
import { listPeople } from "@/modules/people/service";

export const generateMetadata = titleOf("goodDays");

const SPANS = ["30", "90", "180", "365"] as const;
type Span = (typeof SPANS)[number];
const pick = <T extends string>(v: unknown, list: readonly T[], or: T): T =>
  list.includes(v as T) ? (v as T) : or;

const field =
  "mt-1.5 block h-11 w-full rounded-lg border border-line bg-surface px-3 text-base sm:text-sm";
const chip =
  "cursor-pointer rounded-full border border-line px-3.5 py-2 text-sm text-muted transition-colors select-none hover:border-ink/40 has-checked:border-accent/60 has-checked:bg-accent/15 has-checked:font-semibold has-checked:text-accent-ink has-focus-visible:ring-2 has-focus-visible:ring-accent";

export default async function GoodDaysPage({ searchParams }: PageProps<"/good-days">) {
  const user = await currentUser();
  if (!(await divinationEnabled(user.id))) redirect("/divination");
  const { t } = await getI18n();
  const g = t.goodDays;
  const sp = await searchParams;
  const asked = typeof sp.for === "string";
  const purpose: Purpose = pick(sp.for, PURPOSES, "wedding");
  const from = parseDayParam(sp.from, user.today);
  const span: Span = pick(sp.span, SPANS, "90");
  const weekendOnly = sp.weekend === "1";
  const chosen = new Set([sp.who ?? []].flat());

  const people = (await listPeople(user.id)).flatMap((p) => {
    const b = p.deceased || p.deathYear || p.deathDay ? null : birthChi(p);
    return b ? [{ id: p.id, name: p.nickname || p.fullName, full: p.fullName, ...b }] : [];
  });
  const who = people.filter((p) => chosen.has(p.id));
  const picks = asked ? findDays({ from, days: Number(span) + 1, purpose, who, weekendOnly }) : [];
  // Hạn năm tính theo năm âm của từng ngày gợi ý, vì khoảng tìm có thể vắt qua Tết.
  const years = [...new Set(picks.map((p) => solarToLunar(p.solar).year))].sort();
  const notes = years.flatMap((y) => yearNotes(purpose, who, y));

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-2xl font-bold">{g.title}</h1>
      <p className="mb-6 max-w-prose text-sm leading-relaxed text-muted">{g.intro}</p>

      {/* Form GET: kết quả nằm ngay trên địa chỉ, gửi cho người nhà cùng xem được. */}
      <form className="glass space-y-5 rounded-2xl p-5">
        <fieldset>
          <legend className="mb-2.5 text-sm font-semibold">{g.purpose}</legend>
          <div className="flex flex-wrap gap-2">
            {PURPOSES.map((p) => (
              <label key={p} className={chip}>
                <input
                  type="radio"
                  name="for"
                  value={p}
                  defaultChecked={p === purpose}
                  className="sr-only"
                />
                <span className="inline-block first-letter:uppercase">{g.purposes[p]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            {g.from}
            <input
              type="date"
              name="from"
              defaultValue={toIso(from)}
              min="1900-01-01"
              max="2099-12-31"
              className={field}
            />
          </label>
          <label className="text-sm font-semibold">
            {g.span}
            <select name="span" defaultValue={span} className={field}>
              {SPANS.map((s) => (
                <option key={s} value={s}>
                  {g.spans[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
        {people.length ? (
          <fieldset>
            <legend className="text-sm font-semibold">{g.who}</legend>
            <p className="mt-0.5 mb-2.5 text-xs text-muted">{g.whoHint}</p>
            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto p-0.5">
              {people.map((p) => (
                <label key={p.id} className={chip} title={p.full}>
                  <input
                    type="checkbox"
                    name="who"
                    value={p.id}
                    defaultChecked={chosen.has(p.id)}
                    className="sr-only"
                  />
                  {p.name} <span className="opacity-60">{p.year}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              name="weekend"
              value="1"
              defaultChecked={weekendOnly}
              className="size-5 accent-(--accent)"
            />
            {g.weekend}
          </label>
          <button className="btn-primary h-11 rounded-lg px-6 text-sm font-semibold text-white">
            {g.submit}
          </button>
        </div>
      </form>

      {asked ? (
        <section aria-labelledby="picks" className="mt-8">
          <h2 id="picks" className="text-lg font-bold">
            {picks.length
              ? fmt(g.resultsFor, { n: picks.length, purpose: g.purposes[purpose] })
              : g.none}
          </h2>
          {picks.length ? null : <p className="mt-1 text-sm text-muted">{g.noneHint}</p>}
          {notes.length ? (
            <ul className="mt-3 space-y-1 text-sm text-son">
              {notes.map((n) => (
                <li key={`${n.k}-${n.name}-${n.year}`}>
                  {fmt(g.year[n.k], { name: n.name, year: n.year })}
                </li>
              ))}
            </ul>
          ) : null}
          <ol className="mt-4 space-y-3">
            {picks.map((p) => (
              <PickCard key={toIso(p.solar)} pick={p} purpose={purpose} />
            ))}
          </ol>
        </section>
      ) : null}
      <p className="mt-6 max-w-prose text-xs leading-relaxed text-muted">{g.note}</p>
    </div>
  );
}

async function PickCard({ pick: p, purpose }: { pick: Pick; purpose: Purpose }) {
  const { t, cal, locale } = await getI18n();
  const g = t.goodDays;
  const info = getDayInfo(p.solar);
  const iso = toIso(p.solar);
  const star = locale === "zh" || locale === "ja" ? p.day.star.zh : p.day.star.vi;
  const say = async (r: Reason): Promise<string> => {
    if (r.k === "should") return `${g.should}: ${(await activityNames(r.ids)).join(", ")}`;
    if (r.k === "goodDay" || r.k === "badDay") return fmt(g[r.k], { name: cal.god(r.god) });
    if (r.k === "truc") return fmt(r.good ? g.trucGood : g.trucBad, { name: cal.truc(r.truc) });
    if (r.k === "star") return fmt(r.good ? g.starGood : g.starBad, { name: star });
    if (r.k === "match") return fmt(g.match, { name: r.name });
    return g.taboos[r.k];
  };
  const reasons = await Promise.all(
    p.reasons.map(async (r) => ({ good: r.good, text: await say(r) })),
  );
  const title = g.purposes[purpose];
  const href = `/events/new?${new URLSearchParams({
    date: iso,
    title: title[0].toLocaleUpperCase(locale) + title.slice(1),
    kind: "other",
    cal: "solar",
    once: "1",
  })}`;
  return (
    <li className="rounded-2xl border border-line bg-surface p-4 sm:p-5" data-pick={iso}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div>
          <p className="text-lg font-bold">
            {cal.weekdays[info.weekday]}, {cal.solar(p.solar)}
          </p>
          <p className="text-sm text-muted">
            {fmt(g.lunarDay, { lunar: cal.lunar(info.lunar), canchi: cal.canChi(info.dayCanChi) })}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-sm font-semibold",
            p.level === "best"
              ? "bg-kim/15 text-kim"
              : p.level === "good"
                ? "bg-accent/15 text-accent-ink"
                : "border border-line text-muted",
          )}
        >
          {g.levels[p.level]}
        </span>
      </div>
      <ul className="mt-3 space-y-1 text-sm">
        {reasons.map((r) => (
          <li key={r.text} className={cn("flex gap-2", !r.good && "text-muted")}>
            <span aria-hidden className={r.good ? "text-kim" : "text-son"}>
              {r.good ? "+" : "−"}
            </span>
            <span className="inline-block first-letter:uppercase">{r.text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm">
        <span className="text-muted">{g.hours}: </span>
        {p.day.hours.map((h) => `${cal.chi(h.chi)} (${h.range})`).join(", ")}
      </p>
      <details className="group mt-3 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">{g.details}</summary>
        <div className="mt-3 border-t border-line pt-3">
          <AlmanacPanel day={p.day} />
        </div>
      </details>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href={href}
          className="btn-primary inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white"
        >
          <CalendarPlus className="size-4" aria-hidden />
          {g.addEvent}
        </Link>
        <Link
          href={`/calendar?m=${iso.slice(0, 7)}&d=${iso}`}
          className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium hover:border-ink/40"
        >
          {g.viewMonth}
        </Link>
      </div>
    </li>
  );
}
