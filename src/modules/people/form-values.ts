import type { PersonValues } from "@/components/person-form";

type PersonRow = {
  fullName: string;
  nickname: string | null;
  gender: string | null;
  familyId: string | null;
  birthCalendar: string | null;
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  birthIsLeap: boolean;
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

export function personToValues(p: PersonRow | null, familyId = ""): PersonValues {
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
    dead: Boolean(p?.deathDay),
    deathCalendar: s(p?.deathCalendar ?? null),
    deathDay: s(p?.deathDay ?? null),
    deathMonth: s(p?.deathMonth ?? null),
    deathYear: s(p?.deathYear ?? null),
    deathIsLeap: p?.deathIsLeap ?? false,
    fatherId: s(p?.fatherId ?? null),
    motherId: s(p?.motherId ?? null),
    spouseId: s(p?.spouseId ?? null),
  };
}
