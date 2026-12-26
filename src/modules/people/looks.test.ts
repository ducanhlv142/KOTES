import { describe, expect, it } from "vitest";
import { asLook, clanName, DEFAULT_LOOK, growUp, posterBox, titleX, TREE_LOOKS } from "./looks";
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
const named = (fullName: string, gender: string | null = null) => ({ fullName, gender });
const family = [
  p("ong", { gender: "male" }),
  p("bo", { fatherId: "ong" }),
  p("con", { fatherId: "bo" }),
  p("le"),
];

describe("kiểu cây", () => {
  it("giá trị lạ thì về kiểu mặc định", () => {
    expect(asLook("banyan")).toBe("banyan");
    for (const v of [null, undefined, "x", 3]) expect(asLook(v)).toBe(DEFAULT_LOOK);
  });

  it("khung tranh luôn bao trọn cây, tựa đề nằm trong khung", () => {
    for (const look of TREE_LOOKS)
      for (const size of [
        { width: 136, height: 148 },
        { width: 5000, height: 2400 },
      ]) {
        const b = posterBox(size, look);
        expect(b.x).toBeLessThan(0);
        expect(b.y).toBeLessThan(0);
        expect(b.x + b.width).toBeGreaterThan(size.width);
        expect(b.y + b.height).toBeGreaterThan(size.height);
        for (const root of [0, size.width]) {
          const x = titleX(b, look, root);
          expect(x - 200).toBeGreaterThan(b.x);
          expect(x + 200).toBeLessThan(b.x + b.width);
        }
      }
  });

  it("cội đa: cụ tổ xuống dưới cùng, đường nối vẫn chạm đúng thẻ", () => {
    const up = growUp(layoutTree(family), CARD.h);
    const y = (id: string) => up.cards.get(id)!.y;
    expect(y("ong")).toBeGreaterThan(y("bo"));
    expect(y("bo")).toBeGreaterThan(y("con"));
    expect(up.cards.get("ong")!.generation).toBe(1);
    const link = up.links.find((l) => l.child === "con")!;
    expect(link.to.y).toBe(y("con") + CARD.h);
    expect(link.from.y).toBe(y("bo"));
    expect(up.loose!.y).toBe(y("le"));
    for (const c of up.cards.values()) expect(c.y).toBeGreaterThanOrEqual(0);
  });
});

describe("tên dòng họ", () => {
  it("lấy họ của cụ ông; tên Hoa, Hàn lấy chữ đầu", () => {
    expect(clanName([named("Trần Thị Nhàn", "female"), named("Lê Văn Tổ", "male")], [])).toBe("Lê");
    expect(clanName([named("李世民", "male")], [])).toBe("李");
    expect(clanName([named("김철수")], [])).toBe("김");
  });
  it("tên phương Tây: họ là chữ chung với con cháu", () => {
    const all = [named("John Smith", "male"), named("Mary Smith"), named("Tom Smith")];
    expect(clanName([all[0]], all)).toBe("Smith");
  });
  it("chỉ có tên gọi hoặc chưa có ai thì để trống", () => {
    expect(clanName([named("Tí")], [])).toBeNull();
    expect(clanName([], [])).toBeNull();
  });
});
