import { db } from "@/lib/db";
import { forbidden, HttpError } from "@/lib/http";
import { canEdit } from "./access";
import { getEvent, getMemberships } from "./service";

/** Phân công của một lần xảy ra (năm) — gồm việc áp dụng mọi năm (year = null). */
export async function listAssignments(userId: string, eventId: string, year: number) {
  await getEvent(userId, eventId);
  return db.assignment.findMany({
    where: { eventId, OR: [{ year }, { year: null }] },
    include: { assignee: { select: { id: true, name: true, email: true } } },
    orderBy: { task: "asc" },
  });
}

export async function addAssignment(
  userId: string,
  eventId: string,
  assigneeId: string,
  task: string,
  year: number | null,
) {
  const event = await getEvent(userId, eventId);
  if (!event.familyId) throw new HttpError(400, "Chỉ phân công được cho sự kiện của nhóm gia đình");
  if (!canEdit(event, userId, await getMemberships(userId))) throw forbidden();
  const member = await db.familyMember.findUnique({
    where: { familyId_userId: { familyId: event.familyId, userId: assigneeId } },
  });
  if (!member) throw new HttpError(400, "Người được giao không ở trong nhóm");
  return db.assignment.create({ data: { eventId, assigneeId, task, year } });
}

/** Người được giao hoặc người sửa được sự kiện thì đánh dấu xong / xóa được. */
async function loadForChange(userId: string, id: string) {
  const a = await db.assignment.findUnique({ where: { id } });
  if (!a) throw new HttpError(404, "Không tìm thấy việc");
  const event = await getEvent(userId, a.eventId);
  const editor = canEdit(event, userId, await getMemberships(userId));
  return { a, editor };
}

export async function setAssignmentDone(userId: string, id: string, done: boolean) {
  const { a, editor } = await loadForChange(userId, id);
  if (!editor && a.assigneeId !== userId) throw forbidden();
  await db.assignment.update({ where: { id }, data: { done } });
}

export async function deleteAssignment(userId: string, id: string) {
  const { editor } = await loadForChange(userId, id);
  if (!editor) throw forbidden();
  await db.assignment.delete({ where: { id } });
}

/** Việc chưa xong của một người cho một lần xảy ra — đưa vào nội dung lời nhắc. */
export async function pendingTasksFor(
  userId: string,
  eventId: string,
  year: number,
): Promise<string[]> {
  const rows = await db.assignment.findMany({
    where: { eventId, assigneeId: userId, done: false, OR: [{ year }, { year: null }] },
    select: { task: true },
  });
  return rows.map((r) => r.task);
}
