// Truy cập DB cho sự kiện. Mọi hàm nhận userId và tự kiểm tra quyền.

import type { Event, ReminderRule } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { forbidden, notFound } from "@/lib/http";
import type { SolarDate } from "@/core/lunar";
import {
  canDelete,
  canEdit,
  canView,
  canWriteToFamily,
  type FamilyRole,
  type Memberships,
} from "./access";
import { buildAgenda, type AgendaEvent } from "./agenda";
import {
  DEFAULT_REMINDERS,
  eventInputSchema,
  type EventInput,
  type ReminderRuleInput,
} from "./schema";

export type EventWithRules = Event & { rules: ReminderRule[] };

export async function getMemberships(userId: string): Promise<Memberships> {
  const rows = await db.familyMember.findMany({
    where: { userId },
    select: { familyId: true, role: true },
  });
  return new Map(rows.map((r) => [r.familyId, r.role as FamilyRole]));
}

function visibleWhere(userId: string, roles: Memberships) {
  return {
    OR: [{ ownerId: userId, familyId: null }, { familyId: { in: [...roles.keys()] } }],
  };
}

function rulesData(rules: ReminderRuleInput[]) {
  return rules.map((r) => ({
    daysBefore: r.daysBefore,
    timeOfDay: r.timeOfDay,
    channels: JSON.stringify(r.channels),
    enabled: r.enabled,
  }));
}

function eventData(input: EventInput) {
  return {
    title: input.title,
    kind: input.kind,
    calendar: input.calendar,
    day: input.day,
    month: input.month,
    year: input.year ?? null,
    isLeapMonth: input.isLeapMonth,
    recurrence: input.recurrence,
    leapMonthPolicy: input.leapMonthPolicy,
    day30Policy: input.day30Policy,
    feb29Policy: input.feb29Policy,
    note: input.note ?? null,
    color: input.color ?? null,
    icon: input.icon ?? null,
    priority: input.priority,
    familyId: input.familyId ?? null,
    personId: input.personId ?? null,
    sound: input.sound ?? null,
  };
}

/** Bản ghi DB → dạng input (để gộp PATCH rồi validate lại). */
export function toInput(e: EventWithRules): Record<string, unknown> {
  return {
    ...eventData(e as unknown as EventInput),
    reminders: e.rules.map((r) => ({
      daysBefore: r.daysBefore,
      timeOfDay: r.timeOfDay,
      channels: JSON.parse(r.channels) as string[],
      enabled: r.enabled,
    })),
  };
}

export function toAgendaEvent(e: Event): AgendaEvent {
  return {
    id: e.id,
    title: e.title,
    kind: e.kind,
    familyId: e.familyId,
    color: e.color,
    icon: e.icon,
    priority: e.priority,
    calendar: e.calendar as AgendaEvent["calendar"],
    day: e.day,
    month: e.month,
    year: e.year,
    isLeapMonth: e.isLeapMonth,
    recurrence: e.recurrence as AgendaEvent["recurrence"],
    leapMonthPolicy: e.leapMonthPolicy as AgendaEvent["leapMonthPolicy"],
    day30Policy: e.day30Policy as AgendaEvent["day30Policy"],
    feb29Policy: e.feb29Policy as AgendaEvent["feb29Policy"],
  };
}

async function assertPerson(
  personId: string | null | undefined,
  userId: string,
  roles: Memberships,
) {
  if (!personId) return;
  const p = await db.person.findUnique({
    where: { id: personId },
    select: { ownerId: true, familyId: true },
  });
  const ok = p && (p.familyId ? roles.has(p.familyId) : p.ownerId === userId);
  if (!ok) throw notFound("Không tìm thấy người liên quan");
}

export async function listEvents(userId: string): Promise<EventWithRules[]> {
  const roles = await getMemberships(userId);
  return db.event.findMany({
    where: visibleWhere(userId, roles),
    include: { rules: true },
    orderBy: [{ month: "asc" }, { day: "asc" }],
  });
}

export async function countVisibleEvents(userId: string): Promise<number> {
  return db.event.count({ where: visibleWhere(userId, await getMemberships(userId)) });
}

async function loadVisible(userId: string, id: string) {
  const roles = await getMemberships(userId);
  const event = await db.event.findUnique({ where: { id }, include: { rules: true } });
  // Không lộ sự tồn tại của sự kiện người khác: trả 404 thay vì 403.
  if (!event || !canView(event, userId, roles)) throw notFound("Không tìm thấy sự kiện");
  return { event, roles };
}

export async function getEvent(userId: string, id: string): Promise<EventWithRules> {
  return (await loadVisible(userId, id)).event;
}

export async function createEvent(userId: string, input: EventInput): Promise<EventWithRules> {
  const roles = await getMemberships(userId);
  if (!canWriteToFamily(input.familyId, roles)) throw forbidden("Không có quyền thêm vào nhóm này");
  await assertPerson(input.personId, userId, roles);
  return db.event.create({
    data: {
      ...eventData(input),
      ownerId: userId,
      rules: { create: rulesData(input.reminders ?? DEFAULT_REMINDERS) },
    },
    include: { rules: true },
  });
}

export async function updateEvent(
  userId: string,
  id: string,
  patch: Record<string, unknown>,
): Promise<EventWithRules> {
  const { event, roles } = await loadVisible(userId, id);
  if (!canEdit(event, userId, roles)) throw forbidden("Không có quyền sửa sự kiện này");
  const input = eventInputSchema.parse({ ...toInput(event), ...patch });
  if (input.familyId !== event.familyId && !canWriteToFamily(input.familyId, roles)) {
    throw forbidden("Không có quyền chuyển sang nhóm này");
  }
  if (input.personId !== event.personId) await assertPerson(input.personId, userId, roles);

  const replaceRules = "reminders" in patch;
  return db.$transaction(async (tx) => {
    if (replaceRules) await tx.reminderRule.deleteMany({ where: { eventId: id } });
    return tx.event.update({
      where: { id },
      data: {
        ...eventData(input),
        ...(replaceRules ? { rules: { create: rulesData(input.reminders ?? []) } } : {}),
      },
      include: { rules: true },
    });
  });
}

export async function deleteEvent(userId: string, id: string): Promise<void> {
  const { event, roles } = await loadVisible(userId, id);
  if (!canDelete(event, userId, roles)) throw forbidden("Không có quyền xóa sự kiện này");
  await db.event.delete({ where: { id } });
}

export async function getHolidayPrefs(userId: string): Promise<Record<string, boolean>> {
  const rows = await db.userHolidayPref.findMany({ where: { userId } });
  return Object.fromEntries(rows.map((r) => [r.holidayKey, r.enabled]));
}

export async function setHolidayPref(userId: string, holidayKey: string, enabled: boolean) {
  await db.userHolidayPref.upsert({
    where: { userId_holidayKey: { userId, holidayKey } },
    create: { userId, holidayKey, enabled },
    update: { enabled },
  });
}

export async function getAgenda(
  userId: string,
  from: SolarDate,
  to: SolarDate,
  opts: { holidays?: boolean } = {},
) {
  const roles = await getMemberships(userId);
  const [events, holidayPrefs] = await Promise.all([
    db.event.findMany({ where: visibleWhere(userId, roles) }),
    getHolidayPrefs(userId),
  ]);
  return buildAgenda(events.map(toAgendaEvent), from, to, { ...opts, holidayPrefs });
}
