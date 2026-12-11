// Quy tắc phân quyền sự kiện — hàm thuần để test được không cần DB.

export type FamilyRole = "owner" | "editor" | "viewer";
export type Memberships = ReadonlyMap<string, FamilyRole>;

interface EventScope {
  ownerId: string;
  familyId: string | null;
}

export function canView(event: EventScope, userId: string, roles: Memberships): boolean {
  if (event.familyId) return roles.has(event.familyId);
  return event.ownerId === userId;
}

export function canEdit(event: EventScope, userId: string, roles: Memberships): boolean {
  if (event.familyId) {
    const role = roles.get(event.familyId);
    return role === "owner" || role === "editor";
  }
  return event.ownerId === userId;
}

/** Xóa: người tạo hoặc chủ nhóm gia đình. */
export function canDelete(event: EventScope, userId: string, roles: Memberships): boolean {
  if (event.familyId) {
    const role = roles.get(event.familyId);
    if (role === "owner") return true;
    return event.ownerId === userId && role === "editor";
  }
  return event.ownerId === userId;
}

/** Tạo/chuyển sự kiện vào nhóm gia đình cần quyền owner/editor của nhóm đó. */
export function canWriteToFamily(familyId: string | null | undefined, roles: Memberships): boolean {
  if (!familyId) return true;
  const role = roles.get(familyId);
  return role === "owner" || role === "editor";
}
