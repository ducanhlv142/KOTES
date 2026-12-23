// Lời nhắc sắp tới của một người (đọc CSDL); cách tính ở upcoming-plan.ts.

import { db } from "@/lib/db";
import { addDays, toIso } from "@/core/recurrence";
import { isSoundId } from "@/core/sounds";
import type { Channel } from "@/modules/events/schema";
import { listEvents, toAgendaEvent } from "@/modules/events/service";
import { notifyLocale } from "@/modules/notifications/message";
import { getNotifyPrefs } from "./prefs";
import { planUpcoming, type UpcomingReminder } from "./upcoming-plan";

export async function upcomingReminders(
  userId: string,
  opts: { days: number; limit: number; now?: Date },
): Promise<UpcomingReminder[]> {
  const now = opts.now ?? new Date();
  const [user, events, prefs, done] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { timezone: true, locale: true },
    }),
    listEvents(userId),
    getNotifyPrefs(userId),
    db.reminderDispatch.findMany({
      where: { userId, status: "done", occurrenceDate: { gte: toIso(addDays(todayOf(now), -1)) } },
      select: { occurrenceDate: true, rule: { select: { eventId: true } } },
    }),
  ]);
  return planUpcoming({
    rules: events.flatMap((e) =>
      e.rules
        .filter((r) => r.enabled)
        .map((r) => ({
          ruleId: r.id,
          daysBefore: r.daysBefore,
          timeOfDay: r.timeOfDay,
          channels: JSON.parse(r.channels) as Channel[],
          event: { ...toAgendaEvent(e), id: e.id, title: e.title, kind: e.kind },
          sound: isSoundId(e.sound) ? e.sound : null,
        })),
    ),
    lunar: prefs.lunar,
    sound: prefs.sound,
    timezone: user.timezone,
    locale: notifyLocale(user.locale),
    now,
    days: opts.days,
    limit: opts.limit,
    done: new Set(done.map((d) => `${d.rule.eventId}|${d.occurrenceDate}`)),
  });
}

const todayOf = (d: Date) => ({
  year: d.getUTCFullYear(),
  month: d.getUTCMonth() + 1,
  day: d.getUTCDate(),
});
