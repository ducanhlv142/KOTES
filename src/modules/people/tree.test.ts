import { describe, expect, it } from "vitest";
import type { PersonLike } from "./derive";
import { hasCycle, prefillFor, spousesOf } from "./kinship";
import { isLongLife, lifeDate, lifespan } from "./life";
import { personInputSchema } from "./schema";
import { personEvents } from "./derive";
import { CARD, layoutTree, type TreePerson } from "./tree-layout";

const p = (id: string, o: Partial<TreePerson> = {}): TreePerson => ({
  id,
  fullName: id,
  gender: null,
  birthYear: null,
  fatherId: null,
  motherId: null,
  spouseId: null,
  ...o,
});
const life = (o: Partial<PersonLike>): PersonLike => ({
  id: "x",
  fullName: "x",
  nickname: null,
  birthCalendar: null,
  birthDay: null,
  birthMonth: null,
  birthYear: null,
  birthIsLeap: false,
  deceased: true,
  deathCalendar: null,
  deathDay: null,
  deathMonth: null,
  deathYear: null,
  deathIsLeap: false,
  fatherId: null,
  motherId: null,
  ...o,
});

/** Hai thẻ cùng hàng không được đè nhau. */
function expectNoOverlap(people: TreePerson[]) {
  const { cards } = layoutTree(people);
  expect(cards.size).toBe(people.length);
  const list = [...cards.values()];
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++)
      if (list[i].y === list[j].y)
        expect(Math.abs(list[i].x - list[j].x)).toBeGreaterThanOrEqual(CARD.w + 20);
  return cards;
}

describe("tuổi lúc mất", () => {
  it("tuổi ta tính theo năm âm: sinh trước Tết thuộc năm trước", () => {
    // 15/01/1950 còn là năm Kỷ Sửu 1949 âm lịch.
    const l = lifespan(
      life({
        birthDay: 15,
        birthMonth: 1,
        birthYear: 1950,
        deathDay: 10,
        deathMonth: 3,
        deathYear: 2010,
      }),
    )!;
    expect(l.counted).toBe(62);
    expect(l.exact).toBe(60);
    expect(isLongLife(l.counted)).toBe(true);
    expect(isLongLife(59)).toBe(false);
  });
  it("chỉ có năm thì vẫn ra tuổi ta; thiếu năm thì chưa biết", () => {
    expect(lifespan(life({ birthYear: 1850, deathYear: 1920 }))).toEqual({
      counted: 71,
      exact: null,
    });
    expect(lifespan(life({ deathYear: 1920 }))).toBeNull();
    expect(lifespan(life({}))).toBeNull();
  });
  it("ngày thiếu giữ nguyên phần đã biết, đủ thì đổi được âm dương", () => {
    expect(lifeDate(life({}), "death")).toBeNull();
    expect(lifeDate(life({ deathMonth: 3, deathYear: 1975 }), "death")).toMatchObject({
      day: null,
      month: 3,
      year: 1975,
      calendar: "lunar",
      solar: null,
    });
    expect(
      lifeDate(life({ deathDay: 16, deathMonth: 11, deathYear: 2026 }), "death")?.solar,
    ).toEqual({ day: 24, month: 12, year: 2026 });
  });
});

describe("ghi người đã mất khi thiếu thông tin", () => {
  it("chưa rõ ngày vẫn ghi được, không nhắc sinh nhật nữa", () => {
    const r = personInputSchema.parse({ fullName: "Cụ", deceased: true });
    expect(r.deceased).toBe(true);
    expect(personEvents(life({ birthDay: 1, birthMonth: 2, birthCalendar: "solar" }))).toEqual([]);
  });
  it("chỉ nhớ tháng và năm; năm trước 1900; có năm mất là đã mất", () => {
    expect(
      personInputSchema.parse({ fullName: "Cụ", deathMonth: 3, deathYear: 1875 }).deceased,
    ).toBe(true);
    const ev = personEvents(
      life({ deathDay: 5, deathMonth: 6, deathYear: 1875, deathIsLeap: true }),
    );
    expect(ev[0].input).toMatchObject({ kind: "memorial", year: null, isLeapMonth: false });
  });
  it("mất trước khi sinh thì chặn", () => {
    const r = personInputSchema.safeParse({ fullName: "Cụ", birthYear: 1950, deathYear: 1940 });
    expect(r.error?.issues[0].message).toBe("Năm mất đang trước năm sinh");
  });
});

describe("quan hệ", () => {
  it("vợ chồng ghi một phía, hoặc có con chung, đều tính", () => {
    const all = [
      p("a", { spouseId: "b" }),
      p("b"),
      p("c"),
      p("k", { fatherId: "a", motherId: "c" }),
    ];
    expect(spousesOf("b", all)).toEqual(["a"]);
    expect(spousesOf("a", all)).toEqual(["b", "c"]);
  });
  it("thêm cha khi đã có mẹ: thành chồng của mẹ, là cha của mọi con cùng mẹ", () => {
    const all = [
      p("me", { gender: "female" }),
      p("anh", { motherId: "me" }),
      p("em", { motherId: "me" }),
      p("khac"),
    ];
    expect(prefillFor("father", all[2], all)).toMatchObject({
      gender: "male",
      spouseId: "me",
      childIds: ["anh", "em"],
    });
  });
  it("thêm con: điền cả hai cha mẹ, nhiều vợ thì để người dùng chọn mẹ", () => {
    const one = [p("bo", { gender: "male", spouseId: "me" }), p("me", { gender: "female" })];
    expect(prefillFor("child", one[1], one)).toMatchObject({ fatherId: "bo", motherId: "me" });
    const two = [...one, p("me2", { gender: "female", spouseId: "bo" })];
    expect(prefillFor("child", two[0], two)).toMatchObject({ fatherId: "bo", motherId: null });
  });
  it("phát hiện tổ tiên vòng tròn", () => {
    expect(hasCycle([p("a", { fatherId: "b" }), p("b", { motherId: "a" })])).toBe(true);
    expect(hasCycle([p("a", { fatherId: "b" }), p("b", { fatherId: "gone" })])).toBe(false);
  });
});

describe("xếp cây", () => {
  const f1 = [
    p("bo", { gender: "male", birthYear: 1965, spouseId: "me" }),
    p("me", { gender: "female", birthYear: 1968 }),
    p("con1", { fatherId: "bo", motherId: "me", birthYear: 1992 }),
    p("con2", { fatherId: "bo", motherId: "me", birthYear: 1998 }),
  ];

  it("vợ chồng cùng hàng cạnh nhau, con nằm giữa dưới cha mẹ, lớn đứng trước", () => {
    const c = expectNoOverlap(f1);
    expect(c.get("bo")!.y).toBe(c.get("me")!.y);
    expect(c.get("bo")!.x).toBeLessThan(c.get("me")!.x);
    expect(c.get("con1")!.x).toBeLessThan(c.get("con2")!.x);
    const parents = (c.get("bo")!.x + c.get("me")!.x) / 2;
    const kids = (c.get("con1")!.x + c.get("con2")!.x) / 2;
    expect(Math.abs(parents - kids)).toBeLessThan(2);
  });

  it("có F1 trước, thêm F0 sau: F0 lên đời 1, F1 thành nhánh đời 2", () => {
    expect(layoutTree(f1).cards.get("bo")!.generation).toBe(1);
    const c = expectNoOverlap([
      p("ong", { gender: "male", birthYear: 1935 }),
      ...f1.map((x) => (x.id === "bo" ? { ...x, fatherId: "ong" } : x)),
    ]);
    expect(["ong", "bo", "me", "con1"].map((id) => c.get(id)!.generation)).toEqual([1, 2, 2, 3]);
  });

  it("nội và ngoại trong một cây: ông bà hai bên cùng đời, cô bác không chen vào giữa bố mẹ", () => {
    const c = expectNoOverlap([
      p("onoi", { gender: "male" }),
      p("bnoi", { gender: "female", spouseId: "onoi" }),
      p("ongoai", { gender: "male" }),
      p("bngoai", { gender: "female", spouseId: "ongoai" }),
      p("bac", { fatherId: "onoi", birthYear: 1970 }),
      p("cau", { fatherId: "ongoai", birthYear: 1960 }),
      ...f1.map((x) =>
        x.id === "bo"
          ? { ...x, fatherId: "onoi", motherId: "bnoi" }
          : x.id === "me"
            ? { ...x, fatherId: "ongoai", motherId: "bngoai" }
            : x,
      ),
    ]);
    expect(c.get("onoi")!.generation).toBe(1);
    expect(c.get("bngoai")!.generation).toBe(1);
    expect(Math.abs(c.get("bo")!.x - c.get("me")!.x)).toBe(CARD.w + 26);
    expect(c.get("onoi")!.x).toBeLessThan(c.get("ongoai")!.x);
    expect(c.get("bac")!.x).toBeLessThan(c.get("bo")!.x);
    expect(c.get("cau")!.x).toBeGreaterThan(c.get("me")!.x);
    // Anh em không bị kéo giãn ra khi còn chỗ đứng sát nhau.
    expect(c.get("cau")!.x - c.get("me")!.x).toBeLessThan(CARD.w * 2);
  });

  it("hai vợ đứng hai bên chồng, con nối về đúng mẹ", () => {
    const people = [
      p("ong", { gender: "male" }),
      p("ba1", { gender: "female", spouseId: "ong", birthYear: 1930 }),
      p("ba2", { gender: "female", spouseId: "ong", birthYear: 1940 }),
      p("a", { fatherId: "ong", motherId: "ba1" }),
      p("b", { fatherId: "ong", motherId: "ba2" }),
    ];
    const c = expectNoOverlap(people);
    expect(c.get("ba1")!.x).toBeLessThan(c.get("ong")!.x);
    expect(c.get("ong")!.x).toBeLessThan(c.get("ba2")!.x);
    const { links } = layoutTree(people);
    const at = (k: string) => links.find((l) => l.child === k)!.from.x;
    expect(at("a")).toBeLessThan(at("b"));
  });

  it("hai vợ mà một nhánh nối sang thông gia: con hai bà không lẫn vào nhau", () => {
    const people = [
      p("ong", { gender: "male" }),
      p("ba1", { gender: "female", spouseId: "ong", birthYear: 1936 }),
      p("ba2", { gender: "female", spouseId: "ong", birthYear: 1945 }),
      p("co", { fatherId: "ong", motherId: "ba1", birthYear: 1970 }),
      p("chu", { fatherId: "ong", motherId: "ba2", birthYear: 1978 }),
      p("bo", {
        gender: "male",
        fatherId: "ong",
        motherId: "ba1",
        birthYear: 1965,
        spouseId: "me",
      }),
      p("ongoai", { gender: "male" }),
      p("me", { gender: "female", fatherId: "ongoai" }),
    ];
    const c = expectNoOverlap(people);
    const x = (id: string) => c.get(id)!.x;
    expect([x("chu"), x("co"), x("bo"), x("me")]).toEqual(
      [x("chu"), x("co"), x("bo"), x("me")].sort((a, b) => a - b),
    );
    expect(x("ba2")).toBeLessThan(x("ba1"));
  });

  it("người chưa nối với ai xếp riêng, dữ liệu vòng không treo và không mất ai", () => {
    const l = layoutTree([...f1, p("le1"), p("le2")]);
    expect(l.loose?.ids).toEqual(["le1", "le2"]);
    expect(l.cards.get("le1")!.y).toBeGreaterThan(l.cards.get("con1")!.y);
    expectNoOverlap([
      p("x", { fatherId: "y" }),
      p("y", { fatherId: "x" }),
      p("z", { fatherId: "z" }),
    ]);
    expect(layoutTree([]).cards.size).toBe(0);
  });

  it("họ lớn 400 người, 7 đời vẫn nhanh và không đè nhau", () => {
    const all: TreePerson[] = [p("0", { gender: "male" })];
    for (let i = 1; all.length < 400; i++) {
      const dad = String(Math.floor((i - 1) / 3));
      all.push(p(String(i), { gender: "male", fatherId: dad, birthYear: 1800 + i }));
      if (i % 2) all.push(p(`v${i}`, { gender: "female", spouseId: String(i) }));
    }
    const t0 = performance.now();
    expectNoOverlap(all);
    expect(performance.now() - t0).toBeLessThan(3000);
  });
});
