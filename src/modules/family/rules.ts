// Quy tắc nhóm gia đình — hàm thuần.

import type { FamilyRole } from "@/modules/events/access";

export const ROLES: FamilyRole[] = ["owner", "editor", "viewer"];
export const ROLE_LABELS: Record<FamilyRole, string> = {
  owner: "Chủ nhóm",
  editor: "Được sửa",
  viewer: "Chỉ xem",
};
export const INVITE_TTL_DAYS = 7;

export function inviteProblem(
  invite: { expiresAt: Date; email: string | null },
  userEmail: string,
  now = new Date(),
): string | null {
  if (invite.expiresAt.getTime() < now.getTime())
    return "Link mời đã hết hạn. Nhờ chủ nhóm gửi link mới.";
  if (invite.email && invite.email.toLowerCase() !== userEmail.toLowerCase()) {
    return `Link này dành cho ${invite.email}. Hãy đăng nhập bằng email đó.`;
  }
  return null;
}

/** Đổi vai trò hoặc xóa thành viên (newRole = null) — nhóm luôn phải còn ít nhất một chủ nhóm. */
export function membershipChangeProblem(
  members: { userId: string; role: FamilyRole }[],
  targetUserId: string,
  newRole: FamilyRole | null,
): string | null {
  const target = members.find((m) => m.userId === targetUserId);
  if (!target) return "Người này không còn trong nhóm.";
  const owners = members.filter((m) => m.role === "owner").length;
  if (target.role === "owner" && newRole !== "owner" && owners <= 1) {
    return "Nhóm cần ít nhất một chủ nhóm. Hãy giao quyền chủ nhóm cho người khác trước.";
  }
  return null;
}
