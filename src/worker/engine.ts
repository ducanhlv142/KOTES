// Một nhịp của worker: lên lịch lời nhắc đến hạn → gửi → ghi log; bản tin ngày/tuần.
// Idempotent: khóa duy nhất (rule, user, ngày xảy ra, kênh) chặn tạo trùng;
// mỗi bản ghi được "nhận" bằng cập nhật có điều kiện nên chạy song song nhiều worker cũng không gửi đôi.

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { addDays, fromIso, occurrencesBetween, toIso } from "@/core/recurrence";
import { localDateTime } from "@/core/time/zone";
import { solarToJd, solarToLunar } from "@/core/lunar";
import type { Channel } from "@/modules/events/schema";
import { buildAgenda } from "@/modules/events/agenda";
import { getHolidayPrefs, getMemberships, toAgendaEvent } from "@/modules/events/service";
import { daysUntil, dueReminders, nextRetryAt, type RuleInput } from "@/modules/reminders/schedule";
import { digestMessage, notifyLocale, reminderMessage } from "@/modules/notifications/message";
import { PermanentSendError, send } from "@/modules/notifications/channels";
import { pendingTasksFor } from "@/modules/events/assignments";
import { dueLunarReminders, lunarReminderMessage } from "@/modules/reminders/lunar";
import { isSoundId, type SoundId } from "@/core/sounds";

const LEASE_MS = 10 * 60_000;
const BATCH = 100;

export interface TickResult {
  scheduled: number;
  sent: number;
  failed: number;
  digests: number;
}

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

async function loadRules(): Promise<RuleInput[]> {
  const rules = await db.reminderRule.findMany({
    where: { enabled: true },
    include: {
      event: {
        include: {
          owner: { select: { id: true, timezone: true } },
          family: {
            include: { members: { include: { user: { select: { id: true, timezone: true } } } } },
          },
        },
      },
    },
  });
  return rules.map((r) => {
    const e = r.event;
    // Sự kiện nhóm gia đình: mọi thành viên đều được nhắc.
    const recipients = e.family
      ? e.family.members.map((m) => ({ userId: m.user.id, timezone: m.user.timezone }))
      : [{ userId: e.owner.id, timezone: e.owner.timezone }];
    return {
      ruleId: r.id,
      daysBefore: r.daysBefore,
      timeOfDay: r.timeOfDay,
      channels: JSON.parse(r.channels) as Channel[],
      event: { ...toAgendaEvent(e), id: e.id, title: e.title, kind: e.kind },
      recipients,
    };
  });
}

/** Tạo bản ghi dispatch cho các lời nhắc đến hạn. */
export async function schedule(now: Date): Promise<number> {
  const due = dueReminders(await loadRules(), now);
  let created = 0;
  for (const d of due) {
    // Người dùng đã bấm "Đã chuẩn bị xong" cho lần này thì không nhắc nữa.
    const done = await db.reminderDispatch.findFirst({
      where: {
        userId: d.userId,
        occurrenceDate: d.occurrence.iso,
        status: "done",
        rule: { eventId: d.eventId },
      },
      select: { id: true },
    });
    try {
      await db.reminderDispatch.create({
        data: {
          ruleId: d.ruleId,
          userId: d.userId,
          occurrenceDate: d.occurrence.iso,
          channel: d.channel,
          status: done ? "done" : "pending",
          nextAttemptAt: now,
        },
      });
      if (!done) created++;
    } catch (e) {
      if (!isUniqueViolation(e)) throw e; // đã tạo ở nhịp trước
    }
  }
  return created;
}

/** Gửi các dispatch tới hạn (pending, snoozed hết hạn, hoặc "sending" bị treo quá lease). */
export async function deliver(now: Date): Promise<{ sent: number; failed: number }> {
  const rows = await db.reminderDispatch.findMany({
    where: { status: { in: ["pending", "snoozed", "sending"] }, nextAttemptAt: { lte: now } },
    include: {
      rule: { include: { event: true } },
      user: { select: { id: true, email: true, timezone: true, notifySound: true, locale: true } },
    },
    orderBy: { nextAttemptAt: "asc" },
    take: BATCH,
  });
  let sent = 0;
  let failed = 0;
  for (const d of rows) {
    const claimed = await db.reminderDispatch.updateMany({
      where: { id: d.id, status: d.status, nextAttemptAt: d.nextAttemptAt },
      data: { status: "sending", nextAttemptAt: new Date(now.getTime() + LEASE_MS) },
    });
    if (claimed.count !== 1) continue; // worker khác đã nhận

    const event = d.rule.event;
    const days = daysUntil(d.occurrenceDate, now, d.user.timezone);
    if (days < 0) {
      await db.reminderDispatch.update({
        where: { id: d.id },
        data: { status: "failed", error: "Đã qua ngày" },
      });
      failed++;
      continue;
    }
    const occDate = fromIso(d.occurrenceDate);
    const [occ] = occurrencesBetween(toAgendaEvent(event), occDate, occDate);
    const msg = reminderMessage({
      eventId: event.id,
      title: event.title,
      kind: event.kind,
      date: occDate,
      lunar: occ?.lunar ?? solarToLunar(occDate),
      anniversary: occ?.anniversary ?? null,
      daysUntil: days,
      tasks: event.familyId ? await pendingTasksFor(d.userId, event.id, occDate.year) : [],
      locale: notifyLocale(d.user.locale),
    });
    // Âm thanh: riêng của sự kiện, không có thì theo cài đặt của người nhận.
    msg.sound = soundOf(event.sound) ?? soundOf(d.user.notifySound);

    try {
      await send(
        d.channel as Channel,
        { userId: d.userId, email: d.user.email, dispatchId: d.id },
        msg,
      );
      await db.reminderDispatch.update({
        where: { id: d.id },
        data: {
          status: "sent",
          sentAt: now,
          attempts: d.attempts + 1,
          error: null,
          nextAttemptAt: null,
        },
      });
      sent++;
    } catch (err) {
      const attempts = d.attempts + 1;
      const retryAt = err instanceof PermanentSendError ? null : nextRetryAt(attempts, now);
      await db.reminderDispatch.update({
        where: { id: d.id },
        data: {
          status: retryAt ? "pending" : "failed",
          attempts,
          nextAttemptAt: retryAt,
          error: (err as Error).message.slice(0, 500),
        },
      });
      if (!retryAt) failed++;
    }
  }
  return { sent, failed };
}

/** Bản tin: hằng ngày 07:00, hằng tuần sáng thứ hai 07:00 (giờ địa phương), gửi trong khoảng 07:00–09:59. */
export async function digests(now: Date): Promise<number> {
  const prefs = await db.digestPref.findMany({
    where: { OR: [{ daily: true }, { weekly: true }] },
    include: { user: { select: { id: true, email: true, timezone: true, locale: true } } },
  });
  let count = 0;
  for (const p of prefs) {
    const local = localDateTime(now, p.user.timezone);
    if (local.hour < 7 || local.hour >= 10) continue;
    const today = { year: local.year, month: local.month, day: local.day };
    const isMonday = (solarToJd(today) + 1) % 7 === 1;
    const kinds: ("daily" | "weekly")[] = [];
    if (p.daily) kinds.push("daily");
    if (p.weekly && isMonday) kinds.push("weekly");

    for (const kind of kinds) {
      const periodKey = toIso(today);
      const to = kind === "daily" ? today : addDays(today, 6);
      const channels = JSON.parse(p.channels) as Channel[];
      for (const channel of channels) {
        try {
          await db.digestDispatch.create({
            data: { userId: p.userId, kind, periodKey, channel, status: "sending" },
          });
        } catch (e) {
          if (isUniqueViolation(e)) continue;
          throw e;
        }
        const roles = await getMemberships(p.userId);
        const events = await db.event.findMany({
          where: {
            OR: [{ ownerId: p.userId, familyId: null }, { familyId: { in: [...roles.keys()] } }],
          },
        });
        const items = buildAgenda(events.map(toAgendaEvent), today, to, {
          holidayPrefs: await getHolidayPrefs(p.userId),
        }).filter((i) => i.category !== "monthly");
        const msg = digestMessage(kind, items, periodKey, notifyLocale(p.user.locale));
        const where = {
          userId_kind_periodKey_channel: { userId: p.userId, kind, periodKey, channel },
        };
        if (!msg) {
          await db.digestDispatch.update({ where, data: { status: "skipped" } });
          continue;
        }
        try {
          await send(channel, { userId: p.userId, email: p.user.email }, msg);
          await db.digestDispatch.update({ where, data: { status: "sent" } });
          count++;
        } catch (err) {
          await db.digestDispatch.update({
            where,
            data: { status: "failed", error: (err as Error).message.slice(0, 500) },
          });
        }
      }
    }
  }
  return count;
}

const soundOf = (v: string | null | undefined): SoundId | undefined =>
  isSoundId(v) ? v : undefined;

/** Nhắc mùng 1/Rằm theo cài đặt từng người; mỗi (ngày, số ngày nhắc trước, kênh) gửi một lần. */
export async function lunarReminders(now: Date): Promise<number> {
  const prefs = await db.lunarReminderPref.findMany({
    where: { enabled: true },
    include: {
      user: { select: { id: true, email: true, timezone: true, notifySound: true, locale: true } },
    },
  });
  const byUser = new Map(prefs.map((p) => [p.userId, p]));
  const due = dueLunarReminders(
    prefs.map((p) => ({
      userId: p.userId,
      timezone: p.user.timezone,
      days: JSON.parse(p.days) as number[],
      daysBefore: JSON.parse(p.daysBefore) as number[],
      timeOfDay: p.timeOfDay,
      channels: JSON.parse(p.channels) as Channel[],
    })),
    now,
  );
  let count = 0;
  for (const d of due) {
    const p = byUser.get(d.userId)!;
    const where = {
      userId_kind_periodKey_channel: {
        userId: d.userId,
        kind: "lunar",
        periodKey: d.periodKey,
        channel: d.channel,
      },
    };
    try {
      await db.digestDispatch.create({
        data: {
          userId: d.userId,
          kind: "lunar",
          periodKey: d.periodKey,
          channel: d.channel,
          status: "sending",
        },
      });
    } catch (e) {
      if (isUniqueViolation(e)) continue; // đã gửi ở nhịp trước
      throw e;
    }
    const msg = lunarReminderMessage(
      d.occurrence,
      d.lunar,
      daysUntil(toIso(d.occurrence), now, p.user.timezone),
      notifyLocale(p.user.locale),
    );
    msg.sound = soundOf(p.sound) ?? soundOf(p.user.notifySound);
    try {
      await send(d.channel, { userId: d.userId, email: p.user.email }, msg);
      await db.digestDispatch.update({ where, data: { status: "sent" } });
      count++;
    } catch (err) {
      await db.digestDispatch.update({
        where,
        data: { status: "failed", error: (err as Error).message.slice(0, 500) },
      });
    }
  }
  return count;
}

export async function tick(now = new Date()): Promise<TickResult> {
  const scheduled = await schedule(now);
  const { sent, failed } = await deliver(now);
  const digestCount = await digests(now);
  const lunarCount = await lunarReminders(now);
  return { scheduled, sent: sent + lunarCount, failed, digests: digestCount };
}
