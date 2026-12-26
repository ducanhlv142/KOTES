import { describe, expect, it } from "vitest";
import { buildTree, personEvents, type PersonLike } from "./derive";
import { personInputSchema } from "./schema";
import { inviteProblem, membershipChangeProblem } from "@/modules/family/rules";

const person = (o: Partial<PersonLike> & { id: string }): PersonLike => ({
  fullName: o.id,
  nickname: null,
  birthCalendar: null,
  birthDay: null,
  birthMonth: null,
  birthYear: null,
  birthIsLeap: false,
  deceased: false,
  deathCalendar: null,
  deathDay: null,
  deathMonth: null,
  deathYear: null,
  deathIsLeap: false,
  fatherId: null,
  motherId: null,
  ...o,
});

describe("sự kiện tự sinh từ người thân", () => {
  it("đã mất → chỉ ngày giỗ (âm lịch mặc định), lấy cách gọi trong nhà làm tên", () => {
    const ev = personEvents(
      person({
        id: "a",
        fullName: "Lê Văn A",
        nickname: "ông nội",
        birthDay: 1,
        birthMonth: 1,
        deathDay: 10,
        deathMonth: 3,
        deathYear: 2005,
      }),
    );
    expect(ev).toHaveLength(1);
    expect(ev[0].input).toMatchObject({
      title: "Giỗ ông nội",
      kind: "memorial",
      calendar: "lunar",
      day: 10,
      month: 3,
      year: 2005,
    });
  });
  it("còn sống → sinh nhật; thiếu ngày thì không tạo", () => {
    expect(
      personEvents(
        person({ id: "b", birthDay: 29, birthMonth: 2, birthYear: 1996, birthCalendar: "solar" }),
      )[0].input,
    ).toMatchObject({
      title: "Sinh nhật b",
      kind: "birthday",
      calendar: "solar",
    });
    expect(personEvents(person({ id: "c", birthYear: 1990 }))).toEqual([]);
  });
});

describe("validate người thân", () => {
  const base = { fullName: "Bà ngoại" };
  it("ngày mất tháng nhuận sai năm bị chặn", () => {
    const r = personInputSchema.safeParse({
      ...base,
      deathDay: 10,
      deathMonth: 5,
      deathYear: 2025,
      deathIsLeap: true,
      deathCalendar: "lunar",
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("Ngày mất: Năm 2025 nhuận tháng 6, không phải tháng 5");
  });
  it("thiếu tháng", () => {
    expect(personInputSchema.safeParse({ ...base, birthDay: 3 }).success).toBe(false);
  });
  it("hợp lệ", () => {
    expect(
      personInputSchema.safeParse({
        ...base,
        deathDay: 10,
        deathMonth: 6,
        deathYear: 2025,
        deathIsLeap: true,
      }).success,
    ).toBe(true);
  });
});

describe("cây gia phả", () => {
  it("xếp thế hệ, con theo năm sinh, không mất ai khi dữ liệu vòng", () => {
    const tree = buildTree([
      person({ id: "ong" }),
      person({ id: "ba" }),
      person({ id: "bo", fatherId: "ong", motherId: "ba", birthYear: 1965 }),
      person({ id: "chu", fatherId: "ong", birthYear: 1970 }),
      person({ id: "con", fatherId: "bo" }),
      person({ id: "x", fatherId: "y" }),
      person({ id: "y", fatherId: "x" }),
    ]);
    const ong = tree.find((n) => n.person.id === "ong")!;
    expect(ong.children.map((c) => c.person.id)).toEqual(["bo", "chu"]);
    expect(ong.children[0].children[0]).toMatchObject({ generation: 3 });
    const all = JSON.stringify(tree);
    for (const id of ["ba", "x", "y"]) expect(all).toContain(`"id":"${id}"`);
  });
});

describe("nhóm gia đình", () => {
  const now = new Date("2026-12-11T00:00:00Z");
  it("lời mời", () => {
    expect(
      inviteProblem({ expiresAt: new Date("2026-12-10T00:00:00Z"), email: null }, "a@x.vn", now),
    ).toMatch(/hết hạn/);
    expect(
      inviteProblem(
        { expiresAt: new Date("2026-12-12T00:00:00Z"), email: "b@x.vn" },
        "A@x.vn",
        now,
      ),
    ).toMatch(/dành cho b@x.vn/);
    expect(
      inviteProblem(
        { expiresAt: new Date("2026-12-12T00:00:00Z"), email: "a@x.vn" },
        "A@X.vn",
        now,
      ),
    ).toBeNull();
  });
  it("luôn còn ít nhất một chủ nhóm", () => {
    const members = [
      { userId: "a", role: "owner" as const },
      { userId: "b", role: "editor" as const },
    ];
    expect(membershipChangeProblem(members, "a", "editor")).toMatch(/ít nhất một chủ nhóm/);
    expect(membershipChangeProblem(members, "a", null)).toMatch(/ít nhất một chủ nhóm/);
    expect(membershipChangeProblem(members, "b", null)).toBeNull();
    expect(
      membershipChangeProblem([...members, { userId: "c", role: "owner" }], "a", null),
    ).toBeNull();
  });
});
