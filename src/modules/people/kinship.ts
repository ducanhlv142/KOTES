// Quan hệ trong gia phả: ai là vợ chồng của ai, chỗ trống cha/mẹ, và thêm người bắt đầu từ một người đã có.

export interface Kin {
  id: string;
  gender: string | null;
  fatherId: string | null;
  motherId: string | null;
  spouseId: string | null;
}

export const RELATIONS = ["father", "mother", "spouse", "child", "sibling"] as const;
export type Relation = (typeof RELATIONS)[number];
export const isRelation = (v: unknown): v is Relation => RELATIONS.includes(v as Relation);

/** Vợ/chồng ghi ở phía nào cũng tính; cha mẹ cùng một con cũng là một đôi. */
export function couplesOf(people: Kin[]): [string, string][] {
  const ids = new Set(people.map((p) => p.id));
  const seen = new Map<string, [string, string]>();
  const add = (a: string | null, b: string | null) => {
    if (!a || !b || a === b || !ids.has(a) || !ids.has(b)) return;
    const key = [a, b].sort().join("|");
    if (!seen.has(key)) seen.set(key, [a, b]);
  };
  for (const p of people) add(p.id, p.spouseId);
  for (const p of people) add(p.fatherId, p.motherId);
  return [...seen.values()];
}

export function spousesOf(id: string, people: Kin[]): string[] {
  return couplesOf(people).flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));
}

/** Người này là cha hay mẹ của con: theo giới tính, chưa ghi giới tính thì tính là cha. */
export const parentSlot = (gender: string | null | undefined): "fatherId" | "motherId" =>
  gender === "female" ? "motherId" : "fatherId";

/** Thêm cạnh cha/mẹ mới có làm ai đó thành tổ tiên của chính mình không. */
export function hasCycle(people: Pick<Kin, "id" | "fatherId" | "motherId">[]): boolean {
  const byId = new Map(people.map((p) => [p.id, p]));
  const state = new Map<string, 1 | 2>();
  const visit = (id: string): boolean => {
    const s = state.get(id);
    if (s) return s === 1;
    state.set(id, 1);
    const p = byId.get(id);
    for (const up of [p?.fatherId, p?.motherId]) if (up && byId.has(up) && visit(up)) return true;
    state.set(id, 2);
    return false;
  };
  return people.some((p) => visit(p.id));
}

export interface Prefill {
  gender: string | null;
  fatherId: string | null;
  motherId: string | null;
  spouseId: string | null;
  childIds: string[];
}

/** Điền sẵn form khi bấm "Thêm cha", "Thêm con"… từ một người trong cây. */
export function prefillFor(rel: Relation, of: Kin, people: Kin[]): Prefill {
  const empty = { gender: null, fatherId: null, motherId: null, spouseId: null, childIds: [] };
  const spouses = spousesOf(of.id, people);
  switch (rel) {
    case "father":
    case "mother": {
      const slot = rel === "father" ? "fatherId" : "motherId";
      const other = rel === "father" ? "motherId" : "fatherId";
      // Đã có mẹ thì cha mới là chồng của mẹ, và là cha của mọi anh chị em cùng mẹ chưa ghi cha.
      const partner = of[other];
      const kids = people.filter(
        (p) => !p[slot] && (p.id === of.id || (partner && p[other] === partner)),
      );
      return {
        ...empty,
        gender: rel === "father" ? "male" : "female",
        spouseId: partner,
        childIds: kids.map((p) => p.id),
      };
    }
    case "spouse":
      return {
        ...empty,
        gender: of.gender === "male" ? "female" : of.gender === "female" ? "male" : null,
        spouseId: of.id,
      };
    case "child": {
      const slot = parentSlot(of.gender);
      const other = slot === "fatherId" ? "motherId" : "fatherId";
      // Nhiều vợ thì không đoán mẹ nào, để người dùng chọn.
      return { ...empty, [slot]: of.id, [other]: spouses.length === 1 ? spouses[0] : null };
    }
    case "sibling":
      return { ...empty, fatherId: of.fatherId, motherId: of.motherId };
  }
}
