import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { HttpError, forbidden, notFound } from "@/lib/http";
import type { FamilyRole } from "@/modules/events/access";
import { INVITE_TTL_DAYS, inviteProblem, membershipChangeProblem } from "./rules";

async function roleIn(familyId: string, userId: string): Promise<FamilyRole | null> {
  const m = await db.familyMember.findUnique({ where: { familyId_userId: { familyId, userId } } });
  return (m?.role as FamilyRole) ?? null;
}

async function requireRole(familyId: string, userId: string, allowed: FamilyRole[]) {
  const role = await roleIn(familyId, userId);
  if (!role) throw notFound("Không tìm thấy nhóm");
  if (!allowed.includes(role)) throw forbidden("Chỉ chủ nhóm làm được việc này");
  return role;
}

export async function listFamilies(userId: string) {
  return db.family.findMany({
    where: { members: { some: { userId } } },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { role: "asc" },
      },
      invites: { where: { expiresAt: { gt: new Date() } }, orderBy: { expiresAt: "desc" } },
      _count: { select: { events: true, people: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function createFamily(userId: string, name: string) {
  return db.family.create({ data: { name, members: { create: { userId, role: "owner" } } } });
}

export async function renameFamily(userId: string, familyId: string, name: string) {
  await requireRole(familyId, userId, ["owner"]);
  await db.family.update({ where: { id: familyId }, data: { name } });
}

export async function deleteFamily(userId: string, familyId: string) {
  await requireRole(familyId, userId, ["owner"]);
  await db.family.delete({ where: { id: familyId } });
}

export async function createInvite(
  userId: string,
  familyId: string,
  role: FamilyRole,
  email: string | null,
) {
  await requireRole(familyId, userId, ["owner"]);
  if (role === "owner")
    throw new HttpError(400, "Mời làm thành viên trước, sau đó mới giao quyền chủ nhóm.");
  return db.familyInvite.create({
    data: {
      familyId,
      role,
      email: email?.toLowerCase() || null,
      token: randomBytes(18).toString("base64url"),
      expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000),
    },
    include: { family: { select: { name: true } } },
  });
}

export async function revokeInvite(userId: string, inviteId: string) {
  const inv = await db.familyInvite.findUnique({ where: { id: inviteId } });
  if (!inv) return;
  await requireRole(inv.familyId, userId, ["owner"]);
  await db.familyInvite.delete({ where: { id: inviteId } });
}

export async function getInvite(token: string) {
  return db.familyInvite.findUnique({
    where: { token },
    include: { family: { select: { id: true, name: true } } },
  });
}

export async function acceptInvite(userId: string, token: string) {
  const [inv, user] = await Promise.all([
    getInvite(token),
    db.user.findUnique({ where: { id: userId } }),
  ]);
  if (!inv || !user) throw notFound("Link mời không còn hiệu lực");
  const problem = inviteProblem(inv, user.email);
  if (problem) throw new HttpError(400, problem);
  const existing = await roleIn(inv.familyId, userId);
  if (!existing)
    await db.familyMember.create({ data: { familyId: inv.familyId, userId, role: inv.role } });
  // Link gửi đích danh qua email thì dùng một lần; link chung dùng tới khi hết hạn.
  if (inv.email) await db.familyInvite.delete({ where: { id: inv.id } });
  return inv.family;
}

async function members(familyId: string) {
  return (await db.familyMember.findMany({ where: { familyId } })).map((m) => ({
    userId: m.userId,
    role: m.role as FamilyRole,
  }));
}

export async function changeRole(
  userId: string,
  familyId: string,
  targetUserId: string,
  role: FamilyRole,
) {
  await requireRole(familyId, userId, ["owner"]);
  const problem = membershipChangeProblem(await members(familyId), targetUserId, role);
  if (problem) throw new HttpError(400, problem);
  await db.familyMember.update({
    where: { familyId_userId: { familyId, userId: targetUserId } },
    data: { role },
  });
}

/** Chủ nhóm xóa người khác, hoặc tự rời nhóm. */
export async function removeMember(userId: string, familyId: string, targetUserId: string) {
  if (targetUserId !== userId) await requireRole(familyId, userId, ["owner"]);
  else if (!(await roleIn(familyId, userId))) throw notFound("Không tìm thấy nhóm");
  const problem = membershipChangeProblem(await members(familyId), targetUserId, null);
  if (problem) throw new HttpError(400, problem);
  await db.familyMember.delete({ where: { familyId_userId: { familyId, userId: targetUserId } } });
}
