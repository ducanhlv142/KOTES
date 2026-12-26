// Tài khoản khách: tạo, mở lại, chuyển dữ liệu sang tài khoản thật, dọn tài khoản bỏ trống.

import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { isGuestEmail, newGuestEmail } from "@/lib/guest";
import { SESSION_SECONDS } from "@/lib/session-cookie";

export async function createSession(userId: string): Promise<string> {
  const sessionToken = randomUUID();
  await db.session.create({
    data: { sessionToken, userId, expires: new Date(Date.now() + SESSION_SECONDS * 1000) },
  });
  return sessionToken;
}

export async function createGuest(p: { locale: string; timezone: string; name?: string | null }) {
  return db.user.create({
    data: {
      email: newGuestEmail(),
      name: p.name || null,
      locale: p.locale,
      timezone: p.timezone,
    },
    select: { id: true },
  });
}

/** Tài khoản khách còn tồn tại không (id lấy từ cookie đã ký). */
export async function findGuest(id: string | null) {
  if (!id) return null;
  const u = await db.user.findUnique({ where: { id }, select: { id: true, email: true } });
  return u && isGuestEmail(u.email) ? u : null;
}

/**
 * Chuyển toàn bộ dữ liệu của khách vào tài khoản `userId` rồi xóa tài khoản khách.
 * Chỗ hai bên đều có (cài đặt, vai trò trong nhóm) thì giữ của tài khoản thật.
 * Trả về số sự kiện đã chuyển.
 */
export async function mergeGuest(guestId: string, userId: string): Promise<number> {
  if (guestId === userId) return 0;
  return db.$transaction(async (tx) => {
    const [guest, user] = await Promise.all([
      tx.user.findUnique({
        where: { id: guestId },
        include: {
          memberships: true,
          holidayPrefs: true,
          digestPref: true,
          lunarReminder: true,
          divinationProfile: true,
          telegram: true,
        },
      }),
      tx.user.findUnique({
        where: { id: userId },
        include: {
          memberships: true,
          holidayPrefs: true,
          digestPref: true,
          lunarReminder: true,
          divinationProfile: true,
          telegram: true,
          _count: { select: { events: true, people: true } },
        },
      }),
    ]);
    if (!guest || !user || !isGuestEmail(guest.email) || isGuestEmail(user.email)) return 0;
    const own = { where: { userId: guestId }, data: { userId } };

    // Nhóm gia đình trước, để sự kiện của nhóm luôn có người xem được.
    for (const m of guest.memberships) {
      const mine = user.memberships.find((x) => x.familyId === m.familyId);
      if (!mine) await tx.familyMember.update({ where: { id: m.id }, data: { userId } });
      else if (m.role === "owner" && mine.role !== "owner")
        await tx.familyMember.update({ where: { id: mine.id }, data: { role: "owner" } });
    }
    const { count } = await tx.event.updateMany({
      where: { ownerId: guestId },
      data: { ownerId: userId },
    });
    await tx.person.updateMany({ where: { ownerId: guestId }, data: { ownerId: userId } });
    if (guest.treeLook || guest.treeTitle)
      await tx.user.update({
        where: { id: userId },
        data: {
          treeLook: user.treeLook ?? guest.treeLook,
          treeTitle: user.treeTitle ?? guest.treeTitle,
        },
      });
    // Tài khoản AI: mỗi người một hãng đang dùng, nên chỉ chuyển sang khi bên kia chưa nối gì.
    if (!(await tx.aiConnection.count({ where: { userId } })))
      await tx.aiConnection.updateMany(own);
    await tx.assignment.updateMany({
      where: { assigneeId: guestId },
      data: { assigneeId: userId },
    });

    // Lịch sử nhắc của khách: bản ghi trùng khóa với bản của tài khoản thật thì bỏ.
    const sent = await tx.reminderDispatch.findMany({ where: { userId: guestId } });
    for (const d of sent) {
      const dup = await tx.reminderDispatch.findUnique({
        where: {
          ruleId_userId_occurrenceDate_channel: {
            ruleId: d.ruleId,
            userId,
            occurrenceDate: d.occurrenceDate,
            channel: d.channel,
          },
        },
        select: { id: true },
      });
      if (!dup) await tx.reminderDispatch.update({ where: { id: d.id }, data: { userId } });
    }

    await tx.pushSubscription.updateMany(own);
    await tx.icsToken.updateMany(own);
    await tx.apiToken.updateMany(own);
    await tx.devicePushToken.updateMany(own);
    await tx.divinationReading.updateMany(own);
    await tx.aIUsage.updateMany(own);
    for (const h of guest.holidayPrefs)
      if (!user.holidayPrefs.some((x) => x.holidayKey === h.holidayKey))
        await tx.userHolidayPref.create({ data: { ...h, userId } });
    if (guest.digestPref && !user.digestPref)
      await tx.digestPref.update({ where: { userId: guestId }, data: { userId } });
    if (guest.lunarReminder && !user.lunarReminder)
      await tx.lunarReminderPref.update({ where: { userId: guestId }, data: { userId } });
    if (guest.divinationProfile && !user.divinationProfile)
      await tx.divinationProfile.update({ where: { userId: guestId }, data: { userId } });
    if (guest.telegram && !user.telegram)
      await tx.telegramLink.update({ where: { userId: guestId }, data: { userId } });

    // Tài khoản vừa tạo, chưa có gì: lấy luôn tên và cài đặt chung của khách.
    const fresh = user._count.events === 0 && user._count.people === 0;
    await tx.user.update({
      where: { id: userId },
      data: {
        name: user.name ?? guest.name,
        ...(fresh
          ? {
              locale: guest.locale,
              timezone: guest.timezone,
              notifySound: guest.notifySound,
              aiEnabled: guest.aiEnabled,
            }
          : {}),
      },
    });
    await tx.user.delete({ where: { id: guestId } });
    return count;
  });
}

/**
 * Dọn tài khoản khách không còn ai dùng: mở thử rồi bỏ, chưa lưu gì trong `emptyDays` ngày;
 * hoặc mọi phiên đã hết hạn (một năm không mở) và không app, lịch hay nhóm nào còn dùng tới.
 */
export async function cleanupGuests(now = new Date(), emptyDays = 7): Promise<number> {
  const guest = { email: { endsWith: "@guest.kotes.invalid" } };
  const unused = {
    apiTokens: { none: {} },
    icsTokens: { none: {} },
    memberships: { none: {} },
    telegram: { is: null },
  };
  const { count } = await db.user.deleteMany({
    where: {
      ...guest,
      OR: [
        {
          ...unused,
          createdAt: { lt: new Date(now.getTime() - emptyDays * 86_400_000) },
          events: { none: {} },
          people: { none: {} },
          readings: { none: {} },
          divinationProfile: { is: null },
          lunarReminder: { is: null },
        },
        { ...unused, sessions: { none: { expires: { gt: now } } } },
      ],
    },
  });
  return count;
}
