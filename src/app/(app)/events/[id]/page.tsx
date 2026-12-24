import Link from "next/link";
import { notFound } from "next/navigation";
import { Bell, Pencil } from "lucide-react";
import { HttpError } from "@/lib/http";
import { currentUser } from "@/lib/session";
import { DeleteEventButton } from "@/components/delete-event-button";
import { EventAssist } from "@/components/event-assist";
import { AssignmentPanel } from "@/components/assignment-panel";
import { ShareText } from "@/components/share-text";
import { PushNudge } from "@/components/push-setup";
import { canEdit as canEditEvent } from "@/modules/events/access";
import { getEvent, getMemberships, toAgendaEvent } from "@/modules/events/service";
import { eventToFormValues } from "@/modules/events/form-values";
import { db } from "@/lib/db";
import { env, pushConfigured } from "@/lib/env";
import { displayName } from "@/lib/guest";
import { solarToJd } from "@/core/lunar";
import { addDays, nextOccurrence, type Occurrence } from "@/core/recurrence";
import { anniversaryText, kindLabel, recurrenceLabel } from "@/core/i18n";
import { deleteEventAction } from "../actions";
import { getI18n, titleOf } from "@/i18n/server";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";

export const generateMetadata = titleOf("events");

export default async function EventPage({ params, searchParams }: PageProps<"/events/[id]">) {
  const user = await currentUser();
  const { t, cal, locale } = await getI18n();
  const { id } = await params;
  const { saved } = await searchParams;
  const event = await getEvent(user.id, id).catch((err) => {
    if (err instanceof HttpError && err.status === 404) notFound();
    throw err;
  });
  const canEdit = canEditEvent(event, user.id, await getMemberships(user.id));
  const family = event.familyId
    ? await db.family.findUnique({
        where: { id: event.familyId },
        select: {
          name: true,
          members: { select: { user: { select: { id: true, name: true, email: true } } } },
        },
      })
    : null;

  // Vài lần tới, để biết trước ngày âm rơi vào ngày dương nào những năm sau.
  const spec = toAgendaEvent(event);
  const dates: Occurrence[] = [];
  for (let from = user.today; dates.length < 5;) {
    const o = nextOccurrence(spec, from);
    if (!o) break;
    dates.push(o);
    from = addDays(o.date, 1);
  }
  const next = dates[0];
  const days = next ? next.jd - solarToJd(user.today) : null;
  const longDate = (o: Occurrence) => `${cal.weekdays[(o.jd + 1) % 7]}, ${cal.solar(o.date)}`;
  const label = next ? anniversaryText(locale, event.kind, next.anniversary) : null;

  const { reminders, channels } = eventToFormValues(event);
  const remindText = (n: number) =>
    n === 0
      ? t.form.onDay
      : n % 7 === 0 && n < 30
        ? fmt(t.form.remindWeeks, { n: n / 7 })
        : fmt(t.form.remindDays, { n });

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex items-center justify-between gap-3">
        <Link href="/events" className="tap text-sm text-muted hover:text-ink">
          {t.events.back}
        </Link>
        <div className="flex items-center gap-2">
          {next ? (
            <ShareText
              label={t.event.share}
              copied={t.event.copied}
              text={`${event.title}: ${longDate(next)} (${cal.lunarLabeled(next.lunar)})${label ? `. ${label}` : ""}`}
            />
          ) : null}
          {canEdit ? (
            <Link
              href={`/events/${event.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:border-ink"
            >
              <Pencil className="size-4" aria-hidden />
              {t.event.edit}
            </Link>
          ) : null}
        </div>
      </div>

      {saved ? (
        <p role="status" className="mt-4 rounded-lg bg-kim-soft p-3 text-sm">
          {t.events.saved}
        </p>
      ) : null}

      <section className="mt-4 rounded-2xl bg-surface p-6 text-center">
        <h1 className="text-2xl font-bold wrap-anywhere">{event.title}</h1>
        <p className="mt-1 text-sm text-muted">
          {[
            kindLabel(locale, event.kind),
            recurrenceLabel(locale, event.recurrence),
            family ? fmt(t.event.shared, { name: family.name }) : null,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
        {next && days !== null ? (
          <>
            <p
              className={cn(
                "mt-5 text-4xl font-extrabold tracking-tight first-letter:uppercase",
                days <= 2 ? "text-son" : "text-ink",
              )}
            >
              {cal.countdown(days)}
            </p>
            <p className="mt-3 text-lg font-semibold">{longDate(next)}</p>
            <p className="text-kim">{cal.lunarLabeled(next.lunar)}</p>
            {label ? <p className="mt-1 font-medium">{label}</p> : null}
          </>
        ) : (
          <p className="mt-5 text-muted">{t.form.passed}</p>
        )}
      </section>

      {saved && pushConfigured ? (
        <div className="mt-5">
          <PushNudge vapidPublicKey={env.VAPID_PUBLIC_KEY!} />
        </div>
      ) : null}

      <section className="mt-5 rounded-xl bg-surface p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <Bell className="size-4 text-kim" aria-hidden />
          {t.event.reminders}
        </h2>
        {reminders.length ? (
          <>
            <ul className="mt-3 flex flex-wrap gap-2 text-sm">
              {reminders.map((r) => (
                <li
                  key={`${r.daysBefore}-${r.time}`}
                  className="rounded-full border border-line px-3 py-1"
                >
                  {remindText(r.daysBefore)} {fmt(t.event.remindAt, { time: r.time })}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-muted">{channels.map((c) => t.form[c]).join(", ")}</p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted">{t.event.noReminders}</p>
        )}
      </section>

      {event.note ? (
        <section className="mt-5 rounded-xl bg-surface p-5">
          <h2 className="font-semibold">{t.event.note}</h2>
          <p className="mt-2 text-[15px] wrap-anywhere whitespace-pre-wrap">{event.note}</p>
        </section>
      ) : null}

      {dates.length > 1 ? (
        <section className="mt-5 rounded-xl bg-surface p-5">
          <h2 className="font-semibold">{t.event.years}</h2>
          <ol className="mt-2 divide-y divide-line text-[15px]">
            {dates.slice(1).map((o) => (
              <li
                key={o.iso}
                className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 tabular-nums"
              >
                <span>{longDate(o)}</span>
                <span className="text-sm text-muted">
                  <span className="text-kim">{cal.lunarCompact(o.lunar)}</span>
                  {anniversaryText(locale, event.kind, o.anniversary)
                    ? `, ${anniversaryText(locale, event.kind, o.anniversary)!.toLowerCase()}`
                    : null}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {family && next ? (
        <div className="mt-8">
          <AssignmentPanel
            eventId={event.id}
            year={next.date.year}
            me={user.id}
            canEdit={canEdit}
            members={family.members.map((m) => ({
              id: m.user.id,
              name: displayName(m.user, t.guest.name),
            }))}
          />
        </div>
      ) : null}
      <div className="mt-8">
        <EventAssist eventId={event.id} year={next?.date.year ?? null} ai={user.ai} />
      </div>

      {canEdit ? (
        <div className="mt-10 border-t border-line pt-6">
          <DeleteEventButton action={deleteEventAction.bind(null, event.id)} title={event.title} />
        </div>
      ) : (
        <p className="mt-8 text-sm text-muted">{t.event.viewOnly}</p>
      )}
    </div>
  );
}
