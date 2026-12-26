// Người thân → sự kiện tự sinh (sinh nhật, giỗ) và cây gia phả. Hàm thuần.

import { MIN_YEAR } from "@/core/lunar";
import { eventInputSchema, type EventInput } from "@/modules/events/schema";

export interface PersonLike {
  id: string;
  fullName: string;
  nickname: string | null;
  birthCalendar: string | null;
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  birthIsLeap: boolean;
  deceased: boolean;
  deathCalendar: string | null;
  deathDay: number | null;
  deathMonth: number | null;
  deathYear: number | null;
  deathIsLeap: boolean;
  fatherId: string | null;
  motherId: string | null;
}

export function displayName(p: Pick<PersonLike, "fullName" | "nickname">): string {
  return p.nickname?.trim() || p.fullName;
}

/** Lịch âm chỉ tính được từ 1900: năm xa hơn thì vẫn nhắc hằng năm, chỉ bỏ phần đếm "lần thứ N". */
function originYear(year: number | null, isLeapMonth: boolean) {
  return year && year >= MIN_YEAR ? { year, isLeapMonth } : { year: null, isLeapMonth: false };
}

/**
 * Sự kiện nên có cho một người: đã mất → chỉ ngày giỗ (không nhắc sinh nhật nữa);
 * còn sống → sinh nhật. Thiếu ngày/tháng thì không sinh.
 */
export function personEvents(
  p: PersonLike,
): { kind: "birthday" | "memorial"; input: EventInput }[] {
  const name = displayName(p);
  if (p.deathDay && p.deathMonth) {
    const input = eventInputSchema.parse({
      title: `Giỗ ${name}`,
      kind: "memorial",
      calendar: p.deathCalendar ?? "lunar",
      day: p.deathDay,
      month: p.deathMonth,
      ...originYear(p.deathYear, p.deathIsLeap),
      priority: 2,
    });
    return [{ kind: "memorial", input }];
  }
  // Đã mất mà chưa rõ ngày: không có giỗ để nhắc, và cũng không nhắc sinh nhật nữa.
  if (!p.deceased && p.birthDay && p.birthMonth) {
    const input = eventInputSchema.parse({
      title: `Sinh nhật ${name}`,
      kind: "birthday",
      calendar: p.birthCalendar ?? "solar",
      day: p.birthDay,
      month: p.birthMonth,
      ...originYear(p.birthYear, p.birthIsLeap),
      priority: 1,
    });
    return [{ kind: "birthday", input }];
  }
  return [];
}

export interface TreeNode<P> {
  person: P;
  children: TreeNode<P>[];
  generation: number;
}

/** Cây gia phả: gốc là người không có cha/mẹ trong danh sách; con xếp theo năm sinh. */
export function buildTree<P extends PersonLike>(people: P[]): TreeNode<P>[] {
  const ids = new Set(people.map((p) => p.id));
  const byParent = new Map<string, P[]>();
  for (const p of people) {
    // Gắn con vào cha nếu có, không thì vào mẹ — mỗi người xuất hiện một lần.
    const parent =
      p.fatherId && ids.has(p.fatherId)
        ? p.fatherId
        : p.motherId && ids.has(p.motherId)
          ? p.motherId
          : null;
    if (parent) byParent.set(parent, [...(byParent.get(parent) ?? []), p]);
  }
  const order = (a: P, b: P) =>
    (a.birthYear ?? 9999) - (b.birthYear ?? 9999) || a.fullName.localeCompare(b.fullName, "vi");
  const seen = new Set<string>();
  const make = (p: P, generation: number): TreeNode<P> => {
    seen.add(p.id);
    const kids = (byParent.get(p.id) ?? []).filter((k) => !seen.has(k.id)).sort(order);
    return { person: p, generation, children: kids.map((k) => make(k, generation + 1)) };
  };
  const roots = people
    .filter((p) => !(p.fatherId && ids.has(p.fatherId)) && !(p.motherId && ids.has(p.motherId)))
    .sort(order)
    .map((p) => make(p, 1));
  // Vòng lặp dữ liệu lỗi (A là cha B, B là cha A): đưa phần còn lại lên gốc để không mất ai.
  for (const p of people) if (!seen.has(p.id)) roots.push(make(p, 1));
  return roots;
}
