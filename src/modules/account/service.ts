// Tài khoản của chính người dùng: đổi tên, đăng xuất thiết bị khác, xóa hẳn.

import { db } from "@/lib/db";

/**
 * Xóa tài khoản và mọi dữ liệu riêng. Dữ liệu chung của nhóm gia đình thì ở lại với nhóm:
 * chuyển cho chủ nhóm khác, hoặc người sửa được, hoặc thành viên lâu nhất. Nhóm chỉ còn mình
 * người này thì xóa luôn nhóm.
 */
export async function deleteAccount(userId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const mine = await tx.familyMember.findMany({
      where: { userId },
      include: { family: { include: { members: { orderBy: { id: "asc" } } } } },
    });
    for (const m of mine) {
      const others = m.family.members.filter((x) => x.userId !== userId);
      if (!others.length) {
        await tx.family.delete({ where: { id: m.familyId } });
        continue;
      }
      const heir =
        others.find((x) => x.role === "owner") ??
        others.find((x) => x.role === "editor") ??
        others[0];
      if (!others.some((x) => x.role === "owner"))
        await tx.familyMember.update({ where: { id: heir.id }, data: { role: "owner" } });
      const owned = { where: { familyId: m.familyId, ownerId: userId } };
      await tx.event.updateMany({ ...owned, data: { ownerId: heir.userId } });
      await tx.person.updateMany({ ...owned, data: { ownerId: heir.userId } });
    }
    await tx.user.delete({ where: { id: userId } });
  });
}

/** Đăng xuất mọi trình duyệt khác và thu hồi mọi app điện thoại/máy tính. */
export async function signOutOthers(userId: string, currentToken: string | undefined) {
  await db.session.deleteMany({
    where: { userId, ...(currentToken ? { sessionToken: { not: currentToken } } : {}) },
  });
  await db.apiToken.deleteMany({ where: { userId } });
  await db.devicePushToken.deleteMany({ where: { userId } });
}
