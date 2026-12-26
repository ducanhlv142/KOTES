import type { PersonOption, PersonValues } from "@/components/person-form";
import type { Kin } from "./kinship";

type PersonRow = Kin & {
  fullName: string;
  nickname: string | null;
  gender: string | null;
  familyId: string | null;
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
  spouseId: string | null;
};

const s = (v: string | number | null) => (v == null ? "" : String(v));

/** Người để chọn làm cha, mẹ, vợ chồng, con: kèm cách gọi trong nhà cho khỏi nhầm người trùng tên. */
export function personOptions(people: PersonRow[]): PersonOption[] {
  return people.map((p) => ({
    id: p.id,
    name: p.nickname ? `${p.fullName} (${p.nickname})` : p.fullName,
    familyId: p.familyId,
    gender: p.gender,
    fatherId: p.fatherId,
    motherId: p.motherId,
  }));
}

export function personToValues(
  p: PersonRow | null,
  familyId = "",
  people: Kin[] = [],
): PersonValues {
  return {
    fullName: p?.fullName ?? "",
    nickname: s(p?.nickname ?? null),
    gender: s(p?.gender ?? null),
    familyId: p ? s(p.familyId) : familyId,
    birthCalendar: s(p?.birthCalendar ?? null),
    birthDay: s(p?.birthDay ?? null),
    birthMonth: s(p?.birthMonth ?? null),
    birthYear: s(p?.birthYear ?? null),
    birthIsLeap: p?.birthIsLeap ?? false,
    dead: p?.deceased ?? false,
    deathCalendar: s(p?.deathCalendar ?? null),
    deathDay: s(p?.deathDay ?? null),
    deathMonth: s(p?.deathMonth ?? null),
    deathYear: s(p?.deathYear ?? null),
    deathIsLeap: p?.deathIsLeap ?? false,
    fatherId: s(p?.fatherId ?? null),
    motherId: s(p?.motherId ?? null),
    // Vợ/chồng có thể chỉ được ghi ở phía người kia.
    spouseId: s(p ? (p.spouseId ?? people.find((x) => x.spouseId === p.id)?.id ?? null) : null),
    childIds: p
      ? people.filter((x) => x.fatherId === p.id || x.motherId === p.id).map((x) => x.id)
      : [],
  };
}
