import { db } from "@/lib/db";
import { forbidden, HttpError, notFound } from "@/lib/http";
import { canWriteToFamily, type Memberships } from "@/modules/events/access";
import { getMemberships } from "@/modules/events/service";
import { DEFAULT_REMINDERS } from "@/modules/events/schema";
import { displayName, personEvents } from "./derive";
import { hasCycle, parentSlot } from "./kinship";
import { asLook, type TreeLook } from "./looks";
import type { PersonInput } from "./schema";

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

function visible(userId: string, roles: Memberships) {
  return { OR: [{ ownerId: userId, familyId: null }, { familyId: { in: [...roles.keys()] } }] };
}

export async function listPeople(userId: string) {
  const roles = await getMemberships(userId);
  return db.person.findMany({
    where: visible(userId, roles),
    orderBy: [{ birthYear: "asc" }, { fullName: "asc" }],
  });
}

async function loadEditable(userId: string, id: string) {
  const roles = await getMemberships(userId);
  const p = await db.person.findUnique({ where: { id } });
  const canSee = p && (p.familyId ? roles.has(p.familyId) : p.ownerId === userId);
  if (!p || !canSee) throw notFound("Không tìm thấy người này");
  if (p.familyId ? !canWriteToFamily(p.familyId, roles) : p.ownerId !== userId) throw forbidden();
  return { p, roles };
}

export async function getPerson(userId: string, id: string) {
  const roles = await getMemberships(userId);
  const p = await db.person.findUnique({ where: { id } });
  if (!p || !(p.familyId ? roles.has(p.familyId) : p.ownerId === userId))
    throw notFound("Không tìm thấy người này");
  return p;
}

/**
 * Cha/mẹ/vợ chồng/con phải là người cùng phạm vi (cùng nhóm hoặc cùng là của riêng mình), con chưa có
 * cha/mẹ khác ở đúng chỗ đó, và không ai thành tổ tiên của chính mình.
 */
async function assertRelatives(userId: string, input: PersonInput, selfId: string | null) {
  const ids = [
    ...new Set(
      [input.fatherId, input.motherId, input.spouseId, ...(input.childIds ?? [])].filter(
        (x): x is string => Boolean(x),
      ),
    ),
  ];
  if (selfId && ids.includes(selfId))
    throw forbidden("Không thể tự làm cha/mẹ/vợ chồng của chính mình");
  if (ids.length === 0) return;
  const familyId = input.familyId ?? null;
  const scope = await db.person.findMany({
    where: familyId ? { familyId } : { familyId: null, ownerId: userId },
    select: { id: true, fullName: true, nickname: true, fatherId: true, motherId: true },
  });
  const byId = new Map(scope.map((p) => [p.id, p]));
  if (!ids.every((id) => byId.has(id)))
    throw forbidden("Người thân được chọn phải thuộc cùng gia phả");

  const self = selfId ?? "new";
  const slot = parentSlot(input.gender);
  for (const id of input.childIds ?? []) {
    const child = byId.get(id)!;
    if (child[slot] && child[slot] !== selfId)
      throw new HttpError(409, `${displayName(child)} đã có cha mẹ khác trong gia phả`);
  }
  const kids = new Set(input.childIds);
  const after = scope
    .filter((p) => p.id !== selfId)
    .map((p) => (kids.has(p.id) ? { ...p, [slot]: self } : p));
  after.push({
    id: self,
    fullName: "",
    nickname: null,
    fatherId: input.fatherId ?? null,
    motherId: input.motherId ?? null,
  });
  if (hasCycle(after))
    throw new HttpError(409, "Người này không thể vừa là tổ tiên vừa là con cháu của nhau");
}

/** Ghi lại danh sách con: thêm người mới chọn, bỏ người không còn chọn. */
async function saveChildren(tx: Tx, id: string, input: PersonInput) {
  const slot = parentSlot(input.gender);
  const other = slot === "fatherId" ? "motherId" : "fatherId";
  if (input.childIds) {
    const keep = input.childIds;
    await tx.person.updateMany({
      where: { fatherId: id, id: { notIn: keep } },
      data: { fatherId: null },
    });
    await tx.person.updateMany({
      where: { motherId: id, id: { notIn: keep } },
      data: { motherId: null },
    });
    // Lọc ở đây chứ không dùng NOT trong SQL: ô cha/mẹ trống là NULL, NOT sẽ bỏ sót đúng những người đó.
    const kids = await tx.person.findMany({
      where: { id: { in: keep } },
      select: { id: true, fatherId: true, motherId: true },
    });
    const fresh = kids.filter((k) => k.fatherId !== id && k.motherId !== id).map((k) => k.id);
    await tx.person.updateMany({ where: { id: { in: fresh } }, data: { [slot]: id } });
  }
  if (input.gender !== "male" && input.gender !== "female") return;
  // Sửa lại giới tính thì chuyển từ ô cha sang ô mẹ (hoặc ngược lại) nếu ô kia còn trống.
  await tx.person.updateMany({
    where: { [other]: id, [slot]: null },
    data: { [slot]: id, [other]: null },
  });
}

/** Tạo/cập nhật/xóa sự kiện tự sinh (sinh nhật, giỗ) cho đúng với thông tin người này. */
export async function syncPersonEvents(personId: string) {
  const p = await db.person.findUnique({ where: { id: personId } });
  if (!p) return;
  const wanted = personEvents(p);
  const existing = await db.event.findMany({ where: { personId, autoGenerated: true } });
  for (const e of existing) {
    if (!wanted.some((w) => w.kind === e.kind)) await db.event.delete({ where: { id: e.id } });
  }
  for (const w of wanted) {
    const data = {
      title: w.input.title,
      kind: w.input.kind,
      calendar: w.input.calendar,
      day: w.input.day,
      month: w.input.month,
      year: w.input.year ?? null,
      isLeapMonth: w.input.isLeapMonth,
      priority: w.input.priority,
      familyId: p.familyId,
    };
    const ev = existing.find((e) => e.kind === w.kind);
    if (ev) await db.event.update({ where: { id: ev.id }, data });
    else
      await db.event.create({
        data: {
          ...data,
          ownerId: p.ownerId,
          personId,
          autoGenerated: true,
          rules: {
            create: DEFAULT_REMINDERS.map((r) => ({ ...r, channels: JSON.stringify(r.channels) })),
          },
        },
      });
  }
}

function personData(input: PersonInput) {
  return {
    fullName: input.fullName,
    nickname: input.nickname || null,
    gender: input.gender ?? null,
    familyId: input.familyId ?? null,
    birthCalendar: input.birthCalendar ?? null,
    birthDay: input.birthDay ?? null,
    birthMonth: input.birthMonth ?? null,
    birthYear: input.birthYear ?? null,
    birthIsLeap: input.birthIsLeap,
    deceased: input.deceased,
    deathCalendar: input.deathCalendar ?? null,
    deathDay: input.deathDay ?? null,
    deathMonth: input.deathMonth ?? null,
    deathYear: input.deathYear ?? null,
    deathIsLeap: input.deathIsLeap,
    fatherId: input.fatherId ?? null,
    motherId: input.motherId ?? null,
    spouseId: input.spouseId ?? null,
  };
}

export async function createPerson(userId: string, input: PersonInput) {
  const roles = await getMemberships(userId);
  if (!canWriteToFamily(input.familyId, roles))
    throw forbidden("Không có quyền thêm vào gia phả nhóm này");
  await assertRelatives(userId, input, null);
  const p = await db.$transaction(async (tx) => {
    const created = await tx.person.create({ data: { ...personData(input), ownerId: userId } });
    await saveChildren(tx, created.id, input);
    return created;
  });
  await syncPersonEvents(p.id);
  return p;
}

export async function updatePerson(userId: string, id: string, input: PersonInput) {
  const { p, roles } = await loadEditable(userId, id);
  if ((input.familyId ?? null) !== p.familyId && !canWriteToFamily(input.familyId, roles))
    throw forbidden();
  await assertRelatives(userId, input, id);
  const updated = await db.$transaction(async (tx) => {
    // Bỏ hoặc đổi vợ/chồng thì gỡ luôn phía người kia, kẻo hai người vẫn dính nhau trên cây.
    const shown = p.spouseId ?? (await tx.person.findFirst({ where: { spouseId: id } }))?.id;
    if (shown && shown !== (input.spouseId ?? null))
      await tx.person.updateMany({ where: { id: shown, spouseId: id }, data: { spouseId: null } });
    const row = await tx.person.update({ where: { id }, data: personData(input) });
    await saveChildren(tx, id, input);
    return row;
  });
  await syncPersonEvents(id);
  return updated;
}

export async function deletePerson(userId: string, id: string) {
  await loadEditable(userId, id);
  await db.event.deleteMany({ where: { personId: id, autoGenerated: true } });
  await db.$transaction([
    db.person.updateMany({ where: { spouseId: id }, data: { spouseId: null } }),
    db.person.delete({ where: { id } }),
  ]);
}

export async function treeSettings(userId: string) {
  const [user, families] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { treeLook: true, treeTitle: true } }),
    db.family.findMany({
      where: { members: { some: { userId } } },
      select: { id: true, treeTitle: true },
    }),
  ]);
  return {
    look: asLook(user?.treeLook),
    titleOf: (familyId: string | null) =>
      (familyId ? families.find((f) => f.id === familyId)?.treeTitle : user?.treeTitle) ?? null,
  };
}

/** Kiểu cây là sở thích của từng người, không đổi cây của người khác trong nhóm. */
export async function saveTreeLook(userId: string, look: TreeLook) {
  await db.user.update({ where: { id: userId }, data: { treeLook: look } });
}

/** Tên trên cây là của chung cả nhóm. Để trống thì quay về lấy theo họ. */
export async function saveTreeTitle(userId: string, familyId: string | null, title: string) {
  const treeTitle = title.trim().slice(0, 60) || null;
  if (!familyId) return void (await db.user.update({ where: { id: userId }, data: { treeTitle } }));
  const roles = await getMemberships(userId);
  if (!canWriteToFamily(familyId, roles)) throw forbidden();
  await db.family.update({ where: { id: familyId }, data: { treeTitle } });
}
